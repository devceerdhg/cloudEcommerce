import * as webpush from 'web-push';
import { PushSubscription } from '../models/pushSubscription.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { hasPermission } from '../config/permissions.js';

let configured = false;
let cachedIcon = '';
let cachedIconAt = 0;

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

export const sendPushToSubscriptions = async (subscriptions = [], payload = {}) => {
  if (!ensureWebPushConfigured() || !subscriptions.length) {
    return { sent: 0, failed: 0 };
  }

  const defaultIcon = payload.icon && payload.badge ? '/favicon.svg' : await getStoreNotificationIcon();

  const body = JSON.stringify({
    title: payload.title || 'Admin Notification',
    body: payload.body || '',
    url: payload.url || '/admin/orders',
    tag: payload.tag || 'admin-alert',
    requireInteraction: Boolean(payload.requireInteraction),
    icon: payload.icon || defaultIcon,
    badge: payload.badge || defaultIcon,
    timestamp: Date.now(),
  });

  let sent = 0;
  let failed = 0;
  const deadIds = [];
  const sentIds = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.keys?.p256dh || '',
              auth: sub.keys?.auth || '',
            },
          },
          body,
          {
            TTL: 86400,
            urgency: 'high',
          }
        );
        sent += 1;
        if (sub._id) sentIds.push(sub._id);
      } catch (err) {
        failed += 1;
        const status = err?.statusCode || err?.status;
        console.error(
          '[WebPush] sendNotification failed:',
          status || err?.code || 'unknown',
          err?.body || err?.message || err
        );
        if (status === 404 || status === 410) {
          if (sub._id) deadIds.push(sub._id);
        }
      }
    })
  );

  if (deadIds.length > 0) {
    PushSubscription.deleteMany({ _id: { $in: deadIds } }).catch(() => {});
  }
  if (sentIds.length > 0) {
    PushSubscription.updateMany(
      { _id: { $in: sentIds } },
      { $set: { lastUsedAt: new Date() } }
    ).catch(() => {});
  }

  return { sent, failed };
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

    if (!eligible.length) return;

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
  } catch {
    // never disrupt checkout or order events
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
  } catch {
    // never disrupt call logging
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
