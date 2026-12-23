import { execFile } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import { StoreConfig } from '../models/storeConfig.model.js';
import { ApiError } from '../utils/ApiError.js';
import { invalidate } from '../utils/memoryCache.js';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SAFE_THEME_ID_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;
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
  if (!['http:', 'https:'].includes(parsed.protocol)) {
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

async function fetchRemoteCatalog(portalUrl) {
  const target = portalUrl.endsWith('.json') ? portalUrl : `${portalUrl}/catalog.json`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(target, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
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
  } finally {
    clearTimeout(timer);
  }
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

async function rebuildFrontend() {
  if (isBuildRunning) {
    throw new ApiError(409, 'Another theme build is already running. Please wait a moment and try again.');
  }
  const { frontendDir } = getPaths();
  if (!fs.existsSync(path.join(frontendDir, 'package.json'))) {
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
  }
}

async function downloadAndExtractPackage(downloadUrl, targetDir) {
  const validUrl = validatePortalUrl(downloadUrl);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-pkg-'));
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    let buffer;
    try {
      const res = await fetch(validUrl, { signal: controller.signal });
      if (!res.ok) throw new ApiError(502, `Failed to download theme package (HTTP ${res.status})`);
      const ab = await res.arrayBuffer();
      buffer = Buffer.from(ab);
    } finally {
      clearTimeout(timer);
    }

    const extractDir = path.join(tmpDir, 'extracted');
    fs.mkdirSync(extractDir, { recursive: true });

    const lower = validUrl.toLowerCase();
    if (lower.endsWith('.tar.gz') || lower.endsWith('.tgz')) {
      const archivePath = path.join(tmpDir, 'pkg.tar.gz');
      fs.writeFileSync(archivePath, buffer);
      await execFileAsync('tar', ['-xzf', archivePath, '-C', extractDir], { timeout: 30000 });
    } else if (lower.endsWith('.zip')) {
      const archivePath = path.join(tmpDir, 'pkg.zip');
      fs.writeFileSync(archivePath, buffer);
      if (process.platform === 'win32') {
        await execFileAsync('powershell.exe', [
          '-NoProfile',
          '-Command',
          `Expand-Archive -Path '${archivePath.replace(/'/g, "''")}' -DestinationPath '${extractDir.replace(/'/g, "''")}' -Force`,
        ], { timeout: 30000 });
      } else {
        await execFileAsync('unzip', ['-q', '-o', archivePath, '-d', extractDir], { timeout: 30000 });
      }
    } else {
      throw new ApiError(400, 'Unsupported package format (use .zip or .tar.gz)');
    }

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

    copyDirRecursive(packageRoot, targetDir);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export async function activateTheme(themeId) {
  const id = validateThemeId(themeId);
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
      if (!entry?.downloadUrl) {
        throw new ApiError(404, `Package for theme "${id}" was not found`);
      }
      await downloadAndExtractPackage(entry.downloadUrl, destDir);
    }

    const buildResult = await rebuildFrontend();
    if (backupDir) fs.rmSync(backupDir, { recursive: true, force: true });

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

    // Clean theme-specific DB settings key after successful rebuild
    await StoreConfig.findOneAndUpdate(
      { key: 'default' },
      { $unset: { [`siteThemeConfig.${id}`]: '' } }
    );
    invalidate('config:');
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
