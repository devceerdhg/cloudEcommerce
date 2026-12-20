import { getBkashCreds } from './paymentConfig.service.js';

const SANDBOX_BASE = 'https://tokenized.sandbox.bka.sh/v1.2.0-beta';
const LIVE_BASE = 'https://tokenized.pay.bka.sh/v1.2.0-beta';

let cachedToken = { idToken: '', expiresAt: 0, cacheKey: '' };

export const isBkashConfigured = async () => (await getBkashCreds()).configured;

const baseUrl = (isLive) => (isLive ? LIVE_BASE : SANDBOX_BASE);

const bkashFetch = async (isLive, path, { headers = {}, body, timeoutMs = 15000 } = {}) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl(isLive)}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...headers,
      },
      body: JSON.stringify(body || {}),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.statusMessage || data?.errorMessage || `bKash HTTP ${res.status}`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
};

export async function getBkashIdToken({ forceRefresh = false } = {}) {
  const creds = await getBkashCreds();
  const key = `${creds.mode}:${creds.appKey}:${creds.username}`;
  if (!forceRefresh && cachedToken.idToken && cachedToken.cacheKey === key && Date.now() < cachedToken.expiresAt - 60_000) {
    return { idToken: cachedToken.idToken, creds };
  }

  const data = await bkashFetch(creds.isLive, '/tokenized/checkout/token/grant', {
    headers: {
      username: creds.username,
      password: creds.password,
    },
    body: {
      app_key: creds.appKey,
      app_secret: creds.appSecret,
    },
  });

  if (!data?.id_token) {
    throw new Error(data?.statusMessage || 'Failed to obtain bKash auth token');
  }

  cachedToken = {
    idToken: data.id_token,
    cacheKey: key,
    expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000,
  };
  return { idToken: cachedToken.idToken, creds };
}

export async function createBkashPayment({ amount, invoiceNumber, payerReference, callbackUrl }) {
  const { idToken, creds } = await getBkashIdToken();
  return bkashFetch(creds.isLive, '/tokenized/checkout/create', {
    headers: {
      Authorization: idToken,
      'X-APP-Key': creds.appKey,
    },
    body: {
      mode: '0011',
      payerReference: String(payerReference || invoiceNumber),
      callbackURL: callbackUrl,
      amount: Number(amount).toFixed(2),
      currency: 'BDT',
      intent: 'sale',
      merchantInvoiceNumber: invoiceNumber,
    },
  });
}

export async function executeBkashPayment(paymentID) {
  const { idToken, creds } = await getBkashIdToken();
  return bkashFetch(creds.isLive, '/tokenized/checkout/execute', {
    headers: {
      Authorization: idToken,
      'X-APP-Key': creds.appKey,
    },
    body: { paymentID },
  });
}

export async function queryBkashPayment(paymentID) {
  const { idToken, creds } = await getBkashIdToken();
  return bkashFetch(creds.isLive, '/tokenized/checkout/payment/status', {
    headers: {
      Authorization: idToken,
      'X-APP-Key': creds.appKey,
    },
    body: { paymentID },
  });
}

export const amountsMatch = (a, b) => Math.abs(Number(a) - Number(b)) < 0.01;

export const resetBkashTokenCache = () => {
  cachedToken = { idToken: '', expiresAt: 0, cacheKey: '' };
};
