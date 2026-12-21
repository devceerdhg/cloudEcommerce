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
import { requirePermission, requireStaff, protect } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requirePermission('orders.edit'));

router.get('/', listCouriers);
router.post('/', createCourier);
router.get('/ledger', getCourierLedger);
router.post('/dispatch', dispatchOrdersToCourier);
router.post('/sync-status', syncCourierStatuses);
router.post('/settlements/mark', markCourierSettlements);
router.patch('/:providerId', updateCourier);
router.delete('/:providerId', deleteCourier);
router.post('/:providerId/balance', checkCourierBalance);
router.post('/:providerId/test', testCourierConnection);

export default router;
