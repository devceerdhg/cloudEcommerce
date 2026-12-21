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

async function getPathaoToken(provider) {
  const baseUrl = provider.sandbox
    ? 'https://courier-api-sandbox.pathao.com'
    : 'https://api-hermes.pathao.com';
  const { clientId, clientSecret, username, password } = provider.credentials || {};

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
  return { baseUrl, token: data.access_token };
}

async function bookPathao(provider, order, charges, options) {
  const { baseUrl, token } = await getPathaoToken(provider);
  const storeId = Number(provider.credentials?.storeId || 0);
  const itemQty = (order.items || []).reduce((s, i) => s + Number(i.quantity || 1), 0) || 1;
  const weightKg = Number(options.weightKg || 0.5);

  const res = await fetch(`${baseUrl}/aladdin/api/v1/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      store_id: storeId,
      merchant_order_id: order.orderNumber,
      recipient_name: order.shippingAddress?.fullName || 'Customer',
      recipient_phone: normalizeBdPhone(order.shippingAddress?.phone),
      recipient_address: `${order.shippingAddress?.street || ''}, ${order.shippingAddress?.city || ''}`,
      delivery_type: 48,
      item_type: 2,
      special_instruction: options.note || order.notes || '',
      item_quantity: itemQty,
      item_weight: weightKg,
      amount_to_collect: charges.codAmount,
      item_description: (order.items || []).map((i) => i.titleSnapshot).join(', ').slice(0, 200),
    }),
  });

  const data = await res.json().catch(() => ({}));
  const d = data.data || {};
  if (!res.ok || !d.consignment_id) {
    throw new Error(data.message || `Pathao booking failed (${res.status})`);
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

export async function bookWithProvider(provider, order, options = {}) {
  const charges = calculateCourierCharges(provider, order, options.deliveryChargeOverride);
  const useApi = options.mode !== 'MANUAL' && provider.supportsApi && hasApiCredentials(provider);

  if (useApi) {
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

export async function fetchProviderBalance(provider) {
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

function normalizeRemoteCourierStatus(raw = '') {
  const s = String(raw || '').toLowerCase().trim();
  if (!s) return { courierStatus: 'IN_TRANSIT', orderState: null };
  if (
    s === 'delivered' ||
    s === 'partial_delivered' ||
    s === 'delivered_approval_pending' ||
    s === 'order.delivered'
  ) {
    return { courierStatus: s.toUpperCase(), orderState: 'DELIVERED' };
  }
  if (
    s === 'cancelled' ||
    s === 'cancelled_approval_pending' ||
    s === 'returned' ||
    s === 'return' ||
    s === 'order.returned-to-merchant' ||
    s === 'order.cancelled'
  ) {
    return { courierStatus: s.toUpperCase(), orderState: 'CANCELLED' };
  }
  return { courierStatus: s.toUpperCase(), orderState: null };
}

export async function syncOrderCourierStatus(provider, order) {
  if (!provider || !hasApiCredentials(provider) || !order.tracking?.trackingNumber) {
    return { synced: false, reason: 'Missing API credentials or tracking number' };
  }

  let rawStatus = '';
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
  } else {
    return { synced: false, reason: 'Provider does not support live status sync' };
  }

  const { courierStatus, orderState } = normalizeRemoteCourierStatus(rawStatus);
  order.tracking.courierStatus = courierStatus;
  order.tracking.lastSyncedAt = new Date();

  if (orderState === 'DELIVERED' && order.orderStatus !== 'DELIVERED') {
    order.orderStatus = 'DELIVERED';
    if (order.paymentMethod === 'COD') {
      order.paymentStatus = 'PAID';
    }
    order.statusHistory.push({
      status: 'DELIVERED',
      note: `Synced from ${provider.name}: ${courierStatus}`,
      updatedAt: new Date(),
    });
  } else if (orderState === 'CANCELLED' && order.orderStatus !== 'CANCELLED') {
    order.orderStatus = 'CANCELLED';
    order.statusHistory.push({
      status: 'CANCELLED',
      note: `Synced from ${provider.name}: ${courierStatus}`,
      updatedAt: new Date(),
    });
  }

  await order.save();
  return { synced: true, courierStatus, orderStatus: order.orderStatus };
}
