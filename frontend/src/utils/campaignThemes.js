export const CAMPAIGN_TYPES = [
  {
    id: 'DISCOUNT',
    label: 'Discount Sale',
    bnLabel: 'Discount Sale',
    desc: 'Flat % or fixed ৳ off across products, categories, or tiered spend levels.',
  },
  {
    id: 'BOGO',
    label: 'BOGO Sale (Buy X Get Y)',
    bnLabel: 'BOGO',
    desc: 'Buy X items & get Y free or discounted—same pool or specific gift product.',
  },
  {
    id: 'ORDER_BUMP',
    label: 'Order Bump Upsell',
    bnLabel: 'Order Bump',
    desc: '1-click special add-on card inside Cart & Checkout at a sharp offer price.',
  },
  {
    id: 'NOMINAL_UNLOCK',
    label: 'Nominal Price Unlock',
    bnLabel: 'Nominal Offer',
    desc: 'Offer a hero item at ৳1/৳19 only if customer orders/pays a minimum amount.',
  },
  {
    id: 'FLASH_SALE',
    label: 'Urgency Flash Drop',
    bnLabel: 'Flash Sale',
    desc: 'Time-boxed flash drop with countdown timer & max-qty per order limits.',
  },
  {
    id: 'BUNDLE',
    label: 'Combo Bundle',
    bnLabel: 'Combo Bundle',
    desc: 'Combine multiple products into a single special combo price.',
  },
  {
    id: 'FREE_SHIPPING',
    label: 'Free Shipping / Min Cart Rule',
    bnLabel: 'Shipping / Rule',
    desc: 'Unlock free delivery or enforce minimum checkout spend rules.',
  },
];

export const CAMPAIGN_THEMES = [
  {
    id: 'rose-editorial',
    name: 'Rose Editorial Boutique',
    categoryTag: 'Split Editorial',
    layoutLabel: '7/5 Split Hero + Portrait Cards',
    recommendedFor: ['DISCOUNT', 'BUNDLE', 'FREE_SHIPPING'],
    layoutVariant: 'editorial-split',
    description: 'Warm ivory canvas, espresso charcoal anchors, and dusty rosewood highlights.',
    swatches: ['#FAF7F5', '#FFFFFF', '#C25972', '#1F171A'],
    defaultBanner:
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1440&q=80',
    tokens: {
      pageWrap: 'bg-[#FAF7F5] text-[#1F171A]',
      ticker: 'bg-[#1F171A] text-[#FAF7F5]',
      heroShell: 'rounded-3xl border border-[#E6DCDF] bg-[#1F171A] text-[#FAF7F5]',
      badge: 'bg-[#F9EEF1] text-[#A44259] border border-[#C25972]/30',
      headline: 'font-serif text-[#FAF7F5]',
      subheadline: 'text-[#FAF7F5]/85',
      ctaBtn: 'bg-[#C25972] text-white hover:bg-[#A44259]',
      countdownBox: 'bg-white/95 text-[#1F171A] border border-[#E6DCDF]',
      countdownAccent: 'text-[#C25972]',
      logicCard: 'rounded-2xl border border-[#E6DCDF] bg-white text-[#1F171A]',
      logicPill: 'bg-[#F9EEF1] text-[#A44259]',
      highlightCard: 'rounded-2xl border border-[#E6DCDF] bg-white text-[#1F171A]',
      productCard: 'rounded-2xl border border-[#E6DCDF] bg-white hover:border-[#C25972]',
      productPrice: 'text-[#C25972]',
      productBtn: 'bg-[#1F171A] text-[#FAF7F5] hover:bg-[#C25972]',
      specialPanel: 'rounded-3xl border-2 border-[#C25972]/40 bg-gradient-to-br from-[#F9EEF1] via-white to-[#FAF7F5]',
      progressFill: 'bg-[#C25972]',
      termsBox: 'border-[#E6DCDF] bg-white text-[#6B5B61]',
    },
  },
  {
    id: 'midnight-luxe',
    name: 'Midnight Luxe Drop',
    categoryTag: 'Centered VIP Spotlight',
    layoutLabel: 'Centered Hero + Floating Timer + 3-Col Gallery',
    recommendedFor: ['FLASH_SALE', 'NOMINAL_UNLOCK', 'DISCOUNT'],
    layoutVariant: 'spotlight-center',
    description: 'Deep obsidian surface with champagne gold typography for VIP & midnight drops.',
    swatches: ['#0B0B10', '#161620', '#D4AF37', '#F8FAFC'],
    defaultBanner:
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1440&q=80',
    tokens: {
      pageWrap: 'bg-[#0B0B10] text-[#F8FAFC]',
      ticker: 'bg-[#D4AF37] text-[#0B0B10]',
      heroShell: 'rounded-3xl border border-[#D4AF37]/30 bg-[#12121A] text-white',
      badge: 'bg-[#D4AF37]/20 text-[#FDE68A] border border-[#D4AF37]/40',
      headline: 'font-serif text-white',
      subheadline: 'text-slate-300',
      ctaBtn: 'bg-[#D4AF37] text-[#0B0B10] hover:bg-[#FDE68A]',
      countdownBox: 'bg-[#1A1A26] text-[#FDE68A] border border-[#D4AF37]/35',
      countdownAccent: 'text-[#D4AF37]',
      logicCard: 'rounded-2xl border border-white/10 bg-[#14141E] text-white',
      logicPill: 'bg-[#D4AF37]/15 text-[#FDE68A]',
      highlightCard: 'rounded-2xl border border-white/10 bg-[#14141E] text-slate-200',
      productCard: 'rounded-2xl border border-white/10 bg-[#151520] text-white hover:border-[#D4AF37]',
      productPrice: 'text-[#FDE68A]',
      productBtn: 'bg-[#D4AF37] text-[#0B0B10] hover:bg-white',
      specialPanel: 'rounded-3xl border border-[#D4AF37]/45 bg-gradient-to-br from-[#1C1810] via-[#14141E] to-[#0B0B10] text-white',
      progressFill: 'bg-[#D4AF37]',
      termsBox: 'border-white/10 bg-[#14141E] text-slate-400',
    },
  },
  {
    id: 'flash-crimson',
    name: 'Urgent Flash Crimson',
    categoryTag: 'Sticky Sidebar Funnel',
    layoutLabel: 'Sticky Timer/Rules Sidebar + Stock Meter Grid',
    recommendedFor: ['FLASH_SALE', 'NOMINAL_UNLOCK'],
    layoutVariant: 'urgency-sidebar',
    description: 'High-contrast crimson & charcoal layout built for rapid conversion & countdown urgency.',
    swatches: ['#FFF5F5', '#FFFFFF', '#DC2626', '#18181B'],
    defaultBanner:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1440&q=80',
    tokens: {
      pageWrap: 'bg-[#FFF7F7] text-[#18181B]',
      ticker: 'bg-[#DC2626] text-white',
      heroShell: 'rounded-3xl border border-red-200 bg-[#18181B] text-white',
      badge: 'bg-[#DC2626] text-white border border-red-400/50',
      headline: 'font-sans font-extrabold tracking-tight text-white',
      subheadline: 'text-zinc-200',
      ctaBtn: 'bg-[#DC2626] text-white hover:bg-[#B91C1C]',
      countdownBox: 'bg-[#18181B] text-white border border-red-500/40',
      countdownAccent: 'text-[#EF4444]',
      logicCard: 'rounded-2xl border border-red-200 bg-white text-[#18181B]',
      logicPill: 'bg-red-100 text-red-700',
      highlightCard: 'rounded-2xl border border-red-100 bg-white text-[#18181B]',
      productCard: 'rounded-2xl border border-red-100 bg-white hover:border-[#DC2626]',
      productPrice: 'text-[#DC2626]',
      productBtn: 'bg-[#DC2626] text-white hover:bg-[#18181B]',
      specialPanel: 'rounded-3xl border-2 border-[#DC2626] bg-gradient-to-br from-red-50 via-white to-amber-50',
      progressFill: 'bg-[#DC2626]',
      termsBox: 'border-red-100 bg-white text-zinc-600',
    },
  },
  {
    id: 'bogo-carnival',
    name: 'BOGO Pop Bento',
    categoryTag: 'Bento 8/4 Funnel',
    layoutLabel: 'Bento Hero + Side Unlock Card + Horizontal Cards',
    recommendedFor: ['BOGO', 'BUNDLE'],
    layoutVariant: 'bento-funnel',
    description: 'Vibrant rose-coral & berry contrast designed to spotlight 1+1 and Buy X Get Y offers.',
    swatches: ['#FFF1F5', '#FFFFFF', '#E11D48', '#27131C'],
    defaultBanner:
      'https://images.unsplash.com/photo-1483985988635-f677718c8b12?auto=format&fit=crop&w=1440&q=80',
    tokens: {
      pageWrap: 'bg-[#FFF5F8] text-[#27131C]',
      ticker: 'bg-[#E11D48] text-white',
      heroShell: 'rounded-3xl border border-rose-200 bg-[#27131C] text-white',
      badge: 'bg-amber-300 text-[#27131C] border border-amber-200',
      headline: 'font-serif text-white',
      subheadline: 'text-rose-100',
      ctaBtn: 'bg-[#E11D48] text-white hover:bg-[#BE123C]',
      countdownBox: 'bg-white text-[#27131C] border border-rose-200',
      countdownAccent: 'text-[#E11D48]',
      logicCard: 'rounded-2xl border border-rose-200 bg-white text-[#27131C]',
      logicPill: 'bg-rose-100 text-[#BE123C]',
      highlightCard: 'rounded-2xl border border-rose-200 bg-white text-[#27131C]',
      productCard: 'rounded-2xl border border-rose-200 bg-white hover:border-[#E11D48]',
      productPrice: 'text-[#E11D48]',
      productBtn: 'bg-[#E11D48] text-white hover:bg-[#27131C]',
      specialPanel: 'rounded-3xl border-2 border-dashed border-[#E11D48] bg-white',
      progressFill: 'bg-[#E11D48]',
      termsBox: 'border-rose-200 bg-white text-[#6B5B61]',
    },
  },
  {
    id: 'eid-festive-gold',
    name: 'Festive Heritage Gold',
    categoryTag: 'Split Editorial',
    layoutLabel: '7/5 Split Hero + Festive Cards',
    recommendedFor: ['DISCOUNT', 'BOGO', 'BUNDLE', 'FREE_SHIPPING'],
    layoutVariant: 'editorial-split',
    description: 'Deep emerald & warm festive gold on soft cream—crafted for Eid & grand seasonal sales.',
    swatches: ['#FFFDF7', '#064E3B', '#D97706', '#062C22'],
    defaultBanner:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1440&q=80',
    tokens: {
      pageWrap: 'bg-[#FFFDF7] text-[#062C22]',
      ticker: 'bg-[#064E3B] text-[#FDE68A]',
      heroShell: 'rounded-3xl border border-amber-200 bg-[#064E3B] text-[#FFFDF7]',
      badge: 'bg-[#D97706] text-white border border-amber-300/40',
      headline: 'font-serif text-[#FFFDF7]',
      subheadline: 'text-emerald-100',
      ctaBtn: 'bg-[#D97706] text-white hover:bg-[#B45309]',
      countdownBox: 'bg-[#FFFBEB] text-[#064E3B] border border-amber-300',
      countdownAccent: 'text-[#D97706]',
      logicCard: 'rounded-2xl border border-amber-200 bg-white text-[#062C22]',
      logicPill: 'bg-emerald-50 text-[#064E3B]',
      highlightCard: 'rounded-2xl border border-amber-200 bg-white text-[#062C22]',
      productCard: 'rounded-2xl border border-amber-200/80 bg-white hover:border-[#064E3B]',
      productPrice: 'text-[#064E3B]',
      productBtn: 'bg-[#064E3B] text-[#FDE68A] hover:bg-[#D97706] hover:text-white',
      specialPanel: 'rounded-3xl border-2 border-[#D97706]/50 bg-gradient-to-br from-amber-50 via-white to-emerald-50',
      progressFill: 'bg-[#064E3B]',
      termsBox: 'border-amber-200 bg-white text-emerald-900/70',
    },
  },
  {
    id: 'minimal-monochrome',
    name: 'Minimalist Magazine',
    categoryTag: 'Editorial Masthead',
    layoutLabel: 'Architectural Masthead + Numbered 3-Col Lookbook',
    recommendedFor: ['DISCOUNT', 'BUNDLE'],
    layoutVariant: 'magazine-minimal',
    description: 'Pure architectural white & obsidian black with hairline borders and studio focus.',
    swatches: ['#FFFFFF', '#F8FAFC', '#111111', '#52525B'],
    defaultBanner:
      'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1440&q=80',
    tokens: {
      pageWrap: 'bg-white text-[#111111]',
      ticker: 'bg-[#111111] text-white',
      heroShell: 'rounded-2xl border border-zinc-200 bg-[#111111] text-white',
      badge: 'bg-white text-[#111111] border border-zinc-200',
      headline: 'font-serif text-white',
      subheadline: 'text-zinc-300',
      ctaBtn: 'bg-white text-[#111111] hover:bg-zinc-200',
      countdownBox: 'bg-zinc-900 text-white border border-zinc-700',
      countdownAccent: 'text-white',
      logicCard: 'rounded-xl border border-zinc-200 bg-zinc-50 text-[#111111]',
      logicPill: 'bg-zinc-900 text-white',
      highlightCard: 'rounded-xl border border-zinc-200 bg-white text-[#111111]',
      productCard: 'rounded-xl border border-zinc-200 bg-white hover:border-[#111111]',
      productPrice: 'text-[#111111]',
      productBtn: 'bg-[#111111] text-white hover:bg-zinc-800',
      specialPanel: 'rounded-2xl border-2 border-[#111111] bg-zinc-50',
      progressFill: 'bg-[#111111]',
      termsBox: 'border-zinc-200 bg-zinc-50 text-zinc-600',
    },
  },
  {
    id: 'cyber-neon',
    name: 'Cyber Tech Surge',
    categoryTag: 'Sticky Sidebar Funnel',
    layoutLabel: 'Sticky Tech HUD Sidebar + Spec Cards',
    recommendedFor: ['FLASH_SALE', 'DISCOUNT', 'ORDER_BUMP'],
    layoutVariant: 'urgency-sidebar',
    description: 'Deep slate tech backdrop with electric cyan & violet accents for electronics drops.',
    swatches: ['#090D16', '#111827', '#06B6D4', '#E2E8F0'],
    defaultBanner:
      'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1440&q=80',
    tokens: {
      pageWrap: 'bg-[#090D16] text-slate-100',
      ticker: 'bg-gradient-to-r from-cyan-600 to-violet-600 text-white',
      heroShell: 'rounded-3xl border border-cyan-500/30 bg-[#0F172A] text-white',
      badge: 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40',
      headline: 'font-sans font-extrabold text-white',
      subheadline: 'text-slate-300',
      ctaBtn: 'bg-cyan-400 text-slate-950 hover:bg-cyan-300',
      countdownBox: 'bg-slate-900 text-cyan-300 border border-cyan-500/35',
      countdownAccent: 'text-cyan-400',
      logicCard: 'rounded-2xl border border-slate-800 bg-[#111827] text-slate-100',
      logicPill: 'bg-cyan-500/15 text-cyan-300',
      highlightCard: 'rounded-2xl border border-slate-800 bg-[#111827] text-slate-200',
      productCard: 'rounded-2xl border border-slate-800 bg-[#111827] text-white hover:border-cyan-400',
      productPrice: 'text-cyan-300',
      productBtn: 'bg-cyan-400 text-slate-950 hover:bg-white',
      specialPanel: 'rounded-3xl border border-cyan-400/40 bg-gradient-to-br from-slate-900 via-[#0F172A] to-cyan-950/40 text-white',
      progressFill: 'bg-cyan-400',
      termsBox: 'border-slate-800 bg-[#111827] text-slate-400',
    },
  },
  {
    id: 'botanical-sage',
    name: 'Organic Sage Lookbook',
    categoryTag: 'Editorial Masthead',
    layoutLabel: 'Clean Masthead + Wide Banner + Numbered Grid',
    recommendedFor: ['BUNDLE', 'FREE_SHIPPING', 'DISCOUNT'],
    layoutVariant: 'magazine-minimal',
    description: 'Calming natural linen, forest sage green, and warm terracotta touches.',
    swatches: ['#F6F7F2', '#FFFFFF', '#2D5A47', '#1E2D26'],
    defaultBanner:
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1440&q=80',
    tokens: {
      pageWrap: 'bg-[#F6F7F2] text-[#1E2D26]',
      ticker: 'bg-[#2D5A47] text-[#F6F7F2]',
      heroShell: 'rounded-3xl border border-[#D4DDD6] bg-[#1E2D26] text-white',
      badge: 'bg-[#E3EDE7] text-[#2D5A47] border border-[#2D5A47]/20',
      headline: 'font-serif text-white',
      subheadline: 'text-emerald-50/85',
      ctaBtn: 'bg-[#2D5A47] text-white hover:bg-[#1E2D26]',
      countdownBox: 'bg-white text-[#1E2D26] border border-[#D4DDD6]',
      countdownAccent: 'text-[#2D5A47]',
      logicCard: 'rounded-2xl border border-[#D4DDD6] bg-white text-[#1E2D26]',
      logicPill: 'bg-[#E3EDE7] text-[#2D5A47]',
      highlightCard: 'rounded-2xl border border-[#D4DDD6] bg-white text-[#1E2D26]',
      productCard: 'rounded-2xl border border-[#D4DDD6] bg-white hover:border-[#2D5A47]',
      productPrice: 'text-[#2D5A47]',
      productBtn: 'bg-[#2D5A47] text-white hover:bg-[#1E2D26]',
      specialPanel: 'rounded-3xl border-2 border-[#2D5A47]/40 bg-gradient-to-br from-[#E3EDE7]/60 via-white to-[#F6F7F2]',
      progressFill: 'bg-[#2D5A47]',
      termsBox: 'border-[#D4DDD6] bg-white text-[#4E6359]',
    },
  },
  {
    id: 'order-bump-studio',
    name: 'Conversion Unlock Bento',
    categoryTag: 'Bento 8/4 Funnel',
    layoutLabel: 'Bento Hero + Live Step Funnel + Split Cards',
    recommendedFor: ['NOMINAL_UNLOCK', 'ORDER_BUMP'],
    layoutVariant: 'bento-funnel',
    description: 'Progress-based offer layout for tiered deals and cart add-ons.',
    swatches: ['#FAF7F5', '#FFFFFF', '#B45309', '#1F171A'],
    defaultBanner:
      'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1440&q=80',
    tokens: {
      pageWrap: 'bg-[#FAF7F5] text-[#1F171A]',
      ticker: 'bg-[#1F171A] text-amber-300',
      heroShell: 'rounded-3xl border border-amber-300/60 bg-[#1F171A] text-white',
      badge: 'bg-amber-400 text-[#1F171A] border border-amber-300',
      headline: 'font-serif text-white',
      subheadline: 'text-amber-50/90',
      ctaBtn: 'bg-amber-500 text-[#1F171A] hover:bg-amber-400',
      countdownBox: 'bg-white text-[#1F171A] border border-amber-200',
      countdownAccent: 'text-amber-600',
      logicCard: 'rounded-2xl border-2 border-amber-300/70 bg-white text-[#1F171A]',
      logicPill: 'bg-amber-100 text-amber-900',
      highlightCard: 'rounded-2xl border border-[#E6DCDF] bg-white text-[#1F171A]',
      productCard: 'rounded-2xl border border-[#E6DCDF] bg-white hover:border-amber-500',
      productPrice: 'text-amber-700',
      productBtn: 'bg-[#1F171A] text-white hover:bg-amber-600',
      specialPanel: 'rounded-3xl border-2 border-amber-500 bg-gradient-to-br from-amber-50 via-white to-[#F9EEF1]',
      progressFill: 'bg-amber-500',
      termsBox: 'border-[#E6DCDF] bg-white text-[#6B5B61]',
    },
  },
  {
    id: 'royal-velvet',
    name: 'Royal Plum Spotlight',
    categoryTag: 'Centered VIP Spotlight',
    layoutLabel: 'Centered VIP Hero + Floating Countdown + 3-Col Gallery',
    recommendedFor: ['BUNDLE', 'NOMINAL_UNLOCK', 'BOGO'],
    layoutVariant: 'spotlight-center',
    description: 'Deep royal plum paired with soft blush ivory and antique gold accents.',
    swatches: ['#2E1065', '#FAF5FF', '#C026D3', '#F5D0FE'],
    defaultBanner:
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1440&q=80',
    tokens: {
      pageWrap: 'bg-[#FAF5FF] text-[#2E1065]',
      ticker: 'bg-[#2E1065] text-fuchsia-200',
      heroShell: 'rounded-3xl border border-purple-300/40 bg-[#2E1065] text-white',
      badge: 'bg-fuchsia-200 text-[#2E1065] border border-fuchsia-300',
      headline: 'font-serif text-white',
      subheadline: 'text-purple-100',
      ctaBtn: 'bg-fuchsia-500 text-white hover:bg-fuchsia-600',
      countdownBox: 'bg-white text-[#2E1065] border border-purple-200',
      countdownAccent: 'text-fuchsia-600',
      logicCard: 'rounded-2xl border border-purple-200 bg-white text-[#2E1065]',
      logicPill: 'bg-purple-100 text-[#2E1065]',
      highlightCard: 'rounded-2xl border border-purple-200 bg-white text-[#2E1065]',
      productCard: 'rounded-2xl border border-purple-200 bg-white hover:border-fuchsia-500',
      productPrice: 'text-fuchsia-700',
      productBtn: 'bg-[#2E1065] text-white hover:bg-fuchsia-600',
      specialPanel: 'rounded-3xl border-2 border-fuchsia-400 bg-gradient-to-br from-purple-50 via-white to-fuchsia-50',
      progressFill: 'bg-fuchsia-600',
      termsBox: 'border-purple-200 bg-white text-purple-900/70',
    },
  },
];

export function getCampaignTheme(themeId) {
  return CAMPAIGN_THEMES.find((t) => t.id === themeId) || CAMPAIGN_THEMES[0];
}

export const CAMPAIGN_RECIPES = [
  {
    id: 'min-checkout-guard',
    name: 'Minimum Order Checkout Lock',
    bnHint: 'Require a minimum ৳1,000 order before checkout is allowed',
    campaignType: 'DISCOUNT',
    preset: {
      title: 'Minimum ৳1,000 Value Event + 10% Off',
      campaignType: 'DISCOUNT',
      targetScope: 'ALL_PRODUCTS',
      offer: { discountType: 'PERCENTAGE', discountValue: 10 },
      rules: {
        minOrderAmountToCheckout: 1000,
        enforceCheckoutGlobally: true,
        freeShippingAbove: 2000,
      },
      design: {
        themeId: 'rose-editorial',
        badgeText: '10% OFF · MIN ORDER ৳1,000',
        headline: 'Unlock 10% Savings on Orders Over ৳1,000',
        subheadline: 'Add ৳1,000 or more to your bag to proceed to checkout and save instantly.',
        ctaText: 'Build Your Bag',
        showCountdown: true,
        countdownLabel: 'Campaign Ends In',
        countdownStyle: 'CARDS',
        highlights: ['Minimum ৳1,000 order required at checkout', 'Instant 10% automatic savings', 'Free delivery over ৳2,000'],
      },
    },
  },
  {
    id: 'nominal-unlock-19',
    name: '৳19 Nominal Price Unlock',
    bnHint: 'Offer a featured product for ৳19 when spending ৳1,500+',
    campaignType: 'NOMINAL_UNLOCK',
    preset: {
      title: 'Grab Hero Item at ৳19 (Spend ৳1,500+)',
      campaignType: 'NOMINAL_UNLOCK',
      targetScope: 'ALL_PRODUCTS',
      offer: {
        discountType: 'NONE',
        discountValue: 0,
        specialPrice: 19,
        specialMaxQty: 1,
        bumpHeadline: 'Unlock This Mystery Pick for Only ৳19!',
        bumpDescription: 'Order at least ৳1,500 of regular products to unlock this item at nominal price.',
      },
      rules: {
        nominalMinQualifyingSpend: 1500,
        nominalConditionMode: 'OTHER_ITEMS_SUBTOTAL',
        enforceNominalGate: true,
        requiredPaymentMethod: 'ANY',
      },
      design: {
        themeId: 'order-bump-studio',
        badgeText: '৳19 SPECIAL UNLOCK',
        headline: 'Unlock a Featured Product for Just ৳19',
        subheadline: 'Add ৳1,500+ in regular items to your bag, then claim the special hero product at ৳19.',
        ctaText: 'Unlock ৳19 Deal',
        showCountdown: true,
        countdownLabel: 'Drop Closes In',
        countdownStyle: 'URGENT',
        highlights: ['1 unit per order at ৳19', 'Requires ৳1,500 minimum qualifying spend', 'Protected at checkout automatically'],
      },
    },
  },
  {
    id: 'bogo-1-plus-1',
    name: 'Buy 1 Get 1 Free (BOGO)',
    bnHint: 'Buy 1 get 1 free on selected products',
    campaignType: 'BOGO',
    preset: {
      title: 'Buy 1 Get 1 Free Carnival',
      campaignType: 'BOGO',
      targetScope: 'SELECTED_PRODUCTS',
      offer: {
        discountType: 'NONE',
        buyQty: 1,
        getQty: 1,
        getDiscountPercent: 100,
      },
      rules: { stackableWithCoupon: false },
      design: {
        themeId: 'bogo-carnival',
        badgeText: 'BUY 1 GET 1 FREE',
        headline: 'Double Your Bag — Buy 1 Get 1 Free',
        subheadline: 'Pick any 2 qualifying items and the second item becomes 100% free automatically in your bag.',
        ctaText: 'Shop BOGO Picks',
        showCountdown: true,
        countdownLabel: 'BOGO Ends In',
        countdownStyle: 'PILL',
        highlights: ['Buy 1 Get 1 Free automatically applied', 'Mix & match qualifying items', 'No coupon code needed'],
      },
    },
  },
  {
    id: 'checkout-order-bump',
    name: 'Cart & Checkout Order Bump',
    bnHint: 'Special checkout add-on unlocked at ৳800+',
    campaignType: 'ORDER_BUMP',
    preset: {
      title: 'One-Click Checkout Bump Deal',
      campaignType: 'ORDER_BUMP',
      targetScope: 'ALL_PRODUCTS',
      offer: {
        discountType: 'NONE',
        specialPrice: 149,
        specialMaxQty: 1,
        bumpHeadline: 'Wait! Add This Essential for Only ৳149',
        bumpDescription: 'Exclusive checkout add-on unlocked when your bag reaches ৳800.',
        showBumpInCart: true,
        showBumpInCheckout: true,
      },
      rules: {
        nominalMinQualifyingSpend: 800,
        enforceNominalGate: true,
      },
      design: {
        themeId: 'flash-crimson',
        badgeText: 'CHECKOUT ORDER BUMP',
        headline: 'Special Add-On Offer at ৳149',
        subheadline: 'Unlocked automatically in your Cart & Checkout when you spend ৳800 or more.',
        ctaText: 'Explore Qualifying Items',
        showCountdown: true,
        countdownStyle: 'CARDS',
        highlights: ['1-click add inside Cart & Checkout', 'Limited to 1 bump per order', 'Instant savings applied'],
      },
    },
  },
  {
    id: 'tiered-spend-save',
    name: 'Tiered Spend & Save',
    bnHint: 'Higher cart spend unlocks bigger tiered discounts',
    campaignType: 'DISCOUNT',
    preset: {
      title: 'Tiered Mega Savings Event',
      campaignType: 'DISCOUNT',
      targetScope: 'ALL_PRODUCTS',
      offer: {
        discountType: 'PERCENTAGE',
        discountValue: 10,
        tiers: [
          { minSpend: 1000, discountType: 'PERCENTAGE', discountValue: 10, label: 'Silver Tier (10% Off)' },
          { minSpend: 2500, discountType: 'PERCENTAGE', discountValue: 18, label: 'Gold Tier (18% Off)' },
          { minSpend: 5000, discountType: 'PERCENTAGE', discountValue: 25, label: 'VIP Tier (25% Off)' },
        ],
      },
      rules: { freeShippingAbove: 2500 },
      design: {
        themeId: 'eid-festive-gold',
        badgeText: 'UP TO 25% TIERED OFF',
        headline: 'Spend More, Save More — Up to 25% Off',
        subheadline: '10% off at ৳1,000 · 18% off at ৳2,500 · 25% off at ৳5,000 automatically at checkout.',
        ctaText: 'Start Saving',
        showCountdown: true,
        countdownStyle: 'CARDS',
        highlights: ['Automatic tier upgrades in bag', 'Free shipping over ৳2,500', 'Stackable with select perks'],
      },
    },
  },
];

export function summarizeCampaignRules(campaign) {
  const rules = campaign?.rules || {};
  const offer = campaign?.offer || {};
  const chips = [];

  if (campaign?.campaignType === 'DISCOUNT' || campaign?.campaignType === 'FLASH_SALE') {
    if (offer.tiers?.length > 0) {
      chips.push(`${offer.tiers.length} Spend Tiers`);
    } else if (offer.discountValue > 0) {
      chips.push(
        offer.discountType === 'PERCENTAGE'
          ? `${offer.discountValue}% Off`
          : `৳${Number(offer.discountValue).toLocaleString()} Off`
      );
    }
  } else if (campaign?.campaignType === 'BOGO') {
    chips.push(
      `Buy ${offer.buyQty || 1} Get ${offer.getQty || 1} (${offer.getDiscountPercent === 100 ? 'Free' : `${offer.getDiscountPercent}% Off`})`
    );
  } else if (campaign?.campaignType === 'ORDER_BUMP') {
    chips.push(`Order Bump @ ৳${Number(offer.specialPrice ?? 0).toLocaleString()}`);
  } else if (campaign?.campaignType === 'NOMINAL_UNLOCK') {
    chips.push(`Nominal Price ৳${Number(offer.specialPrice ?? 0).toLocaleString()}`);
  } else if (campaign?.campaignType === 'BUNDLE') {
    chips.push(`Combo @ ৳${Number(offer.bundlePrice ?? 0).toLocaleString()}`);
  }

  if (rules.minOrderAmountToCheckout > 0) {
    chips.push(
      `Min Checkout ৳${Number(rules.minOrderAmountToCheckout).toLocaleString()}${
        rules.enforceCheckoutGlobally ? ' (Global)' : ''
      }`
    );
  }
  if (rules.nominalMinQualifyingSpend > 0) {
    chips.push(`Unlock Spend ≥ ৳${Number(rules.nominalMinQualifyingSpend).toLocaleString()}`);
  }
  if (rules.minQtyToCheckout > 0) {
    chips.push(`Min ${rules.minQtyToCheckout} Items`);
  }
  if (rules.maxQtyPerOrder > 0) {
    chips.push(`Max ${rules.maxQtyPerOrder} / Order`);
  }
  if (rules.requiredPaymentMethod && rules.requiredPaymentMethod !== 'ANY') {
    chips.push(rules.requiredPaymentMethod === 'SSLCOMMERZ' ? 'Prepaid Only' : 'COD Only');
  }
  if (rules.freeShippingAbove !== null && rules.freeShippingAbove !== undefined) {
    chips.push(
      rules.freeShippingAbove === 0
        ? 'Free Shipping'
        : `Free Ship ≥ ৳${Number(rules.freeShippingAbove).toLocaleString()}`
    );
  }
  if (rules.requireLoggedIn) chips.push('Login Required');
  if (rules.firstOrderOnly) chips.push('1st Order Only');

  return chips;
}
