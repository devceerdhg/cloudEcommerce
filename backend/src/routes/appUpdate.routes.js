import { Router } from 'express';
import {
  getUpdateProgressHandler,
  getUpdateStatusHandler,
  startAppUpdateHandler,
} from '../controllers/appUpdate.controller.js';
import { protect, requirePermission } from '../middlewares/auth.middleware.js';

const router = Router();

// Restricted to Super Admin or staff with system.backup_updates — zero public exposure
router.use(protect, requirePermission('system.backup_updates'));

router.get('/status', getUpdateStatusHandler);
router.get('/progress', getUpdateProgressHandler);
router.post('/apply', startAppUpdateHandler);

export default router;
