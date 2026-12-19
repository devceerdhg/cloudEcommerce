import { Router } from 'express';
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
  protect,
  requireAnyPermission,
  requireStaff,
} from '../middlewares/auth.middleware.js';

const router = Router();

// Public storefront endpoints (Thank You page)
router.get('/order/:orderNumber', getOrderUpsells);
router.post('/order/:orderNumber/impressions', recordUpsellImpressions);
router.post('/order/:orderNumber/accept/:upsellId', acceptOrderUpsell);
router.post('/order/:orderNumber/decline/:upsellId', declineOrderUpsell);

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
