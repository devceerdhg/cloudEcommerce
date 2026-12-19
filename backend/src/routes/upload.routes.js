import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import { requirePermission, requireStaff, protect } from '../middlewares/auth.middleware.js';
import { uploadMemory } from '../middlewares/upload.middleware.js';
import {
  downloadAndOptimizeToWebp,
  normalizeExternalImageUrl,
  optimizeBufferToWebp,
  UPLOAD_DIR,
} from '../utils/imageOptimizer.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post(
  '/images',
  protect,
  requireStaff,
  uploadMemory.array('images', 8),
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
  requireStaff,
  asyncHandler(async (_req, res) => {
    const entries = await fs.promises.readdir(UPLOAD_DIR, { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const fullPath = path.join(UPLOAD_DIR, entry.name);
      const stat = await fs.promises.stat(fullPath);
      const ext = path.extname(entry.name).toLowerCase().replace('.', '') || 'img';
      files.push({
        filename: entry.name,
        url: `/uploads/${entry.name}`,
        sizeBytes: stat.size,
        format: ext,
        createdAt: stat.birthtime || stat.mtime,
      });
    }

    files.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res.status(200).json(new ApiResponse(200, { files }, 'Media library fetched'));
  })
);

router.delete(
  '/media/:filename',
  protect,
  requirePermission('media.manage'),
  asyncHandler(async (req, res) => {
    const safeName = path.basename(req.params.filename);
    const targetPath = path.join(UPLOAD_DIR, safeName);
    if (!fs.existsSync(targetPath)) {
      throw new ApiError(404, 'Media file not found');
    }
    await fs.promises.unlink(targetPath);
    return res.status(200).json(new ApiResponse(200, null, 'Media file deleted'));
  })
);

router.post(
  '/media/bulk-delete',
  protect,
  requirePermission('media.manage'),
  asyncHandler(async (req, res) => {
    const rawNames = Array.isArray(req.body?.filenames) ? req.body.filenames : [];
    if (rawNames.length === 0) {
      throw new ApiError(400, 'Please select at least one media file to delete');
    }

    const uniqueNames = [...new Set(rawNames.map((n) => path.basename(String(n || '').trim())).filter(Boolean))];
    const deleted = [];
    const failed = [];

    for (const safeName of uniqueNames) {
      const targetPath = path.join(UPLOAD_DIR, safeName);
      try {
        if (!fs.existsSync(targetPath)) {
          failed.push(safeName);
          continue;
        }
        await fs.promises.unlink(targetPath);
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
  requireStaff,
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
