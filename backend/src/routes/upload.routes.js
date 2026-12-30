import path from 'path';
import { Router } from 'express';
import { requirePermission, protect } from '../middlewares/auth.middleware.js';
import { uploadMemory } from '../middlewares/upload.middleware.js';
import {
  downloadAndOptimizeToWebp,
  normalizeExternalImageUrl,
  optimizeBufferToWebp,
} from '../utils/imageOptimizer.js';
import { deleteObject, isS3Enabled, listObjects } from '../services/storage.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post(
  '/images',
  protect,
  requirePermission('media.upload'),
  uploadMemory.array('images', 30),
  asyncHandler(async (req, res) => {
    if (!req.files || req.files.length === 0) {
      throw new ApiError(400, 'Please upload at least one image');
    }

    const preset = req.body.preset || 'product';
    const quality = Number(req.body.quality) || 78;
    const fit = req.body.fit || null;

    const files = await Promise.all(
      req.files.map(async (file, index) => {
        const optimized = await optimizeBufferToWebp(file.buffer, {
          preset,
          quality,
          fit,
          prefix: preset,
        });
        return {
          ...optimized,
          originalName: file.originalname,
          isPrimary: index === 0,
        };
      })
    );

    return res
      .status(201)
      .json(new ApiResponse(201, { files }, 'Images optimized to WebP and uploaded'));
  })
);

router.get(
  '/media',
  protect,
  requirePermission('media.view'),
  asyncHandler(async (_req, res) => {
    const files = await listObjects();
    return res
      .status(200)
      .json(new ApiResponse(200, { files, driver: isS3Enabled() ? 's3' : 'local' }, 'Media library fetched'));
  })
);

router.delete(
  '/media/:filename',
  protect,
  requirePermission('media.delete'),
  asyncHandler(async (req, res) => {
    const safeName = path.basename(req.params.filename);
    const removed = await deleteObject(safeName);
    if (!removed) {
      throw new ApiError(404, 'Media file not found');
    }
    return res.status(200).json(new ApiResponse(200, null, 'Media file deleted'));
  })
);

router.post(
  '/media/bulk-delete',
  protect,
  requirePermission('media.delete'),
  asyncHandler(async (req, res) => {
    const rawNames = Array.isArray(req.body?.filenames) ? req.body.filenames : [];
    if (rawNames.length === 0) {
      throw new ApiError(400, 'Please select at least one media file to delete');
    }

    const uniqueNames = [...new Set(rawNames.map((n) => path.basename(String(n || '').trim())).filter(Boolean))];
    const deleted = [];
    const failed = [];

    for (const safeName of uniqueNames) {
      try {
        const removed = await deleteObject(safeName);
        if (!removed) {
          failed.push(safeName);
          continue;
        }
        deleted.push(safeName);
      } catch {
        failed.push(safeName);
      }
    }

    return res.status(200).json(
      new ApiResponse(
        200,
        { deletedCount: deleted.length, deleted, failed },
        `Deleted ${deleted.length} media file(s)`
      )
    );
  })
);

router.post(
  '/external-helper',
  protect,
  requirePermission('media.upload'),
  asyncHandler(async (req, res) => {
    const { url, saveLocally = false, preset = 'product', quality = 78 } = req.body;
    if (!url || !String(url).trim()) {
      throw new ApiError(400, 'Image URL is required');
    }

    const normalized = normalizeExternalImageUrl(url);

    if (saveLocally) {
      try {
        const optimized = await downloadAndOptimizeToWebp(normalized.directUrl, {
          preset,
          quality,
          prefix: 'ext',
        });
        return res
          .status(201)
          .json(new ApiResponse(201, { ...normalized, localFile: optimized }, 'External image imported & optimized to WebP'));
      } catch (err) {
        throw new ApiError(400, `Could not download external image: ${err.message}`);
      }
    }

    return res.status(200).json(new ApiResponse(200, normalized, 'External URL normalized'));
  })
);

export default router;
