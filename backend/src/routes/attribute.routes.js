import { Router } from 'express';
import {
  createAttribute,
  deleteAttribute,
  getAdminAttributes,
  getPublicAttributes,
  updateAttribute,
} from '../controllers/attribute.controller.js';
import { protect, requirePermission } from '../middlewares/auth.middleware.js';
import { publicCache } from '../utils/memoryCache.js';

const router = Router();

router.get('/', publicCache(60), getPublicAttributes);
router.get('/admin', protect, requirePermission('categories.manage'), getAdminAttributes);
router.post('/', protect, requirePermission('categories.manage'), createAttribute);
router.patch('/:id', protect, requirePermission('categories.manage'), updateAttribute);
router.delete('/:id', protect, requirePermission('categories.manage'), deleteAttribute);

export default router;
