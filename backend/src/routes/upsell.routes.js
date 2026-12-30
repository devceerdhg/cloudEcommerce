import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createRateLimitStore } from '../config/redis.js';
import {
  acceptOrderUpsell,
  adminCreateUpsell,
  adminDeleteUpsell,
  adminGetAnalytics,
  adminGetConfig,
  adminListUpsells,
  adminUpdateConfig,
  adminUpdateUpsell,
  declineOrderUpsell,
  getOrderUpsells,
  recordUpsellImpressions,
} from '../controllers/upsell.controller.js';
import {
  optionalProtect,
  protect,
  requireAnyPermission,
  requirePermission,
  requireStaff,
} from '../middlewares/auth.middleware.js';
import { requireModule, softModuleGate } from '../middlewares/moduleGate.middleware.js';
import { ApiResponse } from '../utils/ApiResponse.js';

const router = Router();

const upsellPublicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRateLimitStore('rl:upsell:'),
  message: { success: false, message: 'Too many offer requests. Please wait a moment and try again.' },
});

// Public storefront endpoints (soft-gated so Thank You page stays error-free when upsells disabled)
router.get(
  '/order/:orderNumber',
  softModuleGate('upsells', (_req, res) =>
    res.status(200).json(new ApiResponse(200, { enabled: false, offers: [], upsells: [] }, 'OK'))
  ),
  upsellPublicLimiter,
  optionalProtect,
  getOrderUpsells
);
router.post(
  '/order/:orderNumber/impressions',
  softModuleGate('upsells', (_req, res) => res.status(200).json(new ApiResponse(200, { ok: true }, 'OK'))),
  upsellPublicLimiter,
  optionalProtect,
  recordUpsellImpressions
);
router.post(
  '/order/:orderNumber/accept/:upsellId',
  requireModule('upsells'),
  upsellPublicLimiter,
  optionalProtect,
  acceptOrderUpsell
);
router.post(
  '/order/:orderNumber/decline/:upsellId',
  softModuleGate('upsells', (_req, res) => res.status(200).json(new ApiResponse(200, { ok: true }, 'OK'))),
  upsellPublicLimiter,
  optionalProtect,
  declineOrderUpsell
);

// Admin / Staff management endpoints
router.use(protect, requireStaff, requireModule('upsells'));

router.get('/', requirePermission('upsells.manage'), adminListUpsells);
router.get('/config', requirePermission('upsells.manage'), adminGetConfig);
router.patch('/config', requirePermission('upsells.manage'), adminUpdateConfig);
router.get('/analytics', requireAnyPermission('upsells.manage', 'analytics.view'), adminGetAnalytics);
router.post('/', requirePermission('upsells.manage'), adminCreateUpsell);
router.patch('/:id', requirePermission('upsells.manage'), adminUpdateUpsell);
router.delete('/:id', requirePermission('upsells.manage'), adminDeleteUpsell);

export default router;
