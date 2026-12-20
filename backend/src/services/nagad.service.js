import crypto from 'crypto';
import { env } from '../config/env.js';

const SANDBOX_BASE = 'https://sandbox.mynagad.com:10080/remote-payment-gateway-1.0/api/dfs';
const LIVE_BASE = 'https://api.mynagad.com/api/dfs';

export const isNagadConfigured = () =>
  Boolean(env.nagadMerchantId && env.nagadPublicKey && env.nagadPrivateKey);

const baseUrl = () => (env.nagadIsLive ? LIVE_BASE : SANDBOX_BASE);

const formatPem = (key, label) => {
  const clean = String(key || '').replace(/\\n/g, '\n').trim();
  if (clean.includes('BEGIN ')) return clean;
  const wrapped = clean.match(/.{1,64}/g)?.join('\n') || clean;
  return `-----BEGIN ${label}-----\n${wrapped}\n-----END ${label}-----`;
};

const rsaEncrypt = (data) =>
  crypto
    .publicEncrypt(
      { key: formatPem(env.nagadPublicKey, 'PUBLIC KEY'), padding: crypto.constants.RSA_PKCS1_PADDING },
      Buffer.from(JSON.stringify(data), 'utf8')
    )
    .toString('base64');

const rsaSign = (data) => {
  const sign = crypto.createSign('SHA256');
  sign.update(JSON.stringify(data));
  sign.end();
  return sign.sign(formatPem(env.nagadPrivateKey, 'PRIVATE KEY'), 'base64');
};

const rsaDecrypt = (cipherBase64) =>
  JSON.parse(
    crypto
      .privateDecrypt(
        { key: formatPem(env.nagadPrivateKey, 'PRIVATE KEY'), padding: crypto.constants.RSA_PKCS1_PADDING },
        Buffer.from(cipherBase64, 'base64')
      )
      .toString('utf8')
  );

const formatDateTime = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
};

const nagadHeaders = (clientIp = '127.0.0.1') => ({
  'Content-Type': 'application/json',
  'X-KM-Api-Version': 'v-0.2.0',
  'X-KM-IP-V4': clientIp,
  'X-KM-Client-Type': 'PC_WEB',
});

const fetchJson = async (url, opts = {}, timeoutMs = 15000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...opts, signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || data?.reason || `Nagad HTTP ${res.status}`);
    return data;
  } finally {
    clearTimeout(timer);
  }
};

export async function createNagadPayment({ orderId, amount, callbackUrl, clientIp }) {
  const dateTime = formatDateTime();
  const challenge = crypto.randomBytes(20).toString('hex');
  const sensitiveInit = {
    merchantId: env.nagadMerchantId,
    datetime: dateTime,
    orderId,
    challenge,
  };

  const initRes = await fetchJson(
    `${baseUrl()}/check-out/initialize/${env.nagadMerchantId}/${orderId}`,
    {
      method: 'POST',
      headers: nagadHeaders(clientIp),
      body: JSON.stringify({
        accountNumber: env.nagadMerchantId,
        dateTime,
        sensitiveData: rsaEncrypt(sensitiveInit),
        signature: rsaSign(sensitiveInit),
      }),
    }
  );

  if (!initRes?.sensitiveData) throw new Error('Nagad initialize response missing sensitiveData');
  const decrypted = rsaDecrypt(initRes.sensitiveData);
  const { paymentReferenceId, challenge: serverChallenge } = decrypted;

  const sensitiveComplete = {
    merchantId: env.nagadMerchantId,
    orderId,
    currencyCode: '050', // BDT
    amount: Number(amount).toFixed(2),
    challenge: serverChallenge,
  };

  const completeRes = await fetchJson(
    `${baseUrl()}/check-out/complete/${paymentReferenceId}`,
    {
      method: 'POST',
      headers: nagadHeaders(clientIp),
      body: JSON.stringify({
        sensitiveData: rsaEncrypt(sensitiveComplete),
        signature: rsaSign(sensitiveComplete),
        merchantCallbackURL: callbackUrl,
      }),
    }
  );

  if (!completeRes?.callBackUrl) throw new Error(completeRes?.message || 'Nagad checkout URL missing');
  return { paymentReferenceId, callBackUrl: completeRes.callBackUrl, raw: completeRes };
}

export async function verifyNagadPayment(paymentRefId) {
  return fetchJson(`${baseUrl()}/verify/payment/${encodeURIComponent(paymentRefId)}`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });
}

export const amountsMatch = (a, b) => Math.abs(Number(a) - Number(b)) < 0.01;
