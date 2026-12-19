import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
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

// ─── Public Storefront ──────────────────────────────────────────────────────

export const getOrderUpsells = asyncHandler(async (req, res) => {
  const data = await getEligibleUpsellsForOrder(req.params.orderNumber);
  return sendSuccess(res, 200, 'Eligible post-purchase upsells loaded', data);
});

export const acceptOrderUpsell = asyncHandler(async (req, res) => {
  const { orderNumber, upsellId } = req.params;
  const { quantity, variantId } = req.body || {};
  const data = await acceptUpsellForOrder(orderNumber, upsellId, { quantity, variantId });
  return sendSuccess(res, 200, data.message || 'Upsell added to your order', data);
});

export const declineOrderUpsell = asyncHandler(async (req, res) => {
  const { orderNumber, upsellId } = req.params;
  const data = await declineUpsellForOrder(orderNumber, upsellId);
  return sendSuccess(res, 200, 'Offer skipped', data);
});

export const recordUpsellImpressions = asyncHandler(async (req, res) => {
  const { orderNumber } = req.params;
  const { upsellIds } = req.body || {};
  const data = await trackUpsellImpressions(orderNumber, upsellIds);
  return sendSuccess(res, 200, 'Impressions recorded', data);
});

// ─── Admin / Staff ──────────────────────────────────────────────────────────

export const adminGetConfig = asyncHandler(async (_req, res) => {
  const config = await getUpsellConfig();
  return sendSuccess(res, 200, 'Upsell config loaded', { config });
});

export const adminUpdateConfig = asyncHandler(async (req, res) => {
  const config = await saveUpsellConfig(req.body || {});
  return sendSuccess(res, 200, 'Upsell settings saved', { config });
});

export const adminListUpsells = asyncHandler(async (_req, res) => {
  const items = await listUpsells();
  return sendSuccess(res, 200, 'Upsell offers loaded', { items });
});

export const adminGetAnalytics = asyncHandler(async (_req, res) => {
  const analytics = await getUpsellAnalytics();
  return sendSuccess(res, 200, 'Upsell analytics loaded', analytics);
});

export const adminCreateUpsell = asyncHandler(async (req, res) => {
  const item = await createUpsell(req.body || {});
  return sendSuccess(res, 201, 'Upsell offer created', { item });
});

export const adminUpdateUpsell = asyncHandler(async (req, res) => {
  const item = await updateUpsell(req.params.id, req.body || {});
  return sendSuccess(res, 200, 'Upsell offer updated', { item });
});

export const adminDeleteUpsell = asyncHandler(async (req, res) => {
  const result = await deleteUpsell(req.params.id);
  return sendSuccess(res, 200, 'Upsell offer deleted', result);
});
