import { Router } from 'express';
import {
  clearAdminTrackingLogs,
  getAdminTrackingAnalytics,
  getAdminTrackingConfig,
  getPublicConfig,
  relayBrowserEvent,
  sendAdminTestEvent,
  updateAdminTrackingConfig,
} from '../controllers/tracking.controller.js';
import { requirePermission, requireStaff, optionalProtect, protect } from '../middlewares/auth.middleware.js';
import { publicCache } from '../utils/memoryCache.js';

const router = Router();

// Public storefront endpoints
router.get('/public-config', publicCache(30), getPublicConfig);
router.post('/event', optionalProtect, relayBrowserEvent);

// Admin configuration, diagnostics & attribution endpoints
router.get('/admin/config', protect, requirePermission('tracking.manage'), getAdminTrackingConfig);
router.put('/admin/config', protect, requirePermission('tracking.manage'), updateAdminTrackingConfig);
router.post('/admin/test-event', protect, requirePermission('tracking.manage'), sendAdminTestEvent);
router.get('/admin/analytics', protect, requirePermission('tracking.manage'), getAdminTrackingAnalytics);
router.delete('/admin/logs', protect, requirePermission('tracking.manage'), clearAdminTrackingLogs);

export default router;
