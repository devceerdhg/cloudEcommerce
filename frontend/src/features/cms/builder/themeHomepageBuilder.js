import {
  DEFAULT_CIRCUITPRO_CONFIG,
  DEFAULT_CITRUS_CONFIG,
  DEFAULT_ROSE_CONFIG,
  DEFAULT_FASHION_CONFIG,
  DEFAULT_FOLIO_CONFIG,
  DEFAULT_HARVEST_CONFIG,
  DEFAULT_KASA_CONFIG,
  DEFAULT_MARKETPLACE_CONFIG,
  DEFAULT_MEGABAZAAR_CONFIG,
  DEFAULT_MINT_CONFIG,
  DEFAULT_ORGANIC_CONFIG,
  DEFAULT_TECHMALL_CONFIG,
  DEFAULT_VELVETMART_CONFIG,
} from '../../../utils/siteThemeDefaults';
import { createId } from './builderSchema';

export const THEME_HOMEPAGE_OPTIONS = [
  { id: 'default', label: 'Rose Editorial', accent: '#BA566F' },
  { id: 'organic', label: 'Pure Harvest (Organic)', accent: '#1B4332' },
  { id: 'mint', label: 'Botanica Mint', accent: '#1C5B47' },
  { id: 'citrus', label: 'Citrus Meadow', accent: '#5F9C3F' },
  { id: 'harvest', label: 'Mango Berry', accent: '#059669' },
  { id: 'fashion', label: 'Atelier Fashion', accent: '#141414' },
  { id: 'kasa', label: 'KASA Atelier (Home Decor)', accent: '#B85D3B' },
  { id: 'folio', label: 'Folio & Quill (Books)', accent: '#1E3F35' },
  { id: 'circuitpro', label: 'CircuitPro Electro', accent: '#FED700' },
  { id: 'marketplace', label: 'Marketplace Pro', accent: '#EA580C' },
  { id: 'megabazaar', label: 'MegaBazaar', accent: '#EE4D2D' },
  { id: 'techmall', label: 'NexTech Mall', accent: '#2563EB' },
  { id: 'velvetmart', label: 'VelvetMart', accent: '#3730A3' },
];

export function getThemeLabel(themeId) {
  return THEME_HOMEPAGE_OPTIONS.find((t) => t.id === themeId)?.label || 'Rose Editorial';
}

function resolveThemeProfile(themeId, siteThemeConfig = {}) {
  const safe = siteThemeConfig || {};
  switch (themeId) {
    case 'organic': {
      const cfg = { ...DEFAULT_ORGANIC_CONFIG, ...(safe.organic || {}) };
      const banners =
        Array.isArray(cfg.promoBanners) && cfg.promoBanners.length >= 2
          ? cfg.promoBanners
          : DEFAULT_ORGANIC_CONFIG.promoBanners;
      return {
        themeId,
        heroStyle: 'dark-split',
        heroBg: cfg.primaryColor || '#1B4332',
        heroText: '#FFFFFF',
        heroMuted: 'rgba(255,255,255,0.85)',
        eyebrowBg: 'rgba(255,255,255,0.1)',
        eyebrowBorder: 'rgba(252,211,77,0.4)',
        eyebrowColor: '#FDE68A',
        primary: cfg.primaryColor || '#1B4332',
        primaryText: '#FFFFFF',
        accent: cfg.accentColor || '#D97706',
        canvas: cfg.canvasColor || '#FAF8F3',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#EEF5F0',
        line: cfg.lineColor || '#E2E6DE',
        ink: cfg.inkColor || '#1B2A22',
        muted: cfg.mutedColor || '#56675D',
        headingFont: 'Playfair Display',
        bodyFont: 'Plus Jakarta Sans',
        eyebrow: cfg.heroEyebrow || DEFAULT_ORGANIC_CONFIG.heroEyebrow,
        heroTitle: cfg.heroTitle || DEFAULT_ORGANIC_CONFIG.heroTitle,
        heroSubtitle: cfg.heroSubtitle || DEFAULT_ORGANIC_CONFIG.heroSubtitle,
        heroPrimaryCta: cfg.heroPrimaryCta || 'Shop Pure Foods',
        heroPrimaryUrl: cfg.heroPrimaryUrl || '/shop',
        heroSecondaryCta: cfg.heroSecondaryCta || 'View Offers & Combos',
        heroSecondaryUrl: cfg.heroSecondaryUrl || '/campaigns',
        heroChecks: ['Zero Preservatives', 'Hygienic Sealed Jars', 'Cash on Delivery'],
        heroImage: cfg.heroImageUrl || DEFAULT_ORGANIC_CONFIG.heroImageUrl,
        trustItems: [
          { icon: 'ShieldCheck', title: '100% Authentic', desc: 'Direct farm sourcing' },
          { icon: 'FlaskConical', title: 'Lab Tested', desc: 'Checked for purity' },
          { icon: 'Truck', title: 'Fast Delivery', desc: 'All 64 districts' },
          { icon: 'PackageCheck', title: 'Cash on Delivery', desc: 'Pay after checking' },
        ],
        categoryEyebrow: 'Browse Pantry',
        categoryTitle: 'Shop by Category',
        categorySkin: 'square',
        categoryCols: 5,
        categoryLimit: 8,
        productsEyebrow: 'Fresh & Authentic',
        productsTitle: 'All-Time Pure Favorites',
        productsTabs: [
          { label: 'All Pure Foods', filter: 'NEWEST', category: '' },
          { label: 'Best Sellers', filter: 'FEATURED', category: '' },
          { label: 'New Harvest', filter: 'NEWEST', category: '' },
          { label: 'Best Value', filter: 'PRICE_LOW', category: '' },
        ],
        productsCta: 'Explore All Pure Products',
        promos: banners.slice(0, 2).map((b, idx) => ({
          eyebrow: b.eyebrow,
          title: b.title,
          subtitle: b.subtitle,
          cta: b.ctaText || 'Shop Now',
          url: b.linkUrl || '/campaigns',
          image: b.imageUrl,
          overlay:
            idx === 0
              ? 'linear-gradient(180deg, rgba(27,67,50,0.18) 0%, rgba(18,46,34,0.9) 100%)'
              : 'linear-gradient(180deg, rgba(124,45,18,0.16) 0%, rgba(42,33,23,0.9) 100%)',
          ctaColor: '#FCD34D',
        })),
        story: {
          eyebrow: cfg.storyEyebrow || DEFAULT_ORGANIC_CONFIG.storyEyebrow,
          title: cfg.storyTitle || DEFAULT_ORGANIC_CONFIG.storyTitle,
          body: cfg.storyBody || DEFAULT_ORGANIC_CONFIG.storyBody,
          cta: cfg.storyCta || DEFAULT_ORGANIC_CONFIG.storyCta,
          url: cfg.storyUrl || '/shop',
          image: cfg.storyImageUrl || DEFAULT_ORGANIC_CONFIG.storyImageUrl,
        },
      };
    }

    case 'mint': {
      const cfg = { ...DEFAULT_MINT_CONFIG, ...(safe.mint || {}) };
      return {
        themeId,
        heroStyle: 'dark-split',
        heroBg: cfg.primaryColor || '#1C5B47',
        heroText: '#FFFFFF',
        heroMuted: 'rgba(255,255,255,0.85)',
        eyebrowBg: 'rgba(255,255,255,0.12)',
        eyebrowBorder: 'rgba(220,238,230,0.45)',
        eyebrowColor: '#DCEEE6',
        primary: cfg.primaryColor || '#1C5B47',
        primaryText: '#FFFFFF',
        accent: '#4C9A80',
        canvas: cfg.canvasColor || '#F1F7F4',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#DCEEE6',
        line: '#CFE2D8',
        ink: cfg.inkColor || '#132A22',
        muted: '#48635A',
        headingFont: 'Cormorant Garamond',
        bodyFont: 'Plus Jakarta Sans',
        eyebrow: cfg.heroEyebrow || 'FRESH EDIT · 2026',
        heroTitle: cfg.heroTitle || 'Calm, everyday essentials bathed in fresh minimalism.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Thoughtfully curated pieces designed for clean aesthetics, lasting quality, and effortless comfort.',
        heroPrimaryCta: 'Explore Fresh Edit',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Active Offers',
        heroSecondaryUrl: '/campaigns',
        heroChecks: ['Clean Sourcing', 'Fast Dispatch', 'Cash on Delivery'],
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=1200&q=85',
        trustItems: [
          { icon: 'Leaf', title: 'Clean Ingredients', desc: 'Gentle & thoughtfully selected' },
          { icon: 'Truck', title: 'Fast Dispatch', desc: 'Same-day packing in Dhaka' },
          { icon: 'PackageCheck', title: 'Cash on Delivery', desc: 'Nationwide doorstep service' },
          { icon: 'RefreshCw', title: '7-Day Easy Return', desc: 'Hassle-free exchange promise' },
        ],
        categoryEyebrow: 'Curated Departments',
        categoryTitle: 'Browse by Ritual',
        categorySkin: 'square',
        categoryCols: 5,
        categoryLimit: 8,
        productsEyebrow: 'Fresh Selection',
        productsTitle: 'Botanica Favorites',
        productsTabs: [
          { label: 'All Arrivals', filter: 'NEWEST', category: '' },
          { label: 'Best Sellers', filter: 'FEATURED', category: '' },
          { label: 'Top Rated', filter: 'TOP_RATED', category: '' },
          { label: 'Best Value', filter: 'PRICE_LOW', category: '' },
        ],
        productsCta: 'Explore Fresh Collection',
        promos: [
          {
            eyebrow: 'BOTANICAL CARE',
            title: 'Daily Hydration & Glow Rituals',
            subtitle: 'Refresh your morning routine with calming essentials.',
            cta: 'Shop Skincare',
            url: '/shop',
            image:
              'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(19,42,34,0.12) 0%, rgba(19,42,34,0.88) 100%)',
            ctaColor: '#A7F3D0',
          },
          {
            eyebrow: 'CURATED SETS',
            title: 'Minimal Gift Boxes & Bundles',
            subtitle: 'Thoughtful combinations wrapped with botanical elegance.',
            cta: 'View Bundles',
            url: '/campaigns',
            image:
              'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(28,91,71,0.15) 0%, rgba(19,42,34,0.88) 100%)',
            ctaColor: '#A7F3D0',
          },
        ],
        story: {
          eyebrow: 'BOTANICA PROMISE',
          title: 'Minimal rituals built around calm everyday quality.',
          body: 'Every item in our curated collection is carefully verified and dispatched in clean, protective packaging across all 64 districts.',
          cta: 'Browse Collection',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=1100&q=80',
        },
      };
    }

    case 'citrus': {
      const cfg = { ...DEFAULT_CITRUS_CONFIG, ...(safe.citrus || {}) };
      return {
        themeId,
        heroStyle: 'dark-split',
        heroBg: '#2C4A1E',
        heroText: '#FFFFFF',
        heroMuted: 'rgba(255,255,255,0.88)',
        eyebrowBg: 'rgba(245,189,30,0.18)',
        eyebrowBorder: 'rgba(245,189,30,0.45)',
        eyebrowColor: '#FFE134',
        primary: cfg.primaryColor || '#5F9C3F',
        primaryText: '#FFFFFF',
        accent: '#F5BD1E',
        canvas: cfg.canvasColor || '#FAFBF2',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#EFF5E8',
        line: '#DCE5CE',
        ink: cfg.inkColor || '#1F3314',
        muted: '#4E6342',
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'Plus Jakarta Sans',
        eyebrow: cfg.heroEyebrow || 'SUNLIT ORGANIC MARKET',
        heroTitle: cfg.heroTitle || 'Naturally bright, pure goodness every single day.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Freshly sourced farm essentials packed with real flavor and zero chemicals — straight from trusted growers to your kitchen.',
        heroPrimaryCta: cfg.heroPrimaryCta || 'Shop Fresh Now',
        heroPrimaryUrl: cfg.heroPrimaryUrl || '/shop',
        heroSecondaryCta: cfg.heroSecondaryCta || 'Hot Combo Deals',
        heroSecondaryUrl: cfg.heroSecondaryUrl || '/campaigns',
        heroChecks: ['Sun-Ripened Purity', 'Fresh Batch Sealed', 'Cash on Delivery'],
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=1200&q=85',
        trustItems: [
          { icon: 'Sun', title: 'Sun-Ripened Purity', desc: 'Zero artificial additives' },
          { icon: 'FlaskConical', title: 'Fresh Batch Sealed', desc: 'Locked-in natural aroma' },
          { icon: 'PackageCheck', title: 'COD Nationwide', desc: 'Pay after receiving' },
          { icon: 'Truck', title: 'Express Dispatch', desc: 'Fast Dhaka delivery' },
        ],
        categoryEyebrow: 'Meadow Fresh',
        categoryTitle: 'Fresh Categories',
        categorySkin: 'square',
        categoryCols: 5,
        categoryLimit: 8,
        productsEyebrow: 'Bright & Pure',
        productsTitle: 'Citrus Picks & Bestsellers',
        productsTabs: [
          { label: 'All Picks', filter: 'NEWEST', category: '' },
          { label: 'Best Sellers', filter: 'FEATURED', category: '' },
          { label: 'Best Value', filter: 'PRICE_LOW', category: '' },
        ],
        productsCta: 'Shop All Fresh Picks',
        promos: [
          {
            eyebrow: cfg.promoLeftEyebrow || 'HONEY & GOLD EDIT',
            title: cfg.promoLeftTitle || 'Weekly Saver Bundles',
            subtitle:
              cfg.promoLeftSub || 'Pick family combo packs and save more on daily pantry favorites.',
            cta: 'Grab Bundle',
            url: cfg.promoLeftUrl || '/campaigns',
            image:
              'https://images.unsplash.com/photo-1589733955941-5eeaf752f6dd?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(44,74,30,0.16) 0%, rgba(31,51,20,0.9) 100%)',
            ctaColor: '#FFE134',
          },
          {
            eyebrow: cfg.promoRightEyebrow || 'MEADOW FRESH',
            title: cfg.promoRightTitle || 'New Season Arrivals',
            subtitle:
              cfg.promoRightSub || 'Freshly restocked pure essentials ready for fast delivery.',
            cta: 'Shop New',
            url: cfg.promoRightUrl || '/shop?sort=newest',
            image:
              'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(95,156,63,0.16) 0%, rgba(31,51,20,0.9) 100%)',
            ctaColor: '#FFE134',
          },
        ],
        story: {
          eyebrow: 'FARM TO TABLE',
          title: 'Bright natural flavor with zero shortcuts.',
          body: 'We partner directly with local growers and pack every order fresh so your family gets genuine taste and trusted nutrition.',
          cta: 'Explore Meadow Market',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1100&q=80',
        },
      };
    }

    case 'harvest': {
      const cfg = { ...DEFAULT_HARVEST_CONFIG, ...(safe.harvest || {}) };
      return {
        themeId,
        heroStyle: 'dark-split',
        heroBg: '#065F46',
        heroText: '#FFFFFF',
        heroMuted: 'rgba(255,255,255,0.88)',
        eyebrowBg: 'rgba(245,158,11,0.2)',
        eyebrowBorder: 'rgba(252,211,77,0.45)',
        eyebrowColor: '#FDE68A',
        primary: cfg.primaryColor || '#059669',
        primaryText: '#FFFFFF',
        accent: cfg.coralColor || '#F43F5E',
        canvas: cfg.canvasColor || '#FFFDF8',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#ECFDF5',
        line: '#D8EBE2',
        ink: cfg.inkColor || '#1E1B2E',
        muted: cfg.mutedColor || '#5B566E',
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'Plus Jakarta Sans',
        eyebrow: cfg.heroEyebrow || 'FRESH & VIBRANT ORGANIC',
        heroTitle: cfg.heroTitle || 'Pure harvest bursting with color, flavor & life.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Hand-picked organic staples, raw honey, cold-pressed oils & vibrant family combos — crafted naturally with zero chemicals.',
        heroPrimaryCta: cfg.heroPrimaryCta || 'Shop Harvest',
        heroPrimaryUrl: cfg.heroPrimaryUrl || '/shop',
        heroSecondaryCta: cfg.heroSecondaryCta || 'Combo Bundles',
        heroSecondaryUrl: cfg.heroSecondaryUrl || '/campaigns',
        heroChecks: ['Zero Chemicals', 'Vibrant Family Combos', 'Cash on Delivery'],
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=85',
        trustItems: [
          { icon: 'Leaf', title: 'Zero Chemicals', desc: '100% honest natural source' },
          { icon: 'Gift', title: 'Combo Savings', desc: 'Up to 25% off family packs' },
          { icon: 'PackageCheck', title: 'Cash on Delivery', desc: 'Safe doorstep checkout' },
          { icon: 'Truck', title: 'Fast Delivery', desc: 'All 64 districts' },
        ],
        categoryEyebrow: 'Browse Harvest',
        categoryTitle: 'Explore Harvest Categories',
        categorySkin: 'square',
        categoryCols: 5,
        categoryLimit: 8,
        productsEyebrow: 'Fresh Drops',
        productsTitle: 'Vibrant Bestsellers',
        productsTabs: [
          { label: 'All Harvest', filter: 'NEWEST', category: '' },
          { label: 'Best Sellers', filter: 'FEATURED', category: '' },
          { label: 'Best Value', filter: 'PRICE_LOW', category: '' },
        ],
        productsCta: 'Shop All Harvest Items',
        promos: [
          {
            eyebrow: 'MANGO & BERRY EDIT',
            title: 'Seasonal Fruit & Honey Packs',
            subtitle: 'Hand-selected vibrant boxes packed fresh every week.',
            cta: 'Shop Harvest',
            url: '/shop',
            image:
              'https://images.unsplash.com/photo-1490818387583-1baba5e638af?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(244,63,94,0.16) 0%, rgba(30,27,46,0.9) 100%)',
            ctaColor: '#FCD34D',
          },
          {
            eyebrow: 'SUPERFOOD COMBOS',
            title: 'Cold-Pressed Oils & Dry Fruits',
            subtitle: 'Nutrient-rich staples built for healthy daily meals.',
            cta: 'View Combos',
            url: '/campaigns',
            image:
              'https://images.unsplash.com/photo-1511690743698-d9d85f2fbf38?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(5,150,105,0.16) 0%, rgba(6,78,59,0.92) 100%)',
            ctaColor: '#FCD34D',
          },
        ],
        story: {
          eyebrow: 'HONEST HARVEST',
          title: 'Colorful organic goodness packed straight from source.',
          body: 'We curate vibrant, lab-checked staples and family combos delivered safely across Bangladesh with Cash on Delivery.',
          cta: 'Browse Harvest Store',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1100&q=80',
        },
      };
    }

    case 'fashion': {
      const cfg = { ...DEFAULT_FASHION_CONFIG, ...(safe.fashion || {}) };
      return {
        themeId,
        heroStyle: 'dark-split',
        heroBg: '#141414',
        heroText: '#FFFFFF',
        heroMuted: 'rgba(255,255,255,0.82)',
        eyebrowBg: 'rgba(255,255,255,0.08)',
        eyebrowBorder: 'rgba(255,255,255,0.28)',
        eyebrowColor: '#E8DEC8',
        primary: '#141414',
        primaryText: '#FFFFFF',
        accent: '#A88B68',
        canvas: cfg.canvasColor || '#FAF8F5',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#F3EDE4',
        line: '#E6DFD5',
        ink: cfg.inkColor || '#141414',
        muted: '#66615B',
        headingFont: 'Playfair Display',
        bodyFont: 'Plus Jakarta Sans',
        eyebrow: cfg.heroEyebrow || 'ATELIER EDIT · 2026',
        heroTitle: cfg.heroTitle || 'Timeless silhouettes for modern living.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Discover curated seasonal collections crafted for everyday poise, festive occasions, and effortless elegance.',
        heroPrimaryCta: 'Shop Collection',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Lookbook Offers',
        heroSecondaryUrl: '/campaigns',
        heroChecks: ['Tailored Quality', '7-Day Size Exchange', 'Gift-Ready Packing'],
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1400&q=85',
        trustItems: [
          { icon: 'Crown', title: 'Tailored Quality', desc: 'Inspected finishing & fabric' },
          { icon: 'RefreshCw', title: 'Easy Size Exchange', desc: 'Hassle-free 7-day policy' },
          { icon: 'PackageCheck', title: 'COD Available', desc: 'Nationwide doorstep delivery' },
          { icon: 'Gift', title: 'Gift-Ready Packing', desc: 'Signature atelier wrapping' },
        ],
        categoryEyebrow: 'Departments',
        categoryTitle: 'Shop by Department',
        categorySkin: 'overlay',
        categoryCols: 4,
        categoryLimit: 8,
        productsEyebrow: 'Season Edit',
        productsTitle: 'Editorial Picks',
        productsTabs: [
          { label: 'All Pieces', filter: 'NEWEST', category: '' },
          { label: 'Best Sellers', filter: 'FEATURED', category: '' },
          { label: 'Top Rated', filter: 'TOP_RATED', category: '' },
        ],
        productsCta: 'Explore Full Collection',
        promos: [
          {
            eyebrow: 'SEASONAL LOOKBOOK',
            title: 'Refined Everyday Wardrobe',
            subtitle: 'Versatile cuts made for effortless transitions.',
            cta: 'Explore Edit',
            url: '/shop',
            image:
              'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(20,20,20,0.14) 0%, rgba(20,20,20,0.88) 100%)',
            ctaColor: '#E8DEC8',
          },
          {
            eyebrow: 'OCCASION EDIT',
            title: 'Festive & Evening Statements',
            subtitle: 'Elevated textures crafted to stand apart.',
            cta: 'Shop Occasion',
            url: '/campaigns',
            image:
              'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(20,20,20,0.14) 0%, rgba(20,20,20,0.88) 100%)',
            ctaColor: '#E8DEC8',
          },
        ],
        story: {
          eyebrow: 'THE ATELIER STORY',
          title: 'Designed for poise, crafted to outlast trends.',
          body: 'Each piece is thoughtfully selected for fabric integrity, clean tailoring, and timeless styling delivered right to your door.',
          cta: 'View All Collections',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1100&q=80',
        },
      };
    }

    case 'kasa': {
      const cfg = { ...DEFAULT_KASA_CONFIG, ...(safe.kasa || {}) };
      return {
        themeId,
        heroStyle: 'dark-split',
        heroBg: '#231F1B',
        heroText: '#FAF7F2',
        heroMuted: 'rgba(250,247,242,0.82)',
        eyebrowBg: 'rgba(184,93,59,0.2)',
        eyebrowBorder: 'rgba(196,155,99,0.45)',
        eyebrowColor: '#E5C697',
        primary: cfg.primaryColor || '#B85D3B',
        primaryText: '#FFFFFF',
        accent: '#C49B63',
        canvas: cfg.canvasColor || '#F7F3ED',
        surface: '#FFFFFF',
        tint: '#EFE8DF',
        line: '#E2D8CB',
        ink: cfg.inkColor || '#2A241E',
        muted: '#6C6055',
        headingFont: 'Cormorant Garamond',
        bodyFont: 'Plus Jakarta Sans',
        eyebrow: cfg.heroEyebrow || 'AUTUMN / WINTER COLLECTION · NO. 04',
        heroTitle: cfg.heroTitle || 'Timeless form for quiet living.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Heirloom solid timber furniture, kiln-fired ceramics, and tactile natural linens — thoughtfully crafted to warm every corner of your home.',
        heroPrimaryCta: 'Explore Collection',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Seasonal Sets',
        heroSecondaryUrl: '/campaigns',
        heroChecks: ['Artisan Crafted', 'Safe Fragile Delivery', 'Cash on Delivery'],
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1400&q=85',
        trustItems: [
          { icon: 'Compass', title: 'Artisan Crafted', desc: 'Solid timber & natural stone' },
          { icon: 'ShieldCheck', title: 'Careful Packaging', desc: 'Damage-free fragile transit' },
          { icon: 'PackageCheck', title: 'COD & Online Pay', desc: 'Flexible checkout options' },
          { icon: 'Sparkles', title: 'Styling Guidance', desc: 'Dedicated interior care team' },
        ],
        categoryEyebrow: 'By Space',
        categoryTitle: 'Shop by Room',
        categorySkin: 'overlay',
        categoryCols: 4,
        categoryLimit: 8,
        productsEyebrow: 'Signature Objects',
        productsTitle: 'Atelier Highlights',
        productsTabs: [
          { label: 'All Objects', filter: 'NEWEST', category: '' },
          { label: 'Featured', filter: 'FEATURED', category: '' },
          { label: 'Top Rated', filter: 'TOP_RATED', category: '' },
        ],
        productsCta: 'Explore All Objects',
        promos: [
          {
            eyebrow: 'LIVING ROOM',
            title: 'Sculptural Chairs & Side Tables',
            subtitle: 'Warm travertine tones paired with brushed brass accents.',
            cta: 'Shop Living',
            url: '/shop',
            image:
              'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(35,31,27,0.12) 0%, rgba(35,31,27,0.88) 100%)',
            ctaColor: '#E5C697',
          },
          {
            eyebrow: 'TABLE & CERAMICS',
            title: 'Kiln-Fired Vessels & Linens',
            subtitle: 'Tactile objects that turn daily rituals into calm moments.',
            cta: 'Shop Decor',
            url: '/shop?sort=newest',
            image:
              'https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(35,31,27,0.12) 0%, rgba(35,31,27,0.88) 100%)',
            ctaColor: '#E5C697',
          },
        ],
        story: {
          eyebrow: 'KASA PHILOSOPHY',
          title: 'Warm natural materials shaped for slow, quiet homes.',
          body: 'Inspired by Scandinavian restraint and Japanese warmth, every piece is finished to age gracefully in your living space.',
          cta: 'Browse Atelier Catalog',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1100&q=80',
        },
      };
    }

    case 'folio': {
      const cfg = { ...DEFAULT_FOLIO_CONFIG, ...(safe.folio || {}) };
      return {
        themeId,
        heroStyle: 'dark-split',
        heroBg: '#142B24',
        heroText: '#FBF9F4',
        heroMuted: 'rgba(251,249,244,0.84)',
        eyebrowBg: 'rgba(184,134,59,0.2)',
        eyebrowBorder: 'rgba(184,134,59,0.5)',
        eyebrowColor: '#E8CC92',
        primary: cfg.primaryColor || '#1E3F35',
        primaryText: '#FFFFFF',
        accent: '#B8863B',
        canvas: cfg.canvasColor || '#FBF9F4',
        surface: '#FFFFFF',
        tint: '#F2EFE6',
        line: '#E3DEC9',
        ink: cfg.inkColor || '#1C2321',
        muted: '#575E5B',
        headingFont: 'Playfair Display',
        bodyFont: 'Plus Jakarta Sans',
        eyebrow: cfg.heroEyebrow || 'EX LIBRIS · CURATED BOOKSHOP & PAPER GOODS',
        heroTitle: cfg.heroTitle || 'Stories worth keeping on every shelf.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Discover clothbound editions, thought-provoking non-fiction, fountain-pen friendly notebooks, and desk instruments chosen by avid readers.',
        heroPrimaryCta: 'Browse Bookshop',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Curated Bundles',
        heroSecondaryUrl: '/campaigns',
        heroChecks: ['100% Authentic Print', 'Free Bookmark Included', 'Cash on Delivery'],
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1400&q=85',
        trustItems: [
          { icon: 'BookOpen', title: '100% Authentic Print', desc: 'Crisp binding & archival paper' },
          { icon: 'Gift', title: 'Gift-Wrapped Dispatch', desc: 'Ribboned kraft parcel option' },
          { icon: 'PackageCheck', title: 'Cash on Delivery', desc: 'Across all 64 districts' },
          { icon: 'Bookmark', title: 'Free Bookmark', desc: 'Included with every book order' },
        ],
        categoryEyebrow: 'By Shelf',
        categoryTitle: 'Browse the Stacks',
        categorySkin: 'square',
        categoryCols: 5,
        categoryLimit: 8,
        productsEyebrow: 'Reading Room',
        productsTitle: 'Librarian Picks',
        productsTabs: [
          { label: 'All Titles', filter: 'NEWEST', category: '' },
          { label: 'Staff Picks', filter: 'FEATURED', category: '' },
          { label: 'Top Rated', filter: 'TOP_RATED', category: '' },
        ],
        productsCta: 'Browse Full Library',
        promos: [
          {
            eyebrow: 'LITERARY EDITIONS',
            title: 'Modern Classics & Non-Fiction',
            subtitle: 'Enduring voices selected by our reading room editors.',
            cta: 'Explore Books',
            url: '/shop',
            image:
              'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(20,43,36,0.16) 0%, rgba(20,43,36,0.92) 100%)',
            ctaColor: '#E8CC92',
          },
          {
            eyebrow: 'DESK & PAPER',
            title: 'Archival Journals & Fine Pens',
            subtitle: 'Ruled, dotted, and blank notebooks made for daily reflection.',
            cta: 'Shop Stationery',
            url: '/shop?sort=newest',
            image:
              'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(155,44,44,0.14) 0%, rgba(28,35,33,0.9) 100%)',
            ctaColor: '#E8CC92',
          },
        ],
        story: {
          eyebrow: 'EX LIBRIS PROMISE',
          title: 'Thoughtful books & fine stationery for lasting desks.',
          body: 'Every title is inspected, carefully wrapped in protective kraft paper, and accompanied by our complimentary bookmark.',
          cta: 'Open the Catalog',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1100&q=80',
        },
      };
    }

    case 'circuitpro': {
      const cfg = { ...DEFAULT_CIRCUITPRO_CONFIG, ...(safe.circuitpro || {}) };
      return {
        themeId,
        heroStyle: 'light-split',
        heroBg: '#F4F4F4',
        heroText: '#333E48',
        heroMuted: '#5C6670',
        eyebrowBg: '#FED700',
        eyebrowBorder: '#FED700',
        eyebrowColor: '#333E48',
        primary: '#FED700',
        primaryText: '#333E48',
        accent: '#0062BD',
        canvas: '#FFFFFF',
        surface: '#FFFFFF',
        tint: '#F5F5F5',
        line: '#E5E5E5',
        ink: '#333E48',
        muted: '#6B7280',
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'Plus Jakarta Sans',
        eyebrow: cfg.heroEyebrow || 'THE NEW STANDARD',
        heroTitle: cfg.heroTitle || 'Under favorable smartwatches & tech',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Discover authentic laptops, smartphones, headphones & smart home gear with official warranty and fast nationwide delivery.',
        heroPrimaryCta: 'Start Buying',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Flash Deals',
        heroSecondaryUrl: '/campaigns',
        heroChecks: ['Official Warranty', 'Same-Day Dhaka Dispatch', 'Cash on Delivery'],
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=1200&q=85',
        trustItems: [
          { icon: 'BadgeCheck', title: 'Official Warranty', desc: '100% sealed authentic gear' },
          { icon: 'Truck', title: 'Fast Delivery', desc: 'Same-day dispatch in Dhaka' },
          { icon: 'RefreshCw', title: 'Easy Returns', desc: '7-day replacement guarantee' },
          { icon: 'Headphones', title: 'Tech Support', desc: 'Dedicated specialist helpdesk' },
        ],
        categoryEyebrow: 'Electro Departments',
        categoryTitle: 'Top Tech Categories',
        categorySkin: 'square',
        categoryCols: 5,
        categoryLimit: 8,
        productsEyebrow: 'Hot Hardware',
        productsTitle: 'Featured & Best Sellers',
        productsTabs: [
          { label: 'Featured', filter: 'FEATURED', category: '' },
          { label: 'New Arrivals', filter: 'NEWEST', category: '' },
          { label: 'Top Rated', filter: 'TOP_RATED', category: '' },
        ],
        productsCta: 'Shop All Electronics',
        promos: [
          {
            eyebrow: 'AUDIO & WEARABLES',
            title: 'Catch Big Deals on Headphones',
            subtitle: 'Active noise cancelling headsets & wireless buds.',
            cta: 'Shop Audio',
            url: '/shop',
            image:
              'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(51,62,72,0.18) 0%, rgba(15,23,42,0.9) 100%)',
            ctaColor: '#FED700',
          },
          {
            eyebrow: 'SMART DEVICES',
            title: 'Flagship Gadgets & Accessories',
            subtitle: 'High-speed chargers, hubs, watches & everyday tech.',
            cta: 'View Deals',
            url: '/campaigns',
            image:
              'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(0,98,189,0.2) 0%, rgba(15,23,42,0.92) 100%)',
            ctaColor: '#FED700',
          },
        ],
        story: {
          eyebrow: 'ELECTRO ASSURANCE',
          title: 'Genuine hardware backed by sealed warranty.',
          body: 'Every gadget ships verified, sealed, and supported by our specialist team with Cash on Delivery nationwide.',
          cta: 'Browse All Tech',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1100&q=80',
        },
      };
    }

    case 'marketplace':
    case 'megabazaar':
    case 'techmall':
    case 'velvetmart': {
      const map = {
        marketplace: {
          cfg: { ...DEFAULT_MARKETPLACE_CONFIG, ...(safe.marketplace || {}) },
          heroBg: '#0F172A',
          primary: safe.marketplace?.primaryColor || '#EA580C',
          accent: '#EA580C',
          canvas: '#F3F4F6',
          tint: '#FFF7ED',
          line: '#E2E8F0',
          ink: '#0F172A',
          muted: '#64748B',
          headingFont: 'Plus Jakarta Sans',
          eyebrow: 'MEGA MARKETPLACE',
          title: safe.marketplace?.flashDealsTitle || 'Flash Deals & Mega Offers',
          sub:
            safe.marketplace?.flashDealsSubtitle ||
            'Unbeatable everyday prices across electronics, fashion, home & essentials with Cash on Delivery.',
          img:
            safe.marketplace?.sidePromos?.[0]?.imageUrl ||
            'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1300&q=80',
          p1: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
          p2: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1000&q=80',
        },
        megabazaar: {
          cfg: { ...DEFAULT_MEGABAZAAR_CONFIG, ...(safe.megabazaar || {}) },
          heroBg: '#C83B1F',
          primary: safe.megabazaar?.primaryColor || '#EE4D2D',
          accent: '#F59E0B',
          canvas: '#F5F5F5',
          tint: '#FFF1EE',
          line: '#E5E7EB',
          ink: '#1F2937',
          muted: '#6B7280',
          headingFont: 'Plus Jakarta Sans',
          eyebrow: 'MEGABAZAAR FLASH HUB',
          title: safe.megabazaar?.heroTitle || 'Mega Flash Deals Every Hour',
          sub:
            safe.megabazaar?.heroSubtitle ||
            'Lowest prices guaranteed with nationwide Cash on Delivery & instant vouchers.',
          img:
            safe.megabazaar?.heroImageUrl ||
            'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1300&q=80',
          p1: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=1000&q=80',
          p2: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=80',
        },
        techmall: {
          cfg: { ...DEFAULT_TECHMALL_CONFIG, ...(safe.techmall || {}) },
          heroBg: '#0F172A',
          primary: safe.techmall?.primaryColor || '#2563EB',
          accent: '#06B6D4',
          canvas: '#F1F5F9',
          tint: '#EFF6FF',
          line: '#CBD5E1',
          ink: '#0F172A',
          muted: '#475569',
          headingFont: 'Plus Jakarta Sans',
          eyebrow: safe.techmall?.heroEyebrow || 'NEXTECH FLAGSHIP DROP',
          title: safe.techmall?.heroTitle || 'Precision gear engineered for modern life.',
          sub:
            safe.techmall?.heroSubtitle ||
            'Verified authentic electronics, gadgets, and everyday essentials with official warranty.',
          img:
            safe.techmall?.heroImageUrl ||
            'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1300&q=80',
          p1: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1000&q=80',
          p2: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=1000&q=80',
        },
        velvetmart: {
          cfg: { ...DEFAULT_VELVETMART_CONFIG, ...(safe.velvetmart || {}) },
          heroBg: '#1E1B4B',
          primary: safe.velvetmart?.primaryColor || '#3730A3',
          accent: '#D97706',
          canvas: '#F8F9FC',
          tint: '#EEF2FF',
          line: '#E4E4E7',
          ink: '#18181B',
          muted: '#52525B',
          headingFont: 'Playfair Display',
          eyebrow: safe.velvetmart?.heroEyebrow || 'PRIME DEPARTMENT STORE',
          title: safe.velvetmart?.heroTitle || 'Everything you love, curated in one elevated mall.',
          sub:
            safe.velvetmart?.heroSubtitle ||
            'Shop verified sellers across every department with effortless returns and Prime member perks.',
          img:
            safe.velvetmart?.heroImageUrl ||
            'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1300&q=80',
          p1: 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1000&q=80',
          p2: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1000&q=80',
        },
      }[themeId];
      return {
        themeId,
        heroStyle: 'dark-split',
        heroBg: map.heroBg,
        heroText: '#FFFFFF',
        heroMuted: 'rgba(255,255,255,0.85)',
        eyebrowBg: 'rgba(255,255,255,0.12)',
        eyebrowBorder: 'rgba(255,255,255,0.3)',
        eyebrowColor: '#FDE68A',
        primary: map.primary,
        primaryText: '#FFFFFF',
        accent: map.accent,
        canvas: map.canvas,
        surface: '#FFFFFF',
        tint: map.tint,
        line: map.line,
        ink: map.ink,
        muted: map.muted,
        headingFont: map.headingFont,
        bodyFont: 'Plus Jakarta Sans',
        eyebrow: map.eyebrow,
        heroTitle: map.title,
        heroSubtitle: map.sub,
        heroPrimaryCta: 'Shop Deals Now',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Active Campaigns',
        heroSecondaryUrl: '/campaigns',
        heroChecks: ['100% Authentic', 'Cash on Delivery', '7-Day Buyer Protection'],
        heroImage: map.img,
        trustItems: [
          { icon: 'Truck', title: 'Fast Shipping', desc: 'All 64 districts' },
          { icon: 'ShieldCheck', title: '100% Authentic', desc: 'Verified quality check' },
          { icon: 'PackageCheck', title: 'Cash on Delivery', desc: 'Pay at your doorstep' },
          { icon: 'RefreshCw', title: 'Easy Returns', desc: '7-day buyer protection' },
        ],
        categoryEyebrow: 'Browse Departments',
        categoryTitle: 'Shop Categories',
        categorySkin: 'square',
        categoryCols: 5,
        categoryLimit: 8,
        productsEyebrow: 'Top Picks',
        productsTitle: 'Best Sellers & Deals',
        productsTabs: [
          { label: 'All Deals', filter: 'NEWEST', category: '' },
          { label: 'Best Sellers', filter: 'FEATURED', category: '' },
          { label: 'Best Value', filter: 'PRICE_LOW', category: '' },
        ],
        productsCta: 'Explore All Products',
        promos: [
          {
            eyebrow: 'SUPER SAVER',
            title: 'Weekly Highlight Deals',
            subtitle: 'Curated bestsellers ready for fast nationwide delivery.',
            cta: 'Grab Offer',
            url: '/campaigns',
            image: map.p1,
            overlay: 'linear-gradient(180deg, rgba(15,23,42,0.16) 0%, rgba(15,23,42,0.9) 100%)',
            ctaColor: '#FDE68A',
          },
          {
            eyebrow: 'TRENDING NOW',
            title: 'New Season Departments',
            subtitle: 'Freshly restocked picks across your favorite categories.',
            cta: 'Explore Now',
            url: '/shop?sort=newest',
            image: map.p2,
            overlay: 'linear-gradient(180deg, rgba(15,23,42,0.16) 0%, rgba(15,23,42,0.9) 100%)',
            ctaColor: '#FDE68A',
          },
        ],
        story: {
          eyebrow: 'TRUSTED MARKETPLACE',
          title: 'Everything you need, shipped fast nationwide.',
          body: 'Enjoy verified quality, competitive everyday pricing, and hassle-free Cash on Delivery across Bangladesh.',
          cta: 'Browse Full Store',
          url: '/shop',
          image: map.p1,
        },
      };
    }

    default: {
      const cfg = { ...DEFAULT_ROSE_CONFIG, ...(safe.default || {}) };
      return {
        themeId: 'default',
        heroStyle: 'dark-split',
        heroBg: '#272023',
        heroText: '#FFFFFF',
        heroMuted: 'rgba(255,255,255,0.84)',
        eyebrowBg: 'rgba(186,86,111,0.2)',
        eyebrowBorder: 'rgba(249,240,242,0.35)',
        eyebrowColor: '#F9D8E0',
        primary: cfg.primaryColor || '#BA566F',
        primaryText: '#FFFFFF',
        accent: cfg.primaryColor || '#BA566F',
        canvas: cfg.canvasColor || '#FAF8F6',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#F9F0F2',
        line: cfg.lineColor || '#E8E0E3',
        ink: cfg.inkColor || '#272023',
        muted: cfg.mutedColor || '#5C4F54',
        headingFont: 'Playfair Display',
        bodyFont: 'Plus Jakarta Sans',
        eyebrow: 'SIGNATURE BOUTIQUE EDIT',
        heroTitle: 'Timeless pieces crafted for everyday elegance.',
        heroSubtitle:
          'Discover hand-picked jewelry, gifts, and lifestyle essentials wrapped with boutique care and delivered across Bangladesh.',
        heroPrimaryCta: 'Shop Collection',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Live Offers',
        heroSecondaryUrl: '/campaigns',
        heroChecks: ['Gift-Ready Packing', '24–48h Dhaka Delivery', 'Cash on Delivery'],
        heroImage:
          'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1400&q=85',
        trustItems: [
          { icon: 'Gift', title: 'Boutique Packaging', desc: 'Gift-ready on every order' },
          { icon: 'PackageCheck', title: 'Cash on Delivery', desc: 'Pay safely at doorstep' },
          { icon: 'Truck', title: 'Fast Dhaka Delivery', desc: '24–48 hours dispatch' },
          { icon: 'RefreshCw', title: '7-Day Exchange', desc: 'Easy return guarantee' },
        ],
        categoryEyebrow: 'Curated Collections',
        categoryTitle: 'Best Categories',
        categorySkin: 'circle',
        categoryCols: 6,
        categoryLimit: 6,
        productsEyebrow: 'Handpicked Edit',
        productsTitle: 'For You',
        productsTabs: [
          { label: 'For You', filter: 'NEWEST', category: '' },
          { label: 'Best Sellers', filter: 'FEATURED', category: '' },
          { label: 'Top Rated', filter: 'TOP_RATED', category: '' },
        ],
        productsCta: 'See All Products',
        promos: [
          {
            eyebrow: 'BESTSELLING EDIT',
            title: 'Signature Everyday Favorites',
            subtitle: 'Subtle rose-gold elegance made to pair with everything.',
            cta: 'Explore Now',
            url: '/shop',
            image:
              'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(39,32,35,0.12) 0%, rgba(39,32,35,0.88) 100%)',
            ctaColor: '#F9D8E0',
          },
          {
            eyebrow: 'GIFT SETS',
            title: 'Curated Combos & Offers',
            subtitle: 'Celebrate special moments with effortless gift boxes.',
            cta: 'View Combos',
            url: '/campaigns',
            image:
              'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=1000&q=80',
            overlay: 'linear-gradient(180deg, rgba(156,66,88,0.16) 0%, rgba(39,32,35,0.88) 100%)',
            ctaColor: '#F9D8E0',
          },
        ],
        story: {
          eyebrow: 'OUR BOUTIQUE PROMISE',
          title: 'Crafted with delicate care for moments that last.',
          body: 'Every piece is carefully inspected, tucked inside our signature gift box, and delivered safely across all 64 districts.',
          cta: 'Browse Collection',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1100&q=80',
        },
      };
    }
  }
}

function buildCitrusHomepageBuilderData(siteThemeConfig = {}) {
  const cfg = { ...DEFAULT_CITRUS_CONFIG, ...(siteThemeConfig?.citrus || {}) };
  const primary = cfg.primaryColor || '#5F9C3F';
  const secondary = cfg.secondaryColor || '#7BB662';
  const accent = cfg.accentColor || '#F5BD1E';
  const sun = cfg.sunColor || '#FFE134';
  const glow = cfg.glowColor || '#FFF347';
  const canvas = cfg.canvasColor || '#FAFBF2';
  const tint = cfg.tintColor || '#EFF5E8';
  const ink = cfg.inkColor || '#1F3314';
  const muted = cfg.mutedColor || '#4E6542';
  const line = cfg.lineColor || '#D6E4C9';

  // 1. Bold Sunlit Green & Citrus Split Hero (exact rounded-[30px] gradient + framed photo + floating 100% Pure badge)
  const heroSection = {
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: true,
      maxWidth: '1400px',
      gap: '32px',
      columnsLayout: '75-25',
      background: {
        type: 'gradient',
        customGradient: `radial-gradient(circle at 92% 10%, rgba(255,243,71,0.34) 0%, rgba(255,243,71,0) 34%), radial-gradient(circle at 38% 100%, rgba(255,225,52,0.24) 0%, rgba(255,225,52,0) 32%), linear-gradient(125deg, ${primary} 0%, ${secondary} 100%)`,
      },
      padding: { desktop: '52px 56px', tablet: '38px 32px', mobile: '28px 20px' },
      margin: { desktop: '24px auto 0px auto', tablet: '16px auto 0px auto', mobile: '12px auto 0px auto' },
      borderRadius: '30px',
      overflow: 'hidden',
      boxShadow: 'lg',
      verticalAlign: 'center',
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'fade-in', durationMs: 450, delayMs: 0 },
    },
    columns: [
      {
        id: createId('col'),
        widthPct: 58.33,
        settings: { verticalAlign: 'center' },
        widgets: [
          {
            id: createId('w'),
            widgetType: 'HEADING',
            content: {
              eyebrow: cfg.heroEyebrow || DEFAULT_CITRUS_CONFIG.heroEyebrow,
              eyebrowColor: ink,
              eyebrowBg: sun,
              eyebrowRadius: '9999px',
              eyebrowPadding: '5px 16px',
              eyebrowSize: '11px',
              eyebrowWeight: '800',
              eyebrowIcon: 'Sun',
              text: cfg.heroTitle || DEFAULT_CITRUS_CONFIG.heroTitle,
              tag: 'h1',
              link: '',
            },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: '#FFFFFF',
              fontFamily: 'Playfair Display',
              fontSize: { desktop: '54px', tablet: '40px', mobile: '30px' },
              fontWeight: '700',
              lineHeight: '1.1',
            },
            advanced: { margin: '0 0 16px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'RICH_TEXT',
            content: {
              html: `<p>${cfg.heroSubtitle || DEFAULT_CITRUS_CONFIG.heroSubtitle}</p>`,
            },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: 'rgba(255,255,255,0.92)',
              fontSize: { desktop: '16px', mobile: '14px' },
              lineHeight: '1.6',
            },
            advanced: { margin: '0 0 26px 0', maxWidth: '560px', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'BUTTON',
            content: {
              label: `${cfg.heroPrimaryCta || 'Shop Fresh Now'} →`,
              url: cfg.heroPrimaryUrl || '/shop',
              secondaryLabel: cfg.heroSecondaryCta || 'Hot Combo Deals',
              secondaryUrl: cfg.heroSecondaryUrl || '/campaigns',
              variant: 'SOLID',
              size: 'LG',
              fontWeight: '800',
            },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              backgroundColor: accent,
              color: ink,
              borderRadius: '9999px',
              boxShadow: 'md',
              secondaryBg: 'rgba(255,255,255,0.1)',
              secondaryBorderColor: 'rgba(255,255,255,0.65)',
              secondaryColor: '#FFFFFF',
            },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
      {
        id: createId('col'),
        widthPct: 41.67,
        settings: { verticalAlign: 'center', padding: { desktop: '0px 8px 16px 8px', mobile: '12px 0px 16px 0px' } },
        widgets: [
          {
            id: createId('w'),
            widgetType: 'IMAGE',
            content: {
              src: cfg.heroImageUrl || DEFAULT_CITRUS_CONFIG.heroImageUrl,
              alt: cfg.heroTitle || 'Fresh Organic Harvest',
              aspectRatio: '4/3',
              objectFit: 'cover',
              border: '4px solid rgba(255,255,255,0.42)',
              badgeText: cfg.heroBadgeText || '100% Pure',
              badgeBg: glow,
              badgeColor: ink,
              badgeIcon: 'Sparkles',
              link: cfg.heroPrimaryUrl || '/shop',
            },
            style: {
              borderRadius: '26px',
              aspectRatio: '4/3',
              objectFit: 'cover',
              boxShadow: 'xl',
            },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 2. Full-Width Vibrant Honey-Gold Ticker Strip
  const tickerSection = {
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: false,
      maxWidth: '100%',
      gap: '0px',
      columnsLayout: '100',
      background: { type: 'color', color: accent, image: '', overlay: '' },
      padding: { desktop: '0px', tablet: '0px', mobile: '0px' },
      margin: { desktop: '28px 0px 0px 0px', tablet: '24px 0px 0px 0px', mobile: '20px 0px 0px 0px' },
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'none', durationMs: 0, delayMs: 0 },
    },
    columns: [
      {
        id: createId('col'),
        widthPct: 100,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'MARQUEE',
            content: { text: cfg.tickerText || DEFAULT_CITRUS_CONFIG.tickerText },
            style: { backgroundColor: accent, color: ink, borderRadius: '0px' },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 3. Fresh Market Categories (Yellow Pill Eyebrow + 5-col border-2 rounded-3xl cards)
  const categorySection = {
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: true,
      maxWidth: '1400px',
      gap: '0px',
      columnsLayout: '100',
      background: { type: 'color', color: 'transparent', image: '', overlay: '' },
      padding: { desktop: '44px 0px 28px 0px', tablet: '32px 0px 20px 0px', mobile: '24px 0px 16px 0px' },
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
    },
    columns: [
      {
        id: createId('col'),
        widthPct: 100,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'CATEGORY_GRID',
            content: {
              eyebrow: 'Browse Market',
              eyebrowBg: sun,
              eyebrowColor: ink,
              title: 'Shop by Category',
              titleColor: primary,
              limit: 10,
              columns: 5,
              skin: 'square',
              borderWidth: '2px',
              cardRadius: '24px',
              innerRadius: '16px',
              showViewAll: true,
              viewAllLabel: 'See All',
              primaryColor: primary,
              accentColor: primary,
              tintColor: tint,
              inkColor: ink,
              borderColor: line,
              headingFont: 'Playfair Display',
            },
            style: { color: ink, fontFamily: 'Playfair Display' },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 4. Filterable Daily Fresh Picks (White Pill-Box Tab Tray + centered leaf-green CTA)
  const productsSection = {
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: true,
      maxWidth: '1400px',
      gap: '0px',
      columnsLayout: '100',
      background: { type: 'color', color: 'transparent', image: '', overlay: '' },
      padding: { desktop: '36px 0px 36px 0px', tablet: '28px 0px', mobile: '20px 0px' },
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
    },
    columns: [
      {
        id: createId('col'),
        widthPct: 100,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'PRODUCT_GRID',
            content: {
              eyebrow: 'Daily Harvest',
              eyebrowBg: tint,
              eyebrowColor: primary,
              title: 'Fresh Picks For You',
              filter: 'NEWEST',
              limit: 8,
              columns: 4,
              showTabs: true,
              tabContainerStyle: 'pill-box',
              tabs: [
                { label: 'All Fresh', filter: 'NEWEST', category: '' },
                { label: 'Top Picks', filter: 'FEATURED', category: '' },
                { label: 'Best Value', filter: 'PRICE_LOW', category: '' },
                { label: 'Popular', filter: 'TOP_RATED', category: '' },
              ],
              primaryColor: primary,
              accentColor: primary,
              inkColor: ink,
              mutedColor: muted,
              borderColor: line,
              headingFont: 'Playfair Display',
            },
            style: { color: ink, fontFamily: 'Playfair Display' },
            advanced: { margin: '0 0 32px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'BUTTON',
            content: {
              label: 'Shop All Fresh Items →',
              url: '/shop',
              variant: 'SOLID',
              size: 'MD',
              fontWeight: '800',
            },
            style: {
              align: { desktop: 'center', mobile: 'center' },
              backgroundColor: primary,
              color: '#FFFFFF',
              borderRadius: '9999px',
            },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 5. Dual Sunlit Honey-Gold & Leaf-Green Gradient Promo Cards (exact rounded-[28px] cards!)
  const promoSection = {
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: true,
      maxWidth: '1400px',
      gap: '20px',
      columnsLayout: '50-50',
      background: { type: 'color', color: 'transparent', image: '', overlay: '' },
      padding: { desktop: '28px 0px', tablet: '22px 0px', mobile: '16px 0px' },
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
    },
    columns: [
      {
        id: createId('col'),
        widthPct: 50,
        settings: {
          verticalAlign: 'space-between',
          minHeight: '235px',
          borderRadius: '28px',
          overflow: 'hidden',
          boxShadow: 'md',
          padding: { desktop: '34px', tablet: '28px', mobile: '24px' },
          background: {
            type: 'gradient',
            customGradient: `linear-gradient(135deg, ${accent} 0%, ${sun} 65%, ${glow} 100%)`,
          },
        },
        widgets: [
          {
            id: createId('w'),
            widgetType: 'HEADING',
            content: {
              eyebrow: cfg.promoLeftEyebrow || DEFAULT_CITRUS_CONFIG.promoLeftEyebrow,
              eyebrowBg: 'rgba(255,255,255,0.78)',
              eyebrowColor: ink,
              eyebrowRadius: '9999px',
              eyebrowPadding: '4px 12px',
              eyebrowSize: '10px',
              eyebrowWeight: '800',
              text: cfg.promoLeftTitle || DEFAULT_CITRUS_CONFIG.promoLeftTitle,
              tag: 'h3',
              link: cfg.promoLeftUrl || '/campaigns',
            },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: ink,
              fontFamily: 'Playfair Display',
              fontSize: { desktop: '30px', mobile: '24px' },
              fontWeight: '700',
              lineHeight: '1.15',
            },
            advanced: { margin: '0 0 8px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'RICH_TEXT',
            content: {
              html: `<p>${cfg.promoLeftSub || DEFAULT_CITRUS_CONFIG.promoLeftSub}</p>`,
            },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: 'rgba(31,51,20,0.85)',
              fontSize: { desktop: '14px', mobile: '13px' },
            },
            advanced: { margin: '0 0 18px 0', maxWidth: '380px', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'BUTTON',
            content: {
              label: 'GRAB COMBO →',
              url: cfg.promoLeftUrl || '/campaigns',
              variant: 'GHOST',
              size: 'SM',
              fontWeight: '800',
            },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: ink,
            },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
      {
        id: createId('col'),
        widthPct: 50,
        settings: {
          verticalAlign: 'space-between',
          minHeight: '235px',
          borderRadius: '28px',
          overflow: 'hidden',
          boxShadow: 'md',
          padding: { desktop: '34px', tablet: '28px', mobile: '24px' },
          background: {
            type: 'gradient',
            customGradient: `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`,
          },
        },
        widgets: [
          {
            id: createId('w'),
            widgetType: 'HEADING',
            content: {
              eyebrow: cfg.promoRightEyebrow || DEFAULT_CITRUS_CONFIG.promoRightEyebrow,
              eyebrowBg: sun,
              eyebrowColor: ink,
              eyebrowRadius: '9999px',
              eyebrowPadding: '4px 12px',
              eyebrowSize: '10px',
              eyebrowWeight: '800',
              text: cfg.promoRightTitle || DEFAULT_CITRUS_CONFIG.promoRightTitle,
              tag: 'h3',
              link: cfg.promoRightUrl || '/shop?sort=newest',
            },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: '#FFFFFF',
              fontFamily: 'Playfair Display',
              fontSize: { desktop: '30px', mobile: '24px' },
              fontWeight: '700',
              lineHeight: '1.15',
            },
            advanced: { margin: '0 0 8px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'RICH_TEXT',
            content: {
              html: `<p>${cfg.promoRightSub || DEFAULT_CITRUS_CONFIG.promoRightSub}</p>`,
            },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: 'rgba(255,255,255,0.9)',
              fontSize: { desktop: '14px', mobile: '13px' },
            },
            advanced: { margin: '0 0 18px 0', maxWidth: '380px', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'BUTTON',
            content: {
              label: 'EXPLORE NOW →',
              url: cfg.promoRightUrl || '/shop?sort=newest',
              variant: 'GHOST',
              size: 'SM',
              fontWeight: '800',
            },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: glow,
            },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 6. 4-Pillar Organic Guarantee Row (border-2 #D6E4C9 rounded-2xl tiles)
  const guaranteeSection = {
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: true,
      maxWidth: '1400px',
      gap: '0px',
      columnsLayout: '100',
      background: { type: 'color', color: 'transparent', image: '', overlay: '' },
      padding: { desktop: '24px 0px 56px 0px', tablet: '20px 0px 44px 0px', mobile: '16px 0px 36px 0px' },
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
    },
    columns: [
      {
        id: createId('col'),
        widthPct: 100,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'TRUST_STRIP',
            content: {
              skin: 'tiles',
              items: [
                { icon: 'CheckCircle2', title: 'Farm Fresh Daily', desc: 'Zero artificial additives' },
                { icon: 'Truck', title: 'Fast Home Delivery', desc: 'All 64 districts covered' },
                { icon: 'PackageCheck', title: 'Sealed Packaging', desc: 'Hygienic food-grade jars' },
                { icon: 'ShieldCheck', title: 'Cash on Delivery', desc: 'Pay safely at doorstep' },
              ],
            },
            style: {
              backgroundColor: '#FFFFFF',
              borderColor: line,
              borderWidth: '2px',
              color: ink,
              mutedColor: muted,
              iconBg: tint,
              iconColor: primary,
            },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  return {
    version: 2,
    pageSettings: {
      layoutMode: 'DEFAULT',
      maxWidth: '1400px',
      background: canvas,
      customCss: '',
      googleFonts: ['Playfair Display', 'Plus Jakarta Sans'],
      customFonts: [],
      customIcons: [],
      sourceThemeId: 'citrus',
    },
    sections: [
      heroSection,
      tickerSection,
      categorySection,
      productsSection,
      promoSection,
      guaranteeSection,
    ],
  };
}

export function buildThemeHomepageBuilderData(themeId = 'default', siteThemeConfig = {}) {
  if (themeId === 'citrus') {
    return buildCitrusHomepageBuilderData(siteThemeConfig);
  }
  const t = resolveThemeProfile(themeId, siteThemeConfig);
  const googleFonts = Array.from(new Set([t.headingFont, t.bodyFont].filter(Boolean)));
  const isLightHero = t.heroStyle === 'light-split';

  // 1. Exact Theme Hero Card (rounded-3xl, 58/42 edge-to-edge split)
  const heroSection = {
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: true,
      maxWidth: '1400px',
      gap: '0px',
      columnsLayout: '75-25',
      background: { type: 'color', color: t.heroBg, image: '', overlay: '' },
      padding: { desktop: '0px 0px', tablet: '0px 0px', mobile: '0px 0px' },
      margin: { desktop: '24px auto 0px auto', tablet: '16px auto 0px auto', mobile: '12px auto 0px auto' },
      borderRadius: '24px',
      overflow: 'hidden',
      boxShadow: 'lg',
      verticalAlign: 'stretch',
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'fade-in', durationMs: 450, delayMs: 0 },
    },
    columns: [
      {
        id: createId('col'),
        widthPct: 58.33,
        settings: {
          verticalAlign: 'center',
          padding: { desktop: '52px 56px', tablet: '36px 32px', mobile: '28px 20px' },
        },
        widgets: [
          {
            id: createId('w'),
            widgetType: 'HTML',
            content: {
              html: `<span style="display:inline-flex;align-items:center;gap:8px;padding:5px 14px;border-radius:9999px;background:${t.eyebrowBg};border:1px solid ${t.eyebrowBorder};color:${t.eyebrowColor};font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;">${t.eyebrow}</span>`,
            },
            style: {},
            advanced: { margin: '0 0 16px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'HEADING',
            content: { text: t.heroTitle, tag: 'h1', link: '' },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: t.heroText,
              fontFamily: t.headingFont,
              fontSize: { desktop: '50px', tablet: '38px', mobile: '30px' },
              fontWeight: '700',
              lineHeight: '1.1',
            },
            advanced: { margin: '0 0 16px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'RICH_TEXT',
            content: { html: `<p>${t.heroSubtitle}</p>` },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: t.heroMuted,
              fontSize: { desktop: '16px', mobile: '14px' },
              lineHeight: '1.6',
            },
            advanced: { margin: '0 0 26px 0', maxWidth: '560px', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'BUTTON',
            content: {
              label: `${t.heroPrimaryCta} →`,
              url: t.heroPrimaryUrl,
              variant: 'SOLID',
              size: 'LG',
            },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              backgroundColor: isLightHero ? t.primary : t.accent,
              color: isLightHero ? t.primaryText : '#FFFFFF',
              borderRadius: '9999px',
              boxShadow: 'md',
            },
            advanced: { margin: '0 0 12px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'BUTTON',
            content: {
              label: t.heroSecondaryCta,
              url: t.heroSecondaryUrl,
              variant: 'OUTLINE',
              size: 'MD',
            },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: isLightHero ? t.ink : '#FFFFFF',
              borderColor: isLightHero ? t.ink : 'rgba(255,255,255,0.4)',
              borderWidth: '1px',
              borderRadius: '9999px',
            },
            advanced: { margin: '0 0 24px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'HTML',
            content: {
              html: `<div style="display:flex;flex-wrap:wrap;gap:10px 22px;font-size:12px;font-weight:600;color:${t.heroMuted};">${(t.heroChecks || [])
                .map(
                  (chk) =>
                    `<span style="display:inline-flex;align-items:center;gap:6px;"><span style="color:${t.eyebrowColor};font-weight:800;">✓</span>${chk}</span>`
                )
                .join('')}</div>`,
            },
            style: {},
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
      {
        id: createId('col'),
        widthPct: 41.67,
        settings: {
          padding: { desktop: '0px', tablet: '0px', mobile: '0px' },
          minHeight: '440px',
          overflow: 'hidden',
        },
        widgets: [
          {
            id: createId('w'),
            widgetType: 'IMAGE',
            content: {
              src: t.heroImage,
              alt: t.heroTitle,
              fillHeight: true,
              minHeight: '320px',
              objectFit: 'cover',
              link: t.heroPrimaryUrl,
            },
            style: { borderRadius: '0px', objectFit: 'cover' },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 2. 4-Pillar Trust Tiles Strip (exact white rounded-2xl tiles with tinted icon boxes)
  const trustSection = {
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: true,
      maxWidth: '1400px',
      gap: '0px',
      columnsLayout: '100',
      background: { type: 'color', color: 'transparent', image: '', overlay: '' },
      padding: { desktop: '32px 0px', tablet: '24px 0px', mobile: '20px 0px' },
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
    },
    columns: [
      {
        id: createId('col'),
        widthPct: 100,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'TRUST_STRIP',
            content: { skin: 'tiles', items: t.trustItems },
            style: {
              backgroundColor: t.surface,
              borderColor: t.line,
              color: t.ink,
              mutedColor: t.muted,
              iconBg: t.tint,
              iconColor: t.primary === '#FED700' ? t.ink : t.primary,
            },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 3. Shop by Category Grid (theme-matched square / overlay / circle skin)
  const categorySection = {
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: true,
      maxWidth: '1400px',
      gap: '0px',
      columnsLayout: '100',
      background: { type: 'color', color: 'transparent', image: '', overlay: '' },
      padding: { desktop: '32px 0px', tablet: '24px 0px', mobile: '20px 0px' },
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
    },
    columns: [
      {
        id: createId('col'),
        widthPct: 100,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'CATEGORY_GRID',
            content: {
              eyebrow: t.categoryEyebrow,
              title: t.categoryTitle,
              limit: t.categoryLimit,
              columns: t.categoryCols,
              skin: t.categorySkin,
              showViewAll: true,
              viewAllLabel: 'View All',
              primaryColor: t.primary === '#FED700' ? t.ink : t.primary,
              accentColor: t.accent,
              tintColor: t.tint,
              inkColor: t.ink,
              borderColor: t.line,
              headingFont: t.headingFont,
            },
            style: { color: t.ink, fontFamily: t.headingFont },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 4. Filterable Pure Bestsellers Grid (theme-colored tabs + centered pill CTA)
  const productsSection = {
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: true,
      maxWidth: '1400px',
      gap: '0px',
      columnsLayout: '100',
      background: { type: 'color', color: 'transparent', image: '', overlay: '' },
      padding: { desktop: '36px 0px', tablet: '28px 0px', mobile: '22px 0px' },
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
    },
    columns: [
      {
        id: createId('col'),
        widthPct: 100,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'PRODUCT_GRID',
            content: {
              eyebrow: t.productsEyebrow,
              title: t.productsTitle,
              filter: 'NEWEST',
              limit: 8,
              columns: 4,
              showTabs: true,
              tabs: t.productsTabs,
              tabStyle: 'pills',
              primaryColor: t.primary === '#FED700' ? t.ink : t.primary,
              accentColor: t.accent,
              inkColor: t.primary === '#FED700' ? t.ink : t.primary,
              mutedColor: t.muted,
              borderColor: t.line,
              headingFont: t.headingFont,
            },
            style: { color: t.ink, fontFamily: t.headingFont },
            advanced: { margin: '0 0 28px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'BUTTON',
            content: {
              label: `${t.productsCta} →`,
              url: '/shop',
              variant: 'SOLID',
              size: 'MD',
            },
            style: {
              align: { desktop: 'center', mobile: 'center' },
              backgroundColor: t.primary === '#FED700' ? t.ink : t.primary,
              color: '#FFFFFF',
              borderRadius: '9999px',
            },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 5. Dual Full-Bleed Gradient-Overlay Promo Banners (exact min-h-[300px] rounded-3xl cards!)
  const promoSection = {
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: true,
      maxWidth: '1400px',
      gap: '20px',
      columnsLayout: '50-50',
      background: { type: 'color', color: 'transparent', image: '', overlay: '' },
      padding: { desktop: '36px 0px', tablet: '28px 0px', mobile: '20px 0px' },
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
    },
    columns: t.promos.map((b) => ({
      id: createId('col'),
      widthPct: 50,
      settings: {
        verticalAlign: 'flex-end',
        minHeight: '300px',
        borderRadius: '24px',
        overflow: 'hidden',
        boxShadow: 'md',
        padding: { desktop: '32px', tablet: '26px', mobile: '22px' },
        background: {
          type: 'image',
          image: b.image,
          overlay: b.overlay,
          size: 'cover',
          position: 'center',
          repeat: 'no-repeat',
        },
      },
      widgets: [
        {
          id: createId('w'),
          widgetType: 'HTML',
          content: {
            html: `<span style="display:inline-block;padding:4px 12px;border-radius:9999px;background:${t.accent};color:#FFFFFF;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;">${b.eyebrow}</span>`,
          },
          style: {},
          advanced: { margin: '0 0 10px 0', cssClass: '', customCss: '' },
        },
        {
          id: createId('w'),
          widgetType: 'HEADING',
          content: { text: b.title, tag: 'h3', link: b.url },
          style: {
            align: { desktop: 'left', mobile: 'left' },
            color: '#FFFFFF',
            fontFamily: t.headingFont,
            fontSize: { desktop: '28px', mobile: '22px' },
            fontWeight: '700',
            lineHeight: '1.18',
          },
          advanced: { margin: '0 0 6px 0', cssClass: '', customCss: '' },
        },
        {
          id: createId('w'),
          widgetType: 'RICH_TEXT',
          content: { html: `<p>${b.subtitle}</p>` },
          style: {
            align: { desktop: 'left', mobile: 'left' },
            color: 'rgba(255,255,255,0.86)',
            fontSize: { desktop: '14px', mobile: '13px' },
          },
          advanced: { margin: '0 0 14px 0', maxWidth: '420px', cssClass: '', customCss: '' },
        },
        {
          id: createId('w'),
          widgetType: 'BUTTON',
          content: { label: `${b.cta} →`, url: b.url, variant: 'GHOST', size: 'SM' },
          style: {
            align: { desktop: 'left', mobile: 'left' },
            color: b.ctaColor || '#FCD34D',
          },
          advanced: { margin: '0', cssClass: '', customCss: '' },
        },
      ],
    })),
  };

  // 6. Purity & Sourcing Story Split Card (exact tinted rounded-3xl card!)
  const storySection = {
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: true,
      maxWidth: '1400px',
      gap: '44px',
      columnsLayout: '50-50',
      background: { type: 'color', color: t.tint, image: '', overlay: '' },
      padding: { desktop: '44px', tablet: '32px', mobile: '24px' },
      margin: { desktop: '28px auto 48px auto', tablet: '24px auto 36px auto', mobile: '16px auto 28px auto' },
      borderRadius: '24px',
      borderStyle: 'solid',
      borderWidth: '1px',
      borderColor: t.line,
      verticalAlign: 'center',
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
    },
    columns: [
      {
        id: createId('col'),
        widthPct: 50,
        settings: { verticalAlign: 'center' },
        widgets: [
          {
            id: createId('w'),
            widgetType: 'IMAGE',
            content: {
              src: t.story.image,
              alt: t.story.title,
              aspectRatio: '4/3',
              objectFit: 'cover',
              link: t.story.url,
            },
            style: { borderRadius: '18px', aspectRatio: '4/3', objectFit: 'cover' },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
      {
        id: createId('col'),
        widthPct: 50,
        settings: { verticalAlign: 'center' },
        widgets: [
          {
            id: createId('w'),
            widgetType: 'HEADING',
            content: { text: t.story.eyebrow, tag: 'h6', link: '' },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: t.accent,
              fontSize: { desktop: '11px', mobile: '10px' },
              fontWeight: '700',
              letterSpacing: '0.2em',
            },
            advanced: { margin: '0 0 8px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'HEADING',
            content: { text: t.story.title, tag: 'h2', link: '' },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: t.primary === '#FED700' ? t.ink : t.primary,
              fontFamily: t.headingFont,
              fontSize: { desktop: '36px', mobile: '26px' },
              fontWeight: '700',
              lineHeight: '1.15',
            },
            advanced: { margin: '0 0 12px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'RICH_TEXT',
            content: { html: `<p>${t.story.body}</p>` },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: t.muted,
              fontSize: { desktop: '16px', mobile: '14px' },
              lineHeight: '1.65',
            },
            advanced: { margin: '0 0 22px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'BUTTON',
            content: {
              label: `${t.story.cta} →`,
              url: t.story.url,
              variant: 'SOLID',
              size: 'MD',
            },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              backgroundColor: t.primary === '#FED700' ? t.ink : t.primary,
              color: '#FFFFFF',
              borderRadius: '9999px',
            },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  return {
    version: 2,
    pageSettings: {
      layoutMode: 'DEFAULT',
      maxWidth: '1400px',
      background: t.canvas,
      customCss: '',
      googleFonts,
      customFonts: [],
      customIcons: [],
      sourceThemeId: t.themeId,
    },
    sections: [
      heroSection,
      trustSection,
      categorySection,
      productsSection,
      promoSection,
      storySection,
    ],
  };
}
