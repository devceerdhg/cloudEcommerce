import { env } from '../config/env.js';
import { PaymentGatewayConfig } from '../models/paymentGatewayConfig.model.js';
import { decryptSecret, encryptSecret } from '../utils/totp.js';

const encKey = () => env.twoFactorEncKey || env.jwtAccessSecret;
const CACHE_TTL_MS = 15_000;
let cachedDoc = null;
let cachedAt = 0;

export const invalidatePaymentConfigCache = () => {
  cachedDoc = null;
  cachedAt = 0;
};

const loadConfigDoc = async () => {
  if (cachedDoc && Date.now() - cachedAt < CACHE_TTL_MS) return cachedDoc;
  try {
    const doc = await PaymentGatewayConfig.findOne({ key: 'default' }).lean();
    cachedDoc = doc || {};
    cachedAt = Date.now();
    return cachedDoc;
  } catch {
    return {};
  }
};

const safeDecrypt = (cipher) => {
  if (!cipher) return '';
  try {
    return decryptSecret(cipher, encKey());
  } catch {
    return '';
  }
};

const maskValue = (val) => {
  const s = String(val || '').trim();
  if (!s) return '';
  if (s.length <= 4) return '••••';
  return `••••${s.slice(-4)}`;
};

const isMaskedOrEmpty = (val) => {
  const s = String(val ?? '').trim();
  return !s || s.includes('••••');
};

export async function getSslcommerzCreds() {
  const doc = await loadConfigDoc();
  const cfg = doc?.sslcommerz || {};
  const storeId = cfg.storeId || env.sslczStoreId || '';
  const storePasswd = safeDecrypt(cfg.storePasswdEnc) || env.sslczStorePasswd || '';
  const isLive = cfg.storeId ? cfg.mode === 'LIVE' : Boolean(env.sslczIsLive);
  return {
    storeId,
    storePasswd,
    isLive,
    mode: isLive ? 'LIVE' : 'SANDBOX',
    configured: Boolean(storeId && storePasswd),
    source: cfg.storeId ? 'UI' : env.sslczStoreId ? 'ENV' : 'NONE',
  };
}

export async function getBkashCreds() {
  const doc = await loadConfigDoc();
  const cfg = doc?.bkash || {};
  const appKey = cfg.appKey || env.bkashAppKey || '';
  const appSecret = safeDecrypt(cfg.appSecretEnc) || env.bkashAppSecret || '';
  const username = cfg.username || env.bkashUsername || '';
  const password = safeDecrypt(cfg.passwordEnc) || env.bkashPassword || '';
  const isLive = cfg.appKey ? cfg.mode === 'LIVE' : Boolean(env.bkashIsLive);
  return {
    appKey,
    appSecret,
    username,
    password,
    isLive,
    mode: isLive ? 'LIVE' : 'SANDBOX',
    configured: Boolean(appKey && appSecret && username && password),
    source: cfg.appKey ? 'UI' : env.bkashAppKey ? 'ENV' : 'NONE',
  };
}

export async function getNagadCreds() {
  const doc = await loadConfigDoc();
  const cfg = doc?.nagad || {};
  const merchantId = cfg.merchantId || env.nagadMerchantId || '';
  const publicKey = safeDecrypt(cfg.publicKeyEnc) || env.nagadPublicKey || '';
  const privateKey = safeDecrypt(cfg.privateKeyEnc) || env.nagadPrivateKey || '';
  const isLive = cfg.merchantId ? cfg.mode === 'LIVE' : Boolean(env.nagadIsLive);
  return {
    merchantId,
    publicKey,
    privateKey,
    isLive,
    mode: isLive ? 'LIVE' : 'SANDBOX',
    configured: Boolean(merchantId && publicKey && privateKey),
    source: cfg.merchantId ? 'UI' : env.nagadMerchantId ? 'ENV' : 'NONE',
  };
}

export async function getPublicPaymentMethods() {
  const [ssl, bkash, nagad] = await Promise.all([
    getSslcommerzCreds(),
    getBkashCreds(),
    getNagadCreds(),
  ]);
  const mockAllowed = !ssl.configured && env.nodeEnv !== 'production';
  return {
    cod: true,
    sslcommerz: ssl.configured || mockAllowed,
    sslcommerzMode: ssl.configured ? ssl.mode : mockAllowed ? 'MOCK_SANDBOX' : 'DISABLED',
    bkash: bkash.configured,
    bkashMode: bkash.configured ? bkash.mode : 'DISABLED',
    nagad: nagad.configured,
    nagadMode: nagad.configured ? nagad.mode : 'DISABLED',
  };
}

export async function getAdminPaymentConfigs() {
  const [ssl, bkash, nagad] = await Promise.all([
    getSslcommerzCreds(),
    getBkashCreds(),
    getNagadCreds(),
  ]);
  const base = env.serverUrl.replace(/\/+$/, '');
  return {
    sslcommerz: {
      mode: ssl.mode,
      configured: ssl.configured,
      source: ssl.source,
      storeId: ssl.storeId,
      hasStorePasswd: Boolean(ssl.storePasswd),
      storePasswdMasked: maskValue(ssl.storePasswd),
      callbacks: {
        successUrl: `${base}/api/v1/payments/sslcommerz/success`,
        failUrl: `${base}/api/v1/payments/sslcommerz/fail`,
        cancelUrl: `${base}/api/v1/payments/sslcommerz/cancel`,
        ipnUrl: `${base}/api/v1/payments/sslcommerz/ipn`,
      },
    },
    bkash: {
      mode: bkash.mode,
      configured: bkash.configured,
      source: bkash.source,
      appKey: bkash.appKey,
      username: bkash.username,
      hasAppSecret: Boolean(bkash.appSecret),
      appSecretMasked: maskValue(bkash.appSecret),
      hasPassword: Boolean(bkash.password),
      passwordMasked: maskValue(bkash.password),
      callbacks: {
        callbackUrl: `${base}/api/v1/payments/bkash/callback`,
      },
    },
    nagad: {
      mode: nagad.mode,
      configured: nagad.configured,
      source: nagad.source,
      merchantId: nagad.merchantId,
      hasPublicKey: Boolean(nagad.publicKey),
      hasPrivateKey: Boolean(nagad.privateKey),
      callbacks: {
        callbackUrl: `${base}/api/v1/payments/nagad/callback`,
      },
    },
  };
}

export async function saveAdminPaymentConfig(gateway, patch = {}, userId = null) {
  let doc = await PaymentGatewayConfig.findOne({ key: 'default' });
  if (!doc) {
    doc = await PaymentGatewayConfig.create({ key: 'default' });
  }

  const mode = patch.mode === 'LIVE' ? 'LIVE' : 'SANDBOX';

  if (gateway === 'sslcommerz') {
    doc.sslcommerz.mode = mode;
    if (patch.storeId !== undefined) doc.sslcommerz.storeId = String(patch.storeId).trim();
    if (!isMaskedOrEmpty(patch.storePasswd)) {
      doc.sslcommerz.storePasswdEnc = encryptSecret(String(patch.storePasswd).trim(), encKey());
    }
    if (patch.clearSecrets) {
      doc.sslcommerz.storeId = '';
      doc.sslcommerz.storePasswdEnc = '';
    }
  } else if (gateway === 'bkash') {
    doc.bkash.mode = mode;
    if (patch.appKey !== undefined) doc.bkash.appKey = String(patch.appKey).trim();
    if (patch.username !== undefined) doc.bkash.username = String(patch.username).trim();
    if (!isMaskedOrEmpty(patch.appSecret)) {
      doc.bkash.appSecretEnc = encryptSecret(String(patch.appSecret).trim(), encKey());
    }
    if (!isMaskedOrEmpty(patch.password)) {
      doc.bkash.passwordEnc = encryptSecret(String(patch.password).trim(), encKey());
    }
    if (patch.clearSecrets) {
      doc.bkash.appKey = '';
      doc.bkash.username = '';
      doc.bkash.appSecretEnc = '';
      doc.bkash.passwordEnc = '';
    }
  } else if (gateway === 'nagad') {
    doc.nagad.mode = mode;
    if (patch.merchantId !== undefined) doc.nagad.merchantId = String(patch.merchantId).trim();
    if (!isMaskedOrEmpty(patch.publicKey)) {
      doc.nagad.publicKeyEnc = encryptSecret(String(patch.publicKey).trim(), encKey());
    }
    if (!isMaskedOrEmpty(patch.privateKey)) {
      doc.nagad.privateKeyEnc = encryptSecret(String(patch.privateKey).trim(), encKey());
    }
    if (patch.clearSecrets) {
      doc.nagad.merchantId = '';
      doc.nagad.publicKeyEnc = '';
      doc.nagad.privateKeyEnc = '';
    }
  } else {
    throw new Error('Unsupported gateway');
  }

  doc.updatedBy = userId;
  await doc.save();
  invalidatePaymentConfigCache();
  return getAdminPaymentConfigs();
}
