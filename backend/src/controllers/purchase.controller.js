import {
  cancelPurchase,
  createPurchase,
  createSupplier,
  listPurchases,
  listSuppliers,
  markPurchaseOrdered,
  payPurchaseDue,
  receivePurchaseGoods,
  updateSupplier,
} from '../services/purchase.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSuppliersHandler = asyncHandler(async (req, res) => {
  const data = await listSuppliers(req.query);
  return res.status(200).json(new ApiResponse(200, data, 'Suppliers fetched'));
});

export const createSupplierHandler = asyncHandler(async (req, res) => {
  const supplier = await createSupplier(req.body);
  return res.status(201).json(new ApiResponse(201, { supplier }, 'Supplier created'));
});

export const updateSupplierHandler = asyncHandler(async (req, res) => {
  const supplier = await updateSupplier(req.params.id, req.body);
  return res.status(200).json(new ApiResponse(200, { supplier }, 'Supplier updated'));
});

export const getPurchasesHandler = asyncHandler(async (req, res) => {
  const purchases = await listPurchases(req.query);
  return res.status(200).json(new ApiResponse(200, { purchases }, 'Purchases fetched'));
});

export const createPurchaseHandler = asyncHandler(async (req, res) => {
  const purchase = await createPurchase(req.body, req.user);
  return res.status(201).json(new ApiResponse(201, { purchase }, 'Purchase order recorded'));
});

export const markPurchaseOrderedHandler = asyncHandler(async (req, res) => {
  const purchase = await markPurchaseOrdered(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, { purchase }, 'Purchase order marked as Ordered'));
});

export const receivePurchaseGoodsHandler = asyncHandler(async (req, res) => {
  const data = await receivePurchaseGoods(req.params.id, req.body, req.user);
  return res.status(200).json(new ApiResponse(200, data, 'Goods received (GRN recorded)'));
});

export const cancelPurchaseHandler = asyncHandler(async (req, res) => {
  const purchase = await cancelPurchase(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, { purchase }, 'Purchase order cancelled'));
});

export const payPurchaseDueHandler = asyncHandler(async (req, res) => {
  const purchase = await payPurchaseDue(req.params.id, req.body, req.user);
  return res.status(200).json(new ApiResponse(200, { purchase }, 'Supplier due payment recorded'));
});
