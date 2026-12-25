import { Router } from 'express';
import {
  getAdminStoreConfig,
  getInjectedIndexHtml,
  getStoreConfig,
  resetStoreConfig,
  updateStoreConfig,
} from '../controllers/storeConfig.controller.js';
import { authorize, requirePermission, requireStaff, protect } from '../middlewares/auth.middleware.js';
import { publicCache } from '../utils/memoryCache.js';

const router = Router();

router.get('/index-html', getInjectedIndexHtml);
router.get('/', publicCache(30), getStoreConfig);
router.get('/admin', protect, requireStaff, getAdminStoreConfig);
router.put('/', protect, requirePermission('settings.manage'), updateStoreConfig);
router.delete('/', protect, authorize('ADMIN'), resetStoreConfig);

export default router;
