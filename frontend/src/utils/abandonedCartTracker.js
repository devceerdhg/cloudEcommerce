import { apiClient } from '../api/axios';

const SESSION_KEY = 'shopbd_checkout_sid_v1';
const RECOVERY_TOKEN_KEY = 'shopbd_recovery_token_v1';

export function getCheckoutSessionId() {
  if (typeof window === 'undefined') return 'ssr';
  try {
    let sid = localStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = `cs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
      localStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return `cs_${Date.now().toString(36)}`;
  }
}

export function saveRecoveryToken(token) {
  if (typeof window === 'undefined' || !token) return;
  try {
    sessionStorage.setItem(RECOVERY_TOKEN_KEY, String(token).trim());
  } catch {
    // ignore storage errors
  }
}

export function getStoredRecoveryToken() {
  if (typeof window === 'undefined') return '';
  try {
    return sessionStorage.getItem(RECOVERY_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function clearStoredRecoveryToken() {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(RECOVERY_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function hasCapturableContact(customer = {}) {
  const digits = String(customer.phone || '').replace(/\D/g, '');
  const email = String(customer.email || '').trim();
  return digits.length >= 10 || (email.includes('@') && email.includes('.'));
}

export async function captureAbandonedCheckout(payload = {}) {
  if (typeof window === 'undefined') return null;
  if (!hasCapturableContact(payload.customer)) return null;
  try {
    const { data } = await apiClient.post('/abandoned-carts/capture', {
      sessionId: getCheckoutSessionId(),
      ...payload,
    });
    if (data?.data?.recoveryToken) {
      saveRecoveryToken(data.data.recoveryToken);
    }
    return data?.data || null;
  } catch {
    return null;
  }
}

export async function fetchRecoveryCheckout(token) {
  if (!token) return null;
  const { data } = await apiClient.get(`/abandoned-carts/recover/${encodeURIComponent(token)}`);
  return data?.data || null;
}
