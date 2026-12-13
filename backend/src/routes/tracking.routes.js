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
import { authorize, optionalProtect, protect } from '../middlewares/auth.middleware.js';
import { publicCache } from '../utils/memoryCache.js';

const router = Router();

// Public storefront endpoints
router.get('/public-config', publicCache(30), getPublicConfig);
router.post('/event', optionalProtect, relayBrowserEvent);

// Admin configuration, diagnostics & attribution endpoints
router.get('/admin/config', protect, authorize('ADMIN'), getAdminTrackingConfig);
router.put('/admin/config', protect, authorize('ADMIN'), updateAdminTrackingConfig);
router.post('/admin/test-event', protect, authorize('ADMIN'), sendAdminTestEvent);
router.get('/admin/analytics', protect, authorize('ADMIN'), getAdminTrackingAnalytics);
router.delete('/admin/logs', protect, authorize('ADMIN'), clearAdminTrackingLogs);

export default router;
