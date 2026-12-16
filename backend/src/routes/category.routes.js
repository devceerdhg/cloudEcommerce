import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  getCategories,
  getCategoryBySlug,
  updateCategory,
} from '../controllers/category.controller.js';
import { requirePermission, requireStaff, protect } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validator.js';

import { publicCache } from '../utils/memoryCache.js';

const router = Router();

router.get('/', publicCache(60), getCategories);
router.get('/:slug', publicCache(60), getCategoryBySlug);

router.post('/', protect, requirePermission('categories.manage'), validate(createCategorySchema), createCategory);
router.patch('/:id', protect, requirePermission('categories.manage'), validate(updateCategorySchema), updateCategory);
router.delete('/:id', protect, requirePermission('categories.manage'), deleteCategory);

export default router;
