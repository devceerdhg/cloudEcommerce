import { decryptCourierCredentials } from '../utils/courierSecrets.js';
import { CourierConfig, ensureDefaultCouriers } from '../models/courierConfig.model.js';
import { Order } from '../models/order.model.js';
import { registerRepeatableJob } from './jobQueue.service.js';
import { logger } from '../config/logger.js';

function withDecryptedCredentials(provider) {
  if (!provider) return provider;
  const decCreds = decryptCourierCredentials(provider.credentials || {});
  return new Proxy(provider, {
    get(target, prop, receiver) {
      if (prop === 'credentials') return decCreds;
      const value = Reflect.get(target, prop, receiver);
      return typeof value === 'function' ? value.bind(target) : value;
    },
    set(target, prop, value, receiver) {
      if (prop === 'credentials') return true;
      return Reflect.set(target, prop, value, receiver);
    },
  });
}

export function normalizeBdPhone(raw = '') {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('880')) digits = digits.slice(2);
  else if (digits.startsWith('88') && digits.length >= 12) digits = digits.slice(2);
  if (!digits.startsWith('0') && digits.length === 10) digits = `0${digits}`;
  return digits.slice(0, 11);
}

export function buildTrackingUrl(template = '', trackingNumber = '') {
  if (!template || !trackingNumber) return '';
  return template.replace('{tracking}', encodeURIComponent(trackingNumber));
}

export function calculateCourierCharges(provider, order, deliveryChargeOverride) {
  const city = String(order.shippingAddress?.city || '');
  const isDhaka = /dhaka/i.test(city);
  const codAmount =
    order.paymentMethod === 'COD' && order.paymentStatus !== 'PAID'
      ? Number(order.totalAmount || 0)
      : 0;

  const hasOverride =
    deliveryChargeOverride !== undefined &&
    deliveryChargeOverride !== null &&
    deliveryChargeOverride !== '' &&
    !Number.isNaN(Number(deliveryChargeOverride));

  const deliveryCharge = hasOverride
    ? Math.max(0, Number(deliveryChargeOverride))
    : Number(isDhaka ? provider.baseChargeDhaka : provider.baseChargeOutside) || 0;

  const codFeeRate = Number(provider.codFeePercent || 0);
  const codFee = Math.round((codAmount * codFeeRate) / 100);
  const netPayable = Math.round(codAmount - deliveryCharge - codFee);

  return { codAmount, deliveryCharge, codFee, netPayable };
}

function generateManualTrackingCode(provider, order) {
  const prefix = String(provider.providerId || 'MR').slice(0, 3).toUpperCase();
  const suffix = String(order.orderNumber || '').replace(/[^A-Z0-9]/gi, '').slice(-6) || '0000';
  const rand = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${suffix}-${rand}`;
}

async function bookSteadfast(provider, order, charges, options) {
  const { apiKey, secretKey } = provider.credentials || {};
  const payload = {
    invoice: order.orderNumber,
    recipient_name: order.shippingAddress?.fullName || 'Customer',
    recipient_phone: normalizeBdPhone(order.shippingAddress?.phone),
    recipient_address: `${order.shippingAddress?.street || ''}, ${order.shippingAddress?.city || ''}`,
    cod_amount: charges.codAmount,
    note: options.note || order.notes || '',
  };

  const res = await fetch('https://portal.packzy.com/api/v1/create_order', {
    method: 'POST',
    headers: {
      'Api-Key': apiKey,
      'Secret-Key': secretKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || (data.status && Number(data.status) !== 200)) {
    throw new Error(data.message || `Steadfast booking failed (${res.status})`);
  }

  const c = data.consignment || data;
  const trackingNumber = String(c.tracking_code || c.trackingCode || '');
  const consignmentId = String(c.consignment_id || c.consignmentId || '');
  if (!trackingNumber && !consignmentId) {
    throw new Error(data.message || 'Steadfast did not return a tracking code');
  }

  return {
    bookingMode: 'API',
    consignmentId,
    trackingNumber: trackingNumber || consignmentId,
    courierStatus: String(c.status || 'IN_REVIEW').toUpperCase(),
    trackingUrl: buildTrackingUrl(provider.trackingUrlTemplate, trackingNumber || consignmentId),
  };
}

export function validateOrderForCourier(provider, order, options = {}) {
  const issues = [];
  const fullName = String(order.shippingAddress?.fullName || '').trim();
  const phone = normalizeBdPhone(order.shippingAddress?.phone);
  const altPhoneRaw = String(order.shippingAddress?.additionalPhone || '').trim();
  const altPhone = altPhoneRaw ? normalizeBdPhone(altPhoneRaw) : '';
  const address = [order.shippingAddress?.street, order.shippingAddress?.city]
    .map((s) => String(s || '').trim())
    .filter(Boolean)
    .join(', ');
  const weightKg = Number(options.weightKg ?? 0.5);
  const itemQty = (order.items || []).reduce((s, i) => s + Number(i.quantity || 1), 0);

  if (!fullName || fullName.length < (provider.type === 'PATHAO' ? 3 : 2)) {
    issues.push(
      provider.type === 'PATHAO'
        ? 'Recipient name must be at least 3 characters'
        : 'Recipient name is required'
    );
  } else if (provider.type === 'PATHAO' && fullName.length > 100) {
    issues.push('Recipient name must be 100 characters or less');
  }

  if (!/^01[3-9]\d{8}$/.test(phone)) {
    issues.push(`Invalid 11-digit phone number (${order.shippingAddress?.phone || 'empty'})`);
  }

  if (altPhoneRaw && !/^01[3-9]\d{8}$/.test(altPhone)) {
    issues.push(`Invalid secondary phone number (${altPhoneRaw}) — must be 11 digits`);
  }

  if (provider.type === 'PATHAO') {
    if (address.length < 10) {
      issues.push(`Address too short (${address.length} chars) — Pathao requires 10–220 characters`);
    } else if (address.length > 220) {
      issues.push(`Address too long (${address.length} chars) — Pathao allows max 220 characters`);
    }
    if (Number.isNaN(weightKg) || weightKg < 0.5 || weightKg > 10) {
      issues.push(`Weight (${options.weightKg}) must be between 0.5 kg and 10 kg for Pathao`);
    }
    const storeId = Number(provider.credentials?.storeId || 0);
    if (!Number.isInteger(storeId) || storeId <= 0) {
      issues.push('Pathao Store ID must be a valid positive number');
    }
  } else {
    if (address.length < 5) {
      issues.push('Recipient address is too short (min 5 characters)');
    }
    if (Number.isNaN(weightKg) || weightKg <= 0) {
      issues.push('Parcel weight must be greater than 0 kg');
    }
  }

  if (provider.type === 'CARRYBEE' && !String(provider.credentials?.storeId || '').trim()) {
    issues.push('Carrybee Store ID is required');
  }

  if (!itemQty || itemQty < 1) {
    issues.push('Order must contain at least 1 item');
  }

  return {
    valid: issues.length === 0,
    issues,
    normalized: { fullName, phone, altPhone, address, weightKg, itemQty },
  };
}

async function savePathaoTokenCache(provider, data) {
  const expiresInSec = Number(data.expires_in || 432000);
  const cache = {
    accessToken: String(data.access_token || ''),
    refreshToken: String(data.refresh_token || provider.tokenCache?.refreshToken || ''),
    expiresAt: new Date(Date.now() + expiresInSec * 1000),
    sandbox: Boolean(provider.sandbox),
  };
  provider.tokenCache = cache;
  if (typeof provider.save === 'function') {
    await provider.save().catch(() => {});
  }
  return cache.accessToken;
}

async function getPathaoToken(provider, { forceFresh = false } = {}) {
  const baseUrl = provider.sandbox
    ? 'https://courier-api-sandbox.pathao.com'
    : 'https://api-hermes.pathao.com';
  const { clientId, clientSecret, username, password } = provider.credentials || {};
  const cache = provider.tokenCache;
  const sameEnv = cache && Boolean(cache.sandbox) === Boolean(provider.sandbox);

  if (!forceFresh && sameEnv && cache.accessToken && cache.expiresAt) {
    const expiresMs = new Date(cache.expiresAt).getTime();
    if (expiresMs > Date.now() + 5 * 60 * 1000) {
      return { baseUrl, token: cache.accessToken, cached: true };
    }
  }

  // Try refresh token first if available for the same environment
  if (!forceFresh && sameEnv && cache.refreshToken) {
    try {
      const refreshRes = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'refresh_token',
          refresh_token: cache.refreshToken,
        }),
      });
      const refreshData = await refreshRes.json().catch(() => ({}));
      if (refreshRes.ok && refreshData.access_token) {
        const token = await savePathaoTokenCache(provider, refreshData);
        return { baseUrl, token, refreshed: true };
      }
    } catch {
      // Fall through to full password grant
    }
  }

  const res = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      username,
      password,
      grant_type: 'password',
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.message || `Pathao auth failed (${res.status})`);
  }
  const token = await savePathaoTokenCache(provider, data);
  return { baseUrl, token, cached: false };
}

async function bookPathao(provider, order, charges, options) {
  const validation = validateOrderForCourier(provider, order, options);
  if (!validation.valid) {
    throw new Error(`Validation failed: ${validation.issues.join(' | ')}`);
  }

  const { fullName, phone, altPhone, address, weightKg, itemQty } = validation.normalized;
  const { baseUrl, token } = await getPathaoToken(provider);
  const storeId = Number(provider.credentials?.storeId || 0);

  const payload = {
    store_id: storeId,
    merchant_order_id: order.orderNumber,
    recipient_name: fullName,
    recipient_phone: phone,
    recipient_address: address,
    delivery_type: order.deliveryMethod === 'EXPRESS' ? 12 : 48,
    item_type: 2,
    special_instruction: options.note || order.notes || '',
    item_quantity: itemQty,
    item_weight: Number(weightKg.toFixed(2)),
    amount_to_collect: Math.max(0, Math.round(charges.codAmount)),
    item_description: (order.items || []).map((i) => i.titleSnapshot).join(', ').slice(0, 200),
  };

  if (altPhone) {
    payload.recipient_secondary_phone = altPhone;
  }

  const res = await fetch(`${baseUrl}/aladdin/api/v1/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  const d = data.data || {};
  if (!res.ok || !d.consignment_id) {
    const fieldErr =
      data.errors && typeof data.errors === 'object'
        ? Object.values(data.errors).flat().join(' | ')
        : '';
    throw new Error(fieldErr || data.message || `Pathao booking failed (${res.status})`);
  }

  const cid = String(d.consignment_id);
  return {
    bookingMode: 'API',
    consignmentId: cid,
    trackingNumber: cid,
    courierStatus: String(d.order_status || 'PENDING').toUpperCase(),
    trackingUrl: buildTrackingUrl(provider.trackingUrlTemplate, cid),
    deliveryChargeOverrideFromApi: d.delivery_fee ? Number(d.delivery_fee) : null,
  };
}

async function bookRedx(provider, order, charges, options) {
  const baseUrl = provider.sandbox
    ? 'https://sandbox.redx.com.bd/v1.0.0-beta'
    : 'https://openapi.redx.com.bd/v1.0.0-beta';
  const { apiToken, pickupStoreId } = provider.credentials || {};
  const weightGrams = Math.round(Number(options.weightKg || 0.5) * 1000);

  const payload = {
    customer_name: order.shippingAddress?.fullName || 'Customer',
    customer_phone: normalizeBdPhone(order.shippingAddress?.phone),
    delivery_area: order.shippingAddress?.city || 'Dhaka',
    delivery_area_id: 1,
    customer_address: `${order.shippingAddress?.street || ''}, ${order.shippingAddress?.city || ''}`,
    merchant_invoice_id: order.orderNumber,
    cash_collection_amount: String(charges.codAmount),
    parcel_weight: String(weightGrams),
    instruction: options.note || order.notes || '',
    value: Number(order.totalAmount || 0),
    ...(pickupStoreId ? { pickup_store_id: Number(pickupStoreId) } : {}),
  };

  const res = await fetch(`${baseUrl}/parcel`, {
    method: 'POST',
    headers: {
      'API-ACCESS-TOKEN': `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  const trackingNumber = String(data.tracking_id || '');
  if (!res.ok || !trackingNumber) {
    throw new Error(data.message || `RedX booking failed (${res.status})`);
  }

  return {
    bookingMode: 'API',
    consignmentId: trackingNumber,
    trackingNumber,
    courierStatus: 'PICKUP_PENDING',
    trackingUrl: buildTrackingUrl(provider.trackingUrlTemplate, trackingNumber),
  };
}

async function bookCarrybee(provider, order, charges, options) {
  const baseUrl = provider.sandbox
    ? 'https://sandbox.carrybee.com'
    : 'https://developers.carrybee.com';
  const { clientId, clientSecret, clientContext, storeId } = provider.credentials || {};
  const itemQty = (order.items || []).reduce((s, i) => s + Number(i.quantity || 1), 0) || 1;
  const weightGrams = Math.max(100, Math.round(Number(options.weightKg || 0.5) * 1000));
  const address = [order.shippingAddress?.street, order.shippingAddress?.city]
    .filter(Boolean)
    .join(', ');

  const payload = {
    store_id: String(storeId || '').trim(),
    merchant_order_id: order.orderNumber,
    delivery_type: order.deliveryMethod === 'EXPRESS' ? 2 : 1,
    product_type: 1,
    recipient_phone: normalizeBdPhone(order.shippingAddress?.phone),
    recipient_name: order.shippingAddress?.fullName || 'Customer',
    recipient_address: address || 'Dhaka',
    special_instruction: options.note || order.notes || '',
    product_description: (order.items || []).map((i) => i.titleSnapshot).join(', ').slice(0, 200),
    item_weight: weightGrams,
    item_quantity: itemQty,
    collectable_amount: charges.codAmount,
  };

  if (order.shippingAddress?.additionalPhone) {
    payload.recipient_secendary_phone = normalizeBdPhone(order.shippingAddress.additionalPhone);
  }

  const res = await fetch(`${baseUrl}/api/v2/orders`, {
    method: 'POST',
    headers: {
      'Client-ID': clientId,
      'Client-Secret': clientSecret,
      'Client-Context': clientContext,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  const d = data.data?.order || data.data || data;
  const consignmentId = String(d.consignment_id || d.consignmentId || '');
  if (!res.ok || !consignmentId) {
    throw new Error(data.message || `Carrybee booking failed (${res.status})`);
  }

  const apiFee = Number(d.delivery_fee ?? d.delivery_charge ?? 0);
  return {
    bookingMode: 'API',
    consignmentId,
    trackingNumber: consignmentId,
    courierStatus: String(d.transfer_status || d.order_status || 'PENDING').toUpperCase(),
    trackingUrl: buildTrackingUrl(provider.trackingUrlTemplate, consignmentId),
    deliveryChargeOverrideFromApi: apiFee > 0 ? apiFee : null,
  };
}

function hasApiCredentials(provider) {
  const c = provider.credentials || {};
  if (provider.type === 'STEADFAST') return Boolean(c.apiKey && c.secretKey);
  if (provider.type === 'PATHAO') return Boolean(c.clientId && c.clientSecret && c.username && c.password && c.storeId);
  if (provider.type === 'REDX') return Boolean(c.apiToken);
  if (provider.type === 'CARRYBEE') return Boolean(c.clientId && c.clientSecret && c.clientContext && c.storeId);
  return false;
}

export async function bookWithProvider(rawProvider, order, options = {}) {
  const provider = withDecryptedCredentials(rawProvider);
  const charges = calculateCourierCharges(provider, order, options.deliveryChargeOverride);
  const useApi = options.mode !== 'MANUAL' && provider.supportsApi && hasApiCredentials(provider);

  if (useApi) {
    const preflight = validateOrderForCourier(provider, order, options);
    if (!preflight.valid) {
      throw new Error(`Validation failed: ${preflight.issues.join(' | ')}`);
    }

    let apiResult;
    if (provider.type === 'STEADFAST') {
      apiResult = await bookSteadfast(provider, order, charges, options);
    } else if (provider.type === 'PATHAO') {
      apiResult = await bookPathao(provider, order, charges, options);
    } else if (provider.type === 'REDX') {
      apiResult = await bookRedx(provider, order, charges, options);
    } else if (provider.type === 'CARRYBEE') {
      apiResult = await bookCarrybee(provider, order, charges, options);
    }

    if (apiResult?.deliveryChargeOverrideFromApi && !options.deliveryChargeOverride) {
      charges.deliveryCharge = apiResult.deliveryChargeOverrideFromApi;
      charges.netPayable = Math.round(charges.codAmount - charges.deliveryCharge - charges.codFee);
    }

    return {
      ...apiResult,
      ...charges,
    };
  }

  const manualCode = String(options.trackingNumber || '').trim() || generateManualTrackingCode(provider, order);
  return {
    bookingMode: 'MANUAL',
    consignmentId: '',
    trackingNumber: manualCode,
    courierStatus: 'BOOKED',
    trackingUrl: buildTrackingUrl(provider.trackingUrlTemplate, manualCode),
    ...charges,
  };
}

export async function testProviderConnection(rawProvider) {
  const provider = withDecryptedCredentials(rawProvider);
  const c = provider.credentials || {};
  if (provider.type === 'PATHAO') {
    if (!c.clientId || !c.clientSecret || !c.username || !c.password) {
      throw new Error('Client ID, Client Secret, Username, and Password are required to test Pathao.');
    }
    const { baseUrl, token, cached, refreshed } = await getPathaoToken(provider);
    const res = await fetch(`${baseUrl}/aladdin/api/v1/stores`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `Pathao stores fetch failed (${res.status})`);
    }
    const stores = (data.data?.data || data.data || []).map((s) => ({
      storeId: s.store_id,
      name: s.store_name || `Store #${s.store_id}`,
      address: s.store_address || '',
      isActive: s.is_active === 1 || s.is_active === true,
      isDefault: Boolean(s.is_default_store),
    }));
    return {
      ok: true,
      env: provider.sandbox ? 'Sandbox' : 'Production',
      tokenStatus: cached ? 'cached' : refreshed ? 'refreshed' : 'issued',
      stores,
      message: `Pathao ${provider.sandbox ? 'Sandbox' : 'Live'} connected! Found ${stores.length} store(s).`,
    };
  }

  if (provider.type === 'CARRYBEE') {
    if (!c.clientId || !c.clientSecret || !c.clientContext) {
      throw new Error('Client ID, Client Secret, and Client Context are required to test Carrybee.');
    }
    const baseUrl = provider.sandbox
      ? 'https://sandbox.carrybee.com'
      : 'https://developers.carrybee.com';
    const res = await fetch(`${baseUrl}/api/v2/stores`, {
      headers: {
        'Client-ID': c.clientId,
        'Client-Secret': c.clientSecret,
        'Client-Context': c.clientContext,
        Accept: 'application/json',
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `Carrybee connection failed (${res.status})`);
    }
    const rawStores = data.data?.stores || data.data?.data || data.data || [];
    const stores = Array.isArray(rawStores)
      ? rawStores.map((s) => ({
          storeId: s.id ?? s.store_id ?? '',
          name: s.name || s.store_name || `Store #${s.id ?? s.store_id}`,
          address: s.address || s.store_address || '',
          isActive: s.is_active !== false && s.is_active !== 0,
          isDefault: Boolean(s.is_default),
        }))
      : [];
    return {
      ok: true,
      env: provider.sandbox ? 'Sandbox' : 'Production',
      stores,
      message: `Carrybee ${provider.sandbox ? 'Sandbox' : 'Live'} connected! Found ${stores.length} store(s).`,
    };
  }

  if (provider.type === 'STEADFAST') {
    const bal = await fetchProviderBalance(provider);
    if (!bal.supported) {
      throw new Error('API Key & Secret Key are required to test Steadfast.');
    }
    return {
      ok: true,
      env: 'Production',
      balance: bal.balance,
      stores: [],
      message: `Steadfast connected! Current balance: ৳${bal.balance}`,
    };
  }

  if (provider.type === 'REDX') {
    if (!c.apiToken) throw new Error('API Token is required to test RedX.');
    const baseUrl = provider.sandbox
      ? 'https://sandbox.redx.com.bd/v1.0.0-beta'
      : 'https://openapi.redx.com.bd/v1.0.0-beta';
    const res = await fetch(`${baseUrl}/pickup/stores`, {
      headers: { 'API-ACCESS-TOKEN': `Bearer ${c.apiToken}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `RedX connection failed (${res.status})`);
    const rawStores = data.pickup_stores || [];
    const stores = Array.isArray(rawStores)
      ? rawStores.map((s) => ({
          storeId: s.id,
          name: s.name || `Store #${s.id}`,
          address: s.address || '',
          isActive: true,
          isDefault: false,
        }))
      : [];
    return {
      ok: true,
      env: provider.sandbox ? 'Sandbox' : 'Production',
      stores,
      message: `RedX ${provider.sandbox ? 'Sandbox' : 'Live'} connected! Found ${stores.length} store(s).`,
    };
  }

  throw new Error('Connection test is only available for API couriers.');
}

export async function fetchProviderBalance(rawProvider) {
  const provider = withDecryptedCredentials(rawProvider);
  if (provider.type === 'STEADFAST' && hasApiCredentials(provider)) {
    const { apiKey, secretKey } = provider.credentials || {};
    const res = await fetch('https://portal.packzy.com/api/v1/get_balance', {
      headers: {
        'Api-Key': apiKey,
        'Secret-Key': secretKey,
        'Content-Type': 'application/json',
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || (data.status && Number(data.status) !== 200)) {
      throw new Error(data.message || `Steadfast balance check failed (${res.status})`);
    }
    const balance = Number(data.current_balance ?? data.balance ?? 0);
    provider.lastBalance = balance;
    provider.lastBalanceAt = new Date();
    await provider.save();
    return { supported: true, balance, updatedAt: provider.lastBalanceAt };
  }

  return {
    supported: false,
    balance: null,
    message:
      'Live balance API is available on Steadfast once API Key & Secret Key are saved. Calculated COD receivable is tracked in the Courier Accounts ledger.',
  };
}

export function normalizeRemoteCourierStatus(raw = '') {
  const rawClean = String(raw || '').trim();
  if (!rawClean) return { courierStatus: 'IN_TRANSIT', orderState: null };

  const norm = rawClean
    .toLowerCase()
    .replace(/[\s.-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .replace(/^_+|_+$/g, '');

  const courierStatus = norm ? norm.toUpperCase() : rawClean.toUpperCase();

  // Check RETURNED and CANCELLED BEFORE DELIVERED so strings like "return delivered"
  // or "delivery failed return" never falsely mark an order as DELIVERED.
  if (
    norm === 'return' ||
    norm.includes('returned') ||
    norm.includes('return_to_merchant') ||
    norm.includes('returned_to_merchant') ||
    norm.includes('return_completed') ||
    norm.includes('return_delivered') ||
    norm.includes('paid_return') ||
    norm.includes('partial_return') ||
    norm.includes('delivery_failed_return') ||
    norm.includes('order_returned')
  ) {
    return { courierStatus, orderState: 'RETURNED' };
  }

  if (norm.includes('cancel')) {
    return { courierStatus, orderState: 'CANCELLED' };
  }

  if (
    norm.includes('delivered') ||
    norm.includes('partial_delivery') ||
    norm.includes('partially_delivered')
  ) {
    return { courierStatus, orderState: 'DELIVERED' };
  }

  if (
    norm.includes('picked') ||
    norm.includes('in_transit') ||
    norm.includes('at_sorting') ||
    norm.includes('at_hub') ||
    norm.includes('at_delivery_hub') ||
    norm.includes('received_at_hub') ||
    norm.includes('on_the_way') ||
    norm.includes('out_for_delivery') ||
    norm.includes('assigned_for_delivery') ||
    norm.includes('shipped') ||
    norm.includes('dispatched') ||
    norm.includes('transit')
  ) {
    return { courierStatus, orderState: 'SHIPPED' };
  }

  return { courierStatus, orderState: null };
}

const PRE_DISPATCH_STATUSES = new Set([
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'PACKED',
  'READY_TO_SHIP',
]);

export async function applyCourierStatusToOrder(
  order,
  providerName,
  rawStatus,
  { collectedAmount = 0 } = {}
) {
  const { courierStatus, orderState } = normalizeRemoteCourierStatus(rawStatus);
  const now = new Date();
  const displayStatus = String(rawStatus || courierStatus).trim();

  if (!order.tracking) order.tracking = {};
  order.tracking.courierStatus = courierStatus;
  order.tracking.lastSyncedAt = now;

  let statusChanged = false;

  if (orderState === 'DELIVERED' && order.orderStatus !== 'DELIVERED') {
    order.orderStatus = 'DELIVERED';
    if (order.paymentMethod === 'COD') {
      order.paymentStatus = 'PAID';
    }
    order.statusHistory.push({
      status: 'DELIVERED',
      note: `Synced from ${providerName}: ${displayStatus}`,
      updatedAt: now,
    });
    statusChanged = true;
  } else if (orderState === 'RETURNED' && order.orderStatus !== 'RETURNED') {
    order.orderStatus = 'RETURNED';
    order.statusHistory.push({
      status: 'RETURNED',
      note: `Synced from ${providerName}: ${displayStatus}`,
      updatedAt: now,
    });
    statusChanged = true;
  } else if (
    orderState === 'CANCELLED' &&
    order.orderStatus !== 'CANCELLED' &&
    order.orderStatus !== 'DELIVERED'
  ) {
    order.orderStatus = 'CANCELLED';
    order.statusHistory.push({
      status: 'CANCELLED',
      note: `Synced from ${providerName}: ${displayStatus}`,
      updatedAt: now,
    });
    statusChanged = true;
  } else if (orderState === 'SHIPPED' && PRE_DISPATCH_STATUSES.has(order.orderStatus)) {
    order.orderStatus = 'SHIPPED';
    order.statusHistory.push({
      status: 'SHIPPED',
      note: `Synced from ${providerName}: ${displayStatus}`,
      updatedAt: now,
    });
    statusChanged = true;
  }

  if (
    Number(collectedAmount) > 0 &&
    order.paymentMethod === 'COD' &&
    order.orderStatus === 'DELIVERED' &&
    order.paymentStatus !== 'PAID'
  ) {
    order.paymentStatus = 'PAID';
  }

  await order.save();
  return { synced: true, statusChanged, courierStatus, orderStatus: order.orderStatus };
}

export async function syncOrderCourierStatus(rawProvider, order) {
  const provider = withDecryptedCredentials(rawProvider);
  if (!provider || !hasApiCredentials(provider) || !order.tracking?.trackingNumber) {
    return { synced: false, reason: 'Missing API credentials or tracking number' };
  }

  let rawStatus = '';
  let collectedAmount = 0;

  if (provider.type === 'STEADFAST') {
    const { apiKey, secretKey } = provider.credentials;
    const endpoint = order.tracking.consignmentId
      ? `https://portal.packzy.com/api/v1/status_by_cid/${encodeURIComponent(order.tracking.consignmentId)}`
      : `https://portal.packzy.com/api/v1/status_by_trackingcode/${encodeURIComponent(order.tracking.trackingNumber)}`;
    const res = await fetch(endpoint, {
      headers: { 'Api-Key': apiKey, 'Secret-Key': secretKey },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Steadfast status fetch failed');
    rawStatus = data.delivery_status || data.status || '';
  } else if (provider.type === 'PATHAO' && order.tracking.consignmentId) {
    const { baseUrl, token } = await getPathaoToken(provider);
    const res = await fetch(
      `${baseUrl}/aladdin/api/v1/orders/${encodeURIComponent(order.tracking.consignmentId)}/info`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Pathao status fetch failed');
    rawStatus = data.data?.order_status || '';
  } else if (provider.type === 'REDX') {
    const baseUrl = provider.sandbox
      ? 'https://sandbox.redx.com.bd/v1.0.0-beta'
      : 'https://openapi.redx.com.bd/v1.0.0-beta';
    const res = await fetch(
      `${baseUrl}/parcel/info/${encodeURIComponent(order.tracking.trackingNumber)}`,
      { headers: { 'API-ACCESS-TOKEN': `Bearer ${provider.credentials.apiToken}` } }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'RedX status fetch failed');
    rawStatus = data.parcel?.status || '';
  } else if (provider.type === 'CARRYBEE') {
    const baseUrl = provider.sandbox
      ? 'https://sandbox.carrybee.com'
      : 'https://developers.carrybee.com';
    const { clientId, clientSecret, clientContext } = provider.credentials;
    const cid = order.tracking.consignmentId || order.tracking.trackingNumber;
    const res = await fetch(
      `${baseUrl}/api/v2/orders/${encodeURIComponent(cid)}/details`,
      {
        headers: {
          'Client-ID': clientId,
          'Client-Secret': clientSecret,
          'Client-Context': clientContext,
          Accept: 'application/json',
        },
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Carrybee status fetch failed');
    rawStatus =
      data.data?.transfer_status ||
      data.data?.order_status ||
      data.data?.status ||
      data.transfer_status ||
      data.order_status ||
      '';
    collectedAmount = Number(data.data?.collected_amount || 0);
  } else {
    return { synced: false, reason: 'Provider does not support live status sync' };
  }

  return applyCourierStatusToOrder(order, provider.name, rawStatus, { collectedAmount });
}

export async function handleCourierWebhook(providerId, payload = {}) {
  await ensureDefaultCouriers();
  const normalizedId = String(providerId || '').trim().toLowerCase();
  const provider = await CourierConfig.findOne({ providerId: normalizedId }).lean();
  const providerName = provider?.name || normalizedId.toUpperCase() || 'Courier';

  const nested = payload?.data && typeof payload.data === 'object' ? payload.data : {};
  const src = { ...nested, ...(payload && typeof payload === 'object' ? payload : {}) };

  const trackingCandidates = [
    src.consignment_id,
    src.consignmentId,
    src.tracking_code,
    src.tracking_id,
    src.trackingNumber,
  ]
    .map((v) => String(v || '').trim())
    .filter(Boolean);

  const orderNumberCandidates = [src.merchant_order_id, src.invoice, src.order_number]
    .map((v) => String(v || '').trim())
    .filter(Boolean);

  const rawStatus =
    src.transfer_status ||
    src.order_status ||
    src.delivery_status ||
    src.status ||
    src.event ||
    '';
  const collectedAmount = Number(src.collected_amount || 0);

  if ((!trackingCandidates.length && !orderNumberCandidates.length) || !rawStatus) {
    return { matched: false, reason: 'Missing identifier or status in webhook payload' };
  }

  const orClauses = [];
  if (trackingCandidates.length > 0) {
    orClauses.push({ 'tracking.consignmentId': { $in: trackingCandidates } });
    orClauses.push({ 'tracking.trackingNumber': { $in: trackingCandidates } });
  }
  if (orderNumberCandidates.length > 0) {
    orClauses.push({ orderNumber: { $in: orderNumberCandidates } });
  }

  const order = await Order.findOne({ $or: orClauses });
  if (!order) {
    return { matched: false, reason: 'Order not found for webhook payload' };
  }

  const result = await applyCourierStatusToOrder(order, providerName, rawStatus, {
    collectedAmount,
  });

  logger.info(
    {
      providerId: normalizedId,
      orderNumber: order.orderNumber,
      courierStatus: result.courierStatus,
      orderStatus: result.orderStatus,
      statusChanged: result.statusChanged,
    },
    'Courier webhook status applied'
  );

  return {
    matched: true,
    orderNumber: order.orderNumber,
    ...result,
  };
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function syncAllActiveCourierOrders({ batchLimit = 40 } = {}) {
  await ensureDefaultCouriers();
  const providers = await CourierConfig.find({ enabled: true }).select('+tokenCache');
  const activeProviders = providers.filter((p) => hasApiCredentials(withDecryptedCredentials(p)));

  if (activeProviders.length === 0) {
    return { updated: 0, statusChanged: 0, skipped: 0, failed: 0 };
  }

  const providerMap = new Map(activeProviders.map((p) => [p.providerId, p]));
  const nameMap = new Map(activeProviders.map((p) => [p.name.toLowerCase(), p]));
  const cutoff = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000);

  const orders = await Order.find({
    'tracking.trackingNumber': { $nin: [null, ''] },
    orderStatus: { $nin: ['DELIVERED', 'CANCELLED', 'RETURNED'] },
    createdAt: { $gte: cutoff },
  })
    .sort({ 'tracking.lastSyncedAt': 1, updatedAt: 1 })
    .limit(Math.max(1, Math.min(100, Number(batchLimit) || 40)));

  let updated = 0;
  let statusChanged = 0;
  let skipped = 0;
  let failed = 0;

  for (const order of orders) {
    const provider =
      providerMap.get(order.tracking?.courierId) ||
      nameMap.get(String(order.tracking?.courierName || '').toLowerCase());
    if (!provider) {
      skipped += 1;
      continue;
    }

    try {
      const result = await syncOrderCourierStatus(provider, order);
      if (result.synced) {
        updated += 1;
        if (result.statusChanged) statusChanged += 1;
      } else {
        skipped += 1;
      }
    } catch (err) {
      failed += 1;
      logger.warn(
        { orderNumber: order.orderNumber, provider: provider.providerId, err: err?.message },
        'Auto courier status sync failed for order'
      );
    }

    await delay(150);
  }

  if (statusChanged > 0 || failed > 0) {
    logger.info(
      { checked: orders.length, updated, statusChanged, skipped, failed },
      'Automatic courier status sync sweep finished'
    );
  }

  return { updated, statusChanged, skipped, failed };
}

let initialSyncTimer = null;

export function startCourierSyncScheduler() {
  registerRepeatableJob({
    name: 'courier-status-sync',
    intervalMs: 5 * 60 * 1000,
    handler: () => syncAllActiveCourierOrders({ batchLimit: 40 }),
  });

  if (initialSyncTimer) clearTimeout(initialSyncTimer);
  initialSyncTimer = setTimeout(() => {
    initialSyncTimer = null;
    syncAllActiveCourierOrders({ batchLimit: 40 }).catch((err) => {
      logger.warn({ err: err?.message }, 'Initial courier sync sweep failed');
    });
  }, 20 * 1000);
  if (typeof initialSyncTimer.unref === 'function') {
    initialSyncTimer.unref();
  }
}

export function stopCourierSyncScheduler() {
  if (initialSyncTimer) {
    clearTimeout(initialSyncTimer);
    initialSyncTimer = null;
  }
}
