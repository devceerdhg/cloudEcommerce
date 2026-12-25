import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { hasPermission } from '../config/permissions.js';
import { Order } from '../models/order.model.js';
import { extractOrderToken, verifyOrderAccessToken } from '../utils/orderAccessToken.js';
import {
  acceptUpsellForOrder,
  createUpsell,
  declineUpsellForOrder,
  deleteUpsell,
  getEligibleUpsellsForOrder,
  getUpsellAnalytics,
  getUpsellConfig,
  listUpsells,
  saveUpsellConfig,
  trackUpsellImpressions,
  updateUpsell,
} from '../services/upsell.service.js';

async function assertUpsellOrderAccess(req, orderNumber) {
  const isStaff = Boolean(req.user && hasPermission(req.user, 'orders.view'));
  if (isStaff) return;
  if (verifyOrderAccessToken(orderNumber, extractOrderToken(req))) return;
  if (req.user) {
    const order = await Order.findOne({ orderNumber }).select('user').lean();
    if (order?.user && String(order.user) === String(req.user._id)) return;
  }
  throw new ApiError(403, 'Valid order session token is required');
}

// ─── Public Storefront ──────────────────────────────────────────────────────

export const getOrderUpsells = asyncHandler(async (req, res) => {
  await assertUpsellOrderAccess(req, req.params.orderNumber);
  const data = await getEligibleUpsellsForOrder(req.params.orderNumber);
  return res.status(200).json(new ApiResponse(200, data, 'Eligible post-purchase upsells loaded'));
});

export const acceptOrderUpsell = asyncHandler(async (req, res) => {
  await assertUpsellOrderAccess(req, req.params.orderNumber);
  const { orderNumber, upsellId } = req.params;
  const { quantity, variantId } = req.body || {};
  const data = await acceptUpsellForOrder(orderNumber, upsellId, { quantity, variantId });
  return res
    .status(200)
    .json(new ApiResponse(200, data, data.message || 'Upsell added to your order'));
});

export const declineOrderUpsell = asyncHandler(async (req, res) => {
  await assertUpsellOrderAccess(req, req.params.orderNumber);
  const { orderNumber, upsellId } = req.params;
  const data = await declineUpsellForOrder(orderNumber, upsellId);
  return res.status(200).json(new ApiResponse(200, data, 'Offer skipped'));
});

export const recordUpsellImpressions = asyncHandler(async (req, res) => {
  await assertUpsellOrderAccess(req, req.params.orderNumber);
  const { orderNumber } = req.params;
  const { upsellIds } = req.body || {};
  const data = await trackUpsellImpressions(orderNumber, upsellIds);
  return res.status(200).json(new ApiResponse(200, data, 'Impressions recorded'));
});

// ─── Admin / Staff ──────────────────────────────────────────────────────────

export const adminGetConfig = asyncHandler(async (_req, res) => {
  const config = await getUpsellConfig();
  return res.status(200).json(new ApiResponse(200, { config }, 'Upsell config loaded'));
});

export const adminUpdateConfig = asyncHandler(async (req, res) => {
  const config = await saveUpsellConfig(req.body || {});
  return res.status(200).json(new ApiResponse(200, { config }, 'Upsell settings saved'));
});

export const adminListUpsells = asyncHandler(async (_req, res) => {
  const items = await listUpsells();
  return res.status(200).json(new ApiResponse(200, { items }, 'Upsell offers loaded'));
});

export const adminGetAnalytics = asyncHandler(async (_req, res) => {
  const analytics = await getUpsellAnalytics();
  return res.status(200).json(new ApiResponse(200, analytics, 'Upsell analytics loaded'));
});

export const adminCreateUpsell = asyncHandler(async (req, res) => {
  const item = await createUpsell(req.body || {});
  return res.status(201).json(new ApiResponse(201, { item }, 'Upsell offer created'));
});

export const adminUpdateUpsell = asyncHandler(async (req, res) => {
  const item = await updateUpsell(req.params.id, req.body || {});
  return res.status(200).json(new ApiResponse(200, { item }, 'Upsell offer updated'));
});

export const adminDeleteUpsell = asyncHandler(async (req, res) => {
  const result = await deleteUpsell(req.params.id);
  return res.status(200).json(new ApiResponse(200, result, 'Upsell offer deleted'));
});
