import { Router } from 'express';
import {
  createPurchaseHandler,
  createSupplierHandler,
  getPurchasesHandler,
  getSuppliersHandler,
  payPurchaseDueHandler,
  updateSupplierHandler,
} from '../controllers/purchase.controller.js';
import { protect, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/suppliers', requirePermission('finance.view'), getSuppliersHandler);
router.post('/suppliers', requirePermission('finance.manage'), createSupplierHandler);
router.patch('/suppliers/:id', requirePermission('finance.manage'), updateSupplierHandler);

router.get('/', requirePermission('finance.view'), getPurchasesHandler);
router.post('/', requirePermission('finance.manage'), createPurchaseHandler);
router.post('/:id/pay', requirePermission('finance.manage'), payPurchaseDueHandler);

export default router;
