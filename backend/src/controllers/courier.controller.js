import slugify from 'slugify';
import { CourierConfig, ensureDefaultCouriers } from '../models/courierConfig.model.js';
import { Order } from '../models/order.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  bookWithProvider,
  fetchProviderBalance,
  handleCourierWebhook,
  syncAllActiveCourierOrders,
  syncOrderCourierStatus,
  testProviderConnection,
} from '../services/courier.service.js';
import { logActivity } from '../services/audit.service.js';
import { recordCashbookMovement } from '../services/finance.service.js';
import { hasPermission } from '../config/permissions.js';
import { maskCourierCredentials, mergeCourierCredentials } from '../utils/courierSecrets.js';

export const listCouriers = asyncHandler(async (req, res) => {
  await ensureDefaultCouriers();
  const canConfigApi =
    req.user?.role === 'ADMIN' || hasPermission(req.user, 'couriers.api_config');
  const couriers = await CourierConfig.find({})
    .sort({ isDefault: -1, name: 1 })
    .lean();
  const safeCouriers = couriers.map((c) => ({
    ...c,
    hasCredentials: Object.values(c.credentials || {}).some((v) => Boolean(v)),
    credentials: canConfigApi ? maskCourierCredentials(c.credentials) : {},
  }));
  return res.status(200).json(new ApiResponse(200, { couriers: safeCouriers }, 'Couriers fetched'));
});

export const createCourier = asyncHandler(async (req, res) => {
  const {
    name,
    trackingUrlTemplate = '',
    baseChargeDhaka = 70,
    baseChargeOutside = 120,
    codFeePercent = 0,
    enabled = true,
  } = req.body;

  if (!name || !String(name).trim()) {
    throw new ApiError(400, 'Courier name is required');
  }

  const baseSlug = slugify(String(name), { lower: true, strict: true }) || `courier-${Date.now()}`;
  const existing = await CourierConfig.findOne({ providerId: baseSlug });
  const providerId = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const courier = await CourierConfig.create({
    providerId,
    name: String(name).trim(),
    type: 'MANUAL',
    enabled: Boolean(enabled),
    isDefault: false,
    sandbox: false,
    supportsApi: false,
    supportsBalance: false,
    supportsStatusSync: false,
    trackingUrlTemplate: String(trackingUrlTemplate || '').trim(),
    baseChargeDhaka: Math.max(0, Number(baseChargeDhaka) || 0),
    baseChargeOutside: Math.max(0, Number(baseChargeOutside) || 0),
    codFeePercent: Math.max(0, Number(codFeePercent) || 0),
    credentials: {},
  });

  return res.status(201).json(new ApiResponse(201, { courier }, 'Custom courier added'));
});

export const updateCourier = asyncHandler(async (req, res) => {
  const { providerId } = req.params;
  const courier = await CourierConfig.findOne({ providerId });
  if (!courier) {
    throw new ApiError(404, 'Courier provider not found');
  }

  const allowed = [
    'name',
    'enabled',
    'isDefault',
    'sandbox',
    'trackingUrlTemplate',
    'baseChargeDhaka',
    'baseChargeOutside',
    'codFeePercent',
    'credentials',
  ];

  if (req.body.isDefault === true) {
    await CourierConfig.updateMany({ providerId: { $ne: providerId } }, { $set: { isDefault: false } });
  }

  const shouldResetToken =
    req.body.sandbox !== undefined && Boolean(req.body.sandbox) !== Boolean(courier.sandbox);

  allowed.forEach((field) => {
    if (req.body[field] !== undefined) {
      if (field === 'credentials' && typeof req.body.credentials === 'object') {
        courier.credentials = mergeCourierCredentials(courier.credentials, req.body.credentials);
      } else {
        courier[field] = req.body[field];
      }
    }
  });

  if (shouldResetToken || req.body.credentials !== undefined) {
    courier.tokenCache = null;
  }

  await courier.save();
  const safeCourier = courier.toObject();
  delete safeCourier.tokenCache;
  safeCourier.hasCredentials = Object.values(safeCourier.credentials || {}).some((v) => Boolean(v));
  safeCourier.credentials = maskCourierCredentials(safeCourier.credentials);
  return res.status(200).json(new ApiResponse(200, { courier: safeCourier }, 'Courier settings updated'));
});

export const deleteCourier = asyncHandler(async (req, res) => {
  const { providerId } = req.params;
  const courier = await CourierConfig.findOne({ providerId });
  if (!courier) {
    throw new ApiError(404, 'Courier provider not found');
  }
  if (courier.type !== 'MANUAL' || ['steadfast', 'pathao', 'redx', 'carrybee'].includes(courier.providerId)) {
    throw new ApiError(400, 'Built-in API couriers cannot be deleted; disable them instead');
  }
  await courier.deleteOne();
  return res.status(200).json(new ApiResponse(200, null, 'Courier removed'));
});

export const checkCourierBalance = asyncHandler(async (req, res) => {
  const courier = await CourierConfig.findOne({ providerId: req.params.providerId });
  if (!courier) {
    throw new ApiError(404, 'Courier provider not found');
  }
  const balanceResult = await fetchProviderBalance(courier);
  return res
    .status(200)
    .json(new ApiResponse(200, { courier, balanceResult }, 'Courier balance checked'));
});

export const testCourierConnection = asyncHandler(async (req, res) => {
  const courier = await CourierConfig.findOne({ providerId: req.params.providerId }).select('+tokenCache');
  if (!courier) {
    throw new ApiError(404, 'Courier provider not found');
  }
  const result = await testProviderConnection(courier);
  return res
    .status(200)
    .json(new ApiResponse(200, result, result.message || 'Courier connection verified'));
});

export const dispatchOrdersToCourier = asyncHandler(async (req, res) => {
  const {
    orderIds = [],
    providerId,
    mode = 'AUTO',
    markAsShipped = true,
    rebook = false,
    weightKg = 0.5,
    deliveryChargeOverride,
    trackingNumber = '',
    note = '',
  } = req.body;

  if (!Array.isArray(orderIds) || orderIds.length === 0) {
    throw new ApiError(400, 'Select at least one order to dispatch');
  }
  if (!providerId) {
    throw new ApiError(400, 'Courier provider is required');
  }

  await ensureDefaultCouriers();
  const provider = await CourierConfig.findOne({ providerId }).select('+tokenCache');
  if (!provider) {
    throw new ApiError(404, 'Courier provider not found');
  }

  const orders = await Order.find({ _id: { $in: orderIds } });
  const succeeded = [];
  const failed = [];

  for (const order of orders) {
    if (!rebook && order.tracking?.trackingNumber) {
      failed.push({
        orderId: order._id,
        orderNumber: order.orderNumber,
        reason: `Already assigned (${order.tracking.courierName}: ${order.tracking.trackingNumber})`,
      });
      continue;
    }

    try {
      const booking = await bookWithProvider(provider, order, {
        mode,
        weightKg,
        deliveryChargeOverride,
        trackingNumber: orders.length === 1 ? trackingNumber : '',
        note,
      });

      const now = new Date();
      order.tracking = {
        ...(order.tracking?.toObject?.() || order.tracking || {}),
        courierId: provider.providerId,
        courierName: provider.name,
        trackingNumber: booking.trackingNumber,
        trackingUrl: booking.trackingUrl,
        consignmentId: booking.consignmentId,
        courierStatus: booking.courierStatus,
        bookingMode: booking.bookingMode,
        codAmount: booking.codAmount,
        deliveryCharge: booking.deliveryCharge,
        codFee: booking.codFee,
        netPayable: booking.netPayable,
        weightKg: Number(weightKg || 0.5),
        bookedAt: now,
        lastSyncedAt: booking.bookingMode === 'API' ? now : null,
        settlementStatus: booking.codAmount > 0 ? 'PENDING' : 'NA',
      };

      if (markAsShipped && !['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(order.orderStatus)) {
        order.orderStatus = 'SHIPPED';
        order.statusHistory.push({
          status: 'SHIPPED',
          note: `Dispatched via ${provider.name} (${booking.trackingNumber})`,
          updatedAt: now,
        });
      }

      await order.save();
      succeeded.push(order);
      logActivity(req, {
        action: 'order.courier_dispatched',
        category: 'order',
        entityType: 'order',
        entityId: order._id,
        entityLabel: order.orderNumber,
        summary: `Dispatched order ${order.orderNumber} via ${provider.name} (Tracking: ${booking.trackingNumber})`,
        changes: [
          { field: 'tracking.courierName', label: 'Courier', from: '', to: provider.name },
          { field: 'tracking.trackingNumber', label: 'Tracking #', from: '', to: booking.trackingNumber },
          ...(markAsShipped ? [{ field: 'orderStatus', label: 'Order Status', from: 'PROCESSING', to: 'SHIPPED' }] : []),
        ],
      });
    } catch (err) {
      failed.push({
        orderId: order._id,
        orderNumber: order.orderNumber,
        reason: err.message || 'Dispatch failed',
      });
    }
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        succeeded,
        failed,
        summary: {
          requested: orderIds.length,
          booked: succeeded.length,
          failed: failed.length,
        },
      },
      `Dispatched ${succeeded.length} order(s) via ${provider.name}`
    )
  );
});

export const courierWebhook = asyncHandler(async (req, res) => {
  try {
    const result = await handleCourierWebhook(req.params.providerId, req.body || {});
    return res
      .status(200)
      .json(new ApiResponse(200, result, result.matched ? 'Webhook processed' : 'Webhook ignored'));
  } catch (err) {
    return res
      .status(200)
      .json(new ApiResponse(200, { matched: false, error: err?.message || 'error' }, 'Webhook received'));
  }
});

export const syncCourierStatuses = asyncHandler(async (req, res) => {
  if (req.body?.syncAllActive === true) {
    const summary = await syncAllActiveCourierOrders({ batchLimit: 60 });
    return res
      .status(200)
      .json(new ApiResponse(200, summary, `Synced ${summary.updated} active shipment(s)`));
  }

  const { orderIds = [] } = req.body;
  if (!Array.isArray(orderIds) || orderIds.length === 0) {
    throw new ApiError(400, 'Select at least one order to sync');
  }

  await ensureDefaultCouriers();
  const providers = await CourierConfig.find({}).select('+tokenCache');
  const providerMap = new Map(providers.map((p) => [p.providerId, p]));
  const nameMap = new Map(providers.map((p) => [p.name.toLowerCase(), p]));

  const orders = await Order.find({ _id: { $in: orderIds } });
  let updated = 0;
  let skipped = 0;
  const failed = [];

  for (const order of orders) {
    const provider =
      providerMap.get(order.tracking?.courierId) ||
      nameMap.get(String(order.tracking?.courierName || '').toLowerCase());
    try {
      const result = await syncOrderCourierStatus(provider, order);
      if (result.synced) {
        updated += 1;
        logActivity(req, {
          action: 'order.courier_synced',
          category: 'order',
          entityType: 'order',
          entityId: order._id,
          entityLabel: order.orderNumber,
          summary: `Synced courier status for ${order.orderNumber}: ${order.tracking?.courierStatus || order.orderStatus}`,
        });
      } else {
        skipped += 1;
      }
    } catch (err) {
      failed.push({ orderNumber: order.orderNumber, reason: err.message });
    }
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { updated, skipped, failed }, `Synced ${updated} shipment(s)`));
});

export const getCourierLedger = asyncHandler(async (req, res) => {
  await ensureDefaultCouriers();
  const {
    providerId = '',
    settlementStatus = '',
    q = '',
    from = '',
    to = '',
    page = 1,
    limit = 20,
  } = req.query;

  const baseMatch = {
    'tracking.courierName': { $nin: [null, ''] },
  };

  if (from || to) {
    baseMatch.createdAt = {};
    if (from) baseMatch.createdAt.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setUTCHours(23, 59, 59, 999);
      baseMatch.createdAt.$lte = end;
    }
  }

  const listMatch = { ...baseMatch };
  if (providerId) {
    listMatch.$or = [
      { 'tracking.courierId': providerId },
      { 'tracking.courierName': new RegExp(`^${providerId}$`, 'i') },
    ];
  }
  if (settlementStatus) {
    listMatch['tracking.settlementStatus'] = settlementStatus;
  }
  if (q && q.trim()) {
    const rx = new RegExp(q.trim(), 'i');
    listMatch.$and = [
      {
        $or: [
          { orderNumber: rx },
          { 'tracking.trackingNumber': rx },
          { 'tracking.consignmentId': rx },
          { 'shippingAddress.fullName': rx },
          { 'shippingAddress.phone': rx },
        ],
      },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(5, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [providers, summaryAgg, byCourierAgg, shipments, total] = await Promise.all([
    CourierConfig.find({}).sort({ isDefault: -1, name: 1 }).lean(),
    Order.aggregate([
      { $match: baseMatch },
      {
        $group: {
          _id: null,
          totalParcels: { $sum: 1 },
          inTransit: {
            $sum: {
              $cond: [{ $in: ['$orderStatus', ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED']] }, 1, 0],
            },
          },
          delivered: { $sum: { $cond: [{ $eq: ['$orderStatus', 'DELIVERED'] }, 1, 0] } },
          returned: { $sum: { $cond: [{ $eq: ['$orderStatus', 'CANCELLED'] }, 1, 0] } },
          grossCod: { $sum: { $ifNull: ['$tracking.codAmount', 0] } },
          totalDeliveryCharges: { $sum: { $ifNull: ['$tracking.deliveryCharge', 0] } },
          totalCodFees: { $sum: { $ifNull: ['$tracking.codFee', 0] } },
          netPayable: { $sum: { $ifNull: ['$tracking.netPayable', 0] } },
          totalSettled: {
            $sum: {
              $cond: [
                { $eq: ['$tracking.settlementStatus', 'SETTLED'] },
                { $ifNull: ['$tracking.settledAmount', '$tracking.netPayable'] },
                0,
              ],
            },
          },
          pendingPayout: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$tracking.settlementStatus', 'PENDING'] },
                    { $ne: ['$orderStatus', 'CANCELLED'] },
                  ],
                },
                { $ifNull: ['$tracking.netPayable', 0] },
                0,
              ],
            },
          },
        },
      },
    ]),
    Order.aggregate([
      { $match: baseMatch },
      {
        $group: {
          _id: {
            courierId: { $ifNull: ['$tracking.courierId', ''] },
            courierName: '$tracking.courierName',
          },
          parcels: { $sum: 1 },
          delivered: { $sum: { $cond: [{ $eq: ['$orderStatus', 'DELIVERED'] }, 1, 0] } },
          returned: { $sum: { $cond: [{ $eq: ['$orderStatus', 'CANCELLED'] }, 1, 0] } },
          grossCod: { $sum: { $ifNull: ['$tracking.codAmount', 0] } },
          deliveryCharges: { $sum: { $ifNull: ['$tracking.deliveryCharge', 0] } },
          codFees: { $sum: { $ifNull: ['$tracking.codFee', 0] } },
          netPayable: { $sum: { $ifNull: ['$tracking.netPayable', 0] } },
          settledAmount: {
            $sum: {
              $cond: [
                { $eq: ['$tracking.settlementStatus', 'SETTLED'] },
                { $ifNull: ['$tracking.settledAmount', '$tracking.netPayable'] },
                0,
              ],
            },
          },
          pendingPayout: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$tracking.settlementStatus', 'PENDING'] },
                    { $ne: ['$orderStatus', 'CANCELLED'] },
                  ],
                },
                { $ifNull: ['$tracking.netPayable', 0] },
                0,
              ],
            },
          },
        },
      },
      { $sort: { grossCod: -1 } },
    ]),
    Order.find(listMatch)
      .sort({ 'tracking.bookedAt': -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Order.countDocuments(listMatch),
  ]);

  const providerById = new Map(providers.map((p) => [p.providerId, p]));
  const providerByName = new Map(providers.map((p) => [p.name.toLowerCase(), p]));

  const byCourier = byCourierAgg.map((row) => {
    const matched =
      providerById.get(row._id.courierId) ||
      providerByName.get(String(row._id.courierName || '').toLowerCase());
    return {
      courierId: matched?.providerId || row._id.courierId || slugify(row._id.courierName || 'courier', { lower: true }),
      courierName: row._id.courierName || matched?.name || 'Courier',
      supportsBalance: Boolean(matched?.supportsBalance),
      lastBalance: matched?.lastBalance ?? null,
      lastBalanceAt: matched?.lastBalanceAt ?? null,
      parcels: row.parcels,
      delivered: row.delivered,
      returned: row.returned,
      grossCod: Math.round(row.grossCod),
      deliveryCharges: Math.round(row.deliveryCharges),
      codFees: Math.round(row.codFees),
      netPayable: Math.round(row.netPayable),
      settledAmount: Math.round(row.settledAmount),
      pendingPayout: Math.round(row.pendingPayout),
    };
  });

  const summary = summaryAgg[0] || {
    totalParcels: 0,
    inTransit: 0,
    delivered: 0,
    returned: 0,
    grossCod: 0,
    totalDeliveryCharges: 0,
    totalCodFees: 0,
    netPayable: 0,
    totalSettled: 0,
    pendingPayout: 0,
  };

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        summary,
        byCourier,
        shipments,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.max(1, Math.ceil(total / limitNum)),
        },
      },
      'Courier ledger fetched'
    )
  );
});

export const markCourierSettlements = asyncHandler(async (req, res) => {
  const {
    orderIds = [],
    settlementStatus = 'SETTLED',
    settlementRef = '',
    settledAmountOverride,
    depositAccountId = '',
    recordInCashbook = true,
  } = req.body;

  if (!Array.isArray(orderIds) || orderIds.length === 0) {
    throw new ApiError(400, 'Select at least one shipment');
  }
  if (!['PENDING', 'SETTLED', 'NA'].includes(settlementStatus)) {
    throw new ApiError(400, 'Invalid settlement status');
  }

  const orders = await Order.find({ _id: { $in: orderIds } });
  const now = new Date();
  let totalDeposited = 0;

  for (const order of orders) {
    const net = Number(order.tracking?.netPayable || order.totalAmount || 0);
    const wasAlreadySettled = order.tracking?.settlementStatus === 'SETTLED';
    order.tracking.settlementStatus = settlementStatus;
    order.tracking.settlementRef = String(settlementRef || '').trim();
    if (settlementStatus === 'SETTLED') {
      const overrideVal =
        orders.length === 1 &&
        settledAmountOverride !== undefined &&
        settledAmountOverride !== ''
          ? Number(settledAmountOverride)
          : net;
      const finalSettled = Math.max(0, overrideVal);
      order.tracking.settledAmount = finalSettled;
      order.tracking.settlementVariance = Number((finalSettled - net).toFixed(2));
      order.tracking.settledAt = now;
      if (depositAccountId) order.tracking.settledAccountId = depositAccountId;
      if (order.paymentMethod === 'COD') {
        order.paymentStatus = 'PAID';
      }
      if (!wasAlreadySettled) totalDeposited += finalSettled;
    } else {
      order.tracking.settledAmount = 0;
      order.tracking.settlementVariance = 0;
      order.tracking.settledAt = null;
    }
    await order.save();
    logActivity(req, {
      action: 'order.courier_settled',
      category: 'order',
      entityType: 'order',
      entityId: order._id,
      entityLabel: order.orderNumber,
      summary: `Marked COD settlement as ${settlementStatus} on order ${order.orderNumber}`,
      changes: [
        { field: 'tracking.settlementStatus', label: 'Settlement', from: 'PENDING', to: settlementStatus },
      ],
    });
  }

  // Deposit settled batch payout into Cashbook/Bank Account (non-P&L collection, avoids revenue double-count)
  let cashbookResult = null;
  if (settlementStatus === 'SETTLED' && recordInCashbook && totalDeposited > 0) {
    try {
      cashbookResult = await recordCashbookMovement({
        accountId: depositAccountId || undefined,
        preferType: 'BANK',
        direction: 'IN',
        amount: totalDeposited,
        date: now,
        category: 'Courier Settlement Deposit',
        description: `COD Payout (${orders.length} order(s))${settlementRef ? ` · Ref: ${settlementRef}` : ''}`,
        referenceType: 'COURIER_SETTLEMENT',
        user: req.user,
      });
    } catch {
      // Do not fail settlement status update if cashbook lookup fails
    }
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        count: orders.length,
        settlementStatus,
        totalDeposited,
        depositedToAccount: cashbookResult?.account?.name || null,
      },
      `Marked ${orders.length} shipment(s) as ${settlementStatus}${
        cashbookResult?.account?.name ? ` & deposited ${totalDeposited} to ${cashbookResult.account.name}` : ''
      }`
    )
  );
});
