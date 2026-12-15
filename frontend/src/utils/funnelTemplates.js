export const FUNNEL_NICHES = [
  { id: 'ALL', label: 'All Niches' },
  { id: 'ORGANIC', label: 'Organic & Wellness' },
  { id: 'SEASONAL_FRUITS', label: 'Seasonal Fruits' },
  { id: 'FOOD', label: 'Food & Gourmet' },
  { id: 'ELECTRONICS', label: 'Electronics & Gadgets' },
  { id: 'FASHION', label: 'Fashion & Ethnic' },
  { id: 'BEAUTY', label: 'Beauty & Perfume' },
  { id: 'HOME', label: 'Home & Living' },
  { id: 'BOOKS', label: 'Books & Kits' },
  { id: 'KIDS', label: 'Kids & Baby' },
  { id: 'COMBO', label: 'Viral COD Combo' },
];

export const LAYOUT_ENGINES = {
  'organic-apothecary': {
    id: 'organic-apothecary',
    label: 'Organic Apothecary Craft',
    description: 'Arch-framed hero + stamp seal, hairline benefit ledger, asymmetric gallery, protruding comparison ledger, sticky FAQ & receipt checkout.',
    defaultSectionOrder: ['announcement', 'hero', 'benefits', 'gallery', 'problemSolution', 'comparison', 'timeline', 'reviews', 'faq', 'checkout'],
  },
  'orchard-harvest-poster': {
    id: 'orchard-harvest-poster',
    label: 'Orchard Harvest Poster',
    description: 'Full-bleed orchard banner, overlapping harvest stats, zig-zag farm timeline, tilted Polaroid filmstrip, VS showdown cards & open Q&A.',
    defaultSectionOrder: ['announcement', 'hero', 'timeline', 'problemSolution', 'gallery', 'benefits', 'comparison', 'reviews', 'faq', 'checkout'],
  },
  'obsidian-cyber-tech': {
    id: 'obsidian-cyber-tech',
    label: 'Obsidian Cyber Tech',
    description: 'Dark studio radial glow hero, asymmetric Bento specs, interactive thumbnail gallery switcher, neon comparison matrix & vault checkout.',
    defaultSectionOrder: ['announcement', 'hero', 'benefits', 'gallery', 'comparison', 'problemSolution', 'timeline', 'reviews', 'checkout', 'faq'],
  },
  'cartflows-vsl-longform': {
    id: 'cartflows-vsl-longform',
    label: 'CartFlows Pro VSL Funnel',
    description: 'High-urgency clock bar, centered VSL video/sales letter, stacked red/green contrast boxes & narrow single-column CartFlows order bump checkout.',
    defaultSectionOrder: ['announcement', 'hero', 'reviews', 'problemSolution', 'benefits', 'comparison', 'gallery', 'timeline', 'checkout', 'faq'],
  },
  'maison-editorial-magazine': {
    id: 'maison-editorial-magazine',
    label: 'Maison Editorial Magazine',
    description: '60/40 tall portrait magazine spread, staggered lookbook mosaic, Roman-numeral pillars, minimalist hairline spec sheet & serif pull-quotes.',
    defaultSectionOrder: ['announcement', 'hero', 'gallery', 'benefits', 'timeline', 'problemSolution', 'reviews', 'comparison', 'faq', 'checkout'],
  },
  'clinical-derma-lab': {
    id: 'clinical-derma-lab',
    label: 'Clinical Lab Results',
    description: 'Blueprint grid hero, vertical spine Results Timeline with progress bars, Symptom vs Action cards & star-distribution rating wall.',
    defaultSectionOrder: ['announcement', 'hero', 'timeline', 'problemSolution', 'benefits', 'comparison', 'gallery', 'reviews', 'faq', 'checkout'],
  },
  'bento-modern-saas': {
    id: 'bento-modern-saas',
    label: 'Modular Bento Grid',
    description: 'Floating pill bar, 12-col modular Bento hero, dark featured Bento mosaic, wide+square gallery tiles & detached modular Bento checkout.',
    defaultSectionOrder: ['announcement', 'hero', 'benefits', 'problemSolution', 'gallery', 'comparison', 'timeline', 'reviews', 'checkout', 'faq'],
  },
  'royal-heritage-crest': {
    id: 'royal-heritage-crest',
    label: 'Royal Heritage Crest',
    description: 'Double-bordered crest hero, vertical stacked Notes/Craftsmanship Pyramid, circular medallions, gold-framed gallery & concierge checkout.',
    defaultSectionOrder: ['announcement', 'hero', 'timeline', 'gallery', 'benefits', 'comparison', 'reviews', 'problemSolution', 'faq', 'checkout'],
  },
  'gourmet-kitchen-zine': {
    id: 'gourmet-kitchen-zine',
    label: 'Gourmet Kitchen Zine',
    description: '50% color-blocked split hero with circular price sticker seal, dashed recipe cards, overlapping collage, chalkboard menu & ticket checkout.',
    defaultSectionOrder: ['announcement', 'hero', 'gallery', 'problemSolution', 'timeline', 'benefits', 'comparison', 'reviews', 'faq', 'checkout'],
  },
  'editorial-book-academy': {
    id: 'editorial-book-academy',
    label: 'Publisher & Authority Desk',
    description: '3D book/kit showcase + inside preview, vertical-bookmark callouts, chapter syllabus cards, wide spread gallery & authority checkout.',
    defaultSectionOrder: ['announcement', 'hero', 'problemSolution', 'benefits', 'timeline', 'gallery', 'comparison', 'reviews', 'faq', 'checkout'],
  },
};

export const DEFAULT_SECTIONS = [
  { id: 'sec-announcement', type: 'announcement', label: 'Top Urgency & Countdown Bar', enabled: true },
  { id: 'sec-hero', type: 'hero', label: 'Hero Banner & Video Stage', enabled: true },
  { id: 'sec-problem', type: 'problemSolution', label: 'Problem vs Solution', enabled: true },
  { id: 'sec-benefits', type: 'benefits', label: 'Key Benefits & Highlights', enabled: true },
  { id: 'sec-gallery', type: 'gallery', label: 'Photo Proof & Gallery', enabled: true },
  { id: 'sec-comparison', type: 'comparison', label: 'Ours vs Others Comparison', enabled: true },
  { id: 'sec-timeline', type: 'timeline', label: 'Story / Results / Process Timeline', enabled: true },
  { id: 'sec-reviews', type: 'reviews', label: 'Verified Customer Reviews', enabled: true },
  { id: 'sec-faq', type: 'faq', label: 'FAQ Accordion', enabled: true },
  { id: 'sec-checkout', type: 'checkout', label: 'Packages, Order Bumps & Checkout', enabled: true },
];

export const SECTION_LABELS = DEFAULT_SECTIONS.reduce((acc, s) => {
  acc[s.type] = s.label;
  return acc;
}, {});

const makeContent = ({
  announcementText,
  countdownLabel = 'Offer Ends In',
  badge,
  headline,
  subheadline,
  heroImageUrl,
  videoUrl = '',
  ctaText = 'Order Now — Cash on Delivery',
  secondaryCtaText = 'See Customer Proof',
  priceLabel = '৳ 1,290',
  originalPriceLabel = '৳ 1,750',
  trustPills = ['100% Authentic Guaranteed', 'Nationwide Cash on Delivery', '7-Day Easy Replacement'],
  problemHeading = 'Why Regular Market Options Disappoint',
  problemSubheading = 'See the exact difference before you buy.',
  problems,
  solutions,
  benefitsHeading = 'Why Customers Love This',
  benefitsSubheading = 'Crafted and packed with zero shortcuts.',
  benefits,
  galleryHeading = 'Closer Look & Real Packaging',
  gallerySubheading = 'Exact batch photos before dispatch.',
  galleryImages,
  comparisonHeading = 'How We Compare Against Market Alternatives',
  ourLabel = 'Our Official Batch',
  otherLabel = 'Regular Local Market',
  comparisonRows,
  timelineHeading = 'From Source To Your Doorstep',
  timelineSubheading = 'Every step inspected for freshness and reliability.',
  timelineSteps,
  reviewsHeading = 'Verified Buyer Experiences',
  ratingSummary = '4.9 ★ out of 5 (1,240+ Verified Orders)',
  reviews,
  faqHeading = 'Frequently Asked Questions',
  faqs,
  footerNote = 'Cash on Delivery across all 64 districts of Bangladesh · Support available 10 AM – 10 PM',
}) => ({
  announcement: {
    text: announcementText,
    showCountdown: true,
    countdownLabel,
    endsAt: '',
  },
  hero: {
    badge,
    headline,
    subheadline,
    heroImageUrl,
    videoUrl,
    ctaText,
    secondaryCtaText,
    priceLabel,
    originalPriceLabel,
    trustPills,
  },
  problemSolution: {
    heading: problemHeading,
    subheading: problemSubheading,
    problems,
    solutions,
  },
  benefits: {
    heading: benefitsHeading,
    subheading: benefitsSubheading,
    items: benefits,
  },
  gallery: {
    heading: galleryHeading,
    subheading: gallerySubheading,
    images: galleryImages,
  },
  comparison: {
    heading: comparisonHeading,
    ourLabel,
    otherLabel,
    rows: comparisonRows,
  },
  timeline: {
    heading: timelineHeading,
    subheading: timelineSubheading,
    steps: timelineSteps,
  },
  reviews: {
    heading: reviewsHeading,
    ratingSummary,
    items: reviews,
  },
  faq: {
    heading: faqHeading,
    items: faqs,
  },
  footerNote,
});

export const FUNNEL_TEMPLATES = [
  /* 1. ORGANIC - Raw Honey & Desi Ghee */
  {
    id: 'organic-honey-pure',
    name: 'Sundarban Raw Honey & Ghee',
    niche: 'ORGANIC',
    layoutEngine: 'organic-apothecary',
    layoutLabel: 'Organic Apothecary Craft',
    description: 'Warm botanical gold layout built for raw honey, pure desi ghee, and organic pantry staples.',
    swatches: ['#9A5B13', '#FBF7F0', '#231A10'],
    defaultStyle: {
      primaryColor: '#9A5B13',
      accentColor: '#D97706',
      bgColor: '#FBF7F0',
      surfaceColor: '#FFFFFF',
      textColor: '#231A10',
      fontPairing: 'serif',
      buttonRadius: 'rounded',
    },
    starterContent: makeContent({
      announcementText: 'Fresh Sundarban Harvest Batch · Free Delivery on 2kg Combo Today!',
      badge: 'LAB TESTED · 100% RAW & UNHEATED',
      headline: 'Pure Sundarban Khalisha Honey — Unfiltered & Sugar-Free',
      subheadline:
        'Harvested directly from mangrove wildflower hives with zero sugar syrup, zero artificial scent, and sealed in food-grade glass jars.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Order Pure Honey Today',
      priceLabel: '৳ 1,150',
      originalPriceLabel: '৳ 1,450',
      trustPills: ['BSTI & Lab Purity Checked', '100% Raw Unheated', 'Zero-Risk COD Delivery'],
      problems: [
        'Mixed with cheap glucose or sugar syrup that crystallizes unevenly',
        'Over-heated factory processing kills natural pollen and enzymes',
        'Unclear harvest source with synthetic floral flavoring added',
      ],
      solutions: [
        'Single-origin Sundarban collector sourcing with batch harvest dates',
        'Cold-filtered only through fine cloth so active enzymes stay intact',
        'Check colour, aroma & glass-drop test at home before full trust',
      ],
      benefits: [
        { icon: 'shield', title: '100% Purity Guarantee', description: 'Zero sugar, zero preservatives, lab-checked before bottling.' },
        { icon: 'leaf', title: 'Rich Wild Pollen', description: 'Cold-strained to preserve antioxidants, minerals, and natural aroma.' },
        { icon: 'truck', title: 'Leak-Proof Glass Pack', description: 'Double-bubble cushioned carton for safe 64-district delivery.' },
        { icon: 'sparkles', title: 'Daily Immunity Boost', description: 'Ideal for morning warm water, kids nutrition, and Sunnah diet.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=800&q=80', caption: 'Golden unheated honey texture' },
        { url: 'https://images.unsplash.com/photo-1471943311424-646960669fbc?auto=format&fit=crop&w=800&q=80', caption: 'Sealed food-grade jar packaging' },
        { url: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=800&q=80', caption: 'Perfect paired with black seed or ghee' },
      ],
      comparisonRows: [
        { feature: 'Added Sugar or Glucose Syrup', ours: '0% — Completely Pure', others: 'Commonly adulterated' },
        { feature: 'Processing Temperature', ours: 'Unheated Cold-Strained', others: 'High-heat pasteurized' },
        { feature: 'Packaging Material', ours: 'Sealed Glass Jar', others: 'Cheap soft plastic' },
        { feature: 'Batch Purity Guarantee', ours: 'Full Refund If Impure', others: 'No return policy' },
      ],
      timelineSteps: [
        { stepLabel: 'Step 01', title: 'Deep Forest Collection', description: 'Sourced from vetted seasonal mouwali teams in Khulna/Satkhira belt.' },
        { stepLabel: 'Step 02', title: 'Moisture & Purity Testing', description: 'Every drum checked for natural moisture and zero sucrose adulteration.' },
        { stepLabel: 'Step 03', title: 'Air-Tight Glass Dispatch', description: 'Bottled hygienically and shipped within 24 hours with COD protection.' },
      ],
      reviews: [
        { name: 'Tariqul Islam', city: 'Dhaka', rating: 5, comment: 'Aroma alone proves how natural this honey is. Ordered 1kg first, now on my third jar.', verified: true },
        { name: 'Farhana Yasmin', city: 'Chattogram', rating: 5, comment: 'Glass jar arrived without a single scratch. My whole family loves it with warm water.', verified: true },
        { name: 'Mahmudul Hasan', city: 'Sylhet', rating: 5, comment: 'Finally got genuine Sundarban honey without chemical smell. Fast Steadfast delivery.', verified: true },
      ],
      faqs: [
        { question: 'Does pure honey crystallize in winter?', answer: 'Natural mustard or mixed flower honey may form soft crystals in cold weather, while Khalisha stays mostly liquid—both are natural traits of unheated honey.' },
        { question: 'How can I verify purity at home?', answer: 'Check aroma, thickness, and natural micro-foam. If you find any artificial sugar taste, contact us within 7 days for a full refund.' },
        { question: 'How long does delivery take?', answer: 'Inside Dhaka 24–48 hours; outside Dhaka 2–4 working days via courier with Cash on Delivery.' },
        { question: 'Is glass bottle safe during courier transit?', answer: 'Yes! Each jar is wrapped in thick bubble sleeve inside a rigid corrugated box.' },
      ],
    }),
  },

  /* 2. ORGANIC - Wood-Pressed Mustard Oil */
  {
    id: 'organic-mustard-oil',
    name: 'Kachi Ghani Mustard Oil',
    niche: 'ORGANIC',
    layoutEngine: 'orchard-harvest-poster',
    layoutLabel: 'Orchard Harvest Poster',
    description: 'Earthy olive & harvest terracotta storytelling layout ideal for wood-pressed mustard oil and pantry grains.',
    swatches: ['#4D5E23', '#FAF8F2', '#C26A1B'],
    defaultStyle: {
      primaryColor: '#4D5E23',
      accentColor: '#C26A1B',
      bgColor: '#FAF8F2',
      surfaceColor: '#FFFFFF',
      textColor: '#1E2412',
      fontPairing: 'sans',
      buttonRadius: 'rounded',
    },
    starterContent: makeContent({
      announcementText: 'Fresh Pabna Desi Mustard Crush · Save ৳300 on 5 Litre Family Pack!',
      badge: 'WOOD-PRESSED · SINGLE EXTRACTION',
      headline: 'Traditional Wood-Pressed Kachi Ghani Mustard Oil',
      subheadline:
        'Slow-crushed from sun-dried Maghi & Rai mustard seeds in wooden ghani at low temperature—preserving pungent aroma and heart-healthy Omega-3.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Order Fresh Oil Batch',
      priceLabel: '৳ 1,350',
      originalPriceLabel: '৳ 1,650',
      trustPills: ['No Solvent / Hexane', 'Sun-Dried Local Seeds', 'Zero Mineral Oil Mix'],
      problems: [
        'Refined oils use chemical solvents and high-heat bleaching',
        'Cheap bazaar mustard oil uses pungent chemical essence over palm oil',
        'Loses natural crisp aroma during cooking',
      ],
      solutions: [
        '100% mechanical wooden-press extraction with zero chemical solvents',
        'Bold natural jhanj (pungency) that brings real village bhorta & curry taste',
        'Sediment naturally settled before sealing for clean kitchen use',
      ],
      benefits: [
        { icon: 'flame', title: 'Authentic Kitchen Aroma', description: 'Unmistakable bold aroma for bhorta, hilsa, and pickles.' },
        { icon: 'heart', title: 'Heart-Friendly Fats', description: 'Retains natural MUFA, PUFA & Vitamin E lost in refined oils.' },
        { icon: 'shield', title: 'Single-Seed Purity', description: 'No soybean, rice bran, or palm oil blending.' },
        { icon: 'package', title: 'Heavy-Duty Leak Cap', description: 'Induction-sealed food-grade bottle prevents courier leakage.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=800&q=80', caption: 'Golden first-press extraction' },
        { url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80', caption: 'Clean sorted local mustard seeds' },
        { url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80', caption: 'Ideal for daily healthy family cooking' },
      ],
      comparisonRows: [
        { feature: 'Pressing Method', ours: 'Cold Wood Ghani', others: 'High-heat expeller + solvent' },
        { feature: 'Oil Blending', ours: '100% Pure Mustard', others: 'Blended with cheap oils' },
        { feature: 'Pungent Aroma', ours: 'Natural Seed Jhanj', others: 'Synthetic essence drops' },
        { feature: 'Shelf Freshness', ours: 'Small Weekly Batches', others: 'Months-old warehouse stock' },
      ],
      timelineSteps: [
        { stepLabel: 'Day 01', title: 'Seed Sorting & Sun Drying', description: 'Farmer-sourced mustard seeds cleaned of dust and sun-dried naturally.' },
        { stepLabel: 'Day 02', title: 'Slow Wooden Press', description: 'Low-RPM wooden kolhu extraction keeps oil cool and nutrient-rich.' },
        { stepLabel: 'Day 03', title: 'Natural Settling & Dispatch', description: 'Filtered by gravity settling and sealed fresh for your doorstep.' },
      ],
      reviews: [
        { name: 'Sharmin Akter', city: 'Dhaka', rating: 5, comment: 'My mother immediately recognized the real ghani smell while frying fish. Best purchase.', verified: true },
        { name: 'Kamrul Hasan', city: 'Rajshahi', rating: 5, comment: 'Bought the 5L jar for our home. Zero leakage during delivery and wonderful taste.', verified: true },
        { name: 'Nusrat Jahan', city: 'Narayanganj', rating: 5, comment: 'Pure thick golden oil, way better than supermarket bottles.', verified: true },
      ],
      faqs: [
        { question: 'Can I use this for baby massage as well?', answer: 'Yes, because there is zero synthetic essence or chemical bleaching, it is gentle and safe.' },
        { question: 'What is the shelf life?', answer: 'Up to 12 months when stored in a cool, dry cabinet away from direct stove heat.' },
        { question: 'Is Cash on Delivery available outside Dhaka?', answer: 'Yes, nationwide home delivery across all 64 districts.' },
      ],
    }),
  },

  /* 3. ORGANIC - Herbal Wellness */
  {
    id: 'organic-herbal-wellness',
    name: 'Herbal Vitality & Superfood',
    niche: 'ORGANIC',
    layoutEngine: 'clinical-derma-lab',
    layoutLabel: 'Clinical Lab Results',
    description: 'Clean botanical clinical layout designed for Chia seeds, Black Seed oil, Ashwagandha, or Moringa.',
    swatches: ['#0F766E', '#F0FDFA', '#134E4A'],
    defaultStyle: {
      primaryColor: '#0F766E',
      accentColor: '#14B8A6',
      bgColor: '#F3FAF9',
      surfaceColor: '#FFFFFF',
      textColor: '#0F2927',
      fontPairing: 'sans',
      buttonRadius: 'pill',
    },
    starterContent: makeContent({
      announcementText: 'Clinical-Grade Herbal Superfood · Free Wellness Guide With Combo Pack!',
      badge: '100% PLANT-BASED · ZERO FILLERS',
      headline: 'Daily Natural Energy, Digestion & Deep Sleep Support',
      subheadline:
        'Lab-standardized pure organic herbal blend formulated without artificial binders, maltodextrin, or heavy metals.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Start My 30-Day Pack',
      priceLabel: '৳ 990',
      originalPriceLabel: '৳ 1,350',
      trustPills: ['Heavy-Metal Screened', 'Zero Synthetic Fillers', 'Doctor-Approved Daily Dose'],
      problems: [
        'Mid-day fatigue, sluggish digestion, and restless sleep cycle',
        'Suspicious local powders diluted with starch or rice flour',
        'No clear dosage instructions or batch safety check',
      ],
      solutions: [
        'Single-ingredient potency that absorbs cleanly with morning water',
        'Vacuum-sealed amber/foil packaging protects active phytonutrients',
        'Clear 7-day, 14-day, and 30-day routine card inside every box',
      ],
      benefits: [
        { icon: 'zap', title: 'Sustained Clean Energy', description: 'Beat afternoon sluggishness without caffeine jitters.' },
        { icon: 'shield', title: '100% Pure Root & Seed', description: 'Zero starch, zero artificial flavor, zero preservatives.' },
        { icon: 'check', title: 'Gentle Gut Support', description: 'Rich natural dietary fiber and anti-inflammatory compounds.' },
        { icon: 'award', title: 'Sealed Potency', description: 'Airtight moisture-lock seal keeps freshness intact for months.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80', caption: 'Fresh organic plant harvest' },
        { url: 'https://images.unsplash.com/photo-1505576399279-565b52d4ac71?auto=format&fit=crop&w=800&q=80', caption: 'Easy daily morning routine' },
        { url: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=800&q=80', caption: 'Measured spoon included inside' },
      ],
      comparisonRows: [
        { feature: 'Starch / Maltodextrin Fillers', ours: '0% Guaranteed', others: 'Often 20–40% diluted' },
        { feature: 'Moisture Protection', ours: 'Foil Induction Seal', others: 'Loose zip bag' },
        { feature: 'Microbial & Moisture Check', ours: 'Every Batch Inspected', others: 'No quality control' },
      ],
      timelineSteps: [
        { stepLabel: 'Week 01', title: 'Lighter Digestion & Hydration', description: 'Notice smoother morning digestion and reduced bloating.' },
        { stepLabel: 'Week 02', title: 'Steadier Afternoon Focus', description: 'Fewer energy crashes during work hours.' },
        { stepLabel: 'Week 04', title: 'Deep Recovery & Vitality', description: 'Consistent daily stamina and improved wellness rhythm.' },
      ],
      reviews: [
        { name: 'Dr. Ashraful Alam', city: 'Dhaka', rating: 5, comment: 'Clean smell and fine texture—no gritty dust at the bottom of the glass.', verified: true },
        { name: 'Sadia Afrin', city: 'Khulna', rating: 5, comment: 'Ordered the 2-jar family combo. Packaging quality is truly impressive.', verified: true },
        { name: 'Rashed Khan', city: 'Cumilla', rating: 5, comment: 'Consistent results within two weeks. Already reordered.', verified: true },
      ],
      faqs: [
        { question: 'How should I take it daily?', answer: 'Take 1 teaspoon mixed in lukewarm water or milk once or twice daily after meals.' },
        { question: 'Is it safe for long-term daily use?', answer: 'Yes, it is a pure single-herb food supplement without habit-forming additives.' },
      ],
    }),
  },

  /* 4. SEASONAL FRUITS - Rajshahi Mango */
  {
    id: 'seasonal-mango-orchard',
    name: 'Rajshahi Orchard Fresh Mango',
    niche: 'SEASONAL_FRUITS',
    layoutEngine: 'orchard-harvest-poster',
    layoutLabel: 'Orchard Harvest Poster',
    description: 'Vibrant mango amber & orchard leaf funnel with tree-to-door timeline for Himsagar, Amropali & Haribhanga.',
    swatches: ['#D97706', '#FFFBEB', '#15803D'],
    defaultStyle: {
      primaryColor: '#D97706',
      accentColor: '#15803D',
      bgColor: '#FFFDF5',
      surfaceColor: '#FFFFFF',
      textColor: '#291D09',
      fontPairing: 'sans',
      buttonRadius: 'rounded',
    },
    starterContent: makeContent({
      announcementText: 'Tree-Ripened Chapai & Rajshahi Mango Harvest · Pre-Book Today for Tomorrow Dispatch!',
      badge: '100% FORMALIN & CARBIDE FREE',
      headline: 'Tree-Plucked Rajshahi Himsagar & Amropali Mangoes',
      subheadline:
        'Picked only after natural maturity ("Boti" check), cushioned in perforated mango crates—zero carbide ripening, zero formalin spray.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Book Your Fresh Crate Now',
      priceLabel: '৳ 1,490 / 10kg',
      originalPriceLabel: '৳ 1,850 / 10kg',
      trustPills: ['No Calcium Carbide', 'Picked After Booking', 'Replacement For Spoiled Fruit'],
      problems: [
        'Bazaar mangoes sprayed with toxic carbide before reaching maturity',
        'Sour near the seed even when skin turns artificially bright yellow',
        'Heavy bruising during careless sack transport',
      ],
      solutions: [
        'Plucked directly from our Chapai Nawabganj partner orchards after order',
        'Natural hay/paper ripening inside ventilated crates for honey sweetness',
        'Guaranteed replacement or refund credit if any pieces arrive damaged',
      ],
      benefits: [
        { icon: 'sun', title: '100% Chemical-Free', description: 'Zero carbide, zero formalin—safe for kids and elders.' },
        { icon: 'truck', title: 'Direct Orchard Express', description: 'Cut today, packed tonight, delivered within 24–48 hours.' },
        { icon: 'award', title: 'Export-Grade Sorting', description: 'Hand-graded big size mangoes (4–5 pieces per kg).' },
        { icon: 'shield', title: 'Freshness Protection', description: 'Send a photo on unboxing if anything arrives bruised.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?auto=format&fit=crop&w=800&q=80', caption: 'Sweet golden pulp right to the seed' },
        { url: 'https://images.unsplash.com/photo-1591073113125-e46713c829ed?auto=format&fit=crop&w=800&q=80', caption: 'Harvested fresh from Rajshahi orchards' },
        { url: 'https://images.unsplash.com/photo-1519996529931-28324d5a630e?auto=format&fit=crop&w=800&q=80', caption: 'Ventilated shock-safe fruit crate' },
      ],
      comparisonRows: [
        { feature: 'Ripening Method', ours: '100% Natural On-Tree Maturity', others: 'Calcium carbide gas' },
        { feature: 'Transit Time', ours: '24–48 Hr Orchard Direct', others: '4–7 days via middlemen' },
        { feature: 'Damaged Fruit Policy', ours: 'Instant Replacement Guarantee', others: 'Buyer bears all loss' },
      ],
      timelineSteps: [
        { stepLabel: '6:00 AM', title: 'Morning Orchard Harvest', description: 'Experienced harvesters hand-pick mature mangoes with stems intact.' },
        { stepLabel: '2:00 PM', title: 'Sap Wash & Grading', description: 'Cleaned of latex sap and sorted into ventilated padded crates.' },
        { stepLabel: 'Next Day', title: 'Home Delivery Arrival', description: 'Delivered straight to your home with full Cash on Delivery option.' },
      ],
      reviews: [
        { name: 'Tasnim Chowdhury', city: 'Dhaka', rating: 5, comment: 'Opened the crate and the entire living room smelled like real Rajshahi summer!', verified: true },
        { name: 'Rezaul Karim', city: 'Gazipur', rating: 5, comment: 'Every single mango ripened naturally in 2 days. Zero rotten pieces.', verified: true },
        { name: 'Anika Tabassum', city: 'Narayanganj', rating: 5, comment: 'Ordered 20kg for parents and in-laws. Best Himsagar batch this season.', verified: true },
      ],
      faqs: [
        { question: 'Will the mangoes arrive ripe or semi-ripe?', answer: 'We ship 80–90% mature semi-ripe mangoes so they never mash in transit and ripen naturally in 1–2 days.' },
        { question: 'How do you handle courier delays or bruises?', answer: 'Take an unboxing photo and message us—we refund or replace spoiled pieces right away.' },
      ],
    }),
  },

  /* 5. SEASONAL FRUITS - Dinajpur Litchi */
  {
    id: 'seasonal-litchi-harvest',
    name: 'Dinajpur Bedana Litchi Express',
    niche: 'SEASONAL_FRUITS',
    layoutEngine: 'bento-modern-saas',
    layoutLabel: 'Modular Bento Grid',
    description: 'Fresh crimson berry Bento layout designed for Dinajpur Litchi, Honeydew, and high-turnover seasonal fruit drops.',
    swatches: ['#BE123C', '#FFF5F6', '#166534'],
    defaultStyle: {
      primaryColor: '#BE123C',
      accentColor: '#166534',
      bgColor: '#FFF7F8',
      surfaceColor: '#FFFFFF',
      textColor: '#240E13',
      fontPairing: 'sans',
      buttonRadius: 'pill',
    },
    starterContent: makeContent({
      announcementText: 'Short 18-Day Dinajpur Litchi Season · Same-Night Dispatch Available!',
      badge: 'LIMITED SEASONAL DROP · DINAJPUR',
      headline: 'Juicy Tiny-Seed Dinajpur China-3 & Bedana Litchi',
      subheadline:
        'Overnight express orchard bundles wrapped in fresh litchi leaves to lock juice, crispness, and natural pink blush—no cold-storage taste.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1592155931584-901ac15763e3?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Reserve Litchi Bundle',
      priceLabel: '৳ 1,290 / 200 pcs',
      originalPriceLabel: '৳ 1,600 / 200 pcs',
      trustPills: ['Tiny Seed High Pulp', 'Overnight Leaf-Wrapped', '100% Chemical-Free'],
      problems: [
        'Dry brown shells from sitting days under open market sunlight',
        'Big tasteless seeds with thin watery pulp',
        'Dye sprayed onto stale litchis to look fresh red',
      ],
      solutions: [
        'Clipped fresh with moist leaf clusters right before overnight truck loading',
        'Genuine Dinajpur Bedana & China-3 cultivar known for thick sweet pulp',
        'Ice-cool night dispatch for maximum morning crispness',
      ],
      benefits: [
        { icon: 'sparkles', title: 'Tiny Seed, Big Pulp', description: 'Maximum sweet juicy flesh per bite.' },
        { icon: 'clock', title: 'Same-Night Dispatch', description: 'Fresh from Birol & Dinajpur gardens overnight.' },
        { icon: 'gift', title: 'Gift-Ready Count', description: 'Extra 10 bonus litchis added in every 200-piece bundle.' },
        { icon: 'shield', title: 'Zero Artificial Color', description: 'Natural ruby blush straight off the branch.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=800&q=80', caption: 'Picked crisp at peak morning sweetness' },
        { url: 'https://images.unsplash.com/photo-1528825871115-3581a5387919?auto=format&fit=crop&w=800&q=80', caption: 'Sweet juicy seasonal harvest pack' },
        { url: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=80', caption: 'Sorted and bundled cleanly for gifting' },
      ],
      comparisonRows: [
        { feature: 'Fruit Variety', ours: 'Genuine China-3 / Bedana', others: 'Sour local Bombai mix' },
        { feature: 'Shell Color', ours: 'Natural Un-Dyed Blush', others: 'Often chemically tinted' },
        { feature: 'Storage History', ours: 'Zero Cold Storage', others: 'Held days in ice boxes' },
      ],
      timelineSteps: [
        { stepLabel: 'Sunset', title: 'Garden Harvest & Counting', description: 'Picked cool after afternoon heat drops; extra pieces added.' },
        { stepLabel: 'Midnight', title: 'Leaf-Insulated Night Transit', description: 'Travels cool through the night toward Dhaka & major hubs.' },
        { stepLabel: 'Morning', title: 'Chilled Doorstep Handover', description: 'Unbox crisp juicy litchis ready for the fridge.' },
      ],
      reviews: [
        { name: 'Fariha Nawar', city: 'Dhaka', rating: 5, comment: 'Tiny seeds and super sweet! Looked exactly like fresh garden clusters.', verified: true },
        { name: 'Tanvir Ahmed', city: 'Uttara', rating: 5, comment: 'Got 212 pieces instead of 200 and every bundle was fresh.', verified: true },
        { name: 'Sajid Rahman', city: 'Sylhet', rating: 5, comment: 'Ordered twice this week—family cannot get enough.', verified: true },
      ],
      faqs: [
        { question: 'How long can I store them at home?', answer: 'Place inside a perforated zip bag in your refrigerator crisper drawer to stay fresh for 5–6 days.' },
        { question: 'How many pieces come in a standard pack?', answer: 'Packs start at 100 pcs and 200 pcs (+10 complimentary bonus pieces).' },
      ],
    }),
  },

  /* 6. SEASONAL FRUITS - Premium Dates Box */
  {
    id: 'seasonal-dates-ramadan',
    name: 'Madina Ajwa & Medjool Gift Box',
    niche: 'SEASONAL_FRUITS',
    layoutEngine: 'royal-heritage-crest',
    layoutLabel: 'Royal Heritage Crest',
    description: 'Royal emerald & gold framed luxury presentation for imported Ajwa, Medjool, Mariam dates, and Ramadan hampers.',
    swatches: ['#14532D', '#C59B27', '#FAF6EE'],
    defaultStyle: {
      primaryColor: '#14532D',
      accentColor: '#C59B27',
      bgColor: '#FAF6EE',
      surfaceColor: '#FFFFFF',
      textColor: '#1B241A',
      fontPairing: 'serif',
      buttonRadius: 'rounded',
    },
    starterContent: makeContent({
      announcementText: 'New Crop Madina Harvest · Complimentary Gift Sleeve on 2kg Family Pack!',
      badge: 'IMPORTED NEW CROP · GRADE-A JUMBO',
      headline: 'Soft Caramel-Rich Madina Ajwa & Medjool Dates',
      subheadline:
        'Air-freighted new season dates stored in climate-controlled cold rooms—soft, moist texture with zero glucose glazing.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1596560548464-f010549b84d7?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Order Luxury Dates Box',
      priceLabel: '৳ 1,590 / 1kg',
      originalPriceLabel: '৳ 1,950 / 1kg',
      trustPills: ['No Sugar Syrup Coating', 'Chiller-Stored Freshness', 'Premium Gift Box'],
      problems: [
        'Old dry stocks glazed with sugar syrup to look shiny',
        'Worm-damaged pits hidden inside dusty bulk sacks',
        'Flimsy plastic bags unsuitable for family gifting',
      ],
      solutions: [
        'Fresh air-cargo crop kept at optimal chiller humidity year-round',
        'Hand-inspected jumbo pods sorted cleanly before rigid box packing',
        'Gold-embossed luxury gift box ideal for guests, Ramadan & elders',
      ],
      benefits: [
        { icon: 'crown', title: 'True Madina Heritage', description: 'Rich dark velvety Ajwa & plump caramel Medjool.' },
        { icon: 'shield', title: 'Zero Syrup Glaze', description: '100% natural fruit sweetness safe for balanced diets.' },
        { icon: 'gift', title: 'Corporate & Family Gift Ready', description: 'Moisture-locked rigid box keeps dates pillow-soft.' },
        { icon: 'truck', title: 'Fast COD Nationwide', description: 'Inspect box seal on delivery before paying.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1590502593747-42a996133562?auto=format&fit=crop&w=800&q=80', caption: 'Soft velvety texture inside every date' },
        { url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80', caption: 'Hygienic hand-sorted selection' },
        { url: 'https://images.unsplash.com/photo-1606923829579-0cb981a83e2e?auto=format&fit=crop&w=800&q=80', caption: 'Paired perfectly with almonds or honey' },
      ],
      comparisonRows: [
        { feature: 'Surface Shine', ours: '100% Natural Soft Skin', others: 'Glazed with glucose syrup' },
        { feature: 'Storage Condition', ours: 'Climate Chiller Stored', others: 'Warm open warehouse' },
        { feature: 'Gift Presentation', ours: 'Magnetic / Rigid Foil Box', others: 'Loose thin polybag' },
      ],
      timelineSteps: [
        { stepLabel: 'Origin', title: 'Madina Oasis Harvest', description: 'Selected Grade-A large pods from certified Saudi groves.' },
        { stepLabel: 'Transit', title: 'Cold-Chain Import', description: 'Protected from heat so dates never ferment or dry out.' },
        { stepLabel: 'Packing', title: 'Sealed Boutique Gift Box', description: 'Hand-packed in clean airtight sleeves for fresh unboxing.' },
      ],
      reviews: [
        { name: 'Imran Hossain', city: 'Dhaka', rating: 5, comment: 'So soft they melt in the mouth, not dry like supermarket dates. Packaging looks classy.', verified: true },
        { name: 'Nazia Sultana', city: 'Chattogram', rating: 5, comment: 'Sent 3 boxes as gifts to relatives—everyone praised the taste.', verified: true },
        { name: 'Farhan Sadiq', city: 'Bogura', rating: 5, comment: 'Zero added sweetness on the outside, authentic natural date aroma.', verified: true },
      ],
      faqs: [
        { question: 'How do I keep them soft for months?', answer: 'Keep the airtight inner tray sealed inside the refrigerator.' },
        { question: 'Can I mix Ajwa and Medjool in one order?', answer: 'Yes! Select our Duo Combo Package in the checkout box below.' },
      ],
    }),
  },

  /* 7. FOOD - Gourmet Pickle / Spices */
  {
    id: 'food-gourmet-pickle',
    name: 'Homemade Achar & Spice Jars',
    niche: 'FOOD',
    layoutEngine: 'gourmet-kitchen-zine',
    layoutLabel: 'Gourmet Kitchen Zine',
    description: 'Appetizing deep chilli-red & warm cream split funnel built for homemade Achar, Naga pickle, Shutki, and spices.',
    swatches: ['#991B1B', '#FFF9F2', '#D97706'],
    defaultStyle: {
      primaryColor: '#991B1B',
      accentColor: '#D97706',
      bgColor: '#FFF9F2',
      surfaceColor: '#FFFFFF',
      textColor: '#271313',
      fontPairing: 'sans',
      buttonRadius: 'rounded',
    },
    starterContent: makeContent({
      announcementText: 'Sun-Cured Grandma Recipe Achar · Buy 2 Jars Get 1 Mini Naga Pickle Free!',
      badge: 'SUN-CURED IN PURE MUSTARD OIL',
      headline: 'Authentic Homemade Mango, Olive & Naga Bombai Achar',
      subheadline:
        'Slow-marinated on terracotta rooftops in pure ghani mustard oil and roasted whole spices—zero vinegar shortcuts, zero sodium benzoate.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Grab Your Trio Combo Now',
      priceLabel: '৳ 890 / 3 Jars',
      originalPriceLabel: '৳ 1,180 / 3 Jars',
      trustPills: ['Sun-Cured 14 Days', 'Pure Ghani Oil', 'No Synthetic Preservative'],
      problems: [
        'Factory jars packed with harsh vinegar and artificial red dye',
        'Oily top layer with soggy tasteless pieces underneath',
        'Plastic jars leaching sour chemical aftertaste',
      ],
      solutions: [
        'Traditional 14-day rooftop sun curing locks deep spice flavor inside every bite',
        'Hand-roasted panch phoron, kalojira & Sylheti Naga chilli balance',
        'Hygienically sterilized heavy glass jars sealed spill-proof',
      ],
      benefits: [
        { icon: 'flame', title: 'Irresistible Meal Companion', description: 'Turns plain khichuri, polao, or dal-bhat into a feast.' },
        { icon: 'sun', title: 'Real Sun-Cured Depth', description: 'Patience-cured in sunlight instead of sour vinegar shortcuts.' },
        { icon: 'shield', title: '100% Home Kitchen Hygiene', description: 'Prepared in gloved, food-safe small batches.' },
        { icon: 'gift', title: '3-Jar Value Bundle', description: 'Mix sweet-tangy, garlic-olive, and fiery Naga in one pack.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=800&q=80', caption: 'Fresh whole roasted spices' },
        { url: 'https://images.unsplash.com/photo-1532336414038-cf19250c5757?auto=format&fit=crop&w=800&q=80', caption: 'Rich tangy mustard oil marinade' },
        { url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80', caption: 'Sealed airtight glass jars' },
      ],
      comparisonRows: [
        { feature: 'Curing Process', ours: '14-Day Natural Sunlight', others: 'Acidic vinegar + steam' },
        { feature: 'Oil Base', ours: '100% Ghani Mustard Oil', others: 'Refined palm/soybean' },
        { feature: 'Preservatives', ours: 'None Needed', others: 'Chemical Class-II preservatives' },
      ],
      timelineSteps: [
        { stepLabel: 'Stage 01', title: 'Hand-Cut & Spice Roast', description: 'Fresh seasonal fruit sun-dried and tossed with stone-ground masala.' },
        { stepLabel: 'Stage 02', title: '14-Day Rooftop Maturation', description: 'Submerged in warm mustard oil under natural sun until tender.' },
        { stepLabel: 'Stage 03', title: 'Spill-Proof Glass Dispatch', description: 'Induction-sealed lid + bubble armor arrives fresh cleanly.' },
      ],
      reviews: [
        { name: 'Moumita Das', city: 'Dhaka', rating: 5, comment: 'Just like my nani used to make! The roasted garlic cloves inside are heavenly.', verified: true },
        { name: 'Tanmoy Saha', city: 'Sylhet', rating: 5, comment: 'Naga achar actually packs real aromatic heat without burning your stomach.', verified: true },
        { name: 'Rina Begum', city: 'Khulna', rating: 5, comment: 'Not a single drop spilled in delivery. Ordered the 3-jar combo twice.', verified: true },
      ],
      faqs: [
        { question: 'Does it need refrigeration?', answer: 'No—keep it submerged in oil and always use a dry spoon. Lasts 12+ months at room temperature.' },
        { question: 'Is the Naga flavor super spicy?', answer: 'Our Naga jar is aromatic medium-high heat; you can choose mild Kashmiri Mango in our trio pack.' },
      ],
    }),
  },

  /* 8. FOOD - Artisanal Sweets */
  {
    id: 'food-artisanal-sweets',
    name: 'Artisanal Sweets & Mithai Box',
    niche: 'FOOD',
    layoutEngine: 'royal-heritage-crest',
    layoutLabel: 'Royal Heritage Crest',
    description: 'Royal saffron & maroon festive frame tailored for artisanal ghee sweets, laddu, and bakery gift hampers.',
    swatches: ['#881337', '#D97706', '#FFFBF2'],
    defaultStyle: {
      primaryColor: '#881337',
      accentColor: '#D97706',
      bgColor: '#FFFBF2',
      surfaceColor: '#FFFFFF',
      textColor: '#2B1117',
      fontPairing: 'serif',
      buttonRadius: 'rounded',
    },
    starterContent: makeContent({
      announcementText: 'Made Fresh Every Morning in Pure Cow Ghee · Order Before 4 PM for Next-Day Dispatch!',
      badge: 'PURE DESI GHEE · HANDCRAFTED',
      headline: 'Royal Ghee Motichoor, Kaju Barfi & Saffron Laddu Box',
      subheadline:
        'Slow-cooked in 100% pure Baghabari cow ghee with Iranian saffron and roasted cashews—zero dalda, zero synthetic essence.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Order Festive Sweet Box',
      priceLabel: '৳ 1,250 / Box',
      originalPriceLabel: '৳ 1,550 / Box',
      trustPills: ['Zero Dalda / Palm Fat', 'Vacuum Fresh Tray', 'Same-Day Kitchen Bake'],
      problems: [
        'Heavy greasy dalda coating that sticks unpleasantly on the palate',
        'Over-sweetened cheap sugar syrup masking stale nuts',
        'Plain cardboard boxes that soak oil during gifting',
      ],
      solutions: [
        'Crafted solely in pure clarified cow ghee with balanced light sweetness',
        'Generous whole pistachios, almonds & saffron strands in every piece',
        'Food-grade vacuum-sealed inner tray keeps mithai soft for days',
      ],
      benefits: [
        { icon: 'crown', title: '100% Pure Ghee Craft', description: 'Zero dalda or vanaspati—rich melt-in-mouth texture.' },
        { icon: 'gift', title: 'Celebration-Ready Box', description: 'Foil-stamped gift hamper ideal for weddings, guests & Eid.' },
        { icon: 'sparkles', title: 'Fresh Morning Batch', description: 'Prepared on order so nothing sits on display shelves.' },
        { icon: 'shield', title: 'Hygienic Seal', description: 'Tamper-evident inner film guarantees pristine arrival.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=800&q=80', caption: 'Assorted gourmet confection craft' },
        { url: 'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=800&q=80', caption: 'Balanced mild sweetness with real nuts' },
        { url: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=800&q=80', caption: 'Luxury ribbon gift packaging' },
      ],
      comparisonRows: [
        { feature: 'Cooking Fat', ours: '100% Pure Cow Ghee', others: 'Dalda / vegetable shortening' },
        { feature: 'Sweetness Level', ours: 'Balanced Mild Gourmet', others: 'Heavy sugar-soaked' },
        { feature: 'Nut Quality', ours: 'Whole California Almonds & Cashews', others: 'Crushed peanut substitutes' },
      ],
      timelineSteps: [
        { stepLabel: 'Dawn', title: 'Small-Batch Ghee Roasting', description: 'Roasted fresh in copper/steel kadhais with natural saffron.' },
        { stepLabel: 'Noon', title: 'Vacuum Moisture Sealing', description: 'Locked inside individual compartments so pieces keep shape.' },
        { stepLabel: 'Doorstep', title: 'Express Safe Delivery', description: 'Dispatched upright in shock-proof outer sleeves.' },
      ],
      reviews: [
        { name: 'Humayun Kabir', city: 'Dhaka', rating: 5, comment: 'Sent this box for my sister’s engagement—everyone asked where we ordered from!', verified: true },
        { name: 'Lamia Rahman', city: 'Barishal', rating: 5, comment: 'Light sweetness and real ghee fragrance. Worth every taka.', verified: true },
        { name: 'Asif Mahmud', city: 'Chattogram', rating: 5, comment: 'Arrived intact via courier and tasted freshly made.', verified: true },
      ],
      faqs: [
        { question: 'How many days do they stay fresh?', answer: '7 days at cool room temperature or up to 20 days refrigerated.' },
        { question: 'Can I add a custom gift note?', answer: 'Yes, simply type your gift message inside the Order Notes field below.' },
      ],
    }),
  },

  /* 9. FOOD - Sylhet Tea & Specialty Coffee */
  {
    id: 'food-coffee-tea',
    name: 'Sylhet Estate Tea & Craft Coffee',
    niche: 'FOOD',
    layoutEngine: 'gourmet-kitchen-zine',
    layoutLabel: 'Gourmet Kitchen Zine',
    description: 'Warm espresso & sage editorial layout for single-estate Sylhet tea, matcha, and small-batch roasted coffee.',
    swatches: ['#4A2C2A', '#F7F3EE', '#6B8E23'],
    defaultStyle: {
      primaryColor: '#4A2C2A',
      accentColor: '#6B8E23',
      bgColor: '#F7F3EE',
      surfaceColor: '#FFFFFF',
      textColor: '#231615',
      fontPairing: 'serif',
      buttonRadius: 'pill',
    },
    starterContent: makeContent({
      announcementText: 'Fresh Roasted Weekly · Free Stainless Infuser Spoon on 2-Pack Orders!',
      badge: 'SINGLE ESTATE · SMALL BATCH ROAST',
      headline: 'Rich Aromatic Estate Tea & Craft Reserve Coffee',
      subheadline:
        'Packed within 48 hours of garden sorting and medium-dark roasting—delivering silky crema, bright floral notes, and zero dust.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Order Your Fresh Bag',
      priceLabel: '৳ 790',
      originalPriceLabel: '৳ 1,050',
      trustPills: ['Packed Within 48h', 'Whole Leaf & Bean Grade', 'One-Way Aroma Valve'],
      problems: [
        'Supermarket tins sitting stale for 9+ months with flat cardboard taste',
        'Bitter dust grades hiding behind bold packaging claims',
        'Loses aroma two days after opening',
      ],
      solutions: [
        'Small weekly batches from Sreemangal single gardens and craft roasters',
        'Resealable nitrogen-flushed aroma valve pouches lock peak oils inside',
        'Choose Whole Bean, French Press, Espresso, or Classic Loose Leaf',
      ],
      benefits: [
        { icon: 'coffee', title: 'Fresh-Roast Aroma', description: 'Rich golden liquor and thick café crema at home.' },
        { icon: 'leaf', title: 'Zero Fannings Dust', description: 'Whole leaves & hand-sorted beans without bitter stem scraps.' },
        { icon: 'sparkles', title: 'Balanced Smooth Finish', description: 'Delicious black, iced, or with steamed milk.' },
        { icon: 'truck', title: 'Nationwide Home Delivery', description: 'Ships same day with Cash on Delivery.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80', caption: 'Barista-grade morning brew at home' },
        { url: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80', caption: 'Whole leaf clear golden infusion' },
        { url: 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=800&q=80', caption: 'Slow-roasted fragrant beans' },
      ],
      comparisonRows: [
        { feature: 'Freshness Date', ours: 'Packed This Week', others: '6–14 months old' },
        { feature: 'Leaf / Bean Grade', ours: '100% Orthodox Grade A', others: 'Low-cost dust blend' },
        { feature: 'Pouch Seal', ours: 'Zip + One-Way Degas Valve', others: 'Plain non-resealable box' },
      ],
      timelineSteps: [
        { stepLabel: 'Pick', title: 'High-Slope Harvest', description: 'Tender top buds & dense ripe cherries selected at peak season.' },
        { stepLabel: 'Craft', title: 'Precision Firing / Roasting', description: 'Locked for caramel sweetness without burnt bitterness.' },
        { stepLabel: 'Pour', title: 'Sealed Fresh To Your Cup', description: 'Arrives fragrant ready for your morning ritual.' },
      ],
      reviews: [
        { name: 'Zayed Hossain', city: 'Dhaka', rating: 5, comment: 'That bloom when hot water hits the grounds tells you it was actually roasted fresh!', verified: true },
        { name: 'Nabila Zaman', city: 'Chattogram', rating: 5, comment: 'Love the Sylhet leaf blend—zero bitterness even without sugar.', verified: true },
        { name: 'Raihan Chowdhury', city: 'Khulna', rating: 5, comment: 'Resealable pouch keeps it smelling like a specialty café every morning.', verified: true },
      ],
      faqs: [
        { question: 'Is it strong enough for milk tea / dudh cha?', answer: 'Yes! Select our Classic Malai Strength blend or Espresso Roast for bold café-style milk drinks.' },
        { question: 'Can I request fine or coarse grind?', answer: 'Mention your brewing method (Moka pot, French press, Drip) in Order Notes if needed.' },
      ],
    }),
  },

  /* 10. ELECTRONICS - ANC Audio / Earbuds */
  {
    id: 'electronics-flagship-audio',
    name: 'ANC Wireless Earbuds & Audio',
    niche: 'ELECTRONICS',
    layoutEngine: 'obsidian-cyber-tech',
    layoutLabel: 'Obsidian Cyber Tech',
    description: 'High-tech obsidian dark mode with electric cyan glow, tech spec cards, and sleek conversion checkout.',
    swatches: ['#090D16', '#38BDF8', '#1E293B'],
    defaultStyle: {
      primaryColor: '#0284C7',
      accentColor: '#38BDF8',
      bgColor: '#090D16',
      surfaceColor: '#111827',
      textColor: '#F8FAFC',
      fontPairing: 'bold',
      buttonRadius: 'rounded',
    },
    starterContent: makeContent({
      announcementText: 'Flash Tech Drop · Save ৳900 + Free Silicone Protective Case Included Today!',
      badge: 'HYBRID 42dB ANC · BLUETOOTH 5.4',
      headline: 'Studio-Grade 42dB Noise Cancelling Wireless Earbuds',
      subheadline:
        'Silence Dhaka traffic noise with dual-mic AI call clarity, 38-hour pocket battery life, IPX5 sweat shield, and 45ms gaming low-latency.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Claim Flash Tech Deal',
      priceLabel: '৳ 2,490',
      originalPriceLabel: '৳ 3,390',
      trustPills: ['6-Month Replacement Warranty', 'Bluetooth 5.4 Fast Pair', 'Cash on Delivery'],
      problems: [
        'Traffic noise and wind ruin calls while commuting',
        'Audio delay ruins competitive PUBG / Free Fire matches',
        'Cheap knockoffs die within 2 months with zero warranty support',
      ],
      solutions: [
        'Active 42dB Hybrid ANC + Quad-Mic ENC isolates your voice cleanly',
        'Dedicated 45ms Ultra-Low Latency Game Mode keeps footsteps synced',
        'Backed by 6-month official seal replacement warranty card inside box',
      ],
      benefits: [
        { icon: 'zap', title: '42dB Hybrid ANC', description: 'Block street hum, office chatter, and bus noise on demand.' },
        { icon: 'battery', title: '38-Hour Playtime', description: 'USB-C fast charge gives 3 hours of music in just 10 minutes.' },
        { icon: 'mic', title: 'Crystal Clear Calls', description: '4 AI beam-forming mics filter background traffic.' },
        { icon: 'shield', title: '6-Month Warranty', description: 'Official warranty seal & quick replacement support.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?auto=format&fit=crop&w=800&q=80', caption: 'Matte anodized charging pocket case' },
        { url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80', caption: 'Tuned 13mm dynamic titanium drivers' },
        { url: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80', caption: 'Ergonomic ear tips in S / M / L sizes' },
      ],
      comparisonRows: [
        { feature: 'Noise Cancellation', ours: 'True 42dB Hybrid ANC', others: 'Fake ANC label / passive only' },
        { feature: 'Bluetooth Chip', ours: 'Bluetooth 5.4 Dual-Device', others: 'Old 5.0 unstable drop' },
        { feature: 'Gaming Latency', ours: '45ms Esports Sync', others: '250ms noticeable lag' },
        { feature: 'Warranty', ours: '6-Month Official Replacement', others: '7-day checking only' },
      ],
      timelineSteps: [
        { stepLabel: 'Open Lid', title: 'Instant 1-Second Auto Pair', description: 'Hall sensor connects before the buds even reach your ears.' },
        { stepLabel: 'Tap & Hold', title: 'Switch ANC / Transparency', description: 'Mute noise on the bus or hear announcements with one touch.' },
        { stepLabel: 'Drop In Case', title: '10-Min Rapid Top-Up', description: 'USB-C fast charging delivers hours of non-stop playback.' },
      ],
      reviews: [
        { name: 'Fahim Shahriar', city: 'Dhaka', rating: 5, comment: 'Bass punch is deep without muddying vocals, and ANC actually quiets rickshaw noise.', verified: true },
        { name: 'Mehedi Hasan', city: 'Chattogram', rating: 5, comment: 'Tested latency in BGMI and mic on Zoom calls—both work flawlessly at this price.', verified: true },
        { name: 'Ishrak Ahmed', city: 'Rajshahi', rating: 5, comment: 'Matte case feels premium and warranty card came sealed inside.', verified: true },
      ],
      faqs: [
        { question: 'Does it work with both iPhone and Android?', answer: 'Yes! Universal Bluetooth 5.4 pairs seamlessly with iOS, Android, Windows laptops, and Mac.' },
        { question: 'Can I check the seal and power on before paying?', answer: 'We ship official factory-sealed boxes with 7-day instant fault swap plus 6-month warranty.' },
      ],
    }),
  },

  /* 11. ELECTRONICS - AMOLED Smartwatch */
  {
    id: 'electronics-smartwatch-pro',
    name: 'AMOLED Smartwatch & Wearable',
    niche: 'ELECTRONICS',
    layoutEngine: 'bento-modern-saas',
    layoutLabel: 'Modular Bento Grid',
    description: 'Clean graphite & cobalt Bento spec grid showcasing AMOLED displays, battery stats, and strap bundles.',
    swatches: ['#1E3A8A', '#F1F5F9', '#0F172A'],
    defaultStyle: {
      primaryColor: '#1D4ED8',
      accentColor: '#0EA5E9',
      bgColor: '#F1F5F9',
      surfaceColor: '#FFFFFF',
      textColor: '#0F172A',
      fontPairing: 'bold',
      buttonRadius: 'rounded',
    },
    starterContent: makeContent({
      announcementText: 'AMOLED Pro Launch · Get 1 Free Extra Magnetic/Nylon Strap With Every Watch!',
      badge: '1.43" SUPER AMOLED · BLUETOOTH CALLING',
      headline: 'Ultra-Crisp AMOLED Calling Smartwatch With Titanium Bezel',
      subheadline:
        'Sunlight-bright 60Hz Always-On Display, crystal Bluetooth voice calling, 100+ workout modes, and 10-day battery life on one charge.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Order Watch + Free Extra Strap',
      priceLabel: '৳ 3,290',
      originalPriceLabel: '৳ 4,490',
      trustPills: ['Always-On AMOLED', 'IP68 Waterproof', '1-Year Replacement Warranty'],
      problems: [
        'Dim washed-out LCD screens invisible outdoors in sunlight',
        'Lagging scroll menus and batteries dying every evening',
        'Cheap plastic cases that scratch on day one',
      ],
      solutions: [
        '600-nit 60Hz AMOLED panel stays razor-sharp in direct afternoon sun',
        'CNC zinc-alloy metallic frame rated IP68 against rain and splashes',
        'Up to 10 days battery life plus magnetic pogo fast dock included',
      ],
      benefits: [
        { icon: 'sun', title: '60Hz Always-On AMOLED', description: 'Silky watch faces & instant notifications.' },
        { icon: 'phone', title: 'Wrist Bluetooth Calling', description: 'Answer calls cleanly while driving or at the gym.' },
        { icon: 'heart', title: '24/7 Health Suite', description: 'Tracks heart rate, SpO2, sleep stages & steps.' },
        { icon: 'shield', title: 'IP68 Rain & Sweat Proof', description: 'Wear confidently through rain, workouts & handwashing.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80', caption: 'Precision alloy finish' },
        { url: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=800&q=80', caption: 'Office & gym dual strap look' },
        { url: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80', caption: 'Crisp curved display clarity' },
      ],
      comparisonRows: [
        { feature: 'Display Panel', ours: '1.43" 60Hz True AMOLED', others: 'Low-res washed LCD' },
        { feature: 'Battery Endurance', ours: '7–10 Days Normal Use', others: 'Needs daily charging' },
        { feature: 'Included Straps', ours: '2 Straps (Silicone + Bonus)', others: '1 basic strap only' },
      ],
      timelineSteps: [
        { stepLabel: 'Setup', title: 'QR Scan & Instant Sync', description: 'Syncs contacts, WhatsApp/Messenger alerts & custom photos in 30 sec.' },
        { stepLabel: 'Workday', title: 'Formal Metal or Leather Look', description: 'Quick-release pins swap from gym silicone to office style instantly.' },
        { stepLabel: 'Weekend', title: 'Full Fitness & Sleep Insights', description: 'Track steps, calories & deep sleep score effortlessly.' },
      ],
      reviews: [
        { name: 'Shafqat Karim', city: 'Dhaka', rating: 5, comment: 'Always-on AMOLED is ridiculously crisp and the free extra strap was an awesome bonus!', verified: true },
        { name: 'Arif Hossain', city: 'Gazipur', rating: 5, comment: 'Battery easily hits 8 days with Bluetooth calling turned on.', verified: true },
        { name: 'Tanjila Akter', city: 'Sylhet', rating: 5, comment: 'Bought the couple combo for me and my husband—both love it.', verified: true },
      ],
      faqs: [
        { question: 'Does it receive WhatsApp & Messenger notifications?', answer: 'Yes, displays full message previews and incoming call alerts on both iOS and Android.' },
        { question: 'Are standard 22mm straps compatible?', answer: 'Yes, any standard 22mm quick-release strap fits smoothly.' },
      ],
    }),
  },

  /* 12. ELECTRONICS - Viral Smart Home/Kitchen Gadget */
  {
    id: 'electronics-home-gadget',
    name: 'Viral Smart Home & Kitchen Gadget',
    niche: 'ELECTRONICS',
    layoutEngine: 'cartflows-vsl-longform',
    layoutLabel: 'CartFlows Pro VSL Funnel',
    description: 'High-urgency orange & slate direct-response VSL layout tailored for viral kitchen appliances, trimmers, and problem-solver gadgets.',
    swatches: ['#EA580C', '#FFF7ED', '#1C1917'],
    defaultStyle: {
      primaryColor: '#EA580C',
      accentColor: '#DC2626',
      bgColor: '#FFFDF9',
      surfaceColor: '#FFFFFF',
      textColor: '#1C1917',
      fontPairing: 'bold',
      buttonRadius: 'rounded',
    },
    starterContent: makeContent({
      announcementText: '40% OFF Today Only · Almost Sold Out — Pay Cash After Checking Parcel!',
      badge: 'VIRAL SMART PROBLEM SOLVER',
      headline: 'Cut Daily Prep Time In Half With One-Touch Smart Power',
      subheadline:
        'Cordless USB-C rechargeable, whisper-quiet brushless motor, and stainless blades built for effortless everyday home convenience.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'YES! Claim 40% Off Today',
      priceLabel: '৳ 1,190',
      originalPriceLabel: '৳ 1,990',
      trustPills: ['USB-C Rechargeable', 'Open-Box Delivery Check', '7-Day Instant Swap'],
      problems: [
        'Messy tangled cords taking over limited counter space',
        'Weak underpowered motors stalling mid-task',
        'Hard-to-clean parts that gather rust after two washes',
      ],
      solutions: [
        'Cordless 2000mAh lithium battery runs up to 25 cycles per charge',
        'High-torque copper motor handles tough jobs in 10 seconds flat',
        'One-twist detachable rinse-safe body cleans under running water',
      ],
      benefits: [
        { icon: 'zap', title: '10-Second Speed', description: 'High-RPM brushless motor delivers instant crisp results.' },
        { icon: 'battery', title: 'Type-C Anywhere Charge', description: 'Charge with your regular phone cable or powerbank.' },
        { icon: 'check', title: 'Compact Travel-Ready', description: 'Fits easily in a drawer, backpack, or kitchen cabinet.' },
        { icon: 'shield', title: 'Zero-Risk COD', description: 'Pay only when the parcel reaches your hands.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1584990347449-a5d9f800a783?auto=format&fit=crop&w=800&q=80', caption: 'Effortless daily home workflow' },
        { url: 'https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?auto=format&fit=crop&w=800&q=80', caption: 'Sleek minimalist countertop look' },
        { url: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=800&q=80', caption: 'Safe food-grade stainless hardware' },
      ],
      comparisonRows: [
        { feature: 'Motor Core', ours: 'Pure Copper High-Torque', others: 'Weak aluminum toy motor' },
        { feature: 'Charging Port', ours: 'Modern USB Type-C', others: 'Fragile round pin / AA batteries' },
        { feature: 'Blade Quality', ours: '304 Food-Grade Stainless', others: 'Thin rust-prone steel' },
      ],
      timelineSteps: [
        { stepLabel: '1. Load', title: 'Drop & Lock Safety Lid', description: 'Magnetic safety lock ensures it never spins unless sealed.' },
        { stepLabel: '2. Press', title: 'One-Touch 10-Sec Cycle', description: 'Effortless uniform finish with zero manual strain.' },
        { stepLabel: '3. Rinse', title: '60-Second Clean', description: 'Detach blade head, rinse clean, and place anywhere.' },
      ],
      reviews: [
        { name: 'Sumaiya Islam', city: 'Dhaka', rating: 5, comment: 'Honestly my most used gadget at home now. Powerful motor and super easy to wash!', verified: true },
        { name: 'Naimur Rahman', city: 'Mymensingh', rating: 5, comment: 'Bought 1 for home and ordered 2 more for my mom and sister using the combo discount.', verified: true },
        { name: 'Tania Sultana', city: 'Chattogram', rating: 5, comment: 'Compact yet surprisingly strong. Delivered next day!', verified: true },
      ],
      faqs: [
        { question: 'Does it include a charging cable?', answer: 'Yes, a USB-C cable and instruction manual come inside the box.' },
        { question: 'What if I receive a defective unit?', answer: 'Every piece is tested before dispatch, and we offer a 7-day hassle-free replacement.' },
      ],
    }),
  },

  /* 13. FASHION - Festive Panjabi / Sharee */
  {
    id: 'fashion-panjabi-festive',
    name: 'Festive Panjabi & Ethnic Lookbook',
    niche: 'FASHION',
    layoutEngine: 'maison-editorial-magazine',
    layoutLabel: 'Maison Editorial Magazine',
    description: 'High-fashion dusty rose & espresso editorial lookbook with portrait gallery for Panjabi, Sharee, and Salwar sets.',
    swatches: ['#8E4C52', '#FDFBF7', '#261D1E'],
    defaultStyle: {
      primaryColor: '#8E4C52',
      accentColor: '#C59B27',
      bgColor: '#FDFBF7',
      surfaceColor: '#FFFFFF',
      textColor: '#261D1E',
      fontPairing: 'serif',
      buttonRadius: 'pill',
    },
    starterContent: makeContent({
      announcementText: 'Limited Festive Artisanal Drop · Free Size Exchange Within 7 Days!',
      badge: '100% MERCERIZED EGYPTIAN COTTON',
      headline: 'Signature Artisanal Panjabi & Festive Ethnic Edition',
      subheadline:
        'Tailored breathable luxury weave with tonal thread embroidery, concealed placket, and effortless drape designed for all-day comfort.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Order Your Signature Fit',
      priceLabel: '৳ 1,890',
      originalPriceLabel: '৳ 2,450',
      trustPills: ['Breathable Premium Cotton', 'Free Size Exchange', 'Cash on Delivery'],
      problems: [
        'Stiff synthetic blends that trap sweat within 30 minutes',
        'Loose uneven embroidery threads and shrinking after one wash',
        'Harsh boxy cuts that never drape properly on the shoulders',
      ],
      solutions: [
        'Pre-shrunk long-staple cotton stays cool even in warm weather',
        'Precision computerized + hand-finished collar & cuff detailing',
        'Tailored Asian fit graded across M, L, XL, and XXL',
      ],
      benefits: [
        { icon: 'sparkles', title: 'Cool All-Day Drape', description: 'Ultra-soft combed cotton weave breathes naturally.' },
        { icon: 'check', title: 'Zero Color Bleed', description: 'Reactive-dyed fabric stays vibrant wash after wash.' },
        { icon: 'gift', title: 'Boutique Gift Box', description: 'Arrives neatly pressed inside a reusable gift sleeve.' },
        { icon: 'refresh', title: 'Easy Size Swap', description: 'Wrong size? Instant doorstep exchange at minimal hassle.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80', caption: 'Intricate neckline & cuff embroidery' },
        { url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80', caption: 'Rich ceremonial drape and texture' },
        { url: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=800&q=80', caption: 'Premium tailored finishing' },
      ],
      comparisonRows: [
        { feature: 'Fabric Feel', ours: '100% Mercerized Cotton', others: 'Heat-trapping poly-cotton' },
        { feature: 'Pre-Wash Shrinkage', ours: 'Pre-Shrunk & Enzyme Washed', others: 'Shrinks 1–2 inches after wash' },
        { feature: 'Size Exchange', ours: 'Guaranteed 7-Day Swap', others: 'No return after delivery' },
      ],
      timelineSteps: [
        { stepLabel: 'Weave', title: 'Combed Long-Staple Yarn', description: 'Silky smooth surface sheen without scratchy stiffness.' },
        { stepLabel: 'Stitch', title: 'Boutique Single-Needle Seam', description: 'Double-reinforced side slits, pockets & concealed buttons.' },
        { stepLabel: 'Fit', title: 'Tailored Silhouette', description: 'Select your regular size (mention chest/height in Order Notes if unsure).' },
      ],
      reviews: [
        { name: 'Saifuddin Chowdhury', city: 'Dhaka', rating: 5, comment: 'Fabric feels so soft and airy. Wore it from noon till midnight with zero discomfort.', verified: true },
        { name: 'Maliha Rahman', city: 'Chattogram', rating: 5, comment: 'Bought matching sets for Eid—stitching quality rivals high-end boutiques.', verified: true },
        { name: 'Yusuf Ali', city: 'Sylhet', rating: 5, comment: 'Sizing guide was spot on and color matched photos 100%.', verified: true },
      ],
      faqs: [
        { question: 'How do I specify my size (M / L / XL / XXL)?', answer: 'Choose your bundle below and write your size in the Order Notes field, or pick from the package name.' },
        { question: 'What if the size doesn’t fit me?', answer: 'Simply keep the hangtag intact and request an instant size swap within 7 days.' },
      ],
    }),
  },

  /* 14. FASHION - Streetwear / Sneakers Drop */
  {
    id: 'fashion-streetwear-drop',
    name: 'Limited Streetwear & Sneakers Drop',
    niche: 'FASHION',
    layoutEngine: 'obsidian-cyber-tech',
    layoutLabel: 'Obsidian Cyber Tech',
    description: 'Bold monochrome & neon lime drop-culture showcase built for heavy GSM hoodies, tees, sneakers, and caps.',
    swatches: ['#111111', '#A3E635', '#27272A'],
    defaultStyle: {
      primaryColor: '#65A30D',
      accentColor: '#A3E635',
      bgColor: '#0A0A0B',
      surfaceColor: '#161618',
      textColor: '#FAFAFA',
      fontPairing: 'bold',
      buttonRadius: 'sharp',
    },
    starterContent: makeContent({
      announcementText: 'DROP 04 NOW LIVE · Strictly Limited Batch — Free Tote Bag on Combo Orders!',
      badge: '320 GSM HEAVYWEIGHT · DROP EXCLUSIVE',
      headline: 'Heavyweight Drop-Shoulder Streetwear Edition',
      subheadline:
        'Ultra-plush 320 GSM French Terry fleece & puffed high-density screen print engineered to hold boxy structure without fading or pilling.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Cop Your Drop Fit',
      priceLabel: '৳ 1,390',
      originalPriceLabel: '৳ 1,850',
      trustPills: ['320 GSM Heavy Cotton', 'No-Crack Puff Print', 'Pay Cash on Delivery'],
      problems: [
        'Thin 160 GSM tees that lose collar shape in two washes',
        'Cheap rubber prints peeling and cracking after drying',
        'Tight awkward sleeves instead of real relaxed drop-shoulder cut',
      ],
      solutions: [
        'Heavyweight 320 GSM 100% Ring-Spun Terry drapes effortlessly',
        'Industrial cured plastisol / puff ink survives 100+ machine washes',
        'Authentic oversized boxy streetwear silhouette with thick ribbed neck',
      ],
      benefits: [
        { icon: 'layers', title: '320 GSM Heavy Weight', description: 'Substantial luxury hand-feel you notice the second you wear it.' },
        { icon: 'sparkles', title: 'Ribbed Anti-Sag Collar', description: '2x2 Lycra rib collar never turns wavy.' },
        { icon: 'zap', title: 'Fade-Proof Print', description: 'Zero cracking even after repeated cold washes.' },
        { icon: 'truck', title: '48-Hr Express Drop', description: 'Packaged cleanly with collectible drop sticker.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80', caption: 'True boxy oversized silhouette' },
        { url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80', caption: 'Heavyweight cotton fleece texture' },
        { url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80', caption: 'Pairs effortlessly with chunky kicks' },
      ],
      comparisonRows: [
        { feature: 'Fabric Weight', ours: '320 GSM Heavy Terry', others: 'Thin 160–180 GSM jersey' },
        { feature: 'Print Durability', ours: 'Cured High-Density Ink', others: 'Cracks after 3 washes' },
        { feature: 'Silhouette Cut', ours: 'True Drop-Shoulder Boxy', others: 'Scaled-up regular tee' },
      ],
      timelineSteps: [
        { stepLabel: 'Mill', title: 'Custom-Knit 320 GSM Fabric', description: 'Bio-washed so fabric is pill-free and buttery soft inside.' },
        { stepLabel: 'Studio', title: 'Multi-Layer Ink Curing', description: 'Crisp high-relief graphic artwork pressed at controlled heat.' },
        { stepLabel: 'Street', title: 'Numbered Drop Packaging', description: 'Delivered fast in protective zip-lock garment pouch.' },
      ],
      reviews: [
        { name: 'Ayaan Karim', city: 'Dhaka', rating: 5, comment: 'Collar thickness and weight are literally export-store tier. Immediately ordered the duo pack.', verified: true },
        { name: 'Zahin Islam', city: 'Chattogram', rating: 5, comment: 'Drop-shoulder fit hits perfect at 5ft 10in Large. Print feels solid.', verified: true },
        { name: 'Rafiqul Hoque', city: 'Sylhet', rating: 5, comment: 'Zero shrinkage after wash, holds boxy shape cleanly.', verified: true },
      ],
      faqs: [
        { question: 'Should I size up or pick my regular size?', answer: 'Fits are naturally relaxed drop-shoulder. Pick your regular size for an effortless oversized fit.' },
        { question: 'How should I wash it?', answer: 'Wash inside-out in cold water; do not iron directly over raised graphic prints.' },
      ],
    }),
  },

  /* 15. BEAUTY - Skincare / Glow Serum */
  {
    id: 'beauty-skincare-serum',
    name: 'Dermatologist Skincare & Glow Serum',
    niche: 'BEAUTY',
    layoutEngine: 'clinical-derma-lab',
    layoutLabel: 'Clinical Lab Results',
    description: 'Clean clinical glass-skin rose & ivory results flow designed for Vitamin C, Niacinamide, hair oils, and sunscreens.',
    swatches: ['#BE185D', '#FFF5F8', '#3F1D2B'],
    defaultStyle: {
      primaryColor: '#BE185D',
      accentColor: '#EC4899',
      bgColor: '#FFF8FA',
      surfaceColor: '#FFFFFF',
      textColor: '#2E131E',
      fontPairing: 'sans',
      buttonRadius: 'pill',
    },
    starterContent: makeContent({
      announcementText: 'Clinical Glass-Skin Routine · Free Gua Sha / Sample Pouch on 2-Bottle Combo!',
      badge: '10% NIACINAMIDE + HYALURONIC + VIT-C',
      headline: 'Visible Dark-Spot Fade & Glass-Skin Hydration In 21 Days',
      subheadline:
        'Featherlight non-sticky brightening serum formulated for humid tropical skin—paraben-free, fragrance-free, and zero white-cast.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Get Your Glow Bottle Now',
      priceLabel: '৳ 950',
      originalPriceLabel: '৳ 1,300',
      trustPills: ['Dermatologist Tested', 'Zero Sticky Residue', '100% Authentic Batch'],
      problems: [
        'Greasy heavy creams that clog pores and trigger monsoon breakouts',
        'Counterfeit imported serums causing sudden skin irritation',
        'Harsh bleaching creams that thin skin and rebound darker',
      ],
      solutions: [
        'Water-light serum absorbs in 8 seconds leaving bouncy satin glow',
        'QR-verifiable authentic formulation balanced at skin-friendly pH 5.5',
        'Safe brightening Niacinamide + Alpha Arbutin calms redness smoothly',
      ],
      benefits: [
        { icon: 'sparkles', title: 'Fades Stubborn Marks', description: 'Targets post-acne spots & uneven sun tan gently.' },
        { icon: 'droplet', title: '48-Hour Barrier Hydration', description: 'Multi-molecular hyaluronic acid plumps fine lines.' },
        { icon: 'shield', title: 'Sensitive-Skin Safe', description: 'Zero alcohol, zero steroid, zero artificial perfume.' },
        { icon: 'check', title: 'All-Skin Compatible', description: 'Balanced for oily, combination, and dry skin.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80', caption: 'Silky fast-absorbing water-gel drop' },
        { url: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80', caption: 'Clean radiant morning routine' },
        { url: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=800&q=80', caption: 'UV-protected frosted dropper bottle' },
      ],
      comparisonRows: [
        { feature: 'Texture in Humid Weather', ours: '8-Sec Zero-Oil Absorb', others: 'Sticky greasy film' },
        { feature: 'Active Purity', ours: 'Steroid & Paraben Free', others: 'Hidden harsh bleaches' },
        { feature: 'Packaging', ours: 'UV-Tinted Glass Dropper', others: 'Clear plastic degradation' },
      ],
      timelineSteps: [
        { stepLabel: 'Day 03', title: 'Calm Hydrated Bounce', description: 'Skin feels softer and looks less dull right after cleansing.' },
        { stepLabel: 'Day 14', title: 'Balanced Oil & Refined Pores', description: 'T-zone shine decreases while cheeks keep natural dewiness.' },
        { stepLabel: 'Day 28', title: 'Visibly Clearer Even Tone', description: 'Stubborn acne marks fade noticeably without irritation.' },
      ],
      reviews: [
        { name: 'Tasnia Farin', city: 'Dhaka', rating: 5, comment: 'My acne marks started fading in two weeks and it never feels sticky under sunscreen!', verified: true },
        { name: 'Mehjabin Rahman', city: 'Chattogram', rating: 5, comment: 'Authentic sealed dropper, gentle on my ultra-sensitive skin.', verified: true },
        { name: 'Nafisa Islam', city: 'Sylhet', rating: 5, comment: 'Second bottle ordered in the 2-pack combo. Best value.', verified: true },
      ],
      faqs: [
        { question: 'Can I use it both morning and night?', answer: 'Yes! Apply 3–4 drops on damp cleansed skin before moisturizer, and pair with SPF in daytime.' },
        { question: 'Is it safe for acne-prone oily skin?', answer: 'Absolutely—it is non-comedogenic and specifically balanced to regulate excess sebum.' },
      ],
    }),
  },

  /* 16. BEAUTY - Luxury Perfume & Attar */
  {
    id: 'perfume-attar-luxe',
    name: 'Signature Perfume & Royal Oud Attar',
    niche: 'BEAUTY',
    layoutEngine: 'royal-heritage-crest',
    layoutLabel: 'Royal Heritage Crest',
    description: 'Opulent midnight plum & antique gold framed scent-notes journey built for EDP fragrances, attar, and oud discovery sets.',
    swatches: ['#3B0764', '#D4AF37', '#FDFBF7'],
    defaultStyle: {
      primaryColor: '#581C87',
      accentColor: '#C59B27',
      bgColor: '#FCF9F3',
      surfaceColor: '#FFFFFF',
      textColor: '#1E1029',
      fontPairing: 'serif',
      buttonRadius: 'rounded',
    },
    starterContent: makeContent({
      announcementText: '35% Extrait Concentration · Free 5ml Pocket Travel Atomizer With Every 50ml Bottle!',
      badge: 'EXTRAIT DE PARFUM · 12-HOUR SILLAGE',
      headline: 'Royal Amber Oud & French Extrait Signature Fragrance',
      subheadline:
        'Blended with aged French & Arabian essential oils at 35% Extrait oil concentration—radiates effortless warmth on skin & fabric all day.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Order Signature Scent Box',
      priceLabel: '৳ 1,490',
      originalPriceLabel: '৳ 2,100',
      trustPills: ['35% High Oil Concentration', '12+ Hr Fabric Longevity', 'Money-Back Scent Promise'],
      problems: [
        'Watered-down clones that vanish completely after 45 minutes',
        'Harsh rubbing-alcohol blast right after spraying',
        'Cheap leaky atomizers wasting fragrance in your pocket',
      ],
      solutions: [
        'Aged 60 days in maceration tanks for smooth rounded luxury projection',
        'Pure cosmetic-grade grain base gives smooth crisp opening',
        'Fine-mist pressurized French atomizer inside heavy crystal glass',
      ],
      benefits: [
        { icon: 'sparkles', title: '12+ Hr Lasting Power', description: 'Two sprays stay noticeable from morning office to dinner.' },
        { icon: 'crown', title: 'Compliment Magnet Blend', description: 'Warm saffron, velvet rose, smoky agarwood & white musk.' },
        { icon: 'gift', title: 'Free 5ml Travel Tester', description: 'Try the free tester first before breaking the main bottle seal!' },
        { icon: 'shield', title: 'Zero Skin Harshness', description: 'IFRA-compliant luxury oils gentle on pulse points.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80', caption: 'Heavy faceted crystal bottle' },
        { url: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=800&q=80', caption: 'Gold foil presentation box' },
        { url: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80', caption: 'Signature saffron & oud trail' },
      ],
      comparisonRows: [
        { feature: 'Fragrance Oil %', ours: '35% Extrait Grade', others: '8–12% weak EDT' },
        { feature: 'Maceration Aging', ours: '60 Days Macerated', others: 'Mixed & bottled same day' },
        { feature: 'Trial Guarantee', ours: 'Test Free 5ml Vial First', others: 'No try-before-open option' },
      ],
      timelineSteps: [
        { stepLabel: 'Top Notes', title: 'Bergamot, Saffron & Pink Pepper', description: 'Bright uplifting sparkle in the first 30 minutes.' },
        { stepLabel: 'Heart Notes', title: 'Damask Rose, Jasmine & Amber', description: 'Warm velvet character develops naturally with body heat.' },
        { stepLabel: 'Base Notes', title: 'Aged Assam Oud & Sandalwood', description: 'Lingering sophisticated dry-down lasting past 12 hours.' },
      ],
      reviews: [
        { name: 'Arman Chowdhury', city: 'Dhaka', rating: 5, comment: 'Still smelled this on my blazer three days later! Easily beats ৳12k designer bottles.', verified: true },
        { name: 'Samira Tasnim', city: 'Chattogram', rating: 5, comment: 'Zero headache-inducing alcohol blast. Pure elegance.', verified: true },
        { name: 'Hasibul Islam', city: 'Khulna', rating: 5, comment: 'Free travel vial was such a smart idea—instant keeper.', verified: true },
      ],
      faqs: [
        { question: 'Is it alcohol-free Attar or Spray Perfume?', answer: 'We offer both! Select Pure Oil Attar Roll-On or 50ml Extrait Spray in our package cards below.' },
        { question: 'Can I return it if the scent isn’t my style?', answer: 'Yes! Test the complimentary vial first—keep the main box sealed for an easy return.' },
      ],
    }),
  },

  /* 17. HOME - Luxury Bedding / Decor */
  {
    id: 'home-decor-bedding',
    name: 'Luxury Bedding & Home Decor',
    niche: 'HOME',
    layoutEngine: 'maison-editorial-magazine',
    layoutLabel: 'Maison Editorial Magazine',
    description: 'Serene warm linen & terracotta interior editorial flow for 400TC bedsheets, curtains, prayer mats, and lamps.',
    swatches: ['#7C5841', '#FAF6F1', '#2B211A'],
    defaultStyle: {
      primaryColor: '#7C5841',
      accentColor: '#B45309',
      bgColor: '#FAF6F1',
      surfaceColor: '#FFFFFF',
      textColor: '#2B211A',
      fontPairing: 'serif',
      buttonRadius: 'rounded',
    },
    starterContent: makeContent({
      announcementText: 'Hotel-Grade Bedroom Upgrade · Free Matching Cushion Covers With 2-Set Bundle!',
      badge: '400 THREAD COUNT · 100% COMBED COTTON',
      headline: '5-Star Hotel Silk-Soft Sateen King Bedsheet Set',
      subheadline:
        'Cool-to-the-touch breathable 400TC Egyptian cotton weave with deep 14-inch mattress pockets and zero lint pilling after wash.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Upgrade Your Bedroom Today',
      priceLabel: '৳ 2,190',
      originalPriceLabel: '৳ 2,950',
      trustPills: ['King Size 7.5×8.5 ft', 'Zero Color Fade', 'Cash on Delivery'],
      problems: [
        'Hot static-filled polyester sheets making summer nights restless',
        'Annoying fabric bobbles/pilling after just three washes',
        'Undersized sheets popping off mattress corners every morning',
      ],
      solutions: [
        'Pure long-staple cotton stays crisp and cool even without AC',
        'Mercerized tight weave resists pilling and gets softer with each wash',
        'Generous King 90×100 inch cut + 2 matching flanged pillow shams',
      ],
      benefits: [
        { icon: 'moon', title: 'Cool Hotel Comfort', description: 'Breathable natural fibers wick night warmth cleanly.' },
        { icon: 'sparkles', title: 'Satin-Matte Sheen', description: 'Elevates your entire master bedroom instantly.' },
        { icon: 'check', title: 'Generous King Fit', description: 'Covers thick 10-inch orthopedic mattresses easily.' },
        { icon: 'shield', title: 'Easy Machine Wash', description: 'Zero color bleeding and minimal wrinkling.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80', caption: 'Crisp minimalist hotel finish' },
        { url: 'https://images.unsplash.com/photo-1540518614846-7ede433c4574?auto=format&fit=crop&w=800&q=80', caption: 'Soft breathable combed weave' },
        { url: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=80', caption: 'Includes 2 tailored pillow covers' },
      ],
      comparisonRows: [
        { feature: 'Material Blend', ours: '100% Pure Combed Cotton', others: 'Microfiber polyester blend' },
        { feature: 'Thread Density', ours: 'True 400TC Sateen', others: 'Loose 140TC weave' },
        { feature: 'Cut Dimension', ours: 'Full King 90×100"', others: 'Short skimpy sizing' },
      ],
      timelineSteps: [
        { stepLabel: 'Thread', title: 'Long-Staple Spinning', description: 'Tightly twisted yarns eliminate loose lint fuzz.' },
        { stepLabel: 'Dye', title: 'Eco-Safe Vat Dyeing', description: 'Deep timeless neutrals resistant to sun & detergent fade.' },
        { stepLabel: 'Pack', title: 'Zip Fabric Storage Bag', description: 'Includes matching reusable cotton storage pouch.' },
      ],
      reviews: [
        { name: 'Farzana Haque', city: 'Dhaka', rating: 5, comment: 'Feels genuinely cool when lying down—best cotton bedsheet I have bought online!', verified: true },
        { name: 'Tariq Anwar', city: 'Cumilla', rating: 5, comment: 'Actually fits our thick mattress without pulling out from the corners.', verified: true },
        { name: 'Nusrat Islam', city: 'Sylhet', rating: 5, comment: 'Ordered sage green and ivory together; both colors look super classy.', verified: true },
      ],
      faqs: [
        { question: 'What pieces come in 1 set?', answer: '1 King-size bedsheet (90×100 inches) plus 2 matching standard pillow covers.' },
        { question: 'Does it shrink after first wash?', answer: 'Our fabric is pre-shrunk sanforized; wash cold or mild warm and line dry.' },
      ],
    }),
  },

  /* 18. BOOKS - Bestseller Book / Study Kit */
  {
    id: 'books-course-digital',
    name: 'Book Bundle & Study Kit',
    niche: 'BOOKS',
    layoutEngine: 'editorial-book-academy',
    layoutLabel: 'Publisher & Authority Desk',
    description: 'Sharp academic navy & amber direct-response funnel made for multi-book bundles, planners, and student combo kits.',
    swatches: ['#1E3A8A', '#FFFDF7', '#D97706'],
    defaultStyle: {
      primaryColor: '#1E3A8A',
      accentColor: '#D97706',
      bgColor: '#FCFBF7',
      surfaceColor: '#FFFFFF',
      textColor: '#0F172A',
      fontPairing: 'serif',
      buttonRadius: 'rounded',
    },
    starterContent: makeContent({
      announcementText: 'Edition 2026 Special Bundle · Free Premium Bookmark & Study Tracker Included Today!',
      badge: '4-BOOK HARDCOVER COLLECTOR SET',
      headline: 'Master Practical Focus, Wealth & Communication In 15 Mins a Day',
      subheadline:
        'Crisp cream off-white 100 GSM paper, sturdy sewn hardcover binding, and bonus digital workbook summary—delivered gift-wrapped to your door.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Order Full 4-Book Bundle',
      priceLabel: '৳ 990 / 4 Books',
      originalPriceLabel: '৳ 1,680 / 4 Books',
      trustPills: ['100 GSM Eye-Comfort Paper', 'Sewn Hardcover Binding', 'Cash on Delivery'],
      problems: [
        'Low-quality newsprint pirated reprints with blurry ink',
        'Glued spines splitting in half before chapter three',
        'Buying individual volumes at full cover price costs nearly double',
      ],
      solutions: [
        'Anti-glare 100 GSM cream paper protects eyes during late-night reading',
        'Thread-sewn lay-flat spine built to last on your bookshelf for decades',
        'Save 40%+ with our curated 4-book reader box + free habit checklist',
      ],
      benefits: [
        { icon: 'book', title: 'Eye-Friendly 100 GSM Print', description: 'Razor-sharp typography on thick cream pages with zero ink bleed.' },
        { icon: 'award', title: 'Actionable Takeaways', description: 'Highlighted chapter recaps help apply ideas immediately.' },
        { icon: 'gift', title: 'Ideal Student & Colleague Gift', description: 'Shrink-wrapped clean inside sturdy corner-safe mailers.' },
        { icon: 'truck', title: '64-District COD Shipping', description: 'Pay cash upon inspection—no card needed.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80', caption: 'Crisp high-contrast typesetting' },
        { url: 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=800&q=80', caption: 'Curated timeless library editions' },
        { url: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80', caption: 'Includes complimentary study planner card' },
      ],
      comparisonRows: [
        { feature: 'Paper Quality', ours: '100 GSM Cream Anti-Glare', others: 'Thin 60 GSM gray newsprint' },
        { feature: 'Binding Type', ours: 'Thread-Sewn Hardcover', others: 'Weak hot-melt glue' },
        { feature: 'Bundle Value', ours: '4 Books + Free Planner', others: 'Full price per copy' },
      ],
      timelineSteps: [
        { stepLabel: 'Print', title: 'High-DPI Offset Print', description: 'Crisp ink clarity with wide comfortable reading margins.' },
        { stepLabel: 'Shield', title: 'Foam Corner Guard Pack', description: 'Zero bent corners when your books travel via courier.' },
        { stepLabel: 'Read', title: 'Immediate 15-Min Daily Habit', description: 'Practical insights ready from page one.' },
      ],
      reviews: [
        { name: 'Mahir Tajwar', city: 'Dhaka', rating: 5, comment: 'Paper thickness and hardcover finish are genuinely impressive. Not a single bent corner!', verified: true },
        { name: 'Shaila Parvin', city: 'Rajshahi', rating: 5, comment: 'Bought two bundles—one for myself and one as a graduation gift for my brother.', verified: true },
        { name: 'Rifat Hasan', city: 'Sylhet', rating: 5, comment: 'Way better quality than Nilkhet roadside prints.', verified: true },
      ],
      faqs: [
        { question: 'Are these paperback or hardcover?', answer: 'Thread-sewn hardcover collector editions (paperback option also listed in package choices).' },
        { question: 'Will book corners get crushed by courier?', answer: 'Never—we wrap books in double kraft + bubble layer with reinforced corner guards.' },
      ],
    }),
  },

  /* 19. KIDS - Baby Care & Learning Box */
  {
    id: 'kids-baby-essentials',
    name: 'Safe Baby Care & Learning Box',
    niche: 'KIDS',
    layoutEngine: 'organic-apothecary',
    layoutLabel: 'Organic Apothecary Craft',
    description: 'Gentle sky & buttercream trust-first parent layout designed for baby gear, wooden educational toys, and organic baby care.',
    swatches: ['#0369A1', '#F0F9FF', '#F59E0B'],
    defaultStyle: {
      primaryColor: '#0369A1',
      accentColor: '#F59E0B',
      bgColor: '#F5FAFF',
      surfaceColor: '#FFFFFF',
      textColor: '#0C2438',
      fontPairing: 'sans',
      buttonRadius: 'pill',
    },
    starterContent: makeContent({
      announcementText: 'Parent-Trusted Safe Materials · Free Drawstring Toy Bag With Complete Kit!',
      badge: 'NON-TOXIC · BPA-FREE · MONTESSORI',
      headline: 'Screen-Free Montessori Wooden & Sensory Starter Kit (Ages 1–5)',
      subheadline:
        'Smooth rounded beechwood edges coated in baby-safe water-based paint—keeps curious toddlers joyfully engaged without mobile screens.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Order Safe Learning Kit',
      priceLabel: '৳ 1,290',
      originalPriceLabel: '৳ 1,790',
      trustPills: ['Food-Grade Water Paint', 'Zero Sharp Edges', 'Pediatrician Recommended'],
      problems: [
        'Excessive smartphone / YouTube screen time delaying speech & focus',
        'Flimsy brittle plastic toys snapping into sharp pieces',
        'Toxic lead paint smells straight out of cheap toy boxes',
      ],
      solutions: [
        'Hands-on shape, color, counting & motor-skill puzzles build deep focus',
        '360-degree hand-sanded solid natural wood feels warm and durable',
        'EN-71 compliant water-based colors with zero chemical odor',
      ],
      benefits: [
        { icon: 'smile', title: 'Replaces Screen Time', description: 'Keeps little hands busy building, sorting, and imagining.' },
        { icon: 'shield', title: '100% Baby-Safe Finish', description: 'Zero splinters, zero sharp metal screws, non-toxic dye.' },
        { icon: 'sparkles', title: 'Fine Motor & Logic', description: 'Boosts color recognition, grip strength & early math.' },
        { icon: 'gift', title: 'Storage Bag Included', description: 'Teaches kids tidy clean-up after playtime.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=800&q=80', caption: 'Smooth splinter-free rounded wood' },
        { url: 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=800&q=80', caption: 'Vibrant joyful Montessori learning' },
        { url: 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=800&q=80', caption: 'Ideal birthday gift box for ages 1–5' },
      ],
      comparisonRows: [
        { feature: 'Material Safety', ours: 'Solid Natural Wood + Water Paint', others: 'Thin recycled plastic + lead dye' },
        { feature: 'Edge Finishing', ours: 'Smooth Chamfered Sanding', others: 'Rough molded seams' },
        { feature: 'Skill Value', ours: 'Montessori Multi-Stage Play', others: '1-day battery gimmick' },
      ],
      timelineSteps: [
        { stepLabel: 'Ages 1–2', title: 'Sensory Grip & Color Match', description: 'Chunky palm-sized blocks strengthen toddler hand coordination.' },
        { stepLabel: 'Ages 2–3', title: 'Shape Sorting & Balancing', description: 'Encourages patient problem-solving and spatial awareness.' },
        { stepLabel: 'Ages 3–5', title: 'Early Counting & Creativity', description: 'Grows with your child for years of imaginative play.' },
      ],
      reviews: [
        { name: 'Sadia Afrin', city: 'Dhaka', rating: 5, comment: 'My 2.5-year-old played for an hour straight without asking for my phone! Worth every penny.', verified: true },
        { name: 'Rakibul Hasan', city: 'Chattogram', rating: 5, comment: 'No chemical smell at all and super smooth wood edges.', verified: true },
        { name: 'Taslima Akter', city: 'Khulna', rating: 5, comment: 'Gifted this to my nephew—his parents loved the storage pouch included.', verified: true },
      ],
      faqs: [
        { question: 'Is it safe if my toddler puts a block in their mouth?', answer: 'All blocks are oversized to prevent choking hazards and finished with saliva-safe water dyes.' },
        { question: 'What age range works best?', answer: 'Designed specifically for children aged 12 months through 5 years.' },
      ],
    }),
  },

  /* 20. COMBO - Viral COD Mega Combo Funnel */
  {
    id: 'mega-combo-flash',
    name: 'Viral COD Mega Combo Flash',
    niche: 'COMBO',
    layoutEngine: 'cartflows-vsl-longform',
    layoutLabel: 'CartFlows Pro VSL Funnel',
    description: 'Ultra-high-converting crimson & gold CartFlows-style mega combo layout built for Buy-1-Get-More and multi-product COD packs.',
    swatches: ['#B91C1C', '#FEF2F2', '#F59E0B'],
    defaultStyle: {
      primaryColor: '#B91C1C',
      accentColor: '#D97706',
      bgColor: '#FFFDFB',
      surfaceColor: '#FFFFFF',
      textColor: '#1F1212',
      fontPairing: 'bold',
      buttonRadius: 'rounded',
    },
    starterContent: makeContent({
      announcementText: 'MEGA SAVER FLASH OFFER · Save Up To ৳1,100 + FREE Delivery on Family Combo!',
      badge: 'BESTSELLER BUNDLE · FREE SHIPPING',
      headline: 'Complete All-In-One Value Combo — Limited Batch At Wholesale Price',
      subheadline:
        'Why pay delivery charges three times? Get our top bestselling main item paired with curated essentials in one sealed mega-saver box.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1000&q=80',
      ctaText: 'Lock My Combo Deal Now',
      priceLabel: '৳ 1,790 / Full Set',
      originalPriceLabel: '৳ 2,890 / Regular',
      trustPills: ['Free Nationwide Delivery', 'No Advance Payment Needed', 'Save ৳1,100 Today'],
      problems: [
        'Paying full MRP + separate courier charges on single small items',
        'Forgetting essential companion accessories until after delivery',
        'Complicated checkout steps requiring advance mobile banking',
      ],
      solutions: [
        'Curated multi-product value box cuts unit cost up to 38%',
        'Check optional 1-click Order Bumps below to add extras with zero extra shipping',
        '30-second name, phone & address form with Cash on Delivery anywhere in BD',
      ],
      benefits: [
        { icon: 'tag', title: 'Up To 38% Bundle Savings', description: 'Much cheaper than buying items separately.' },
        { icon: 'truck', title: 'Free Delivery Unlocks', description: 'Zero shipping charge on Family & Mega Saver packs.' },
        { icon: 'zap', title: '30-Second COD Order', description: 'No login required—just enter name, mobile & address.' },
        { icon: 'shield', title: 'Open-Check Friendly', description: 'Verify quantity and quality upon handover.' },
      ],
      galleryImages: [
        { url: 'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=800&q=80', caption: 'Complete combo packed cleanly in one box' },
        { url: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=800&q=80', caption: 'Instant order confirmation & SMS tracking' },
        { url: 'https://images.unsplash.com/photo-1586880244406-556ebe35f282?auto=format&fit=crop&w=800&q=80', caption: 'Fast nationwide doorstep courier' },
      ],
      comparisonRows: [
        { feature: 'Total Price vs Single Buy', ours: 'Up to 38% Lower Combo Rate', others: 'Full MRP per piece' },
        { feature: 'Delivery Charge', ours: 'Free on Combo Tier', others: '৳120–৳150 every time' },
        { feature: 'Order Flow', ours: '1-Step 30-Sec Funnel', others: 'Multi-page cart & signup' },
      ],
      timelineSteps: [
        { stepLabel: 'Step 01', title: 'Pick Your Combo Tier', description: 'Choose Single, Couple Duo, or Family Saver below.' },
        { stepLabel: 'Step 02', title: 'Add Optional One-Time Bump', description: 'Tick any discounted add-on box for extra value.' },
        { stepLabel: 'Step 03', title: 'Receive & Pay Cash', description: 'Zero advance required—pay rider right at your gate.' },
      ],
      reviews: [
        { name: 'Sabbir Ahmed', city: 'Dhaka', rating: 5, comment: 'Saved almost 1000 taka on the family pack and got free delivery in 24 hours!', verified: true },
        { name: 'Jannatul Ferdous', city: 'Gazipur', rating: 5, comment: 'Order page was super easy—no password or long form needed.', verified: true },
        { name: 'Rokonuzzaman', city: 'Cumilla', rating: 5, comment: 'Added the extra bump item too, everything came neatly sealed in one carton.', verified: true },
      ],
      faqs: [
        { question: 'Do I have to pay anything in advance?', answer: 'No! Cash on Delivery is available across all 64 districts of Bangladesh.' },
        { question: 'Can I customize which products come in the combo?', answer: 'Each package clearly lists what is included, and you can also tick optional Add-On bumps in the checkout box.' },
      ],
    }),
  },
];

export const getFunnelTemplate = (templateId) =>
  FUNNEL_TEMPLATES.find((t) => t.id === templateId) || FUNNEL_TEMPLATES[0];

export const buildSectionsForTemplate = (templateOrId, existingSections = null) => {
  const tpl =
    typeof templateOrId === 'string'
      ? getFunnelTemplate(templateOrId)
      : templateOrId || FUNNEL_TEMPLATES[0];
  const engine = LAYOUT_ENGINES[tpl.layoutEngine];
  const order = engine?.defaultSectionOrder || DEFAULT_SECTIONS.map((s) => s.type);
  const enabledMap = new Map(
    (Array.isArray(existingSections) ? existingSections : []).map((s) => [s.type, s.enabled !== false])
  );

  return order.map((type) => {
    const def = DEFAULT_SECTIONS.find((s) => s.type === type);
    return {
      id: def?.id || `sec-${type}`,
      type,
      enabled: enabledMap.has(type) ? enabledMap.get(type) : true,
    };
  });
};

export const createStarterFunnelDraft = (templateId = 'organic-honey-pure') => {
  const tpl = getFunnelTemplate(templateId);
  return {
    title: tpl.name,
    slug: '',
    status: 'DRAFT',
    templateId: tpl.id,
    niche: tpl.niche,
    seo: {
      metaTitle: tpl.starterContent.hero.headline,
      metaDescription: tpl.starterContent.hero.subheadline,
      ogImage: tpl.starterContent.hero.heroImageUrl,
    },
    packages: [],
    orderBumps: [],
    checkout: {
      heading: 'Complete Your Order Below',
      subheading: 'Pick your preferred package, add optional one-time offers, and enter your delivery details.',
      ctaText: tpl.starterContent.hero.ctaText || 'Confirm Order Now',
      guaranteeText: '100% Authentic Guaranteed · Nationwide Cash on Delivery · 7-Day Easy Replacement',
      dhakaShippingFee: 70,
      outsideDhakaShippingFee: 120,
      freeShippingAbove: 0,
      allowCod: true,
      allowSslcommerz: true,
      allowCoupon: true,
      showEmailField: false,
      showNotesField: true,
      whatsappNumber: '',
      callNumber: '',
      showStickyMobileBar: true,
      thankYouMode: 'REDIRECT_ORDER_SUCCESS',
      thankYouHeadline: 'Thank You! Your Order Is Confirmed',
      thankYouMessage: 'Our team will verify and dispatch your parcel shortly.',
    },
    sections: buildSectionsForTemplate(tpl),
    content: structuredClone(tpl.starterContent),
    style: { ...tpl.defaultStyle },
  };
};
