import { adminApi } from '../api/admin.api';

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

export const SW_SCRIPT_URL = '/sw.js?v=4';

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

  const reg = await getReadyRegistration();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(keyInfo.publicKey),
    });
  }

  await adminApi.subscribePush({
    subscription: sub.toJSON(),
    notifyOrders,
    notifyCalls,
  });

  return sub;
}

export async function unsubscribeFromAdminPush() {
  const sub = await getCurrentPushSubscription();
  if (sub) {
    const endpoint = sub.endpoint;
    await adminApi.unsubscribePush(endpoint).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  }
}
