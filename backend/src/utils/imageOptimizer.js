import path from 'path';
import sharp from 'sharp';
import { Category } from '../models/category.model.js';
import { Product } from '../models/product.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { User } from '../models/user.model.js';
import { deleteObject, saveObject, UPLOAD_DIR } from '../services/storage.service.js';
import { safeFetch } from './safeFetch.js';

export { UPLOAD_DIR };

export const IMAGE_PRESETS = {
  product: { width: 1000, height: 1250, defaultFit: 'cover' },
  square: { width: 800, height: 800, defaultFit: 'cover' },
  banner: { width: 1600, height: 720, defaultFit: 'cover' },
  avatar: { width: 400, height: 400, defaultFit: 'cover' },
  logo: { width: 800, height: 800, defaultFit: 'inside' },
  badge: { width: 600, height: 300, defaultFit: 'inside' },
  chat: { width: 960, height: 960, defaultFit: 'inside' },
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

  const { data: webpBuffer, info } = await sharp(buffer)
    .rotate()
    .resize(config.width, config.height, {
      fit: resolvedFit,
      position: 'attention',
      withoutEnlargement: true,
    })
    .webp({ quality: clampedQuality, effort: 4 })
    .toBuffer({ resolveWithObject: true });

  const stored = await saveObject({ filename, buffer: webpBuffer, contentType: 'image/webp' });

  return {
    url: stored.url,
    publicId: filename,
    storageDriver: stored.driver,
    format: 'webp',
    width: info.width,
    size: info.size,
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

  const response = await safeFetch(
    targetUrl,
    { headers: { 'User-Agent': 'ShopBD-MediaOptimizer/1.0' } },
    { maxRedirects: 4, timeoutMs: 15000 }
  );
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const contentLength = Number(response.headers.get('content-length') || 0);
  if (contentLength > 10 * 1024 * 1024) {
    throw new Error('Remote image exceeds 10MB download limit');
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

/**
 * Safely delete local /uploads/ files that are no longer referenced by any
 * remaining Product, Category, User avatar, or StoreConfig (CMS pages/banners).
 */
export async function cleanupUnusedUploadedImages(candidateUrls = []) {
  const localPaths = [
    ...new Set(
      (candidateUrls || [])
        .map((u) => String(u || '').trim())
        .filter((u) => u.startsWith('/uploads/'))
    ),
  ];

  if (localPaths.length === 0) {
    return { deletedFiles: 0, keptSharedFiles: 0 };
  }

  const storeConfig = await StoreConfig.findOne().lean();
  const storeConfigBlob = storeConfig ? JSON.stringify(storeConfig) : '';

  let deletedFiles = 0;
  let keptSharedFiles = 0;

  for (const url of localPaths) {
    const filename = path.basename(url);
    const [inProduct, inCategory, inUser] = await Promise.all([
      Product.exists({ 'images.url': url }),
      Category.exists({ image: url }),
      User.exists({ avatar: url }),
    ]);
    const inStoreConfig = storeConfigBlob.includes(url) || storeConfigBlob.includes(filename);

    if (inProduct || inCategory || inUser || inStoreConfig) {
      keptSharedFiles += 1;
      continue;
    }

    try {
      const removed = await deleteObject(filename);
      if (removed) deletedFiles += 1;
    } catch {
      // Ignore storage race errors
    }
  }

  return { deletedFiles, keptSharedFiles };
}
