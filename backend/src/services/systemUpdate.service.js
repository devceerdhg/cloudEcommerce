import { execFile, spawn } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { getRedis } from '../config/redis.js';
import { ApiError } from '../utils/ApiError.js';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CHECK_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const COMMIT_HASH_RE = /^[0-9a-fA-F]{7,40}$/;
const BRANCH_RE = /^[A-Za-z0-9._/-]+$/;

export function getRepoRoot() {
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

function getStatePaths() {
  const repoRoot = getRepoRoot();
  const stateDir = path.join(repoRoot, '.system-update');
  return {
    repoRoot,
    stateDir,
    stateFile: path.join(stateDir, 'state.json'),
    logFile: path.join(stateDir, 'update.log'),
    lockFile: path.join(stateDir, 'update.lock'),
    historyFile: path.join(stateDir, 'history.json'),
    checkCacheFile: path.join(stateDir, 'last-check.json'),
    scriptFile: path.join(repoRoot, 'scripts', 'apply-update.sh'),
  };
}

function ensureStateDir() {
  const { stateDir } = getStatePaths();
  if (!fs.existsSync(stateDir)) {
    fs.mkdirSync(stateDir, { recursive: true });
  }
}

function readJsonSafe(filePath, fallback = null) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJsonSafe(filePath, data) {
  try {
    ensureStateDir();
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, filePath);
  } catch {
    // non-fatal
  }
}

function getGitAuthArgs() {
  if (!env.githubToken) return [];
  const basic = Buffer.from(`x-access-token:${env.githubToken}`).toString('base64');
  return ['-c', `http.https://github.com/.extraheader=AUTHORIZATION: basic ${basic}`];
}

async function runGit(args, { useAuth = false, timeout = 20000 } = {}) {
  const { repoRoot } = getStatePaths();
  const finalArgs = useAuth ? [...getGitAuthArgs(), ...args] : args;
  const { stdout } = await execFileAsync('git', finalArgs, {
    cwd: repoRoot,
    timeout,
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
  });
  return String(stdout || '').trim();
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

export function getUpdateProgressState() {
  const { stateFile, logFile, lockFile, historyFile } = getStatePaths();
  const state = readJsonSafe(stateFile, {
    status: 'IDLE',
    step: '',
    error: null,
    rolledBack: false,
    fromCommit: null,
    toCommit: null,
    startedAt: null,
    finishedAt: null,
  });

  // Detect stale lock if process crashed
  let isLocked = false;
  if (fs.existsSync(lockFile)) {
    const pid = fs.readFileSync(lockFile, 'utf8').trim();
    if (isPidAlive(pid)) {
      isLocked = true;
    } else if (state?.status === 'UPDATING') {
      state.status = 'FAILED';
      state.error = state.error || 'Update process stopped unexpectedly.';
    }
  }

  let logTail = '';
  try {
    if (fs.existsSync(logFile)) {
      const content = fs.readFileSync(logFile, 'utf8');
      const lines = content.split(/\r?\n/);
      logTail = lines.slice(-120).join('\n');
    }
  } catch {
    logTail = '';
  }

  const history = readJsonSafe(historyFile, []);
  return {
    ...state,
    isUpdating: isLocked || (state?.status === 'UPDATING' && isPidAlive(state?.pid)),
    logTail,
    history: Array.isArray(history) ? history : [],
  };
}

export function invalidateUpdateCache() {
  const { checkCacheFile } = getStatePaths();
  try {
    if (fs.existsSync(checkCacheFile)) fs.unlinkSync(checkCacheFile);
  } catch {
    // ignore
  }
}

function detectPm2AppName() {
  if (env.pm2AppName) return env.pm2AppName;
  if (process.env.name && process.env.pm_id !== undefined) return process.env.name;
  const { repoRoot } = getStatePaths();
  try {
    const localCfg = path.join(repoRoot, 'backend', 'ecosystem.site.local.cjs');
    const cfgPath = fs.existsSync(localCfg)
      ? localCfg
      : path.join(repoRoot, 'backend', 'ecosystem.config.cjs');
    if (fs.existsSync(cfgPath)) {
      const raw = fs.readFileSync(cfgPath, 'utf8');
      const match = raw.match(/name\s*:\s*['"]([^'"]+)['"]/);
      if (match?.[1]) return match[1];
    }
  } catch {
    // ignore
  }
  return '';
}

function maskRemoteUrl(url = '') {
  return String(url || '').replace(/\/\/[^@]+@/, '//');
}

export async function getCurrentGitInfo() {
  const { repoRoot } = getStatePaths();
  if (!fs.existsSync(path.join(repoRoot, '.git'))) {
    return {
      gitAvailable: false,
      repoRoot,
      branch: env.updateBranch || 'main',
      commit: null,
      shortCommit: null,
      commitMessage: '',
      commitDate: null,
      remoteUrl: '',
      dirtyFiles: [],
    };
  }

  try {
    const [commit, shortCommit, commitMessage, commitDate, branch, remoteUrl, porcelain] =
      await Promise.all([
        runGit(['rev-parse', 'HEAD']),
        runGit(['rev-parse', '--short', 'HEAD']),
        runGit(['log', '-1', '--pretty=%s']),
        runGit(['log', '-1', '--pretty=%aI']),
        runGit(['branch', '--show-current']).catch(() => ''),
        runGit(['remote', 'get-url', 'origin']).catch(() => ''),
        runGit(['status', '--porcelain', '--untracked-files=no']).catch(() => ''),
      ]);

    const dirtyFiles = porcelain
      ? porcelain.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
      : [];

    const effectiveBranch =
      env.updateBranch && BRANCH_RE.test(env.updateBranch)
        ? env.updateBranch
        : branch && BRANCH_RE.test(branch)
        ? branch
        : 'main';

    return {
      gitAvailable: true,
      repoRoot,
      branch: effectiveBranch,
      commit,
      shortCommit,
      commitMessage,
      commitDate,
      remoteUrl: maskRemoteUrl(remoteUrl),
      dirtyFiles,
    };
  } catch (err) {
    return {
      gitAvailable: false,
      repoRoot,
      branch: env.updateBranch || 'main',
      commit: null,
      shortCommit: null,
      commitMessage: '',
      commitDate: null,
      remoteUrl: '',
      dirtyFiles: [],
      error: err?.message || 'Unable to read git metadata',
    };
  }
}

export async function checkForUpdates({ force = false } = {}) {
  const { checkCacheFile } = getStatePaths();

  if (!force) {
    const cached = readJsonSafe(checkCacheFile, null);
    if (cached && cached.checkedAtMs && Date.now() - cached.checkedAtMs < CHECK_CACHE_TTL_MS) {
      return {
        ...cached,
        fromCache: true,
        progress: getUpdateProgressState(),
      };
    }
  }

  const current = await getCurrentGitInfo();
  const base = {
    checkedAt: new Date().toISOString(),
    checkedAtMs: Date.now(),
    fromCache: false,
    current,
    pm2AppName: detectPm2AppName(),
    canAutoUpdate: process.platform !== 'win32' && current.gitAvailable,
    hasUpdate: false,
    behind: 0,
    ahead: 0,
    latestCommit: null,
    commits: [],
    changes: {
      backendChanged: false,
      frontendChanged: false,
      backendDepsChanged: false,
      frontendDepsChanged: false,
      totalFilesChanged: 0,
    },
    fetchError: null,
  };

  if (!current.gitAvailable) {
    return { ...base, progress: getUpdateProgressState() };
  }

  try {
    await runGit(['fetch', 'origin', current.branch, '--quiet'], {
      useAuth: true,
      timeout: 25000,
    });

    const remoteRef = `origin/${current.branch}`;
    const countsRaw = await runGit(['rev-list', '--left-right', '--count', `HEAD...${remoteRef}`]);
    const [aheadStr = '0', behindStr = '0'] = countsRaw.split(/\s+/);
    const ahead = Number(aheadStr) || 0;
    const behind = Number(behindStr) || 0;

    let latestCommit = null;
    let commits = [];
    const changes = {
      backendChanged: false,
      frontendChanged: false,
      backendDepsChanged: false,
      frontendDepsChanged: false,
      totalFilesChanged: 0,
    };

    const remoteLine = await runGit(['log', '-1', '--pretty=%H|%h|%an|%aI|%s', remoteRef]).catch(() => '');
    if (remoteLine) {
      const [hash, shortHash, author, date, ...msgParts] = remoteLine.split('|');
      latestCommit = { hash, shortHash, author, date, message: msgParts.join('|') };
    }

    if (behind > 0) {
      const logRaw = await runGit([
        'log',
        `HEAD..${remoteRef}`,
        '--pretty=%H|%h|%an|%aI|%s',
        '-n',
        '25',
      ]).catch(() => '');

      commits = logRaw
        ? logRaw
            .split(/\r?\n/)
            .filter(Boolean)
            .map((line) => {
              const [hash, shortHash, author, date, ...msgParts] = line.split('|');
              return { hash, shortHash, author, date, message: msgParts.join('|') };
            })
        : [];

      const diffRaw = await runGit(['diff', '--name-only', `HEAD..${remoteRef}`]).catch(() => '');
      const files = diffRaw ? diffRaw.split(/\r?\n/).filter(Boolean) : [];
      changes.totalFilesChanged = files.length;
      changes.backendChanged = files.some((f) => f.startsWith('backend/'));
      changes.frontendChanged = files.some((f) => f.startsWith('frontend/'));
      changes.backendDepsChanged = files.some((f) => /^backend\/package(-lock)?\.json$/.test(f));
      changes.frontendDepsChanged = files.some((f) => /^frontend\/package(-lock)?\.json$/.test(f));
    }

    const result = {
      ...base,
      hasUpdate: behind > 0,
      behind,
      ahead,
      latestCommit,
      commits,
      changes,
    };
    writeJsonSafe(checkCacheFile, result);
    return { ...result, progress: getUpdateProgressState() };
  } catch (err) {
    const result = {
      ...base,
      fetchError: err?.message || 'Could not reach GitHub remote.',
    };
    return { ...result, progress: getUpdateProgressState() };
  }
}

export async function triggerSystemUpdate({ mode = 'update', targetCommit = '', forceBuild = false } = {}) {
  if (process.platform === 'win32') {
    throw new ApiError(
      400,
      'One-click detached auto-update is supported on Linux/VPS deployments. On Windows local dev, please pull and restart manually.'
    );
  }

  const safeMode = mode === 'rollback' ? 'rollback' : 'update';
  const cleanCommit = String(targetCommit || '').trim();
  if (safeMode === 'rollback' && !COMMIT_HASH_RE.test(cleanCommit)) {
    throw new ApiError(400, 'A valid target commit hash (7–40 hex chars) is required for rollback.');
  }
  if (cleanCommit && !COMMIT_HASH_RE.test(cleanCommit)) {
    throw new ApiError(400, 'Invalid commit hash format.');
  }

  const { repoRoot, scriptFile, logFile, stateFile } = getStatePaths();
  if (!fs.existsSync(scriptFile)) {
    throw new ApiError(500, 'Updater script scripts/apply-update.sh is missing.');
  }

  const progress = getUpdateProgressState();
  if (progress.isUpdating) {
    throw new ApiError(409, 'An update or rollback is already in progress.');
  }

  const gitInfo = await getCurrentGitInfo();
  if (!gitInfo.gitAvailable) {
    throw new ApiError(400, 'This deployment is not a git repository.');
  }
  if (gitInfo.dirtyFiles?.length > 0) {
    throw new ApiError(
      409,
      `Local tracked files have uncommitted edits (${gitInfo.dirtyFiles.slice(0, 3).join(', ')}). Clean or commit them before updating.`
    );
  }

  const branch = gitInfo.branch || 'main';
  const pm2App = detectPm2AppName();
  const args = [
    scriptFile,
    '--repo-root',
    repoRoot,
    '--branch',
    branch,
    '--port',
    String(env.port || 5000),
    '--mode',
    safeMode,
  ];
  if (pm2App) args.push('--pm2-app', pm2App);
  if (cleanCommit) args.push('--target-commit', cleanCommit);
  if (forceBuild) args.push('--force-build');

  ensureStateDir();
  writeJsonSafe(stateFile, {
    status: 'UPDATING',
    step: safeMode === 'rollback' ? `Starting rollback to ${cleanCommit.slice(0, 7)}...` : 'Starting update...',
    error: null,
    rolledBack: false,
    mode: safeMode,
    branch,
    fromCommit: gitInfo.commit,
    toCommit: cleanCommit || null,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    updatedAt: new Date().toISOString(),
  });
  invalidateUpdateCache();

  const outFd = fs.openSync(logFile, 'a');
  const child = spawn('bash', args, {
    cwd: repoRoot,
    detached: true,
    stdio: ['ignore', outFd, outFd],
    env: {
      ...process.env,
      GITHUB_TOKEN: env.githubToken || '',
    },
  });
  child.unref();
  fs.closeSync(outFd);

  return {
    started: true,
    mode: safeMode,
    branch,
    pm2AppName: pm2App,
    fromCommit: gitInfo.shortCommit,
    state: getUpdateProgressState(),
  };
}

export async function getSystemHealthInfo() {
  const mongoOk = mongoose.connection.readyState === 1;
  let redisStatus = 'disabled';
  const redis = getRedis();
  if (redis) {
    try {
      await redis.ping();
      redisStatus = 'connected';
    } catch {
      redisStatus = 'error';
    }
  }

  const mem = process.memoryUsage();
  const git = await getCurrentGitInfo();
  const uploadsPath = path.resolve('uploads');
  let uploadsWritable = false;
  try {
    fs.accessSync(uploadsPath, fs.constants.W_OK);
    uploadsWritable = true;
  } catch {
    uploadsWritable = false;
  }

  const envChecklist = [
    { key: 'MONGO_URI', ok: Boolean(env.mongoUri), required: true },
    { key: 'JWT_ACCESS_SECRET (32+)', ok: (env.jwtAccessSecret || '').length >= 32, required: true },
    { key: 'JWT_REFRESH_SECRET (32+)', ok: (env.jwtRefreshSecret || '').length >= 32, required: true },
    { key: 'SERVER_URL', ok: Boolean(env.serverUrl), required: true },
    { key: 'CLIENT_URL', ok: Boolean(env.clientUrl), required: true },
    { key: 'TWO_FACTOR_ENC_KEY', ok: Boolean(env.twoFactorEncKey), required: false },
    { key: 'REDIS_URL', ok: Boolean(env.redisUrl), required: false },
    { key: 'UPDATE_WEBHOOK_SECRET', ok: Boolean(env.updateWebhookSecret), required: false },
  ];

  return {
    appName: env.appName,
    nodeEnv: env.nodeEnv,
    nodeVersion: process.version,
    platform: `${os.platform()} ${os.release()} (${os.arch()})`,
    hostname: os.hostname(),
    uptimeSeconds: Math.round(process.uptime()),
    memoryMb: {
      rss: Math.round(mem.rss / 1024 / 1024),
      heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
      heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
      systemTotal: Math.round(os.totalmem() / 1024 / 1024),
      systemFree: Math.round(os.freemem() / 1024 / 1024),
    },
    checks: {
      mongodb: mongoOk ? 'connected' : 'disconnected',
      redis: redisStatus,
      storageDriver: env.storageDriver,
      uploadsWritable,
      pm2WorkerId: process.env.pm_id ?? null,
      pm2AppName: detectPm2AppName(),
      hasWebhookSecret: Boolean(env.updateWebhookSecret),
      hasGithubToken: Boolean(env.githubToken),
    },
    git,
    envChecklist,
    webhookUrl: `${String(env.serverUrl || '').replace(/\/$/, '')}/api/v1/system/webhook/github`,
    timestamp: new Date().toISOString(),
  };
}

export function verifyGithubWebhookSignature(rawBodyBuffer, signatureHeader = '') {
  if (!env.updateWebhookSecret) return false;
  if (!signatureHeader || !String(signatureHeader).startsWith('sha256=')) return false;
  const expected =
    'sha256=' +
    crypto
      .createHmac('sha256', env.updateWebhookSecret)
      .update(rawBodyBuffer || Buffer.from(''))
      .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signatureHeader)));
  } catch {
    return false;
  }
}
