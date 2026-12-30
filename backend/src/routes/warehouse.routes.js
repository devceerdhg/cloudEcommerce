import { Router } from 'express';
import {
  adjustStockHandler,
  createRestockDraftPoHandler,
  createTransferHandler,
  createWarehouseHandler,
  dispatchTransferHandler,
  getRestockSuggestionsHandler,
  listMovementsHandler,
  listTransfersHandler,
  listWarehouseStockHandler,
  listWarehousesHandler,
  receiveTransferHandler,
  stocktakeHandler,
  updateWarehouseHandler,
} from '../controllers/warehouse.controller.js';
import { protect, requireAnyPermission, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();
router.use(protect, requireStaff);

router.get('/', requireAnyPermission('inventory.view', 'warehouses.manage', 'products.view'), listWarehousesHandler);
router.post('/', requirePermission('warehouses.manage'), createWarehouseHandler);
router.patch('/:id', requirePermission('warehouses.manage'), updateWarehouseHandler);

router.get('/stock', requireAnyPermission('inventory.view', 'products.view'), listWarehouseStockHandler);
router.post('/stock/adjust', requirePermission('inventory.adjust_stock'), adjustStockHandler);
router.post('/stocktake', requirePermission('inventory.adjust_stock'), stocktakeHandler);

router.get('/movements', requireAnyPermission('inventory.view', 'products.view', 'activity.view'), listMovementsHandler);

router.get('/restock-suggestions', requireAnyPermission('inventory.view', 'purchase_orders.create', 'products.view'), getRestockSuggestionsHandler);
router.post('/restock-draft-po', requirePermission('purchase_orders.create'), createRestockDraftPoHandler);

router.get('/transfers', requireAnyPermission('inventory.view', 'inventory.transfer', 'products.view'), listTransfersHandler);
router.post('/transfers', requirePermission('inventory.transfer'), createTransferHandler);
router.post('/transfers/:id/dispatch', requirePermission('inventory.transfer'), dispatchTransferHandler);
router.post('/transfers/:id/receive', requirePermission('inventory.transfer'), receiveTransferHandler);

export default router;
