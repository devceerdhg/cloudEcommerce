import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  getCategories,
  getCategoryBySlug,
  updateCategory,
} from '../controllers/category.controller.js';
import { authorize, protect } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validator.js';

const router = Router();

router.get('/', getCategories);
router.get('/:slug', getCategoryBySlug);

router.post('/', protect, authorize('ADMIN'), validate(createCategorySchema), createCategory);
router.patch('/:id', protect, authorize('ADMIN'), validate(updateCategorySchema), updateCategory);
router.delete('/:id', protect, authorize('ADMIN'), deleteCategory);

export default router;
