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
  requirePermission,
  requireStaff,
} from '../middlewares/auth.middleware.js';

const router = Router();

// Public storefront endpoints
router.post('/capture', optionalProtect, captureAbandonedCheckout);
router.get('/recover/:token', recoverAbandonedCheckout);

// Admin / Staff endpoints
router.use(protect, requireStaff);

router.get('/', requirePermission('abandoned_carts.view'), listAbandonedCheckouts);
router.get('/config', requirePermission('abandoned_carts.view'), getConfig);
router.patch('/config', requireAnyPermission('abandoned_carts.contact', 'settings.checkout'), updateConfig);
router.post('/run-sweep', requirePermission('abandoned_carts.contact'), triggerSweep);
router.post('/:id/send', requirePermission('abandoned_carts.contact'), sendManualRecovery);
router.patch('/:id', requireAnyPermission('abandoned_carts.claim_assign', 'abandoned_carts.contact', 'abandoned_carts.convert'), updateAbandonedCheckout);
router.delete('/:id', requireAnyPermission('abandoned_carts.export_delete', 'orders.delete'), deleteAbandonedCheckout);

export default router;
