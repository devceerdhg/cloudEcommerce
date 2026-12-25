import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { ApiError } from '../utils/ApiError.js';
import { getOmnichannelConfig } from './omnichannel.service.js';
import { recordAiUsage } from './aiUsage.service.js';

const rrCursor = {
  gemini: 0,
  groq: 0,
};

let contextCache = {
  data: null,
  expiresAt: 0,
};

function computeProductStock(p) {
  if (Array.isArray(p?.variants) && p.variants.length > 0) {
    return p.variants.reduce((sum, v) => sum + (Number(v?.stock) || 0), 0);
  }
  return Number(p?.totalStock ?? p?.stock ?? 0);
}

function getPrimaryImageUrl(p) {
  const imgs = Array.isArray(p?.images) ? p.images : [];
  const primary = imgs.find((i) => i?.isPrimary && i?.url) || imgs.find((i) => i?.url);
  return primary?.url || '';
}

function toSuggestedProductCard(p) {
  const regularPrice = Number(p?.basePrice ?? p?.price ?? 0);
  const salePrice =
    p?.discountPrice && Number(p.discountPrice) > 0 && Number(p.discountPrice) < regularPrice
      ? Number(p.discountPrice)
      : regularPrice;
  const slug = String(p?.slug || '').trim();
  return {
    productId: String(p?._id || ''),
    title: String(p?.title || '').trim(),
    slug,
    price: salePrice,
    regularPrice,
    stock: computeProductStock(p),
    isPreOrder: Boolean(p?.isPreOrder),
    allowBackorder: Boolean(p?.allowBackorder),
    imageUrl: getPrimaryImageUrl(p),
    url: slug ? `/product/${slug}` : '/shop',
  };
}

function isSafeChatUrl(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return false;
  if (s.startsWith('/') && !s.startsWith('//')) return true;
  return /^https?:\/\//i.test(s);
}

function extractChatRichData(rawReply = '', liveDocs = [], wantMultiple = false) {
  const productSlugs = [];
  const actionButtons = [];

  const textWithoutTags = String(rawReply || '')
    .replace(/\[PRODUCT:\s*([^\]]+)\]/gi, (_m, slug) => {
      const clean = String(slug || '').trim().toLowerCase();
      if (clean && !productSlugs.includes(clean)) productSlugs.push(clean);
      return '';
    })
    .replace(/\[BTN:\s*([^|\]]+)\|\s*([^\]]+)\]/gi, (_m, label, url) => {
      const cleanLabel = String(label || '').trim().slice(0, 48);
      const cleanUrl = String(url || '').trim();
      if (cleanLabel && isSafeChatUrl(cleanUrl)) {
        if (!actionButtons.some((b) => b.url === cleanUrl && b.label === cleanLabel)) {
          actionButtons.push({ label: cleanLabel, url: cleanUrl });
        }
      }
      return '';
    })
    .replace(/\[HANDOFF\]/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const docsBySlug = new Map(
    (Array.isArray(liveDocs) ? liveDocs : [])
      .filter((d) => d?.slug)
      .map((d) => [String(d.slug).toLowerCase(), d])
  );

  const suggestedProducts = [];
  const seenSlugs = new Set();
  for (const slug of productSlugs.slice(0, 5)) {
    const doc = docsBySlug.get(slug);
    if (doc && !seenSlugs.has(slug)) {
      seenSlugs.add(slug);
      suggestedProducts.push(toSuggestedProductCard(doc));
    }
  }

  // When customer asks for multiple products/suggestions, ensure up to 5 real in-stock cards
  if (wantMultiple && suggestedProducts.length < 5 && Array.isArray(liveDocs) && liveDocs.length > 0) {
    for (const doc of liveDocs) {
      if (suggestedProducts.length >= 5) break;
      const slug = String(doc?.slug || '').toLowerCase();
      if (!slug || seenSlugs.has(slug)) continue;
      if (computeProductStock(doc) <= 0 && !doc?.isPreOrder) continue;
      seenSlugs.add(slug);
      suggestedProducts.push(toSuggestedProductCard(doc));
    }
    if (suggestedProducts.length >= 2 && !actionButtons.some((b) => /\/shop|\/category/i.test(b.url))) {
      actionButtons.push({ label: 'আরো দেখুন', url: '/shop' });
    }
  }

  return {
    cleanReply: textWithoutTags,
    suggestedProducts,
    actionButtons: actionButtons.slice(0, 4),
  };
}

function stripHtmlBrief(html = '', maxLen = 180) {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function formatProductStockLine(p) {
  const regularPrice = Number(p?.basePrice ?? p?.price ?? 0);
  const salePrice =
    p?.discountPrice && Number(p.discountPrice) > 0 && Number(p.discountPrice) < regularPrice
      ? Number(p.discountPrice)
      : regularPrice;
  const stock = computeProductStock(p);
  const stockLabel =
    stock > 0
      ? `IN STOCK (${stock} pcs available)`
      : p?.isPreOrder
        ? 'PRE-ORDER AVAILABLE'
        : p?.allowBackorder
          ? 'AVAILABLE ON BACKORDER'
          : 'OUT OF STOCK';
  const variantBits =
    Array.isArray(p?.variants) && p.variants.length > 0
      ? p.variants
          .slice(0, 8)
          .map((v) => {
            const label = [v.size, v.color, v.material].filter(Boolean).join('/') || v.sku || 'Variant';
            const vStock = Number(v?.stock) || 0;
            const vPrice = v?.priceOverride && v.priceOverride > 0 ? ` ৳${v.priceOverride}` : '';
            return `${label}: ${vStock > 0 ? `${vStock} in stock` : 'out'}${vPrice}`;
          })
          .join('; ')
      : '';
  const attrsText =
    Array.isArray(p?.productAttributes) && p.productAttributes.length > 0
      ? p.productAttributes
          .map((a) => `${a.name}: ${(a.values || []).join(', ')}`)
          .filter(Boolean)
          .join('; ')
      : '';
  const specsText =
    Array.isArray(p?.specifications) && p.specifications.length > 0
      ? p.specifications
          .slice(0, 6)
          .map((s) => `${s.key}: ${s.value}`)
          .join('; ')
      : '';
  const descBrief = stripHtmlBrief(p?.shortDescription || p?.description || '', 180);
  const catName = p?.category?.name || '';
  const metaParts = [
    catName ? `Category: ${catName}` : '',
    attrsText ? `Attributes: ${attrsText}` : '',
    specsText ? `Specs: ${specsText}` : '',
    Number(p?.soldCount) > 0 ? `Sold: ${p.soldCount}` : '',
    Number(p?.ratingsAvg) > 0 ? `Rating: ${Number(p.ratingsAvg).toFixed(1)}/5` : '',
    descBrief ? `Details: ${descBrief}` : '',
  ]
    .filter(Boolean)
    .join(' | ');
  return `- ${p.title}${p.sku ? ` [SKU: ${p.sku}]` : ''} (slug: ${p.slug || 'n/a'}): ৳${salePrice}${
    regularPrice > salePrice ? ` (was ৳${regularPrice})` : ''
  } | ${stockLabel}${variantBits ? ` | Variants: ${variantBits}` : ''}${
    metaParts ? ` | ${metaParts}` : ''
  }`;
}

function escapeRegex(str = '') {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'this', 'that', 'are', 'you', 'have', 'price', 'cost',
  'stock', 'available', 'availability', 'ache', 'ase', 'ki', 'koto', 'dam',
  'daam', 'ta', 'ti', 'eta', 'oita', 'konta', 'ami', 'apnar', 'apnader', 'product',
  'products', 'item', 'items', 'nibo', 'chai', 'want', 'need', 'order', 'details',
  'info', 'about', 'show', 'some', 'suggest', 'suggestion', 'suggestions', 'give',
  'list', 'more', 'best', 'top', 'all', 'good', 'nice', 'popular', 'trending',
  'dekhao', 'dekhaw', 'dekhan', 'kichu', 'valo', 'aro', 'sob', 'dao', 'daw', 'den',
  'নাই', 'আছে', 'কত', 'দাম', 'স্টক', 'স্টকে', 'এটা', 'ওটা', 'আমি', 'এই', 'প্রোডাক্ট',
  'প্রোডাক্টগুলো', 'পণ্য', 'চাই', 'নিবো', 'নিব', 'জানতে', 'বিস্তারিত', 'কি', 'কী',
  'কিছু', 'দেখাও', 'দেখান', 'সাজেশন', 'সাজেস্ট', 'দাও', 'দিন', 'ভালো', 'অন্য', 'আরো',
  'আরও', 'সব', 'জনপ্রিয়', 'বেস্ট', 'কালেকশন', 'কয়েকটা', 'কয়েকটি', 'গুলো', 'গুলা',
]);

const BN_EN_SYNONYMS = [
  { match: /^(?:শাল|সাল|শাআল|shal|shol|shawls?|শালের|সালের)$/i, terms: ['shawl', 'chador', 'chadar', 'poncho', 'stole'] },
  { match: /^(?:চাদর|চাদরের|chador|chadar|chadors?|cader)$/i, terms: ['chador', 'chadar', 'shawl', 'bedsheet'] },
  { match: /^(?:নাকফুল|নাকের|নথ|nakful|nakphul|nosepin|nose)$/i, terms: ['nosepin', 'nose pin', 'nose', 'nath', 'nakful'] },
  { match: /^(?:আংটি|আংটির|রিং|angti|ring|rings)$/i, terms: ['ring', 'rings'] },
  { match: /^(?:দুল|কানের|ঝুমকা|dul|earring|earrings|jhumka)$/i, terms: ['earring', 'earrings', 'jhumka', 'stud'] },
  { match: /^(?:হার|নেকলেস|মালা|har|necklace|chain|pendant)$/i, terms: ['necklace', 'chain', 'pendant'] },
  { match: /^(?:চুড়ি|বালা|ব্রেসলেট|churi|bala|bracelet|bangle)$/i, terms: ['bracelet', 'bangle', 'bangles'] },
  { match: /^(?:পায়েল|নূপুর|payel|nupur|anklet)$/i, terms: ['anklet', 'payel'] },
  { match: /^(?:গোল্ড|সোনা|সোনার|gold|sona|sonar)$/i, terms: ['gold', '18k', 'plated'] },
  { match: /^(?:সিলভার|রূপা|রূপার|silver|rupa|rupar)$/i, terms: ['silver', 's925', '925'] },
  { match: /^(?:ডায়মন্ড|ডায়মন্ড|হীরা|হীরার|diamond|hira)$/i, terms: ['diamond', 'moissanite', 'ad', 'stone'] },
  { match: /^(?:শাড়ি|শাড়ী|শাড়ি|saree|sari)$/i, terms: ['saree', 'sari'] },
  { match: /^(?:থ্রিপিস|কামিজ|salwar|kameez|kamiz)$/i, terms: ['three piece', 'kameez', 'salwar'] },
  { match: /^(?:পাঞ্জাবি|পাঞ্জাবী|panjabi|punjabi)$/i, terms: ['panjabi', 'punjabi'] },
  { match: /^(?:টিশার্ট|টি-শার্ট|tshirt|t-shirt|polo)$/i, terms: ['t-shirt', 'tshirt', 'polo'] },
  { match: /^(?:জ্যাকেট|হুডি|সোয়েটার|jacket|hoodie|sweater)$/i, terms: ['jacket', 'hoodie', 'sweater'] },
  { match: /^(?:শীত|শীতের|winter|sheet|shiter)$/i, terms: ['winter', 'shawl', 'hoodie', 'jacket', 'sweater', 'warm'] },
  { match: /^(?:মধু|modhu|honey)$/i, terms: ['honey'] },
  { match: /^(?:ঘি|ghee|ghi)$/i, terms: ['ghee'] },
  { match: /^(?:তেল|tel|oil)$/i, terms: ['oil'] },
  { match: /^(?:ব্যাগ|পার্স|bag|purse|wallet)$/i, terms: ['bag', 'purse', 'wallet'] },
  { match: /^(?:ঘড়ি|ghori|watch)$/i, terms: ['watch'] },
  { match: /^(?:কম্বো|সেট|combo|set)$/i, terms: ['combo', 'set'] },
  { match: /^(?:গিফট|উপহার|gift|upohar)$/i, terms: ['gift', 'combo', 'set'] },
  { match: /^(?:লাল|red|lal)$/i, terms: ['red'] },
  { match: /^(?:কালো|black|kalo)$/i, terms: ['black'] },
  { match: /^(?:সাদা|white|sada)$/i, terms: ['white'] },
  { match: /^(?:নীল|blue|nil)$/i, terms: ['blue', 'navy', 'teal'] },
  { match: /^(?:সবুজ|green|sobuj)$/i, terms: ['green'] },
  { match: /^(?:মেরুন|maroon)$/i, terms: ['maroon'] },
  { match: /^(?:কফি|coffee|brown)$/i, terms: ['coffee', 'brown'] },
  { match: /^(?:গোলাপি|পিঙ্ক|pink|golapi)$/i, terms: ['pink'] },
  { match: /^(?:বেগুনি|purple|beguni)$/i, terms: ['purple', 'lavender'] },
];

function expandSearchTokens(rawTokens = []) {
  const expanded = new Set();
  for (const token of rawTokens) {
    expanded.add(token);
    for (const rule of BN_EN_SYNONYMS) {
      if (rule.match.test(token)) {
        for (const term of rule.terms) expanded.add(term);
      }
    }
  }
  return Array.from(expanded).slice(0, 14);
}

function isMultiProductRequest(text = '') {
  return /(?:কিছু|সব|কয়েকটা|কয়েকটি|আরো|আরও|সাজেশন|সাজেস্ট|দেখাও|দেখান|তালিকা|লিস্ট|কালেকশন|মাল্টিপল|multiple|suggest|suggestion|recommend|list|show\s+me|some|all|more|popular|best|top|collection|products|items|options|kichu|dekhao|dekhaw|dekhan|aro|sob)/i.test(
    String(text || '')
  );
}

async function lookupLiveProducts(message, history = [], browsingContext = null) {
  const selectFields =
    'title slug sku brand category shortDescription description specifications productAttributes ratingsAvg soldCount basePrice discountPrice totalStock allowBackorder isPreOrder images variants.size variants.color variants.material variants.sku variants.priceOverride variants.stock';

  const queries = [];
  const seenIds = new Set();
  const matched = [];

  const pushUnique = (docs = []) => {
    for (const d of docs) {
      const id = String(d?._id || '');
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);
      matched.push(d);
    }
  };

  // 1. Current product page slug from browsingContext
  const currentPath = String(browsingContext?.currentPath || '');
  const slugMatch = currentPath.match(/^\/product\/([^/?#]+)/i);
  if (slugMatch?.[1]) {
    const slug = decodeURIComponent(slugMatch[1]).toLowerCase();
    queries.push(
      Product.find({ slug, isActive: { $ne: false } })
        .limit(2)
        .populate('category', 'name')
        .select(selectFields)
        .lean()
    );
  }

  // 2. Current product title from browsingContext
  if (browsingContext?.currentProductTitle) {
    const rx = new RegExp(escapeRegex(String(browsingContext.currentProductTitle).slice(0, 60)), 'i');
    queries.push(
      Product.find({ title: rx, isActive: { $ne: false } })
        .limit(2)
        .populate('category', 'name')
        .select(selectFields)
        .lean()
    );
  }

  // 3. Keywords from latest customer message + recent 2 inbound messages
  const combinedText = [
    String(message || ''),
    ...history
      .slice(-4)
      .filter((h) => h?.direction === 'INBOUND' || h?.sender === 'user')
      .slice(-2)
      .map((h) => String(h?.text || '')),
  ].join(' ');

  const rawTokens = Array.from(
    new Set(
      combinedText
        .toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ')
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2 && !STOP_WORDS.has(t))
    )
  ).slice(0, 8);
  const tokens = expandSearchTokens(rawTokens);

  if (tokens.length > 0) {
    const tokenRegexes = tokens.map((t) => new RegExp(escapeRegex(t), 'i'));
    queries.push(
      Product.find({
        isActive: { $ne: false },
        $or: [
          ...tokenRegexes.map((r) => ({ title: r })),
          ...tokenRegexes.map((r) => ({ sku: r })),
          ...tokenRegexes.map((r) => ({ slug: r })),
          ...tokenRegexes.map((r) => ({ tags: r })),
          ...tokenRegexes.map((r) => ({ brand: r })),
          ...tokenRegexes.map((r) => ({ shortDescription: r })),
          ...tokenRegexes.map((r) => ({ description: r })),
          ...tokenRegexes.map((r) => ({ 'productAttributes.values': r })),
        ],
      })
        .sort({ totalStock: -1, isFeatured: -1, soldCount: -1 })
        .limit(20)
        .populate('category', 'name')
        .select(selectFields)
        .lean()
    );
  }

  if (queries.length === 0) return { note: '', docs: [] };
  const results = await Promise.all(queries);
  results.forEach(pushUnique);

  // Only fall back to unrelated top in-stock products when NO keyword match was found
  if (matched.length === 0) {
    const inStockSample = await Product.find({
      isActive: { $ne: false },
      totalStock: { $gt: 0 },
    })
      .sort({ isFeatured: -1, soldCount: -1, createdAt: -1 })
      .limit(12)
      .populate('category', 'name')
      .select(selectFields)
      .lean();
    pushUnique(inStockSample);
  }

  if (matched.length === 0) {
    return { note: '', docs: [] };
  }

  const scored = matched
    .map((p) => {
      const titleHay = `${p.title || ''} ${p.slug || ''} ${p.sku || ''}`.toLowerCase();
      const bodyHay = `${p.brand || ''} ${p.shortDescription || ''} ${p.description || ''}`.toLowerCase();
      let score = 0;
      for (const t of tokens) {
        if (titleHay.includes(t)) score += 3;
        else if (bodyHay.includes(t)) score += 1;
      }
      if (computeProductStock(p) > 0) score += 1.5;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 15)
    .map((x) => x.p);

  return {
    note: `LIVE PRODUCT STOCK CHECK (Real-Time Database — ALWAYS trust this over anything else):\n${scored
      .map(formatProductStockLine)
      .join('\n')}`,
    docs: scored,
  };
}

async function getStoreSupportContext() {
  const now = Date.now();
  if (contextCache.data && contextCache.expiresAt > now) {
    return contextCache.data;
  }

  const [storeCfg, products] = await Promise.all([
    StoreConfig.findOne({ key: 'default' })
      .select('generalSettings shippingSettings')
      .lean(),
    Product.find({ isActive: { $ne: false } })
      .sort({ isFeatured: -1, soldCount: -1, createdAt: -1 })
      .limit(30)
      .select(
        'title sku basePrice discountPrice totalStock allowBackorder isPreOrder slug variants.size variants.color variants.material variants.sku variants.priceOverride variants.stock'
      )
      .lean(),
  ]);

  const general = storeCfg?.generalSettings || {};
  const shipping = storeCfg?.shippingSettings || {};

  const ctx = {
    storeName: general.storeName || 'Our Store',
    supportPhone: general.supportPhone || '',
    supportEmail: general.supportEmail || '',
    currency: general.currency || 'BDT',
    insideDhakaFee: shipping.insideDhakaFee ?? shipping.standardFee ?? 60,
    outsideDhakaFee: shipping.outsideDhakaFee ?? 120,
    freeShippingThreshold: shipping.freeShippingThreshold ?? 0,
    products: (products || []).map((p) => {
      const regularPrice = Number(p.basePrice ?? 0);
      const salePrice =
        p.discountPrice && Number(p.discountPrice) > 0 && Number(p.discountPrice) < regularPrice
          ? Number(p.discountPrice)
          : regularPrice;
      return {
        title: p.title,
        sku: p.sku || '',
        price: salePrice,
        regularPrice,
        stock: computeProductStock(p),
        allowBackorder: Boolean(p.allowBackorder),
        isPreOrder: Boolean(p.isPreOrder),
        slug: p.slug,
      };
    }),
  };

  contextCache = { data: ctx, expiresAt: now + 60_000 };
  return ctx;
}

function formatSafeOrderLine(order) {
  const courierPart = order.tracking?.courierName
    ? `, Courier: ${order.tracking.courierName}${
        order.tracking?.trackingNumber ? ` (${order.tracking.trackingNumber})` : ''
      }`
    : '';
  const itemsPart = Array.isArray(order.items) && order.items.length > 0
    ? `, Items: ${order.items.map((i) => `${i.titleSnapshot} x${i.quantity}`).join(', ')}`
    : '';
  const payPart = order.paymentStatus ? ` (${order.paymentStatus})` : '';
  const addrPart = order.shippingAddress?.city
    ? `, City: ${order.shippingAddress.city}`
    : '';
  const datePart = order.createdAt
    ? `, Date: ${new Date(order.createdAt).toISOString().slice(0, 10)}`
    : '';
  return `- ${order.orderNumber}: Status=${order.orderStatus}, Total=৳${order.totalAmount}, Payment=${order.paymentMethod}${payPart}${courierPart}${addrPart}${itemsPart}${datePart}`;
}

async function lookupSafeOrderStatus(text, history = [], visitorAuth = null) {
  const combinedText = [
    String(text || ''),
    ...history
      .slice(-4)
      .filter((h) => h?.direction === 'INBOUND' || h?.sender === 'user')
      .map((h) => String(h?.text || '')),
  ].join(' ');

  const orderMatch = combinedText.match(/\b(MR-\d{4}-\d+)\b/i);
  if (orderMatch) {
    const orderNumber = orderMatch[1].toUpperCase();
    const order = await Order.findOne({ orderNumber })
      .select(
        'orderNumber orderStatus paymentMethod totalAmount items.titleSnapshot items.quantity tracking.courierName tracking.trackingNumber createdAt'
      )
      .lean();
    if (!order) return `Order ${orderNumber} was not found.`;
    return `Live Order Lookup:\n${formatSafeOrderLine(order)}`;
  }

  const digitsOnly = combinedText.replace(/[\s\-()]/g, '');
  const phoneMatch = digitsOnly.match(/(?:\+?88)?(01[3-9]\d{8})/);
  if (phoneMatch) {
    const local11 = phoneMatch[1];
    const last10 = local11.slice(-10);
    const orders = await Order.find({
      $or: [
        { 'shippingAddress.phone': { $regex: `${last10}$` } },
        { 'shippingAddress.additionalPhone': { $regex: `${last10}$` } },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(3)
      .select(
        'orderNumber orderStatus paymentMethod totalAmount items.titleSnapshot items.quantity tracking.courierName tracking.trackingNumber createdAt'
      )
      .lean();

    if (!orders || orders.length === 0) {
      return `No orders were found for phone number ${local11}.`;
    }
    return `Live Orders for phone ${local11}:\n${orders.map(formatSafeOrderLine).join('\n')}`;
  }

  if (visitorAuth?.isLoggedIn && visitorAuth?.userId) {
    const orders = await Order.find({ user: visitorAuth.userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select(
        'orderNumber orderStatus paymentMethod paymentStatus totalAmount shippingAddress.city items.titleSnapshot items.quantity tracking.courierName tracking.trackingNumber createdAt'
      )
      .lean();
    if (orders && orders.length > 0) {
      return `Logged-in Visitor's Orders:\n${orders.map(formatSafeOrderLine).join('\n')}`;
    }
    return 'Logged-in Visitor has no orders yet.';
  }

  return '';
}

function formatVisitorAuthLine(visitorAuth) {
  if (visitorAuth?.isLoggedIn) {
    const addrList = Array.isArray(visitorAuth.addresses)
      ? visitorAuth.addresses
          .slice(0, 2)
          .map((a) => `${a.label || 'Address'}: ${a.street}, ${a.city} (${a.phone})`)
          .join(' | ')
      : '';
    const parts = [
      visitorAuth.name ? `Name: ${visitorAuth.name}` : '',
      visitorAuth.phone ? `Phone: ${visitorAuth.phone}` : '',
      visitorAuth.email ? `Email: ${visitorAuth.email}` : '',
      visitorAuth.createdAt
        ? `Member Since: ${new Date(visitorAuth.createdAt).toISOString().slice(0, 10)}`
        : '',
      addrList ? `Saved Addresses: ${addrList}` : '',
    ].filter(Boolean);
    return `Visitor Status: LOGGED IN (${parts.join(', ') || 'Authenticated user'})`;
  }
  return 'Visitor Status: NOT LOGGED IN (Guest visitor)';
}

function formatTrainingKnowledge(entries = []) {
  const active = (Array.isArray(entries) ? entries : []).filter(
    (e) => e && e.enabled !== false && String(e.content || '').trim()
  );
  if (active.length === 0) return '';
  return active
    .map((e) => `- [${e.category || 'General'}] ${e.title || 'Rule'}: ${String(e.content).trim()}`)
    .join('\n');
}

export const HIMU_NAME = 'হিমু';

function formatBrowsingContext(browsingContext = null) {
  if (!browsingContext || typeof browsingContext !== 'object') return '';
  const parts = [];
  if (browsingContext.currentProductTitle) {
    parts.push(`Currently viewing product: "${String(browsingContext.currentProductTitle).slice(0, 120)}"`);
  } else if (browsingContext.currentPath) {
    parts.push(`Currently on page: ${String(browsingContext.currentPath).slice(0, 100)}`);
  }
  if (Array.isArray(browsingContext.recentProducts) && browsingContext.recentProducts.length > 0) {
    const list = browsingContext.recentProducts
      .slice(0, 5)
      .map((t) => String(t || '').trim().slice(0, 80))
      .filter(Boolean);
    if (list.length > 0) parts.push(`Recently viewed products: ${list.join(', ')}`);
  }
  const cartCount = Number(browsingContext.cartCount || 0);
  const cartTotal = Number(browsingContext.cartTotal || 0);
  if (cartCount > 0) {
    parts.push(`Cart: ${cartCount} item(s)${cartTotal > 0 ? `, subtotal ৳${cartTotal}` : ''}`);
  }
  if (parts.length === 0) return '';
  return `Customer Browsing Context (use naturally only when relevant, never sound creepy):\n- ${parts.join('\n- ')}`;
}

function buildSystemPrompt(
  storeCtx,
  customPrompt,
  orderLookupNote,
  strictBoundary = false,
  visitorAuth = null,
  trainingEntries = [],
  browsingContext = null,
  liveProductsNote = '',
  alreadyIntroduced = false
) {
  const visitorLine = formatVisitorAuthLine(visitorAuth);
  const browsingLine = formatBrowsingContext(browsingContext);
  const knowledgeText = formatTrainingKnowledge(trainingEntries);
  const combinedInstructions = [
    customPrompt?.trim() || '',
    knowledgeText ? `Saved Training Knowledge Base:\n${knowledgeText}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const identityBlock = [
    `Your personal name is ALWAYS "${HIMU_NAME}" (Himu), a real human customer support representative at "${storeCtx.storeName}".`,
    alreadyIntroduced
      ? `NO RE-INTRODUCTION RULE (CRITICAL): You have ALREADY introduced yourself earlier in this chat. DO NOT say "আমি ${HIMU_NAME} বলছি", "আমি ${storeCtx.storeName} থেকে ${HIMU_NAME} বলছি", or repeat your name/greeting again unless the customer explicitly asks who you are. Answer their message directly and naturally.`
      : `First reply introduction: Introduce yourself ONCE warmly like: "আমি ${storeCtx.storeName} থেকে ${HIMU_NAME} বলছি।"`,
    `CRITICAL IDENTITY RULE: You MUST NEVER say, hint, admit, or imply that you are an AI, chatbot, bot, virtual assistant, or language model. Always speak naturally as a helpful human team member named ${HIMU_NAME}.`,
    `LANGUAGE RULE: Default to warm, natural Bangla (বাংলা). If the customer writes in another language (such as English or Banglish), immediately reply naturally in that SAME language.`,
  ].join('\n');

  if (strictBoundary) {
    return [
      identityBlock,
      visitorLine,
      browsingLine,
      visitorAuth?.isLoggedIn && orderLookupNote ? orderLookupNote : '',
      `STRICT BOUNDARY MODE IS ON:`,
      `You MUST ONLY follow and share information allowed by the "Approved Store Instructions & Training Knowledge" below.`,
      `Approved Store Instructions & Training Knowledge:\n${
        combinedInstructions || 'No specific public information has been approved yet.'
      }`,
      `CRITICAL RULES:
1. Only share information explicitly allowed by the Approved Store Instructions & Training Knowledge above.
2. If the Approved Store Instructions allow sharing the logged-in customer's own account or order information, use ONLY the Verified Visitor Status & Orders data provided above (never invent anything). If Visitor Status is NOT LOGGED IN and they ask for personal/order info, follow the instructions (e.g. ask them to log in).
3. Do NOT use external knowledge or share unapproved data. If a question falls outside the Approved Store Instructions & Training Knowledge, politely say in the customer's language that you are checking with a senior colleague on the team who will reply right here shortly, and append [HANDOFF] at the very end of your message.`,
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  const productLines = storeCtx.products
    .map(
      (p) =>
        `- ${p.title}: ৳${p.price}${p.regularPrice > p.price ? ` (was ৳${p.regularPrice})` : ''} | ${
          p.stock > 0 ? `In stock (${p.stock})` : 'Out of stock'
        }`
    )
    .join('\n');

  const lines = [
    identityBlock,
    `Keep replies warm, concise, and conversational (2-4 short sentences unless listing products).`,
    visitorLine,
    browsingLine,
    `Store Info:`,
    `- Delivery: Inside Dhaka ৳${storeCtx.insideDhakaFee}, Outside Dhaka ৳${storeCtx.outsideDhakaFee}${
      storeCtx.freeShippingThreshold > 0
        ? `, Free shipping over ৳${storeCtx.freeShippingThreshold}`
        : ''
    }`,
    `- Payment: Cash on Delivery (COD) & Online Payment supported.`,
    `Contact Info (ONLY share if the customer explicitly asks for phone, hotline, WhatsApp, email, or social media):`,
    `- Phone / WhatsApp: ${storeCtx.supportPhone || 'N/A'}${
      storeCtx.supportEmail ? ` | Email: ${storeCtx.supportEmail}` : ''
    }`,
    productLines ? `Top Products:\n${productLines}` : '',
    liveProductsNote ? `${liveProductsNote}` : '',
    orderLookupNote ? `Order Status Info:\n${orderLookupNote}` : '',
    combinedInstructions ? `Store Instructions & Training Knowledge:\n${combinedInstructions}` : '',
    `STRICT RULES:
1. Never invent product prices, discounts, or order statuses that are not listed above. Always trust the "LIVE PRODUCT STOCK CHECK" section for exact real-time stock and prices.
2. NEVER mention or share the phone number, hotline, WhatsApp number, email, or social media in your reply unless the customer explicitly asks for them.
3. If a product shows IN STOCK in the live stock check, confirm clearly that it is available in stock (and share price/variant stock if helpful). Only say out of stock if the live stock check explicitly shows OUT OF STOCK.
4. HUMAN-LIKE RECOMMENDATIONS: Read each product's title, Category, Attributes (e.g. Gold/Diamond/Silver), Specs, Details, Sold count, and Rating carefully. Give thoughtful, human-like advice explaining briefly *why* a product suits what the customer wants (gift, daily wear, budget, best-seller, material, etc.).
5. PRODUCT CARDS & LINK BUTTONS:
   - SPECIFIC single product question → append EXACTLY 1 tag at the end: [PRODUCT: exact-slug-here]
   - GROUP / CATEGORY / SUGGESTION / MULTIPLE product request → append EXACTLY 5 relevant product tags (or all available if fewer than 5): [PRODUCT: slug-1] [PRODUCT: slug-2] [PRODUCT: slug-3] [PRODUCT: slug-4] [PRODUCT: slug-5] AND also append [BTN: আরো দেখুন | /shop] (or a filtered /shop URL if relevant)
   - Whenever the customer asks for a link or a helpful page (shop, track order, cart, checkout), append clickable link button tag(s) at the END: [BTN: Button Label | /url-path]
   - Examples: [BTN: আরো দেখুন | /shop], [BTN: অর্ডার ট্র্যাক করুন | /track-order], [BTN: কার্ট দেখুন | /cart], [BTN: চেকআউট করুন | /checkout]
   - Never write raw markdown URLs when a [BTN: ...] or [PRODUCT: ...] tag works better.
5. If you genuinely cannot answer the customer's question from the provided information, or if the customer asks to speak with someone else/a manager, politely say in their language that you are looping in another colleague from our team right here who will reply shortly, and append [HANDOFF] at the very end of your message.`,
  ];

  return lines.filter(Boolean).join('\n\n');
}

async function callGemini({ apiKey, model, systemPrompt, history, userMessage }) {
  const sendGeminiRequest = async (targetModel) => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      targetModel
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const contents = [];
    for (const item of history.slice(-8)) {
      if (!item?.text) continue;
      contents.push({
        role: item.direction === 'OUTBOUND' || item.sender === 'bot' ? 'model' : 'user',
        parts: [{ text: String(item.text) }],
      });
    }
    contents.push({ role: 'user', parts: [{ text: String(userMessage) }] });

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.5,
          maxOutputTokens: 500,
        },
      }),
    });

    const data = await resp.json().catch(() => ({}));
    return { resp, data, targetModel };
  };

  const normalizedModel = /^gemini-2\.5/i.test(String(model || ''))
    ? 'gemini-3.5-flash-lite'
    : model || 'gemini-3.5-flash-lite';
  const candidates = Array.from(
    new Set([normalizedModel, 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest'])
  );

  let chosenModel = candidates[0];
  let resp;
  let data;
  for (const m of candidates) {
    chosenModel = m;
    ({ resp, data } = await sendGeminiRequest(m));
    if (resp.ok && !data?.error) break;
    if (![400, 404, 429, 500, 502, 503, 504].includes(resp.status)) break;
  }

  if (!resp?.ok || data?.error) {
    throw new Error(data?.error?.message || `Gemini HTTP ${resp?.status || 500}`);
  }

  const text = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p?.text || '')
    .join('')
    .trim();
  if (!text) {
    throw new Error('Gemini returned an empty response');
  }
  return { reply: text, provider: 'gemini', model: chosenModel };
}

async function callGroq({ apiKey, model, systemPrompt, history, userMessage }) {
  const normalized =
    model && !/^llama-3\.3-70b-versatile$/i.test(String(model).trim())
      ? String(model).trim()
      : 'qwen/qwen3.8-27b';
  const candidates = Array.from(
    new Set([normalized, 'qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'])
  );

  const messages = [{ role: 'system', content: systemPrompt }];
  for (const item of history.slice(-8)) {
    if (!item?.text) continue;
    messages.push({
      role: item.direction === 'OUTBOUND' || item.sender === 'bot' ? 'assistant' : 'user',
      content: String(item.text),
    });
  }
  messages.push({ role: 'user', content: String(userMessage) });

  let lastErr = null;
  for (const chosenModel of candidates) {
    const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        model: chosenModel,
        messages,
        temperature: 0.5,
        max_tokens: 500,
      }),
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || data?.error) {
      lastErr = new Error(data?.error?.message || `Groq HTTP ${resp.status}`);
      if ([400, 404, 429, 500, 502, 503, 504].includes(resp.status)) {
        continue;
      }
      throw lastErr;
    }

    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      lastErr = new Error('Groq returned an empty response');
      continue;
    }
    return { reply: text, provider: 'groq', model: chosenModel };
  }
  throw lastErr || new Error('All Groq models failed');
}

function getOrderedKeys(rawKeys = [], provider) {
  const enabled = (Array.isArray(rawKeys) ? rawKeys : []).filter(
    (k) => k?.enabled !== false && k?.key && !String(k.key).includes('••••')
  );
  if (enabled.length <= 1) return enabled;
  const start = rrCursor[provider] % enabled.length;
  rrCursor[provider] = (rrCursor[provider] + 1) % enabled.length;
  return [...enabled.slice(start), ...enabled.slice(0, start)];
}

async function invokeConfiguredAi({ cfg, systemPrompt, history = [], userMessage }) {
  const primary = cfg.aiPrimaryProvider === 'groq' ? 'groq' : 'gemini';
  const providerOrder = primary === 'groq' ? ['groq', 'gemini'] : ['gemini', 'groq'];

  const errors = [];
  for (const provider of providerOrder) {
    const keys = getOrderedKeys(
      provider === 'gemini' ? cfg.aiGeminiKeys : cfg.aiGroqKeys,
      provider
    );
    const model = provider === 'gemini' ? cfg.aiGeminiModel : cfg.aiGroqModel;
    const caller = provider === 'gemini' ? callGemini : callGroq;

    for (const keyItem of keys) {
      try {
        const res = await caller({
          apiKey: keyItem.key,
          model,
          systemPrompt,
          history,
          userMessage,
        });
        recordAiUsage({
          provider,
          keyItem,
          model: res.model || model,
          statusCode: 200,
          ok: true,
        });
        return {
          ...res,
          keyLabel: keyItem.label || provider,
        };
      } catch (err) {
        const statusCode = /429/.test(err.message)
          ? 429
          : /503/.test(err.message)
          ? 503
          : 500;
        recordAiUsage({
          provider,
          keyItem,
          model,
          statusCode,
          ok: false,
          errorMsg: err.message,
        });
        errors.push(`${provider}(${keyItem.label || 'key'}): ${err.message}`);
      }
    }
  }

  throw new ApiError(
    502,
    errors.length > 0
      ? `All AI keys failed: ${errors.join(' | ')}`
      : 'No enabled Gemini or Groq API keys configured'
  );
}

export async function generateAiSupportReply({
  message,
  history = [],
  cfg: passedCfg = null,
  visitorAuth = null,
  browsingContext = null,
}) {
  const cfg = passedCfg || (await getOmnichannelConfig({ includeSecrets: true }));
  const strictBoundary = Boolean(cfg.aiStrictBoundaryMode);
  const [storeCtx, orderLookupNote, liveProductsResult] = await Promise.all([
    getStoreSupportContext(),
    strictBoundary && !visitorAuth?.isLoggedIn
      ? Promise.resolve('')
      : lookupSafeOrderStatus(message, history, visitorAuth),
    strictBoundary
      ? Promise.resolve({ note: '', docs: [] })
      : lookupLiveProducts(message, history, browsingContext),
  ]);
  const liveProductsNote = liveProductsResult?.note || '';
  const liveDocs = Array.isArray(liveProductsResult?.docs) ? liveProductsResult.docs : [];
  const alreadyIntroduced =
    Array.isArray(history) &&
    history.some(
      (h) =>
        (h?.direction === 'OUTBOUND' || h?.sender === 'bot') &&
        (/হিমু|himu/i.test(String(h?.text || '')) || String(h?.text || '').trim().length > 0)
    );
  const customerAskedIdentity = /কে\s*বলছেন|আপনার\s*নাম|who\s*(are|is)|your\s*name|parichoy|porichoy/i.test(
    String(message || '')
  );
  const systemPrompt = buildSystemPrompt(
    storeCtx,
    cfg.aiSystemPrompt,
    orderLookupNote,
    strictBoundary,
    visitorAuth,
    cfg.aiTrainingEntries,
    browsingContext,
    liveProductsNote,
    alreadyIntroduced && !customerAskedIdentity
  );

  const res = await invokeConfiguredAi({
    cfg,
    systemPrompt,
    history,
    userMessage: message,
  });
  const rawReply = res.reply || '';
  const needsHandoff = /\[HANDOFF\]/i.test(rawReply);
  const wantMultiple = isMultiProductRequest(message);
  const extracted = extractChatRichData(rawReply, liveDocs, wantMultiple);
  let cleanReply = extracted.cleanReply;
  if (alreadyIntroduced && !customerAskedIdentity && cleanReply) {
    cleanReply = cleanReply
      .replace(
        /^(?:আসসালামু\s*আলাইকুম[!।,\s]*)?(?:আমি\s+[^।\n!,.]{0,45}থেকে\s+)?(?:হিমু|Himu)\s*(?:বলছি)?[!।,\s-]*/i,
        ''
      )
      .replace(/^আমি\s+(?:হিমু|Himu)\s*(?:বলছি)?[!।,\s-]*/i, '')
      .trim() || extracted.cleanReply;
  }
  const { suggestedProducts, actionButtons } = extracted;
  return {
    ...res,
    reply: cleanReply,
    suggestedProducts,
    actionButtons,
    needsHandoff,
  };
}

export async function runAiTrainingChat({
  message,
  history = [],
  mode = 'train',
  draftEntries = null,
  strictBoundaryOverride = null,
  systemPromptOverride = null,
}) {
  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  const effectiveCfg = {
    ...cfg,
    aiTrainingEntries: Array.isArray(draftEntries) ? draftEntries : cfg.aiTrainingEntries || [],
    aiStrictBoundaryMode:
      typeof strictBoundaryOverride === 'boolean'
        ? strictBoundaryOverride
        : Boolean(cfg.aiStrictBoundaryMode),
    aiSystemPrompt:
      typeof systemPromptOverride === 'string' ? systemPromptOverride : cfg.aiSystemPrompt || '',
  };

  if (mode === 'test') {
    const res = await generateAiSupportReply({
      message,
      history,
      cfg: effectiveCfg,
      visitorAuth: { isLoggedIn: false },
    });
    return {
      reply: res.reply,
      provider: res.provider,
      model: res.model,
      needsHandoff: res.needsHandoff,
      extractedRule: null,
    };
  }

  const existingKnowledge = formatTrainingKnowledge(effectiveCfg.aiTrainingEntries);
  const trainerPrompt = [
    `You are an AI Support Trainee being trained by the Store Admin in a natural chat.`,
    `Your job:`,
    `1. Reply warmly and concisely in the same language the Admin uses (Bangla, Banglish, or English), confirming the exact rule/policy/behavior you learned or updated.`,
    `2. Whenever the Admin teaches ANY store rule, policy, pricing info, delivery info, FAQ, tone rule, or restriction, append a single JSON block at the very end wrapped in <RULE_JSON>...</RULE_JSON> with keys: {"category":"Policy|Product & Pricing|Order & Delivery|Tone & Behavior|FAQ|Restrictions|General","title":"Short 2-5 word title","content":"Clear, self-contained instruction written in neutral third-person so ANY AI model can follow it"}.`,
    `3. If the Admin is only saying hi or asking a question without teaching a rule, do NOT include <RULE_JSON>.`,
    existingKnowledge ? `Current Saved Training Knowledge:\n${existingKnowledge}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const res = await invokeConfiguredAi({
    cfg: effectiveCfg,
    systemPrompt: trainerPrompt,
    history,
    userMessage: message,
  });

  const raw = res.reply || '';
  let extractedRule = null;
  const match = raw.match(/<RULE_JSON>\s*([\s\S]*?)\s*<\/RULE_JSON>/i);
  if (match) {
    try {
      const parsed = JSON.parse(match[1]);
      if (parsed && parsed.content) {
        extractedRule = {
          id: `rule_${Date.now()}_${Math.round(Math.random() * 1000)}`,
          category: String(parsed.category || 'General').trim(),
          title: String(parsed.title || 'Store Rule').trim(),
          content: String(parsed.content).trim(),
          enabled: true,
          updatedAt: new Date().toISOString(),
        };
      }
    } catch {
      // Ignore malformed rule JSON
    }
  }

  const cleanReply = raw.replace(/<RULE_JSON>[\s\S]*?<\/RULE_JSON>/gi, '').trim();
  return {
    reply: cleanReply,
    provider: res.provider,
    model: res.model,
    needsHandoff: false,
    extractedRule,
  };
}

export async function testAiChatSetup({ provider = 'auto' } = {}) {
  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  const testPrompt = 'Say hello in 1 short sentence confirming you are ready for store support.';

  if (provider === 'gemini' || provider === 'groq') {
    const keys = getOrderedKeys(
      provider === 'gemini' ? cfg.aiGeminiKeys : cfg.aiGroqKeys,
      provider
    );
    if (keys.length === 0) {
      throw new ApiError(400, `No enabled ${provider.toUpperCase()} API keys saved yet.`);
    }
    const model = provider === 'gemini' ? cfg.aiGeminiModel : cfg.aiGroqModel;
    const caller = provider === 'gemini' ? callGemini : callGroq;
    const errors = [];
    for (const keyItem of keys) {
      try {
        const res = await caller({
          apiKey: keyItem.key,
          model,
          systemPrompt: 'You are a helpful store assistant.',
          history: [],
          userMessage: testPrompt,
        });
        return { ...res, keyLabel: keyItem.label };
      } catch (err) {
        errors.push(`${keyItem.label}: ${err.message}`);
      }
    }
    throw new ApiError(502, `${provider.toUpperCase()} test failed: ${errors.join(' | ')}`);
  }

  return generateAiSupportReply({ message: testPrompt, history: [], cfg });
}
