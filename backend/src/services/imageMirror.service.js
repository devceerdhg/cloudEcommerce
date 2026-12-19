import crypto from 'crypto';
import dns from 'dns/promises';
import fs from 'fs/promises';
import net from 'net';
import path from 'path';
import sharp from 'sharp';

const UPLOADS_DIR = path.resolve('uploads');
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_MIRROR_COUNT = 24;
const CONCURRENCY = 5;

function isPrivateIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const p = ip.split('.').map(Number);
    return (
      p[0] === 10 ||
      p[0] === 127 ||
      p[0] === 0 ||
      (p[0] === 169 && p[1] === 254) ||
      (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) ||
      (p[0] === 100 && p[1] >= 64 && p[1] <= 127) ||
      p[0] >= 224
    );
  }
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower === '::') return true;
  if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80:')) return true;
  if (lower.startsWith('::ffff:')) return isPrivateIp(lower.replace('::ffff:', ''));
  return false;
}

async function isPublicImageUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost')
    ) {
      return false;
    }
    if (net.isIP(host)) return !isPrivateIp(host);
    const records = await dns.lookup(host, { all: true });
    return records?.length > 0 && records.every((r) => !isPrivateIp(r.address));
  } catch {
    return false;
  }
}

async function downloadAndSaveAsWebp(url) {
  const safe = await isPublicImageUrl(url);
  if (!safe) return null;

  const resp = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
    signal: AbortSignal.timeout(7000),
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
    },
  });
  if (!resp.ok) return null;
  if (resp.url && resp.url !== url) {
    const redirectSafe = await isPublicImageUrl(resp.url);
    if (!redirectSafe) return null;
  }
  const contentType = String(resp.headers.get('content-type') || '').toLowerCase();
  if (!contentType.startsWith('image/') || contentType.includes('svg')) return null;

  const arrBuf = await resp.arrayBuffer();
  if (!arrBuf || arrBuf.byteLength === 0 || arrBuf.byteLength > MAX_IMAGE_BYTES) return null;

  const hash = crypto.createHash('sha1').update(url).digest('hex').slice(0, 14);
  const fileName = `cloned-${hash}.webp`;
  const outPath = path.join(UPLOADS_DIR, fileName);

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const webpBuf = await sharp(Buffer.from(arrBuf))
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  await fs.writeFile(outPath, webpBuf);
  return `/uploads/${fileName}`;
}

function shouldMirrorUrl(url) {
  if (!url) return false;
  const trimmed = String(url).trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  // Already local or reliable royalty-free CDN — skip re-hosting
  if (/^https?:\/\/(?:images\.unsplash\.com|images\.pexels\.com|cdn\.nakfulhouse\.com|new\.nakfulhouse\.com)/i.test(trimmed)) {
    return false;
  }
  return true;
}

/**
 * Mirrors external raster images in standalone HTML to backend/uploads/cloned-*.webp
 * so hotlink blocks or source deletions never break cloned pages.
 */
export async function mirrorExternalImagesInHtml(html = '', baseUrl = '') {
  const source = String(html || '');
  const found = new Map(); // rawInHtml -> absoluteUrl

  const recordUrl = (raw) => {
    const trimmed = String(raw || '').trim();
    if (!trimmed || /^data:/i.test(trimmed)) return;
    let abs = trimmed;
    if (!/^https?:\/\//i.test(trimmed)) {
      if (!baseUrl || /^\/uploads\//i.test(trimmed)) return;
      try {
        abs = new URL(trimmed, baseUrl).toString();
      } catch {
        return;
      }
    }
    if (shouldMirrorUrl(abs) && !found.has(trimmed)) {
      found.set(trimmed, abs);
    }
  };

  const imgSrcRx = /\b(?:src|poster)=["']([^"']+)["']/gi;
  let m;
  while ((m = imgSrcRx.exec(source)) !== null) {
    recordUrl(m[1]);
  }
  const cssUrlRx = /url\(\s*["']?([^"')]+)["']?\s*\)/gi;
  while ((m = cssUrlRx.exec(source)) !== null) {
    recordUrl(m[1]);
  }

  const targets = Array.from(found.entries()).slice(0, MAX_MIRROR_COUNT);
  if (targets.length === 0) {
    return { html: source, mirroredCount: 0, failedCount: 0 };
  }

  const replacements = new Map();
  let failedCount = 0;

  for (let i = 0; i < targets.length; i += CONCURRENCY) {
    const batch = targets.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async ([rawUrl, absUrl]) => {
        try {
          const localPath = await downloadAndSaveAsWebp(absUrl);
          if (localPath) {
            replacements.set(rawUrl, localPath);
          } else {
            failedCount += 1;
          }
        } catch {
          failedCount += 1;
        }
      })
    );
  }

  let updated = source;
  for (const [remoteUrl, localPath] of replacements.entries()) {
    updated = updated.split(remoteUrl).join(localPath);
  }

  return {
    html: updated,
    mirroredCount: replacements.size,
    failedCount,
  };
}

/**
 * Mirrors an explicit list of external raster image URLs (e.g. for Visual Builder JSON)
 * into backend/uploads/cloned-*.webp and returns a Map of rawUrl -> /uploads/cloned-*.webp.
 */
export async function mirrorImageUrlsBatch(rawUrls = [], baseUrl = '') {
  const unique = new Map(); // raw -> abs
  for (const raw of Array.isArray(rawUrls) ? rawUrls : []) {
    const trimmed = String(raw || '').trim();
    if (!trimmed || /^data:/i.test(trimmed) || /^\/uploads\//i.test(trimmed)) continue;
    let abs = trimmed;
    if (!/^https?:\/\//i.test(trimmed)) {
      if (!baseUrl) continue;
      try {
        abs = new URL(trimmed, baseUrl).toString();
      } catch {
        continue;
      }
    }
    if (shouldMirrorUrl(abs) && !unique.has(trimmed)) {
      unique.set(trimmed, abs);
    }
  }

  const targets = Array.from(unique.entries()).slice(0, MAX_MIRROR_COUNT);
  const urlMap = new Map();
  let failedCount = 0;

  for (let i = 0; i < targets.length; i += CONCURRENCY) {
    const batch = targets.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async ([rawUrl, absUrl]) => {
        try {
          const localPath = await downloadAndSaveAsWebp(absUrl);
          if (localPath) {
            urlMap.set(rawUrl, localPath);
          } else {
            failedCount += 1;
          }
        } catch {
          failedCount += 1;
        }
      })
    );
  }

  return {
    urlMap,
    mirroredCount: urlMap.size,
    failedCount,
  };
}
