export const MARKETPLACE_COLOR_PRESETS = [
  {
    id: 'orange-mart',
    name: 'Vibrant Orange Mart',
    desc: 'Classic high-conversion marketplace energy (Daraz / Shopee inspired)',
    primaryColor: '#EA580C',
    primaryDarkColor: '#C2410C',
    tintColor: '#FFF7ED',
    canvasColor: '#F3F4F6',
    inkColor: '#0F172A',
    mutedColor: '#64748B',
    lineColor: '#E2E8F0',
  },
  {
    id: 'emerald-mart',
    name: 'Emerald SuperMart',
    desc: 'Fresh modern retail & daily essentials marketplace',
    primaryColor: '#059669',
    primaryDarkColor: '#047857',
    tintColor: '#ECFDF5',
    canvasColor: '#F4F6F5',
    inkColor: '#0F172A',
    mutedColor: '#64748B',
    lineColor: '#E2E8F0',
  },
  {
    id: 'tech-blue',
    name: 'Royal Tech Mall',
    desc: 'Crisp trustworthy blue ideal for gadgets, electronics & multi-vendor malls',
    primaryColor: '#2563EB',
    primaryDarkColor: '#1D4ED8',
    tintColor: '#EFF6FF',
    canvasColor: '#F3F5F9',
    inkColor: '#0F172A',
    mutedColor: '#64748B',
    lineColor: '#E2E8F0',
  },
  {
    id: 'crimson-mega',
    name: 'Crimson Mega Mall',
    desc: 'Bold retail red built for mega deals & high-volume flash campaigns',
    primaryColor: '#E11D48',
    primaryDarkColor: '#BE123C',
    tintColor: '#FFF1F2',
    canvasColor: '#F4F5F7',
    inkColor: '#111827',
    mutedColor: '#6B7280',
    lineColor: '#E5E7EB',
  },
  {
    id: 'indigo-prime',
    name: 'Indigo Prime Hub',
    desc: 'Sleek modern SaaS-grade marketplace palette',
    primaryColor: '#4F46E5',
    primaryDarkColor: '#4338CA',
    tintColor: '#EEF2FF',
    canvasColor: '#F4F5F9',
    inkColor: '#0F172A',
    mutedColor: '#64748B',
    lineColor: '#E2E8F0',
  },
  {
    id: 'rosewood-mart',
    name: 'Rosewood Marketplace',
    desc: 'Marketplace layout keeping the signature dusty rosewood accent',
    primaryColor: '#C25972',
    primaryDarkColor: '#A44259',
    tintColor: '#F9EEF1',
    canvasColor: '#F6F4F5',
    inkColor: '#1F171A',
    mutedColor: '#6B5B61',
    lineColor: '#E6DCDF',
  },
];

export const DEFAULT_MARKETPLACE_CONFIG = {
  presetId: 'orange-mart',
  primaryColor: '#EA580C',
  primaryDarkColor: '#C2410C',
  tintColor: '#FFF7ED',
  canvasColor: '#F3F4F6',
  inkColor: '#0F172A',
  mutedColor: '#64748B',
  lineColor: '#E2E8F0',

  // Typography & Layout Geometry
  headingFont: 'sans', // 'sans' | 'serif'
  containerWidth: 'wide', // 'standard' (7xl) | 'wide' (1400px)
  cardRadius: 'modern', // 'compact' | 'modern' | 'soft'
  headerStyle: 'white', // 'white' | 'brand' | 'dark'

  // Header & Search Bar
  showTopUtilityBar: true,
  hotlineText: '+880 1700-000000',
  utilityPromoText: 'Nationwide Fast Delivery · 100% Authentic Guarantee',
  showSearchCategorySelect: true,
  searchPlaceholder: 'Search in marketplace for products, brands, and categories...',
  popularKeywords: 'Headphones, Smart Watch, Hoodie, Leather Bag, Sneakers',
  showAllCategoriesMenu: true,
  navRightBadgeText: 'Free Delivery Over ৳2,500',

  // Homepage Sections & Toggles
  showHeroCategorySidebar: true,
  showHeroSidePromos: true,
  showTrustBar: true,
  showFlashDealsSection: true,
  flashDealsTitle: 'Flash Deals & Mega Offers',
  flashDealsSubtitle: 'Limited stock at unbeatable marketplace prices',
  flashDealsEndsAt: '2026-12-31T23:59',
  showCategoryGrid: true,
  showMidPromoBanners: true,
  showBestSellersSection: true,
  showNewArrivalsSection: true,

  // Product Grid & Card Presentation
  desktopColumns: 5, // 4 | 5 | 6
  showSoldCount: true,
  showRatingStars: true,
  showDiscountBadge: true,
  cardActionStyle: 'dual', // 'dual' (Cart + Buy) | 'add-only' | 'icon'

  // Hero Right-Side Stacked Promo Cards
  sidePromos: [
    {
      id: 'sp-1',
      badge: 'MEGA DEAL',
      title: 'Flagship Audio & Gadgets',
      subtitle: 'Save up to 30% today',
      ctaText: 'Shop Tech',
      linkUrl: '/category/electronics',
      imageUrl:
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'sp-2',
      badge: 'FLASH PICK',
      title: 'Everyday Fashion Staples',
      subtitle: 'Buy more, save more',
      ctaText: 'Explore Now',
      linkUrl: '/category/fashion',
      imageUrl:
        'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=600&q=80',
    },
  ],

  // Mid-Page Dual Wide Promo Banners
  midBanners: [
    {
      id: 'mb-1',
      eyebrow: 'WEEKEND SUPER SAVER',
      title: 'Smart Watches & Everyday Accessories',
      subtitle: 'Verified authentic gear with fast Cash on Delivery',
      ctaText: 'Grab Offer',
      linkUrl: '/category/accessories',
      imageUrl:
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
    },
    {
      id: 'mb-2',
      eyebrow: 'EXCLUSIVE CAMPAIGNS',
      title: 'BOGO, Bundles & Conditional Unlocks',
      subtitle: 'Check live campaigns for extra checkout perks',
      ctaText: 'View Campaigns',
      linkUrl: '/campaigns',
      imageUrl:
        'https://images.unsplash.com/photo-1483985988635-f677718c8b12?auto=format&fit=crop&w=900&q=80',
    },
  ],

  // Trust / Service Guarantees Bar
  trustBadges: [
    { id: 'tb-1', title: '100% Authentic', subtitle: 'Verified original brands' },
    { id: 'tb-2', title: 'Nationwide Delivery', subtitle: 'All 64 districts covered' },
    { id: 'tb-3', title: '7-Day Easy Return', subtitle: 'Hassle-free exchange' },
    { id: 'tb-4', title: 'Secure Checkout', subtitle: 'COD, bKash, Nagad & Cards' },
  ],
};

export const DEFAULT_THEME_CATEGORIES = [
  {
    id: 'fashion',
    name: 'Fashion & Lifestyle',
    nameBn: 'ফ্যাশন ও লাইফস্টাইল',
    desc: 'Apparel, ethnic wear, streetwear, jewelry, bags & footwear.',
    color: '#C25972',
  },
  {
    id: 'beauty',
    name: 'Beauty & Skincare',
    nameBn: 'বিউটি ও স্কিনকেয়ার',
    desc: 'Skincare, organic cosmetics, perfume, attar & grooming.',
    color: '#DB2777',
  },
  {
    id: 'organic',
    name: 'Organic Food & Grocery',
    nameBn: 'অর্গানিক ফুড ও গ্রোসারি',
    desc: 'Honey, ghee, spices, grocery, bakery, dates & dry fruits.',
    color: '#059669',
  },
  {
    id: 'electronics',
    name: 'Electronics & Tech',
    nameBn: 'ইলেকট্রনিক্স ও গ্যাজেট',
    desc: 'Gadgets, mobile accessories, PC gear, audio & home appliances.',
    color: '#2563EB',
  },
  {
    id: 'home',
    name: 'Home Decor & Furniture',
    nameBn: 'হোম ডেকর ও ফার্নিচার',
    desc: 'Furniture, kitchenware, lighting, crafts & living essentials.',
    color: '#B45309',
  },
  {
    id: 'books',
    name: 'Books & Stationery',
    nameBn: 'বই ও স্টেশনারি',
    desc: 'Bookstores, publications, online courses, e-books & office supplies.',
    color: '#1E3A8A',
  },
  {
    id: 'kids',
    name: 'Kids, Baby & Toys',
    nameBn: 'কিডস ও বেবি',
    desc: 'Baby care, kids apparel & educational toys.',
    color: '#0284C7',
  },
  {
    id: 'health',
    name: 'Health & Fitness',
    nameBn: 'হেলথ ও ফিটনেস',
    desc: 'Pharmacy, supplements, protein & gym equipment.',
    color: '#0D9488',
  },
  {
    id: 'marketplace',
    name: 'Multi-Vendor / Marketplace',
    nameBn: 'মার্কেটপ্লেস',
    desc: 'High-density Daraz/Amazon style multi-category megastores.',
    color: '#EA580C',
  },
  {
    id: 'specialty',
    name: 'Gift, Pet & Specialty',
    nameBn: 'গিফট, পেট ও স্পেশালটি',
    desc: 'Gift hampers, pet supplies, auto accessories & B2B wholesale.',
    color: '#7C3AED',
  },
];

export const FASHION_COLOR_PRESETS = [
  {
    id: 'noir-ivory',
    name: 'Noir & Ivory',
    desc: 'Timeless monochrome luxury with warm champagne accent',
    canvasColor: '#FAF8F5',
    inkColor: '#141414',
    mutedColor: '#66635E',
    lineColor: '#E5E0D8',
    accentColor: '#9C7A54',
    accentDarkColor: '#7C5E3C',
    tintColor: '#F3EDE4',
  },
  {
    id: 'sand-atelier',
    name: 'Warm Sand Atelier',
    desc: 'Soft linen & terracotta tones for effortless resort & ethnic fashion',
    canvasColor: '#FBF7F2',
    inkColor: '#2B2118',
    mutedColor: '#7A6A5B',
    lineColor: '#E8DDD0',
    accentColor: '#B85D3B',
    accentDarkColor: '#92452A',
    tintColor: '#F4E8DE',
  },
  {
    id: 'burgundy-couture',
    name: 'Burgundy Couture',
    desc: 'Deep wine accents tailored for festive sarees, panjabis & eveningwear',
    canvasColor: '#FAF7F7',
    inkColor: '#1C1417',
    mutedColor: '#6A5B60',
    lineColor: '#E6DCDE',
    accentColor: '#7A1F3D',
    accentDarkColor: '#5B152C',
    tintColor: '#F5EAED',
  },
  {
    id: 'sage-editorial',
    name: 'Sage Editorial',
    desc: 'Calm botanical neutral palette for modern minimal streetwear & linen',
    canvasColor: '#F7F8F6',
    inkColor: '#1A201D',
    mutedColor: '#5F6963',
    lineColor: '#DDE2DD',
    accentColor: '#3F6254',
    accentDarkColor: '#2E493E',
    tintColor: '#EBF0EC',
  },
];

export const DEFAULT_FASHION_CONFIG = {
  presetId: 'noir-ivory',
  canvasColor: '#FAF8F5',
  inkColor: '#141414',
  mutedColor: '#66635E',
  lineColor: '#E5E0D8',
  accentColor: '#9C7A54',
  accentDarkColor: '#7C5E3C',
  tintColor: '#F3EDE4',

  // Hero & Editorial Copy
  heroEyebrow: 'ATELIER EDIT · 2026',
  heroTitle: 'Timeless silhouettes for modern living.',
  heroSubtitle:
    'Discover curated seasonal collections crafted for everyday poise, festive occasions, and effortless elegance.',
  heroPrimaryCta: 'Shop Collection',
  heroPrimaryUrl: '/shop',
  heroSecondaryCta: 'Explore Lookbook',
  heroSecondaryUrl: '/campaigns',
  heroImageUrl:
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1400&q=85',
  heroSideImageUrl:
    'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80',

  // Ticker / Marquee
  showMarquee: true,
  marqueeText:
    'NEW SEASON ARRIVALS  ·  EXPRESS NATIONWIDE DELIVERY  ·  CASH ON DELIVERY AVAILABLE  ·  7-DAY EASY EXCHANGE  ·  CRAFTED FOR TIMELESS STYLE',

  // Sections & Lookbook
  showCategories: true,
  showLookbook: true,
  showStoryBanner: true,
  showTrustBar: true,

  lookbookCards: [
    {
      id: 'lb-1',
      eyebrow: 'CAPSULE 01',
      title: 'Refined Everyday Wardrobe',
      subtitle: 'Breathable linen, tailored cuts & neutral staples',
      ctaText: 'Shop Essentials',
      linkUrl: '/shop?sort=newest',
      imageUrl:
        'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=1000&q=80',
    },
    {
      id: 'lb-2',
      eyebrow: 'CAPSULE 02',
      title: 'Festive & Evening Edit',
      subtitle: 'Statement pieces designed for memorable gatherings',
      ctaText: 'View Edit',
      linkUrl: '/campaigns',
      imageUrl:
        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=80',
    },
  ],

  storyEyebrow: 'THE HOUSE PHILOSOPHY',
  storyTitle: 'Designed to be worn season after season.',
  storyBody:
    'Every piece is thoughtfully selected for fabric drape, clean tailoring, and lasting comfort — delivered directly to your doorstep across all 64 districts.',
  storyCta: 'Explore All Pieces',
  storyUrl: '/shop',
  storyImageUrl:
    'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1200&q=80',
};

export const DEFAULT_THEME_ASSIGNMENTS = {
  default: 'beauty',
  marketplace: 'marketplace',
  fashion: 'fashion',
};

export const DEFAULT_SITE_THEME_CONFIG = {
  activeTheme: 'default', // 'default' | 'marketplace' | 'fashion'
  marketplace: DEFAULT_MARKETPLACE_CONFIG,
  fashion: DEFAULT_FASHION_CONFIG,
  themeCategories: DEFAULT_THEME_CATEGORIES,
  themeAssignments: DEFAULT_THEME_ASSIGNMENTS,
};

export function mergeSiteThemeConfig(remote) {
  if (!remote || typeof remote !== 'object') return DEFAULT_SITE_THEME_CONFIG;
  const mp = remote.marketplace || {};
  const fsh = remote.fashion || {};
  const cats =
    Array.isArray(remote.themeCategories) && remote.themeCategories.length > 0
      ? remote.themeCategories
      : DEFAULT_THEME_CATEGORIES;
  const active =
    remote.activeTheme === 'marketplace' || remote.activeTheme === 'fashion'
      ? remote.activeTheme
      : 'default';
  return {
    activeTheme: active,
    marketplace: {
      ...DEFAULT_MARKETPLACE_CONFIG,
      ...mp,
      sidePromos:
        Array.isArray(mp.sidePromos) && mp.sidePromos.length >= 2
          ? mp.sidePromos
          : DEFAULT_MARKETPLACE_CONFIG.sidePromos,
      midBanners:
        Array.isArray(mp.midBanners) && mp.midBanners.length >= 2
          ? mp.midBanners
          : DEFAULT_MARKETPLACE_CONFIG.midBanners,
      trustBadges:
        Array.isArray(mp.trustBadges) && mp.trustBadges.length >= 4
          ? mp.trustBadges
          : DEFAULT_MARKETPLACE_CONFIG.trustBadges,
    },
    fashion: {
      ...DEFAULT_FASHION_CONFIG,
      ...fsh,
      lookbookCards:
        Array.isArray(fsh.lookbookCards) && fsh.lookbookCards.length >= 2
          ? fsh.lookbookCards
          : DEFAULT_FASHION_CONFIG.lookbookCards,
    },
    themeCategories: cats,
    themeAssignments: {
      ...DEFAULT_THEME_ASSIGNMENTS,
      ...(remote.themeAssignments && typeof remote.themeAssignments === 'object'
        ? remote.themeAssignments
        : {}),
    },
  };
}
