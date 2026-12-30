import { Router } from 'express';
import {
  createAttribute,
  deleteAttribute,
  getAdminAttributes,
  getPublicAttributes,
  updateAttribute,
} from '../controllers/attribute.controller.js';
import { protect, requireAnyPermission, requirePermission } from '../middlewares/auth.middleware.js';
import { publicCache } from '../utils/memoryCache.js';

const router = Router();

router.get('/', publicCache(60), getPublicAttributes);
router.get('/admin', protect, requireAnyPermission('attributes.manage', 'products.view'), getAdminAttributes);
router.post('/', protect, requirePermission('attributes.manage'), createAttribute);
router.patch('/:id', protect, requirePermission('attributes.manage'), updateAttribute);
router.delete('/:id', protect, requirePermission('attributes.manage'), deleteAttribute);

export default router;
