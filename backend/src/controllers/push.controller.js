import { PushSubscription } from '../models/pushSubscription.model.js';
import {
  getVapidPublicKey,
  isPushConfigured,
  recordPushReceipt,
  removePushSubscriptionByEndpoint,
  sendPushToSubscriptions,
} from '../services/pushNotification.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function guessDeviceLabel(ua = '') {
  const s = String(ua);
  const os = /Android/i.test(s)
    ? 'Android'
    : /iPhone|iPad/i.test(s)
      ? 'iOS'
      : /Windows/i.test(s)
        ? 'Windows'
        : /Mac OS/i.test(s)
          ? 'Mac'
          : /Linux/i.test(s)
            ? 'Linux'
            : 'Device';
  const browser = /Edg\//i.test(s)
    ? 'Edge'
    : /Chrome\//i.test(s)
      ? 'Chrome'
      : /Firefox\//i.test(s)
        ? 'Firefox'
        : /Safari\//i.test(s)
          ? 'Safari'
          : 'Browser';
  return `${os} · ${browser}`;
}

export const getPushPublicKey = asyncHandler(async (_req, res) => {
  return res.status(200).json(
    new ApiResponse(
      200,
      { enabled: isPushConfigured(), publicKey: getVapidPublicKey() },
      'Push key fetched'
    )
  );
});

export const listMyPushSubscriptions = asyncHandler(async (req, res) => {
  const subs = await PushSubscription.find({ user: req.user._id })
    .sort({ lastUsedAt: -1 })
    .select(
      '_id endpoint deviceLabel notifyOrders notifyCalls lastUsedAt createdAt lastSuccessAt lastFailureAt lastStatusCode lastError failCount lastReceivedAt'
    )
    .lean();

  return res.status(200).json(
    new ApiResponse(200, { count: subs.length, subscriptions: subs }, 'Subscriptions fetched')
  );
});

export const subscribePush = asyncHandler(async (req, res) => {
  if (!isPushConfigured()) {
    throw new ApiError(503, 'Push notifications are not configured on this server yet.');
  }

  const { subscription, notifyOrders = true, notifyCalls = true } = req.body || {};
  const endpoint = String(subscription?.endpoint || '').trim();
  const p256dh = String(subscription?.keys?.p256dh || '').trim();
  const auth = String(subscription?.keys?.auth || '').trim();

  if (!endpoint || !p256dh || !auth) {
    throw new ApiError(400, 'Invalid push subscription object');
  }

  const ua = String(req.headers['user-agent'] || '').slice(0, 240);
  const deviceLabel = guessDeviceLabel(ua);

  const doc = await PushSubscription.findOneAndUpdate(
    { endpoint },
    {
      $set: {
        user: req.user._id,
        endpoint,
        keys: { p256dh, auth },
        notifyOrders: Boolean(notifyOrders),
        notifyCalls: Boolean(notifyCalls),
        userAgent: ua,
        deviceLabel,
        lastUsedAt: new Date(),
        lastError: '',
        failCount: 0,
      },
    },
    { upsert: true, returnDocument: 'after' }
  ).lean();

  return res
    .status(201)
    .json(new ApiResponse(201, { subscription: doc }, 'Push notifications enabled on this device'));
});

export const unsubscribePush = asyncHandler(async (req, res) => {
  const endpoint = String(req.body?.endpoint || '').trim();
  if (!endpoint) {
    throw new ApiError(400, 'Subscription endpoint is required');
  }
  await removePushSubscriptionByEndpoint(req.user._id, endpoint);
  return res.status(200).json(new ApiResponse(200, null, 'Push notifications disabled'));
});

export const sendTestPush = asyncHandler(async (req, res) => {
  if (!isPushConfigured()) {
    throw new ApiError(503, 'Push notifications are not configured on this server yet.');
  }

  const subs = await PushSubscription.find({ user: req.user._id }).lean();
  if (!subs.length) {
    throw new ApiError(400, 'No subscribed devices found for your account.');
  }

  const result = await sendPushToSubscriptions(subs, {
    title: 'টেস্ট পুশ নোটিফিকেশন!',
    body: 'অর্ডার ও কল অ্যালার্ট সঠিকভাবে কাজ করছে।',
    url: '/admin/settings?tab=sounds',
    tag: `test-${Date.now()}`,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, result, `Test push sent to ${result.sent} device(s)`));
});

// Public endpoint: the service worker confirms a push reached the device (HMAC-signed token).
export const ackPush = asyncHandler(async (req, res) => {
  const { ack, tag } = req.body || {};
  await recordPushReceipt(ack, tag).catch(() => false);
  return res.status(204).end();
});
