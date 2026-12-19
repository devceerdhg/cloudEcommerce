import { Router } from 'express';
import {
  captureAbandonedCheckout,
  deleteAbandonedCheckout,
  getConfig,
  listAbandonedCheckouts,
  recoverAbandonedCheckout,
  sendManualRecovery,
  triggerSweep,
  updateAbandonedCheckout,
  updateConfig,
} from '../controllers/abandonedCart.controller.js';
import {
  optionalProtect,
  protect,
  requireAnyPermission,
  requireStaff,
} from '../middlewares/auth.middleware.js';

const router = Router();

// Public storefront endpoints
router.post('/capture', optionalProtect, captureAbandonedCheckout);
router.get('/recover/:token', recoverAbandonedCheckout);

// Admin / Staff endpoints
router.use(protect, requireStaff);

router.get('/', requireAnyPermission('orders.view', 'campaigns.manage'), listAbandonedCheckouts);
router.get('/config', requireAnyPermission('orders.view', 'campaigns.manage', 'settings.manage'), getConfig);
router.patch('/config', requireAnyPermission('campaigns.manage', 'settings.manage'), updateConfig);
router.post('/run-sweep', requireAnyPermission('orders.edit', 'campaigns.manage', 'settings.manage'), triggerSweep);
router.post('/:id/send', requireAnyPermission('orders.edit', 'campaigns.manage'), sendManualRecovery);
router.patch('/:id', requireAnyPermission('orders.edit', 'campaigns.manage'), updateAbandonedCheckout);
router.delete('/:id', requireAnyPermission('orders.delete', 'campaigns.manage'), deleteAbandonedCheckout);

export default router;
