import crypto from 'crypto';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const MARKETPLACE_DIR = path.join(ROOT_DIR, 'theme-marketplace');
const PACKAGES_DIR = path.join(MARKETPLACE_DIR, 'packages');
const CATALOG_FILE = path.join(MARKETPLACE_DIR, 'catalog.json');

const outArgIdx = process.argv.indexOf('--out');
const OUT_DIR =
  outArgIdx !== -1 && process.argv[outArgIdx + 1]
    ? path.resolve(process.argv[outArgIdx + 1])
    : path.join(MARKETPLACE_DIR, 'dist-packages');

const SAFE_THEME_ID_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

function readJson(filePath, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function main() {
  if (!fs.existsSync(PACKAGES_DIR)) {
    throw new Error(`Theme packages directory not found: ${PACKAGES_DIR}`);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const baseCatalog = readJson(CATALOG_FILE, { catalogVersion: '1.0.0', themes: [] });
  const baseMap = new Map(
    (Array.isArray(baseCatalog?.themes) ? baseCatalog.themes : []).map((t) => [String(t.id), t])
  );

  const entries = fs
    .readdirSync(PACKAGES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && SAFE_THEME_ID_RE.test(d.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  const themes = [];
  let totalBytes = 0;

  for (const entry of entries) {
    const id = entry.name;
    const themeDir = path.join(PACKAGES_DIR, id);
    const manifestPath = path.join(themeDir, 'manifest.json');
    const indexPath = path.join(themeDir, 'index.js');
    if (!fs.existsSync(manifestPath) || !fs.existsSync(indexPath)) continue;

    const manifest = readJson(manifestPath, {});
    const catalogMeta = baseMap.get(id) || {};
    const archiveName = `${id}.tar.gz`;
    const archivePath = path.join(OUT_DIR, archiveName);

    execFileSync('tar', ['-czf', archivePath, '-C', PACKAGES_DIR, id], { stdio: 'inherit' });

    const buf = fs.readFileSync(archivePath);
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    const sizeBytes = buf.length;
    totalBytes += sizeBytes;

    themes.push({
      id,
      name: manifest.name || catalogMeta.name || id,
      tagline: catalogMeta.tagline || manifest.tagline || '',
      description: catalogMeta.description || manifest.description || '',
      version: manifest.version || catalogMeta.version || '1.0.0',
      author: 'Cloud E Tech',
      category: catalogMeta.category || manifest.category || 'General',
      tier: catalogMeta.price === 0 ? 'FREE' : catalogMeta.tier || 'PRO',
      builtIn: false,
      previewColors: catalogMeta.previewColors || manifest.previewColors || [],
      features: catalogMeta.features || manifest.features || [],
      archiveFile: archiveName,
      sha256,
      sizeBytes,
    });

    console.log(`  ✓ ${id.padEnd(14)} v${(manifest.version || '1.0.0').padEnd(6)} ${(sizeBytes / 1024).toFixed(1).padStart(6)} KB  sha256:${sha256.slice(0, 12)}...`);
  }

  const outCatalog = {
    catalogVersion: baseCatalog?.catalogVersion || '1.0.0',
    publisher: 'Cloud E Tech',
    updatedAt: new Date().toISOString(),
    themes,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'catalog.json'), JSON.stringify(outCatalog, null, 2));

  console.log(`\nPackaged ${themes.length} theme(s) (${(totalBytes / 1024).toFixed(1)} KB total) → ${OUT_DIR}`);
}

main();
