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
import { ackPush } from '../controllers/push.controller.js';
import { requireAnyPermission, requirePermission, optionalProtect, protect } from '../middlewares/auth.middleware.js';
import { requireModule, softModuleGate } from '../middlewares/moduleGate.middleware.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { publicCache } from '../utils/memoryCache.js';

const router = Router();

// Public: service worker push delivery receipt (HMAC-signed, no auth/session available in SW)
router.post('/push-ack', ackPush);

// Public storefront endpoints (soft-gated cleanly when meta_ads_tracking module is disabled)
router.get(
  '/public-config',
  softModuleGate('meta_ads_tracking', (_req, res) =>
    res.status(200).json(
      new ApiResponse(
        200,
        { config: { enabled: false, pixelId: '', ga4MeasurementId: '', tiktokPixelId: '' } },
        'OK'
      )
    )
  ),
  publicCache(30),
  getPublicConfig
);
router.post(
  '/event',
  softModuleGate('meta_ads_tracking', (_req, res) =>
    res.status(200).json(new ApiResponse(200, { relayed: false }, 'OK'))
  ),
  optionalProtect,
  relayBrowserEvent
);

// Admin configuration, diagnostics & attribution endpoints
router.get('/admin/config', protect, requireModule('meta_ads_tracking'), requireAnyPermission('tracking.view', 'tracking.manage'), getAdminTrackingConfig);
router.put('/admin/config', protect, requireModule('meta_ads_tracking'), requirePermission('tracking.manage'), updateAdminTrackingConfig);
router.post('/admin/test-event', protect, requireModule('meta_ads_tracking'), requirePermission('tracking.manage'), sendAdminTestEvent);
router.get('/admin/analytics', protect, requireModule('meta_ads_tracking'), requireAnyPermission('tracking.view', 'tracking.manage'), getAdminTrackingAnalytics);
router.delete('/admin/logs', protect, requireModule('meta_ads_tracking'), requirePermission('tracking.manage'), clearAdminTrackingLogs);

export default router;
