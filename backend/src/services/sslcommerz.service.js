import { env } from '../config/env.js';
import { getSslcommerzCreds } from './paymentConfig.service.js';

const SANDBOX_BASE = 'https://sandbox.sslcommerz.com';
const LIVE_BASE = 'https://securepay.sslcommerz.com';

export const isSslcommerzConfigured = async () => (await getSslcommerzCreds()).configured;

/** Mock sandbox is only allowed when no real credentials exist AND we are not in production. */
export const isMockGatewayAllowed = async () => !(await isSslcommerzConfigured()) && env.nodeEnv !== 'production';

const baseUrl = (isLive) => (isLive ? LIVE_BASE : SANDBOX_BASE);

const fetchJson = async (url, { timeoutMs = 15000 } = {}) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`SSLCommerz responded with HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
};

export const validateSslcommerzPayment = async (valId) => {
  const creds = await getSslcommerzCreds();
  const params = new URLSearchParams({
    val_id: valId,
    store_id: creds.storeId,
    store_passwd: creds.storePasswd,
    format: 'json',
    v: '1',
  });
  return fetchJson(`${baseUrl(creds.isLive)}/validator/api/validationserverAPI.php?${params.toString()}`);
};

export const querySslcommerzTransaction = async (tranId) => {
  const creds = await getSslcommerzCreds();
  const params = new URLSearchParams({
    tran_id: tranId,
    store_id: creds.storeId,
    store_passwd: creds.storePasswd,
    format: 'json',
  });
  return fetchJson(`${baseUrl(creds.isLive)}/validator/api/merchantTransIDvalidationAPI.php?${params.toString()}`);
};

const amountsMatch = (a, b) => Math.abs(Number(a) - Number(b)) < 0.01;

export const verifySslcommerzCallback = async ({ payment, body }) => {
  const tranId = body?.tran_id;
  const valId = body?.val_id;

  if (!payment || !tranId || payment.transactionId !== tranId) {
    return { ok: false, reason: 'transaction_mismatch' };
  }

  const creds = await getSslcommerzCreds();
  if (!creds.configured && env.nodeEnv !== 'production') {
    return {
      ok: true,
      data: { val_id: valId || 'MOCK_VAL_ID', bank_tran_id: body?.bank_tran_id || '', card_type: body?.card_type || 'Mock' },
    };
  }

  if (!creds.configured) {
    return { ok: false, reason: 'gateway_not_configured' };
  }
  if (!valId) return { ok: false, reason: 'missing_val_id' };

  let data;
  try {
    data = await validateSslcommerzPayment(valId);
  } catch (error) {
    return { ok: false, reason: 'validation_unreachable', error: error.message };
  }

  if (!['VALID', 'VALIDATED'].includes(data?.status)) {
    return { ok: false, reason: `status_${String(data?.status || 'unknown').toLowerCase()}`, data };
  }
  if (data.tran_id !== payment.transactionId) {
    return { ok: false, reason: 'tran_id_mismatch', data };
  }
  if ((data.currency_type || data.currency || 'BDT') !== (payment.currency || 'BDT')) {
    return { ok: false, reason: 'currency_mismatch', data };
  }
  const paidAmount = data.currency_amount ?? data.amount;
  if (!amountsMatch(paidAmount, payment.amount)) {
    return { ok: false, reason: 'amount_mismatch', data };
  }
  if (String(data.risk_level) === '1') {
    return { ok: false, reason: 'high_risk', data };
  }
  return { ok: true, data };
};

export const confirmSslcommerzNotPaid = async (tranId) => {
  const creds = await getSslcommerzCreds();
  if (!creds.configured && env.nodeEnv !== 'production') return true;
  if (!creds.configured) return false;
  try {
    const data = await querySslcommerzTransaction(tranId);
    const elements = Array.isArray(data?.element) ? data.element : [];
    return !elements.some((el) => ['VALID', 'VALIDATED'].includes(el?.status));
  } catch {
    return false;
  }
};
