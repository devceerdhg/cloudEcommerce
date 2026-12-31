import { trackingApi } from '../api/tracking.api';

const ATTR_STORAGE_KEY = 'maison_attribution_v1';
const PUBLIC_CFG_CACHE_KEY = 'maison_tracking_cfg_v1';

let runtimeConfig = null;
let initializedScripts = {
  fbPixelId: null,
  gtmId: null,
  gtagPrimaryId: null,
  ga4Configured: null,
  gadsConfigured: null,
  tiktokPixelId: null,
};

const readCookie = (name) => {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(?:^|; )${name.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1')}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
};

const writeCookie = (name, value, days = 90) => {
  if (typeof document === 'undefined' || !value) return;
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
};

const extractGaClientId = () => {
  const gaCookie = readCookie('_ga');
  if (gaCookie) {
    // Format: GA1.1.123456789.1700000000
    const parts = gaCookie.split('.');
    if (parts.length >= 4) {
      return `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
    }
  }
  try {
    let cid = localStorage.getItem('maison_ga_cid');
    if (!cid) {
      cid = `${Math.floor(100000000 + Math.random() * 900000000)}.${Math.floor(Date.now() / 1000)}`;
      localStorage.setItem('maison_ga_cid', cid);
    }
    return cid;
  } catch {
    return '';
  }
};

export const captureAttributionFromUrl = (campaignSlugHint = '') => {
  if (typeof window === 'undefined') return {};
  let stored = {};
  try {
    stored = JSON.parse(localStorage.getItem(ATTR_STORAGE_KEY) || '{}') || {};
  } catch {
    stored = {};
  }

  const params = new URLSearchParams(window.location.search);
  const utmSource = params.get('utm_source');
  const utmMedium = params.get('utm_medium');
  const utmCampaign = params.get('utm_campaign');
  const utmContent = params.get('utm_content');
  const utmTerm = params.get('utm_term');
  const fbclid = params.get('fbclid');
  const gclid = params.get('gclid');
  const ttclid = params.get('ttclid');

  let updated = { ...stored };
  const isAdminPath = window.location.pathname.startsWith('/admin');
  if (!isAdminPath && (!updated.landingPage || String(updated.landingPage).includes('/admin'))) {
    updated.landingPage = window.location.href.slice(0, 500);
  }
  if (!updated.referrer && document.referrer && !document.referrer.includes(window.location.hostname)) {
    updated.referrer = document.referrer.slice(0, 500);
  }

  if (utmSource) updated.utmSource = utmSource;
  if (utmMedium) updated.utmMedium = utmMedium;
  if (utmCampaign) updated.utmCampaign = utmCampaign;
  if (utmContent) updated.utmContent = utmContent;
  if (utmTerm) updated.utmTerm = utmTerm;
  if (campaignSlugHint && !updated.utmCampaign) {
    updated.utmCampaign = campaignSlugHint;
  }

  if (fbclid) {
    updated.fbclid = fbclid;
    const fbc = `fb.1.${Date.now()}.${fbclid}`;
    updated.fbc = fbc;
    writeCookie('_fbc', fbc, 90);
    if (!updated.utmSource) updated.utmSource = 'facebook';
  }
  if (gclid) {
    updated.gclid = gclid;
    if (!updated.utmSource) updated.utmSource = 'google';
  }
  if (ttclid) {
    updated.ttclid = ttclid;
    if (!updated.utmSource) updated.utmSource = 'tiktok';
  }

  try {
    localStorage.setItem(ATTR_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
  return updated;
};

export const getAttributionSnapshot = (overrides = {}) => {
  if (typeof window === 'undefined') return overrides;
  let stored = {};
  try {
    stored = JSON.parse(localStorage.getItem(ATTR_STORAGE_KEY) || '{}') || {};
  } catch {
    stored = {};
  }

  const fbp = readCookie('_fbp') || stored.fbp || '';
  const fbc = readCookie('_fbc') || stored.fbc || '';
  const ttp = readCookie('_ttp') || stored.ttp || '';
  const gaClientId = extractGaClientId();

  return {
    utmSource: stored.utmSource || '',
    utmMedium: stored.utmMedium || '',
    utmCampaign: stored.utmCampaign || '',
    utmContent: stored.utmContent || '',
    utmTerm: stored.utmTerm || '',
    fbclid: stored.fbclid || '',
    fbc,
    fbp,
    gclid: stored.gclid || '',
    ttclid: stored.ttclid || '',
    ttp,
    gaClientId,
    landingPage: stored.landingPage || window.location.href.slice(0, 500),
    referrer: stored.referrer || (document.referrer ? document.referrer.slice(0, 500) : ''),
    ...overrides,
  };
};

const injectFacebookPixel = (pixelId) => {
  if (!pixelId || typeof window === 'undefined') return;
  if (!window.fbq) {
    const n = (window.fbq = function (...args) {
      if (n.callMethod) n.callMethod.apply(n, args);
      else n.queue.push(args);
    });
    if (!window._fbq) window._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
  }
  if (initializedScripts.fbPixelId !== pixelId) {
    window.fbq('init', pixelId);
    initializedScripts.fbPixelId = pixelId;
  }
};

const injectGtm = (containerId) => {
  if (!containerId || typeof window === 'undefined' || initializedScripts.gtmId === containerId) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`;
  document.head.appendChild(s);
  initializedScripts.gtmId = containerId;
};

const injectGtag = ({ ga4Enabled, measurementId, googleAdsEnabled, googleAdsId }) => {
  if (typeof window === 'undefined') return;
  const primaryId = (ga4Enabled && measurementId) || (googleAdsEnabled && googleAdsId) || '';
  if (!primaryId) return;

  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
  }

  if (!initializedScripts.gtagPrimaryId) {
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryId)}`;
    document.head.appendChild(s);
    initializedScripts.gtagPrimaryId = primaryId;
  }

  if (ga4Enabled && measurementId && initializedScripts.ga4Configured !== measurementId) {
    window.gtag('config', measurementId, { send_page_view: false });
    initializedScripts.ga4Configured = measurementId;
  }

  if (googleAdsEnabled && googleAdsId && initializedScripts.gadsConfigured !== googleAdsId) {
    window.gtag('config', googleAdsId);
    initializedScripts.gadsConfigured = googleAdsId;
  }
};

const injectTikTokPixel = (pixelId) => {
  if (!pixelId || typeof window === 'undefined' || initializedScripts.tiktokPixelId === pixelId) return;
  window.TiktokAnalyticsObject = 'ttq';
  const ttq = (window.ttq = window.ttq || []);
  ttq.methods = [
    'page',
    'track',
    'identify',
    'instances',
    'debug',
    'on',
    'off',
    'once',
    'ready',
    'alias',
    'group',
    'enableCookie',
    'disableCookie',
    'holdConsent',
    'revokeConsent',
    'grantConsent',
  ];
  ttq.setAndDefer = function (t, e) {
    t[e] = function (...args) {
      t.push([e, ...args]);
    };
  };
  for (let i = 0; i < ttq.methods.length; i += 1) {
    ttq.setAndDefer(ttq, ttq.methods[i]);
  }
  ttq.load = function (id) {
    const u = 'https://analytics.tiktok.com/i18n/pixel/events.js';
    ttq._i = ttq._i || {};
    ttq._i[id] = [];
    ttq._i[id]._u = u;
    ttq._t = ttq._t || {};
    ttq._t[id] = +new Date();
    const s = document.createElement('script');
    s.type = 'text/javascript';
    s.async = true;
    s.src = `${u}?sdkid=${encodeURIComponent(id)}&lib=ttq`;
    document.head.appendChild(s);
  };
  ttq.load(pixelId);
  initializedScripts.tiktokPixelId = pixelId;
};

export const applyTrackingConfig = (cfg) => {
  if (!cfg) return;
  runtimeConfig = cfg;
  try {
    localStorage.setItem(PUBLIC_CFG_CACHE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }

  if (cfg.facebook?.enabled && cfg.facebook?.pixelId) {
    injectFacebookPixel(cfg.facebook.pixelId);
  }
  if (cfg.google?.gtmEnabled && cfg.google?.gtmContainerId) {
    injectGtm(cfg.google.gtmContainerId);
  }
  if (
    (cfg.google?.ga4Enabled && cfg.google?.measurementId) ||
    (cfg.google?.googleAdsEnabled && cfg.google?.googleAdsId)
  ) {
    injectGtag(cfg.google);
  }
  if (cfg.tiktok?.enabled && cfg.tiktok?.pixelId) {
    injectTikTokPixel(cfg.tiktok.pixelId);
  }
};

export const bootstrapTracking = async () => {
  if (typeof window === 'undefined') return null;
  try {
    const cachedRaw = localStorage.getItem(PUBLIC_CFG_CACHE_KEY);
    if (cachedRaw && !runtimeConfig) {
      applyTrackingConfig(JSON.parse(cachedRaw));
    }
  } catch {
    // ignore
  }

  try {
    const fresh = await trackingApi.getPublicConfig();
    applyTrackingConfig(fresh);
    return fresh;
  } catch {
    return runtimeConfig;
  }
};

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
  ViewContent: 'ViewContent',
  Search: 'Search',
  AddToCart: 'AddToCart',
  AddToWishlist: 'AddToWishlist',
  InitiateCheckout: 'InitiateCheckout',
  AddPaymentInfo: 'AddPaymentInfo',
  Purchase: 'CompletePayment',
  ViewCampaign: 'ViewContent',
};

const makeEventId = (prefix = 'evt') =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

/**
 * Unified multi-platform event dispatcher (Meta Pixel, GA4, Google Ads, GTM dataLayer, TikTok Pixel + Server CAPI relay).
 */
export const trackEvent = (eventName, payload = {}) => {
  if (typeof window === 'undefined') return '';
  if (window.location.pathname.startsWith('/admin')) return '';

  const cfg = runtimeConfig;
  const flagKey = EVENT_FLAG_MAP[eventName];
  if (cfg?.events && flagKey && cfg.events[flagKey] === false) {
    return '';
  }

  const eventId = payload.eventId || makeEventId(eventName.toLowerCase());
  const currency = payload.currency || cfg?.currency || 'BDT';
  const items = Array.isArray(payload.items) ? payload.items : [];
  const value =
    payload.value !== undefined
      ? Number(payload.value || 0)
      : items.length > 0
        ? items.reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 1), 0)
        : undefined;

  // 1) Meta (Facebook) Pixel
  if (cfg?.facebook?.enabled && window.fbq) {
    const fbParams = {
      currency,
      ...(value !== undefined ? { value } : {}),
      ...(items.length > 0
        ? {
            content_type: 'product',
            content_ids: items.map((i) => String(i.id || i.sku || '')),
            contents: items.map((i) => ({
              id: String(i.id || i.sku || ''),
              quantity: Number(i.quantity || 1),
              item_price: Number(i.price || 0),
            })),
            num_items: items.reduce((s, i) => s + Number(i.quantity || 1), 0),
          }
        : {}),
      ...(payload.orderNumber ? { order_id: payload.orderNumber } : {}),
      ...(payload.searchString ? { search_string: payload.searchString } : {}),
      ...(payload.campaignTitle ? { content_name: payload.campaignTitle } : {}),
      ...(payload.campaignSlug ? { content_category: payload.campaignSlug } : {}),
    };

    if (eventName === 'ViewCampaign') {
      window.fbq('trackCustom', 'ViewCampaign', fbParams, { eventID: eventId });
    } else if (eventName === 'PageView') {
      window.fbq('track', 'PageView', {}, { eventID: eventId });
    } else {
      window.fbq('track', eventName, fbParams, { eventID: eventId });
    }
  }

  // 2) Google Analytics 4 + Google Ads + Google Tag Manager dataLayer
  const gaEventName = GA4_EVENT_MAP[eventName] || eventName;
  const gaItems = items.map((i) => ({
    item_id: String(i.id || i.sku || ''),
    item_name: String(i.name || 'Product'),
    ...(i.brand ? { item_brand: i.brand } : {}),
    ...(i.category ? { item_category: i.category } : {}),
    ...(i.variant ? { item_variant: i.variant } : {}),
    price: Number(i.price || 0),
    quantity: Number(i.quantity || 1),
  }));

  if (cfg?.google?.gtmEnabled) {
    window.dataLayer = window.dataLayer || [];
    if (gaItems.length > 0) window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({
      event: gaEventName,
      event_id: eventId,
      ...(eventName === 'PageView'
        ? { page_location: window.location.href, page_path: window.location.pathname + window.location.search }
        : {
            ecommerce: {
              currency,
              ...(value !== undefined ? { value } : {}),
              ...(payload.orderNumber ? { transaction_id: payload.orderNumber } : {}),
              ...(payload.shipping !== undefined ? { shipping: Number(payload.shipping || 0) } : {}),
              ...(payload.coupon ? { coupon: payload.coupon } : {}),
              ...(payload.paymentMethod ? { payment_type: payload.paymentMethod } : {}),
              ...(gaItems.length > 0 ? { items: gaItems } : {}),
            },
          }),
    });
  }

  if ((cfg?.google?.ga4Enabled || cfg?.google?.googleAdsEnabled) && window.gtag) {
    if (eventName === 'PageView') {
      if (cfg.google.ga4Enabled) {
        window.gtag('event', 'page_view', {
          page_location: window.location.href,
          page_path: window.location.pathname + window.location.search,
          page_title: document.title,
        });
      }
    } else {
      window.gtag('event', gaEventName, {
        currency,
        event_id: eventId,
        ...(value !== undefined ? { value } : {}),
        ...(payload.orderNumber ? { transaction_id: payload.orderNumber } : {}),
        ...(payload.shipping !== undefined ? { shipping: Number(payload.shipping || 0) } : {}),
        ...(payload.coupon ? { coupon: payload.coupon } : {}),
        ...(payload.searchString ? { search_term: payload.searchString } : {}),
        ...(payload.paymentMethod ? { payment_type: payload.paymentMethod } : {}),
        ...(payload.campaignSlug ? { promotion_id: payload.campaignSlug, promotion_name: payload.campaignTitle || payload.campaignSlug } : {}),
        ...(gaItems.length > 0 ? { items: gaItems } : {}),
      });
    }

    // Google Ads dedicated Purchase Conversion tag
    if (
      eventName === 'Purchase' &&
      cfg.google.googleAdsEnabled &&
      cfg.google.googleAdsId &&
      cfg.google.googleAdsPurchaseLabel
    ) {
      window.gtag('event', 'conversion', {
        send_to: `${cfg.google.googleAdsId}/${cfg.google.googleAdsPurchaseLabel}`,
        value: value || 0,
        currency,
        transaction_id: payload.orderNumber || eventId,
      });
    }
  }

  // 3) TikTok Pixel
  if (cfg?.tiktok?.enabled && window.ttq) {
    if (eventName === 'PageView') {
      window.ttq.page();
    } else {
      const ttEvent = TIKTOK_EVENT_MAP[eventName] || eventName;
      window.ttq.track(
        ttEvent,
        {
          currency,
          ...(value !== undefined ? { value } : {}),
          ...(items.length > 0
            ? {
                content_type: 'product',
                contents: items.map((i) => ({
                  content_id: String(i.id || i.sku || ''),
                  content_name: String(i.name || 'Product'),
                  content_type: 'product',
                  quantity: Number(i.quantity || 1),
                  price: Number(i.price || 0),
                })),
              }
            : {}),
          ...(payload.orderNumber ? { order_id: payload.orderNumber } : {}),
          ...(payload.searchString ? { query: payload.searchString } : {}),
        },
        { event_id: eventId }
      );
    }
  }

  // 4) Server-Side CAPI / Measurement Protocol / TikTok Events API Relay (with matching eventId)
  // Purchase is sent authoritatively by backend order/payment pipeline; skip PageView relay spam unless funnel event.
  if (cfg?.serverRelayEnabled && eventName !== 'Purchase' && eventName !== 'PageView') {
    trackingApi
      .relayEvent({
        eventName,
        eventId,
        sourceUrl: window.location.href,
        attribution: getAttributionSnapshot(),
        userHint: payload.userHint || {},
        custom: {
          currency,
          ...(value !== undefined ? { value } : {}),
          ...(payload.searchString ? { searchString: payload.searchString } : {}),
          ...(payload.campaignSlug ? { campaignSlug: payload.campaignSlug } : {}),
          items: items.map((i) => ({
            id: String(i.id || i.sku || ''),
            sku: i.sku || '',
            name: i.name || 'Product',
            price: Number(i.price || 0),
            quantity: Number(i.quantity || 1),
          })),
        },
      })
      .catch(() => {});
  }

  return eventId;
};
