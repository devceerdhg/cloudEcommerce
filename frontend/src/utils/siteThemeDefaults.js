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
    nameBn: '',
    desc: 'Apparel, ethnic wear, streetwear, jewelry, bags & footwear.',
    color: '#C25972',
  },
  {
    id: 'beauty',
    name: 'Beauty & Skincare',
    nameBn: '',
    desc: 'Skincare, organic cosmetics, perfume, attar & grooming.',
    color: '#DB2777',
  },
  {
    id: 'organic',
    name: 'Organic Food & Grocery',
    nameBn: '',
    desc: 'Honey, ghee, spices, grocery, bakery, dates & dry fruits.',
    color: '#059669',
  },
  {
    id: 'electronics',
    name: 'Electronics & Tech',
    nameBn: '',
    desc: 'Gadgets, mobile accessories, PC gear, audio & home appliances.',
    color: '#2563EB',
  },
  {
    id: 'home',
    name: 'Home Decor & Furniture',
    nameBn: '',
    desc: 'Furniture, kitchenware, lighting, crafts & living essentials.',
    color: '#B45309',
  },
  {
    id: 'books',
    name: 'Books & Stationery',
    nameBn: '',
    desc: 'Bookstores, publications, online courses, e-books & office supplies.',
    color: '#1E3A8A',
  },
  {
    id: 'kids',
    name: 'Kids, Baby & Toys',
    nameBn: '',
    desc: 'Baby care, kids apparel & educational toys.',
    color: '#0284C7',
  },
  {
    id: 'health',
    name: 'Health & Fitness',
    nameBn: '',
    desc: 'Pharmacy, supplements, protein & gym equipment.',
    color: '#0D9488',
  },
  {
    id: 'marketplace',
    name: 'Multi-Vendor / Marketplace',
    nameBn: '',
    desc: 'High-density Daraz/Amazon style multi-category megastores.',
    color: '#EA580C',
  },
  {
    id: 'specialty',
    name: 'Gift, Pet & Specialty',
    nameBn: '',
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

export const ORGANIC_COLOR_PRESETS = [
  {
    id: 'sundarban-forest',
    name: 'Sundarban Honey & Forest',
    desc: 'Classic pure organic green with raw honey gold accents (GhorerBazar / Naturo inspired)',
    canvasColor: '#FAF8F3',
    inkColor: '#1B2A22',
    mutedColor: '#56675D',
    lineColor: '#E2E6DE',
    primaryColor: '#1B4332',
    primaryDarkColor: '#122E22',
    accentColor: '#D97706',
    tintColor: '#EEF5F0',
  },
  {
    id: 'olive-harvest',
    name: 'Fresh Olive & Sage',
    desc: 'Light farm-fresh olive greens for groceries, cold-pressed oils & dry foods',
    canvasColor: '#F8FAF5',
    inkColor: '#1E291B',
    mutedColor: '#596654',
    lineColor: '#DFE6D9',
    primaryColor: '#3F6212',
    primaryDarkColor: '#2E490D',
    accentColor: '#CA8A04',
    tintColor: '#F0F5E8',
  },
  {
    id: 'turmeric-clay',
    name: 'Raw Turmeric & Earth',
    desc: 'Warm spice amber & deep espresso tones for ghee, spices, honey & dates',
    canvasColor: '#FCF9F2',
    inkColor: '#2A2117',
    mutedColor: '#6F5F4F',
    lineColor: '#EAE0D2',
    primaryColor: '#9A3412',
    primaryDarkColor: '#7C2D12',
    accentColor: '#D97706',
    tintColor: '#FEF3E2',
  },
  {
    id: 'dates-gold',
    name: 'Ajwa Dates & Deep Teal',
    desc: 'Rich deep botanical teal with warm desert gold for premium gift food hampers',
    canvasColor: '#F7FAF9',
    inkColor: '#132A27',
    mutedColor: '#4F6965',
    lineColor: '#D8E5E2',
    primaryColor: '#115E59',
    primaryDarkColor: '#0D4A46',
    accentColor: '#C2812E',
    tintColor: '#EBF5F3',
  },
];

export const DEFAULT_ORGANIC_CONFIG = {
  presetId: 'sundarban-forest',
  canvasColor: '#FAF8F3',
  inkColor: '#1B2A22',
  mutedColor: '#56675D',
  lineColor: '#E2E6DE',
  primaryColor: '#1B4332',
  primaryDarkColor: '#122E22',
  accentColor: '#D97706',
  tintColor: '#EEF5F0',

  // Header & Announcement
  announcementText: 'FREE DELIVERY OVER ৳1,500 · 100% PURE & LAB-TESTED · CASH ON DELIVERY NATIONWIDE',
  hotlineText: '+880 1700-000000',
  searchPlaceholder: 'Search pure honey, ghee, mustard oil, dates, organic spices...',

  // Hero Copy & Visual
  heroEyebrow: '100% PURE & FARM-DIRECT',
  heroTitle: 'Honest, pure food straight from nature to your table.',
  heroSubtitle:
    'Hand-sourced honey, wood-pressed oils, desi ghee, premium dates, and everyday pantry essentials — lab-tested and sealed for freshness.',
  heroPrimaryCta: 'Shop Pure Foods',
  heroPrimaryUrl: '/shop',
  heroSecondaryCta: 'View Offers & Combos',
  heroSecondaryUrl: '/campaigns',
  heroImageUrl:
    'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=1400&q=85',

  // Section Toggles
  showCategories: true,
  showTrustBar: true,
  showCombos: true,
  showPurityStory: true,

  // Dual Combo / Family Saver Banners
  promoBanners: [
    {
      id: 'org-b1',
      eyebrow: 'FAMILY SAVER COMBO',
      title: 'Raw Honey & Desi Ghee Duo',
      subtitle: 'Save more with hygienically sealed monthly pantry bundles.',
      ctaText: 'Shop Combos',
      linkUrl: '/campaigns',
      imageUrl:
        'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=1000&q=80',
    },
    {
      id: 'org-b2',
      eyebrow: 'FRESH HARVEST EDIT',
      title: 'Premium Dates, Nuts & Dry Fruits',
      subtitle: 'Carefully graded for taste, nutrition, and everyday energy.',
      ctaText: 'Explore Now',
      linkUrl: '/shop?sort=newest',
      imageUrl:
        'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=1000&q=80',
    },
  ],

  // Purity / Sourcing Story
  storyEyebrow: 'OUR PURITY PROMISE',
  storyTitle: 'Zero preservatives. Direct from trusted farmers.',
  storyBody:
    'Every batch is sourced directly from local farmers and apiaries, checked for purity, and packed in food-grade sealed jars before reaching your doorstep across all 64 districts.',
  storyCta: 'Browse All Pure Products',
  storyUrl: '/shop',
  storyImageUrl:
    'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1100&q=80',
};

export const MINT_COLOR_PRESETS = [
  {
    id: 'botanica-mint',
    name: 'Botanica Mint',
    desc: 'Cool airy mint-tinted canvas with deep eucalyptus & emerald accents',
    canvasColor: '#F1F7F4',
    surfaceColor: '#FFFFFF',
    tintColor: '#DCEEE6',
    inkColor: '#132A22',
    mutedColor: '#4A685D',
    lineColor: '#CBE0D5',
    primaryColor: '#1C5B47',
    primaryDarkColor: '#134233',
    accentColor: '#2B9D77',
  },
  {
    id: 'matcha-dew',
    name: 'Matcha Dew',
    desc: 'Soft serene matcha-green tint for wellness, skincare & organic lifestyle',
    canvasColor: '#F4F8F2',
    surfaceColor: '#FFFFFF',
    tintColor: '#E3EEE0',
    inkColor: '#1B2918',
    mutedColor: '#556851',
    lineColor: '#D1E0CC',
    primaryColor: '#365B2D',
    primaryDarkColor: '#26421F',
    accentColor: '#5B8C49',
  },
  {
    id: 'eucalyptus-mist',
    name: 'Eucalyptus Mist',
    desc: 'Crisp seafoam & slate-green tint with calm Scandinavian minimalism',
    canvasColor: '#EFF6F6',
    surfaceColor: '#FFFFFF',
    tintColor: '#D8EBE9',
    inkColor: '#122929',
    mutedColor: '#4B6767',
    lineColor: '#C6DFDC',
    primaryColor: '#14585A',
    primaryDarkColor: '#0E4042',
    accentColor: '#268C8A',
  },
  {
    id: 'pistachio-calm',
    name: 'Pistachio Calm',
    desc: 'Gentle sunlit pistachio tint with warm sage & leaf-green buttons',
    canvasColor: '#F6F9F1',
    surfaceColor: '#FFFFFF',
    tintColor: '#E7F0D9',
    inkColor: '#222B18',
    mutedColor: '#5E6B4F',
    lineColor: '#D7E2C5',
    primaryColor: '#426120',
    primaryDarkColor: '#2F4616',
    accentColor: '#6E9936',
  },
];

export const DEFAULT_MINT_CONFIG = {
  presetId: 'botanica-mint',
  canvasColor: '#F1F7F4',
  surfaceColor: '#FFFFFF',
  tintColor: '#DCEEE6',
  inkColor: '#132A22',
  mutedColor: '#4A685D',
  lineColor: '#CBE0D5',
  primaryColor: '#1C5B47',
  primaryDarkColor: '#134233',
  accentColor: '#2B9D77',

  // Header & Copy
  announcementText: 'FRESH ARRIVALS LIVE · FREE DELIVERY OVER ৳2,000 · CASH ON DELIVERY NATIONWIDE',
  heroEyebrow: 'FRESH EDIT · 2026',
  heroTitle: 'Calm, everyday essentials bathed in fresh minimalism.',
  heroSubtitle:
    'Thoughtfully curated pieces designed for clean aesthetics, lasting quality, and effortless comfort — delivered swiftly to your doorstep.',
  heroPrimaryCta: 'Explore Collection',
  heroPrimaryUrl: '/shop',
  heroSecondaryCta: 'View Highlights',
  heroSecondaryUrl: '/campaigns',
  heroImageUrl:
    'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=1200&q=85',

  // Side Bento Highlight Cards
  bentoTopTitle: 'New Arrivals',
  bentoTopSub: 'Curated weekly drops',
  bentoTopUrl: '/shop?sort=newest',
  bentoBottomTitle: 'Best Value Sets',
  bentoBottomSub: 'Bundle & save up to 25%',
  bentoBottomUrl: '/campaigns',

  // Section toggles
  showCategories: true,
  showBenefits: true,
  showSpotlight: true,
  showNewsletter: true,

  // Spotlight Split
  spotlightEyebrow: 'SIGNATURE PICK',
  spotlightTitle: 'Naturally refined for your daily routine.',
  spotlightBody:
    'Soft tones, authentic quality, and careful packaging on every single order across all 64 districts.',
  spotlightCta: 'Shop All Items',
  spotlightUrl: '/shop',
  spotlightImageUrl:
    'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1100&q=80',
};

export const CITRUS_COLOR_PRESETS = [
  {
    id: 'citrus-meadow',
    name: 'Citrus Meadow (Uploaded)',
    desc: 'Your exact 5-color palette: #5F9C3F · #7BB662 · #F5BD1E · #FFE134 · #FFF347',
    primaryColor: '#5F9C3F',
    primaryDarkColor: '#45782B',
    secondaryColor: '#7BB662',
    accentColor: '#F5BD1E',
    sunColor: '#FFE134',
    glowColor: '#FFF347',
    canvasColor: '#FAFBF2',
    tintColor: '#EFF5E8',
    inkColor: '#1F3314',
    mutedColor: '#4E6542',
    lineColor: '#D6E4C9',
  },
  {
    id: 'golden-harvest',
    name: 'Golden Honey Emphasis',
    desc: 'Warmer honey-gold forward balance using the same sunlit palette',
    primaryColor: '#4D8231',
    primaryDarkColor: '#375E22',
    secondaryColor: '#7BB662',
    accentColor: '#F5BD1E',
    sunColor: '#FFE134',
    glowColor: '#FFF347',
    canvasColor: '#FFFDF2',
    tintColor: '#FFF7CC',
    inkColor: '#253118',
    mutedColor: '#5C6643',
    lineColor: '#EAE0B0',
  },
];

export const DEFAULT_CITRUS_CONFIG = {
  presetId: 'citrus-meadow',
  primaryColor: '#5F9C3F',
  primaryDarkColor: '#45782B',
  secondaryColor: '#7BB662',
  accentColor: '#F5BD1E',
  sunColor: '#FFE134',
  glowColor: '#FFF347',
  canvasColor: '#FAFBF2',
  surfaceColor: '#FFFFFF',
  tintColor: '#EFF5E8',
  inkColor: '#1F3314',
  mutedColor: '#4E6542',
  lineColor: '#D6E4C9',

  // Global Layout & Container
  globalContainerMaxWidth: 1280,

  // Global Typography
  globalBodyFont: 'DM Sans',
  globalHeadingFont: 'DM Sans',
  globalBodySize: 15,
  globalBodyWeight: '420',
  globalBodyLineHeight: 1.6,
  globalBodyColor: '',
  globalLinkColor: '#5F9C3F',
  globalLinkHoverColor: '#45782B',
  globalTypography: {
    h1: { fontFamily: '', fontSize: 40, fontWeight: '700', lineHeight: 1.15, letterSpacing: -0.02, color: '' },
    h2: { fontFamily: '', fontSize: 30, fontWeight: '700', lineHeight: 1.22, letterSpacing: -0.015, color: '' },
    h3: { fontFamily: '', fontSize: 22, fontWeight: '650', lineHeight: 1.28, letterSpacing: -0.01, color: '' },
    h4: { fontFamily: '', fontSize: 18, fontWeight: '600', lineHeight: 1.35, letterSpacing: 0, color: '' },
    p: { fontFamily: '', fontSize: 15, fontWeight: '420', lineHeight: 1.6, letterSpacing: 0, color: '' },
  },

  // Global Components
  globalBtnPrimaryBg: '#5F9C3F',
  globalBtnPrimaryText: '#FFFFFF',
  globalBtnPrimaryHoverBg: '#45782B',
  globalBtnPrimaryRadius: 12,
  globalBtnPrimaryFontSize: 14,
  globalBtnPrimaryFontWeight: '600',
  globalBtnSecondaryBg: '#FFFFFF',
  globalBtnSecondaryText: '#1F3314',
  globalBtnSecondaryBorder: '#D6E4C9',
  globalBtnSecondaryRadius: 12,

  globalCardBg: '#FFFFFF',
  globalCardBorderColor: '#D6E4C9',
  globalCardBorderWidth: 1,
  globalCardRadius: 16,
  globalCardShadow: 'soft', // 'none' | 'soft' | 'medium' | 'strong'

  globalInputBg: '#FFFFFF',
  globalInputText: '#1F3314',
  globalInputBorderColor: '#D6E4C9',
  globalInputFocusBorderColor: '#5F9C3F',
  globalInputRadius: 12,
  globalInputFontSize: 14,

  globalBadgeBg: '#F5BD1E',
  globalBadgeText: '#1F3314',
  globalBadgeRadius: 999,
  globalBadgeFontSize: 11,

  // Header & Copy
  announcementText: 'FRESH FARM HARVEST · FREE DELIVERY OVER ৳1,500 · 100% ORGANIC & NATURAL',
  announcementIcon: 'sun', // 'sun' | 'sparkles' | 'truck' | 'flame' | 'tag' | 'leaf' | 'gift' | 'shield' | 'none'
  announcementBgColor: '#5F9C3F',
  announcementBgEndColor: '#7BB662',
  announcementTextColor: '#FFFFFF',
  announcementIconColor: '#FFE134',
  hotlineText: '+880 1700-000000',
  hotlineTextColor: '#FFFFFF',
  hotlineIconColor: '#FFE134',
  headerBgColor: '#FFFFFF',
  headerBehavior: 'sticky', // 'regular' | 'sticky' | 'semi-sticky'
  searchPlaceholder: 'Search fresh honey, organic oils, seasonal picks, spices...',
  searchBgColor: '#FAFBF2',
  searchTextColor: '#1F3314',
  searchBorderColor: '#7BB662',
  searchIconColor: '#5F9C3F',
  searchBtnBgColor: '#F5BD1E',
  searchBtnTextColor: '#1F3314',
  // Action Buttons
  favBgColor: '#FFFFFF',
  favIconColor: '#1F3314',
  favBorderColor: '#D6E4C9',
  favBorderWidth: 1,
  favBadgeBgColor: '#F5BD1E',
  favBadgeTextColor: '#1F3314',
  accountBgColor: '#FFFFFF',
  accountIconColor: '#1F3314',
  accountBorderColor: '#D6E4C9',
  accountBorderWidth: 1,
  cartBehavior: 'mini', // 'mini' | 'default'
  cartBgColor: '#5F9C3F',
  cartIconColor: '#FFFFFF',
  cartBorderColor: '#5F9C3F',
  cartBorderWidth: 0,
  cartBadgeBgColor: '#FFE134',
  cartBadgeTextColor: '#1F3314',
  // Mini Cart Dropdown Styling
  miniCartTitle: 'My Cart',
  miniCartEmptyText: 'Your cart is empty.',
  miniCartBgColor: '#FFFFFF',
  miniCartTextColor: '#1F3314',
  miniCartMutedColor: '#4E6542',
  miniCartBorderColor: '#D6E4C9',
  miniCartBorderWidth: 1,
  miniCartRadius: 14,
  miniCartRemoveColor: '#E11D48',
  miniCartViewLabel: 'View Cart',
  miniCartViewBgColor: '#FFFFFF',
  miniCartViewTextColor: '#1F3314',
  miniCartViewBorderColor: '#D6E4C9',
  miniCartCheckoutLabel: 'Checkout',
  miniCartCheckoutBgColor: '#5F9C3F',
  miniCartCheckoutTextColor: '#FFFFFF',
  miniCartShowImages: true,
  miniCartShowRemove: true,
  // Sub-Header & Menu
  tickerText: '100% NATURAL SOURCE  ·  SUN-RIPENED & PURE  ·  SEALED FRESH PACKAGING  ·  CASH ON DELIVERY ACROSS BANGLADESH',
  showAnnouncementBar: true,
  showHotline: true,
  showCategoryStrip: true,
  subHeaderMenuSource: 'categories', // 'categories' | 'HEADER' | 'FOOTER_QUICK' | 'FOOTER_POLICY' | 'MOBILE'
  subHeaderBgColor: '#EFF5E8',
  subHeaderTextColor: '#4E6542',
  subHeaderHoverColor: '#5F9C3F',
  subHeaderBorderColor: '#D6E4C9',
  // Sub-Menu Dropdown Styling
  submenuBgColor: '#FFFFFF',
  submenuTextColor: '#1F3314',
  submenuHoverBgColor: '#EFF5E8',
  submenuHoverTextColor: '#5F9C3F',
  submenuBorderColor: '#D6E4C9',
  submenuRadius: 14,
  // Brand & CTA
  showBrandTextWithLogo: false,
  brandSubtitle: 'Fresh Organic Market',
  showHeaderCta: true,
  headerCtaLabel: 'Honey Deals',
  headerCtaUrl: '/campaigns',
  headerCtaBgColor: '#F5BD1E',
  headerCtaTextColor: '#1F3314',
  headerCtaBorderColor: '#F5BD1E',
  headerCtaBorderWidth: 0,
  headerCtaRadius: 999,
  logoMaxHeight: 36,
  // Hamburger & Mobile Menu
  hamburgerBgColor: '#FFFFFF',
  hamburgerIconColor: '#1F3314',
  hamburgerBorderColor: '#D6E4C9',
  hamburgerBorderWidth: 1,
  hamburgerRadius: 12,
  mobileMenuStyle: 'slide', // 'dropdown' | 'slide'
  mobileMenuSource: 'same', // 'same' | 'categories' | 'MOBILE' | 'HEADER' | 'FOOTER_QUICK' | 'FOOTER_POLICY'
  mobileMenuBgColor: '#FFFFFF',
  mobileMenuTextColor: '#1F3314',
  mobileMenuSubTextColor: '#4E6542',
  mobileMenuHoverColor: '#5F9C3F',
  mobileMenuBorderColor: '#D6E4C9',
  mobileMenuShowSearch: true,
  mobileMenuShowCta: true,
  mobileMenuShowAccount: true,

  // Footer Copy & Flexible Columns
  showFooterLogo: true,
  footerLogoUrl: '',
  footerLogoMaxHeight: 40,
  showFooterHotline: true,
  footerHotlineText: '',
  footerBgStart: '#5F9C3F',
  footerBgEnd: '#45782B',
  footerHeadingColor: '#FFE134',
  footerTextColor: '#FFFFFF',
  footerMutedColor: 'rgba(255,255,255,0.82)',
  footerLinkHoverColor: '#FFE134',
  footerBorderColor: 'rgba(255,255,255,0.2)',
  footerBottomBgColor: 'transparent',
  footerBottomTextColor: 'rgba(255,255,255,0.78)',
  footerBottomAlign: 'between', // 'between' | 'center' | 'left' | 'right'
  footerShowBottomBar: true,
  footerCopyrightText: '© {year} {storeName}. All rights reserved.',
  footerShowPaymentBadges: true,
  footerPaymentBadges: ['COD', 'bKash', 'Nagad', 'Visa', 'Mastercard'],
  footerPaymentLogoHeight: 24,
  footerCustomPaymentImages: [],
  footerEmail: '',
  footerAddress: '',
  footerSocialLinks: {
    facebook: '',
    instagram: '',
    whatsapp: '',
    youtube: '',
    tiktok: '',
  },
  footerDescription:
    'Bright, sun-ripened organic essentials harvested cleanly and delivered fresh across all 64 districts of Bangladesh.',
  footerTagline: 'Fresh · Natural · Joyfully Pure',
  footerCol1Title: 'Market',
  footerCol2Title: 'Account',
  footerCol3Title: 'Guarantee',
  footerGuarantee1: 'Fast nationwide home delivery',
  footerGuarantee2: 'COD, bKash, Nagad & Card accepted',
  footerColumns: [
    {
      id: 'col-brand',
      type: 'brand',
      title: '',
      showLogo: true,
      showHotline: true,
      showSocial: true,
    },
    {
      id: 'col-market',
      type: 'menu',
      title: 'Market',
      menuSource: 'FOOTER_QUICK',
    },
    {
      id: 'col-account',
      type: 'menu',
      title: 'Account',
      menuSource: 'account',
    },
    {
      id: 'col-trust',
      type: 'trust',
      title: 'Guarantee',
      items: [
        { id: 't1', icon: 'truck', text: 'Fast nationwide home delivery' },
        { id: 't2', icon: 'shield', text: 'COD, bKash, Nagad & Card accepted' },
      ],
    },
  ],

  // Archive / Shop Page Customization
  archiveShowBanner: true,
  archiveBannerStyle: 'gradient', // 'gradient' | 'image' | 'minimal'
  archiveEyebrow: '',
  archiveTitle: 'All Fresh Items',
  archiveSubtitle: 'ready for fast delivery',
  archiveShowItemCount: true,
  archiveItemSingular: 'item',
  archiveItemPlural: 'items',
  archiveBannerImage: '',
  archiveBannerOverlayOpacity: 72,
  archiveShowThumb: true,
  archiveBannerBgStart: '',
  archiveBannerBgEnd: '',
  archiveBannerTextColor: '#FFFFFF',
  archiveEyebrowBgColor: '',
  archiveEyebrowTextColor: '',
  archiveBannerRadius: 28,
  archiveAllChipLabel: 'All Fresh',
  archiveShowCategoryChips: true,
  archiveChipStyle: 'pill', // 'pill' | 'card' | 'soft' | 'underline' | 'avatar'
  archiveChipShowImages: true,
  archiveChipShowArrows: true,
  archiveChipsSticky: false,
  archiveChipsStickyBg: '',
  archiveChipsStickyBottomRadius: 16,
  archiveChipAutoSubcategories: true,
  archiveChipShowBackButton: true,
  archiveChipBg: '#FFFFFF',
  archiveChipText: '',
  archiveChipBorder: '',
  archiveChipActiveBg: '',
  archiveChipActiveText: '#FFFFFF',
  archiveChipRadius: 999,
  archiveSidebarPosition: 'left', // 'left' | 'right' | 'hidden'
  archiveColumns: 4,
  archiveGridGap: 20,
  archiveProductsPerPage: 12,
  archiveCardStyle: 'theme-default', // 'theme-default' | 'default' | 'action-buttons' | 'editorial-overlay' | 'compact-dual'
  archiveShowSort: true,
  archiveDefaultSort: 'newest',
  archiveDefaultOrder: 'desc', // 'desc' | 'asc'
  archiveDefaultInStockOnly: false,
  archiveOnlyRootChips: true,
  archiveCardTitleSize: 14,
  archiveCardPriceSize: 15,
  archiveEmptyTitle: 'No matching pieces',
  archiveEmptySubtitle: 'Try adjusting your filters or searching with a different keyword.',

  // Single Product Page Copy & Versatile Customization
  productShowTrustStrip: true,
  productDeliveryBadge: 'Fast nationwide home delivery',
  productPurityBadge: '100% authentic & quality checked',
  productCodBadge: 'COD · bKash · Nagad · Card accepted',
  productBannerNote: '',
  productBannerBg: '',
  productBannerTextColor: '',
  productPagePreset: 'standard', // 'standard' | 'wide-gallery' | 'sticky-gallery'
  productGalleryPosition: 'left', // 'left' | 'right'
  productInfoBoxStyle: 'card', // 'card' | 'flat'
  productGalleryRadius: 28,
  productGalleryAspect: 'auto', // 'auto' | 'fixed'
  productShowBreadcrumb: true,
  productShowThumbnails: true,
  productThumbSize: 'md', // 'sm' | 'md' | 'lg'
  productShowEyebrow: true,
  productShowRating: true,
  productShowStockBadge: true,
  productTitleSize: 32,
  productPriceSize: 30,
  productPriceBoxBg: '#FFFCE0',
  productPriceBoxBorder: '',
  productPriceBoxRadius: 24,
  productPriceColor: '',
  productSaveBadgePrefix: 'Save',
  productShowInlinePerks: true,
  productPerk1: 'Farm-Direct Freshness',
  productPerk2: 'Zero Chemicals',
  productPerk3: 'Express Delivery',
  productAddToCartLabel: 'Add to Basket',
  productBuyNowLabel: 'Buy Now',
  productShowBuyNow: true,
  productShowWishlistBtn: true,
  productButtonRadius: 999,
  productAddBtnBg: '',
  productAddBtnText: '#FFFFFF',
  productBuyBtnBg: '#FFE134',
  productBuyBtnText: '',
  productShowDescription: true,
  productShowDeliverySummary: true,
  productDeliveryLine: '',
  productReturnLine: '',
  productPaymentLine: '',
  productShowShareBar: true,
  productShowSpecifications: true,
  productShowReviews: true,
  productShowStickyMobileBar: true,
  productShowRelated: true,
  productRelatedCardStyle: 'theme-default', // 'theme-default' | 'default' | 'action-buttons' | 'editorial-overlay' | 'compact-dual'
  productShowRecentlyViewed: true,

  // Cart Page Customization
  cartEyebrow: '',
  cartTitle: 'Shopping Cart',
  cartSubtitle: '',
  cartClearLabel: 'Clear Cart',
  cartShowFreeShipBar: true,
  cartFreeShipThreshold: '', // blank = auto from Store Settings → Shipping
  cartFreeShipUnlockedText: 'Awesome! You unlocked free delivery on this order.',
  cartEmptyTitle: 'Your cart is empty',
  cartEmptySubtitle: '',
  cartEmptyBtnLabel: 'Browse Products',

  // Auth Pages (Login & Register) Customization
  authTagline: '',
  authLoginSubtitle: 'Access your saved bag and order history.',
  authLoginImage: '',
  authRegisterBadge: 'Member Benefits',
  authRegisterTagline: '',
  authRegisterImage: '',

  // Hero Mode, Design & Styling
  showHero: true,
  heroMode: 'theme-default', // 'theme-default' | 'slider'
  heroVariant: 'split', // 'split' | 'centered' | 'editorial'
  heroSliderId: '',
  heroSliderAutoplaySec: 5,
  heroEyebrow: 'SUNLIT ORGANIC MARKET',
  heroEyebrowIcon: 'sun',
  heroEyebrowBgColor: '',
  heroEyebrowTextColor: '',
  heroBgStartColor: '',
  heroBgEndColor: '',
  heroRadius: 30,
  heroTitle: 'Naturally bright, pure goodness every single day.',
  heroTitleColor: '#FFFFFF',
  heroSubtitle:
    'Freshly sourced farm essentials packed with real flavor and zero chemicals — straight from trusted growers to your kitchen.',
  heroSubtitleColor: 'rgba(255,255,255,0.9)',
  heroPrimaryCta: 'Shop Fresh Now',
  heroPrimaryUrl: '/shop',
  heroPrimaryBgColor: '',
  heroPrimaryTextColor: '',
  heroSecondaryCta: 'Hot Combo Deals',
  heroSecondaryUrl: '/campaigns',
  heroSecondaryTextColor: '#FFFFFF',
  heroSecondaryBorderColor: 'rgba(255,255,255,0.6)',
  heroBadgeText: '100% Pure',
  heroBadgeIcon: 'sparkles',
  heroBadgeBgColor: '',
  heroBadgeTextColor: '',
  heroImageUrl:
    'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=1200&q=85',

  // Ticker Styling
  tickerIcon: 'leaf',
  tickerBgColor: '',
  tickerTextColor: '',
  tickerSpeedSec: 28,

  // Category Showcase
  catDesign: 'card', // 'card' | 'compact' | 'round'
  catLayout: 'grid', // 'grid' | 'one-row' | 'carousel'
  catEyebrow: 'Browse Market',
  catTitle: 'Shop by Category',
  catTitleColor: '',
  catSeeAllLabel: 'See All',
  catSeeAllUrl: '/shop',
  catColumns: 5,
  catLimit: 10,
  catCardBgColor: '#FFFFFF',
  catCardBorderColor: '',
  catCardRadius: 24,

  // Product Showcase (Daily Fresh Picks)
  showProductsSection: true,
  prodCardStyle: 'theme-default', // 'theme-default' | 'default' | 'action-buttons' | 'editorial-overlay' | 'compact-dual'
  prodEyebrow: 'Daily Harvest',
  prodEyebrowSize: 10,
  prodTitle: 'Fresh Picks For You',
  prodTitleSize: 30,
  prodTitleColor: '',
  prodCardTitleSize: 14,
  prodCardPriceSize: 15,
  prodShowTabs: true,
  prodTabBarBg: '#FFFFFF',
  prodTabActiveBg: '',
  prodTabActiveText: '#FFFFFF',
  prodTabText: '',
  prodFilterTabs: [
    { id: 'all', label: 'All Fresh', source: 'newest', order: 'desc', enabled: true },
    { id: 'featured', label: 'Top Picks', source: 'featured', order: 'desc', enabled: true },
    { id: 'value', label: 'Best Value', source: 'price_asc', order: 'asc', enabled: true },
    { id: 'popular', label: 'Popular', source: 'rating', order: 'desc', enabled: true },
  ],
  prodLimit: 8,
  prodColumns: 4,
  prodCtaLabel: 'Shop All Fresh Items',
  prodCtaUrl: '/shop',
  prodCtaBgColor: '',
  prodCtaTextColor: '#FFFFFF',

  // Campaigns Showcase
  showCampaignsSection: true,
  campLayout: 'two-rows', // 'one-row' | 'two-rows'
  campEyebrow: 'Limited Offers',
  campTitle: 'Active Campaigns & Deals',
  campTitleColor: '',
  campSeeAllLabel: 'View All Campaigns',
  campSeeAllUrl: '/campaigns',
  campColumns: 2,
  campLimit: 4,
  campShowCountdown: true,
  campCardRadius: 28,
  campCtaLabel: 'View Offer',

  // Section Toggles
  showTicker: true,
  showCategories: true,
  showPromoCards: true,
  showGuarantees: true,

  // Dual Promo Cards
  promoRadius: 28,
  promoLeftEyebrow: 'HONEY & GOLD EDIT',
  promoLeftTitle: 'Weekly Saver Bundles',
  promoLeftSub: 'Pick family combo packs and save more on daily pantry favorites.',
  promoLeftCta: 'Grab Combo',
  promoLeftUrl: '/campaigns',
  promoLeftBgImage: '',
  promoLeftOverlayOpacity: 75,
  promoLeftBgStart: '',
  promoLeftBgEnd: '',
  promoLeftTextColor: '',
  promoRightEyebrow: 'MEADOW FRESH',
  promoRightTitle: 'New Season Arrivals',
  promoRightSub: 'Freshly restocked pure essentials ready for fast delivery.',
  promoRightCta: 'Explore Now',
  promoRightUrl: '/shop?sort=newest',
  promoRightBgImage: '',
  promoRightOverlayOpacity: 75,
  promoRightBgStart: '',
  promoRightBgEnd: '',
  promoRightTextColor: '#FFFFFF',

  // Logo / Partner Showcase (above Guarantee Strip)
  showLogoShowcase: true,
  logoShowcaseStyle: 'marquee', // 'marquee' | 'grid' | 'carousel' | 'bordered'
  logoShowcaseEyebrow: 'Trusted By & Partners',
  logoShowcaseTitle: 'Featured Brands & Certifications',
  logoShowcaseTitleColor: '',
  logoShowcaseBg: '',
  logoShowcaseHeight: 40,
  logoShowcaseGrayscale: true,
  logoShowcaseSpeedSec: 26,
  logoShowcaseBorderWidth: 0,
  logoShowcaseBorderColor: '#D6E4C9',
  logoShowcaseBorderStyle: 'solid', // 'solid' | 'dashed' | 'dotted'
  logoShowcaseBorderRadius: 12,
  logoShowcaseItemPadding: 8,
  logoShowcaseItemBg: '',
  logoShowcaseItems: [
    { id: 'lg-1', name: 'Organic Certified', imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=240&q=70', link: '' },
    { id: 'lg-2', name: 'Farm Fresh Co.', imageUrl: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=240&q=70', link: '' },
    { id: 'lg-3', name: 'Pure Honey Lab', imageUrl: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=240&q=70', link: '' },
    { id: 'lg-4', name: 'Green Harvest', imageUrl: 'https://images.unsplash.com/photo-1550989460-0adf9ea622e2?auto=format&fit=crop&w=240&q=70', link: '' },
    { id: 'lg-5', name: 'Natural Kitchen', imageUrl: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=240&q=70', link: '' },
  ],

  // 4-Pillar Guarantees
  guaranteeCardBg: '#FFFFFF',
  guaranteeCardBorderColor: '',
  guaranteeCardRadius: 16,
  guaranteeIconBg: '',
  guaranteeIconColor: '',
  guaranteeItems: [
    { id: 'g1', icon: 'check-circle', title: 'Farm Fresh Daily', desc: 'Zero artificial additives' },
    { id: 'g2', icon: 'truck', title: 'Fast Home Delivery', desc: 'All 64 districts covered' },
    { id: 'g3', icon: 'package-check', title: 'Sealed Packaging', desc: 'Hygienic food-grade jars' },
    { id: 'g4', icon: 'shield', title: 'Cash on Delivery', desc: 'Pay safely at doorstep' },
  ],
};

export const HARVEST_COLOR_PRESETS = [
  {
    id: 'mango-berry',
    name: 'Mango Berry Harvest',
    desc: 'Vibrant emerald, tropical teal, mango amber & berry coral gradients',
    primaryColor: '#059669',
    secondaryColor: '#0D9488',
    accentColor: '#F59E0B',
    coralColor: '#F43F5E',
    canvasColor: '#FFFDF8',
    tintColor: '#ECFDF5',
    inkColor: '#1E1B2E',
    mutedColor: '#5B566E',
    lineColor: '#E6E2DC',
  },
  {
    id: 'berry-citrus',
    name: 'Berry Citrus Smoothie',
    desc: 'Playful organic smoothie palette: raspberry, tangerine & golden lemon',
    primaryColor: '#DB2777',
    secondaryColor: '#F97316',
    accentColor: '#EAB308',
    coralColor: '#10B981',
    canvasColor: '#FFFCF9',
    tintColor: '#FFF1F2',
    inkColor: '#231624',
    mutedColor: '#665466',
    lineColor: '#EFE0E6',
  },
];

export const DEFAULT_HARVEST_CONFIG = {
  presetId: 'mango-berry',
  primaryColor: '#059669',
  secondaryColor: '#0D9488',
  accentColor: '#F59E0B',
  coralColor: '#F43F5E',
  canvasColor: '#FFFDF8',
  tintColor: '#ECFDF5',
  inkColor: '#1E1B2E',
  mutedColor: '#5B566E',
  lineColor: '#E6E2DC',

  announcementText: 'COLORFUL ORGANIC HARVEST · FREE DELIVERY OVER ৳1,500 · CASH ON DELIVERY NATIONWIDE',
  hotlineText: '+880 1700-000000',
  heroEyebrow: 'FRESH & VIBRANT ORGANIC',
  heroTitle: 'Pure harvest bursting with color, flavor & life.',
  heroSubtitle:
    'Hand-picked organic staples, raw honey, cold-pressed oils & vibrant family combos — crafted naturally with zero chemicals.',
  heroPrimaryCta: 'Shop Harvest',
  heroPrimaryUrl: '/shop',
  heroSecondaryCta: 'Combo Bundles',
  heroSecondaryUrl: '/campaigns',
  heroImageUrl:
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=85',

  showCategories: true,
  showPromoTrio: true,
  showBenefits: true,
};

export const ROSE_COLOR_PRESETS = [
  {
    id: 'dusty-rose',
    name: 'Dusty Rose Editorial (Default)',
    desc: 'Warm porcelain ivory #FAF8F6, dusty rose #BA566F & espresso ink #272023',
    primaryColor: '#BA566F',
    primaryDarkColor: '#9C4258',
    tintColor: '#F9F0F2',
    canvasColor: '#FAF8F6',
    inkColor: '#272023',
    mutedColor: '#5C4F54',
    lineColor: '#E8E0E3',
  },
  {
    id: 'champagne-mauve',
    name: 'Champagne & Mauve',
    desc: 'Soft blush porcelain paired with refined antique mauve accents',
    primaryColor: '#9B596F',
    primaryDarkColor: '#7D4155',
    tintColor: '#F6EEF1',
    canvasColor: '#FBF9F7',
    inkColor: '#261D21',
    mutedColor: '#66575D',
    lineColor: '#E5DCE0',
  },
  {
    id: 'terracotta-ivory',
    name: 'Warm Terracotta Ivory',
    desc: 'Sun-baked clay accent over clean warm alabaster boutique canvas',
    primaryColor: '#B8624B',
    primaryDarkColor: '#964B37',
    tintColor: '#FBF0EC',
    canvasColor: '#FAF8F5',
    inkColor: '#261F1C',
    mutedColor: '#655650',
    lineColor: '#E8DFDA',
  },
  {
    id: 'velvet-plum',
    name: 'Velvet Plum Luxe',
    desc: 'Evening-wear plum editorial palette for jewelry & luxury gifting',
    primaryColor: '#7C3E66',
    primaryDarkColor: '#5E2B4C',
    tintColor: '#F4ECF1',
    canvasColor: '#FAF8FA',
    inkColor: '#231A20',
    mutedColor: '#5E4E58',
    lineColor: '#E4DAE0',
  },
];

export const DEFAULT_ROSE_CONFIG = {
  presetId: 'dusty-rose',
  primaryColor: '#BA566F',
  primaryDarkColor: '#9C4258',
  tintColor: '#F9F0F2',
  canvasColor: '#FAF8F6',
  inkColor: '#272023',
  mutedColor: '#5C4F54',
  lineColor: '#E8E0E3',
  surfaceColor: '#FFFFFF',
  hotlineText: '+880 1700-000000',
  announcementText: 'Free delivery over ৳2,500 · Cash on Delivery nationwide · Code ROSE10',
  headingFont: 'serif', // 'serif' | 'sans'

  // Global Typography & Components
  globalBodyFont: 'DM Sans',
  globalHeadingFont: 'Lora',
  globalBodySize: 15,
  globalBodyWeight: '400',
  globalBodyLineHeight: 1.6,
  globalBodyColor: '',
  globalContainerMaxWidth: 1280,
  globalLinkColor: '',
  globalLinkHoverColor: '',
  globalBtnPrimaryBg: '',
  globalBtnPrimaryHoverBg: '',
  globalBtnPrimaryText: '#FFFFFF',
  globalBtnPrimaryRadius: 999,
  globalBtnPrimaryFontSize: 13,
  globalBtnPrimaryFontWeight: '600',
  globalBtnSecondaryBg: '',
  globalBtnSecondaryText: '',
  globalBtnSecondaryBorder: '',
  globalBtnSecondaryRadius: 999,
  globalCardBg: '',
  globalCardBorderColor: '',
  globalCardBorderWidth: 1,
  globalCardRadius: 16,
  globalCardShadow: 'soft',
  globalInputBg: '',
  globalInputText: '',
  globalInputBorderColor: '',
  globalInputFocusBorderColor: '',
  globalInputRadius: 12,
  globalInputFontSize: 14,
  globalBadgeBg: '',
  globalBadgeText: '',
  globalBadgeRadius: 999,
  globalBadgeFontSize: 11,
  globalTypography: {
    h1: { fontFamily: '', fontSize: '', fontWeight: '', lineHeight: '', letterSpacing: '', color: '' },
    h2: { fontFamily: '', fontSize: '', fontWeight: '', lineHeight: '', letterSpacing: '', color: '' },
    h3: { fontFamily: '', fontSize: '', fontWeight: '', lineHeight: '', letterSpacing: '', color: '' },
    h4: { fontFamily: '', fontSize: '', fontWeight: '', lineHeight: '', letterSpacing: '', color: '' },
    p: { fontFamily: '', fontSize: '', fontWeight: '', lineHeight: '', letterSpacing: '', color: '' },
  },

  // Header & Announcement Bar
  showAnnouncementBar: true,
  announcementBgColor: '#272023',
  announcementTextColor: '#FAF8F6',
  announcementIcon: 'Sparkles',
  announcementIconColor: '#F9F0F2',
  headerBehavior: 'sticky', // 'regular' | 'sticky' | 'semi-sticky'
  headerStyle: 'default', // 'default' | 'classic-bar' (nakfulhouse-style gradient bar)
  headerBgColor: '#FAF8F6',
  headerBgEndColor: '',
  headerBorderColor: '#E8E0E3',
  headerNavTextColor: '#5C4F54',
  headerNavHoverColor: '#BA566F',
  headerIconBgColor: '',
  headerIconColor: '',
  headerNavSource: 'default', // 'default' | custom menu group location
  headerSubmenuBg: '#FFFFFF',
  headerSubmenuTextColor: '#272023',
  headerSubmenuHoverBg: '#F9F0F2',
  headerSubmenuBorderColor: '#E8E0E3',
  headerSubmenuRadius: 14,
  headerSearchIconColor: '#272023',
  headerShowWishlist: true,
  headerWishlistIconColor: '#272023',
  headerWishlistBadgeBg: '#BA566F',
  headerAccountShowPhoto: true,
  headerBagLabel: 'Bag',
  headerBagShowLabel: true,
  headerBagBg: '#BA566F',
  headerBagHoverBg: '#9C4258',
  headerBagTextColor: '#FFFFFF',
  headerBagBorderColor: '',
  headerBagBadgeBg: '#272023',
  headerBagBadgeText: '#FFFFFF',
  headerBagAction: 'mini-cart', // 'mini-cart' | 'default-cart'
  headerShowLanguageSwitcher: true,

  // Mobile Hamburger Drawer
  mobileDrawerBg: '#FAF8F6',
  mobileDrawerTextColor: '#272023',
  mobileDrawerBorderColor: '#E8E0E3',
  mobileDrawerHoverBg: '#F9F0F2',
  mobileDrawerTitle: '',

  // Mini Cart Drawer
  miniCartHeaderBg: '#FAF8F6',
  miniCartHeaderTextColor: '#272023',
  miniCartBodyBg: '#FFFFFF',
  miniCartAccentColor: '#BA566F',
  miniCartShowFreeShipBar: true,

  // Footer
  footerBgColor: '#272023',
  footerBgEndColor: '#1A1316',
  footerTextColor: '#FAF8F6',
  footerHeadingColor: '#FFFFFF',
  footerMutedColor: '#CFC5C9',
  footerLinkHoverColor: '#E89AB0',
  footerBorderColor: 'rgba(250,248,246,0.15)',
  footerColumnsCount: 4, // 2 | 3 | 4
  footerBottomAlign: 'between', // 'left' | 'center' | 'right' | 'between'
  footerBottomLeftText: '',
  footerBottomRightText: 'Fast Delivery Across Bangladesh',
  footerColumns: [
    {
      id: 'col-1',
      type: 'brand',
      title: '',
      useSiteLogo: true,
      logoUrl: '',
      logoMaxHeight: 40,
      description: 'Curated essentials and modern living collections delivered swiftly across Bangladesh.',
      hotline: '+880 1700-000000',
      email: '',
      address: '',
      socialLinks: { facebook: '', instagram: '', whatsapp: '', youtube: '', tiktok: '' },
    },
    {
      id: 'col-2',
      type: 'menu',
      title: 'Explore',
      menuLocation: 'FOOTER_QUICK',
      links: [
        { label: 'Shop All Products', url: '/shop' },
        { label: 'Offers & Campaigns', url: '/campaigns' },
        { label: 'Saved Wishlist', url: '/wishlist' },
        { label: 'Track Your Order', url: '/track-order' },
      ],
    },
    {
      id: 'col-3',
      type: 'menu',
      title: 'Account',
      menuLocation: 'CUSTOM',
      links: [
        { label: 'My Account', url: '/account' },
        { label: 'Sign In', url: '/login' },
        { label: 'Create Account', url: '/register' },
      ],
    },
    {
      id: 'col-4',
      type: 'payments',
      title: 'Payments & Delivery',
      description: 'Cash on Delivery nationwide & verified online checkout via bKash, Nagad, and SSLCommerz.',
      methods: ['cod', 'bkash', 'nagad', 'visa', 'mastercard'],
      customBadges: [],
    },
  ],

  // Homepage
  homeHeroMode: 'slider', // 'slider' | 'editorial'
  homeHeroSliderId: '',
  homeHeroEditorialVariant: 'split', // 'split' | 'centered' | 'fullbleed'
  homeHeroEyebrow: 'Season Edit · 2026',
  homeHeroTitle: 'Timeless elegance for everyday living.',
  homeHeroSubtitle: 'Thoughtfully curated fashion, beauty, and home essentials delivered across Bangladesh.',
  homeHeroCtaText: 'Explore Collection',
  homeHeroCtaUrl: '/shop',
  homeHeroImageUrl: '',
  homeHeroOverlayColor: '#272023',
  homeHeroOverlayOpacity: 45,

  homeShowCampaigns: true,
  homeCampaignsTitle: 'Live Campaigns',
  homeCampaignsViewAllLabel: 'View All Offers',
  homeCampaignsShowViewAll: true,
  homeCampaignsLayout: 'single-row', // 'single-row' | 'two-row'

  homeShowCategories: true,
  homeCategoriesTitle: 'Best Categories',
  homeCategoriesViewAllLabel: 'View All',
  homeCategoriesShowViewAll: true,
  homeCategoriesDesign: 'card', // 'card' | 'small' | 'round'
  homeCategoriesLayout: 'carousel', // 'carousel' | 'grid-1row' | 'grid-wrap'

  homeShowDualPromos: false,
  homeDualPromos: [
    {
      id: 'dp-1',
      eyebrow: 'New Season',
      title: 'Curated Favorites',
      subtitle: 'Handpicked editorial pieces.',
      ctaText: 'Shop Now',
      ctaUrl: '/shop',
      imageUrl: '',
      overlayColor: '#272023',
      overlayOpacity: 45,
    },
    {
      id: 'dp-2',
      eyebrow: 'Limited Offer',
      title: 'Signature Bundles',
      subtitle: 'Save more on curated sets.',
      ctaText: 'View Offers',
      ctaUrl: '/campaigns',
      imageUrl: '',
      overlayColor: '#9C4258',
      overlayOpacity: 50,
    },
  ],

  homeShowProducts: true,
  homeProductsTitle: 'For You',
  homeProductsSeeAllLabel: 'See All Product',
  homeProductsLimit: 8,
  homeProductsSort: 'newest',
  homeProductsCardStyle: 'theme-default',
  homeProductsColsDesktop: 4,
  homeProductsColsMobile: 2,
  homeProductsShowFilterTabs: false,
  homeProductsOutOfStock: 'inherit', // 'inherit' | 'hide' | 'show'

  homeShowLogoShowcase: false,
  homeLogoShowcaseTitle: 'Featured Brands',
  homeLogoShowcaseStyle: 'auto-slide', // 'auto-slide' | 'grid'
  homeLogoShowcaseBorderWidth: 1,
  homeLogoShowcaseBorderColor: '#E8E0E3',
  homeLogoShowcaseRadius: 12,
  homeLogoShowcaseItems: [],

  homeShowGuaranteeStrip: false,
  homeGuaranteeItems: [
    { id: 'g-1', icon: 'Truck', title: 'Fast Nationwide Delivery', subtitle: '24–72 hours across 64 districts', url: '' },
    { id: 'g-2', icon: 'ShieldCheck', title: '100% Authentic', subtitle: 'Verified quality guaranteed', url: '' },
    { id: 'g-3', icon: 'RotateCcw', title: 'Easy Exchange', subtitle: 'Hassle-free 7-day returns', url: '' },
    { id: 'g-4', icon: 'Headphones', title: 'Dedicated Support', subtitle: 'Friendly daily assistance', url: '' },
  ],

  // Archive / Shop Page
  archiveEyebrow: '',
  archiveTitle: '',
  archiveSubtitle: '',
  archiveBannerStyle: 'overlay', // 'overlay' | 'minimal' | 'split' | 'centered'
  archiveDefaultSort: 'newest',
  archiveDefaultSortDir: 'desc',
  archiveShowSortDropdown: true,
  archiveSortPosition: 'after-banner', // 'after-banner' | 'inside-banner'
  archiveShowCategoryChips: true,
  archiveChipsDesign: 'pill', // 'pill' | 'card' | 'soft' | 'underline' | 'avatar'
  archiveChipsSticky: false,
  archiveChipsStickyBottomRadius: 16,
  archiveShowFilterSidebar: true,
  archiveProductCardStyle: 'theme-default',
  archiveGridColsDesktop: 4,
  archiveGridColsMobile: 2,
  archiveGridGap: 20,
  archiveOutOfStock: 'inherit', // 'inherit' | 'hide' | 'show'

  // Single Product Page
  productGalleryAspect: 'auto', // 'auto' | 'fixed'
  productEnableLightbox: true,
  productShowSku: true,
  productShowShortDesc: true,
  productShowShareBar: true,
  productShowDeliverySummary: true,
  productDeliveryLine1: '',
  productDeliveryLine2: '',
  productDeliveryLine3: '',
  productShowStickyMobileBar: true,

  // Cart & Auth Pages
  cartEyebrow: '',
  cartTitle: 'Shopping Bag',
  cartSubtitle: '',
  cartClearLabel: 'Clear Bag',
  cartShowFreeShipBar: true,
  cartFreeShipUnlockedText: '',
  cartEmptyTitle: 'Your bag is empty',
  cartEmptySubtitle: '',
  cartEmptyBtnLabel: 'Explore Collection',
  authLoginTitle: '',
  authLoginSubtitle: '',
  authLoginImage: '',
  authRegisterTitle: '',
  authRegisterSubtitle: '',
  authRegisterImage: '',
};

export const MEGABAZAAR_COLOR_PRESETS = [
  {
    id: 'crimson-flash',
    name: 'Crimson Flash (Default)',
    desc: 'High-energy Shopee/Daraz coral-orange #EE4D2D & amber lightning deals',
    primaryColor: '#EE4D2D',
    primaryDarkColor: '#C83B1F',
    accentColor: '#F59E0B',
    canvasColor: '#F5F5F5',
    tintColor: '#FFF1EE',
    inkColor: '#1F2937',
    mutedColor: '#6B7280',
    lineColor: '#E5E7EB',
  },
  {
    id: 'sunset-coral',
    name: 'Sunset Ruby Deals',
    desc: 'Bold ruby-red mega sale energy with warm gold highlights',
    primaryColor: '#E11D48',
    primaryDarkColor: '#BE123C',
    accentColor: '#FBBF24',
    canvasColor: '#F4F4F6',
    tintColor: '#FFF1F2',
    inkColor: '#18181B',
    mutedColor: '#6B7280',
    lineColor: '#E4E4E7',
  },
  {
    id: 'electric-amber',
    name: 'Electric Amber Mart',
    desc: 'Bright tiger-orange retail energy suited for daily flash bundles',
    primaryColor: '#EA580C',
    primaryDarkColor: '#C2410C',
    accentColor: '#0EA5E9',
    canvasColor: '#F5F5F5',
    tintColor: '#FFF7ED',
    inkColor: '#1F2937',
    mutedColor: '#6B7280',
    lineColor: '#E5E7EB',
  },
];

export const TECHMALL_COLOR_PRESETS = [
  {
    id: 'cyber-cobalt',
    name: 'Cyber Cobalt (Default)',
    desc: 'Deep slate #0F172A with cobalt blue #2563EB & neon cyan #06B6D4',
    primaryColor: '#2563EB',
    primaryDarkColor: '#1D4ED8',
    accentColor: '#06B6D4',
    darkColor: '#0F172A',
    canvasColor: '#F1F5F9',
    tintColor: '#EFF6FF',
    inkColor: '#0F172A',
    mutedColor: '#475569',
    lineColor: '#CBD5E1',
  },
  {
    id: 'emerald-matrix',
    name: 'Emerald Matrix Lab',
    desc: 'Obsidian carbon paired with precision emerald & teal telemetry accents',
    primaryColor: '#059669',
    primaryDarkColor: '#047857',
    accentColor: '#14B8A6',
    darkColor: '#06120E',
    canvasColor: '#F0F5F3',
    tintColor: '#ECFDF5',
    inkColor: '#06120E',
    mutedColor: '#475569',
    lineColor: '#CBD5D1',
  },
  {
    id: 'violet-quantum',
    name: 'Violet Quantum Pro',
    desc: 'High-contrast midnight navy with electric violet & sky highlights',
    primaryColor: '#7C3AED',
    primaryDarkColor: '#6D28D9',
    accentColor: '#38BDF8',
    darkColor: '#0C0A1F',
    canvasColor: '#F3F2F8',
    tintColor: '#F5F3FF',
    inkColor: '#0C0A1F',
    mutedColor: '#4B5563',
    lineColor: '#D4D0E5',
  },
];

export const VELVETMART_COLOR_PRESETS = [
  {
    id: 'royal-prime',
    name: 'Royal Indigo & Gold (Default)',
    desc: 'Flagship department store indigo #3730A3 with warm amber gold #D97706',
    primaryColor: '#3730A3',
    primaryDarkColor: '#312E81',
    accentColor: '#D97706',
    secondaryColor: '#6366F1',
    canvasColor: '#F8F9FC',
    tintColor: '#EEF2FF',
    inkColor: '#18181B',
    mutedColor: '#52525B',
    lineColor: '#E4E4E7',
  },
  {
    id: 'emerald-prime',
    name: 'Emerald Reserve & Gold',
    desc: 'Elevated forest-emerald department club with antique gold badges',
    primaryColor: '#065F46',
    primaryDarkColor: '#064E3B',
    accentColor: '#D97706',
    secondaryColor: '#10B981',
    canvasColor: '#F6F9F8',
    tintColor: '#ECFDF5',
    inkColor: '#141B18',
    mutedColor: '#525B57',
    lineColor: '#DCE3E0',
  },
  {
    id: 'burgundy-prime',
    name: 'Burgundy Club & Champagne',
    desc: 'Rich heritage wine-red department store with brushed amber accents',
    primaryColor: '#881337',
    primaryDarkColor: '#4C0519',
    accentColor: '#B45309',
    secondaryColor: '#E11D48',
    canvasColor: '#FAF8F9',
    tintColor: '#FFF1F2',
    inkColor: '#1C1618',
    mutedColor: '#5C5054',
    lineColor: '#E6DCE0',
  },
];

export const DEFAULT_MEGABAZAAR_CONFIG = {
  presetId: 'crimson-flash',
  primaryColor: '#EE4D2D',
  primaryDarkColor: '#C83B1F',
  accentColor: '#F59E0B',
  canvasColor: '#F5F5F5',
  tintColor: '#FFF1EE',
  inkColor: '#1F2937',
  mutedColor: '#6B7280',
  lineColor: '#E5E7EB',
  hotlineText: '+880 1700-000000',
  searchPlaceholder: 'Search MegaBazaar for flash deals, brands, electronics & fashion...',
  announcementText: 'MEGA FLASH SALE LIVE NOW · UP TO 60% OFF · FREE SHIPPING VOUCHERS',
  heroTitle: 'Mega Flash Deals Every Hour',
  heroSubtitle: 'Lowest prices guaranteed with nationwide Cash on Delivery & instant vouchers.',
  heroImageUrl:
    'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1300&q=80',
};

export const DEFAULT_TECHMALL_CONFIG = {
  presetId: 'cyber-cobalt',
  primaryColor: '#2563EB',
  primaryDarkColor: '#1D4ED8',
  accentColor: '#06B6D4',
  darkColor: '#0F172A',
  canvasColor: '#F1F5F9',
  tintColor: '#EFF6FF',
  inkColor: '#0F172A',
  mutedColor: '#475569',
  lineColor: '#CBD5E1',
  hotlineText: '+880 1700-000000',
  searchPlaceholder: 'Search laptops, audio gear, smart watches, accessories, SKUs...',
  announcementText: 'OFFICIAL WARRANTY · SAME-DAY DHAKA DISPATCH · 0% EMI ON SELECT GEAR',
  heroEyebrow: 'NEXTECH FLAGSHIP DROP',
  heroTitle: 'Precision gear engineered for modern life.',
  heroSubtitle: 'Verified authentic electronics, gadgets, and everyday essentials with official warranty.',
  heroImageUrl:
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1300&q=80',
};

export const DEFAULT_VELVETMART_CONFIG = {
  presetId: 'royal-prime',
  primaryColor: '#3730A3',
  primaryDarkColor: '#312E81',
  accentColor: '#D97706',
  secondaryColor: '#6366F1',
  canvasColor: '#F8F9FC',
  tintColor: '#EEF2FF',
  inkColor: '#18181B',
  mutedColor: '#52525B',
  lineColor: '#E4E4E7',
  hotlineText: '+880 1700-000000',
  searchPlaceholder: 'Search curated departments, home, fashion, tech & Prime picks...',
  announcementText: 'VELVETMART PRIME · FREE EXPRESS DELIVERY OVER ৳1,800 · 5% MEMBER CASHBACK',
  heroEyebrow: 'PRIME DEPARTMENT STORE',
  heroTitle: 'Everything you love, curated in one elevated mall.',
  heroSubtitle: 'Shop verified sellers across every department with effortless returns and Prime member perks.',
  heroImageUrl:
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1300&q=80',
};

export const CIRCUITPRO_COLOR_PRESETS = [
  {
    id: 'electro-yellow',
    name: 'Electro Classic Yellow (Default)',
    desc: 'Iconic WordPress Electro look — crisp white #FFFFFF, yellow #FED700 & charcoal #333E48',
    primaryColor: '#FED700',
    primaryDarkColor: '#E5C200',
    voltColor: '#0062BD',
    obsidianColor: '#333E48',
    canvasColor: '#FFFFFF',
    tintColor: '#FFFBEB',
    inkColor: '#333E48',
    mutedColor: '#76808A',
    lineColor: '#EAEAEA',
  },
  {
    id: 'electro-cobalt',
    name: 'Electro Studio Blue',
    desc: 'Bright white retail storefront with vibrant cobalt blue accents',
    primaryColor: '#0062BD',
    primaryDarkColor: '#004E98',
    voltColor: '#FED700',
    obsidianColor: '#263238',
    canvasColor: '#FFFFFF',
    tintColor: '#EFF6FF',
    inkColor: '#263238',
    mutedColor: '#6B7280',
    lineColor: '#E5E7EB',
  },
  {
    id: 'electro-orange',
    name: 'Electro Pulse Orange',
    desc: 'Daylight electronics catalog with energetic warm orange highlights',
    primaryColor: '#FF7A00',
    primaryDarkColor: '#E56A00',
    voltColor: '#0062BD',
    obsidianColor: '#2C343A',
    canvasColor: '#FFFFFF',
    tintColor: '#FFF7ED',
    inkColor: '#2C343A',
    mutedColor: '#6B7280',
    lineColor: '#EAEAEA',
  },
];

export const DEFAULT_CIRCUITPRO_CONFIG = {
  presetId: 'electro-yellow',
  primaryColor: '#FED700',
  primaryDarkColor: '#E5C200',
  voltColor: '#0062BD',
  obsidianColor: '#333E48',
  canvasColor: '#FFFFFF',
  tintColor: '#FFFBEB',
  inkColor: '#333E48',
  mutedColor: '#76808A',
  lineColor: '#EAEAEA',
  hotlineText: '+880 1700-000000',
  announcementText: 'Welcome to Worldwide Electronics Store · Free Shipping on Orders Over ৳3,000',
  searchPlaceholder: 'Search for Products...',
  heroEyebrow: 'THE NEW STANDARD',
  heroTitle: 'Under favorable smartwatches & tech',
  heroSubtitle:
    'Discover authentic laptops, smartphones, headphones & smart home gear with official warranty and fast nationwide delivery.',
  heroImageUrl:
    'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=1200&q=85',
};

export const KASA_COLOR_PRESETS = [
  {
    id: 'travertine-terracotta',
    name: 'Travertine & Terracotta (Default)',
    desc: 'Warm stone linen #F7F3ED, kiln terracotta #B85D3B, olive sage #5F6F5E & walnut bark',
    primaryColor: '#B85D3B',
    primaryDarkColor: '#984729',
    sageColor: '#5F6F5E',
    brassColor: '#C49B63',
    timberColor: '#231F1B',
    canvasColor: '#F7F3ED',
    surfaceColor: '#FFFDF9',
    inkColor: '#2A241E',
    mutedColor: '#766A5E',
    lineColor: '#E5DDD2',
  },
  {
    id: 'nordic-sage',
    name: 'Nordic Sage & Limestone',
    desc: 'Calm Scandinavian moss green with bleached oak and limestone surfaces',
    primaryColor: '#4F6D5A',
    primaryDarkColor: '#3C5445',
    sageColor: '#7B8F7E',
    brassColor: '#B99768',
    timberColor: '#1E2420',
    canvasColor: '#F4F3EF',
    surfaceColor: '#FCFBF8',
    inkColor: '#222823',
    mutedColor: '#69726A',
    lineColor: '#E0DED7',
  },
  {
    id: 'walnut-brass',
    name: 'Smoked Walnut & Brass',
    desc: 'Rich architectural amber-brass accents paired with warm alabaster plaster',
    primaryColor: '#A6723A',
    primaryDarkColor: '#875A2A',
    sageColor: '#5C5B4D',
    brassColor: '#C9A26B',
    timberColor: '#1E1813',
    canvasColor: '#F6F1EA',
    surfaceColor: '#FFFDF9',
    inkColor: '#261F18',
    mutedColor: '#736557',
    lineColor: '#E3D9CC',
  },
];

export const DEFAULT_KASA_CONFIG = {
  presetId: 'travertine-terracotta',
  primaryColor: '#B85D3B',
  primaryDarkColor: '#984729',
  sageColor: '#5F6F5E',
  brassColor: '#C49B63',
  timberColor: '#231F1B',
  canvasColor: '#F7F3ED',
  surfaceColor: '#FFFDF9',
  inkColor: '#2A241E',
  mutedColor: '#766A5E',
  lineColor: '#E5DDD2',
  hotlineText: '+880 1700-000000',
  announcementText: 'Complimentary White-Glove Assembly Inside Dhaka · 5-Year Structural Warranty · Code KASA10',
  heroEyebrow: 'AUTUMN / WINTER COLLECTION · NO. 04',
  heroTitle: 'Timeless form for quiet living.',
  heroSubtitle:
    'Heirloom solid timber furniture, kiln-fired ceramics, and tactile natural linens — thoughtfully crafted to warm every corner of your home.',
  heroImageUrl:
    'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1400&q=85',
  hotspotImageUrl:
    'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=85',
};

export const FOLIO_COLOR_PRESETS = [
  {
    id: 'oxford-parchment',
    name: 'Oxford Forest & Parchment (Default)',
    desc: 'Cream rag paper #FBF9F4, bookcloth forest #1E3F35, wax-seal burgundy #9B2C2C & gold foil',
    primaryColor: '#1E3F35',
    primaryDarkColor: '#142B24',
    ribbonColor: '#9B2C2C',
    goldColor: '#B8863B',
    canvasColor: '#FBF9F4',
    surfaceColor: '#FFFFFF',
    inkColor: '#1C2321',
    mutedColor: '#666B66',
    lineColor: '#DFD9CC',
  },
  {
    id: 'bodleian-navy',
    name: 'Bodleian Navy & Ochre',
    desc: 'Classic academic navy clothbound cover with warm parchment and ochre bookmark',
    primaryColor: '#1B2D45',
    primaryDarkColor: '#121E2F',
    ribbonColor: '#A1462F',
    goldColor: '#C59A4B',
    canvasColor: '#FAF8F3',
    surfaceColor: '#FFFFFF',
    inkColor: '#19212B',
    mutedColor: '#616A73',
    lineColor: '#DDD7C9',
  },
  {
    id: 'plum-edition',
    name: 'Penguin Plum & Ivory',
    desc: 'Vintage paperback plum spine with crisp ivory leaves and brushed brass rule',
    primaryColor: '#4A2545',
    primaryDarkColor: '#341831',
    ribbonColor: '#9B2C2C',
    goldColor: '#C2934A',
    canvasColor: '#FCF9F5',
    surfaceColor: '#FFFFFF',
    inkColor: '#241A22',
    mutedColor: '#6D626B',
    lineColor: '#E3DAD1',
  },
];

export const DEFAULT_FOLIO_CONFIG = {
  presetId: 'oxford-parchment',
  primaryColor: '#1E3F35',
  primaryDarkColor: '#142B24',
  ribbonColor: '#9B2C2C',
  goldColor: '#B8863B',
  canvasColor: '#FBF9F4',
  surfaceColor: '#FFFFFF',
  inkColor: '#1C2321',
  mutedColor: '#666B66',
  lineColor: '#DFD9CC',
  hotlineText: '+880 1700-000000',
  announcementText: 'Complimentary Brass Bookmark With Every Order · Free Gift Wrapping · Code FOLIO10',
  heroEyebrow: 'EX LIBRIS · CURATED BOOKSHOP & PAPER GOODS',
  heroTitle: 'Stories worth keeping on every shelf.',
  heroSubtitle:
    'Discover clothbound editions, thought-provoking non-fiction, fountain-pen friendly notebooks, and desk instruments chosen by avid readers.',
  stationeryImageUrl:
    'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=1200&q=85',
};

export const DEFAULT_THEME_ASSIGNMENTS = {
  default: 'beauty',
  marketplace: 'marketplace',
  megabazaar: 'marketplace',
  techmall: 'marketplace',
  velvetmart: 'marketplace',
  circuitpro: 'electronics',
  kasa: 'home',
  folio: 'books',
  fashion: 'fashion',
  organic: 'organic',
  mint: 'beauty',
  citrus: 'organic',
  harvest: 'organic',
};

export const DEFAULT_SITE_THEME_CONFIG = {
  activeTheme: 'default', // 'default' | 'marketplace' | 'megabazaar' | 'techmall' | 'velvetmart' | 'circuitpro' | 'kasa' | 'folio' | 'fashion' | 'organic' | 'mint' | 'citrus' | 'harvest'
  default: DEFAULT_ROSE_CONFIG,
  marketplace: DEFAULT_MARKETPLACE_CONFIG,
  megabazaar: DEFAULT_MEGABAZAAR_CONFIG,
  techmall: DEFAULT_TECHMALL_CONFIG,
  velvetmart: DEFAULT_VELVETMART_CONFIG,
  circuitpro: DEFAULT_CIRCUITPRO_CONFIG,
  kasa: DEFAULT_KASA_CONFIG,
  folio: DEFAULT_FOLIO_CONFIG,
  fashion: DEFAULT_FASHION_CONFIG,
  organic: DEFAULT_ORGANIC_CONFIG,
  mint: DEFAULT_MINT_CONFIG,
  citrus: DEFAULT_CITRUS_CONFIG,
  harvest: DEFAULT_HARVEST_CONFIG,
  themeCategories: DEFAULT_THEME_CATEGORIES,
  themeAssignments: DEFAULT_THEME_ASSIGNMENTS,
};

export function mergeSiteThemeConfig(remote) {
  if (!remote || typeof remote !== 'object') return DEFAULT_SITE_THEME_CONFIG;
  const def = remote.default || {};
  const mp = remote.marketplace || {};
  const mb = remote.megabazaar || {};
  const tm = remote.techmall || {};
  const vm = remote.velvetmart || {};
  const cp = remote.circuitpro || {};
  const ks = remote.kasa || {};
  const fl = remote.folio || {};
  const fsh = remote.fashion || {};
  const org = remote.organic || {};
  const mnt = remote.mint || {};
  const ctr = remote.citrus || {};
  const hrv = remote.harvest || {};
  const cats =
    Array.isArray(remote.themeCategories) && remote.themeCategories.length > 0
      ? remote.themeCategories
      : DEFAULT_THEME_CATEGORIES;
  const validThemes = [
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
  ];
  const active = validThemes.includes(remote.activeTheme) ? remote.activeTheme : 'default';
  return {
    activeTheme: active,
    default: {
      ...DEFAULT_ROSE_CONFIG,
      ...def,
      globalTypography: {
        ...DEFAULT_ROSE_CONFIG.globalTypography,
        ...(def.globalTypography || {}),
      },
      footerColumns:
        Array.isArray(def.footerColumns) && def.footerColumns.length > 0
          ? def.footerColumns
          : DEFAULT_ROSE_CONFIG.footerColumns,
      homeDualPromos:
        Array.isArray(def.homeDualPromos) && def.homeDualPromos.length >= 2
          ? def.homeDualPromos
          : DEFAULT_ROSE_CONFIG.homeDualPromos,
      homeGuaranteeItems:
        Array.isArray(def.homeGuaranteeItems) && def.homeGuaranteeItems.length > 0
          ? def.homeGuaranteeItems
          : DEFAULT_ROSE_CONFIG.homeGuaranteeItems,
      homeLogoShowcaseItems: Array.isArray(def.homeLogoShowcaseItems)
        ? def.homeLogoShowcaseItems
        : [],
    },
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
    megabazaar: {
      ...DEFAULT_MEGABAZAAR_CONFIG,
      ...mb,
    },
    techmall: {
      ...DEFAULT_TECHMALL_CONFIG,
      ...tm,
    },
    velvetmart: {
      ...DEFAULT_VELVETMART_CONFIG,
      ...vm,
    },
    circuitpro: {
      ...DEFAULT_CIRCUITPRO_CONFIG,
      ...cp,
    },
    kasa: {
      ...DEFAULT_KASA_CONFIG,
      ...ks,
    },
    folio: {
      ...DEFAULT_FOLIO_CONFIG,
      ...fl,
    },
    fashion: {
      ...DEFAULT_FASHION_CONFIG,
      ...fsh,
      lookbookCards:
        Array.isArray(fsh.lookbookCards) && fsh.lookbookCards.length >= 2
          ? fsh.lookbookCards
          : DEFAULT_FASHION_CONFIG.lookbookCards,
    },
    organic: {
      ...DEFAULT_ORGANIC_CONFIG,
      ...org,
      promoBanners:
        Array.isArray(org.promoBanners) && org.promoBanners.length >= 2
          ? org.promoBanners
          : DEFAULT_ORGANIC_CONFIG.promoBanners,
    },
    mint: {
      ...DEFAULT_MINT_CONFIG,
      ...mnt,
    },
    citrus: {
      ...DEFAULT_CITRUS_CONFIG,
      ...ctr,
    },
    harvest: {
      ...DEFAULT_HARVEST_CONFIG,
      ...hrv,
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
