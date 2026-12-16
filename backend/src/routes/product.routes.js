import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getProductBySlug,
  getProducts,
  updateProduct,
} from '../controllers/product.controller.js';
import { getProductReviews, upsertProductReview } from '../controllers/review.controller.js';
import { requirePermission, requireStaff, protect } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createProductSchema, updateProductSchema } from '../validators/product.validator.js';
import { createReviewSchema } from '../validators/review.validator.js';

import { publicCache } from '../utils/memoryCache.js';

const router = Router();

router.get('/', publicCache(30), getProducts);
router.get('/:productId/reviews', getProductReviews);
router.post('/:productId/reviews', protect, validate(createReviewSchema), upsertProductReview);
router.get('/:slug', publicCache(30), getProductBySlug);

router.post('/', protect, requirePermission('products.edit'), validate(createProductSchema), createProduct);
router.patch('/:id', protect, requirePermission('products.edit'), validate(updateProductSchema), updateProduct);
router.delete('/:id', protect, requirePermission('products.delete'), deleteProduct);

export default router;
