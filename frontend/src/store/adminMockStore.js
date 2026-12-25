import { create } from 'zustand';
import { storeConfigApi } from '../api/storeConfig.api';
import {
  CITRUS_COLOR_PRESETS,
  CIRCUITPRO_COLOR_PRESETS,
  DEFAULT_CIRCUITPRO_CONFIG,
  DEFAULT_KASA_CONFIG,
  KASA_COLOR_PRESETS,
  DEFAULT_FOLIO_CONFIG,
  FOLIO_COLOR_PRESETS,
  DEFAULT_CITRUS_CONFIG,
  DEFAULT_FASHION_CONFIG,
  DEFAULT_HARVEST_CONFIG,
  DEFAULT_MARKETPLACE_CONFIG,
  DEFAULT_MEGABAZAAR_CONFIG,
  DEFAULT_MINT_CONFIG,
  DEFAULT_ORGANIC_CONFIG,
  DEFAULT_SITE_THEME_CONFIG,
  DEFAULT_ROSE_CONFIG,
  ROSE_COLOR_PRESETS,
  MEGABAZAAR_COLOR_PRESETS,
  TECHMALL_COLOR_PRESETS,
  VELVETMART_COLOR_PRESETS,
  DEFAULT_TECHMALL_CONFIG,
  DEFAULT_VELVETMART_CONFIG,
  FASHION_COLOR_PRESETS,
  HARVEST_COLOR_PRESETS,
  MARKETPLACE_COLOR_PRESETS,
  MINT_COLOR_PRESETS,
  ORGANIC_COLOR_PRESETS,
  mergeSiteThemeConfig,
} from '../utils/siteThemeDefaults';
import {
  DEFAULT_INVOICE_CONFIG,
  INVOICE_TEMPLATES,
  mergeInvoiceConfig,
} from '../utils/invoiceDefaults';
import {
  DEFAULT_ADMIN_THEME_CONFIG,
  loadCachedAdminTheme,
  mergeAdminThemeConfig,
  saveCachedAdminTheme,
} from '../utils/adminThemeDefaults';
import { DEFAULT_ORDER_STATUSES, normalizeOrderStatuses } from '../utils/orderStatuses';

export const DEFAULT_HERO_SLIDES = [
  {
    id: 'slide-1',
    imageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1440&q=80',
    mobileImageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&h=600&q=80',
    eyebrow: 'Today Best Deal',
    title: 'NEW ARRIVALS WINTER SALE',
    subtitle: 'Premium sound, deep bass, and up to 25% off on flagship audio.',
    ctaText: 'Shop Now',
    linkUrl: '/category/electronics',
    animation: 'fade',
    showTextOverlay: true,
    active: true,
  },
  {
    id: 'slide-2',
    imageUrl:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1440&q=80',
    mobileImageUrl:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&h=600&q=80',
    eyebrow: 'Seasonal Wardrobe',
    title: 'MINIMALIST FASHION EDIT',
    subtitle: 'Heavyweight organic cotton & everyday footwear.',
    ctaText: 'Explore Fashion',
    linkUrl: '/category/fashion',
    animation: 'slide-left',
    showTextOverlay: true,
    active: true,
  },
  {
    id: 'slide-3',
    imageUrl:
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1440&q=80',
    mobileImageUrl:
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&h=600&q=80',
    eyebrow: 'Signature Timepieces',
    title: 'SMART & CLASSIC ACCESSORIES',
    subtitle: 'Watches, backpacks, and everyday essentials crafted to last.',
    ctaText: 'View Accessories',
    linkUrl: '/category/accessories',
    animation: 'zoom-in',
    showTextOverlay: true,
    active: true,
  },
  {
    id: 'slide-4',
    imageUrl:
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1440&q=80',
    mobileImageUrl:
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&h=600&q=80',
    eyebrow: '',
    title: '',
    subtitle: '',
    ctaText: '',
    linkUrl: '/shop',
    animation: 'slide-up',
    showTextOverlay: false,
    active: true,
  },
];

export const DEFAULT_CUSTOMER_REVIEW_IMAGES = [
  {
    id: 'crev-1',
    imageUrl:
      'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=600&q=80',
    author: 'Nusrat Jahan · Dhaka',
    caption: 'Fast 24h delivery & neat packaging!',
    active: true,
  },
  {
    id: 'crev-2',
    imageUrl:
      'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=600&q=80',
    author: 'Tasnim Tabassum · Chattogram',
    caption: 'Exact match with product photos.',
    active: true,
  },
  {
    id: 'crev-3',
    imageUrl:
      'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80',
    author: 'Shahnaz Hossain · Sylhet',
    caption: 'Authentic quality, loved the finish.',
    active: true,
  },
  {
    id: 'crev-4',
    imageUrl:
      'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=600&q=80',
    author: 'Rafiqul Islam · Dhaka',
    caption: 'Smooth COD & exchange support.',
    active: true,
  },
  {
    id: 'crev-5',
    imageUrl:
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80',
    author: 'Farhana Akter · Rajshahi',
    caption: 'Loved the rose gold gift box!',
    active: true,
  },
  {
    id: 'crev-6',
    imageUrl:
      'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=600&q=80',
    author: '',
    caption: '',
    active: true,
  },
  {
    id: 'crev-7',
    imageUrl:
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
    author: 'Mahmudul Hasan · Khulna',
    caption: '100% authentic, worth every taka.',
    active: true,
  },
  {
    id: 'crev-8',
    imageUrl:
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=600&q=80',
    author: 'Sadia Afrin · Dhaka',
    caption: 'Ordered twice already, super fast.',
    active: true,
  },
];

export const DEFAULT_DELIVERY_METHODS = [
  {
    id: 'STANDARD',
    title: 'Standard Delivery',
    subtitle: '2–4 business days (Free over ৳2,500)',
    enabled: true,
    feeDhaka: 70,
    feeOutside: 120,
    freeAbove: 2500,
  },
  {
    id: 'EXPRESS',
    title: 'Express Priority',
    subtitle: 'Next-day priority dispatch',
    enabled: true,
    feeDhaka: 150,
    feeOutside: 150,
    freeAbove: null,
  },
];

export const DEFAULT_CHECKOUT_CONFIG = {
  requireLogin: false,
  showDeliveryMethodSelector: true,
  defaultDeliveryArea: 'DHAKA_CITY',
  shippingFields: {
    fullName: { label: 'Full Name', enabled: true, required: true, locked: true },
    phone: { label: 'Phone Number', enabled: true, required: true, locked: true },
    email: { label: 'Email Address', enabled: true, required: false, locked: false },
    street: { label: 'Street Address', enabled: true, required: true, locked: true },
    city: { label: 'District', enabled: true, required: true, locked: false },
    postalCode: { label: 'Postal Code', enabled: true, required: false, locked: false },
    notes: { label: 'Order Notes', enabled: true, required: false, locked: false },
  },
  customShippingFields: [],
};

const INITIAL_STATE = {
  shippingZones: [
    {
      id: 'zone-dhaka',
      name: 'Dhaka Metropolitan',
      regions: 'Dhaka City, Uttara, Dhanmondi, Banani, Mirpur, Gulshan',
      standardRate: 70,
      expressRate: 150,
      freeAbove: 2500,
      estimatedDays: '1–2 Business Days',
      enabled: true,
    },
    {
      id: 'zone-suburbs',
      name: 'Dhaka Suburbs & Divisional Cities',
      regions: 'Gazipur, Savar, Narayanganj, Chattogram, Sylhet, Rajshahi',
      standardRate: 100,
      expressRate: 180,
      freeAbove: 3500,
      estimatedDays: '2–3 Business Days',
      enabled: true,
    },
    {
      id: 'zone-nationwide',
      name: 'Rest of Bangladesh',
      regions: 'All 64 Districts (Courier Hub Delivery)',
      standardRate: 120,
      expressRate: 220,
      freeAbove: 4000,
      estimatedDays: '3–5 Business Days',
      enabled: true,
    },
  ],

  paymentGateways: [
    {
      id: 'cod',
      name: 'Cash on Delivery (COD)',
      description: 'Customers pay in cash upon parcel delivery.',
      enabled: true,
      mode: 'LIVE',
      feePercent: 0,
    },
    {
      id: 'sslcommerz',
      name: 'SSLCommerz (Cards, MFS & Net Banking)',
      description: 'Accept mobile wallets and local/international cards.',
      enabled: false,
      mode: 'SANDBOX',
      feePercent: 2.5,
      storeId: 'maisonrose_sandbox',
    },
    {
      id: 'bkash',
      name: 'bKash (Direct Tokenized Checkout)',
      description: 'Pay directly with your bKash account — instant verification.',
      enabled: false,
      mode: 'SANDBOX',
      feePercent: 1.5,
    },
    {
      id: 'nagad',
      name: 'Nagad (Direct Checkout)',
      description: 'Pay directly with your Nagad mobile wallet.',
      enabled: false,
      mode: 'SANDBOX',
      feePercent: 1.5,
    },
    {
      id: 'bank',
      name: 'Direct Bank Transfer (BEFTN / NPSB)',
      description: 'Manual verification via bank deposit slip.',
      enabled: false,
      mode: 'MANUAL',
      feePercent: 0,
    },
  ],

  deliveryMethods: DEFAULT_DELIVERY_METHODS,
  checkoutConfig: DEFAULT_CHECKOUT_CONFIG,
  siteThemeConfig: DEFAULT_SITE_THEME_CONFIG,
  adminThemeConfig: loadCachedAdminTheme(),
  invoiceConfig: DEFAULT_INVOICE_CONFIG,

  storefrontCms: {
    announcementText: 'COMPLIMENTARY DELIVERY OVER ৳2,500 · CASH ON DELIVERY NATIONWIDE',
    heroEyebrow: 'Season Edit · 2026',
    heroTitle: 'Everyday essentials for modern living.',
    heroSubtitle:
      'Quality electronics, wardrobe staples, and timeless accessories—delivered across Bangladesh.',
    productCardStyle: 'default',
    productPageStyle: 'default',
    heroSlides: DEFAULT_HERO_SLIDES,
    customerReviewCarouselEnabled: true,
    customerReviewImages: DEFAULT_CUSTOMER_REVIEW_IMAGES,
    pages: [
      { id: 'about', title: 'About Us', slug: '/about', status: 'PUBLISHED', updatedAt: '2026-12-01' },
      { id: 'shipping-policy', title: 'Shipping & Delivery Policy', slug: '/shipping-policy', status: 'PUBLISHED', updatedAt: '2026-12-03' },
      { id: 'returns', title: '7-Day Return & Refund Policy', slug: '/returns', status: 'PUBLISHED', updatedAt: '2026-12-05' },
      { id: 'privacy', title: 'Privacy Policy', slug: '/privacy', status: 'DRAFT', updatedAt: '2026-12-08' },
    ],
  },

  generalSettings: {
    storeName: 'Maison Rose',
    tagline: 'Everyday Essentials & Modern Living',
    logoUrl: '',
    faviconUrl: '',
    ogImageUrl: '',
    supportEmail: 'support@maisonrose.bd',
    supportPhone: '+880 1700-000000',
    currency: 'BDT (৳)',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '12h',
    taxRate: 0,
    lowStockThreshold: 8,
    orderPrefix: 'MR-2026-',
    maintenanceMode: false,
    seoTitle: 'MAISON ROSE — Everyday Essentials & Modern Living',
    seoDescription: 'Shop quality collections with fast Cash on Delivery across Bangladesh.',
    seoKeywords: 'online shopping bangladesh, ecommerce, cash on delivery',
    canonicalUrl: '',
    robotsMeta: 'index, follow',
    googleSiteVerification: '',
    facebookDomainVerification: '',
    twitterHandle: '',
  },

  orderStatuses: DEFAULT_ORDER_STATUSES,

  warehouses: [
    { id: 'wh-dhk', name: 'Dhaka Central Hub (Tejgaon)', code: 'DHK-01', stockUnits: 142, capacityPct: 74, active: true },
    { id: 'wh-ctg', name: 'Chattogram Port Depot', code: 'CTG-01', stockUnits: 68, capacityPct: 48, active: true },
    { id: 'wh-syl', name: 'Sylhet Fulfillment Point', code: 'SYL-01', stockUnits: 29, capacityPct: 31, active: true },
  ],

  rmaRequests: [
    {
      id: 'RMA-401',
      orderNumber: 'MR-2026-10011',
      customer: 'Nadia Rahman',
      item: 'Sony WH-1000XM5 Wireless ANC Headphones',
      reason: 'Color exchange requested',
      amount: 32990,
      status: 'PENDING_QC',
      riskScore: 14,
      date: '2026-12-09',
    },
    {
      id: 'RMA-402',
      orderNumber: 'MR-2026-10008',
      customer: 'Tanvir Hasan',
      item: 'Minimalist Heavyweight Cotton Hoodie',
      reason: 'Size M to L exchange',
      amount: 1750,
      status: 'APPROVED',
      riskScore: 8,
      date: '2026-12-08',
    },
  ],

  fraudAlerts: [
    {
      id: 'FRD-91',
      orderNumber: 'MR-2026-10019',
      customer: 'Unknown Buyer',
      phone: '01899-001122',
      amount: 98500,
      score: 84,
      reason: 'High-value COD + 3 prior cancelled orders on same phone',
      status: 'FLAGGED',
    },
  ],

  flashSales: [
    {
      id: 'fs-1',
      title: 'Winter Tech & Audio Flash Drop',
      discountText: 'Up to 18% Off',
      endsAt: '2026-12-15 23:59',
      active: true,
    },
  ],

  loyaltyConfig: {
    enabled: true,
    pointsPer100Bdt: 5,
    bdtPerPoint: 1,
    referralBonusBdt: 250,
    abandonedCartAutoEmail: true,
  },

  settlements: [
    { id: 'SET-01', channel: 'SSLCommerz (bKash / Cards)', settled: 41990, pending: 10500, fee: 1049, nextPayout: '2026-12-12' },
    { id: 'SET-02', channel: 'Steadfast Courier (COD)', settled: 18400, pending: 51650, fee: 920, nextPayout: '2026-12-11' },
  ],

  automationRules: [
    { id: 'aut-1', name: 'Post-Delivery Review Request', trigger: 'Order Delivered + 24h', action: 'Send Email & SMS Review Link', enabled: true },
    { id: 'aut-2', name: 'Abandoned Cart Recovery', trigger: 'Cart Idle > 2 Hours', action: 'Send ROSE10 Reminder Email', enabled: true },
    { id: 'aut-3', name: 'Low Stock Alert', trigger: 'SKU Stock <= 8', action: 'Notify Inventory Manager', enabled: true },
    { id: 'aut-4', name: 'High-Risk COD Hold', trigger: 'Fraud Score >= 75', action: 'Hold for Manual Verification', enabled: true },
  ],

  auditLogs: [
    { id: 'log-1', actor: 'admin@shopbd.com', role: 'ADMIN', action: 'Updated Order MR-2026-10012 status to SHIPPED', time: '10 mins ago' },
    { id: 'log-2', actor: 'admin@shopbd.com', role: 'ADMIN', action: 'Activated Coupon ROSE10 (10% cap ৳1,500)', time: '1 hour ago' },
    { id: 'log-3', actor: 'system@maisonrose.bd', role: 'SYSTEM', action: 'Flagged high-value COD order MR-2026-10019 (Score 84)', time: '3 hours ago' },
  ],
};

function syncKeyToDb(key, value) {
  storeConfigApi.updateConfig({ [key]: value }).catch(() => {
    // Unauthenticated callers cannot persist admin config
  });
}

function updateAndSync(set, get, key, updater) {
  set((s) => ({ [key]: updater(s) }));
  const state = get();
  writeCachedConfig(state);
  syncKeyToDb(key, state[key]);
}

const CONFIG_CACHE_KEY = 'maison-rose-store-config-v1';

function mergeRemoteConfig(base, remote) {
  if (!remote || typeof remote !== 'object') return {};
  return {
    ...(remote.shippingZones ? { shippingZones: remote.shippingZones } : {}),
    ...(remote.paymentGateways
      ? {
          paymentGateways: [
            ...remote.paymentGateways,
            ...base.paymentGateways.filter(
              (def) => !remote.paymentGateways.some((gw) => gw.id === def.id)
            ),
          ],
        }
      : {}),
    ...(remote.deliveryMethods ? { deliveryMethods: remote.deliveryMethods } : {}),
    ...(remote.checkoutConfig
      ? {
          checkoutConfig: {
            ...base.checkoutConfig,
            ...remote.checkoutConfig,
            shippingFields: {
              ...base.checkoutConfig.shippingFields,
              ...(remote.checkoutConfig.shippingFields || {}),
            },
          },
        }
      : {}),
    ...(remote.storefrontCms
      ? {
          storefrontCms: {
            ...base.storefrontCms,
            ...remote.storefrontCms,
          },
        }
      : {}),
    ...(remote.generalSettings
      ? {
          generalSettings: {
            ...base.generalSettings,
            ...remote.generalSettings,
          },
        }
      : {}),
    ...(Array.isArray(remote.orderStatuses)
      ? {
          orderStatuses: normalizeOrderStatuses(remote.orderStatuses),
        }
      : {}),
    ...(remote.siteThemeConfig
      ? {
          siteThemeConfig: mergeSiteThemeConfig(remote.siteThemeConfig),
        }
      : {}),
    ...(remote.adminThemeConfig
      ? {
          adminThemeConfig: mergeAdminThemeConfig(remote.adminThemeConfig),
        }
      : {}),
    ...(remote.invoiceConfig
      ? {
          invoiceConfig: mergeInvoiceConfig(remote.invoiceConfig),
        }
      : {}),
    ...(remote.warehouses ? { warehouses: remote.warehouses } : {}),
    ...(remote.rmaRequests ? { rmaRequests: remote.rmaRequests } : {}),
    ...(remote.fraudAlerts ? { fraudAlerts: remote.fraudAlerts } : {}),
    ...(remote.flashSales ? { flashSales: remote.flashSales } : {}),
    ...(remote.automationRules ? { automationRules: remote.automationRules } : {}),
    ...(remote.auditLogs ? { auditLogs: remote.auditLogs } : {}),
  };
}

function readCachedConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedConfig(remote) {
  try {
    const {
      shippingZones,
      paymentGateways,
      deliveryMethods,
      checkoutConfig,
      storefrontCms,
      siteThemeConfig,
      adminThemeConfig,
      invoiceConfig,
      generalSettings,
      flashSales,
    } = remote || {};
    localStorage.setItem(
      CONFIG_CACHE_KEY,
      JSON.stringify({
        shippingZones,
        paymentGateways,
        deliveryMethods,
        checkoutConfig,
        storefrontCms,
        siteThemeConfig,
        adminThemeConfig,
        invoiceConfig,
        generalSettings,
        flashSales,
      })
    );
  } catch {
    // ignore quota errors
  }
}

function readServerBootConfig() {
  try {
    if (typeof window === 'undefined') return null;
    const cfg = window.__INITIAL_STORE_CONFIG__;
    return cfg && typeof cfg === 'object' ? cfg : null;
  } catch {
    return null;
  }
}

const CACHED_BOOT_CONFIG = readCachedConfig();
const SERVER_BOOT_CONFIG = readServerBootConfig();
const INITIAL_BOOT_CONFIG = CACHED_BOOT_CONFIG || SERVER_BOOT_CONFIG;

if (!CACHED_BOOT_CONFIG && SERVER_BOOT_CONFIG) {
  writeCachedConfig(SERVER_BOOT_CONFIG);
}

export const useAdminMockStore = create((set, get) => ({
  ...INITIAL_STATE,
  ...(INITIAL_BOOT_CONFIG ? mergeRemoteConfig(INITIAL_STATE, INITIAL_BOOT_CONFIG) : {}),
  hydrated: Boolean(INITIAL_BOOT_CONFIG),

  hydrateFromServer: async () => {
    let safetyTimer;
    if (!get().hydrated) {
      safetyTimer = setTimeout(() => {
        if (!get().hydrated) set({ hydrated: true });
      }, 450);
    }
    try {
      const remote = await storeConfigApi.getConfig();
      if (!remote || typeof remote !== 'object') {
        set({ hydrated: true });
        return;
      }

      writeCachedConfig(remote);
      set((s) => ({
        ...s,
        ...mergeRemoteConfig(INITIAL_STATE, remote),
        hydrated: true,
      }));
    } catch {
      set({ hydrated: true });
    } finally {
      if (safetyTimer) clearTimeout(safetyTimer);
    }
  },

  hydrateAdminConfig: async () => {
    try {
      const remote = await storeConfigApi.getAdminConfig();
      if (!remote || typeof remote !== 'object') return;
      set((s) => ({
        ...s,
        ...mergeRemoteConfig(INITIAL_STATE, remote),
      }));
    } catch {
      // non-fatal for limited-scope sessions
    }
  },

  resetStoreConfigOnServer: async () => {
    await storeConfigApi.resetConfig();
    try {
      localStorage.removeItem(CONFIG_CACHE_KEY);
    } catch {
      // ignore
    }
    set({ ...INITIAL_STATE, hydrated: true });
  },

  toggleShippingZone: (id) =>
    updateAndSync(set, get, 'shippingZones', (s) =>
      s.shippingZones.map((z) => (z.id === id ? { ...z, enabled: !z.enabled } : z))
    ),

  updateShippingZone: (id, patch) =>
    updateAndSync(set, get, 'shippingZones', (s) =>
      s.shippingZones.map((z) => (z.id === id ? { ...z, ...patch } : z))
    ),

  addShippingZone: (zone) =>
    updateAndSync(set, get, 'shippingZones', (s) => [
      ...s.shippingZones,
      { ...zone, id: `zone-${Date.now()}` },
    ]),

  toggleGateway: (id) =>
    updateAndSync(set, get, 'paymentGateways', (s) =>
      s.paymentGateways.map((g) => (g.id === id ? { ...g, enabled: !g.enabled } : g))
    ),

  updateGateway: (id, patch) =>
    updateAndSync(set, get, 'paymentGateways', (s) =>
      s.paymentGateways.map((g) => (g.id === id ? { ...g, ...patch } : g))
    ),

  toggleDeliveryMethod: (id) =>
    updateAndSync(set, get, 'deliveryMethods', (s) =>
      (s.deliveryMethods ?? DEFAULT_DELIVERY_METHODS).map((m) =>
        m.id === id ? { ...m, enabled: !m.enabled } : m
      )
    ),

  updateDeliveryMethod: (id, patch) =>
    updateAndSync(set, get, 'deliveryMethods', (s) =>
      (s.deliveryMethods ?? DEFAULT_DELIVERY_METHODS).map((m) =>
        m.id === id ? { ...m, ...patch } : m
      )
    ),

  updateCheckoutConfig: (patch) =>
    updateAndSync(set, get, 'checkoutConfig', (s) => ({
      ...(s.checkoutConfig ?? DEFAULT_CHECKOUT_CONFIG),
      ...patch,
    })),

  toggleShippingField: (fieldKey) =>
    updateAndSync(set, get, 'checkoutConfig', (s) => {
      const current = s.checkoutConfig ?? DEFAULT_CHECKOUT_CONFIG;
      const fields = {
        ...DEFAULT_CHECKOUT_CONFIG.shippingFields,
        ...(current.shippingFields ?? {}),
      };
      const target = fields[fieldKey];
      if (!target || target.locked) return current;
      return {
        ...current,
        shippingFields: {
          ...fields,
          [fieldKey]: { ...target, enabled: !target.enabled },
        },
      };
    }),

  updateShippingField: (fieldKey, patch) =>
    updateAndSync(set, get, 'checkoutConfig', (s) => {
      const current = s.checkoutConfig ?? DEFAULT_CHECKOUT_CONFIG;
      const fields = {
        ...DEFAULT_CHECKOUT_CONFIG.shippingFields,
        ...(current.shippingFields ?? {}),
      };
      const target = fields[fieldKey];
      if (!target) return current;
      return {
        ...current,
        shippingFields: {
          ...fields,
          [fieldKey]: {
            ...target,
            ...patch,
            enabled: target.locked ? true : (patch.enabled ?? target.enabled),
          },
        },
      };
    }),

  addCustomShippingField: (field) =>
    updateAndSync(set, get, 'checkoutConfig', (s) => {
      const current = s.checkoutConfig ?? DEFAULT_CHECKOUT_CONFIG;
      const existing = Array.isArray(current.customShippingFields)
        ? current.customShippingFields
        : [];
      const id = `cf_${Date.now()}`;
      return {
        ...current,
        customShippingFields: [
          ...existing,
          {
            id,
            key: field.key || id,
            label: field.label,
            type: field.type || 'text',
            placeholder: field.placeholder || '',
            required: Boolean(field.required),
            enabled: true,
          },
        ],
      };
    }),

  updateCustomShippingField: (id, patch) =>
    updateAndSync(set, get, 'checkoutConfig', (s) => {
      const current = s.checkoutConfig ?? DEFAULT_CHECKOUT_CONFIG;
      const existing = Array.isArray(current.customShippingFields)
        ? current.customShippingFields
        : [];
      return {
        ...current,
        customShippingFields: existing.map((f) => (f.id === id ? { ...f, ...patch } : f)),
      };
    }),

  deleteCustomShippingField: (id) =>
    updateAndSync(set, get, 'checkoutConfig', (s) => {
      const current = s.checkoutConfig ?? DEFAULT_CHECKOUT_CONFIG;
      const existing = Array.isArray(current.customShippingFields)
        ? current.customShippingFields
        : [];
      return {
        ...current,
        customShippingFields: existing.filter((f) => f.id !== id),
      };
    }),

  updateCms: (patch) =>
    updateAndSync(set, get, 'storefrontCms', (s) => ({
      ...s.storefrontCms,
      ...patch,
    })),

  addHeroSlide: (slide) =>
    updateAndSync(set, get, 'storefrontCms', (s) => ({
      ...s.storefrontCms,
      heroSlides: [
        ...(s.storefrontCms.heroSlides || []),
        { ...slide, id: `slide-${Date.now()}` },
      ],
    })),

  updateHeroSlide: (id, patch) =>
    updateAndSync(set, get, 'storefrontCms', (s) => ({
      ...s.storefrontCms,
      heroSlides: (s.storefrontCms.heroSlides || []).map((sl) =>
        sl.id === id ? { ...sl, ...patch } : sl
      ),
    })),

  deleteHeroSlide: (id) =>
    updateAndSync(set, get, 'storefrontCms', (s) => ({
      ...s.storefrontCms,
      heroSlides: (s.storefrontCms.heroSlides || []).filter((sl) => sl.id !== id),
    })),

  resetDemoSlides: () =>
    updateAndSync(set, get, 'storefrontCms', (s) => ({
      ...s.storefrontCms,
      heroSlides: DEFAULT_HERO_SLIDES,
    })),

  addCustomerReviewImage: (item) =>
    updateAndSync(set, get, 'storefrontCms', (s) => ({
      ...s.storefrontCms,
      customerReviewImages: [
        ...(s.storefrontCms.customerReviewImages ?? DEFAULT_CUSTOMER_REVIEW_IMAGES),
        { ...item, id: `crev-${Date.now()}`, active: true },
      ],
    })),

  updateCustomerReviewImage: (id, patch) =>
    updateAndSync(set, get, 'storefrontCms', (s) => ({
      ...s.storefrontCms,
      customerReviewImages: (
        s.storefrontCms.customerReviewImages ?? DEFAULT_CUSTOMER_REVIEW_IMAGES
      ).map((img) => (img.id === id ? { ...img, ...patch } : img)),
    })),

  deleteCustomerReviewImage: (id) =>
    updateAndSync(set, get, 'storefrontCms', (s) => ({
      ...s.storefrontCms,
      customerReviewImages: (
        s.storefrontCms.customerReviewImages ?? DEFAULT_CUSTOMER_REVIEW_IMAGES
      ).filter((img) => img.id !== id),
    })),

  resetCustomerReviewImages: () =>
    updateAndSync(set, get, 'storefrontCms', (s) => ({
      ...s.storefrontCms,
      customerReviewImages: DEFAULT_CUSTOMER_REVIEW_IMAGES,
    })),

  addCmsPage: (page) =>
    updateAndSync(set, get, 'storefrontCms', (s) => ({
      ...s.storefrontCms,
      pages: [
        ...s.storefrontCms.pages,
        { ...page, id: `page-${Date.now()}`, updatedAt: new Date().toISOString().slice(0, 10) },
      ],
    })),

  toggleCmsPageStatus: (id) =>
    updateAndSync(set, get, 'storefrontCms', (s) => ({
      ...s.storefrontCms,
      pages: s.storefrontCms.pages.map((p) =>
        p.id === id
          ? { ...p, status: p.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' }
          : p
      ),
    })),

  updateGeneralSettings: (patch) =>
    updateAndSync(set, get, 'generalSettings', (s) => ({
      ...s.generalSettings,
      ...patch,
    })),

  updateOrderStatuses: (statuses) =>
    updateAndSync(set, get, 'orderStatuses', () => normalizeOrderStatuses(statuses)),

  updateRmaStatus: (id, status) =>
    updateAndSync(set, get, 'rmaRequests', (s) =>
      s.rmaRequests.map((r) => (r.id === id ? { ...r, status } : r))
    ),

  resolveFraudAlert: (id, status) =>
    updateAndSync(set, get, 'fraudAlerts', (s) =>
      s.fraudAlerts.map((f) => (f.id === id ? { ...f, status } : f))
    ),

  toggleFlashSale: (id) =>
    updateAndSync(set, get, 'flashSales', (s) =>
      s.flashSales.map((f) => (f.id === id ? { ...f, active: !f.active } : f))
    ),

  updateLoyaltyConfig: (patch) =>
    set((s) => ({
      loyaltyConfig: { ...s.loyaltyConfig, ...patch },
    })),

  toggleAutomationRule: (id) =>
    updateAndSync(set, get, 'automationRules', (s) =>
      s.automationRules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    ),

  setActiveSiteTheme: (themeId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      activeTheme: [
        'default',
        'marketplace',
        'megabazaar',
        'techmall',
        'velvetmart',
        'circuitpro',
        'kasa',
        'folio',
        'fashion',
        'organic',
        'mint',
        'citrus',
        'harvest',
      ].includes(themeId)
        ? themeId
        : 'default',
    })),

  updateMegaBazaarConfig: (patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        megabazaar: {
          ...(current.megabazaar ?? DEFAULT_MEGABAZAAR_CONFIG),
          ...patch,
        },
      };
    }),

  updateRoseConfig: (patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        default: {
          ...(current.default ?? DEFAULT_ROSE_CONFIG),
          ...patch,
        },
      };
    }),

  applyRoseColorPreset: (presetId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const preset = ROSE_COLOR_PRESETS.find((p) => p.id === presetId) || ROSE_COLOR_PRESETS[0];
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        default: {
          ...(current.default ?? DEFAULT_ROSE_CONFIG),
          presetId: preset.id,
          primaryColor: preset.primaryColor,
          primaryDarkColor: preset.primaryDarkColor,
          tintColor: preset.tintColor,
          canvasColor: preset.canvasColor,
          inkColor: preset.inkColor,
          mutedColor: preset.mutedColor,
          lineColor: preset.lineColor,
        },
      };
    }),

  resetRoseConfig: () =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      default: DEFAULT_ROSE_CONFIG,
    })),

  applyMegaBazaarPreset: (presetId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const preset =
        MEGABAZAAR_COLOR_PRESETS.find((p) => p.id === presetId) || MEGABAZAAR_COLOR_PRESETS[0];
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        megabazaar: {
          ...(current.megabazaar ?? DEFAULT_MEGABAZAAR_CONFIG),
          presetId: preset.id,
          primaryColor: preset.primaryColor,
          primaryDarkColor: preset.primaryDarkColor,
          accentColor: preset.accentColor,
          canvasColor: preset.canvasColor,
          tintColor: preset.tintColor,
          inkColor: preset.inkColor,
          mutedColor: preset.mutedColor,
          lineColor: preset.lineColor,
        },
      };
    }),

  resetMegaBazaarConfig: () =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      megabazaar: DEFAULT_MEGABAZAAR_CONFIG,
    })),

  applyTechMallPreset: (presetId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const preset =
        TECHMALL_COLOR_PRESETS.find((p) => p.id === presetId) || TECHMALL_COLOR_PRESETS[0];
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        techmall: {
          ...(current.techmall ?? DEFAULT_TECHMALL_CONFIG),
          presetId: preset.id,
          primaryColor: preset.primaryColor,
          primaryDarkColor: preset.primaryDarkColor,
          accentColor: preset.accentColor,
          darkColor: preset.darkColor,
          canvasColor: preset.canvasColor,
          tintColor: preset.tintColor,
          inkColor: preset.inkColor,
          mutedColor: preset.mutedColor,
          lineColor: preset.lineColor,
        },
      };
    }),

  resetTechMallConfig: () =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      techmall: DEFAULT_TECHMALL_CONFIG,
    })),

  applyVelvetMartPreset: (presetId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const preset =
        VELVETMART_COLOR_PRESETS.find((p) => p.id === presetId) || VELVETMART_COLOR_PRESETS[0];
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        velvetmart: {
          ...(current.velvetmart ?? DEFAULT_VELVETMART_CONFIG),
          presetId: preset.id,
          primaryColor: preset.primaryColor,
          primaryDarkColor: preset.primaryDarkColor,
          accentColor: preset.accentColor,
          secondaryColor: preset.secondaryColor,
          canvasColor: preset.canvasColor,
          tintColor: preset.tintColor,
          inkColor: preset.inkColor,
          mutedColor: preset.mutedColor,
          lineColor: preset.lineColor,
        },
      };
    }),

  resetVelvetMartConfig: () =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      velvetmart: DEFAULT_VELVETMART_CONFIG,
    })),

  resetCircuitProConfig: () =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      circuitpro: DEFAULT_CIRCUITPRO_CONFIG,
    })),

  resetKasaConfig: () =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      kasa: DEFAULT_KASA_CONFIG,
    })),

  resetFolioConfig: () =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      folio: DEFAULT_FOLIO_CONFIG,
    })),

  updateTechMallConfig: (patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        techmall: {
          ...(current.techmall ?? DEFAULT_TECHMALL_CONFIG),
          ...patch,
        },
      };
    }),

  updateVelvetMartConfig: (patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        velvetmart: {
          ...(current.velvetmart ?? DEFAULT_VELVETMART_CONFIG),
          ...patch,
        },
      };
    }),

  updateCircuitProConfig: (patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        circuitpro: {
          ...(current.circuitpro ?? DEFAULT_CIRCUITPRO_CONFIG),
          ...patch,
        },
      };
    }),

  applyCircuitProPreset: (presetId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const preset =
        CIRCUITPRO_COLOR_PRESETS.find((p) => p.id === presetId) || CIRCUITPRO_COLOR_PRESETS[0];
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        circuitpro: {
          ...(current.circuitpro ?? DEFAULT_CIRCUITPRO_CONFIG),
          presetId: preset.id,
          primaryColor: preset.primaryColor,
          primaryDarkColor: preset.primaryDarkColor,
          voltColor: preset.voltColor,
          obsidianColor: preset.obsidianColor,
          canvasColor: preset.canvasColor,
          tintColor: preset.tintColor,
          inkColor: preset.inkColor,
          mutedColor: preset.mutedColor,
          lineColor: preset.lineColor,
        },
      };
    }),

  updateKasaConfig: (patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        kasa: {
          ...(current.kasa ?? DEFAULT_KASA_CONFIG),
          ...patch,
        },
      };
    }),

  applyKasaPreset: (presetId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const preset = KASA_COLOR_PRESETS.find((p) => p.id === presetId) || KASA_COLOR_PRESETS[0];
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        kasa: {
          ...(current.kasa ?? DEFAULT_KASA_CONFIG),
          presetId: preset.id,
          primaryColor: preset.primaryColor,
          primaryDarkColor: preset.primaryDarkColor,
          sageColor: preset.sageColor,
          brassColor: preset.brassColor,
          timberColor: preset.timberColor,
          canvasColor: preset.canvasColor,
          surfaceColor: preset.surfaceColor,
          inkColor: preset.inkColor,
          mutedColor: preset.mutedColor,
          lineColor: preset.lineColor,
        },
      };
    }),

  updateFolioConfig: (patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        folio: {
          ...(current.folio ?? DEFAULT_FOLIO_CONFIG),
          ...patch,
        },
      };
    }),

  applyFolioPreset: (presetId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const preset = FOLIO_COLOR_PRESETS.find((p) => p.id === presetId) || FOLIO_COLOR_PRESETS[0];
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        folio: {
          ...(current.folio ?? DEFAULT_FOLIO_CONFIG),
          presetId: preset.id,
          primaryColor: preset.primaryColor,
          primaryDarkColor: preset.primaryDarkColor,
          ribbonColor: preset.ribbonColor,
          goldColor: preset.goldColor,
          canvasColor: preset.canvasColor,
          surfaceColor: preset.surfaceColor,
          inkColor: preset.inkColor,
          mutedColor: preset.mutedColor,
          lineColor: preset.lineColor,
        },
      };
    }),

  updateHarvestConfig: (patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        harvest: {
          ...(current.harvest ?? DEFAULT_HARVEST_CONFIG),
          ...patch,
        },
      };
    }),

  applyHarvestColorPreset: (presetId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const preset =
        HARVEST_COLOR_PRESETS.find((p) => p.id === presetId) || HARVEST_COLOR_PRESETS[0];
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        harvest: {
          ...(current.harvest ?? DEFAULT_HARVEST_CONFIG),
          presetId: preset.id,
          primaryColor: preset.primaryColor,
          secondaryColor: preset.secondaryColor,
          accentColor: preset.accentColor,
          coralColor: preset.coralColor,
          canvasColor: preset.canvasColor,
          tintColor: preset.tintColor,
          inkColor: preset.inkColor,
          mutedColor: preset.mutedColor,
          lineColor: preset.lineColor,
        },
      };
    }),

  resetHarvestConfig: () =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      harvest: DEFAULT_HARVEST_CONFIG,
    })),

  updateCitrusConfig: (patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        citrus: {
          ...(current.citrus ?? DEFAULT_CITRUS_CONFIG),
          ...patch,
        },
      };
    }),

  applyCitrusColorPreset: (presetId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const preset =
        CITRUS_COLOR_PRESETS.find((p) => p.id === presetId) || CITRUS_COLOR_PRESETS[0];
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        citrus: {
          ...(current.citrus ?? DEFAULT_CITRUS_CONFIG),
          presetId: preset.id,
          primaryColor: preset.primaryColor,
          primaryDarkColor: preset.primaryDarkColor,
          secondaryColor: preset.secondaryColor,
          accentColor: preset.accentColor,
          sunColor: preset.sunColor,
          glowColor: preset.glowColor,
          canvasColor: preset.canvasColor,
          tintColor: preset.tintColor,
          inkColor: preset.inkColor,
          mutedColor: preset.mutedColor,
          lineColor: preset.lineColor,
        },
      };
    }),

  resetCitrusConfig: () =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      citrus: DEFAULT_CITRUS_CONFIG,
    })),

  updateMintConfig: (patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        mint: {
          ...(current.mint ?? DEFAULT_MINT_CONFIG),
          ...patch,
        },
      };
    }),

  applyMintColorPreset: (presetId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const preset =
        MINT_COLOR_PRESETS.find((p) => p.id === presetId) || MINT_COLOR_PRESETS[0];
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        mint: {
          ...(current.mint ?? DEFAULT_MINT_CONFIG),
          presetId: preset.id,
          canvasColor: preset.canvasColor,
          surfaceColor: preset.surfaceColor,
          tintColor: preset.tintColor,
          inkColor: preset.inkColor,
          mutedColor: preset.mutedColor,
          lineColor: preset.lineColor,
          primaryColor: preset.primaryColor,
          primaryDarkColor: preset.primaryDarkColor,
          accentColor: preset.accentColor,
        },
      };
    }),

  resetMintConfig: () =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      mint: DEFAULT_MINT_CONFIG,
    })),

  updateOrganicConfig: (patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        organic: {
          ...(current.organic ?? DEFAULT_ORGANIC_CONFIG),
          ...patch,
        },
      };
    }),

  applyOrganicColorPreset: (presetId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const preset =
        ORGANIC_COLOR_PRESETS.find((p) => p.id === presetId) || ORGANIC_COLOR_PRESETS[0];
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        organic: {
          ...(current.organic ?? DEFAULT_ORGANIC_CONFIG),
          presetId: preset.id,
          canvasColor: preset.canvasColor,
          inkColor: preset.inkColor,
          mutedColor: preset.mutedColor,
          lineColor: preset.lineColor,
          primaryColor: preset.primaryColor,
          primaryDarkColor: preset.primaryDarkColor,
          accentColor: preset.accentColor,
          tintColor: preset.tintColor,
        },
      };
    }),

  resetOrganicConfig: () =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      organic: DEFAULT_ORGANIC_CONFIG,
    })),

  updateFashionConfig: (patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        fashion: {
          ...(current.fashion ?? DEFAULT_FASHION_CONFIG),
          ...patch,
        },
      };
    }),

  applyFashionColorPreset: (presetId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const preset =
        FASHION_COLOR_PRESETS.find((p) => p.id === presetId) || FASHION_COLOR_PRESETS[0];
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        fashion: {
          ...(current.fashion ?? DEFAULT_FASHION_CONFIG),
          presetId: preset.id,
          canvasColor: preset.canvasColor,
          inkColor: preset.inkColor,
          mutedColor: preset.mutedColor,
          lineColor: preset.lineColor,
          accentColor: preset.accentColor,
          accentDarkColor: preset.accentDarkColor,
          tintColor: preset.tintColor,
        },
      };
    }),

  updateFashionLookbookCard: (index, patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      const fsh = current.fashion ?? DEFAULT_FASHION_CONFIG;
      const lookbookCards = (fsh.lookbookCards || DEFAULT_FASHION_CONFIG.lookbookCards).map(
        (item, idx) => (idx === index ? { ...item, ...patch } : item)
      );
      return { ...current, fashion: { ...fsh, lookbookCards } };
    }),

  resetFashionConfig: () =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      fashion: DEFAULT_FASHION_CONFIG,
    })),

  updateMarketplaceConfig: (patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        marketplace: {
          ...(current.marketplace ?? DEFAULT_MARKETPLACE_CONFIG),
          ...patch,
        },
      };
    }),

  applyMarketplaceColorPreset: (presetId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const preset =
        MARKETPLACE_COLOR_PRESETS.find((p) => p.id === presetId) || MARKETPLACE_COLOR_PRESETS[0];
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        marketplace: {
          ...(current.marketplace ?? DEFAULT_MARKETPLACE_CONFIG),
          presetId: preset.id,
          primaryColor: preset.primaryColor,
          primaryDarkColor: preset.primaryDarkColor,
          tintColor: preset.tintColor,
          canvasColor: preset.canvasColor,
          inkColor: preset.inkColor,
          mutedColor: preset.mutedColor,
          lineColor: preset.lineColor,
        },
      };
    }),

  updateMarketplaceSidePromo: (index, patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      const mp = current.marketplace ?? DEFAULT_MARKETPLACE_CONFIG;
      const sidePromos = (mp.sidePromos || DEFAULT_MARKETPLACE_CONFIG.sidePromos).map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      );
      return { ...current, marketplace: { ...mp, sidePromos } };
    }),

  updateMarketplaceMidBanner: (index, patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      const mp = current.marketplace ?? DEFAULT_MARKETPLACE_CONFIG;
      const midBanners = (mp.midBanners || DEFAULT_MARKETPLACE_CONFIG.midBanners).map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      );
      return { ...current, marketplace: { ...mp, midBanners } };
    }),

  updateMarketplaceTrustBadge: (index, patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      const mp = current.marketplace ?? DEFAULT_MARKETPLACE_CONFIG;
      const trustBadges = (mp.trustBadges || DEFAULT_MARKETPLACE_CONFIG.trustBadges).map(
        (item, idx) => (idx === index ? { ...item, ...patch } : item)
      );
      return { ...current, marketplace: { ...mp, trustBadges } };
    }),

  resetMarketplaceConfig: () =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => ({
      ...(s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG),
      marketplace: DEFAULT_MARKETPLACE_CONFIG,
    })),

  addThemeCategory: (category) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      const list = Array.isArray(current.themeCategories)
        ? [...current.themeCategories]
        : [...(DEFAULT_SITE_THEME_CONFIG.themeCategories || [])];
      list.push(category);
      return { ...current, themeCategories: list };
    }),

  updateThemeCategory: (id, patch) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      const list = (current.themeCategories || DEFAULT_SITE_THEME_CONFIG.themeCategories || []).map(
        (c) => (c.id === id ? { ...c, ...patch } : c)
      );
      return { ...current, themeCategories: list };
    }),

  deleteThemeCategory: (id) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      const list = (current.themeCategories || DEFAULT_SITE_THEME_CONFIG.themeCategories || []).filter(
        (c) => c.id !== id
      );
      const assignments = { ...(current.themeAssignments || {}) };
      for (const k of Object.keys(assignments)) {
        if (assignments[k] === id) assignments[k] = list[0]?.id || 'fashion';
      }
      return { ...current, themeCategories: list, themeAssignments: assignments };
    }),

  assignThemeCategory: (themeId, categoryId) =>
    updateAndSync(set, get, 'siteThemeConfig', (s) => {
      const current = s.siteThemeConfig ?? DEFAULT_SITE_THEME_CONFIG;
      return {
        ...current,
        themeAssignments: {
          ...(current.themeAssignments || {}),
          [themeId]: categoryId,
        },
      };
    }),

  updateAdminThemeConfig: (patch) =>
    updateAndSync(set, get, 'adminThemeConfig', (s) => {
      const merged = mergeAdminThemeConfig({
        ...(s.adminThemeConfig ?? DEFAULT_ADMIN_THEME_CONFIG),
        ...patch,
        colors: {
          ...(s.adminThemeConfig?.colors ?? DEFAULT_ADMIN_THEME_CONFIG.colors),
          ...(patch?.colors || {}),
        },
      });
      saveCachedAdminTheme(merged);
      return merged;
    }),

  resetAdminThemeConfig: () =>
    updateAndSync(set, get, 'adminThemeConfig', () => {
      saveCachedAdminTheme(DEFAULT_ADMIN_THEME_CONFIG);
      return DEFAULT_ADMIN_THEME_CONFIG;
    }),

  updateInvoiceConfig: (patch) =>
    updateAndSync(set, get, 'invoiceConfig', (s) => ({
      ...mergeInvoiceConfig(s.invoiceConfig),
      ...patch,
    })),

  updateInvoiceContent: (patch) =>
    updateAndSync(set, get, 'invoiceConfig', (s) => {
      const current = mergeInvoiceConfig(s.invoiceConfig);
      return {
        ...current,
        content: {
          ...current.content,
          ...patch,
        },
      };
    }),

  updateInvoiceVisibility: (patch) =>
    updateAndSync(set, get, 'invoiceConfig', (s) => {
      const current = mergeInvoiceConfig(s.invoiceConfig);
      return {
        ...current,
        visibility: {
          ...current.visibility,
          ...patch,
        },
      };
    }),

  updatePicklistConfig: (patch) =>
    updateAndSync(set, get, 'invoiceConfig', (s) => {
      const current = mergeInvoiceConfig(s.invoiceConfig);
      return {
        ...current,
        picklist: {
          ...current.picklist,
          ...patch,
        },
      };
    }),

  updateCourierSlipConfig: (patch) =>
    updateAndSync(set, get, 'invoiceConfig', (s) => {
      const current = mergeInvoiceConfig(s.invoiceConfig);
      return {
        ...current,
        courierSlip: {
          ...current.courierSlip,
          ...patch,
        },
      };
    }),

  applyInvoiceTemplate: (templateId) =>
    updateAndSync(set, get, 'invoiceConfig', (s) => {
      const current = mergeInvoiceConfig(s.invoiceConfig);
      const tpl = INVOICE_TEMPLATES.find((t) => t.id === templateId);
      if (!tpl) return current;
      return {
        ...current,
        templateId: tpl.id,
        ...tpl.defaults,
      };
    }),

  resetInvoiceConfig: () =>
    updateAndSync(set, get, 'invoiceConfig', () => DEFAULT_INVOICE_CONFIG),
}));
