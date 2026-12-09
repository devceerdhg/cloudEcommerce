import { create } from 'zustand';
import { persist } from 'zustand/middleware';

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
    eyebrow: 'Curated Wardrobe',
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

export const useAdminMockStore = create(
  persist(
    (set) => ({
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
          name: 'SSLCommerz (bKash, Nagad, Visa/Mastercard)',
          description: 'Accept mobile wallets and local/international cards.',
          enabled: true,
          mode: 'SANDBOX',
          feePercent: 2.5,
          storeId: 'maisonrose_sandbox',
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

      storefrontCms: {
        announcementText: 'COMPLIMENTARY DELIVERY OVER ৳2,500 · CASH ON DELIVERY & SSLCOMMERZ',
        heroEyebrow: 'Season Edit · 2026',
        heroTitle: 'Refined essentials for modern everyday living.',
        heroSubtitle:
          'Thoughtfully curated electronics, elevated wardrobe staples, and timeless accessories—delivered across Bangladesh.',
        productCardStyle: 'default',
        heroSlides: DEFAULT_HERO_SLIDES,
        pages: [
          { id: 'about', title: 'About Us', slug: '/about', status: 'PUBLISHED', updatedAt: '2026-12-01' },
          { id: 'shipping-policy', title: 'Shipping & Delivery Policy', slug: '/shipping-policy', status: 'PUBLISHED', updatedAt: '2026-12-03' },
          { id: 'returns', title: '7-Day Return & Refund Policy', slug: '/returns', status: 'PUBLISHED', updatedAt: '2026-12-05' },
          { id: 'privacy', title: 'Privacy Policy', slug: '/privacy', status: 'DRAFT', updatedAt: '2026-12-08' },
        ],
      },

      generalSettings: {
        storeName: 'Maison Rose',
        tagline: 'Curated Essentials & Modern Living',
        supportEmail: 'support@maisonrose.bd',
        supportPhone: '+880 1700-000000',
        currency: 'BDT (৳)',
        taxRate: 0,
        lowStockThreshold: 8,
        orderPrefix: 'MR-2026-',
        maintenanceMode: false,
        seoTitle: 'MAISON ROSE — Curated Essentials & Modern Living',
        seoDescription: 'Shop electronics, fashion, and accessories with Cash on Delivery & SSLCommerz.',
      },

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

      toggleShippingZone: (id) =>
        set((s) => ({
          shippingZones: s.shippingZones.map((z) =>
            z.id === id ? { ...z, enabled: !z.enabled } : z
          ),
        })),

      updateShippingZone: (id, patch) =>
        set((s) => ({
          shippingZones: s.shippingZones.map((z) => (z.id === id ? { ...z, ...patch } : z)),
        })),

      addShippingZone: (zone) =>
        set((s) => ({
          shippingZones: [...s.shippingZones, { ...zone, id: `zone-${Date.now()}` }],
        })),

      toggleGateway: (id) =>
        set((s) => ({
          paymentGateways: s.paymentGateways.map((g) =>
            g.id === id ? { ...g, enabled: !g.enabled } : g
          ),
        })),

      updateGateway: (id, patch) =>
        set((s) => ({
          paymentGateways: s.paymentGateways.map((g) => (g.id === id ? { ...g, ...patch } : g)),
        })),

      updateCms: (patch) =>
        set((s) => ({
          storefrontCms: { ...s.storefrontCms, ...patch },
        })),

      addHeroSlide: (slide) =>
        set((s) => ({
          storefrontCms: {
            ...s.storefrontCms,
            heroSlides: [
              ...(s.storefrontCms.heroSlides || []),
              { ...slide, id: `slide-${Date.now()}` },
            ],
          },
        })),

      updateHeroSlide: (id, patch) =>
        set((s) => ({
          storefrontCms: {
            ...s.storefrontCms,
            heroSlides: (s.storefrontCms.heroSlides || []).map((sl) =>
              sl.id === id ? { ...sl, ...patch } : sl
            ),
          },
        })),

      deleteHeroSlide: (id) =>
        set((s) => ({
          storefrontCms: {
            ...s.storefrontCms,
            heroSlides: (s.storefrontCms.heroSlides || []).filter((sl) => sl.id !== id),
          },
        })),

      resetDemoSlides: () =>
        set((s) => ({
          storefrontCms: {
            ...s.storefrontCms,
            heroSlides: DEFAULT_HERO_SLIDES,
          },
        })),

      addCmsPage: (page) =>
        set((s) => ({
          storefrontCms: {
            ...s.storefrontCms,
            pages: [
              ...s.storefrontCms.pages,
              { ...page, id: `page-${Date.now()}`, updatedAt: new Date().toISOString().slice(0, 10) },
            ],
          },
        })),

      toggleCmsPageStatus: (id) =>
        set((s) => ({
          storefrontCms: {
            ...s.storefrontCms,
            pages: s.storefrontCms.pages.map((p) =>
              p.id === id
                ? { ...p, status: p.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' }
                : p
            ),
          },
        })),

      updateGeneralSettings: (patch) =>
        set((s) => ({
          generalSettings: { ...s.generalSettings, ...patch },
        })),

      updateRmaStatus: (id, status) =>
        set((s) => ({
          rmaRequests: s.rmaRequests.map((r) => (r.id === id ? { ...r, status } : r)),
        })),

      resolveFraudAlert: (id, status) =>
        set((s) => ({
          fraudAlerts: s.fraudAlerts.map((f) => (f.id === id ? { ...f, status } : f)),
        })),

      toggleFlashSale: (id) =>
        set((s) => ({
          flashSales: s.flashSales.map((f) => (f.id === id ? { ...f, active: !f.active } : f)),
        })),

      updateLoyaltyConfig: (patch) =>
        set((s) => ({
          loyaltyConfig: { ...s.loyaltyConfig, ...patch },
        })),

      toggleAutomationRule: (id) =>
        set((s) => ({
          automationRules: s.automationRules.map((r) =>
            r.id === id ? { ...r, enabled: !r.enabled } : r
          ),
        })),
    }),
    {
      name: 'maison-rose-admin-settings',
      version: 3,
      migrate: (persistedState) => {
        if (!persistedState) return persistedState;
        const currentSlides = persistedState?.storefrontCms?.heroSlides;
        if (!currentSlides || currentSlides.length === 0) {
          return {
            ...persistedState,
            storefrontCms: {
              ...persistedState.storefrontCms,
              heroSlides: DEFAULT_HERO_SLIDES,
            },
          };
        }
        return {
          ...persistedState,
          storefrontCms: {
            ...persistedState.storefrontCms,
            heroSlides: currentSlides.map((sl, i) => ({
              ...sl,
              mobileImageUrl: sl.mobileImageUrl || DEFAULT_HERO_SLIDES[i]?.mobileImageUrl || sl.imageUrl,
            })),
          },
        };
      },
    }
  )
);
