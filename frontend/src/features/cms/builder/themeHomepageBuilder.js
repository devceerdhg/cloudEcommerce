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
      return {
        themeId,
        primary: cfg.primaryColor || '#1B4332',
        primaryText: '#FFFFFF',
        accent: cfg.accentColor || '#B68A4C',
        canvas: cfg.canvasColor || '#FAF8F3',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#EEF5F0',
        ink: cfg.inkColor || '#1B2A22',
        muted: cfg.mutedColor || '#4A5D52',
        darkBg: '#163528',
        headingFont: 'Playfair Display',
        bodyFont: 'Plus Jakarta Sans',
        ticker:
          cfg.tickerText ||
          cfg.announcementText ||
          '100% PURE & LAB-TESTED ORGANIC FOOD  ·  DIRECT FROM TRUSTED FARMS  ·  CASH ON DELIVERY ACROSS BANGLADESH',
        eyebrow: cfg.heroEyebrow || '100% PURE & FARM-DIRECT',
        heroTitle: cfg.heroTitle || 'Honest, pure food straight from nature to your table.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Hand-sourced honey, wood-pressed oils, desi ghee, premium dates, and everyday pantry essentials — lab-tested and sealed for freshness.',
        heroPrimaryCta: cfg.heroPrimaryCta || 'Shop Pure Essentials',
        heroPrimaryUrl: cfg.heroPrimaryUrl || '/shop',
        heroSecondaryCta: cfg.heroSecondaryCta || 'Combo Offers',
        heroSecondaryUrl: cfg.heroSecondaryUrl || '/campaigns',
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=1400&q=85',
        trustItems: [
          { title: '100% Pure & Natural', desc: 'Lab-tested, zero chemicals' },
          { title: 'Farm-Direct Source', desc: 'Freshly packed per batch' },
          { title: 'Cash on Delivery', desc: 'Pay safely at your doorstep' },
          { title: 'Fast Nationwide Delivery', desc: '24–48h inside Dhaka' },
        ],
        promoLeft: {
          eyebrow: 'SIGNATURE HONEY & GHEE',
          title: 'Raw Sundarban Honey & Desi Ghee',
          subtitle: 'Small-batch harvest sealed in food-grade glass jars.',
          cta: 'Explore Pantry',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=1000&q=80',
        },
        promoRight: {
          eyebrow: 'FAMILY SAVER COMBOS',
          title: 'Monthly Organic Kitchen Bundles',
          subtitle: 'Save more on cold-pressed oil, dates, nuts & spices.',
          cta: 'View Combos',
          url: '/campaigns',
          image:
            'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1000&q=80',
        },
        categoryTitle: 'Shop Organic Categories',
        productTitle: 'Pure Best Sellers',
        productTitle2: 'Fresh Harvest Arrivals',
        ctaTitle: 'Taste real purity in every spoonful.',
        ctaSubtitle: 'Zero preservatives, transparent sourcing, and Cash on Delivery nationwide.',
        ctaBg: '#1B4332',
        ctaBtnBg: '#B68A4C',
        ctaBtnColor: '#FFFFFF',
      };
    }
    case 'mint': {
      const cfg = { ...DEFAULT_MINT_CONFIG, ...(safe.mint || {}) };
      return {
        themeId,
        primary: cfg.primaryColor || '#1C5B47',
        primaryText: '#FFFFFF',
        accent: '#4C9A80',
        canvas: cfg.canvasColor || '#F1F7F4',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#DCEEE6',
        ink: cfg.inkColor || '#132A22',
        muted: '#48635A',
        darkBg: '#132A22',
        headingFont: 'Cormorant Garamond',
        bodyFont: 'Plus Jakarta Sans',
        ticker:
          cfg.announcementText ||
          'BOTANICA MINT EDIT  ·  CLEAN FORMULAS & FRESH MINIMALISM  ·  FREE DELIVERY OVER ৳2,000',
        eyebrow: cfg.heroEyebrow || 'FRESH EDIT · 2026',
        heroTitle: cfg.heroTitle || 'Calm, everyday essentials bathed in fresh minimalism.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Thoughtfully curated pieces designed for clean aesthetics, lasting quality, and effortless comfort.',
        heroPrimaryCta: 'Explore Fresh Edit',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Active Offers',
        heroSecondaryUrl: '/campaigns',
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=1200&q=85',
        trustItems: [
          { title: 'Clean Ingredients', desc: 'Gentle & thoughtfully selected' },
          { title: 'Fast Dispatch', desc: 'Same-day packing in Dhaka' },
          { title: 'Cash on Delivery', desc: 'Nationwide doorstep service' },
          { title: '7-Day Easy Return', desc: 'Hassle-free exchange promise' },
        ],
        promoLeft: {
          eyebrow: 'BOTANICAL CARE',
          title: 'Daily Hydration & Glow Rituals',
          subtitle: 'Refresh your morning routine with calming essentials.',
          cta: 'Shop Skincare',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=80',
        },
        promoRight: {
          eyebrow: 'CURATED SETS',
          title: 'Minimal Gift Boxes & Bundles',
          subtitle: 'Thoughtful combinations wrapped with botanical elegance.',
          cta: 'View Bundles',
          url: '/campaigns',
          image:
            'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1000&q=80',
        },
        categoryTitle: 'Browse by Ritual',
        productTitle: 'Botanica Favorites',
        productTitle2: 'New Mint Arrivals',
        ctaTitle: 'Bring calm balance into your everyday.',
        ctaSubtitle: 'Discover clean essentials delivered fresh with Cash on Delivery.',
        ctaBg: '#1C5B47',
        ctaBtnBg: '#FFFFFF',
        ctaBtnColor: '#1C5B47',
      };
    }
    case 'citrus': {
      const cfg = { ...DEFAULT_CITRUS_CONFIG, ...(safe.citrus || {}) };
      return {
        themeId,
        primary: cfg.primaryColor || '#5F9C3F',
        primaryText: '#FFFFFF',
        accent: '#F5BD1E',
        canvas: cfg.canvasColor || '#FAFBF2',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#EFF5E8',
        ink: cfg.inkColor || '#1F3314',
        muted: '#4E6342',
        darkBg: '#1F3314',
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'Plus Jakarta Sans',
        ticker:
          cfg.tickerText ||
          '100% NATURAL SOURCE  ·  SUN-RIPENED & PURE  ·  SEALED FRESH PACKAGING  ·  CASH ON DELIVERY ACROSS BANGLADESH',
        eyebrow: cfg.heroEyebrow || 'SUNLIT ORGANIC MARKET',
        heroTitle: cfg.heroTitle || 'Naturally bright, pure goodness every single day.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Freshly sourced farm essentials packed with real flavor and zero chemicals — straight from trusted growers to your kitchen.',
        heroPrimaryCta: cfg.heroPrimaryCta || 'Shop Fresh Now',
        heroPrimaryUrl: cfg.heroPrimaryUrl || '/shop',
        heroSecondaryCta: cfg.heroSecondaryCta || 'Hot Combo Deals',
        heroSecondaryUrl: cfg.heroSecondaryUrl || '/campaigns',
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=1200&q=85',
        trustItems: [
          { title: 'Sun-Ripened Purity', desc: 'Zero artificial additives' },
          { title: 'Fresh Batch Sealed', desc: 'Locked-in natural aroma' },
          { title: 'COD Nationwide', desc: 'Pay after receiving' },
          { title: 'Express Dispatch', desc: 'Fast Dhaka delivery' },
        ],
        promoLeft: {
          eyebrow: cfg.promoLeftEyebrow || 'HONEY & GOLD EDIT',
          title: cfg.promoLeftTitle || 'Weekly Saver Bundles',
          subtitle: cfg.promoLeftSub || 'Pick family combo packs and save more on daily pantry favorites.',
          cta: 'Grab Bundle',
          url: cfg.promoLeftUrl || '/campaigns',
          image:
            'https://images.unsplash.com/photo-1589733955941-5eeaf752f6dd?auto=format&fit=crop&w=1000&q=80',
        },
        promoRight: {
          eyebrow: cfg.promoRightEyebrow || 'MEADOW FRESH',
          title: cfg.promoRightTitle || 'New Season Arrivals',
          subtitle: cfg.promoRightSub || 'Freshly restocked pure essentials ready for fast delivery.',
          cta: 'Shop New',
          url: cfg.promoRightUrl || '/shop?sort=newest',
          image:
            'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1000&q=80',
        },
        categoryTitle: 'Fresh Categories',
        productTitle: 'Citrus Picks & Bestsellers',
        productTitle2: 'New Meadow Arrivals',
        ctaTitle: 'Stock your kitchen with pure sunshine.',
        ctaSubtitle: 'Healthy family essentials with fast nationwide Cash on Delivery.',
        ctaBg: '#2C4A1E',
        ctaBtnBg: '#F5BD1E',
        ctaBtnColor: '#1F3314',
      };
    }
    case 'harvest': {
      const cfg = { ...DEFAULT_HARVEST_CONFIG, ...(safe.harvest || {}) };
      return {
        themeId,
        primary: cfg.primaryColor || '#059669',
        primaryText: '#FFFFFF',
        accent: cfg.coralColor || '#F43F5E',
        canvas: cfg.canvasColor || '#FFFDF8',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#ECFDF5',
        ink: cfg.inkColor || '#1E1B2E',
        muted: cfg.mutedColor || '#5B566E',
        darkBg: '#1E1B2E',
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'Plus Jakarta Sans',
        ticker:
          cfg.announcementText ||
          'COLORFUL ORGANIC HARVEST  ·  FREE DELIVERY OVER ৳1,500  ·  CASH ON DELIVERY NATIONWIDE',
        eyebrow: cfg.heroEyebrow || 'FRESH & VIBRANT ORGANIC',
        heroTitle: cfg.heroTitle || 'Pure harvest bursting with color, flavor & life.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Hand-picked organic staples, raw honey, cold-pressed oils & vibrant family combos — crafted naturally with zero chemicals.',
        heroPrimaryCta: cfg.heroPrimaryCta || 'Shop Harvest',
        heroPrimaryUrl: cfg.heroPrimaryUrl || '/shop',
        heroSecondaryCta: cfg.heroSecondaryCta || 'Combo Bundles',
        heroSecondaryUrl: cfg.heroSecondaryUrl || '/campaigns',
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=85',
        trustItems: [
          { title: 'Zero Chemicals', desc: '100% honest natural source' },
          { title: 'Vibrant Combo Savings', desc: 'Up to 25% off family packs' },
          { title: 'Cash on Delivery', desc: 'Safe doorstep checkout' },
          { title: 'Fast Support', desc: 'Dedicated care team daily' },
        ],
        promoLeft: {
          eyebrow: 'MANGO & BERRY EDIT',
          title: 'Seasonal Fruit & Honey Packs',
          subtitle: 'Hand-selected vibrant boxes packed fresh every week.',
          cta: 'Shop Harvest',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1490818387583-1baba5e638af?auto=format&fit=crop&w=1000&q=80',
        },
        promoRight: {
          eyebrow: 'SUPERFOOD COMBOS',
          title: 'Cold-Pressed Oils & Dry Fruits',
          subtitle: 'Nutrient-rich staples built for healthy daily meals.',
          cta: 'View Combos',
          url: '/campaigns',
          image:
            'https://images.unsplash.com/photo-1511690743698-d9d85f2fbf38?auto=format&fit=crop&w=1000&q=80',
        },
        categoryTitle: 'Explore Harvest Categories',
        productTitle: 'Vibrant Bestsellers',
        productTitle2: 'Just Harvested',
        ctaTitle: 'Bring vibrant, wholesome food home.',
        ctaSubtitle: 'Order fresh organic essentials with fast delivery across Bangladesh.',
        ctaBg: '#065F46',
        ctaBtnBg: '#F59E0B',
        ctaBtnColor: '#1E1B2E',
      };
    }
    case 'fashion': {
      const cfg = { ...DEFAULT_FASHION_CONFIG, ...(safe.fashion || {}) };
      return {
        themeId,
        primary: '#141414',
        primaryText: '#FFFFFF',
        accent: '#A88B68',
        canvas: cfg.canvasColor || '#FAF8F5',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#F3EDE4',
        ink: cfg.inkColor || '#141414',
        muted: '#66615B',
        darkBg: '#141414',
        headingFont: 'Playfair Display',
        bodyFont: 'Plus Jakarta Sans',
        ticker:
          cfg.announcementText ||
          'ATELIER EDIT 2026  ·  COMPLIMENTARY DELIVERY OVER ৳3,000  ·  7-DAY EASY SIZE EXCHANGE',
        eyebrow: cfg.heroEyebrow || 'ATELIER EDIT · 2026',
        heroTitle: cfg.heroTitle || 'Timeless silhouettes for modern living.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Discover curated seasonal collections crafted for everyday poise, festive occasions, and effortless elegance.',
        heroPrimaryCta: 'Shop Collection',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Lookbook Offers',
        heroSecondaryUrl: '/campaigns',
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1400&q=85',
        trustItems: [
          { title: 'Tailored Quality', desc: 'Inspected finishing & fabric' },
          { title: 'Easy Size Exchange', desc: 'Hassle-free 7-day policy' },
          { title: 'COD Available', desc: 'Nationwide doorstep delivery' },
          { title: 'Gift-Ready Packing', desc: 'Signature atelier wrapping' },
        ],
        promoLeft: {
          eyebrow: 'SEASONAL LOOKBOOK',
          title: 'Refined Everyday Wardrobe',
          subtitle: 'Versatile cuts made for effortless transitions.',
          cta: 'Explore Edit',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=80',
        },
        promoRight: {
          eyebrow: 'OCCASION EDIT',
          title: 'Festive & Evening Statements',
          subtitle: 'Elevated textures crafted to stand apart.',
          cta: 'Shop Occasion',
          url: '/campaigns',
          image:
            'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1000&q=80',
        },
        categoryTitle: 'Shop by Department',
        productTitle: 'Editorial Picks',
        productTitle2: 'New Season Arrivals',
        ctaTitle: 'Curated style, delivered to your door.',
        ctaSubtitle: 'Shop timeless silhouettes with easy exchange and nationwide COD.',
        ctaBg: '#141414',
        ctaBtnBg: '#FFFFFF',
        ctaBtnColor: '#141414',
      };
    }
    case 'kasa': {
      const cfg = { ...DEFAULT_KASA_CONFIG, ...(safe.kasa || {}) };
      return {
        themeId,
        primary: cfg.primaryColor || '#B85D3B',
        primaryText: '#FFFFFF',
        accent: '#5F6F5E',
        canvas: cfg.canvasColor || '#F7F3ED',
        surface: '#FFFFFF',
        tint: '#EFE8DF',
        ink: cfg.inkColor || '#2A241E',
        muted: '#6C6055',
        darkBg: '#231F1B',
        headingFont: 'Cormorant Garamond',
        bodyFont: 'Plus Jakarta Sans',
        ticker:
          cfg.announcementText ||
          'KASA ATELIER  ·  HEIRLOOM TIMBER, CERAMICS & LINENS  ·  WHITE-GLOVE DELIVERY IN DHAKA',
        eyebrow: cfg.heroEyebrow || 'AUTUMN / WINTER COLLECTION · NO. 04',
        heroTitle: cfg.heroTitle || 'Timeless form for quiet living.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Heirloom solid timber furniture, kiln-fired ceramics, and tactile natural linens — thoughtfully crafted to warm every corner of your home.',
        heroPrimaryCta: 'Explore Collection',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Seasonal Sets',
        heroSecondaryUrl: '/campaigns',
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1400&q=85',
        trustItems: [
          { title: 'Artisan Crafted', desc: 'Solid timber & natural stone' },
          { title: 'Careful Packaging', desc: 'Damage-free fragile transit' },
          { title: 'COD & Online Pay', desc: 'Flexible checkout options' },
          { title: 'Styling Guidance', desc: 'Dedicated interior care team' },
        ],
        promoLeft: {
          eyebrow: 'LIVING ROOM',
          title: 'Sculptural Chairs & Side Tables',
          subtitle: 'Warm travertine tones paired with brushed brass accents.',
          cta: 'Shop Living',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80',
        },
        promoRight: {
          eyebrow: 'TABLE & CERAMICS',
          title: 'Kiln-Fired Vessels & Linens',
          subtitle: 'Tactile objects that turn daily rituals into calm moments.',
          cta: 'Shop Decor',
          url: '/shop?sort=newest',
          image:
            'https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=1000&q=80',
        },
        categoryTitle: 'Shop by Room',
        productTitle: 'Atelier Highlights',
        productTitle2: 'New Objects',
        ctaTitle: 'Shape a calmer, warmer home.',
        ctaSubtitle: 'Handpicked furniture, lighting, and decor delivered safely nationwide.',
        ctaBg: '#231F1B',
        ctaBtnBg: '#B85D3B',
        ctaBtnColor: '#FFFFFF',
      };
    }
    case 'folio': {
      const cfg = { ...DEFAULT_FOLIO_CONFIG, ...(safe.folio || {}) };
      return {
        themeId,
        primary: cfg.primaryColor || '#1E3F35',
        primaryText: '#FFFFFF',
        accent: '#9B2C2C',
        canvas: cfg.canvasColor || '#FBF9F4',
        surface: '#FFFFFF',
        tint: '#F2EFE6',
        ink: cfg.inkColor || '#1C2321',
        muted: '#575E5B',
        darkBg: '#142B24',
        headingFont: 'Playfair Display',
        bodyFont: 'Plus Jakarta Sans',
        ticker:
          cfg.announcementText ||
          'FOLIO & QUILL BOOKSHOP  ·  CLOTHBOUND EDITIONS & FINE STATIONERY  ·  FREE BOOKMARK WITH EVERY ORDER',
        eyebrow: cfg.heroEyebrow || 'EX LIBRIS · CURATED BOOKSHOP & PAPER GOODS',
        heroTitle: cfg.heroTitle || 'Stories worth keeping on every shelf.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Discover clothbound editions, thought-provoking non-fiction, fountain-pen friendly notebooks, and desk instruments chosen by avid readers.',
        heroPrimaryCta: 'Browse Bookshop',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Curated Bundles',
        heroSecondaryUrl: '/campaigns',
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1400&q=85',
        trustItems: [
          { title: '100% Authentic Print', desc: 'Crisp binding & archival paper' },
          { title: 'Gift-Wrapped Dispatch', desc: 'Ribboned kraft parcel option' },
          { title: 'Cash on Delivery', desc: 'Across all 64 districts' },
          { title: 'Free Bookmark', desc: 'Included with every book order' },
        ],
        promoLeft: {
          eyebrow: 'LITERARY EDITIONS',
          title: 'Modern Classics & Non-Fiction',
          subtitle: 'Enduring voices selected by our reading room editors.',
          cta: 'Explore Books',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1000&q=80',
        },
        promoRight: {
          eyebrow: 'DESK & PAPER',
          title: 'Archival Journals & Fine Pens',
          subtitle: 'Ruled, dotted, and blank notebooks made for daily reflection.',
          cta: 'Shop Stationery',
          url: '/shop?sort=newest',
          image:
            'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1000&q=80',
        },
        categoryTitle: 'Browse the Stacks',
        productTitle: 'Librarian Picks',
        productTitle2: 'New on the Shelves',
        ctaTitle: 'Build a personal library that lasts.',
        ctaSubtitle: 'Fine editions and desk essentials packed with care and delivered nationwide.',
        ctaBg: '#142B24',
        ctaBtnBg: '#B8863B',
        ctaBtnColor: '#FFFFFF',
      };
    }
    case 'circuitpro': {
      const cfg = { ...DEFAULT_CIRCUITPRO_CONFIG, ...(safe.circuitpro || {}) };
      return {
        themeId,
        primary: '#FED700',
        primaryText: '#333E48',
        accent: '#0062BD',
        canvas: '#FFFFFF',
        surface: '#FFFFFF',
        tint: '#F5F5F5',
        ink: '#333E48',
        muted: '#6B7280',
        darkBg: '#333E48',
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'Plus Jakarta Sans',
        ticker:
          cfg.announcementText ||
          'OFFICIAL SEALED WARRANTY  ·  SAME-DAY DHAKA DISPATCH  ·  0% EMI ON SELECT HARDWARE',
        eyebrow: cfg.heroEyebrow || 'THE NEW STANDARD',
        heroTitle: cfg.heroTitle || 'Under favorable smartwatches & tech',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Discover authentic laptops, smartphones, headphones & smart home gear with official warranty and fast nationwide delivery.',
        heroPrimaryCta: 'Start Buying',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Flash Deals',
        heroSecondaryUrl: '/campaigns',
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=1200&q=85',
        trustItems: [
          { title: 'Official Warranty', desc: '100% sealed authentic gear' },
          { title: 'Fast Delivery', desc: 'Same-day dispatch in Dhaka' },
          { title: 'Easy Returns', desc: '7-day replacement guarantee' },
          { title: 'Tech Support', desc: 'Dedicated specialist helpdesk' },
        ],
        promoLeft: {
          eyebrow: 'AUDIO & WEARABLES',
          title: 'Catch Big Deals on Headphones',
          subtitle: 'Active noise cancelling headsets & wireless buds.',
          cta: 'Shop Audio',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80',
        },
        promoRight: {
          eyebrow: 'SMART DEVICES',
          title: 'Flagship Gadgets & Accessories',
          subtitle: 'High-speed chargers, hubs, watches & everyday tech.',
          cta: 'View Deals',
          url: '/campaigns',
          image:
            'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
        },
        categoryTitle: 'Top Tech Categories',
        productTitle: 'Featured & Best Sellers',
        productTitle2: 'New Tech Arrivals',
        ctaTitle: 'Upgrade your everyday tech setup.',
        ctaSubtitle: 'Genuine electronics with official warranty and fast COD delivery.',
        ctaBg: '#333E48',
        ctaBtnBg: '#FED700',
        ctaBtnColor: '#333E48',
      };
    }
    case 'marketplace': {
      const cfg = { ...DEFAULT_MARKETPLACE_CONFIG, ...(safe.marketplace || {}) };
      return {
        themeId,
        primary: cfg.primaryColor || '#EA580C',
        primaryText: '#FFFFFF',
        accent: '#0F172A',
        canvas: cfg.canvasColor || '#F3F4F6',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#FFF7ED',
        ink: cfg.inkColor || '#0F172A',
        muted: cfg.mutedColor || '#64748B',
        darkBg: '#0F172A',
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'Plus Jakarta Sans',
        ticker:
          cfg.utilityPromoText ||
          'NATIONWIDE FAST DELIVERY  ·  100% AUTHENTIC GUARANTEE  ·  FREE DELIVERY OVER ৳2,500',
        eyebrow: 'MEGA MARKETPLACE',
        heroTitle: cfg.flashDealsTitle || 'Flash Deals & Mega Offers',
        heroSubtitle:
          cfg.flashDealsSubtitle ||
          'Unbeatable everyday prices across electronics, fashion, home & essentials with Cash on Delivery.',
        heroPrimaryCta: 'Shop All Deals',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Live Campaigns',
        heroSecondaryUrl: '/campaigns',
        heroImage:
          cfg.sidePromos?.[0]?.imageUrl ||
          'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1300&q=80',
        trustItems: [
          { title: 'Fast Shipping', desc: 'Across all 64 districts' },
          { title: '100% Authentic', desc: 'Verified quality check' },
          { title: 'Cash on Delivery', desc: 'Pay at your doorstep' },
          { title: 'Easy Returns', desc: '7-day buyer protection' },
        ],
        promoLeft: {
          eyebrow: cfg.midBanners?.[0]?.eyebrow || 'WEEKEND SUPER SAVER',
          title: cfg.midBanners?.[0]?.title || 'Smart Watches & Everyday Accessories',
          subtitle:
            cfg.midBanners?.[0]?.subtitle || 'Verified authentic gear with fast Cash on Delivery.',
          cta: cfg.midBanners?.[0]?.ctaText || 'Grab Offer',
          url: cfg.midBanners?.[0]?.linkUrl || '/shop',
          image:
            cfg.midBanners?.[0]?.imageUrl ||
            'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
        },
        promoRight: {
          eyebrow: cfg.midBanners?.[1]?.eyebrow || 'EXCLUSIVE CAMPAIGNS',
          title: cfg.midBanners?.[1]?.title || 'Fashion & Lifestyle Picks',
          subtitle:
            cfg.midBanners?.[1]?.subtitle || 'Trending collections at unbeatable marketplace pricing.',
          cta: cfg.midBanners?.[1]?.ctaText || 'Explore Now',
          url: cfg.midBanners?.[1]?.linkUrl || '/campaigns',
          image:
            cfg.midBanners?.[1]?.imageUrl ||
            'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=900&q=80',
        },
        categoryTitle: 'Shop Categories',
        productTitle: 'Flash Deals & Top Picks',
        productTitle2: 'Just For You',
        ctaTitle: 'Everything you need, all in one place.',
        ctaSubtitle: 'Shop verified products with Cash on Delivery and fast nationwide shipping.',
        ctaBg: '#0F172A',
        ctaBtnBg: cfg.primaryColor || '#EA580C',
        ctaBtnColor: '#FFFFFF',
      };
    }
    case 'megabazaar': {
      const cfg = { ...DEFAULT_MEGABAZAAR_CONFIG, ...(safe.megabazaar || {}) };
      return {
        themeId,
        primary: cfg.primaryColor || '#EE4D2D',
        primaryText: '#FFFFFF',
        accent: cfg.accentColor || '#F59E0B',
        canvas: cfg.canvasColor || '#F5F5F5',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#FFF1EE',
        ink: cfg.inkColor || '#1F2937',
        muted: cfg.mutedColor || '#6B7280',
        darkBg: '#1F2937',
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'Plus Jakarta Sans',
        ticker:
          cfg.announcementText ||
          'MEGA FLASH SALE LIVE NOW · UP TO 60% OFF · FREE SHIPPING VOUCHERS',
        eyebrow: 'MEGABAZAAR FLASH HUB',
        heroTitle: cfg.heroTitle || 'Mega Flash Deals Every Hour',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Lowest prices guaranteed with nationwide Cash on Delivery & instant vouchers.',
        heroPrimaryCta: 'Shop Flash Sale',
        heroPrimaryUrl: '/campaigns',
        heroSecondaryCta: 'Browse Store',
        heroSecondaryUrl: '/shop',
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1300&q=80',
        trustItems: [
          { title: 'Hourly Flash Deals', desc: 'Biggest savings daily' },
          { title: 'COD Nationwide', desc: 'Pay when you receive' },
          { title: 'Free Voucher Offers', desc: 'Extra cart discounts' },
          { title: 'Buyer Guarantee', desc: '7-day easy returns' },
        ],
        promoLeft: {
          eyebrow: 'TOP VOUCHERS',
          title: 'Daily Super Saver Picks',
          subtitle: 'Trending bestsellers marked down for a limited time.',
          cta: 'Grab Now',
          url: '/campaigns',
          image:
            'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=1000&q=80',
        },
        promoRight: {
          eyebrow: 'ALL DEPARTMENTS',
          title: 'Fashion, Tech & Home Deals',
          subtitle: 'Fast dispatch across Dhaka and outside Dhaka.',
          cta: 'Explore All',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=80',
        },
        categoryTitle: 'Mega Categories',
        productTitle: 'Mega Flash Picks',
        productTitle2: 'Daily Discoveries',
        ctaTitle: 'Don’t miss today’s flash drops.',
        ctaSubtitle: 'Claim vouchers and enjoy speedy nationwide delivery.',
        ctaBg: '#EE4D2D',
        ctaBtnBg: '#FFFFFF',
        ctaBtnColor: '#EE4D2D',
      };
    }
    case 'techmall': {
      const cfg = { ...DEFAULT_TECHMALL_CONFIG, ...(safe.techmall || {}) };
      return {
        themeId,
        primary: cfg.primaryColor || '#2563EB',
        primaryText: '#FFFFFF',
        accent: cfg.accentColor || '#06B6D4',
        canvas: cfg.canvasColor || '#F1F5F9',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#EFF6FF',
        ink: cfg.inkColor || '#0F172A',
        muted: cfg.mutedColor || '#475569',
        darkBg: '#0F172A',
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'Plus Jakarta Sans',
        ticker:
          cfg.announcementText ||
          'OFFICIAL WARRANTY · SAME-DAY DHAKA DISPATCH · 0% EMI ON SELECT GEAR',
        eyebrow: cfg.heroEyebrow || 'NEXTECH FLAGSHIP DROP',
        heroTitle: cfg.heroTitle || 'Precision gear engineered for modern life.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Verified authentic electronics, gadgets, and everyday essentials with official warranty.',
        heroPrimaryCta: 'Shop Flagship Gear',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Special Offers',
        heroSecondaryUrl: '/campaigns',
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1300&q=80',
        trustItems: [
          { title: 'Official Warranty', desc: '100% authentic tech' },
          { title: 'Same-Day Dispatch', desc: 'Dhaka express shipping' },
          { title: '0% EMI Ready', desc: 'Flexible payment options' },
          { title: 'Expert Support', desc: 'Pre & post-sale help' },
        ],
        promoLeft: {
          eyebrow: 'PRO WORKSPACE',
          title: 'Accessories & Smart Setup',
          subtitle: 'Curated tools built for productivity and focus.',
          cta: 'Shop Setup',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1000&q=80',
        },
        promoRight: {
          eyebrow: 'SOUND & MOBILITY',
          title: 'Headphones & Smartwatches',
          subtitle: 'Seamless connectivity wherever your day takes you.',
          cta: 'Explore Gear',
          url: '/campaigns',
          image:
            'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=1000&q=80',
        },
        categoryTitle: 'Shop Tech Departments',
        productTitle: 'Flagship Best Sellers',
        productTitle2: 'New Releases',
        ctaTitle: 'Performance gear, backed by warranty.',
        ctaSubtitle: 'Shop NexTech Mall with fast nationwide delivery and COD.',
        ctaBg: '#0F172A',
        ctaBtnBg: '#2563EB',
        ctaBtnColor: '#FFFFFF',
      };
    }
    case 'velvetmart': {
      const cfg = { ...DEFAULT_VELVETMART_CONFIG, ...(safe.velvetmart || {}) };
      return {
        themeId,
        primary: cfg.primaryColor || '#3730A3',
        primaryText: '#FFFFFF',
        accent: cfg.accentColor || '#D97706',
        canvas: cfg.canvasColor || '#F8F9FC',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#EEF2FF',
        ink: cfg.inkColor || '#18181B',
        muted: cfg.mutedColor || '#52525B',
        darkBg: '#1E1B4B',
        headingFont: 'Playfair Display',
        bodyFont: 'Plus Jakarta Sans',
        ticker:
          cfg.announcementText ||
          'VELVETMART PRIME · FREE EXPRESS DELIVERY OVER ৳1,800 · 5% MEMBER CASHBACK',
        eyebrow: cfg.heroEyebrow || 'PRIME DEPARTMENT STORE',
        heroTitle: cfg.heroTitle || 'Everything you love, curated in one elevated mall.',
        heroSubtitle:
          cfg.heroSubtitle ||
          'Shop verified sellers across every department with effortless returns and Prime member perks.',
        heroPrimaryCta: 'Shop Prime Mall',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Member Deals',
        heroSecondaryUrl: '/campaigns',
        heroImage:
          cfg.heroImageUrl ||
          'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1300&q=80',
        trustItems: [
          { title: 'Prime Express', desc: 'Fast nationwide delivery' },
          { title: 'Verified Quality', desc: 'Curated departments' },
          { title: 'Cash on Delivery', desc: 'Shop risk-free daily' },
          { title: 'Effortless Returns', desc: '7-day easy policy' },
        ],
        promoLeft: {
          eyebrow: 'PRIME SELECTION',
          title: 'Style, Beauty & Everyday Picks',
          subtitle: 'Elevated essentials chosen for value and quality.',
          cta: 'Explore Prime',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1000&q=80',
        },
        promoRight: {
          eyebrow: 'SEASONAL OFFERS',
          title: 'Member Exclusive Bundles',
          subtitle: 'Save more on multi-item sets and flash offers.',
          cta: 'View Offers',
          url: '/campaigns',
          image:
            'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1000&q=80',
        },
        categoryTitle: 'Browse Departments',
        productTitle: 'Prime Best Sellers',
        productTitle2: 'New In Store',
        ctaTitle: 'Elevated everyday shopping.',
        ctaSubtitle: 'Discover curated quality across every department with nationwide COD.',
        ctaBg: '#1E1B4B',
        ctaBtnBg: '#D97706',
        ctaBtnColor: '#FFFFFF',
      };
    }
    default: {
      const cfg = { ...DEFAULT_ROSE_CONFIG, ...(safe.default || {}) };
      return {
        themeId: 'default',
        primary: cfg.primaryColor || '#BA566F',
        primaryText: '#FFFFFF',
        accent: '#9C4258',
        canvas: cfg.canvasColor || '#FAF8F6',
        surface: '#FFFFFF',
        tint: cfg.tintColor || '#F9F0F2',
        ink: cfg.inkColor || '#272023',
        muted: cfg.mutedColor || '#5C4F54',
        darkBg: '#272023',
        headingFont: 'Playfair Display',
        bodyFont: 'Plus Jakarta Sans',
        ticker:
          cfg.announcementText ||
          'Free delivery over ৳2,500 · Cash on Delivery nationwide · Code ROSE10',
        eyebrow: 'SIGNATURE BOUTIQUE EDIT',
        heroTitle: 'Timeless pieces crafted for everyday elegance.',
        heroSubtitle:
          'Discover hand-picked jewelry, gifts, and lifestyle essentials wrapped with boutique care and delivered across Bangladesh.',
        heroPrimaryCta: 'Shop Collection',
        heroPrimaryUrl: '/shop',
        heroSecondaryCta: 'Live Offers',
        heroSecondaryUrl: '/campaigns',
        heroImage:
          'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1400&q=85',
        trustItems: [
          { title: 'Boutique Packaging', desc: 'Gift-ready on every order' },
          { title: 'Cash on Delivery', desc: 'Pay safely at doorstep' },
          { title: 'Fast Dhaka Delivery', desc: '24–48 hours dispatch' },
          { title: '7-Day Exchange', desc: 'Easy return guarantee' },
        ],
        promoLeft: {
          eyebrow: 'BESTSELLING EDIT',
          title: 'Signature Everyday Favorites',
          subtitle: 'Subtle rose-gold elegance made to pair with everything.',
          cta: 'Explore Now',
          url: '/shop',
          image:
            'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1000&q=80',
        },
        promoRight: {
          eyebrow: 'GIFT SETS',
          title: 'Curated Combos & Offers',
          subtitle: 'Celebrate special moments with effortless gift boxes.',
          cta: 'View Combos',
          url: '/campaigns',
          image:
            'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=1000&q=80',
        },
        categoryTitle: 'Best Categories',
        productTitle: 'For You',
        productTitle2: 'New Arrivals',
        ctaTitle: 'Made to shine, delivered with care.',
        ctaSubtitle: 'Enjoy Cash on Delivery nationwide and 24–48h dispatch inside Dhaka.',
        ctaBg: '#272023',
        ctaBtnBg: '#BA566F',
        ctaBtnColor: '#FFFFFF',
      };
    }
  }
}

export function buildThemeHomepageBuilderData(themeId = 'default', siteThemeConfig = {}) {
  const t = resolveThemeProfile(themeId, siteThemeConfig);
  const googleFonts = Array.from(new Set([t.headingFont, t.bodyFont].filter(Boolean)));

  const secBase = (overrides = {}) => ({
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: true,
      maxWidth: '1280px',
      gap: '24px',
      columnsLayout: '100',
      background: { type: 'color', color: t.canvas, image: '', overlay: '' },
      padding: { desktop: '44px 24px', tablet: '32px 20px', mobile: '24px 16px' },
      borderRadius: '0px',
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
      ...overrides,
    },
    columns: [],
  });

  // 1. Marquee / Announcement Ticker
  const tickerSection = {
    ...secBase({
      boxed: false,
      maxWidth: '100%',
      padding: { desktop: '0px 0px', tablet: '0px 0px', mobile: '0px 0px' },
      background: { type: 'color', color: t.primary, image: '', overlay: '' },
      animation: { entrance: 'none', durationMs: 0, delayMs: 0 },
    }),
    columns: [
      {
        id: createId('col'),
        widthPct: 100,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'MARQUEE',
            content: { text: t.ticker },
            style: { backgroundColor: t.primary, color: t.primaryText },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 2. Hero Split Section (50/50 — fully editable heading, text, CTA buttons, image)
  const heroSection = {
    ...secBase({
      columnsLayout: '50-50',
      gap: '32px',
      background: { type: 'color', color: t.tint, image: '', overlay: '' },
      padding: { desktop: '56px 28px', tablet: '40px 20px', mobile: '28px 16px' },
      borderRadius: '24px',
    }),
    columns: [
      {
        id: createId('col'),
        widthPct: 50,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'HEADING',
            content: { text: t.eyebrow, tag: 'h6', link: '' },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: t.primary === '#FED700' ? '#0062BD' : t.primary,
              fontSize: { desktop: '12px', mobile: '11px' },
              fontWeight: '700',
              letterSpacing: '0.18em',
            },
            advanced: { margin: '0 0 10px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'HEADING',
            content: { text: t.heroTitle, tag: 'h1', link: '' },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: t.ink,
              fontFamily: t.headingFont,
              fontSize: { desktop: '44px', mobile: '30px' },
              fontWeight: '700',
              lineHeight: '1.12',
            },
            advanced: { margin: '0 0 14px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'RICH_TEXT',
            content: { html: `<p>${t.heroSubtitle}</p>` },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              color: t.muted,
              fontSize: { desktop: '16px', mobile: '14px' },
              lineHeight: '1.6',
            },
            advanced: { margin: '0 0 22px 0', cssClass: '', customCss: '' },
          },
          {
            id: createId('w'),
            widgetType: 'BUTTON',
            content: {
              label: t.heroPrimaryCta,
              url: t.heroPrimaryUrl,
              variant: 'SOLID',
              size: 'LG',
            },
            style: {
              align: { desktop: 'left', mobile: 'left' },
              backgroundColor: t.primary,
              color: t.primaryText,
              borderRadius: '9999px',
            },
            advanced: { margin: '0 0 8px 0', cssClass: '', customCss: '' },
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
              color: t.ink,
              borderRadius: '9999px',
            },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
      {
        id: createId('col'),
        widthPct: 50,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'IMAGE',
            content: {
              src: t.heroImage,
              alt: t.heroTitle,
              caption: '',
              link: t.heroPrimaryUrl,
            },
            style: {
              borderRadius: '20px',
              aspectRatio: '4/3',
              objectFit: 'cover',
            },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 3. Trust Strip Section
  const trustSection = {
    ...secBase({
      background: { type: 'color', color: t.surface, image: '', overlay: '' },
      padding: { desktop: '24px 20px', tablet: '20px 16px', mobile: '16px 12px' },
      borderRadius: '18px',
    }),
    columns: [
      {
        id: createId('col'),
        widthPct: 100,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'TRUST_STRIP',
            content: { skin: 'bar', items: t.trustItems },
            style: { color: t.ink, backgroundColor: t.surface },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 4. Live Category Grid Section
  const categorySection = {
    ...secBase({
      background: { type: 'color', color: t.canvas, image: '', overlay: '' },
      padding: { desktop: '40px 24px', tablet: '32px 20px', mobile: '24px 16px' },
    }),
    columns: [
      {
        id: createId('col'),
        widthPct: 100,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'CATEGORY_GRID',
            content: {
              eyebrow: 'BROWSE COLLECTIONS',
              title: t.categoryTitle,
              limit: 6,
              columns: 6,
              skin: themeId === 'kasa' || themeId === 'fashion' ? 'overlay' : 'circle',
            },
            style: { color: t.ink },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 5. Featured Products Grid (Interactive Tabs)
  const featuredProductsSection = {
    ...secBase({
      background: { type: 'color', color: t.surface, image: '', overlay: '' },
      padding: { desktop: '48px 24px', tablet: '36px 20px', mobile: '28px 16px' },
      borderRadius: '20px',
    }),
    columns: [
      {
        id: createId('col'),
        widthPct: 100,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'PRODUCT_GRID',
            content: {
              eyebrow: 'CURATED FOR YOU',
              title: t.productTitle,
              subtitle: 'Handpicked live products directly from your store catalog.',
              filter: 'FEATURED',
              limit: 8,
              columns: 4,
              showTabs: true,
              tabStyle: 'pills',
              showViewAll: true,
              viewAllLabel: 'View All Products →',
            },
            style: { color: t.ink },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 6. Dual Editorial / Promo Banners (50 / 50)
  const promoSection = {
    ...secBase({
      columnsLayout: '50-50',
      gap: '24px',
      background: { type: 'color', color: t.canvas, image: '', overlay: '' },
      padding: { desktop: '40px 24px', tablet: '32px 20px', mobile: '24px 16px' },
    }),
    columns: [t.promoLeft, t.promoRight].map((promo) => ({
      id: createId('col'),
      widthPct: 50,
      widgets: [
        {
          id: createId('w'),
          widgetType: 'IMAGE',
          content: {
            src: promo.image,
            alt: promo.title,
            caption: '',
            link: promo.url,
          },
          style: { borderRadius: '18px', aspectRatio: '16/10', objectFit: 'cover' },
          advanced: { margin: '0 0 14px 0', cssClass: '', customCss: '' },
        },
        {
          id: createId('w'),
          widgetType: 'HEADING',
          content: { text: promo.eyebrow, tag: 'h6', link: '' },
          style: {
            align: { desktop: 'left', mobile: 'left' },
            color: t.primary === '#FED700' ? '#0062BD' : t.primary,
            fontSize: { desktop: '11px', mobile: '10px' },
            fontWeight: '700',
            letterSpacing: '0.16em',
          },
          advanced: { margin: '0 0 4px 0', cssClass: '', customCss: '' },
        },
        {
          id: createId('w'),
          widgetType: 'HEADING',
          content: { text: promo.title, tag: 'h3', link: promo.url },
          style: {
            align: { desktop: 'left', mobile: 'left' },
            color: t.ink,
            fontFamily: t.headingFont,
            fontSize: { desktop: '24px', mobile: '20px' },
            fontWeight: '700',
          },
          advanced: { margin: '0 0 6px 0', cssClass: '', customCss: '' },
        },
        {
          id: createId('w'),
          widgetType: 'RICH_TEXT',
          content: { html: `<p>${promo.subtitle}</p>` },
          style: {
            align: { desktop: 'left', mobile: 'left' },
            color: t.muted,
            fontSize: { desktop: '14px', mobile: '13px' },
          },
          advanced: { margin: '0 0 14px 0', cssClass: '', customCss: '' },
        },
        {
          id: createId('w'),
          widgetType: 'BUTTON',
          content: { label: promo.cta, url: promo.url, variant: 'SOLID', size: 'SM' },
          style: {
            align: { desktop: 'left', mobile: 'left' },
            backgroundColor: t.darkBg,
            color: '#FFFFFF',
            borderRadius: '9999px',
          },
          advanced: { margin: '0', cssClass: '', customCss: '' },
        },
      ],
    })),
  };

  // 7. New Arrivals Live Product Grid
  const arrivalsSection = {
    ...secBase({
      background: { type: 'color', color: t.canvas, image: '', overlay: '' },
      padding: { desktop: '44px 24px', tablet: '32px 20px', mobile: '24px 16px' },
    }),
    columns: [
      {
        id: createId('col'),
        widthPct: 100,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'PRODUCT_GRID',
            content: {
              eyebrow: 'JUST LANDED',
              title: t.productTitle2,
              filter: 'NEWEST',
              limit: 4,
              columns: 4,
              showTabs: false,
              showViewAll: true,
              viewAllLabel: 'Shop All Arrivals →',
            },
            style: { color: t.ink },
            advanced: { margin: '0', cssClass: '', customCss: '' },
          },
        ],
      },
    ],
  };

  // 8. Testimonials + Final Theme CTA
  const ctaSection = {
    ...secBase({
      background: { type: 'color', color: t.ctaBg, image: '', overlay: '' },
      padding: { desktop: '56px 24px', tablet: '40px 20px', mobile: '32px 16px' },
      borderRadius: '24px',
    }),
    columns: [
      {
        id: createId('col'),
        widthPct: 100,
        widgets: [
          {
            id: createId('w'),
            widgetType: 'CTA',
            content: {
              skin: 'centered',
              eyebrow: getThemeLabel(t.themeId).toUpperCase(),
              title: t.ctaTitle,
              subtitle: t.ctaSubtitle,
              primaryLabel: t.heroPrimaryCta,
              primaryUrl: t.heroPrimaryUrl,
              secondaryLabel: t.heroSecondaryCta,
              secondaryUrl: t.heroSecondaryUrl,
            },
            style: {
              backgroundColor: t.ctaBg,
              color: '#FFFFFF',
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
      maxWidth: '1280px',
      background: t.canvas,
      customCss: '',
      googleFonts,
      customFonts: [],
      customIcons: [],
      sourceThemeId: t.themeId,
    },
    sections: [
      tickerSection,
      heroSection,
      trustSection,
      categorySection,
      featuredProductsSection,
      promoSection,
      arrivalsSection,
      ctaSection,
    ],
  };
}
