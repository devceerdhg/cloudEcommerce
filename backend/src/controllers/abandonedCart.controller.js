import { AbandonedCheckout } from '../models/abandonedCheckout.model.js';
import {
  getAbandonedCartConfig,
  getRecoveryPayloadByToken,
  runAbandonedCartRecoverySweep,
  saveAbandonedCartConfig,
  sendRecoveryMessage,
  upsertAbandonedCheckout,
} from '../services/abandonedCart.service.js';
import { getOmnichannelConfig } from '../services/omnichannel.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const captureAbandonedCheckout = asyncHandler(async (req, res) => {
  const result = await upsertAbandonedCheckout(req.body || {}, req.user || null);
  return res.status(200).json(new ApiResponse(200, result, 'Checkout draft captured'));
});

export const recoverAbandonedCheckout = asyncHandler(async (req, res) => {
  const payload = await getRecoveryPayloadByToken(req.params.token);
  return res.status(200).json(new ApiResponse(200, payload, 'Recovery data loaded'));
});

export const listAbandonedCheckouts = asyncHandler(async (req, res) => {
  const { status = '', source = '', q = '', page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status && ['ABANDONED', 'CONTACTED', 'RECOVERED', 'DISMISSED'].includes(status)) {
    filter.status = status;
  }
  if (source && ['CHECKOUT', 'FUNNEL', 'CART'].includes(source)) {
    filter.source = source;
  }
  if (q && String(q).trim()) {
    const escaped = String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp(escaped, 'i');
    filter.$or = [
      { 'customer.fullName': rx },
      { 'customer.phone': rx },
      { 'customer.email': rx },
      { 'items.title': rx },
      { funnelTitle: rx },
      { funnelSlug: rx },
      { recoveredOrderNumber: rx },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));

  const [rows, total, statsAgg, omniCfg] = await Promise.all([
    AbandonedCheckout.find(filter)
      .sort({ lastActivityAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    AbandonedCheckout.countDocuments(filter),
    AbandonedCheckout.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          value: { $sum: '$totalAmount' },
        },
      },
    ]),
    getOmnichannelConfig({ includeSecrets: false }).catch(() => ({})),
  ]);

  const channels = {
    whatsappEnabled: Boolean(omniCfg?.whatsappEnabled && omniCfg?.whatsappPhoneNumberId),
    smsEnabled: Boolean(omniCfg?.smsEnabled),
    emailEnabled: Boolean(omniCfg?.emailEnabled),
  };

  const byStatus = Object.fromEntries(statsAgg.map((s) => [s._id, s]));
  const abandonedCount = byStatus.ABANDONED?.count || 0;
  const contactedCount = byStatus.CONTACTED?.count || 0;
  const recoveredCount = byStatus.RECOVERED?.count || 0;
  const activeCount = abandonedCount + contactedCount;
  const totalTrackable = activeCount + recoveredCount;

  const stats = {
    activeCount,
    abandonedCount,
    contactedCount,
    potentialRevenue: Math.round((byStatus.ABANDONED?.value || 0) + (byStatus.CONTACTED?.value || 0)),
    recoveredCount,
    recoveredRevenue: Math.round(byStatus.RECOVERED?.value || 0),
    dismissedCount: byStatus.DISMISSED?.count || 0,
    recoveryRate:
      totalTrackable > 0 ? Math.round((recoveredCount / totalTrackable) * 1000) / 10 : 0,
  };

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        items: rows,
        stats,
        channels,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.max(1, Math.ceil(total / limitNum)),
        },
      },
      'Abandoned checkouts fetched'
    )
  );
});

export const getConfig = asyncHandler(async (_req, res) => {
  const config = await getAbandonedCartConfig();
  return res.status(200).json(new ApiResponse(200, { config }, 'Abandoned cart config fetched'));
});

export const updateConfig = asyncHandler(async (req, res) => {
  const config = await saveAbandonedCartConfig(req.body || {});
  return res.status(200).json(new ApiResponse(200, { config }, 'Abandoned cart config updated'));
});

export const triggerSweep = asyncHandler(async (_req, res) => {
  const result = await runAbandonedCartRecoverySweep();
  return res.status(200).json(new ApiResponse(200, result, 'Recovery sweep finished'));
});

export const sendManualRecovery = asyncHandler(async (req, res) => {
  const doc = await AbandonedCheckout.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Abandoned checkout not found');

  const { channel = 'SMS', step = 1, couponCode = '', customMessage = '' } = req.body || {};
  const result = await sendRecoveryMessage(doc, {
    channel,
    step: Number(step) || 1,
    couponCode,
    customMessage,
    isAuto: false,
  });

  const updated = await AbandonedCheckout.findById(req.params.id).lean();
  return res.status(200).json(
    new ApiResponse(
      200,
      { ...result, item: updated },
      result.status === 'SENT'
        ? `Recovery ${channel} sent successfully`
        : result.status === 'SIMULATED'
          ? `Recorded (${result.errorMessage})`
          : result.errorMessage || `Failed to send ${channel}`
    )
  );
});

export const updateAbandonedCheckout = asyncHandler(async (req, res) => {
  const doc = await AbandonedCheckout.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Abandoned checkout not found');

  const { status, notes } = req.body || {};
  if (status && ['ABANDONED', 'CONTACTED', 'RECOVERED', 'DISMISSED'].includes(status)) {
    doc.status = status;
    if (status === 'DISMISSED' || status === 'RECOVERED') {
      doc.nextReminderAt = null;
    }
    if (status === 'RECOVERED' && !doc.recoveredAt) {
      doc.recoveredAt = new Date();
    }
  }
  if (typeof notes === 'string') {
    doc.notes = notes.trim().slice(0, 1000);
  }
  await doc.save();

  return res.status(200).json(new ApiResponse(200, { item: doc }, 'Abandoned checkout updated'));
});

export const deleteAbandonedCheckout = asyncHandler(async (req, res) => {
  const doc = await AbandonedCheckout.findByIdAndDelete(req.params.id);
  if (!doc) throw new ApiError(404, 'Abandoned checkout not found');
  return res.status(200).json(new ApiResponse(200, null, 'Abandoned checkout deleted'));
});
