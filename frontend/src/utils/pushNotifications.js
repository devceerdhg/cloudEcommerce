import { adminApi } from '../api/admin.api';

export const SW_SCRIPT_URL = '/sw.js?v=5';
const PUSH_FLAG_KEY = 'shopbd_push_enabled';
const PUSH_PREFS_KEY = 'shopbd_push_prefs';

export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function getPushPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function readPrefs() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PUSH_PREFS_KEY) || '{}');
    return { notifyOrders: parsed.notifyOrders !== false, notifyCalls: parsed.notifyCalls !== false };
  } catch {
    return { notifyOrders: true, notifyCalls: true };
  }
}

function rememberEnabled(prefs) {
  try {
    localStorage.setItem(PUSH_FLAG_KEY, '1');
    localStorage.setItem(PUSH_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

function forgetEnabled() {
  try {
    localStorage.removeItem(PUSH_FLAG_KEY);
    localStorage.removeItem(PUSH_PREFS_KEY);
  } catch {
    // ignore storage errors
  }
}

async function getReadyRegistration() {
  const reg = await navigator.serviceWorker.register(SW_SCRIPT_URL, {
    scope: '/',
    updateViaCache: 'none',
  });
  await reg.update().catch(() => {});
  await navigator.serviceWorker.ready;
  return reg;
}

export async function getCurrentPushSubscription() {
  if (!isPushSupported()) return null;
  const reg =
    (await navigator.serviceWorker.getRegistration('/')) ||
    (await navigator.serviceWorker.getRegistration());
  if (!reg) return null;
  return reg.pushManager.getSubscription();
}

async function ensureSubscription(publicKey) {
  const reg = await getReadyRegistration();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }
  return sub;
}

export async function subscribeToAdminPush({ notifyOrders = true, notifyCalls = true } = {}) {
  if (!isPushSupported()) {
    throw new Error('This browser does not support Web Push notifications.');
  }

  const keyInfo = await adminApi.getPushPublicKey();
  if (!keyInfo?.enabled || !keyInfo?.publicKey) {
    throw new Error('Push notifications are not configured on the server yet.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error(
      permission === 'denied'
        ? 'Notification permission is blocked in your browser settings.'
        : 'Notification permission was dismissed.'
    );
  }

  const sub = await ensureSubscription(keyInfo.publicKey);

  await adminApi.subscribePush({
    subscription: sub.toJSON(),
    notifyOrders,
    notifyCalls,
  });
  rememberEnabled({ notifyOrders, notifyCalls });

  return sub;
}

/**
 * Self-healing sync, run whenever the admin app is open.
 * - If the browser has a subscription the server doesn't know (server deleted it,
 *   endpoint rotated by the push service, DB restore) -> register it again.
 * - If this device was enabled before but the browser dropped the subscription
 *   (expired / rotated) -> subscribe again silently (permission already granted).
 */
export async function syncAdminPushSubscription() {
  if (!isPushSupported() || Notification.permission !== 'granted') return { status: 'skipped' };

  const wasEnabled = (() => {
    try {
      return localStorage.getItem(PUSH_FLAG_KEY) === '1';
    } catch {
      return false;
    }
  })();

  const keyInfo = await adminApi.getPushPublicKey().catch(() => null);
  if (!keyInfo?.enabled || !keyInfo?.publicKey) return { status: 'server_disabled' };

  const reg =
    (await navigator.serviceWorker.getRegistration('/')) ||
    (await navigator.serviceWorker.getRegistration());
  const existing = reg ? await reg.pushManager.getSubscription() : null;

  if (!existing && !wasEnabled) return { status: 'not_enabled' };

  const list = await adminApi.getPushSubscriptions().catch(() => null);
  if (!list) return { status: 'offline' };

  if (existing) {
    const matched = (list.subscriptions || []).find((s) => s.endpoint === existing.endpoint);
    if (matched) {
      if (!wasEnabled) {
        rememberEnabled({
          notifyOrders: matched.notifyOrders !== false,
          notifyCalls: matched.notifyCalls !== false,
        });
      }
      return { status: 'ok' };
    }
    const prefs = readPrefs();
    await adminApi.subscribePush({ subscription: existing.toJSON(), ...prefs });
    rememberEnabled(prefs);
    return { status: 'reregistered' };
  }

  const prefs = readPrefs();
  const fresh = await ensureSubscription(keyInfo.publicKey);
  await adminApi.subscribePush({ subscription: fresh.toJSON(), ...prefs });
  rememberEnabled(prefs);
  return { status: 'resubscribed' };
}

export async function unsubscribeFromAdminPush() {
  forgetEnabled();
  const sub = await getCurrentPushSubscription();
  if (sub) {
    const endpoint = sub.endpoint;
    await adminApi.unsubscribePush(endpoint).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  }
}
