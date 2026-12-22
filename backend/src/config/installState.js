import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function getBackendRoot() {
  return path.resolve(__dirname, '..', '..');
}

export function getRepoRoot() {
  return path.resolve(getBackendRoot(), '..');
}

export function getInstallPaths() {
  const backendRoot = getBackendRoot();
  const repoRoot = getRepoRoot();
  return {
    backendRoot,
    repoRoot,
    envFile: path.join(backendRoot, '.env'),
    lockFile: path.join(backendRoot, '.installed.lock'),
    setupKeyFile: path.join(backendRoot, '.setup-key'),
    frontendDist: path.join(repoRoot, 'frontend', 'dist'),
  };
}

function readEnvMongoUri(envFile) {
  try {
    if (!fs.existsSync(envFile)) return '';
    const raw = fs.readFileSync(envFile, 'utf8');
    const match = raw.match(/^\s*MONGO_URI\s*=\s*(.+?)\s*$/m);
    if (!match?.[1]) return '';
    return match[1].replace(/^["']|["']$/g, '').trim();
  } catch {
    return '';
  }
}

/**
 * Existing deployments (with .env containing MONGO_URI or .installed.lock)
 * always stay in normal Production Mode.
 */
export function isSetupMode() {
  // Never intercept test runs
  if (process.env.NODE_ENV === 'test') return false;
  const { envFile, lockFile } = getInstallPaths();
  if (fs.existsSync(lockFile)) return false;

  const envMongo = readEnvMongoUri(envFile);
  if (envMongo && !/change_this|example\.com\/db/i.test(envMongo)) {
    return false;
  }

  const procMongo = String(process.env.MONGO_URI || '').trim();
  if (procMongo) return false;

  return true;
}

export function ensureSetupKey() {
  const { setupKeyFile } = getInstallPaths();
  try {
    if (fs.existsSync(setupKeyFile)) {
      const existing = fs.readFileSync(setupKeyFile, 'utf8').trim();
      if (existing.length >= 16) return existing;
    }
    const key = crypto.randomBytes(16).toString('hex'); // 32 hex chars
    fs.writeFileSync(setupKeyFile, `${key}\n`, { mode: 0o600 });
    return key;
  } catch {
    return '';
  }
}

export function verifySetupKey(candidate = '') {
  const { setupKeyFile } = getInstallPaths();
  const cleanCandidate = String(candidate || '').trim();
  if (!cleanCandidate || !fs.existsSync(setupKeyFile)) return false;
  const stored = fs.readFileSync(setupKeyFile, 'utf8').trim();
  if (!stored) return false;
  const a = Buffer.from(cleanCandidate, 'utf8');
  const b = Buffer.from(stored, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/** Strip newlines/control chars so user input can never inject extra .env lines. */
export function sanitizeEnvValue(raw = '') {
  return String(raw ?? '')
    .replace(/[\r\n\0]/g, '')
    .trim();
}
