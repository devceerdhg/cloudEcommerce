import { env } from '../config/env.js';

const SANDBOX_BASE = 'https://sandbox.sslcommerz.com';
const LIVE_BASE = 'https://securepay.sslcommerz.com';

export const isSslcommerzConfigured = () => Boolean(env.sslczStoreId && env.sslczStorePasswd);

/** Mock sandbox is only allowed when no real credentials exist AND we are not in production. */
export const isMockGatewayAllowed = () => !isSslcommerzConfigured() && env.nodeEnv !== 'production';

const baseUrl = () => (env.sslczIsLive ? LIVE_BASE : SANDBOX_BASE);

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

/**
 * Server-to-server validation of a val_id using the SSLCommerz Order Validation API.
 * Returns the gateway payload; caller must still compare amount / tran_id.
 */
export const validateSslcommerzPayment = async (valId) => {
  const params = new URLSearchParams({
    val_id: valId,
    store_id: env.sslczStoreId,
    store_passwd: env.sslczStorePasswd,
    format: 'json',
    v: '1',
  });
  return fetchJson(`${baseUrl()}/validator/api/validationserverAPI.php?${params.toString()}`);
};

/** Look up a transaction by our tran_id (used to double-check fail/cancel callbacks). */
export const querySslcommerzTransaction = async (tranId) => {
  const params = new URLSearchParams({
    tran_id: tranId,
    store_id: env.sslczStoreId,
    store_passwd: env.sslczStorePasswd,
    format: 'json',
  });
  return fetchJson(`${baseUrl()}/validator/api/merchantTransIDvalidationAPI.php?${params.toString()}`);
};

const amountsMatch = (a, b) => Math.abs(Number(a) - Number(b)) < 0.01;

/**
 * Verify a success/IPN callback. Never trust the browser-posted body: re-validate with the gateway.
 * @returns {{ ok: boolean, reason?: string, data?: object }}
 */
export const verifySslcommerzCallback = async ({ payment, body }) => {
  const tranId = body?.tran_id;
  const valId = body?.val_id;

  if (!payment || !tranId || payment.transactionId !== tranId) {
    return { ok: false, reason: 'transaction_mismatch' };
  }

  if (isMockGatewayAllowed()) {
    return {
      ok: true,
      data: { val_id: valId || 'MOCK_VAL_ID', bank_tran_id: body?.bank_tran_id || '', card_type: body?.card_type || 'Mock' },
    };
  }

  if (!isSslcommerzConfigured()) {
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

/**
 * For fail/cancel callbacks: confirm with the gateway that the transaction really is not paid,
 * so a forged POST cannot cancel someone else's order.
 */
export const confirmSslcommerzNotPaid = async (tranId) => {
  if (isMockGatewayAllowed()) return true;
  if (!isSslcommerzConfigured()) return false;
  try {
    const data = await querySslcommerzTransaction(tranId);
    const elements = Array.isArray(data?.element) ? data.element : [];
    return !elements.some((el) => ['VALID', 'VALIDATED'].includes(el?.status));
  } catch {
    return false;
  }
};
