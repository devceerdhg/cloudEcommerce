import { Router } from 'express';
import {
  cancelPurchaseHandler,
  createPurchaseHandler,
  createSupplierHandler,
  getPurchasesHandler,
  getSuppliersHandler,
  markPurchaseOrderedHandler,
  payPurchaseDueHandler,
  receivePurchaseGoodsHandler,
  updateSupplierHandler,
} from '../controllers/purchase.controller.js';
import { protect, requireAnyPermission, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/suppliers', requireAnyPermission('suppliers.view', 'suppliers.manage', 'purchase_orders.create'), getSuppliersHandler);
router.post('/suppliers', requirePermission('suppliers.manage'), createSupplierHandler);
router.patch('/suppliers/:id', requirePermission('suppliers.manage'), updateSupplierHandler);

router.get('/', requireAnyPermission('purchase_orders.create', 'purchase_orders.approve', 'purchase_orders.receive', 'inventory.view'), getPurchasesHandler);
router.post('/', requirePermission('purchase_orders.create'), createPurchaseHandler);
router.post('/:id/order', requireAnyPermission('purchase_orders.approve', 'purchase_orders.create'), markPurchaseOrderedHandler);
router.post('/:id/receive', requireAnyPermission('purchase_orders.receive', 'inventory.adjust_stock'), receivePurchaseGoodsHandler);
router.post('/:id/cancel', requireAnyPermission('purchase_orders.approve', 'purchase_orders.create'), cancelPurchaseHandler);
router.post('/:id/pay', requirePermission('finance.due_bills_manage'), payPurchaseDueHandler);

export default router;
