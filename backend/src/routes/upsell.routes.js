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
  requireStaff,
} from '../middlewares/auth.middleware.js';

const router = Router();

const upsellPublicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRateLimitStore('rl:upsell:'),
  message: { success: false, message: 'Too many offer requests. Please wait a moment and try again.' },
});

// Public storefront endpoints (Thank You page — requires valid orderToken or order owner/staff)
router.get('/order/:orderNumber', upsellPublicLimiter, optionalProtect, getOrderUpsells);
router.post('/order/:orderNumber/impressions', upsellPublicLimiter, optionalProtect, recordUpsellImpressions);
router.post('/order/:orderNumber/accept/:upsellId', upsellPublicLimiter, optionalProtect, acceptOrderUpsell);
router.post('/order/:orderNumber/decline/:upsellId', upsellPublicLimiter, optionalProtect, declineOrderUpsell);

// Admin / Staff management endpoints
router.use(protect, requireStaff);

router.get('/', requireAnyPermission('campaigns.manage', 'orders.view', 'settings.manage'), adminListUpsells);
router.get('/config', requireAnyPermission('campaigns.manage', 'orders.view', 'settings.manage'), adminGetConfig);
router.patch('/config', requireAnyPermission('campaigns.manage', 'settings.manage'), adminUpdateConfig);
router.get('/analytics', requireAnyPermission('campaigns.manage', 'orders.view', 'analytics.view'), adminGetAnalytics);
router.post('/', requireAnyPermission('campaigns.manage', 'settings.manage'), adminCreateUpsell);
router.patch('/:id', requireAnyPermission('campaigns.manage', 'settings.manage'), adminUpdateUpsell);
router.delete('/:id', requireAnyPermission('campaigns.manage', 'settings.manage'), adminDeleteUpsell);

export default router;
