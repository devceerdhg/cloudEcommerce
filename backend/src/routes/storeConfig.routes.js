import { Router } from 'express';
import {
  getStoreConfig,
  resetStoreConfig,
  updateStoreConfig,
} from '../controllers/storeConfig.controller.js';
import { requirePermission, requireStaff, protect } from '../middlewares/auth.middleware.js';

import { publicCache } from '../utils/memoryCache.js';

const router = Router();

router.get('/', publicCache(30), getStoreConfig);
router.put('/', protect, requirePermission('settings.manage'), updateStoreConfig);
router.delete('/', protect, requirePermission('settings.manage'), resetStoreConfig);

export default router;
