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
  phoneMaxOrders: 0,
  ipMaxOrders: 0,
  deviceMaxOrders: 0,
  cookieMaxOrders: 0,
  otpExpiryMinutes: 10,
  strictBdPhoneValidation: false,
  hardBlockBlocklisted: true,
  blockVpn: false,
  blockIncognito: false,
  blockedPhoneMessage:
    'Sorry, your phone number has been temporarily restricted from placing orders. Please contact our support team.',
  blockedIpMessage:
    'Sorry, orders from your network (IP address) are currently restricted. Please contact support for assistance.',
  blockedDeviceMessage:
    'Sorry, orders from this device are currently restricted. Please contact our support team.',
  vpnBlockMessage:
    'VPN or Proxy connection detected. Please turn off your VPN/Proxy and try again to complete your order.',
  incognitoBlockMessage:
    'Incognito / Private browsing mode is not allowed for checkout. Please open the site in a normal browser tab.',
  invalidPhoneMessage:
    'Please enter a valid 11-digit Bangladeshi mobile number (e.g. 017XXXXXXXX).',
  limitExceededMessage:
    'You have reached the maximum number of orders allowed in a short time. Please try again later or contact support.',
  blocklistedPhones: [],
  blocklistedIps: [],
  blocklistedDevices: [],
};

function sanitizeStringArray(arr) {
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.map((v) => String(v || '').trim()).filter(Boolean))];
}

function sanitizeMsg(val, fallback) {
  const s = String(val ?? '').trim();
  return s ? s.slice(0, 400) : fallback;
}

export function normalizeBdPhone(phone = '') {
  const digits = String(phone || '').replace(/\D+/g, '');
  if (digits.startsWith('880') && digits.length === 13) return digits.slice(2);
  if (digits.startsWith('88') && digits.length === 13) return digits.slice(2);
  return digits;
}

export function normalizeFraudConfig(raw = {}) {
  return {
    enabled: raw.enabled !== undefined ? Boolean(raw.enabled) : DEFAULT_FRAUD_CONFIG.enabled,
    otpEnabled: raw.otpEnabled !== undefined ? Boolean(raw.otpEnabled) : DEFAULT_FRAUD_CONFIG.otpEnabled,
    otpThreshold: Math.min(100, Math.max(10, Number(raw.otpThreshold ?? DEFAULT_FRAUD_CONFIG.otpThreshold) || 70)),
    highValueCodLimit: Math.max(500, Number(raw.highValueCodLimit ?? DEFAULT_FRAUD_CONFIG.highValueCodLimit) || 10000),
    velocityWindowMinutes: Math.max(5, Number(raw.velocityWindowMinutes ?? DEFAULT_FRAUD_CONFIG.velocityWindowMinutes) || 60),
    velocityMaxOrders: Math.max(1, Number(raw.velocityMaxOrders ?? DEFAULT_FRAUD_CONFIG.velocityMaxOrders) || 2),
    phoneMaxOrders: Math.max(0, Number(raw.phoneMaxOrders ?? DEFAULT_FRAUD_CONFIG.phoneMaxOrders) || 0),
    ipMaxOrders: Math.max(0, Number(raw.ipMaxOrders ?? DEFAULT_FRAUD_CONFIG.ipMaxOrders) || 0),
    deviceMaxOrders: Math.max(0, Number(raw.deviceMaxOrders ?? DEFAULT_FRAUD_CONFIG.deviceMaxOrders) || 0),
    cookieMaxOrders: Math.max(0, Number(raw.cookieMaxOrders ?? DEFAULT_FRAUD_CONFIG.cookieMaxOrders) || 0),
    otpExpiryMinutes: Math.max(2, Math.min(60, Number(raw.otpExpiryMinutes ?? DEFAULT_FRAUD_CONFIG.otpExpiryMinutes) || 10)),
    strictBdPhoneValidation:
      raw.strictBdPhoneValidation !== undefined
        ? Boolean(raw.strictBdPhoneValidation)
        : DEFAULT_FRAUD_CONFIG.strictBdPhoneValidation,
    hardBlockBlocklisted:
      raw.hardBlockBlocklisted !== undefined
        ? Boolean(raw.hardBlockBlocklisted)
        : DEFAULT_FRAUD_CONFIG.hardBlockBlocklisted,
    blockVpn: raw.blockVpn !== undefined ? Boolean(raw.blockVpn) : DEFAULT_FRAUD_CONFIG.blockVpn,
    blockIncognito:
      raw.blockIncognito !== undefined ? Boolean(raw.blockIncognito) : DEFAULT_FRAUD_CONFIG.blockIncognito,
    blockedPhoneMessage: sanitizeMsg(raw.blockedPhoneMessage, DEFAULT_FRAUD_CONFIG.blockedPhoneMessage),
    blockedIpMessage: sanitizeMsg(raw.blockedIpMessage, DEFAULT_FRAUD_CONFIG.blockedIpMessage),
    blockedDeviceMessage: sanitizeMsg(raw.blockedDeviceMessage, DEFAULT_FRAUD_CONFIG.blockedDeviceMessage),
    vpnBlockMessage: sanitizeMsg(raw.vpnBlockMessage, DEFAULT_FRAUD_CONFIG.vpnBlockMessage),
    incognitoBlockMessage: sanitizeMsg(raw.incognitoBlockMessage, DEFAULT_FRAUD_CONFIG.incognitoBlockMessage),
    invalidPhoneMessage: sanitizeMsg(raw.invalidPhoneMessage, DEFAULT_FRAUD_CONFIG.invalidPhoneMessage),
    limitExceededMessage: sanitizeMsg(raw.limitExceededMessage, DEFAULT_FRAUD_CONFIG.limitExceededMessage),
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
  cookieId = '',
  headers = {},
}) {
  const config = await getFraudConfig();
  const phone = String(shippingAddress?.phone || '').trim();
  const normPhone = normalizeBdPhone(phone);
  const ip = String(clientIp || '').trim();
  const ua = String(userAgent || '').trim();
  const deviceFingerprint = String(fraudSignals?.deviceFingerprint || '').trim();
  const resolvedCookieId = String(cookieId || fraudSignals?.cookieId || '').trim().slice(0, 80);
  const isIncognito = Boolean(fraudSignals?.isIncognito);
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
    cookieId: resolvedCookieId,
    isIncognito,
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
      hardBlock: false,
      blockMessage: '',
      config,
    };
  }

  // 0. Strict 11-digit BD phone validation
  if (config.strictBdPhoneValidation && !/^01[3-9]\d{8}$/.test(normPhone)) {
    return {
      score: 100,
      level: 'HIGH',
      status: 'BLOCKED',
      reasons: ['Invalid 11-digit BD phone number'],
      signals: cleanSignals,
      otpRequired: false,
      hardBlock: true,
      blockMessage: config.invalidPhoneMessage,
      config,
    };
  }

  let score = 0;
  const reasons = [];
  let hardBlock = false;
  let blockMessage = '';

  // 1. Blocklist check (Phone / IP / Device)
  const isPhoneBlocked =
    (phone && config.blocklistedPhones.includes(phone)) ||
    (normPhone && config.blocklistedPhones.some((p) => normalizeBdPhone(p) === normPhone));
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

    if (config.hardBlockBlocklisted) {
      hardBlock = true;
      blockMessage = isPhoneBlocked
        ? config.blockedPhoneMessage
        : isIpBlocked
        ? config.blockedIpMessage
        : config.blockedDeviceMessage;
    }
  }

  // 1b. Proxy/VPN & Incognito checks
  const hasProxyHeader = Boolean(
    headers?.['via'] ||
      headers?.['x-proxy-id'] ||
      headers?.['proxy-connection'] ||
      headers?.['x-anonymizer']
  );
  const isForeignTz = Boolean(timezone && timezone !== 'Asia/Dhaka');
  if (hasProxyHeader || isForeignTz) {
    score += hasProxyHeader ? 35 : 20;
    reasons.push(
      hasProxyHeader
        ? 'Proxy/VPN network header detected'
        : `Timezone mismatch (${timezone}, possible VPN/Proxy)`
    );
    if (config.blockVpn && !hardBlock) {
      hardBlock = true;
      blockMessage = config.vpnBlockMessage;
    }
  }

  if (isIncognito) {
    score += 25;
    reasons.push('Incognito / Private browsing mode detected');
    if (config.blockIncognito && !hardBlock) {
      hardBlock = true;
      blockMessage = config.incognitoBlockMessage;
    }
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

  // 4. Separate Velocity & Order Limit checks (Phone, IP, Device Fingerprint, Cookie)
  const windowStart = new Date(Date.now() - config.velocityWindowMinutes * 60 * 1000);
  const checkLimit = async (query, limitVal, label, shouldHardBlock = false) => {
    if (!query || limitVal <= 0) return;
    const count = await Order.countDocuments({ createdAt: { $gte: windowStart }, ...query });
    if (count >= limitVal) {
      score += 30;
      reasons.push(`${label} order limit reached (${count}/${limitVal} in ${config.velocityWindowMinutes}m)`);
      if (shouldHardBlock && !hardBlock) {
        hardBlock = true;
        blockMessage = config.limitExceededMessage;
      }
    }
  };

  await Promise.all([
    phone ? checkLimit({ 'shippingAddress.phone': phone }, config.phoneMaxOrders, 'Phone', config.phoneMaxOrders > 0) : null,
    ip ? checkLimit({ 'attribution.clientIp': ip }, config.ipMaxOrders, 'IP', config.ipMaxOrders > 0) : null,
    deviceFingerprint
      ? checkLimit({ 'fraudCheck.signals.deviceFingerprint': deviceFingerprint }, config.deviceMaxOrders, 'Device', config.deviceMaxOrders > 0)
      : null,
    resolvedCookieId
      ? checkLimit({ 'fraudCheck.signals.cookieId': resolvedCookieId }, config.cookieMaxOrders, 'Cookie', config.cookieMaxOrders > 0)
      : null,
  ]);

  // Combined fallback velocity check when no specific per-signal limit was exceeded
  if (config.phoneMaxOrders === 0 && config.ipMaxOrders === 0 && config.deviceMaxOrders === 0 && config.cookieMaxOrders === 0) {
    const velocityOr = [];
    if (phone) velocityOr.push({ 'shippingAddress.phone': phone });
    if (ip) velocityOr.push({ 'attribution.clientIp': ip });
    if (deviceFingerprint) velocityOr.push({ 'fraudCheck.signals.deviceFingerprint': deviceFingerprint });
    if (resolvedCookieId) velocityOr.push({ 'fraudCheck.signals.cookieId': resolvedCookieId });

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
  }

  // 5. Browser & Bot signals
  if (webdriver) {
    score += 40;
    reasons.push('Automated/headless browser detected (webdriver)');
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
  const otpRequired = Boolean(!hardBlock && config.otpEnabled && isFlagged);

  return {
    score: finalScore,
    level,
    status: hardBlock ? 'BLOCKED' : isFlagged ? 'FLAGGED' : 'CLEARED',
    reasons,
    signals: cleanSignals,
    otpRequired,
    hardBlock,
    blockMessage,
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
