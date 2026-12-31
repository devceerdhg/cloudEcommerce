import crypto from 'crypto';
import * as webpush from 'web-push';
import { PushSubscription } from '../models/pushSubscription.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { hasPermission } from '../config/permissions.js';

let configured = false;
let cachedIcon = '';
let cachedIconAt = 0;

const RETRY_DELAYS_MS = [700, 1800];
const SEND_TIMEOUT_MS = 15000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const getStoreNotificationIcon = async () => {
  const now = Date.now();
  if (cachedIcon && now - cachedIconAt < 60_000) return cachedIcon;
  try {
    const cfg = await StoreConfig.findOne({ key: 'default' })
      .select('generalSettings.faviconUrl generalSettings.logoUrl')
      .lean();
    const raw = String(cfg?.generalSettings?.faviconUrl || cfg?.generalSettings?.logoUrl || '').trim();
    if (raw) {
      cachedIcon = raw;
      cachedIconAt = now;
      return raw;
    }
  } catch {
    // fall back to default icon
  }
  return '/favicon.svg';
};

const getVapidConfig = () => ({
  publicKey: String(process.env.VAPID_PUBLIC_KEY || '').trim(),
  privateKey: String(process.env.VAPID_PRIVATE_KEY || '').trim(),
  subject: String(process.env.VAPID_SUBJECT || 'mailto:admin@cloudecommerce.local').trim(),
});

export const isPushConfigured = () => {
  const { publicKey, privateKey } = getVapidConfig();
  return Boolean(publicKey && privateKey);
};

export const getVapidPublicKey = () => getVapidConfig().publicKey;

const ensureWebPushConfigured = () => {
  if (configured) return true;
  const { publicKey, privateKey, subject } = getVapidConfig();
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  configured = true;
  return true;
};

/* ------------------------------------------------------------------ */
/* Device receipt (ack) tokens: the service worker confirms every push */
/* it receives so we can tell "push service accepted" from "device     */
/* actually got it".                                                   */
/* ------------------------------------------------------------------ */
const signAck = (subId) =>
  crypto
    .createHmac('sha256', getVapidConfig().privateKey || 'push-ack')
    .update(String(subId))
    .digest('hex')
    .slice(0, 32);

const buildAckToken = (subId) => `${subId}.${signAck(subId)}`;

export const recordPushReceipt = async (ackToken, tag = '') => {
  const [subId, sig] = String(ackToken || '').split('.');
  if (!subId || !sig || !/^[a-f0-9]{24}$/i.test(subId)) return false;
  const expected = signAck(subId);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  await PushSubscription.updateOne(
    { _id: subId },
    { $set: { lastReceivedAt: new Date(), lastReceivedTag: String(tag || '').slice(0, 120) } }
  );
  return true;
};

const isRetryable = (err) => {
  const status = err?.statusCode || err?.status;
  if (!status) return true; // network / timeout
  return status === 429 || status >= 500;
};

const sendOne = async (sub, body) => {
  let lastErr = null;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      const res = await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.keys?.p256dh || '', auth: sub.keys?.auth || '' },
        },
        body,
        { TTL: 86400, urgency: 'high', timeout: SEND_TIMEOUT_MS }
      );
      return { ok: true, status: res?.statusCode || 201, attempts: attempt + 1 };
    } catch (err) {
      lastErr = err;
      if (!isRetryable(err) || attempt === RETRY_DELAYS_MS.length) break;
      await sleep(RETRY_DELAYS_MS[attempt]);
    }
  }
  return {
    ok: false,
    status: lastErr?.statusCode || lastErr?.status || 0,
    error: String(lastErr?.body || lastErr?.message || lastErr || 'unknown').slice(0, 200),
    attempts: RETRY_DELAYS_MS.length + 1,
  };
};

export const sendPushToSubscriptions = async (subscriptions = [], payload = {}) => {
  if (!ensureWebPushConfigured() || !subscriptions.length) {
    return { sent: 0, failed: 0, results: [] };
  }

  const defaultIcon = payload.icon && payload.badge ? '/favicon.svg' : await getStoreNotificationIcon();
  const baseBody = {
    title: payload.title || 'Admin Notification',
    body: payload.body || '',
    url: payload.url || '/admin/orders',
    tag: payload.tag || 'admin-alert',
    requireInteraction: Boolean(payload.requireInteraction),
    icon: payload.icon || defaultIcon,
    badge: payload.badge || defaultIcon,
    timestamp: Date.now(),
  };

  const outcomes = await Promise.all(
    subscriptions.map(async (sub) => {
      const body = JSON.stringify({
        ...baseBody,
        ack: sub._id ? buildAckToken(sub._id) : '',
      });
      const result = await sendOne(sub, body);
      return { sub, result };
    })
  );

  const now = new Date();
  const deadIds = [];
  const ops = [];
  const results = [];
  let sent = 0;
  let failed = 0;

  for (const { sub, result } of outcomes) {
    results.push({
      deviceLabel: sub.deviceLabel || 'Device',
      ok: result.ok,
      status: result.status,
      error: result.error || '',
      attempts: result.attempts,
    });
    if (result.ok) {
      sent += 1;
      if (sub._id) {
        ops.push({
          updateOne: {
            filter: { _id: sub._id },
            update: {
              $set: {
                lastUsedAt: now,
                lastSuccessAt: now,
                lastStatusCode: result.status,
                lastError: '',
                failCount: 0,
              },
            },
          },
        });
      }
    } else {
      failed += 1;
      console.error('[WebPush] send failed:', result.status || 'network', result.error);
      if (result.status === 404 || result.status === 410) {
        if (sub._id) deadIds.push(sub._id);
      } else if (sub._id) {
        ops.push({
          updateOne: {
            filter: { _id: sub._id },
            update: {
              $set: {
                lastFailureAt: now,
                lastStatusCode: result.status,
                lastError: result.error,
              },
              $inc: { failCount: 1 },
            },
          },
        });
      }
    }
  }

  if (deadIds.length > 0) {
    PushSubscription.deleteMany({ _id: { $in: deadIds } }).catch(() => {});
  }
  if (ops.length > 0) {
    PushSubscription.bulkWrite(ops, { ordered: false }).catch(() => {});
  }

  console.info(
    `[WebPush] "${baseBody.tag}" delivered to push service: ${sent}/${subscriptions.length}` +
      (failed ? ` (failed ${failed})` : '')
  );

  return { sent, failed, results };
};

export const sendOrderPushNotification = async (order) => {
  if (!order || !isPushConfigured()) return;
  try {
    const subs = await PushSubscription.find({ notifyOrders: true })
      .populate('user', 'role isActive permissions permissionOverrides staffRoleId')
      .lean();

    const eligible = subs.filter((s) => {
      const u = s.user;
      if (!u || !u.isActive) return false;
      if (u.role === 'ADMIN') return true;
      if (u.role === 'STAFF') return hasPermission(u, 'orders.view');
      return false;
    });

    if (!eligible.length) {
      console.info(`[WebPush] order ${order.orderNumber || ''}: no eligible subscribed devices`);
      return;
    }

    const customerName = String(order.shippingAddress?.fullName || 'নতুন ক্রেতা').trim();
    const city = String(order.shippingAddress?.city || '').trim();
    const total = Number(order.totalAmount || 0).toLocaleString('en-US');

    await sendPushToSubscriptions(eligible, {
      title: `নতুন অর্ডার! #${order.orderNumber || ''}`,
      body: `${customerName}${city ? ` (${city})` : ''} · ৳${total}`,
      url: '/admin/orders',
      tag: `order-${order._id || order.orderNumber || Date.now()}`,
      requireInteraction: true,
    });
  } catch (err) {
    // never disrupt checkout or order events
    console.error('[WebPush] order notification error:', err?.message || err);
  }
};

export const sendIncomingCallPushNotification = async (call) => {
  if (!call || !isPushConfigured()) return;
  try {
    const subs = await PushSubscription.find({ notifyCalls: true })
      .populate('user', 'role isActive')
      .lean();

    const eligible = subs.filter(
      (s) => s.user && s.user.isActive && ['ADMIN', 'STAFF'].includes(s.user.role)
    );

    if (!eligible.length) return;

    const label = String(call.contactName || call.phoneNumber || 'অজানা নম্বর').trim();
    const num = String(call.phoneNumber || '').trim();

    await sendPushToSubscriptions(eligible, {
      title: `ইনকামিং কল — ${label}`,
      body: num ? `${num} থেকে কল আসছে` : 'নতুন ইনকামিং কল এসেছে',
      url: '/admin/orders',
      tag: `call-${call._id || num || Date.now()}`,
      requireInteraction: true,
    });
  } catch (err) {
    // never disrupt call logging
    console.error('[WebPush] call notification error:', err?.message || err);
  }
};

export const removeUserPushSubscriptions = async (userId) => {
  if (!userId) return;
  await PushSubscription.deleteMany({ user: userId }).catch(() => {});
};

export const removePushSubscriptionByEndpoint = async (userId, endpoint) => {
  if (!endpoint) return;
  const query = userId ? { user: userId, endpoint: String(endpoint).trim() } : { endpoint: String(endpoint).trim() };
  await PushSubscription.deleteOne(query).catch(() => {});
};
