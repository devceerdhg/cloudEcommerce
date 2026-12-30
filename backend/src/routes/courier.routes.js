import { Router } from 'express';
import {
  checkCourierBalance,
  courierWebhook,
  createCourier,
  deleteCourier,
  dispatchOrdersToCourier,
  getCourierLedger,
  listCouriers,
  markCourierSettlements,
  syncCourierStatuses,
  testCourierConnection,
  updateCourier,
} from '../controllers/courier.controller.js';
import { protect, requireAnyPermission, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

// Public webhook endpoint for courier push status updates (CarryBee, Steadfast, Pathao, RedX)
router.post('/webhook/:providerId', courierWebhook);

router.use(protect, requireStaff);

router.get('/', requireAnyPermission('couriers.view', 'couriers.api_config', 'orders.view'), listCouriers);
router.post('/', requireAnyPermission('couriers.api_config', 'couriers.accounts_manage'), createCourier);
router.get('/ledger', requireAnyPermission('couriers.cod_overview', 'finance.settlements_view', 'couriers.view', 'orders.view'), getCourierLedger);
router.post('/dispatch', requireAnyPermission('couriers.book', 'couriers.bulk_book'), dispatchOrdersToCourier);
router.post('/sync-status', requireAnyPermission('couriers.book', 'couriers.view', 'couriers.cancel_modify'), syncCourierStatuses);
router.post('/settlements/mark', requirePermission('finance.settlements_reconcile'), markCourierSettlements);
router.patch('/:providerId', requireAnyPermission('couriers.api_config', 'couriers.accounts_manage'), updateCourier);
router.delete('/:providerId', requirePermission('couriers.api_config'), deleteCourier);
router.post('/:providerId/balance', requireAnyPermission('couriers.cod_overview', 'couriers.api_config', 'finance.settlements_view'), checkCourierBalance);
router.post('/:providerId/test', requirePermission('couriers.api_config'), testCourierConnection);

export default router;
