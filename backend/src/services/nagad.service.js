import crypto from 'crypto';
import { getNagadCreds } from './paymentConfig.service.js';

const SANDBOX_BASE = 'https://sandbox.mynagad.com:10080/remote-payment-gateway-1.0/api/dfs';
const LIVE_BASE = 'https://api.mynagad.com/api/dfs';

export const isNagadConfigured = async () => (await getNagadCreds()).configured;

const baseUrl = (isLive) => (isLive ? LIVE_BASE : SANDBOX_BASE);

export const formatNagadPem = (key, label) => {
  const clean = String(key || '').replace(/\\n/g, '\n').trim();
  if (clean.includes('BEGIN ')) return clean;
  const wrapped = clean.match(/.{1,64}/g)?.join('\n') || clean;
  return `-----BEGIN ${label}-----\n${wrapped}\n-----END ${label}-----`;
};

const rsaEncrypt = (publicKey, data) =>
  crypto
    .publicEncrypt(
      { key: formatNagadPem(publicKey, 'PUBLIC KEY'), padding: crypto.constants.RSA_PKCS1_PADDING },
      Buffer.from(JSON.stringify(data), 'utf8')
    )
    .toString('base64');

const rsaSign = (privateKey, data) => {
  const sign = crypto.createSign('SHA256');
  sign.update(JSON.stringify(data));
  sign.end();
  return sign.sign(formatNagadPem(privateKey, 'PRIVATE KEY'), 'base64');
};

const rsaDecrypt = (privateKey, cipherBase64) =>
  JSON.parse(
    crypto
      .privateDecrypt(
        { key: formatNagadPem(privateKey, 'PRIVATE KEY'), padding: crypto.constants.RSA_PKCS1_PADDING },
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
  const creds = await getNagadCreds();
  const dateTime = formatDateTime();
  const challenge = crypto.randomBytes(20).toString('hex');
  const sensitiveInit = {
    merchantId: creds.merchantId,
    datetime: dateTime,
    orderId,
    challenge,
  };

  const initRes = await fetchJson(
    `${baseUrl(creds.isLive)}/check-out/initialize/${creds.merchantId}/${orderId}`,
    {
      method: 'POST',
      headers: nagadHeaders(clientIp),
      body: JSON.stringify({
        accountNumber: creds.merchantId,
        dateTime,
        sensitiveData: rsaEncrypt(creds.publicKey, sensitiveInit),
        signature: rsaSign(creds.privateKey, sensitiveInit),
      }),
    }
  );

  if (!initRes?.sensitiveData) throw new Error('Nagad initialize response missing sensitiveData');
  const decrypted = rsaDecrypt(creds.privateKey, initRes.sensitiveData);
  const { paymentReferenceId, challenge: serverChallenge } = decrypted;

  const sensitiveComplete = {
    merchantId: creds.merchantId,
    orderId,
    currencyCode: '050',
    amount: Number(amount).toFixed(2),
    challenge: serverChallenge,
  };

  const completeRes = await fetchJson(
    `${baseUrl(creds.isLive)}/check-out/complete/${paymentReferenceId}`,
    {
      method: 'POST',
      headers: nagadHeaders(clientIp),
      body: JSON.stringify({
        sensitiveData: rsaEncrypt(creds.publicKey, sensitiveComplete),
        signature: rsaSign(creds.privateKey, sensitiveComplete),
        merchantCallbackURL: callbackUrl,
      }),
    }
  );

  if (!completeRes?.callBackUrl) throw new Error(completeRes?.message || 'Nagad checkout URL missing');
  return { paymentReferenceId, callBackUrl: completeRes.callBackUrl, raw: completeRes };
}

export async function verifyNagadPayment(paymentRefId) {
  const creds = await getNagadCreds();
  return fetchJson(`${baseUrl(creds.isLive)}/verify/payment/${encodeURIComponent(paymentRefId)}`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });
}

export const amountsMatch = (a, b) => Math.abs(Number(a) - Number(b)) < 0.01;
