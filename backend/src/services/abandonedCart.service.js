import crypto from 'crypto';
import { env } from '../config/env.js';
import { AbandonedCheckout } from '../models/abandonedCheckout.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { normalizePhoneDigits } from './coupon.service.js';
import {
  getOmnichannelConfig,
  sendEmailViaSmtp,
  sendSmsViaGateway,
} from './omnichannel.service.js';
import { ApiError } from '../utils/ApiError.js';

export const DEFAULT_ABANDONED_CART_CONFIG = {
  enabled: true,
  autoSmsEnabled: false,
  autoEmailEnabled: false,
  autoWhatsappEnabled: false,
  step1DelayMinutes: 30,
  step1Template:
    'Assalamu Alaikum {{customerName}}, your {{itemsSummary}} (৳{{totalAmount}}) cart at {{storeName}} is waiting for you. Complete your order here: {{recoveryUrl}}',
  step2Enabled: false,
  step2DelayMinutes: 360,
  step2CouponCode: '',
  step2Template:
    '{{customerName}}, your {{itemsSummary}} is still in stock! Use code {{couponCode}} at checkout for a special discount: {{recoveryUrl}}',
  emailSubject: 'Complete your order at {{storeName}}',
};

let sweepTimer = null;
let sweepRunning = false;

export function normalizeBdLast10(phone = '') {
  const digits = normalizePhoneDigits(phone);
  if (digits.length < 10) return '';
  return digits.slice(-10);
}

function makeRecoveryToken() {
  return crypto.randomBytes(10).toString('hex');
}

function buildRecoveryUrl(doc, baseClientUrl = '') {
  const base = String(baseClientUrl || env.clientUrl || '').replace(/\/+$/, '');
  const token = encodeURIComponent(doc.recoveryToken);
  if (doc.source === 'FUNNEL' && doc.funnelSlug) {
    return `${base}/lp/${encodeURIComponent(doc.funnelSlug)}?recover=${token}`;
  }
  return `${base}/checkout?recover=${token}`;
}

function buildItemsSummary(items = [], funnelTitle = '') {
  if (!Array.isArray(items) || items.length === 0) {
    return funnelTitle || 'your selected item';
  }
  const first = items[0]?.title || 'Product';
  if (items.length === 1) return first;
  return `${first} + ${items.length - 1} more`;
}

export function renderRecoveryTemplate(template = '', vars = {}) {
  return String(template || '').replace(/\{\{(\w+)\}\}/g, (_m, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
  );
}

export async function getAbandonedCartConfig() {
  const doc = await StoreConfig.findOne({ key: 'default' })
    .select('abandonedCartConfig generalSettings')
    .lean();
  const saved = doc?.abandonedCartConfig || {};
  return {
    ...DEFAULT_ABANDONED_CART_CONFIG,
    ...saved,
    storeName: doc?.generalSettings?.storeName || 'Maison Rose',
  };
}

export async function saveAbandonedCartConfig(patch = {}) {
  const current = await getAbandonedCartConfig();
  const { storeName: _omit, ...currentClean } = current;
  const next = { ...currentClean };

  const boolFields = [
    'enabled',
    'autoSmsEnabled',
    'autoEmailEnabled',
    'autoWhatsappEnabled',
    'step2Enabled',
  ];
  boolFields.forEach((f) => {
    if (patch[f] !== undefined) next[f] = Boolean(patch[f]);
  });

  if (patch.step1DelayMinutes !== undefined) {
    next.step1DelayMinutes = Math.max(5, Math.min(10080, Number(patch.step1DelayMinutes) || 30));
  }
  if (patch.step2DelayMinutes !== undefined) {
    next.step2DelayMinutes = Math.max(15, Math.min(20160, Number(patch.step2DelayMinutes) || 360));
  }
  if (patch.step1Template !== undefined) {
    next.step1Template = String(patch.step1Template || '').trim().slice(0, 1000);
  }
  if (patch.step2Template !== undefined) {
    next.step2Template = String(patch.step2Template || '').trim().slice(0, 1000);
  }
  if (patch.step2CouponCode !== undefined) {
    next.step2CouponCode = String(patch.step2CouponCode || '').trim().toUpperCase().slice(0, 40);
  }
  if (patch.emailSubject !== undefined) {
    next.emailSubject = String(patch.emailSubject || '').trim().slice(0, 200);
  }

  await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: { abandonedCartConfig: next }, $setOnInsert: { key: 'default' } },
    { upsert: true, returnDocument: 'after' }
  );

  return getAbandonedCartConfig();
}

function sanitizeItems(rawItems = []) {
  if (!Array.isArray(rawItems)) return [];
  return rawItems
    .slice(0, 30)
    .map((item) => {
      const qty = Math.max(1, Number(item?.quantity) || 1);
      const unitPrice = Math.max(0, Number(item?.unitPrice ?? item?.price) || 0);
      const lineTotal = Math.max(0, Number(item?.lineTotal) || unitPrice * qty);
      return {
        productId: String(item?.productId || item?._id || '').trim().slice(0, 64),
        variantId: String(item?.variantId || '').trim().slice(0, 64),
        title: String(item?.title || item?.name || 'Product').trim().slice(0, 160),
        variantLabel: String(item?.variantLabel || '').trim().slice(0, 80),
        image: String(item?.image || '').trim().slice(0, 500),
        unitPrice,
        quantity: qty,
        lineTotal,
      };
    });
}

export async function upsertAbandonedCheckout(payload = {}, user = null) {
  const sessionId = String(payload.sessionId || '').trim().slice(0, 120);
  const source = ['CHECKOUT', 'FUNNEL', 'CART'].includes(payload.source)
    ? payload.source
    : 'CHECKOUT';
  const funnelSlug = String(payload.funnelSlug || '').trim().slice(0, 120);
  const funnelTitle = String(payload.funnelTitle || '').trim().slice(0, 160);

  if (!sessionId) {
    throw new ApiError(400, 'Session ID is required');
  }

  const rawCustomer = payload.customer || {};
  const customer = {
    fullName: String(rawCustomer.fullName || user?.name || '').trim().slice(0, 100),
    phone: String(rawCustomer.phone || user?.phone || '').trim().slice(0, 30),
    email: String(rawCustomer.email || user?.email || '').trim().toLowerCase().slice(0, 120),
    street: String(rawCustomer.street || '').trim().slice(0, 250),
    city: String(rawCustomer.city || '').trim().slice(0, 80),
  };

  const phoneDigits = normalizeBdLast10(customer.phone);
  const hasContact = Boolean(phoneDigits || (customer.email && customer.email.includes('@')));

  // Skip anonymous drafts without any contact info so DB stays clean & actionable
  if (!hasContact) {
    return { saved: false, reason: 'no_contact' };
  }

  const items = sanitizeItems(payload.items);
  const computedSubtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const subtotal = Math.max(0, Number(payload.subtotal) || computedSubtotal);
  const discountAmount = Math.max(0, Number(payload.discountAmount) || 0);
  const totalAmount = Math.max(0, Number(payload.totalAmount) || subtotal - discountAmount);

  const rawAttr = payload.attribution || {};
  const attribution = {
    utmSource: String(rawAttr.utmSource || '').trim().slice(0, 100),
    utmMedium: String(rawAttr.utmMedium || '').trim().slice(0, 100),
    utmCampaign: String(rawAttr.utmCampaign || '').trim().slice(0, 150),
    utmContent: String(rawAttr.utmContent || '').trim().slice(0, 150),
    landingPage: String(rawAttr.landingPage || '').trim().slice(0, 300),
  };

  const existing = await AbandonedCheckout.findOne({
    sessionId,
    source,
    funnelSlug,
    status: { $in: ['ABANDONED', 'CONTACTED'] },
  });

  const cfg = await getAbandonedCartConfig();
  const nextReminderAt = new Date(Date.now() + Number(cfg.step1DelayMinutes || 30) * 60 * 1000);

  if (existing) {
    existing.customer = {
      fullName: customer.fullName || existing.customer.fullName,
      phone: customer.phone || existing.customer.phone,
      email: customer.email || existing.customer.email,
      street: customer.street || existing.customer.street,
      city: customer.city || existing.customer.city,
    };
    if (phoneDigits) existing.phoneDigits = phoneDigits;
    if (user?._id) existing.user = user._id;
    if (funnelTitle) existing.funnelTitle = funnelTitle;
    if (payload.packageId) existing.packageId = String(payload.packageId).trim();
    if (payload.packageQuantity) existing.packageQuantity = Math.max(1, Number(payload.packageQuantity) || 1);
    if (Array.isArray(payload.bumpIds)) existing.bumpIds = payload.bumpIds.map(String);
    if (items.length > 0) existing.items = items;
    if (subtotal > 0) existing.subtotal = subtotal;
    existing.discountAmount = discountAmount;
    if (totalAmount > 0) existing.totalAmount = totalAmount;
    if (payload.couponCode !== undefined) existing.couponCode = String(payload.couponCode || '').trim();
    if (attribution.utmSource || attribution.utmCampaign || attribution.landingPage) {
      existing.attribution = { ...existing.attribution, ...attribution };
    }
    existing.lastActivityAt = new Date();
    if (existing.reminderCount === 0) {
      existing.nextReminderAt = nextReminderAt;
    }
    await existing.save();
    return {
      saved: true,
      id: existing._id,
      recoveryToken: existing.recoveryToken,
    };
  }

  const created = await AbandonedCheckout.create({
    sessionId,
    recoveryToken: makeRecoveryToken(),
    user: user?._id || null,
    source,
    funnelSlug,
    funnelTitle,
    packageId: String(payload.packageId || '').trim(),
    packageQuantity: Math.max(1, Number(payload.packageQuantity) || 1),
    bumpIds: Array.isArray(payload.bumpIds) ? payload.bumpIds.map(String) : [],
    customer,
    phoneDigits,
    items,
    subtotal,
    discountAmount,
    totalAmount,
    couponCode: String(payload.couponCode || '').trim(),
    status: 'ABANDONED',
    lastActivityAt: new Date(),
    nextReminderAt,
    attribution,
  });

  return {
    saved: true,
    id: created._id,
    recoveryToken: created.recoveryToken,
  };
}

export async function markAbandonedAsRecovered({
  order,
  recoveryToken = '',
  sessionId = '',
}) {
  if (!order) return 0;

  const orConditions = [];
  if (recoveryToken && String(recoveryToken).trim()) {
    orConditions.push({ recoveryToken: String(recoveryToken).trim() });
  }
  if (sessionId && String(sessionId).trim()) {
    orConditions.push({ sessionId: String(sessionId).trim() });
  }
  const last10 = normalizeBdLast10(order.shippingAddress?.phone || '');
  if (last10) {
    orConditions.push({
      phoneDigits: last10,
      lastActivityAt: { $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
    });
  }
  if (order.user) {
    orConditions.push({
      user: order.user,
      lastActivityAt: { $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
    });
  }

  if (orConditions.length === 0) return 0;

  const cfg = await getAbandonedCartConfig().catch(() => DEFAULT_ABANDONED_CART_CONFIG);
  const graceMinutes = Math.max(10, Math.min(240, Number(cfg.step1DelayMinutes || 30)));
  const graceCutoff = new Date(Date.now() - graceMinutes * 60 * 1000);
  const cleanRecoveryToken = recoveryToken ? String(recoveryToken).trim() : '';

  const matched = await AbandonedCheckout.find({
    status: { $in: ['ABANDONED', 'CONTACTED'] },
    $or: orConditions,
  })
    .select('_id recoveryToken status reminderCount createdAt')
    .lean();

  if (matched.length === 0) return 0;

  const idsToRecover = [];
  const idsToDiscard = [];

  for (const doc of matched) {
    const usedRecoveryLink = Boolean(
      cleanRecoveryToken && doc.recoveryToken && doc.recoveryToken === cleanRecoveryToken
    );
    const wasContacted = doc.status === 'CONTACTED' || Number(doc.reminderCount || 0) > 0;
    const pastGraceWindow = doc.createdAt && new Date(doc.createdAt) <= graceCutoff;

    if (usedRecoveryLink || wasContacted || pastGraceWindow) {
      idsToRecover.push(doc._id);
    } else {
      // Customer completed a normal checkout right away — remove the temporary draft
      idsToDiscard.push(doc._id);
    }
  }

  let recoveredCount = 0;
  if (idsToRecover.length > 0) {
    const result = await AbandonedCheckout.updateMany(
      { _id: { $in: idsToRecover } },
      {
        $set: {
          status: 'RECOVERED',
          recoveredOrderId: order._id,
          recoveredOrderNumber: order.orderNumber || '',
          recoveredAt: new Date(),
          nextReminderAt: null,
        },
      }
    );
    recoveredCount = result.modifiedCount || 0;
  }

  if (idsToDiscard.length > 0) {
    await AbandonedCheckout.deleteMany({ _id: { $in: idsToDiscard } });
  }

  return recoveredCount;
}

export async function getRecoveryPayloadByToken(token) {
  const clean = String(token || '').trim();
  if (!clean) throw new ApiError(400, 'Invalid recovery token');

  const doc = await AbandonedCheckout.findOne({ recoveryToken: clean }).lean();
  if (!doc) throw new ApiError(404, 'Recovery link not found or expired');

  const cfg = await getAbandonedCartConfig();
  const lastCoupon = [...(doc.remindersSent || [])]
    .reverse()
    .find((r) => r.couponCode)?.couponCode;

  return {
    recoveryToken: doc.recoveryToken,
    source: doc.source,
    status: doc.status,
    funnelSlug: doc.funnelSlug,
    packageId: doc.packageId,
    packageQuantity: doc.packageQuantity || 1,
    bumpIds: doc.bumpIds || [],
    customer: doc.customer || {},
    items: doc.items || [],
    subtotal: doc.subtotal || 0,
    totalAmount: doc.totalAmount || 0,
    couponCode: doc.couponCode || lastCoupon || (doc.reminderCount >= 1 ? cfg.step2CouponCode : ''),
  };
}

async function sendDirectWhatsApp(cfg, { to, message }) {
  if (!cfg.whatsappEnabled || !cfg.whatsappPhoneNumberId || !cfg.whatsappAccessToken) {
    return { status: 'SIMULATED', errorMessage: 'WhatsApp Cloud API is not configured/enabled' };
  }
  const digits = normalizePhoneDigits(to);
  if (!digits) {
    return { status: 'FAILED', errorMessage: 'Invalid phone number' };
  }
  const waTo = digits.startsWith('88') ? digits : digits.startsWith('01') ? `88${digits}` : digits;

  try {
    const resp = await fetch(
      `https://graph.facebook.com/v21.0/${cfg.whatsappPhoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.whatsappAccessToken}`,
        },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: waTo,
          type: 'text',
          text: { body: message },
        }),
      }
    );
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return {
        status: 'FAILED',
        errorMessage: data?.error?.message || `WhatsApp API error (${resp.status})`,
      };
    }
    return { status: 'SENT', errorMessage: '' };
  } catch (err) {
    return { status: 'FAILED', errorMessage: err.message || 'Network error calling WhatsApp API' };
  }
}

export async function sendRecoveryMessage(
  doc,
  {
    channel = 'SMS',
    step = 1,
    couponCode = '',
    customMessage = '',
    isAuto = false,
    advanceStep = true,
    cfg = null,
  } = {}
) {
  const recoveryCfg = cfg || (await getAbandonedCartConfig());
  const omniCfg = await getOmnichannelConfig({ includeSecrets: true });
  const recoveryUrl = buildRecoveryUrl(doc);
  const itemsSummary = buildItemsSummary(doc.items, doc.funnelTitle);
  const effectiveCoupon = String(
    couponCode || (step >= 2 ? recoveryCfg.step2CouponCode : '') || ''
  ).trim().toUpperCase();

  const vars = {
    customerName: doc.customer?.fullName || 'Valued Customer',
    storeName: recoveryCfg.storeName || 'Maison Rose',
    itemsSummary,
    totalAmount: Math.round(doc.totalAmount || doc.subtotal || 0),
    couponCode: effectiveCoupon,
    recoveryUrl,
  };

  const defaultTemplate = step >= 2 ? recoveryCfg.step2Template : recoveryCfg.step1Template;
  const text = String(customMessage || '').trim()
    ? renderRecoveryTemplate(customMessage, vars)
    : renderRecoveryTemplate(defaultTemplate, vars);

  let status = 'FAILED';
  let errorMessage = '';

  if (channel === 'SMS') {
    if (!doc.customer?.phone) {
      errorMessage = 'Customer phone number is missing';
    } else if (!omniCfg.smsEnabled) {
      status = 'SIMULATED';
      errorMessage = 'SMS Gateway is disabled in Inbox Settings';
    } else {
      const res = await sendSmsViaGateway(omniCfg, { to: doc.customer.phone, message: text });
      status = res.status || 'FAILED';
      errorMessage = res.errorMessage || '';
    }
  } else if (channel === 'EMAIL') {
    if (!doc.customer?.email) {
      errorMessage = 'Customer email address is missing';
    } else if (!omniCfg.emailEnabled) {
      status = 'SIMULATED';
      errorMessage = 'SMTP Email is disabled in Inbox Settings';
    } else {
      const subject = renderRecoveryTemplate(
        recoveryCfg.emailSubject || 'Complete your order at {{storeName}}',
        vars
      );
      const res = await sendEmailViaSmtp(omniCfg, {
        to: doc.customer.email,
        subject,
        text,
        storeName: vars.storeName,
      });
      status = res.status || 'FAILED';
      errorMessage = res.errorMessage || '';
    }
  } else if (channel === 'WHATSAPP') {
    if (!doc.customer?.phone) {
      errorMessage = 'Customer phone number is missing';
    } else {
      const res = await sendDirectWhatsApp(omniCfg, { to: doc.customer.phone, message: text });
      status = res.status || 'FAILED';
      errorMessage = res.errorMessage || '';
    }
  } else {
    throw new ApiError(400, `Unsupported channel: ${channel}`);
  }

  const logEntry = {
    channel,
    step,
    status,
    isAuto,
    couponCode: effectiveCoupon,
    messagePreview: text.slice(0, 280),
    errorMessage,
    sentAt: new Date(),
  };

  const nextReminderAt =
    recoveryCfg.step2Enabled && step < 2
      ? new Date(Date.now() + Number(recoveryCfg.step2DelayMinutes || 360) * 60 * 1000)
      : null;

  const updateDoc = {
    $push: { remindersSent: logEntry },
    $set: {
      lastReminderAt: new Date(),
      status: doc.status === 'ABANDONED' ? 'CONTACTED' : doc.status,
      ...(advanceStep ? { nextReminderAt, autoLockedUntil: null } : {}),
    },
  };
  if (advanceStep) {
    updateDoc.$inc = { reminderCount: 1 };
  }

  await AbandonedCheckout.updateOne({ _id: doc._id }, updateDoc);

  return { status, errorMessage, message: text, recoveryUrl, logEntry };
}

export async function runAbandonedCartRecoverySweep() {
  if (sweepRunning) return { skipped: true, reason: 'already_running', processed: 0, sent: 0 };
  sweepRunning = true;

  try {
    const cfg = await getAbandonedCartConfig();
    if (!cfg.enabled) return { skipped: true, reason: 'disabled', processed: 0, sent: 0 };

    const activeChannels = [];
    if (cfg.autoSmsEnabled) activeChannels.push('SMS');
    if (cfg.autoWhatsappEnabled) activeChannels.push('WHATSAPP');
    if (cfg.autoEmailEnabled) activeChannels.push('EMAIL');

    if (activeChannels.length === 0) {
      return { skipped: true, reason: 'no_auto_channels_enabled', processed: 0, sent: 0 };
    }

    const now = new Date();
    const maxStep = cfg.step2Enabled ? 2 : 1;
    let processed = 0;
    let sent = 0;

    for (let i = 0; i < 20; i += 1) {
      const candidate = await AbandonedCheckout.findOneAndUpdate(
        {
          status: { $in: ['ABANDONED', 'CONTACTED'] },
          reminderCount: { $lt: maxStep },
          nextReminderAt: { $ne: null, $lte: now },
          $or: [{ autoLockedUntil: null }, { autoLockedUntil: { $lt: now } }],
        },
        {
          $set: { autoLockedUntil: new Date(Date.now() + 5 * 60 * 1000) },
        },
        { sort: { nextReminderAt: 1 }, returnDocument: 'after' }
      );

      if (!candidate) break;
      processed += 1;

      const step = (candidate.reminderCount || 0) + 1;
      let attemptedAny = false;
      for (const ch of activeChannels) {
        if (ch === 'EMAIL' && !candidate.customer?.email) continue;
        if ((ch === 'SMS' || ch === 'WHATSAPP') && !candidate.customer?.phone) continue;
        attemptedAny = true;
        try {
          const result = await sendRecoveryMessage(candidate, {
            channel: ch,
            step,
            couponCode: step >= 2 ? cfg.step2CouponCode : '',
            isAuto: true,
            advanceStep: false,
            cfg,
          });
          if (result.status === 'SENT') sent += 1;
        } catch {
          // Continue to next channel
        }
      }

      const nextReminderAt =
        attemptedAny && cfg.step2Enabled && step < 2
          ? new Date(Date.now() + Number(cfg.step2DelayMinutes || 360) * 60 * 1000)
          : null;

      await AbandonedCheckout.updateOne(
        { _id: candidate._id },
        {
          $set: {
            autoLockedUntil: null,
            nextReminderAt,
          },
          $inc: { reminderCount: 1 },
        }
      );
    }

    return { skipped: false, processed, sent };
  } finally {
    sweepRunning = false;
  }
}

import { registerRepeatableJob, shutdownJobs } from './jobQueue.service.js';

export function startAbandonedCartScheduler() {
  if (sweepTimer || env.nodeEnv === 'test') return;
  sweepTimer = true;
  registerRepeatableJob({
    name: 'abandoned-cart-recovery',
    intervalMs: 2 * 60 * 1000,
    handler: () => runAbandonedCartRecoverySweep(),
  }).catch(() => {
    sweepTimer = null;
  });
}

export function stopAbandonedCartScheduler() {
  sweepTimer = null;
  return shutdownJobs();
}
