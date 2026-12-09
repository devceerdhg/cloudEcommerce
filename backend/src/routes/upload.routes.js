import { Router } from 'express';
import { authorize, protect } from '../middlewares/auth.middleware.js';
import { upload } from '../middlewares/upload.middleware.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';

const router = Router();

router.post(
  '/images',
  protect,
  authorize('ADMIN'),
  upload.array('images', 6),
  (req, res) => {
    if (!req.files || req.files.length === 0) {
      throw new ApiError(400, 'Please upload at least one image');
    }

    const files = req.files.map((file, index) => ({
      url: `/uploads/${file.filename}`,
      publicId: file.filename,
      isPrimary: index === 0,
    }));

    return res.status(201).json(new ApiResponse(201, { files }, 'Images uploaded successfully'));
  }
);

export default router;
