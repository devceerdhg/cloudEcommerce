import { Order } from '../models/order.model.js';
import { RmaRequest } from '../models/rmaRequest.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { logActivity } from '../services/audit.service.js';
import { restoreStock } from '../services/order.service.js';
import { recordCashbookMovement } from '../services/finance.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cached, invalidate } from '../utils/memoryCache.js';

export const DEFAULT_RMA_CONFIG = {
  enabled: true,
  returnWindowDays: 7,
  allowExchange: true,
  allowRefund: true,
  requireQcBeforeRefund: true,
  autoRestockOnQcPass: true,
  reasons: [
    'Size / Fit Issue',
    'Damaged / Defective',
    'Wrong Item Sent',
    'Color / Style Mismatch',
    'Quality Not As Expected',
    'Changed Mind',
  ],
  refundMethods: ['BKASH', 'NAGAD', 'BANK', 'STORE_CREDIT', 'ORIGINAL'],
};

function normalizeRmaConfig(raw = {}) {
  const reasons = Array.isArray(raw.reasons)
    ? [...new Set(raw.reasons.map((r) => String(r || '').trim()).filter(Boolean))]
    : DEFAULT_RMA_CONFIG.reasons;

  const allowedMethods = ['ORIGINAL', 'BKASH', 'NAGAD', 'BANK', 'STORE_CREDIT'];
  const refundMethods = Array.isArray(raw.refundMethods)
    ? [...new Set(raw.refundMethods.filter((m) => allowedMethods.includes(m)))]
    : DEFAULT_RMA_CONFIG.refundMethods;

  return {
    enabled: raw.enabled !== undefined ? Boolean(raw.enabled) : DEFAULT_RMA_CONFIG.enabled,
    returnWindowDays: Math.min(90, Math.max(1, Number(raw.returnWindowDays ?? DEFAULT_RMA_CONFIG.returnWindowDays) || 7)),
    allowExchange: raw.allowExchange !== undefined ? Boolean(raw.allowExchange) : DEFAULT_RMA_CONFIG.allowExchange,
    allowRefund: raw.allowRefund !== undefined ? Boolean(raw.allowRefund) : DEFAULT_RMA_CONFIG.allowRefund,
    requireQcBeforeRefund:
      raw.requireQcBeforeRefund !== undefined
        ? Boolean(raw.requireQcBeforeRefund)
        : DEFAULT_RMA_CONFIG.requireQcBeforeRefund,
    autoRestockOnQcPass:
      raw.autoRestockOnQcPass !== undefined
        ? Boolean(raw.autoRestockOnQcPass)
        : DEFAULT_RMA_CONFIG.autoRestockOnQcPass,
    reasons: reasons.length > 0 ? reasons : DEFAULT_RMA_CONFIG.reasons,
    refundMethods: refundMethods.length > 0 ? refundMethods : DEFAULT_RMA_CONFIG.refundMethods,
  };
}

async function getRmaConfigInternal() {
  return cached('config:rma', 30 * 1000, async () => {
    const doc = await StoreConfig.findOne({ key: 'default' }).select('rmaConfig').lean();
    return normalizeRmaConfig(doc?.rmaConfig || {});
  });
}

async function generateRmaNumber() {
  const year = new Date().getFullYear();
  const count = await RmaRequest.countDocuments();
  return `RMA-${year}-${String(count + 101).padStart(4, '0')}`;
}

export const getPublicRmaConfig = asyncHandler(async (_req, res) => {
  const config = await getRmaConfigInternal();
  return res.status(200).json(new ApiResponse(200, { config }, 'RMA config fetched'));
});

export const updateAdminRmaConfig = asyncHandler(async (req, res) => {
  const current = await getRmaConfigInternal();
  const next = normalizeRmaConfig({ ...current, ...(req.body || {}) });
  await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: { rmaConfig: next } },
    { upsert: true, setDefaultsOnInsert: true }
  );
  invalidate('config:');
  await logActivity(req, {
    action: 'rma.config_updated',
    category: 'settings',
    entityType: 'settings',
    summary: 'Updated Return & Exchange (RMA) policy and reasons',
  });
  return res.status(200).json(new ApiResponse(200, { config: next }, 'RMA policy updated'));
});

export const createCustomerRma = asyncHandler(async (req, res) => {
  const config = await getRmaConfigInternal();
  if (!config.enabled) {
    throw new ApiError(400, 'Return & Exchange requests are currently disabled');
  }

  const {
    orderNumber,
    phone = '',
    type = 'RETURN',
    reason,
    customerNotes = '',
    resolution = 'REFUND',
    refundMethod = 'BKASH',
    exchangeDetails = {},
  } = req.body;

  if (!orderNumber || !reason) {
    throw new ApiError(400, 'Order number and reason are required');
  }

  const order = await Order.findOne({ orderNumber: String(orderNumber).trim() }).lean();
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (req.user) {
    const isOwner = order.user && String(order.user) === String(req.user._id);
    const phoneMatch = phone && order.shippingAddress?.phone === String(phone).trim();
    if (!isOwner && !phoneMatch) {
      throw new ApiError(403, 'You are not authorized to request RMA for this order');
    }
  } else if (!phone || order.shippingAddress?.phone !== String(phone).trim()) {
    throw new ApiError(403, 'Phone number does not match the order');
  }

  const rmaNumber = await generateRmaNumber();
  const rma = await RmaRequest.create({
    rmaNumber,
    order: order._id,
    orderNumber: order.orderNumber,
    user: order.user || req.user?._id || null,
    type,
    customerName: order.shippingAddress?.fullName || 'Customer',
    customerPhone: order.shippingAddress?.phone || '',
    customerEmail: order.shippingAddress?.email || '',
    items: (order.items || []).map((i) => ({
      product: i.product || null,
      variantId: i.variantId || null,
      titleSnapshot: i.titleSnapshot,
      skuSnapshot: i.skuSnapshot || '',
      variantLabel: i.variantLabel || '',
      quantity: i.quantity || 1,
      unitPrice: i.unitPrice || 0,
    })),
    reason: String(reason).trim(),
    customerNotes: String(customerNotes || '').trim(),
    resolution,
    refundAmount: type === 'EXCHANGE' ? 0 : order.totalAmount || 0,
    refundMethod,
    exchangeDetails: {
      newVariantLabel: String(exchangeDetails?.newVariantLabel || '').trim(),
      courierTracking: '',
    },
    status: 'PENDING',
    qcStatus: 'PENDING',
    timeline: [
      {
        status: 'PENDING',
        note: `RMA submitted by customer (${type})`,
        by: order.shippingAddress?.fullName || 'Customer',
      },
    ],
  });

  return res.status(201).json(new ApiResponse(201, { rma }, 'Return/Exchange request submitted'));
});

export const getMyRmaRequests = asyncHandler(async (req, res) => {
  const requests = await RmaRequest.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30).lean();
  return res.status(200).json(new ApiResponse(200, { requests }, 'My RMA requests fetched'));
});

export const getAdminRmaRequests = asyncHandler(async (req, res) => {
  const { status = 'ALL', type = 'ALL', q = '' } = req.query;
  const filter = {};
  if (status && status !== 'ALL') filter.status = status;
  if (type && type !== 'ALL') filter.type = type;
  if (q && String(q).trim()) {
    const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { rmaNumber: regex },
      { orderNumber: regex },
      { customerName: regex },
      { customerPhone: regex },
      { reason: regex },
    ];
  }

  const [requests, config, pendingCount, inProgressCount, completedCount, refundedAgg] = await Promise.all([
    RmaRequest.find(filter).sort({ createdAt: -1 }).limit(100).lean(),
    getRmaConfigInternal(),
    RmaRequest.countDocuments({ status: 'PENDING' }),
    RmaRequest.countDocuments({ status: { $in: ['APPROVED', 'PICKUP_SCHEDULED', 'RECEIVED', 'QC_PASSED'] } }),
    RmaRequest.countDocuments({ status: 'COMPLETED' }),
    RmaRequest.aggregate([
      { $match: { status: 'COMPLETED', resolution: { $in: ['REFUND', 'STORE_CREDIT'] } } },
      { $group: { _id: null, total: { $sum: '$refundAmount' } } },
    ]),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        requests,
        config,
        stats: {
          pendingCount,
          inProgressCount,
          completedCount,
          totalRefunded: refundedAgg[0]?.total || 0,
        },
      },
      'RMA requests fetched'
    )
  );
});

export const createAdminRmaRequest = asyncHandler(async (req, res) => {
  const {
    orderNumber,
    type = 'RETURN',
    customerName = '',
    customerPhone = '',
    itemTitle = '',
    reason,
    resolution = 'REFUND',
    refundAmount,
    refundMethod = 'BKASH',
    adminNotes = '',
    exchangeVariant = '',
  } = req.body;

  if (!orderNumber || !reason) {
    throw new ApiError(400, 'Order number and reason are required');
  }

  const order = await Order.findOne({ orderNumber: String(orderNumber).trim() }).lean();
  const rmaNumber = await generateRmaNumber();

  const items = order?.items?.length
    ? order.items.map((i) => ({
        product: i.product || null,
        variantId: i.variantId || null,
        titleSnapshot: i.titleSnapshot,
        skuSnapshot: i.skuSnapshot || '',
        variantLabel: i.variantLabel || '',
        quantity: i.quantity || 1,
        unitPrice: i.unitPrice || 0,
      }))
    : [
        {
          titleSnapshot: String(itemTitle || 'Order Item').trim(),
          quantity: 1,
          unitPrice: Number(refundAmount || 0),
        },
      ];

  const resolvedRefund =
    refundAmount !== undefined && refundAmount !== ''
      ? Math.max(0, Number(refundAmount))
      : type === 'EXCHANGE'
        ? 0
        : Number(order?.totalAmount || 0);

  const actorName = req.user?.name || req.user?.email || 'Admin';

  const rma = await RmaRequest.create({
    rmaNumber,
    order: order?._id || null,
    orderNumber: order?.orderNumber || String(orderNumber).trim(),
    user: order?.user || null,
    type,
    customerName: String(customerName || order?.shippingAddress?.fullName || 'Customer').trim(),
    customerPhone: String(customerPhone || order?.shippingAddress?.phone || '').trim(),
    customerEmail: order?.shippingAddress?.email || '',
    items,
    reason: String(reason).trim(),
    adminNotes: String(adminNotes || '').trim(),
    resolution,
    refundAmount: resolvedRefund,
    refundMethod,
    exchangeDetails: {
      newVariantLabel: String(exchangeVariant || '').trim(),
      courierTracking: '',
    },
    status: 'PENDING',
    qcStatus: 'PENDING',
    timeline: [
      {
        status: 'PENDING',
        note: `RMA created by ${actorName}`,
        by: actorName,
      },
    ],
  });

  await logActivity(req, {
    action: 'rma.created',
    category: 'order',
    entityType: 'order',
    entityId: rma._id,
    entityLabel: rma.rmaNumber,
    summary: `Created ${type} RMA ${rma.rmaNumber} for ${rma.orderNumber}`,
  });

  return res.status(201).json(new ApiResponse(201, { rma }, 'RMA request created'));
});

export const updateAdminRmaRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    status,
    qcStatus,
    resolution,
    refundAmount,
    refundMethod,
    adminNotes,
    exchangeDetails,
    restockItems = false,
    timelineNote = '',
  } = req.body;

  const rma = await RmaRequest.findById(id);
  if (!rma) {
    throw new ApiError(404, 'RMA request not found');
  }

  const config = await getRmaConfigInternal();
  const prevStatus = rma.status;

  if (status) rma.status = status;
  if (qcStatus) rma.qcStatus = qcStatus;
  if (resolution) rma.resolution = resolution;
  if (refundAmount !== undefined) rma.refundAmount = Math.max(0, Number(refundAmount) || 0);
  if (refundMethod) rma.refundMethod = refundMethod;
  if (adminNotes !== undefined) rma.adminNotes = String(adminNotes);
  if (exchangeDetails && typeof exchangeDetails === 'object') {
    rma.exchangeDetails = {
      newVariantLabel: exchangeDetails.newVariantLabel ?? rma.exchangeDetails?.newVariantLabel ?? '',
      courierTracking: exchangeDetails.courierTracking ?? rma.exchangeDetails?.courierTracking ?? '',
    };
  }

  if (
    config.requireQcBeforeRefund &&
    rma.status === 'COMPLETED' &&
    rma.resolution === 'REFUND' &&
    rma.qcStatus !== 'PASSED'
  ) {
    rma.qcStatus = 'PASSED';
  }

  const shouldRestock =
    !rma.restocked &&
    (restockItems || (config.autoRestockOnQcPass && (rma.qcStatus === 'PASSED' || rma.status === 'QC_PASSED')));

  if (shouldRestock) {
    const restockable = (rma.items || []).filter((i) => i.product);
    if (restockable.length > 0) {
      await restoreStock(restockable);
    }
    rma.restocked = true;
  }

  const actorName = req.user?.name || req.user?.email || 'Admin';
  if (status && status !== prevStatus) {
    rma.timeline.push({
      status,
      note: timelineNote || `Status updated from ${prevStatus} to ${status}`,
      by: actorName,
    });
  } else if (timelineNote) {
    rma.timeline.push({
      status: rma.status,
      note: timelineNote,
      by: actorName,
    });
  }

  await rma.save();

  // Deduct cash/bank/MFS refund from Cashbook when RMA Refund completes
  if (
    prevStatus !== 'COMPLETED' &&
    rma.status === 'COMPLETED' &&
    rma.resolution === 'REFUND' &&
    rma.refundMethod !== 'STORE_CREDIT' &&
    Number(rma.refundAmount || 0) > 0
  ) {
    try {
      await recordCashbookMovement({
        accountId: req.body?.refundAccountId || undefined,
        preferType: rma.refundMethod === 'BANK' ? 'BANK' : 'MFS',
        direction: 'OUT',
        amount: Number(rma.refundAmount),
        category: 'Customer Refund (RMA)',
        description: `Refund for ${rma.rmaNumber} (Order ${rma.orderNumber}) via ${rma.refundMethod}`,
        referenceType: 'RMA_REFUND',
        referenceId: rma._id,
        user: req.user,
      });
    } catch {
      // ignore if finance account missing
    }
  }

  await logActivity(req, {
    action: 'rma.updated',
    category: 'order',
    entityType: 'order',
    entityId: rma._id,
    entityLabel: rma.rmaNumber,
    summary: `Updated RMA ${rma.rmaNumber} (${rma.status}, QC: ${rma.qcStatus})`,
  });

  return res.status(200).json(new ApiResponse(200, { rma }, 'RMA request updated'));
});
