import { Router } from 'express';
import {
  getAdminStoreConfig,
  getInjectedIndexHtml,
  getStoreConfig,
  resetStoreConfig,
  updateStoreConfig,
} from '../controllers/storeConfig.controller.js';
import { requirePermission, requireStaff, protect } from '../middlewares/auth.middleware.js';
import { publicCache } from '../utils/memoryCache.js';

const router = Router();

router.get('/index-html', getInjectedIndexHtml);
router.get('/', publicCache(30), getStoreConfig);
router.get('/admin', protect, requireStaff, getAdminStoreConfig);
router.put('/', protect, requireStaff, updateStoreConfig);
router.delete('/', protect, requirePermission('system.backup_updates'), resetStoreConfig);

export default router;
