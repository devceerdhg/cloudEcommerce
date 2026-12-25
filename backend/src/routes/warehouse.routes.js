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
import { protect, requireAnyPermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();
router.use(protect, requireStaff);

router.get('/', requireAnyPermission('inventory.view', 'warehouses.manage', 'products.view'), listWarehousesHandler);
router.post('/', requireAnyPermission('warehouses.manage', 'settings.manage'), createWarehouseHandler);
router.patch('/:id', requireAnyPermission('warehouses.manage', 'settings.manage'), updateWarehouseHandler);

router.get('/stock', requireAnyPermission('inventory.view', 'products.view'), listWarehouseStockHandler);
router.post('/stock/adjust', requireAnyPermission('inventory.adjust_stock', 'products.edit'), adjustStockHandler);
router.post('/stocktake', requireAnyPermission('inventory.adjust_stock', 'products.edit'), stocktakeHandler);

router.get('/movements', requireAnyPermission('inventory.view', 'products.view', 'activity.view'), listMovementsHandler);

router.get('/restock-suggestions', requireAnyPermission('inventory.view', 'purchase_orders.create', 'products.view'), getRestockSuggestionsHandler);
router.post('/restock-draft-po', requireAnyPermission('purchase_orders.create', 'finance.manage'), createRestockDraftPoHandler);

router.get('/transfers', requireAnyPermission('inventory.view', 'inventory.transfer', 'products.view'), listTransfersHandler);
router.post('/transfers', requireAnyPermission('inventory.transfer', 'products.edit'), createTransferHandler);
router.post('/transfers/:id/dispatch', requireAnyPermission('inventory.transfer', 'products.edit'), dispatchTransferHandler);
router.post('/transfers/:id/receive', requireAnyPermission('inventory.transfer', 'products.edit'), receiveTransferHandler);

export default router;
