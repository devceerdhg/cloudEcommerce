import crypto from 'crypto';
import { Order } from '../models/order.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { cached, invalidate } from '../utils/memoryCache.js';
import { getOmnichannelConfig, sendSmsViaGateway } from './omnichannel.service.js';

export const DEFAULT_FRAUD_CONFIG = {
  enabled: true,
  otpEnabled: false,
  otpThreshold: 70,
  highValueCodLimit: 10000,
  velocityWindowMinutes: 60,
  velocityMaxOrders: 2,
  otpExpiryMinutes: 10,
  blocklistedPhones: [],
  blocklistedIps: [],
  blocklistedDevices: [],
};

function sanitizeStringArray(arr) {
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.map((v) => String(v || '').trim()).filter(Boolean))];
}

export function normalizeFraudConfig(raw = {}) {
  return {
    enabled: raw.enabled !== undefined ? Boolean(raw.enabled) : DEFAULT_FRAUD_CONFIG.enabled,
    otpEnabled: raw.otpEnabled !== undefined ? Boolean(raw.otpEnabled) : DEFAULT_FRAUD_CONFIG.otpEnabled,
    otpThreshold: Math.min(100, Math.max(10, Number(raw.otpThreshold ?? DEFAULT_FRAUD_CONFIG.otpThreshold) || 70)),
    highValueCodLimit: Math.max(500, Number(raw.highValueCodLimit ?? DEFAULT_FRAUD_CONFIG.highValueCodLimit) || 10000),
    velocityWindowMinutes: Math.max(5, Number(raw.velocityWindowMinutes ?? DEFAULT_FRAUD_CONFIG.velocityWindowMinutes) || 60),
    velocityMaxOrders: Math.max(1, Number(raw.velocityMaxOrders ?? DEFAULT_FRAUD_CONFIG.velocityMaxOrders) || 2),
    otpExpiryMinutes: Math.max(2, Math.min(60, Number(raw.otpExpiryMinutes ?? DEFAULT_FRAUD_CONFIG.otpExpiryMinutes) || 10)),
    blocklistedPhones: sanitizeStringArray(raw.blocklistedPhones),
    blocklistedIps: sanitizeStringArray(raw.blocklistedIps),
    blocklistedDevices: sanitizeStringArray(raw.blocklistedDevices),
  };
}

export async function getFraudConfig() {
  return cached('config:fraud', 30 * 1000, async () => {
    const doc = await StoreConfig.findOne({ key: 'default' }).select('fraudConfig').lean();
    return normalizeFraudConfig(doc?.fraudConfig || {});
  });
}

export async function saveFraudConfig(patch = {}) {
  const current = await getFraudConfig();
  const next = normalizeFraudConfig({ ...current, ...patch });
  await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: { fraudConfig: next } },
    { upsert: true, setDefaultsOnInsert: true }
  );
  invalidate('config:');
  return next;
}

export async function addToFraudBlocklist({ phone = '', ip = '', deviceFingerprint = '' } = {}) {
  const current = await getFraudConfig();
  const phones = new Set(current.blocklistedPhones);
  const ips = new Set(current.blocklistedIps);
  const devices = new Set(current.blocklistedDevices);

  if (phone) phones.add(String(phone).trim());
  if (ip) ips.add(String(ip).trim());
  if (deviceFingerprint) devices.add(String(deviceFingerprint).trim());

  return saveFraudConfig({
    blocklistedPhones: [...phones],
    blocklistedIps: [...ips],
    blocklistedDevices: [...devices],
  });
}

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 999999));
}

export function hashOtpCode(code) {
  return crypto.createHash('sha256').update(String(code || '').trim()).digest('hex');
}

export async function evaluateOrderFraud({
  shippingAddress,
  paymentMethod,
  totalAmount,
  clientIp = '',
  userAgent = '',
  fraudSignals = {},
}) {
  const config = await getFraudConfig();
  const phone = String(shippingAddress?.phone || '').trim();
  const ip = String(clientIp || '').trim();
  const ua = String(userAgent || '').trim();
  const deviceFingerprint = String(fraudSignals?.deviceFingerprint || '').trim();
  const timezone = String(fraudSignals?.timezone || '').trim();
  const language = String(fraudSignals?.language || '').trim();
  const screen = String(fraudSignals?.screen || '').trim();
  const webdriver = Boolean(fraudSignals?.webdriver);
  const checkoutDurationSec =
    fraudSignals?.checkoutDurationSec !== undefined && fraudSignals?.checkoutDurationSec !== null
      ? Number(fraudSignals.checkoutDurationSec)
      : null;

  const cleanSignals = {
    deviceFingerprint,
    timezone,
    language,
    screen,
    webdriver,
    checkoutDurationSec: Number.isFinite(checkoutDurationSec) ? checkoutDurationSec : null,
  };

  if (!config.enabled) {
    return {
      score: 0,
      level: 'LOW',
      status: 'CLEARED',
      reasons: [],
      signals: cleanSignals,
      otpRequired: false,
      config,
    };
  }

  let score = 0;
  const reasons = [];

  // 1. Blocklist check (Phone / IP / Device)
  const isPhoneBlocked = phone && config.blocklistedPhones.includes(phone);
  const isIpBlocked = ip && config.blocklistedIps.includes(ip);
  const isDeviceBlocked = deviceFingerprint && config.blocklistedDevices.includes(deviceFingerprint);

  if (isPhoneBlocked || isIpBlocked || isDeviceBlocked) {
    score += 100;
    const matched = [
      isPhoneBlocked ? 'Phone' : '',
      isIpBlocked ? 'IP' : '',
      isDeviceBlocked ? 'Device' : '',
    ]
      .filter(Boolean)
      .join('/');
    reasons.push(`Blacklisted ${matched} detected`);
  }

  // 2. Prior order history on same phone
  if (phone) {
    const [cancelledCount, blockedCount, deliveredCount] = await Promise.all([
      Order.countDocuments({ 'shippingAddress.phone': phone, orderStatus: 'CANCELLED' }),
      Order.countDocuments({ 'shippingAddress.phone': phone, 'fraudCheck.status': 'BLOCKED' }),
      Order.countDocuments({ 'shippingAddress.phone': phone, orderStatus: 'DELIVERED' }),
    ]);

    if (blockedCount > 0) {
      score += 60;
      reasons.push(`${blockedCount} previous blocked fraud order(s) on this phone`);
    } else if (cancelledCount >= 2) {
      score += 40;
      reasons.push(`${cancelledCount} prior cancelled orders on same phone`);
    } else if (cancelledCount === 1) {
      score += 20;
      reasons.push('1 prior cancelled order on same phone');
    }

    // 3. High-value COD on first-time / unverified phone
    if (paymentMethod === 'COD' && Number(totalAmount) >= config.highValueCodLimit && deliveredCount === 0) {
      score += 25;
      reasons.push(`High-value COD (৳${Number(totalAmount).toLocaleString()}) with no prior delivered order`);
    }
  }

  // 4. Velocity check (multiple orders from same phone, IP, or device in recent window)
  const windowStart = new Date(Date.now() - config.velocityWindowMinutes * 60 * 1000);
  const velocityOr = [];
  if (phone) velocityOr.push({ 'shippingAddress.phone': phone });
  if (ip) velocityOr.push({ 'attribution.clientIp': ip });
  if (deviceFingerprint) velocityOr.push({ 'fraudCheck.signals.deviceFingerprint': deviceFingerprint });

  if (velocityOr.length > 0) {
    const recentCount = await Order.countDocuments({
      createdAt: { $gte: windowStart },
      $or: velocityOr,
    });
    if (recentCount >= config.velocityMaxOrders) {
      score += 30;
      reasons.push(`High order velocity (${recentCount} recent orders in ${config.velocityWindowMinutes}m)`);
    }
  }

  // 5. Browser & Bot signals
  if (webdriver) {
    score += 40;
    reasons.push('Automated/headless browser detected (webdriver)');
  }
  if (timezone && timezone !== 'Asia/Dhaka') {
    score += 20;
    reasons.push(`Timezone mismatch (${timezone}, possible VPN/Proxy)`);
  }
  if (cleanSignals.checkoutDurationSec !== null && cleanSignals.checkoutDurationSec < 5) {
    score += 25;
    reasons.push(`Abnormally fast checkout (${cleanSignals.checkoutDurationSec}s)`);
  }
  if (!ua || ua.length < 15) {
    score += 15;
    reasons.push('Missing or suspicious browser User-Agent');
  }

  const finalScore = Math.min(100, score);
  const level = finalScore >= 70 ? 'HIGH' : finalScore >= 40 ? 'MEDIUM' : 'LOW';
  const isFlagged = finalScore >= config.otpThreshold;
  const otpRequired = Boolean(config.otpEnabled && isFlagged);

  return {
    score: finalScore,
    level,
    status: isFlagged ? 'FLAGGED' : 'CLEARED',
    reasons,
    signals: cleanSignals,
    otpRequired,
    config,
  };
}

export async function sendFraudOtpSms(order, otpCode, expiryMinutes = 10) {
  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  if (!cfg?.smsEnabled) {
    return {
      status: 'SKIPPED',
      errorMessage: 'SMS gateway is disabled in Omnichannel settings',
    };
  }
  const storeName = cfg.storeName || 'ShopBD';
  const rawTpl =
    cfg.automatedTemplates?.FRAUD_OTP?.smsBody ||
    '{{storeName}}: Your order {{orderNumber}} verification OTP is {{otpCode}}. Valid for {{expiryMinutes}} minutes.';

  const vars = {
    storeName,
    orderNumber: order.orderNumber || '',
    otpCode: String(otpCode || ''),
    expiryMinutes: String(expiryMinutes || 10),
    customerName: order.shippingAddress?.fullName || 'Customer',
    totalAmount: String(order.totalAmount ?? ''),
  };

  const message = String(rawTpl).replace(/\{\{(\w+)\}\}/g, (_m, k) =>
    vars[k] !== undefined ? vars[k] : ''
  );

  return sendSmsViaGateway(cfg, {
    to: order.shippingAddress?.phone,
    message,
  });
}
