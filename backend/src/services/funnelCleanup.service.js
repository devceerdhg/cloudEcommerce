import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { UPLOAD_DIR } from '../utils/imageOptimizer.js';

const UPLOAD_URL_REGEX = /\/uploads\/([A-Za-z0-9._-]+)(?:[?#][^\s"'`<>)]*)?/g;
const SAFE_FILENAME_REGEX = /^[A-Za-z0-9._-]+$/;

/**
 * Recursively collects all `/uploads/<filename>` filenames from strings,
 * arrays, and plain objects (including rawHtml, builderData, content, seo, etc.).
 */
export function extractUploadFilenamesFromValue(value, targetSet = new Set(), seen = new WeakSet()) {
  if (value == null) return targetSet;

  if (typeof value === 'string') {
    if (!value.includes('/uploads/')) return targetSet;
    UPLOAD_URL_REGEX.lastIndex = 0;
    let match;
    while ((match = UPLOAD_URL_REGEX.exec(value)) !== null) {
      const rawName = match[1];
      const safeName = path.basename(rawName);
      if (
        safeName &&
        safeName !== '.' &&
        safeName !== '..' &&
        !safeName.includes('..') &&
        SAFE_FILENAME_REGEX.test(safeName)
      ) {
        targetSet.add(safeName);
      }
    }
    return targetSet;
  }

  if (typeof value !== 'object') return targetSet;
  if (value instanceof Date || value instanceof RegExp) return targetSet;
  if (value._bsontype === 'ObjectId' || value._bsontype === 'ObjectID') return targetSet;
  if (seen.has(value)) return targetSet;
  seen.add(value);

  if (Array.isArray(value)) {
    for (const item of value) {
      extractUploadFilenamesFromValue(item, targetSet, seen);
    }
    return targetSet;
  }

  for (const key of Object.keys(value)) {
    extractUploadFilenamesFromValue(value[key], targetSet, seen);
  }
  return targetSet;
}

/**
 * Extracts all unique local upload filenames referenced anywhere in a Funnel document
 * (including rawHtml, htmlRevisions, builderData, content, sections, seo, packages, orderBumps).
 */
export function collectFunnelUploadFilenames(funnelDoc) {
  const filenames = new Set();
  if (!funnelDoc) return [];

  extractUploadFilenamesFromValue(funnelDoc.seo, filenames);
  extractUploadFilenamesFromValue(funnelDoc.rawHtml, filenames);
  extractUploadFilenamesFromValue(funnelDoc.htmlRevisions, filenames);
  extractUploadFilenamesFromValue(funnelDoc.builderData, filenames);
  extractUploadFilenamesFromValue(funnelDoc.content, filenames);
  extractUploadFilenamesFromValue(funnelDoc.sections, filenames);
  extractUploadFilenamesFromValue(funnelDoc.packages, filenames);
  extractUploadFilenamesFromValue(funnelDoc.orderBumps, filenames);

  return [...filenames];
}

const REFERENCE_COLLECTIONS = [
  { name: 'funnels', excludeIdField: true },
  { name: 'products', excludeIdField: false },
  { name: 'categories', excludeIdField: false },
  { name: 'cmspages', excludeIdField: false },
  { name: 'cmsposts', excludeIdField: false },
  { name: 'cmsthemetemplates', excludeIdField: false },
  { name: 'campaigns', excludeIdField: false },
  { name: 'storeconfigs', excludeIdField: false },
  { name: 'users', excludeIdField: false },
  { name: 'reviews', excludeIdField: false },
];

/**
 * Determines which of `candidateFilenames` are NOT referenced by any other
 * document in MongoDB. Protects shared images (e.g., product images, store logo,
 * or images reused across multiple funnels or CMS pages).
 */
async function findReferencedFilenames(candidateFilenames, excludedFunnelId, db) {
  const referenced = new Set();
  if (!db || candidateFilenames.length === 0) return referenced;

  const remaining = new Set(candidateFilenames);
  const targetObjectId =
    excludedFunnelId && mongoose.Types.ObjectId.isValid(excludedFunnelId)
      ? new mongoose.Types.ObjectId(excludedFunnelId)
      : null;

  for (const { name, excludeIdField } of REFERENCE_COLLECTIONS) {
    if (remaining.size === 0) break;

    let exists = false;
    try {
      const cols = await db.listCollections({ name }).toArray();
      exists = cols.length > 0;
    } catch {
      exists = false;
    }
    if (!exists) continue;

    const filter = excludeIdField && targetObjectId ? { _id: { $ne: targetObjectId } } : {};
    const cursor = db.collection(name).find(filter);

    for await (const doc of cursor) {
      if (remaining.size === 0) break;
      const serialized = JSON.stringify(doc);
      if (!serialized.includes('/uploads/')) continue;

      for (const fname of [...remaining]) {
        if (serialized.includes(`/uploads/${fname}`)) {
          referenced.add(fname);
          remaining.delete(fname);
        }
      }
    }
  }

  return referenced;
}

/**
 * Cleans up all associated static files and orphan metadata when a funnel is deleted.
 * Never deletes customer Orders (preserves financial/order history).
 */
export async function cleanupFunnelAssociatedData(deletedFunnel, options = {}) {
  const uploadDir = options.uploadDir || UPLOAD_DIR;
  const db = options.db || mongoose.connection?.db || null;
  const funnelId = deletedFunnel?._id?.toString() || '';
  const slug = typeof deletedFunnel?.slug === 'string' ? deletedFunnel.slug.trim() : '';

  const candidateFilenames = collectFunnelUploadFilenames(deletedFunnel);
  const deletedAssets = [];
  const skippedSharedAssets = [];
  const missingAssets = [];
  const failedAssets = [];

  if (candidateFilenames.length > 0) {
    const referenced = await findReferencedFilenames(candidateFilenames, funnelId, db);
    const resolvedUploadDir = path.resolve(uploadDir);

    for (const filename of candidateFilenames) {
      if (referenced.has(filename)) {
        skippedSharedAssets.push(filename);
        continue;
      }

      const targetPath = path.resolve(resolvedUploadDir, filename);
      // Ensure strict containment inside uploadDir
      if (!targetPath.startsWith(resolvedUploadDir + path.sep)) {
        failedAssets.push({ filename, reason: 'Invalid path' });
        continue;
      }

      try {
        const stat = await fs.promises.stat(targetPath);
        if (!stat.isFile()) {
          missingAssets.push(filename);
          continue;
        }
        await fs.promises.unlink(targetPath);
        deletedAssets.push(filename);
      } catch (err) {
        if (err?.code === 'ENOENT') {
          missingAssets.push(filename);
        } else {
          failedAssets.push({ filename, reason: err?.message || 'Delete failed' });
        }
      }
    }
  }

  let deletedFormSubmissionsCount = 0;
  if (db && slug) {
    try {
      const subResult = await db.collection('cmsformsubmissions').deleteMany({
        pageId: null,
        pageSlug: slug,
      });
      deletedFormSubmissionsCount = Number(subResult?.deletedCount || 0);
    } catch {
      // Non-fatal
    }
  }

  return {
    candidateAssetsCount: candidateFilenames.length,
    deletedAssetsCount: deletedAssets.length,
    deletedAssets,
    skippedSharedAssetsCount: skippedSharedAssets.length,
    skippedSharedAssets,
    missingAssetsCount: missingAssets.length,
    failedAssetsCount: failedAssets.length,
    deletedFormSubmissionsCount,
  };
}
