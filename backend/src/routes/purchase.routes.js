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
import { protect, requireAnyPermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/suppliers', requireAnyPermission('suppliers.view', 'suppliers.manage', 'purchase_orders.create', 'finance.view'), getSuppliersHandler);
router.post('/suppliers', requireAnyPermission('suppliers.manage', 'finance.manage'), createSupplierHandler);
router.patch('/suppliers/:id', requireAnyPermission('suppliers.manage', 'finance.manage'), updateSupplierHandler);

router.get('/', requireAnyPermission('purchase_orders.create', 'purchase_orders.approve', 'purchase_orders.receive', 'inventory.view', 'finance.view'), getPurchasesHandler);
router.post('/', requireAnyPermission('purchase_orders.create', 'finance.manage'), createPurchaseHandler);
router.post('/:id/order', requireAnyPermission('purchase_orders.approve', 'purchase_orders.create', 'finance.manage'), markPurchaseOrderedHandler);
router.post('/:id/receive', requireAnyPermission('purchase_orders.receive', 'inventory.adjust_stock', 'finance.manage'), receivePurchaseGoodsHandler);
router.post('/:id/cancel', requireAnyPermission('purchase_orders.approve', 'purchase_orders.create', 'finance.manage'), cancelPurchaseHandler);
router.post('/:id/pay', requireAnyPermission('finance.due_bills_manage', 'finance.manage'), payPurchaseDueHandler);

export default router;
