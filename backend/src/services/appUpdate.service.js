import { execFile, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CHECK_CACHE_TTL_MS = 5 * 60 * 1000;
const SAFE_TAG_RE = /^[A-Za-z0-9._-]+$/;
const SAFE_REPO_RE = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;

function getRepoRoot() {
  const candidates = [
    path.resolve(__dirname, '..', '..', '..'),
    path.resolve(process.cwd(), '..'),
    process.cwd(),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, '.git')) || fs.existsSync(path.join(dir, 'scripts', 'apply-update.sh'))) {
      return dir;
    }
  }
  return path.resolve(__dirname, '..', '..', '..');
}

function getPaths() {
  const repoRoot = getRepoRoot();
  const stateDir = path.join(repoRoot, '.system-update');
  return {
    repoRoot,
    stateDir,
    stateFile: path.join(stateDir, 'state.json'),
    lockFile: path.join(stateDir, 'update.lock'),
    versionFile: path.join(stateDir, 'installed-version.json'),
    cacheFile: path.join(stateDir, 'release-cache.json'),
    scriptFile: path.join(repoRoot, 'scripts', 'apply-update.sh'),
    backendPkgFile: path.join(repoRoot, 'backend', 'package.json'),
  };
}

function ensureStateDir() {
  const { stateDir } = getPaths();
  if (!fs.existsSync(stateDir)) {
    fs.mkdirSync(stateDir, { recursive: true });
  }
}

function readJson(filePath, fallback = null) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  try {
    ensureStateDir();
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, filePath);
  } catch {
    // non-fatal
  }
}

function normalizeVersion(raw = '') {
  return String(raw || '').trim().replace(/^v/i, '');
}

function parseSemverParts(raw = '') {
  const clean = normalizeVersion(raw).split('-')[0];
  const parts = clean.split('.').map((n) => {
    const parsed = Number.parseInt(n, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  });
  while (parts.length < 3) parts.push(0);
  return parts.slice(0, 3);
}

/** Returns 1 if a > b, -1 if a < b, 0 if equal */
function compareVersions(a = '', b = '') {
  const pa = parseSemverParts(a);
  const pb = parseSemverParts(b);
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

function getInstalledVersion() {
  const { versionFile, backendPkgFile } = getPaths();
  const saved = readJson(versionFile, null);
  if (saved?.version) {
    return normalizeVersion(saved.version);
  }
  const pkg = readJson(backendPkgFile, null);
  return normalizeVersion(pkg?.version || '1.0.0');
}

function parseGithubRepoSlug(raw = '') {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (SAFE_REPO_RE.test(trimmed)) return trimmed;
  // Parse https://github.com/owner/repo(.git) or git@github.com:owner/repo(.git)
  const m = trimmed.match(/github\.com[:/]([A-Za-z0-9._-]+\/[A-Za-z0-9._-]+?)(?:\.git)?\/?$/i);
  if (m?.[1] && SAFE_REPO_RE.test(m[1])) return m[1];
  return '';
}

async function resolveGithubRepoInternal() {
  if (env.githubRepo) {
    const parsed = parseGithubRepoSlug(env.githubRepo);
    if (parsed) return parsed;
  }
  const { repoRoot } = getPaths();
  try {
    const { stdout } = await execFileAsync('git', ['remote', 'get-url', 'origin'], {
      cwd: repoRoot,
      timeout: 5000,
      windowsHide: true,
    });
    return parseGithubRepoSlug(stdout);
  } catch {
    return '';
  }
}

function detectPm2AppNameInternal() {
  if (env.pm2AppName) return env.pm2AppName;
  if (process.env.name && process.env.pm_id !== undefined) return process.env.name;
  const { repoRoot } = getPaths();
  try {
    const localCfg = path.join(repoRoot, 'backend', 'ecosystem.site.local.cjs');
    const cfgPath = fs.existsSync(localCfg)
      ? localCfg
      : path.join(repoRoot, 'backend', 'ecosystem.config.cjs');
    if (fs.existsSync(cfgPath)) {
      const raw = fs.readFileSync(cfgPath, 'utf8');
      const m = raw.match(/name\s*:\s*['"]([^'"]+)['"]/);
      if (m?.[1]) return m[1];
    }
  } catch {
    // ignore
  }
  return '';
}

function isPidAlive(pid) {
  const num = Number(pid);
  if (!Number.isInteger(num) || num <= 0) return false;
  try {
    process.kill(num, 0);
    return true;
  } catch {
    return false;
  }
}

export function getCleanUpdateState() {
  const { stateFile, lockFile } = getPaths();
  const raw = readJson(stateFile, {
    status: 'IDLE',
    progress: 0,
    message: '',
    targetVersion: null,
  });

  let isUpdating = false;
  if (fs.existsSync(lockFile)) {
    const pid = fs.readFileSync(lockFile, 'utf8').trim();
    if (isPidAlive(pid)) {
      isUpdating = true;
    } else if (raw?.status === 'UPDATING') {
      return {
        status: 'FAILED',
        progress: 0,
        message: 'Update could not be completed. Your site remains on the previous version.',
        targetVersion: raw?.targetVersion || null,
        isUpdating: false,
      };
    }
  } else if (raw?.status === 'UPDATING' && isPidAlive(raw?.pid)) {
    isUpdating = true;
  }

  return {
    status: isUpdating ? 'UPDATING' : raw?.status || 'IDLE',
    progress: isUpdating ? Number(raw?.progress || 10) : raw?.status === 'SUCCESS' ? 100 : 0,
    message: String(raw?.message || ''),
    targetVersion: raw?.targetVersion || null,
    isUpdating,
  };
}

function buildHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'CloudEcommerce-Updater/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (env.githubToken) {
    headers.Authorization = `Bearer ${env.githubToken}`;
  }
  return headers;
}

async function fetchGithubReleases(repoSlug) {
  const url = `https://api.github.com/repos/${repoSlug}/releases?per_page=10`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: buildHeaders(),
      signal: controller.signal,
    });

    if (res.status === 404 || res.status === 401 || res.status === 403) {
      return { ok: false, status: res.status, releases: [] };
    }
    if (!res.ok) {
      return { ok: false, status: res.status, releases: [] };
    }
    const list = await res.json();
    const published = (Array.isArray(list) ? list : [])
      .filter((r) => r && !r.draft && !r.prerelease && r.tag_name && SAFE_TAG_RE.test(r.tag_name))
      .map((r) => ({
        tag: String(r.tag_name),
        version: normalizeVersion(r.tag_name),
        title: String(r.name || r.tag_name).trim(),
        notes: String(r.body || '').trim(),
        publishedAt: r.published_at || r.created_at || null,
      }));
    return { ok: true, status: 200, releases: published };
  } catch {
    return { ok: false, status: 0, releases: [] };
  } finally {
    clearTimeout(timer);
  }
}

export async function checkAppUpdate({ force = false } = {}) {
  const { cacheFile, repoRoot } = getPaths();
  const currentVersion = getInstalledVersion();
  const state = getCleanUpdateState();
  const canUpdate = process.platform !== 'win32' && fs.existsSync(path.join(repoRoot, '.git'));

  if (!force) {
    const cached = readJson(cacheFile, null);
    if (cached && cached.checkedAtMs && Date.now() - cached.checkedAtMs < CHECK_CACHE_TTL_MS) {
      const latestVer = cached.latestVersion || currentVersion;
      const hasUpdate = Boolean(cached.latestTag && compareVersions(latestVer, currentVersion) > 0);
      return {
        currentVersion,
        latestVersion: latestVer,
        hasUpdate,
        releaseTitle: cached.releaseTitle || '',
        releaseNotes: cached.releaseNotes || '',
        publishedAt: cached.publishedAt || null,
        checkedAt: cached.checkedAt,
        configured: Boolean(cached.configured),
        unavailableReason: cached.unavailableReason || '',
        canUpdate,
        releases: Array.isArray(cached.releases) ? cached.releases : [],
        state,
      };
    }
  }

  const repoSlug = await resolveGithubRepoInternal();
  const checkedAt = new Date().toISOString();

  if (!repoSlug) {
    return {
      currentVersion,
      latestVersion: currentVersion,
      hasUpdate: false,
      releaseTitle: '',
      releaseNotes: '',
      publishedAt: null,
      checkedAt,
      configured: false,
      unavailableReason: 'Updates are not configured yet.',
      canUpdate,
      releases: [],
      state,
    };
  }

  const res = await fetchGithubReleases(repoSlug);
  if (!res.ok) {
    const reason =
      res.status === 401 || res.status === 403 || res.status === 404
        ? 'Could not connect to the private update server.'
        : 'Unable to check for updates right now. Please try again shortly.';
    return {
      currentVersion,
      latestVersion: currentVersion,
      hasUpdate: false,
      releaseTitle: '',
      releaseNotes: '',
      publishedAt: null,
      checkedAt,
      configured: true,
      unavailableReason: reason,
      canUpdate,
      releases: [],
      state,
    };
  }

  const latest = res.releases[0] || null;
  const latestVersion = latest ? latest.version : currentVersion;
  const hasUpdate = Boolean(latest && compareVersions(latest.version, currentVersion) > 0);

  const payload = {
    checkedAtMs: Date.now(),
    checkedAt,
    configured: true,
    latestTag: latest?.tag || null,
    latestVersion,
    releaseTitle: latest?.title || '',
    releaseNotes: latest?.notes || '',
    publishedAt: latest?.publishedAt || null,
    unavailableReason: '',
    releases: res.releases.map(({ version, title, notes, publishedAt }) => ({
      version,
      title,
      notes,
      publishedAt,
    })),
  };

  writeJson(cacheFile, payload);

  return {
    currentVersion,
    latestVersion,
    hasUpdate,
    releaseTitle: payload.releaseTitle,
    releaseNotes: payload.releaseNotes,
    publishedAt: payload.publishedAt,
    checkedAt,
    configured: true,
    unavailableReason: '',
    canUpdate,
    releases: payload.releases,
    state,
  };
}

export async function startAppUpdate() {
  if (process.platform === 'win32') {
    throw new ApiError(400, 'Automatic updates are only available on live deployments.');
  }

  const state = getCleanUpdateState();
  if (state.isUpdating) {
    throw new ApiError(409, 'An update is already in progress.');
  }

  const { repoRoot, scriptFile, stateFile, cacheFile } = getPaths();
  if (!fs.existsSync(scriptFile) || !fs.existsSync(path.join(repoRoot, '.git'))) {
    throw new ApiError(400, 'Automatic update is not available on this installation.');
  }

  const check = await checkAppUpdate({ force: true });
  const cached = readJson(cacheFile, null);
  if (!check.hasUpdate || !cached?.latestTag || !SAFE_TAG_RE.test(cached.latestTag)) {
    throw new ApiError(400, 'Your site is already on the latest version.');
  }

  const pm2App = detectPm2AppNameInternal();
  const targetTag = cached.latestTag;
  const targetVersion = normalizeVersion(targetTag);

  ensureStateDir();
  writeJson(stateFile, {
    status: 'UPDATING',
    progress: 10,
    message: 'Preparing update...',
    targetVersion,
    updatedAt: new Date().toISOString(),
  });

  const args = [
    scriptFile,
    '--repo-root',
    repoRoot,
    '--tag',
    targetTag,
    '--version',
    targetVersion,
    '--port',
    String(env.port || 5000),
  ];
  if (pm2App) args.push('--pm2-app', pm2App);

  const child = spawn('bash', args, {
    cwd: repoRoot,
    detached: true,
    stdio: 'ignore',
    env: {
      ...process.env,
      GITHUB_TOKEN: env.githubToken || '',
    },
  });
  child.unref();

  return {
    started: true,
    targetVersion,
    state: getCleanUpdateState(),
  };
}
