import { env } from '../config/env.js';

const SANDBOX_BASE = 'https://tokenized.sandbox.bka.sh/v1.2.0-beta';
const LIVE_BASE = 'https://tokenized.pay.bka.sh/v1.2.0-beta';

let cachedToken = { idToken: '', expiresAt: 0 };

export const isBkashConfigured = () =>
  Boolean(env.bkashAppKey && env.bkashAppSecret && env.bkashUsername && env.bkashPassword);

const baseUrl = () => (env.bkashIsLive ? LIVE_BASE : SANDBOX_BASE);

const bkashFetch = async (path, { headers = {}, body, timeoutMs = 15000 } = {}) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl()}${path}`, {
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

export async function getBkashIdToken() {
  if (cachedToken.idToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.idToken;
  }

  const data = await bkashFetch('/tokenized/checkout/token/grant', {
    headers: {
      username: env.bkashUsername,
      password: env.bkashPassword,
    },
    body: {
      app_key: env.bkashAppKey,
      app_secret: env.bkashAppSecret,
    },
  });

  if (!data?.id_token) {
    throw new Error(data?.statusMessage || 'Failed to obtain bKash auth token');
  }

  cachedToken = {
    idToken: data.id_token,
    expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000,
  };
  return cachedToken.idToken;
}

export async function createBkashPayment({ amount, invoiceNumber, payerReference, callbackUrl }) {
  const idToken = await getBkashIdToken();
  return bkashFetch('/tokenized/checkout/create', {
    headers: {
      Authorization: idToken,
      'X-APP-Key': env.bkashAppKey,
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
  const idToken = await getBkashIdToken();
  return bkashFetch('/tokenized/checkout/execute', {
    headers: {
      Authorization: idToken,
      'X-APP-Key': env.bkashAppKey,
    },
    body: { paymentID },
  });
}

export async function queryBkashPayment(paymentID) {
  const idToken = await getBkashIdToken();
  return bkashFetch('/tokenized/checkout/payment/status', {
    headers: {
      Authorization: idToken,
      'X-APP-Key': env.bkashAppKey,
    },
    body: { paymentID },
  });
}

export const amountsMatch = (a, b) => Math.abs(Number(a) - Number(b)) < 0.01;

export const resetBkashTokenCache = () => {
  cachedToken = { idToken: '', expiresAt: 0 };
};
