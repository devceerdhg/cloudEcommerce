import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

export const UPLOAD_DIR = path.resolve('uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export const IMAGE_PRESETS = {
  product: { width: 1000, height: 1250, defaultFit: 'cover' },
  square: { width: 800, height: 800, defaultFit: 'cover' },
  banner: { width: 1600, height: 720, defaultFit: 'cover' },
  avatar: { width: 400, height: 400, defaultFit: 'cover' },
  original: { width: 1600, height: 1600, defaultFit: 'inside' },
};

/**
 * Process an image buffer with sharp: auto-orient, resize/crop to preset,
 * strip metadata, and encode to tiny WebP.
 */
export async function optimizeBufferToWebp(buffer, options = {}) {
  const {
    preset = 'product',
    quality = 78,
    fit = null,
    prefix = 'img',
  } = options;

  const config = IMAGE_PRESETS[preset] || IMAGE_PRESETS.product;
  const resolvedFit = fit === 'inside' || fit === 'cover' ? fit : config.defaultFit;
  const clampedQuality = Math.min(95, Math.max(35, Number(quality) || 78));

  const filename = `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e6)}.webp`;
  const outputPath = path.join(UPLOAD_DIR, filename);

  const info = await sharp(buffer)
    .rotate()
    .resize(config.width, config.height, {
      fit: resolvedFit,
      position: 'attention',
      withoutEnlargement: true,
    })
    .webp({ quality: clampedQuality, effort: 4 })
    .toFile(outputPath);

  return {
    url: `/uploads/${filename}`,
    publicId: filename,
    format: 'webp',
    width: info.width,
    height: info.height,
    sizeBytes: info.size,
    originalSizeBytes: buffer.length,
    savedPercent:
      buffer.length > 0 ? Math.max(0, Math.round(((buffer.length - info.size) / buffer.length) * 100)) : 0,
  };
}

/**
 * Download an external image URL (including Google Drive share links)
 * and optimize it locally to WebP.
 */
export async function downloadAndOptimizeToWebp(rawUrl, options = {}) {
  const normalized = normalizeExternalImageUrl(rawUrl);
  const targetUrl = normalized.directUrl || rawUrl;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(targetUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'ShopBD-MediaOptimizer/1.0' },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) {
      throw new Error(`URL did not return an image (${contentType || 'unknown'})`);
    }
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length > 10 * 1024 * 1024) {
      throw new Error('Remote image exceeds 10MB download limit');
    }
    return await optimizeBufferToWebp(buffer, options);
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Convert Google Drive share links into direct embeddable image URLs.
 */
export function normalizeExternalImageUrl(rawUrl = '') {
  const trimmed = String(rawUrl).trim();
  if (!trimmed) {
    return { originalUrl: '', directUrl: '', provider: 'unknown', fileId: null };
  }

  // Match drive.google.com/file/d/<ID>/view or ?id=<ID>
  const filePathMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  const queryIdMatch = trimmed.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*id=([a-zA-Z0-9_-]+)/);
  const fileId = filePathMatch?.[1] || queryIdMatch?.[1] || null;

  if (fileId) {
    return {
      originalUrl: trimmed,
      directUrl: `https://lh3.googleusercontent.com/d/${fileId}`,
      fallbackUrl: `https://drive.google.com/uc?export=view&id=${fileId}`,
      provider: 'google-drive',
      fileId,
    };
  }

  return {
    originalUrl: trimmed,
    directUrl: trimmed,
    fallbackUrl: trimmed,
    provider: 'external-cdn',
    fileId: null,
  };
}
