import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getProductBySlug,
  getProducts,
  updateProduct,
} from '../controllers/product.controller.js';
import { getProductReviews, upsertProductReview } from '../controllers/review.controller.js';
import { authorize, protect } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createProductSchema, updateProductSchema } from '../validators/product.validator.js';
import { createReviewSchema } from '../validators/review.validator.js';

import { publicCache } from '../utils/memoryCache.js';

const router = Router();

router.get('/', publicCache(30), getProducts);
router.get('/:productId/reviews', getProductReviews);
router.post('/:productId/reviews', protect, validate(createReviewSchema), upsertProductReview);
router.get('/:slug', publicCache(30), getProductBySlug);

router.post('/', protect, authorize('ADMIN'), validate(createProductSchema), createProduct);
router.patch('/:id', protect, authorize('ADMIN'), validate(updateProductSchema), updateProduct);
router.delete('/:id', protect, authorize('ADMIN'), deleteProduct);

export default router;
