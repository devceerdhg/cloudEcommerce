import crypto from 'crypto';
import { Order } from '../models/order.model.js';
import { TrackingConfig } from '../models/trackingConfig.model.js';
import { TrackingEventLog } from '../models/trackingEventLog.model.js';
import { cached } from '../utils/memoryCache.js';

const DEFAULT_CONFIG = {
  currency: 'BDT',
  purchaseTriggerMode: 'SMART',
  facebook: {
    enabled: false,
    pixelId: '',
    capiEnabled: false,
    accessToken: '',
    testEventCode: '',
    advancedMatching: true,
  },
  google: {
    ga4Enabled: false,
    measurementId: '',
    mpEnabled: false,
    apiSecret: '',
    googleAdsEnabled: false,
    googleAdsId: '',
    googleAdsPurchaseLabel: '',
    gtmEnabled: false,
    gtmContainerId: '',
  },
  tiktok: {
    enabled: false,
    pixelId: '',
    eventsApiEnabled: false,
    accessToken: '',
    testEventCode: '',
  },
  events: {
    pageView: true,
    viewContent: true,
    search: true,
    addToCart: true,
    addToWishlist: true,
    initiateCheckout: true,
    addPaymentInfo: true,
    purchase: true,
    viewCampaign: true,
  },
};

export const sha256 = (input) => {
  if (!input) return '';
  return crypto.createHash('sha256').update(String(input).trim().toLowerCase()).digest('hex');
};

/** Normalizes a BD or international phone into digits-only with country code (e.g. 8801712345678). */
export const normalizePhoneDigits = (phone) => {
  if (!phone) return '';
  let digits = String(phone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('01') && digits.length === 11) {
    digits = `88${digits}`;
  } else if (digits.startsWith('1') && digits.length === 10) {
    digits = `880${digits}`;
  }
  return digits;
};

export const getFullTrackingConfig = async () =>
  cached('tracking:full', 60 * 1000, async () => {
    const doc = await TrackingConfig.findOne({ key: 'default' }).lean();
    return {
      currency: doc?.currency || DEFAULT_CONFIG.currency,
      purchaseTriggerMode: doc?.purchaseTriggerMode || DEFAULT_CONFIG.purchaseTriggerMode,
      facebook: { ...DEFAULT_CONFIG.facebook, ...(doc?.facebook || {}) },
      google: { ...DEFAULT_CONFIG.google, ...(doc?.google || {}) },
      tiktok: { ...DEFAULT_CONFIG.tiktok, ...(doc?.tiktok || {}) },
      events: { ...DEFAULT_CONFIG.events, ...(doc?.events || {}) },
    };
  });

export const getPublicTrackingConfig = async () =>
  cached('tracking:public', 60 * 1000, async () => {
    const cfg = await getFullTrackingConfig();
    return {
      currency: cfg.currency,
      purchaseTriggerMode: cfg.purchaseTriggerMode,
      serverRelayEnabled: Boolean(
        (cfg.facebook.enabled && cfg.facebook.capiEnabled && cfg.facebook.pixelId && cfg.facebook.accessToken) ||
          (cfg.google.ga4Enabled && cfg.google.mpEnabled && cfg.google.measurementId && cfg.google.apiSecret) ||
          (cfg.tiktok.enabled && cfg.tiktok.eventsApiEnabled && cfg.tiktok.pixelId && cfg.tiktok.accessToken)
      ),
      facebook: {
        enabled: Boolean(cfg.facebook.enabled && cfg.facebook.pixelId),
        pixelId: cfg.facebook.pixelId || '',
        advancedMatching: Boolean(cfg.facebook.advancedMatching),
      },
      google: {
        ga4Enabled: Boolean(cfg.google.ga4Enabled && cfg.google.measurementId),
        measurementId: cfg.google.measurementId || '',
        googleAdsEnabled: Boolean(cfg.google.googleAdsEnabled && cfg.google.googleAdsId),
        googleAdsId: cfg.google.googleAdsId || '',
        googleAdsPurchaseLabel: cfg.google.googleAdsPurchaseLabel || '',
        gtmEnabled: Boolean(cfg.google.gtmEnabled && cfg.google.gtmContainerId),
        gtmContainerId: cfg.google.gtmContainerId || '',
      },
      tiktok: {
        enabled: Boolean(cfg.tiktok.enabled && cfg.tiktok.pixelId),
        pixelId: cfg.tiktok.pixelId || '',
      },
      events: cfg.events,
    };
  });

const EVENT_FLAG_MAP = {
  PageView: 'pageView',
  ViewContent: 'viewContent',
  Search: 'search',
  AddToCart: 'addToCart',
  AddToWishlist: 'addToWishlist',
  InitiateCheckout: 'initiateCheckout',
  AddPaymentInfo: 'addPaymentInfo',
  Purchase: 'purchase',
  ViewCampaign: 'viewCampaign',
};

const GA4_EVENT_MAP = {
  PageView: 'page_view',
  ViewContent: 'view_item',
  Search: 'search',
  AddToCart: 'add_to_cart',
  AddToWishlist: 'add_to_wishlist',
  InitiateCheckout: 'begin_checkout',
  AddPaymentInfo: 'add_payment_info',
  Purchase: 'purchase',
  ViewCampaign: 'select_promotion',
};

const TIKTOK_EVENT_MAP = {
  PageView: 'Pageview',
  ViewContent: 'ViewContent',
  Search: 'Search',
  AddToCart: 'AddToCart',
  AddToWishlist: 'AddToWishlist',
  InitiateCheckout: 'InitiateCheckout',
  AddPaymentInfo: 'AddPaymentInfo',
  Purchase: 'CompletePayment',
  ViewCampaign: 'ViewContent',
};

const sendFacebookCapi = async ({ cfg, eventName, eventId, eventTime, sourceUrl, user, custom, isTest }) => {
  const { pixelId, accessToken, testEventCode, advancedMatching } = cfg.facebook;
  const phoneDigits = normalizePhoneDigits(user.phone);
  const nameParts = String(user.fullName || '').trim().split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] || '';
  const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';
  const cityClean = String(user.city || '').replace(/[^a-zA-Z]/g, '').toLowerCase();

  const userData = {
    ...(user.clientIp ? { client_ip_address: user.clientIp } : {}),
    ...(user.userAgent ? { client_user_agent: user.userAgent } : {}),
    ...(user.fbc ? { fbc: user.fbc } : {}),
    ...(user.fbp ? { fbp: user.fbp } : {}),
  };

  if (advancedMatching) {
    if (phoneDigits) userData.ph = [sha256(phoneDigits)];
    if (user.email) userData.em = [sha256(user.email)];
    if (firstName) userData.fn = [sha256(firstName)];
    if (lastName) userData.ln = [sha256(lastName)];
    if (cityClean) userData.ct = [sha256(cityClean)];
    userData.country = [sha256('bd')];
    if (user.externalId) userData.external_id = [sha256(user.externalId)];
  }

  const contents = (custom.items || []).map((item) => ({
    id: String(item.id || item.sku || ''),
    quantity: Number(item.quantity || 1),
    item_price: Number(item.price || 0),
  }));

  const eventPayload = {
    event_name: eventName,
    event_time: eventTime,
    event_id: eventId,
    action_source: 'website',
    ...(sourceUrl ? { event_source_url: sourceUrl } : {}),
    user_data: userData,
    custom_data: {
      currency: custom.currency || cfg.currency || 'BDT',
      ...(custom.value !== undefined ? { value: Number(custom.value || 0) } : {}),
      ...(contents.length > 0
        ? {
            content_type: 'product',
            content_ids: contents.map((c) => c.id),
            contents,
            num_items: contents.reduce((s, c) => s + c.quantity, 0),
          }
        : {}),
      ...(custom.orderNumber ? { order_id: custom.orderNumber } : {}),
      ...(custom.searchString ? { search_string: custom.searchString } : {}),
      ...(custom.campaignSlug ? { content_category: custom.campaignSlug } : {}),
    },
  };

  const body = {
    data: [eventPayload],
    ...(testEventCode ? { test_event_code: testEventCode } : {}),
  };

  const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });

  const text = await res.text();
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    // ignore
  }

  const ok = res.ok && !parsed?.error;
  const msg = ok
    ? `events_received: ${parsed?.events_received ?? 1}${testEventCode ? ` (test: ${testEventCode})` : ''}`
    : parsed?.error?.message || text.slice(0, 300);

  return { ok, httpStatus: res.status, message: msg, isTest };
};

const sendTikTokEventsApi = async ({ cfg, eventName, eventId, eventTime, sourceUrl, user, custom, isTest }) => {
  const { pixelId, accessToken, testEventCode } = cfg.tiktok;
  const ttEvent = TIKTOK_EVENT_MAP[eventName] || eventName;
  const phoneDigits = normalizePhoneDigits(user.phone);

  const ttUser = {
    ...(user.clientIp ? { ip: user.clientIp } : {}),
    ...(user.userAgent ? { user_agent: user.userAgent } : {}),
    ...(user.ttclid ? { ttclid: user.ttclid } : {}),
    ...(user.ttp ? { ttp: user.ttp } : {}),
    ...(phoneDigits ? { phone: sha256(`+${phoneDigits}`) } : {}),
    ...(user.email ? { email: sha256(user.email) } : {}),
    ...(user.externalId ? { external_id: sha256(user.externalId) } : {}),
  };

  const contents = (custom.items || []).map((item) => ({
    content_id: String(item.id || item.sku || ''),
    content_name: String(item.name || 'Product'),
    content_type: 'product',
    quantity: Number(item.quantity || 1),
    price: Number(item.price || 0),
  }));

  const body = {
    event_source: 'web',
    event_source_id: pixelId,
    ...(testEventCode ? { test_event_code: testEventCode } : {}),
    data: [
      {
        event: ttEvent,
        event_time: eventTime,
        event_id: eventId,
        page: {
          url: sourceUrl || '',
          referrer: user.referrer || '',
        },
        user: ttUser,
        properties: {
          currency: custom.currency || cfg.currency || 'BDT',
          ...(custom.value !== undefined ? { value: Number(custom.value || 0) } : {}),
          ...(contents.length > 0 ? { contents, content_type: 'product' } : {}),
          ...(custom.orderNumber ? { order_id: custom.orderNumber } : {}),
          ...(custom.searchString ? { query: custom.searchString } : {}),
        },
      },
    ],
  };

  const res = await fetch('https://business-api.tiktok.com/open_api/v1.3/event/track/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Access-Token': accessToken,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });

  const text = await res.text();
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    // ignore
  }

  const ok = res.ok && parsed?.code === 0;
  const msg = ok
    ? `${parsed?.message || 'OK'}${testEventCode ? ` (test: ${testEventCode})` : ''}`
    : parsed?.message || text.slice(0, 300);

  return { ok, httpStatus: res.status, message: msg, isTest };
};

const sendGoogleMp = async ({ cfg, eventName, eventId, sourceUrl, user, custom, attribution, isTest }) => {
  const { measurementId, apiSecret } = cfg.google;
  const gaEventName = GA4_EVENT_MAP[eventName] || 'custom_event';
  const clientId =
    user.gaClientId ||
    `${Math.floor(100000000 + Math.random() * 900000000)}.${Math.floor(Date.now() / 1000)}`;

  const items = (custom.items || []).map((item) => ({
    item_id: String(item.id || item.sku || ''),
    item_name: String(item.name || 'Product'),
    price: Number(item.price || 0),
    quantity: Number(item.quantity || 1),
  }));

  const params = {
    currency: custom.currency || cfg.currency || 'BDT',
    event_id: eventId,
    engagement_time_msec: 100,
    ...(custom.value !== undefined ? { value: Number(custom.value || 0) } : {}),
    ...(custom.orderNumber ? { transaction_id: custom.orderNumber } : {}),
    ...(custom.shipping !== undefined ? { shipping: Number(custom.shipping || 0) } : {}),
    ...(custom.coupon ? { coupon: custom.coupon } : {}),
    ...(custom.searchString ? { search_term: custom.searchString } : {}),
    ...(sourceUrl ? { page_location: sourceUrl } : {}),
    ...(attribution?.utmSource ? { source: attribution.utmSource } : {}),
    ...(attribution?.utmMedium ? { medium: attribution.utmMedium } : {}),
    ...(attribution?.utmCampaign ? { campaign: attribution.utmCampaign } : {}),
    ...(items.length > 0 ? { items } : {}),
  };

  const endpoint = isTest
    ? 'https://www.google-analytics.com/debug/mp/collect'
    : 'https://www.google-analytics.com/mp/collect';

  const url = `${endpoint}?measurement_id=${encodeURIComponent(measurementId)}&api_secret=${encodeURIComponent(apiSecret)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      ...(user.externalId ? { user_id: String(user.externalId) } : {}),
      events: [{ name: gaEventName, params }],
    }),
    signal: AbortSignal.timeout(8000),
  });

  const text = await res.text();
  let validationIssue = '';
  if (isTest && text) {
    try {
      const parsed = JSON.parse(text);
      const msgs = parsed?.validationMessages || [];
      if (msgs.length > 0) {
        validationIssue = msgs.map((m) => m.description).join('; ');
      }
    } catch {
      // ignore
    }
  }

  const ok = res.ok && !validationIssue;
  const msg = ok ? (isTest ? 'GA4 Debug validation passed (0 issues)' : 'Accepted (204)') : validationIssue || text.slice(0, 300);
  return { ok, httpStatus: res.status, message: msg, isTest };
};

const recordLog = async (entry) => {
  try {
    await TrackingEventLog.create(entry);
  } catch {
    // never fail caller due to logging
  }
};

/**
 * Dispatches a conversion event across all enabled Server-Side APIs (Meta CAPI, GA4 MP, TikTok Events API).
 */
export const dispatchConversionEvent = async ({
  eventName,
  eventId,
  sourceUrl = '',
  user = {},
  custom = {},
  attribution = {},
  isTest = false,
  onlyPlatform = null,
}) => {
  const cfg = await getFullTrackingConfig();
  const flagKey = EVENT_FLAG_MAP[eventName];
  if (!isTest && flagKey && cfg.events?.[flagKey] === false) {
    return [];
  }

  const finalEventId = eventId || `evt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const eventTime = Math.floor(Date.now() / 1000);
  const tasks = [];

  const shouldRunFb =
    (!onlyPlatform || onlyPlatform === 'FACEBOOK_CAPI') &&
    cfg.facebook.pixelId &&
    cfg.facebook.accessToken &&
    (isTest || (cfg.facebook.enabled && cfg.facebook.capiEnabled));

  if (shouldRunFb) {
    tasks.push({
      platform: 'FACEBOOK_CAPI',
      promise: sendFacebookCapi({
        cfg,
        eventName,
        eventId: finalEventId,
        eventTime,
        sourceUrl,
        user,
        custom,
        isTest,
      }),
    });
  }

  const shouldRunGoogle =
    (!onlyPlatform || onlyPlatform === 'GOOGLE_MP') &&
    cfg.google.measurementId &&
    cfg.google.apiSecret &&
    (isTest || (cfg.google.ga4Enabled && cfg.google.mpEnabled));

  if (shouldRunGoogle) {
    tasks.push({
      platform: 'GOOGLE_MP',
      promise: sendGoogleMp({
        cfg,
        eventName,
        eventId: finalEventId,
        sourceUrl,
        user,
        custom,
        attribution,
        isTest,
      }),
    });
  }

  const shouldRunTikTok =
    (!onlyPlatform || onlyPlatform === 'TIKTOK_EVENTS_API') &&
    cfg.tiktok.pixelId &&
    cfg.tiktok.accessToken &&
    (isTest || (cfg.tiktok.enabled && cfg.tiktok.eventsApiEnabled));

  if (shouldRunTikTok) {
    tasks.push({
      platform: 'TIKTOK_EVENTS_API',
      promise: sendTikTokEventsApi({
        cfg,
        eventName,
        eventId: finalEventId,
        eventTime,
        sourceUrl,
        user,
        custom,
        isTest,
      }),
    });
  }

  if (tasks.length === 0) return [];

  const settled = await Promise.allSettled(tasks.map((t) => t.promise));
  const results = [];

  for (let i = 0; i < tasks.length; i += 1) {
    const platform = tasks[i].platform;
    const outcome = settled[i];
    const logData =
      outcome.status === 'fulfilled'
        ? {
            platform,
            eventName,
            eventId: finalEventId,
            orderNumber: custom.orderNumber || '',
            status: outcome.value.ok ? 'SUCCESS' : 'FAILED',
            httpStatus: outcome.value.httpStatus || 0,
            isTest,
            utmSource: attribution?.utmSource || '',
            utmCampaign: attribution?.utmCampaign || '',
            value: Number(custom.value || 0),
            currency: custom.currency || cfg.currency || 'BDT',
            responseMessage: outcome.value.message || '',
          }
        : {
            platform,
            eventName,
            eventId: finalEventId,
            orderNumber: custom.orderNumber || '',
            status: 'FAILED',
            httpStatus: 0,
            isTest,
            utmSource: attribution?.utmSource || '',
            utmCampaign: attribution?.utmCampaign || '',
            value: Number(custom.value || 0),
            currency: custom.currency || cfg.currency || 'BDT',
            responseMessage: outcome.reason?.message || 'Network timeout or request error',
          };

    await recordLog(logData);
    results.push(logData);
  }

  return results;
};

/**
 * Idempotently dispatches Server-Side Purchase across Meta CAPI, Google MP, and TikTok Events API.
 * Uses deterministic eventId (`purchase_<orderNumber>`) matching Browser Pixel Purchase for 100% deduplication.
 */
export const dispatchOrderPurchaseTracking = async (order, { force = false, baseClientUrl = '' } = {}) => {
  if (!order) return [];
  const cfg = await getFullTrackingConfig();

  if (!force && cfg.purchaseTriggerMode === 'SMART') {
    const readyToTrack = order.paymentMethod === 'COD' || order.paymentStatus === 'PAID';
    if (!readyToTrack) return [];
  }

  // Atomic guard so IPN + success redirect or retries never double-send Purchase CAPI
  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, 'attribution.capiPurchaseSentAt': { $in: [null, undefined] } },
    { $set: { 'attribution.capiPurchaseSentAt': new Date() } },
    { returnDocument: 'after' }
  ).lean();

  if (!claimed) return [];

  const attr = claimed.attribution || {};
  const eventId = attr.purchaseEventId || `purchase_${claimed.orderNumber}`;
  const sourceUrl =
    attr.checkoutUrl ||
    (baseClientUrl ? `${baseClientUrl}/order-success/${claimed.orderNumber}` : '');

  return dispatchConversionEvent({
    eventName: 'Purchase',
    eventId,
    sourceUrl,
    attribution: attr,
    user: {
      fullName: claimed.shippingAddress?.fullName || '',
      phone: claimed.shippingAddress?.phone || '',
      email: claimed.shippingAddress?.email || '',
      city: claimed.shippingAddress?.city || '',
      externalId: claimed.user ? String(claimed.user) : claimed.shippingAddress?.phone || '',
      clientIp: attr.clientIp || '',
      userAgent: attr.userAgent || '',
      fbc: attr.fbc || '',
      fbp: attr.fbp || '',
      gclid: attr.gclid || '',
      ttclid: attr.ttclid || '',
      ttp: attr.ttp || '',
      gaClientId: attr.gaClientId || '',
      referrer: attr.referrer || '',
    },
    custom: {
      currency: cfg.currency || 'BDT',
      value: claimed.totalAmount,
      shipping: claimed.shippingFee || 0,
      coupon: claimed.couponCode || '',
      orderNumber: claimed.orderNumber,
      items: (claimed.items || []).map((item) => ({
        id: String(item.product || item.skuSnapshot || ''),
        sku: item.skuSnapshot || '',
        name: item.titleSnapshot || 'Product',
        price: item.unitPrice,
        quantity: item.quantity,
      })),
    },
  });
};
