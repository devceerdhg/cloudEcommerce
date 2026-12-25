import { Router } from 'express';
import {
  checkCourierBalance,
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
import { protect, requireAnyPermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/', requireAnyPermission('couriers.view', 'couriers.api_config', 'orders.view', 'orders.edit'), listCouriers);
router.post('/', requireAnyPermission('couriers.api_config', 'couriers.accounts_manage', 'settings.manage'), createCourier);
router.get('/ledger', requireAnyPermission('couriers.cod_overview', 'finance.settlements_view', 'couriers.view', 'orders.view'), getCourierLedger);
router.post('/dispatch', requireAnyPermission('couriers.book', 'couriers.bulk_book', 'orders.edit'), dispatchOrdersToCourier);
router.post('/sync-status', requireAnyPermission('couriers.book', 'couriers.view', 'orders.edit'), syncCourierStatuses);
router.post('/settlements/mark', requireAnyPermission('finance.settlements_reconcile', 'finance.manage'), markCourierSettlements);
router.patch('/:providerId', requireAnyPermission('couriers.api_config', 'couriers.accounts_manage', 'settings.manage'), updateCourier);
router.delete('/:providerId', requireAnyPermission('couriers.api_config', 'settings.manage'), deleteCourier);
router.post('/:providerId/balance', requireAnyPermission('couriers.cod_overview', 'couriers.api_config', 'finance.settlements_view'), checkCourierBalance);
router.post('/:providerId/test', requireAnyPermission('couriers.api_config', 'settings.manage'), testCourierConnection);

export default router;
