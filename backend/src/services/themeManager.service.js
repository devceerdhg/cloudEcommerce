import { execFile } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import { env } from '../config/env.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { ApiError } from '../utils/ApiError.js';
import { invalidate } from '../utils/memoryCache.js';
import { safeFetch } from '../utils/safeFetch.js';
import { getEffectiveModuleState, getHubLicenseHeaders, syncHubLicense } from './hubLicense.service.js';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SAFE_THEME_ID_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;
const MAX_DOWNLOAD_BYTES = 15 * 1024 * 1024;
const MAX_ARCHIVE_FILES = 250;
const MAX_ARCHIVE_UNCOMPRESSED_BYTES = 30 * 1024 * 1024;
const ALLOWED_THEME_EXTS = new Set([
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.json',
  '.css',
  '.svg',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.woff',
  '.woff2',
  '.md',
]);

let isBuildRunning = false;

function getRepoRoot() {
  const candidates = [
    path.resolve(__dirname, '..', '..', '..'),
    path.resolve(process.cwd(), '..'),
    process.cwd(),
  ];
  for (const dir of candidates) {
    if (
      fs.existsSync(path.join(dir, 'frontend', 'src', 'themes')) ||
      fs.existsSync(path.join(dir, 'theme-marketplace'))
    ) {
      return dir;
    }
  }
  return path.resolve(__dirname, '..', '..', '..');
}

function getPaths() {
  const repoRoot = getRepoRoot();
  const frontendDir = path.join(repoRoot, 'frontend');
  const themesDir = path.join(frontendDir, 'src', 'themes');
  const marketplaceDir = path.join(repoRoot, 'theme-marketplace');
  const catalogFile = path.join(marketplaceDir, 'catalog.json');
  const packagesDir = path.join(marketplaceDir, 'packages');
  return { repoRoot, frontendDir, themesDir, marketplaceDir, catalogFile, packagesDir };
}

function validateThemeId(themeId) {
  const id = String(themeId || '').trim();
  if (!SAFE_THEME_ID_RE.test(id)) {
    throw new ApiError(400, 'Invalid theme identifier');
  }
  return id;
}

function ensureInside(parentDir, targetPath) {
  const resolvedParent = path.resolve(parentDir) + path.sep;
  const resolvedTarget = path.resolve(targetPath);
  if (!resolvedTarget.startsWith(resolvedParent)) {
    throw new ApiError(400, 'Invalid theme path');
  }
  return resolvedTarget;
}

function readJsonSafe(filePath, fallback = null) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

async function getStoreConfigDoc() {
  return StoreConfig.findOne({ key: 'default' }).lean();
}

async function getActiveThemeId() {
  const doc = await getStoreConfigDoc();
  return String(doc?.siteThemeConfig?.activeTheme || 'default').trim() || 'default';
}

function validatePortalUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ApiError(400, 'Please enter a valid http(s) portal URL');
  }
  if (env.nodeEnv === 'production') {
    if (parsed.protocol !== 'https:') {
      throw new ApiError(400, 'Portal URL must use https:// in production');
    }
  } else if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new ApiError(400, 'Portal URL must use http:// or https://');
  }
  return parsed.toString().replace(/\/+$/, '');
}

async function getEffectivePortalUrl() {
  const doc = await getStoreConfigDoc();
  const dbUrl = String(doc?.themePortalUrl || '').trim();
  if (dbUrl) return { url: dbUrl, source: 'database' };
  const envUrl = String(process.env.THEME_PORTAL_URL || '').trim();
  if (envUrl) return { url: envUrl.replace(/\/+$/, ''), source: 'env' };
  return { url: '', source: 'local' };
}

export async function getPortalConfig() {
  const { url, source } = await getEffectivePortalUrl();
  return { portalUrl: url, source };
}

export async function updatePortalConfig({ portalUrl }) {
  const cleaned = validatePortalUrl(portalUrl);
  if (cleaned) {
    await StoreConfig.findOneAndUpdate(
      { key: 'default' },
      { $set: { themePortalUrl: cleaned } },
      { upsert: true, setDefaultsOnInsert: true }
    );
  } else {
    await StoreConfig.findOneAndUpdate(
      { key: 'default' },
      { $unset: { themePortalUrl: '' } },
      { upsert: true, setDefaultsOnInsert: true }
    );
  }
  invalidate('config:');
  return getPortalConfig();
}

export async function listInstalledThemes() {
  const { themesDir } = getPaths();
  const activeTheme = await getActiveThemeId();
  if (!fs.existsSync(themesDir)) {
    return { activeTheme, themes: [] };
  }

  const entries = fs.readdirSync(themesDir, { withFileTypes: true });
  const themes = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const id = entry.name;
    if (!SAFE_THEME_ID_RE.test(id)) continue;
    const manifestPath = path.join(themesDir, id, 'manifest.json');
    const indexPath = path.join(themesDir, id, 'index.js');
    if (!fs.existsSync(manifestPath) || !fs.existsSync(indexPath)) continue;
    const manifest = readJsonSafe(manifestPath);
    if (!manifest?.id) continue;
    themes.push({
      ...manifest,
      id: String(manifest.id).trim(),
      installed: true,
      active: String(manifest.id).trim() === activeTheme,
      hasCustomizer: fs.existsSync(path.join(themesDir, id, 'customizer.jsx')),
    });
  }

  const DEFAULT_ORDER = ['default', 'marketplace', 'citrus'];
  themes.sort((a, b) => {
    const ai = DEFAULT_ORDER.indexOf(a.id);
    const bi = DEFAULT_ORDER.indexOf(b.id);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return String(a.name || a.id).localeCompare(String(b.name || b.id));
  });

  return { activeTheme, themes };
}

function readLocalCatalog() {
  const { catalogFile } = getPaths();
  const data = readJsonSafe(catalogFile, { catalogVersion: '1.0.0', themes: [] });
  return {
    catalogVersion: data?.catalogVersion || '1.0.0',
    source: 'local',
    portalUrl: '',
    fallbackError: null,
    themes: Array.isArray(data?.themes) ? data.themes : [],
  };
}

async function fetchWithHubSafety(url, options = {}, timeoutMs = 10000) {
  const isLocalDev =
    env.nodeEnv !== 'production' &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(String(url));
  if (isLocalDev) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }
  return safeFetch(url, options, { maxRedirects: 3, timeoutMs });
}

async function fetchRemoteCatalog(portalUrl) {
  const target = portalUrl.endsWith('.json') ? portalUrl : `${portalUrl}/catalog.json`;
  const licenseHeaders = await getHubLicenseHeaders();
  const res = await fetchWithHubSafety(
    target,
    { headers: { Accept: 'application/json', ...licenseHeaders } },
    8000
  );
  if (!res.ok) {
    throw new Error(`Portal responded with HTTP ${res.status}`);
  }
  const data = await res.json();
  const list = Array.isArray(data?.themes) ? data.themes : Array.isArray(data) ? data : [];
  return {
    catalogVersion: data?.catalogVersion || '1.0.0',
    source: 'remote',
    portalUrl,
    fallbackError: null,
    themes: list,
  };
}

export async function listMarketplaceThemes() {
  const { activeTheme, themes: installedList } = await listInstalledThemes();
  const installedMap = new Map(installedList.map((t) => [t.id, t]));
  const portal = await getEffectivePortalUrl();

  let catalog;
  if (portal.url) {
    try {
      catalog = await fetchRemoteCatalog(portal.url);
    } catch (err) {
      catalog = readLocalCatalog();
      catalog.portalUrl = portal.url;
      catalog.fallbackError = `Could not reach remote portal (${err?.message || 'network error'}). Showing local catalog.`;
    }
  } else {
    catalog = readLocalCatalog();
  }

  const annotated = catalog.themes
    .filter((t) => t?.id && SAFE_THEME_ID_RE.test(String(t.id)))
    .map((t) => {
      const id = String(t.id).trim();
      const installedEntry = installedMap.get(id);
      const installed = Boolean(installedEntry);
      const active = id === activeTheme;
      const updateAvailable =
        installed &&
        Boolean(t.version) &&
        Boolean(installedEntry?.version) &&
        String(t.version) !== String(installedEntry.version);
      return {
        ...t,
        id,
        installed,
        active,
        installedVersion: installedEntry?.version || null,
        updateAvailable,
      };
    });

  return {
    activeTheme,
    source: catalog.source,
    portalUrl: catalog.portalUrl,
    portalSource: portal.source,
    catalogVersion: catalog.catalogVersion,
    fallbackError: catalog.fallbackError,
    themes: annotated,
  };
}

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function assertNoSymlinksRecursive(dirPath) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    const lst = fs.lstatSync(full);
    if (lst.isSymbolicLink()) {
      throw new ApiError(400, 'Theme archive contains forbidden symbolic links');
    }
    if (lst.isDirectory()) {
      assertNoSymlinksRecursive(full);
    }
  }
}

function validateArchiveEntryPath(rawEntry) {
  if (!rawEntry || rawEntry.includes('\0')) {
    throw new ApiError(400, 'Theme archive contains invalid entry path');
  }
  const clean = rawEntry.replace(/\\/g, '/');
  if (clean.startsWith('/') || /^[a-zA-Z]:/.test(clean)) {
    throw new ApiError(400, `Theme archive contains unsafe absolute path: ${clean.slice(0, 80)}`);
  }
  const segments = clean.split('/').filter(Boolean);
  if (segments.some((s) => s === '..')) {
    throw new ApiError(400, `Theme archive contains path traversal entry: ${clean.slice(0, 80)}`);
  }
  if (!clean.endsWith('/')) {
    const ext = path.posix.extname(clean).toLowerCase();
    if (!ALLOWED_THEME_EXTS.has(ext)) {
      throw new ApiError(400, `Disallowed file type in theme archive: ${clean.slice(0, 80)}`);
    }
  }
}

export async function validateTarArchiveSafe(archivePath) {
  const [verboseRes, listRes] = await Promise.all([
    execFileAsync('tar', ['-tzvf', archivePath], { timeout: 15000, maxBuffer: 4 * 1024 * 1024 }),
    execFileAsync('tar', ['-tzf', archivePath], { timeout: 15000, maxBuffer: 4 * 1024 * 1024 }),
  ]);

  const verboseLines = verboseRes.stdout.split(/\r?\n/).filter(Boolean);
  const entryPaths = listRes.stdout.split(/\r?\n/).filter(Boolean);
  if (entryPaths.length === 0) throw new ApiError(400, 'Theme archive is empty');
  if (entryPaths.length > MAX_ARCHIVE_FILES) {
    throw new ApiError(400, `Theme archive exceeds max ${MAX_ARCHIVE_FILES} entries`);
  }

  let totalBytes = 0;
  for (const line of verboseLines) {
    if (['l', 'h', 'c', 'b', 'p'].includes(line[0])) {
      throw new ApiError(400, 'Theme archive contains forbidden link or special file');
    }
    const sizeMatch = line.match(/^\S+\s+\S+\s+(\d+)\s+/) || line.match(/^\S+\s+\d+\s+\S+\s+\S+\s+(\d+)\s+/);
    if (sizeMatch) totalBytes += Number(sizeMatch[1]) || 0;
  }
  if (totalBytes > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
    throw new ApiError(400, 'Theme archive exceeds 30MB uncompressed limit');
  }
  for (const p of entryPaths) {
    validateArchiveEntryPath(p);
  }
}

async function validateZipArchiveSafe(archivePath) {
  let entries = [];
  let totalBytes = 0;
  if (process.platform === 'win32') {
    const psScript = `Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [System.IO.Compression.ZipFile]::OpenRead('${archivePath.replace(/'/g, "''")}'); try { $z.Entries | ForEach-Object { "$($_.Length)|$($_.FullName)" } } finally { $z.Dispose() }`;
    const { stdout } = await execFileAsync('powershell.exe', ['-NoProfile', '-Command', psScript], {
      timeout: 15000,
      maxBuffer: 4 * 1024 * 1024,
    });
    for (const line of stdout.split(/\r?\n/).filter(Boolean)) {
      const idx = line.indexOf('|');
      if (idx === -1) continue;
      totalBytes += Number(line.slice(0, idx)) || 0;
      entries.push(line.slice(idx + 1));
    }
  } else {
    const { stdout } = await execFileAsync('unzip', ['-Z', '-l', archivePath], {
      timeout: 15000,
      maxBuffer: 4 * 1024 * 1024,
    });
    const listRes = await execFileAsync('unzip', ['-Z1', archivePath], {
      timeout: 15000,
      maxBuffer: 4 * 1024 * 1024,
    });
    entries = listRes.stdout.split(/\r?\n/).filter(Boolean);
    for (const line of stdout.split(/\r?\n/)) {
      const m = line.match(/^\S+\s+\S+\s+\S+\s+(\d+)\s+/);
      if (m) totalBytes += Number(m[1]) || 0;
    }
  }

  if (entries.length === 0) throw new ApiError(400, 'Theme zip archive is empty');
  if (entries.length > MAX_ARCHIVE_FILES) {
    throw new ApiError(400, `Theme archive exceeds max ${MAX_ARCHIVE_FILES} entries`);
  }
  if (totalBytes > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
    throw new ApiError(400, 'Theme archive exceeds 30MB uncompressed limit');
  }
  for (const p of entries) {
    validateArchiveEntryPath(p);
  }
}

async function streamDownloadWithCap(res, maxBytes = MAX_DOWNLOAD_BYTES) {
  const contentLen = Number(res.headers.get('content-length') || 0);
  if (contentLen > maxBytes) {
    throw new ApiError(413, 'Theme archive exceeds 15MB download limit');
  }
  if (!res.body || typeof res.body.getReader !== 'function') {
    const ab = await res.arrayBuffer();
    if (ab.byteLength > maxBytes) throw new ApiError(413, 'Theme archive exceeds 15MB download limit');
    return Buffer.from(ab);
  }
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new ApiError(413, 'Theme archive exceeds 15MB download limit');
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, total);
}

const BUILD_LOCK_PATH = path.join(os.tmpdir(), 'cloud-e-store-theme-build.lock');
const BUILD_LOCK_STALE_MS = 4 * 60 * 1000;

function acquireBuildLock() {
  try {
    const fd = fs.openSync(BUILD_LOCK_PATH, 'wx');
    fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, startedAt: Date.now() }));
    fs.closeSync(fd);
    return true;
  } catch (err) {
    if (err?.code !== 'EEXIST') return false;
    try {
      const raw = JSON.parse(fs.readFileSync(BUILD_LOCK_PATH, 'utf8'));
      if (Date.now() - Number(raw?.startedAt || 0) > BUILD_LOCK_STALE_MS) {
        fs.unlinkSync(BUILD_LOCK_PATH);
        const fd = fs.openSync(BUILD_LOCK_PATH, 'wx');
        fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, startedAt: Date.now() }));
        fs.closeSync(fd);
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }
}

function releaseBuildLock() {
  try {
    fs.unlinkSync(BUILD_LOCK_PATH);
  } catch {
    // ignore
  }
}

async function rebuildFrontend() {
  if (isBuildRunning || !acquireBuildLock()) {
    throw new ApiError(409, 'Another theme build is already running. Please wait a moment and try again.');
  }
  const { frontendDir } = getPaths();
  if (!fs.existsSync(path.join(frontendDir, 'package.json'))) {
    releaseBuildLock();
    throw new ApiError(500, 'Frontend workspace not found');
  }

  isBuildRunning = true;
  const startedAt = Date.now();
  const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  try {
    await execFileAsync(npmBin, ['run', 'build'], {
      cwd: frontendDir,
      timeout: 180000,
      maxBuffer: 4 * 1024 * 1024,
      shell: process.platform === 'win32',
    });
    return { durationMs: Date.now() - startedAt };
  } catch (err) {
    const stderr = String(err?.stderr || err?.stdout || err?.message || 'Build failed').slice(-800);
    throw new ApiError(500, `Theme rebuild failed: ${stderr}`);
  } finally {
    isBuildRunning = false;
    releaseBuildLock();
  }
}

async function downloadAndExtractPackage(downloadUrl, targetDir, expectedSha256 = '', expectedThemeId = '') {
  const validUrl = validatePortalUrl(downloadUrl);
  const shaRequired = String(expectedSha256 || '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(shaRequired)) {
    throw new ApiError(502, 'Theme catalog entry is missing a valid SHA-256 checksum. Refusing unverified download.');
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-pkg-'));
  try {
    const licenseHeaders = await getHubLicenseHeaders();
    const res = await fetchWithHubSafety(validUrl, { headers: { ...licenseHeaders } }, 30000);
    if (!res.ok) throw new ApiError(502, `Failed to download theme package (HTTP ${res.status})`);
    const buffer = await streamDownloadWithCap(res, MAX_DOWNLOAD_BYTES);

    const actualSha = crypto.createHash('sha256').update(buffer).digest('hex').toLowerCase();
    if (actualSha !== shaRequired) {
      throw new ApiError(502, 'Theme package checksum verification failed (possible corrupted or tampered download).');
    }

    const extractDir = path.join(tmpDir, 'extracted');
    fs.mkdirSync(extractDir, { recursive: true });

    const pathname = new URL(validUrl).pathname.toLowerCase();
    const isGzipMagic = buffer.length >= 2 && buffer[0] === 0x1f && buffer[1] === 0x8b;
    const isZipMagic = buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;

    if (pathname.endsWith('.tar.gz') || pathname.endsWith('.tgz') || pathname.endsWith('/package') || isGzipMagic) {
      const archivePath = path.join(tmpDir, 'pkg.tar.gz');
      fs.writeFileSync(archivePath, buffer);
      await validateTarArchiveSafe(archivePath);
      await execFileAsync(
        'tar',
        ['--no-same-owner', '--no-same-permissions', '-xzf', archivePath, '-C', extractDir],
        { timeout: 30000 }
      );
    } else if (pathname.endsWith('.zip') || isZipMagic) {
      const archivePath = path.join(tmpDir, 'pkg.zip');
      fs.writeFileSync(archivePath, buffer);
      await validateZipArchiveSafe(archivePath);
      if (process.platform === 'win32') {
        await execFileAsync(
          'powershell.exe',
          [
            '-NoProfile',
            '-Command',
            `Expand-Archive -Path '${archivePath.replace(/'/g, "''")}' -DestinationPath '${extractDir.replace(/'/g, "''")}' -Force`,
          ],
          { timeout: 30000 }
        );
      } else {
        await execFileAsync('unzip', ['-q', '-o', archivePath, '-d', extractDir], { timeout: 30000 });
      }
    } else {
      throw new ApiError(400, 'Unsupported package format (use .zip or .tar.gz)');
    }

    assertNoSymlinksRecursive(extractDir);

    // Locate manifest.json either at root or one folder deep
    let packageRoot = extractDir;
    if (!fs.existsSync(path.join(packageRoot, 'manifest.json'))) {
      const children = fs.readdirSync(extractDir, { withFileTypes: true }).filter((d) => d.isDirectory());
      if (children.length === 1 && fs.existsSync(path.join(extractDir, children[0].name, 'manifest.json'))) {
        packageRoot = path.join(extractDir, children[0].name);
      } else {
        throw new ApiError(400, 'Downloaded archive is missing manifest.json');
      }
    }
    if (!fs.existsSync(path.join(packageRoot, 'index.js'))) {
      throw new ApiError(400, 'Downloaded archive is missing index.js');
    }

    const manifest = readJsonSafe(path.join(packageRoot, 'manifest.json'));
    if (!manifest?.id) {
      throw new ApiError(400, 'Theme manifest.json is invalid');
    }
    if (expectedThemeId && String(manifest.id).trim() !== expectedThemeId) {
      throw new ApiError(400, `Theme manifest ID "${manifest.id}" does not match requested theme "${expectedThemeId}"`);
    }

    copyDirRecursive(packageRoot, targetDir);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function assertThemeEntitled(themeId) {
  if (themeId === 'default') return;
  const licState = await getEffectiveModuleState();
  if (!licState.connected) return;
  if (!licState.tokenValid) {
    throw new ApiError(403, 'Store license is inactive, suspended, or expired. Cannot install or activate PRO themes.');
  }
  if (Array.isArray(licState.entitledThemes) && !licState.entitledThemes.includes(themeId)) {
    throw new ApiError(403, `Theme "${themeId}" requires a plan upgrade on Cloud E Hub.`);
  }
}

export async function activateTheme(themeId) {
  const id = validateThemeId(themeId);
  await assertThemeEntitled(id);

  const { themesDir } = getPaths();
  const themeDir = ensureInside(themesDir, path.join(themesDir, id));

  if (
    !fs.existsSync(path.join(themeDir, 'manifest.json')) ||
    !fs.existsSync(path.join(themeDir, 'index.js'))
  ) {
    throw new ApiError(404, `Theme "${id}" is not installed`);
  }

  await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: { 'siteThemeConfig.activeTheme': id } },
    { upsert: true, setDefaultsOnInsert: true }
  );
  invalidate('config:');
  syncHubLicense().catch(() => {});

  return {
    activeTheme: id,
    manifest: readJsonSafe(path.join(themeDir, 'manifest.json')),
  };
}

export async function installTheme(themeId) {
  const id = validateThemeId(themeId);
  if (isBuildRunning) {
    throw new ApiError(409, 'Another theme build is already running. Please wait a moment and try again.');
  }

  // Enforce Hub entitlement BEFORE checking localPkgDir (prevents local PRO theme bypass)
  await assertThemeEntitled(id);

  const { themesDir, packagesDir } = getPaths();
  const destDir = ensureInside(themesDir, path.join(themesDir, id));
  const localPkgDir = ensureInside(packagesDir, path.join(packagesDir, id));
  const hadPrevious = fs.existsSync(destDir);
  const backupDir = hadPrevious ? fs.mkdtempSync(path.join(os.tmpdir(), 'theme-backup-')) : null;

  try {
    if (hadPrevious) {
      copyDirRecursive(destDir, backupDir);
      fs.rmSync(destDir, { recursive: true, force: true });
    }

    if (fs.existsSync(path.join(localPkgDir, 'manifest.json')) && fs.existsSync(path.join(localPkgDir, 'index.js'))) {
      copyDirRecursive(localPkgDir, destDir);
    } else {
      const marketplace = await listMarketplaceThemes();
      const entry = marketplace.themes.find((t) => t.id === id);
      if (entry && entry.entitled === false) {
        throw new ApiError(403, `Theme "${id}" requires a plan upgrade on Cloud E Hub.`);
      }
      if (!entry?.downloadUrl) {
        throw new ApiError(404, `Package for theme "${id}" was not found`);
      }
      await downloadAndExtractPackage(entry.downloadUrl, destDir, entry.sha256 || '', id);
    }

    const buildResult = await rebuildFrontend();
    if (backupDir) fs.rmSync(backupDir, { recursive: true, force: true });
    syncHubLicense().catch(() => {});

    const manifest = readJsonSafe(path.join(destDir, 'manifest.json'));
    return {
      installed: true,
      themeId: id,
      manifest,
      build: buildResult,
    };
  } catch (err) {
    fs.rmSync(destDir, { recursive: true, force: true });
    if (hadPrevious && backupDir && fs.existsSync(backupDir)) {
      copyDirRecursive(backupDir, destDir);
      fs.rmSync(backupDir, { recursive: true, force: true });
    }
    throw err;
  }
}

export async function uninstallTheme(themeId) {
  const id = validateThemeId(themeId);
  if (isBuildRunning) {
    throw new ApiError(409, 'Another theme build is already running. Please wait a moment and try again.');
  }

  const { themesDir } = getPaths();
  const targetDir = ensureInside(themesDir, path.join(themesDir, id));

  if (!fs.existsSync(targetDir)) {
    throw new ApiError(404, `Theme "${id}" is not installed`);
  }

  const { activeTheme, themes } = await listInstalledThemes();
  if (activeTheme === id) {
    throw new ApiError(400, 'Cannot uninstall the active theme. Please activate another theme first.');
  }
  if (themes.length <= 1) {
    throw new ApiError(400, 'Cannot uninstall the last remaining theme.');
  }

  const backupDir = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-uninstall-backup-'));
  try {
    copyDirRecursive(targetDir, backupDir);
    fs.rmSync(targetDir, { recursive: true, force: true });

    const buildResult = await rebuildFrontend();

    await StoreConfig.findOneAndUpdate(
      { key: 'default' },
      { $unset: { [`siteThemeConfig.${id}`]: '' } }
    );
    invalidate('config:');
    syncHubLicense().catch(() => {});
    fs.rmSync(backupDir, { recursive: true, force: true });

    return {
      uninstalled: true,
      themeId: id,
      build: buildResult,
    };
  } catch (err) {
    if (!fs.existsSync(targetDir) && fs.existsSync(backupDir)) {
      copyDirRecursive(backupDir, targetDir);
    }
    fs.rmSync(backupDir, { recursive: true, force: true });
    throw err;
  }
}
