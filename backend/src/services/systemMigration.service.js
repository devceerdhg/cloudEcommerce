import { spawn } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { invalidate } from '../utils/memoryCache.js';
import { getCurrentGitInfo } from './systemUpdate.service.js';

const { EJSON } = mongoose.mongo.BSON;

// Transient or sensitive collections skipped by default unless requested
const TRANSIENT_COLLECTIONS = new Set([
  'ai_usage_metrics',
  'aiclonejobs',
  'sessions',
]);

const ORDER_DATA_COLLECTIONS = new Set([
  'orders',
  'abandonedcarts',
  'returnrequests',
  'rma_requests',
  'shipments',
  'couriershipments',
  'paymenttransactions',
  'formsubmissions',
  'cmsformsubmissions',
]);

const CUSTOMER_DATA_COLLECTIONS = new Set([
  'users',
  'customers',
  'carts',
  'wishlists',
  'conversations',
  'messages',
  'inboxconversations',
  'inboxmessages',
  'stockalerts',
  'loyaltytransactions',
]);

const LOG_DATA_COLLECTIONS = new Set([
  'activitylogs',
  'auditlogs',
  'webstats',
  'analytics_events',
  'trackingevents',
]);

function shouldIncludeCollection(name, opts) {
  const lower = String(name || '').toLowerCase();
  if (lower.startsWith('system.')) return false;
  if (TRANSIENT_COLLECTIONS.has(lower)) return false;
  if (!opts.includeOrders && ORDER_DATA_COLLECTIONS.has(lower)) return false;
  if (!opts.includeCustomers && CUSTOMER_DATA_COLLECTIONS.has(lower)) return false;
  if (!opts.includeLogs && LOG_DATA_COLLECTIONS.has(lower)) return false;
  return true;
}

function replaceDomainRecursively(value, oldDomain, newDomain) {
  if (!oldDomain || !newDomain || oldDomain === newDomain) return value;
  if (typeof value === 'string') {
    if (!value.includes(oldDomain)) return value;
    return value.split(oldDomain).join(newDomain);
  }
  if (Array.isArray(value)) {
    return value.map((item) => replaceDomainRecursively(item, oldDomain, newDomain));
  }
  if (value && typeof value === 'object') {
    // Preserve BSON special types (ObjectId, Date, Decimal128, Binary, etc.)
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return value;
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = replaceDomainRecursively(v, oldDomain, newDomain);
    }
    return out;
  }
  return value;
}

function normalizeDomainPair(rawOld = '', rawNew = '') {
  const clean = (u) => String(u || '').trim().replace(/\/+$/, '');
  return {
    oldDomain: clean(rawOld),
    newDomain: clean(rawNew),
  };
}

export async function exportSiteBackupBuffer({
  includeOrders = true,
  includeCustomers = true,
  includeLogs = false,
} = {}) {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(503, 'Database is not connected.');
  }

  const db = mongoose.connection.db;
  const colInfos = await db.listCollections({}, { nameOnly: true }).toArray();
  const opts = { includeOrders, includeCustomers, includeLogs };
  const collections = {};
  const counts = {};
  let totalDocuments = 0;

  for (const info of colInfos) {
    const colName = info.name;
    if (!shouldIncludeCollection(colName, opts)) continue;
    const docs = await db.collection(colName).find({}).toArray();
    collections[colName] = docs;
    counts[colName] = docs.length;
    totalDocuments += docs.length;
  }

  const git = await getCurrentGitInfo();
  const payload = {
    manifest: {
      format: 'cloudecommerce-backup-v1',
      createdAt: new Date().toISOString(),
      appName: env.appName,
      sourceUrl: env.serverUrl || env.clientUrl,
      gitCommit: git?.shortCommit || null,
      options: opts,
      collectionCounts: counts,
      totalDocuments,
    },
    collections,
  };

  // EJSON preserves ObjectId, Date, Decimal128, Binary accurately without external mongodump binary
  const ejsonStr = EJSON.stringify(payload, { relaxed: false });
  const gzipped = zlib.gzipSync(Buffer.from(ejsonStr, 'utf8'), { level: 6 });

  const safeSlug = String(env.appName || 'store')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const stamp = new Date().toISOString().slice(0, 10);
  const modeTag = includeOrders && includeCustomers ? 'full' : 'blueprint';
  const filename = `${safeSlug || 'site'}-${modeTag}-backup-${stamp}.json.gz`;

  return { buffer: gzipped, filename, manifest: payload.manifest };
}

export async function importSiteBackupFile({
  filePath,
  originalName = '',
  mode = 'MERGE',
  oldDomain = '',
  newDomain = '',
} = {}) {
  if (!filePath || !fs.existsSync(filePath)) {
    throw new ApiError(400, 'Backup file is required.');
  }
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(503, 'Database is not connected.');
  }

  const rawBuf = fs.readFileSync(filePath);
  const isGzip =
    (rawBuf.length >= 2 && rawBuf[0] === 0x1f && rawBuf[1] === 0x8b) ||
    String(originalName).toLowerCase().endsWith('.gz');

  let jsonStr;
  try {
    jsonStr = isGzip ? zlib.gunzipSync(rawBuf).toString('utf8') : rawBuf.toString('utf8');
  } catch {
    throw new ApiError(400, 'Could not decompress backup file. Make sure it is a valid .json or .json.gz export.');
  }

  let parsed;
  try {
    parsed = EJSON.parse(jsonStr, { relaxed: false });
  } catch {
    throw new ApiError(400, 'Invalid backup JSON/EJSON format.');
  }

  if (
    !parsed ||
    parsed?.manifest?.format !== 'cloudecommerce-backup-v1' ||
    !parsed?.collections ||
    typeof parsed.collections !== 'object'
  ) {
    throw new ApiError(400, 'Unsupported backup format (expected cloudecommerce-backup-v1).');
  }

  const safeMode = String(mode || 'MERGE').toUpperCase() === 'REPLACE' ? 'REPLACE' : 'MERGE';
  const domainPair = normalizeDomainPair(oldDomain, newDomain);
  const db = mongoose.connection.db;

  const summary = {
    mode: safeMode,
    collectionsProcessed: 0,
    documentsUpserted: 0,
    documentsInserted: 0,
    domainRewritten: Boolean(domainPair.oldDomain && domainPair.newDomain && domainPair.oldDomain !== domainPair.newDomain),
    sourceManifest: parsed.manifest,
    details: {},
  };

  for (const [colName, rawDocs] of Object.entries(parsed.collections)) {
    if (!colName || colName.startsWith('system.') || !Array.isArray(rawDocs)) continue;

    const docs = summary.domainRewritten
      ? rawDocs.map((d) => replaceDomainRecursively(d, domainPair.oldDomain, domainPair.newDomain))
      : rawDocs;

    const col = db.collection(colName);
    if (safeMode === 'REPLACE') {
      await col.deleteMany({});
      if (docs.length > 0) {
        await col.insertMany(docs, { ordered: false });
      }
      summary.documentsInserted += docs.length;
      summary.details[colName] = docs.length;
    } else {
      if (docs.length > 0) {
        const ops = docs.map((doc) => {
          if (doc && doc._id !== undefined) {
            return {
              replaceOne: {
                filter: { _id: doc._id },
                replacement: doc,
                upsert: true,
              },
            };
          }
          return { insertOne: { document: doc } };
        });
        await col.bulkWrite(ops, { ordered: false });
      }
      summary.documentsUpserted += docs.length;
      summary.details[colName] = docs.length;
    }
    summary.collectionsProcessed += 1;
  }

  await invalidate('');
  return summary;
}

export function streamUploadsArchive(res) {
  const uploadsDir = path.resolve('uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const safeSlug = String(env.appName || 'store')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const filename = `${safeSlug || 'site'}-uploads-${stamp}.tar.gz`;

  res.setHeader('Content-Type', 'application/gzip');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  const tar = spawn('tar', ['-czf', '-', '-C', uploadsDir, '.'], {
    windowsHide: true,
  });

  tar.stdout.pipe(res);
  tar.stderr.on('data', () => {});
  tar.on('error', () => {
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'tar utility not available on this server.' });
    }
  });
}

export async function importUploadsArchive(filePath) {
  if (!filePath || !fs.existsSync(filePath)) {
    throw new ApiError(400, 'Uploads archive (.tar.gz) is required.');
  }

  const uploadsDir = path.resolve('uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // First validate archive entries to block path traversal (Zip Slip / Tar Slip)
  const listOutput = await new Promise((resolve, reject) => {
    const child = spawn('tar', ['-tzf', filePath], { windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (c) => { stdout += c.toString(); });
    child.stderr.on('data', (c) => { stderr += c.toString(); });
    child.on('error', () => reject(new ApiError(500, 'tar utility is not available on this server.')));
    child.on('close', (code) => {
      if (code !== 0) reject(new ApiError(400, stderr || 'Invalid .tar.gz archive.'));
      else resolve(stdout);
    });
  });

  const entries = listOutput.split(/\r?\n/).filter(Boolean);
  for (const entry of entries) {
    const norm = entry.replace(/\\/g, '/');
    if (norm.startsWith('/') || norm.includes('../') || norm === '..') {
      throw new ApiError(400, `Unsafe archive path detected: ${entry}`);
    }
  }

  await new Promise((resolve, reject) => {
    const child = spawn('tar', ['-xzf', filePath, '-C', uploadsDir], { windowsHide: true });
    let stderr = '';
    child.stderr.on('data', (c) => { stderr += c.toString(); });
    child.on('error', () => reject(new ApiError(500, 'tar utility is not available on this server.')));
    child.on('close', (code) => {
      if (code !== 0) reject(new ApiError(500, stderr || 'Failed to extract uploads archive.'));
      else resolve();
    });
  });

  return { extractedEntries: entries.length, uploadsDir };
}

export function generateNewSiteBundle({
  domain = '',
  appName = 'New Store',
  port = 5001,
  installDir = '',
  pm2Name = '',
  mongoUri = '',
  redisUrl = '',
  branch = 'main',
  repoUrl = 'https://github.com/devceerdhg/cloudEcommerce.git',
  withNginx = true,
  withSsl = true,
} = {}) {
  const cleanDomain = String(domain || 'newstore.com')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const slug = cleanDomain
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'newstore';
  const dbName = slug.replace(/-/g, '_').slice(0, 40);
  const safePort = Number(port) > 0 && Number(port) < 65536 ? Number(port) : 5001;
  const finalDir = String(installDir || `/var/www/${cleanDomain}`).trim();
  const finalPm2 = String(pm2Name || `ecommerce-${slug}`).trim();
  const finalMongo = String(mongoUri || `mongodb://127.0.0.1:27017/${dbName}`).trim();
  const finalBranch = String(branch || 'main').trim();
  const finalRepo = String(repoUrl || 'https://github.com/devceerdhg/cloudEcommerce.git').trim();
  const finalName = String(appName || 'New Store').trim();

  const jwtAccess = crypto.randomBytes(36).toString('hex');
  const jwtRefresh = crypto.randomBytes(36).toString('hex');
  const tfaKey = crypto.randomBytes(24).toString('hex');

  const envContent = [
    `PORT=${safePort}`,
    `NODE_ENV=production`,
    `APP_NAME=${finalName}`,
    `LOG_LEVEL=info`,
    ``,
    `MONGO_URI=${finalMongo}`,
    `REDIS_URL=${String(redisUrl || '').trim()}`,
    `CLIENT_URL=https://${cleanDomain}`,
    `CORS_ORIGINS=https://${cleanDomain},https://www.${cleanDomain}`,
    `SERVER_URL=https://${cleanDomain}`,
    `TRUST_PROXY=2`,
    ``,
    `JWT_ACCESS_SECRET=${jwtAccess}`,
    `JWT_REFRESH_SECRET=${jwtRefresh}`,
    `JWT_ACCESS_EXPIRES_IN=15m`,
    `JWT_REFRESH_EXPIRES_IN=7d`,
    `TWO_FACTOR_ENC_KEY=${tfaKey}`,
    ``,
    `STORAGE_DRIVER=local`,
    ``,
    `UPDATE_BRANCH=${finalBranch}`,
    `PM2_APP_NAME=${finalPm2}`,
  ].join('\n');

  const installCommand = [
    `bash scripts/setup-new-site.sh`,
    `--domain "${cleanDomain}"`,
    `--app-name "${finalName}"`,
    `--port ${safePort}`,
    `--dir "${finalDir}"`,
    `--pm2-name "${finalPm2}"`,
    `--mongo-uri "${finalMongo}"`,
    redisUrl ? `--redis-url "${String(redisUrl).trim()}"` : '',
    `--repo "${finalRepo}"`,
    `--branch "${finalBranch}"`,
    withNginx ? '--with-nginx' : '',
    withSsl ? '--with-ssl' : '',
  ]
    .filter(Boolean)
    .join(' \\\n  ');

  const nginxConfig = `server {
    listen 80;
    server_name ${cleanDomain} www.${cleanDomain};

    client_max_body_size 100M;
    root ${finalDir}/frontend/dist;
    index index.html;

    location /uploads/ {
        alias ${finalDir}/backend/uploads/;
        expires 30d;
        add_header Cache-Control "public";
    }

    location /api/v1/orders/admin/stream {
        proxy_pass http://127.0.0.1:${safePort};
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 86400s;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:${safePort};
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }

    location = /index.html {
        add_header Cache-Control "no-cache";
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}`;

  const fleetLine = `local|${finalDir}|${finalPm2}|${safePort}|${finalBranch}`;

  return {
    domain: cleanDomain,
    installCommand,
    envContent,
    nginxConfig,
    fleetLine,
  };
}
