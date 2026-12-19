import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
import { PostPurchaseUpsell } from '../models/postPurchaseUpsell.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { ApiError } from '../utils/ApiError.js';
import { cached, invalidate } from '../utils/memoryCache.js';

export const DEFAULT_UPSELL_CONFIG = {
  enabled: true,
  defaultTimerMinutes: 15,
  freeExtraShipping: true,
  allowMultipleAccepts: true,
  allowOnPaidOrders: false,
  maxOffersToShow: 3,
  eligibleOrderStatuses: ['PENDING', 'CONFIRMED', 'PROCESSING'],
  eligiblePaymentMethods: ['COD', 'SSLCOMMERZ'],

  // Visual & Copy customization
  layout: 'card', // 'card' | 'banner' | 'grid'
  accentColor: '#B85C6E',
  badgeText: 'EXCLUSIVE POST-ORDER OFFER',
  heading: 'Wait! Add This To Your Order Before We Ship',
  subheading: 'No extra delivery charge — we will pack it together with your confirmed order.',
  acceptButtonText: 'Yes, Add To My Order',
  declineButtonText: 'No thanks, skip this offer',
  successMessage: 'Added to your order! Your updated total is ready.',
  showCountdown: true,
  showStockBadge: true,
  showSavingsBadge: true,
};

const VALID_LAYOUTS = new Set(['card', 'banner', 'grid']);
const VALID_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const VALID_PAYMENTS = ['COD', 'SSLCOMMERZ'];

function sanitizeColor(val, fallback) {
  const s = String(val || '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return s;
  return fallback;
}

export function normalizeUpsellConfig(raw = {}) {
  const statuses = Array.isArray(raw.eligibleOrderStatuses)
    ? raw.eligibleOrderStatuses.filter((s) => VALID_STATUSES.includes(s))
    : DEFAULT_UPSELL_CONFIG.eligibleOrderStatuses;
  const payments = Array.isArray(raw.eligiblePaymentMethods)
    ? raw.eligiblePaymentMethods.filter((p) => VALID_PAYMENTS.includes(p))
    : DEFAULT_UPSELL_CONFIG.eligiblePaymentMethods;

  return {
    enabled: raw.enabled !== undefined ? Boolean(raw.enabled) : DEFAULT_UPSELL_CONFIG.enabled,
    defaultTimerMinutes: Math.max(
      1,
      Math.min(1440, Number(raw.defaultTimerMinutes ?? DEFAULT_UPSELL_CONFIG.defaultTimerMinutes) || 15)
    ),
    freeExtraShipping:
      raw.freeExtraShipping !== undefined
        ? Boolean(raw.freeExtraShipping)
        : DEFAULT_UPSELL_CONFIG.freeExtraShipping,
    allowMultipleAccepts:
      raw.allowMultipleAccepts !== undefined
        ? Boolean(raw.allowMultipleAccepts)
        : DEFAULT_UPSELL_CONFIG.allowMultipleAccepts,
    allowOnPaidOrders:
      raw.allowOnPaidOrders !== undefined
        ? Boolean(raw.allowOnPaidOrders)
        : DEFAULT_UPSELL_CONFIG.allowOnPaidOrders,
    maxOffersToShow: Math.max(
      1,
      Math.min(10, Number(raw.maxOffersToShow ?? DEFAULT_UPSELL_CONFIG.maxOffersToShow) || 3)
    ),
    eligibleOrderStatuses: statuses.length ? statuses : DEFAULT_UPSELL_CONFIG.eligibleOrderStatuses,
    eligiblePaymentMethods: payments.length ? payments : DEFAULT_UPSELL_CONFIG.eligiblePaymentMethods,

    layout: VALID_LAYOUTS.has(raw.layout) ? raw.layout : DEFAULT_UPSELL_CONFIG.layout,
    accentColor: sanitizeColor(raw.accentColor, DEFAULT_UPSELL_CONFIG.accentColor),
    badgeText: String(raw.badgeText ?? DEFAULT_UPSELL_CONFIG.badgeText).trim().slice(0, 60),
    heading: String(raw.heading ?? DEFAULT_UPSELL_CONFIG.heading).trim().slice(0, 160),
    subheading: String(raw.subheading ?? DEFAULT_UPSELL_CONFIG.subheading).trim().slice(0, 300),
    acceptButtonText: String(raw.acceptButtonText ?? DEFAULT_UPSELL_CONFIG.acceptButtonText)
      .trim()
      .slice(0, 80),
    declineButtonText: String(raw.declineButtonText ?? DEFAULT_UPSELL_CONFIG.declineButtonText)
      .trim()
      .slice(0, 80),
    successMessage: String(raw.successMessage ?? DEFAULT_UPSELL_CONFIG.successMessage)
      .trim()
      .slice(0, 200),
    showCountdown:
      raw.showCountdown !== undefined ? Boolean(raw.showCountdown) : DEFAULT_UPSELL_CONFIG.showCountdown,
    showStockBadge:
      raw.showStockBadge !== undefined ? Boolean(raw.showStockBadge) : DEFAULT_UPSELL_CONFIG.showStockBadge,
    showSavingsBadge:
      raw.showSavingsBadge !== undefined
        ? Boolean(raw.showSavingsBadge)
        : DEFAULT_UPSELL_CONFIG.showSavingsBadge,
  };
}

export async function getUpsellConfig() {
  return cached('config:upsell', 30 * 1000, async () => {
    const doc = await StoreConfig.findOne({ key: 'default' }).select('upsellConfig').lean();
    return normalizeUpsellConfig(doc?.upsellConfig || {});
  });
}

export async function saveUpsellConfig(patch = {}) {
  const current = await getUpsellConfig();
  const next = normalizeUpsellConfig({ ...current, ...patch });
  await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: { upsellConfig: next } },
    { upsert: true, setDefaultsOnInsert: true }
  );
  invalidate('config:');
  return next;
}

function getPrimaryImage(product, variant = null, customImage = '') {
  if (customImage) return customImage;
  if (variant?.imageUrl) return variant.imageUrl;
  const imgs = Array.isArray(product?.images) ? product.images : [];
  const primary = imgs.find((i) => i?.isPrimary);
  return primary?.url || imgs[0]?.url || '';
}

function buildVariantLabel(variant) {
  if (!variant) return '';
  if (Array.isArray(variant.attributes) && variant.attributes.length > 0) {
    return variant.attributes
      .map((a) => `${a.name}: ${a.value}`)
      .filter(Boolean)
      .join(' / ');
  }
  return [variant.size, variant.color, variant.material].filter(Boolean).join(' / ') || variant.sku || '';
}

function getOriginalUnitPrice(product, variant = null) {
  if (variant?.priceOverride !== null && variant?.priceOverride !== undefined) {
    return Number(variant.priceOverride);
  }
  if (
    product?.discountPrice !== null &&
    product?.discountPrice !== undefined &&
    Number(product.discountPrice) > 0 &&
    Number(product.discountPrice) < Number(product.basePrice)
  ) {
    return Number(product.discountPrice);
  }
  return Number(product?.basePrice || 0);
}

export function computeUpsellPrice(originalPrice, discountType, discountValue) {
  const base = Math.max(0, Number(originalPrice) || 0);
  const val = Math.max(0, Number(discountValue) || 0);
  let upsellPrice = base;

  if (discountType === 'PERCENTAGE') {
    const pct = Math.min(99, val);
    upsellPrice = Math.round(base * (1 - pct / 100));
  } else if (discountType === 'FIXED') {
    upsellPrice = Math.max(0, Math.round(base - val));
  } else if (discountType === 'SPECIAL_PRICE') {
    upsellPrice = Math.max(0, Math.round(val));
  }

  const savingsAmount = Math.max(0, base - upsellPrice);
  const savingsPercent = base > 0 ? Math.round((savingsAmount / base) * 100) : 0;
  return { upsellUnitPrice: upsellPrice, savingsAmount, savingsPercent };
}

function getProductStock(product, variant = null) {
  if (variant) return Number(variant.stock ?? 0);
  if (Array.isArray(product?.variants) && product.variants.length > 0) {
    return product.variants.reduce((sum, v) => sum + Number(v.stock ?? 0), 0);
  }
  return Number(product?.totalStock ?? product?.stock ?? 0);
}

function formatOfferPayload(rule, product, config, orderCreatedAt) {
  const lockedVariant = rule.variantId
    ? (product.variants || []).find((v) => String(v._id) === String(rule.variantId))
    : null;
  const availableVariants = lockedVariant
    ? [lockedVariant]
    : (product.variants || []).filter((v) => Number(v.stock ?? 0) > 0);

  const selectedVariant = lockedVariant || availableVariants[0] || null;
  const originalUnitPrice = getOriginalUnitPrice(product, selectedVariant);
  const { upsellUnitPrice, savingsAmount, savingsPercent } = computeUpsellPrice(
    originalUnitPrice,
    rule.discountType,
    rule.discountValue
  );
  const stockAvailable = getProductStock(product, selectedVariant);
  const windowMinutes = rule.timerMinutes > 0 ? rule.timerMinutes : config.defaultTimerMinutes;
  const expiresAt = new Date(new Date(orderCreatedAt).getTime() + windowMinutes * 60 * 1000);

  return {
    _id: String(rule._id),
    title: rule.title,
    description: rule.description || product.shortDescription || '',
    badgeText: rule.badgeText || config.badgeText,
    priority: rule.priority,
    maxQuantity: rule.maxQuantity || 1,
    discountType: rule.discountType,
    discountValue: rule.discountValue,
    originalUnitPrice,
    upsellUnitPrice,
    savingsAmount,
    savingsPercent,
    stockAvailable,
    image: getPrimaryImage(product, selectedVariant, rule.customImage),
    customHeading: rule.customHeading || '',
    customSubheading: rule.customSubheading || '',
    acceptButtonText: rule.acceptButtonText || config.acceptButtonText,
    declineButtonText: rule.declineButtonText || config.declineButtonText,
    accentColor: rule.accentColor || config.accentColor,
    timerMinutes: windowMinutes,
    expiresAt: expiresAt.toISOString(),
    remainingSeconds: Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000)),
    lockedVariantId: lockedVariant ? String(lockedVariant._id) : null,
    product: {
      _id: String(product._id),
      title: product.title,
      slug: product.slug,
      basePrice: product.basePrice,
      discountPrice: product.discountPrice,
      hasVariants: Array.isArray(product.variants) && product.variants.length > 0 && !lockedVariant,
      variants: availableVariants.map((v) => {
        const vOrig = getOriginalUnitPrice(product, v);
        const vPrice = computeUpsellPrice(vOrig, rule.discountType, rule.discountValue);
        return {
          _id: String(v._id),
          label: buildVariantLabel(v),
          sku: v.sku,
          stock: Number(v.stock ?? 0),
          imageUrl: v.imageUrl || '',
          originalUnitPrice: vOrig,
          ...vPrice,
        };
      }),
    },
  };
}

function doesRuleMatchOrder(rule, order, orderProductIds, orderCategoryIds, now) {
  if (!rule.isActive) return false;
  if (rule.startsAt && new Date(rule.startsAt) > now) return false;
  if (rule.expiresAt && new Date(rule.expiresAt) < now) return false;
  if (rule.maxRedemptions > 0 && Number(rule.stats?.accepted || 0) >= rule.maxRedemptions) {
    return false;
  }

  // Already accepted or declined on this order
  const acceptedIds = new Set((order.postPurchaseUpsells || []).map((u) => String(u.upsellId)));
  const declinedIds = new Set((order.declinedUpsellIds || []).map((id) => String(id)));
  if (acceptedIds.has(String(rule._id)) || declinedIds.has(String(rule._id))) return false;

  // Payment method check
  if (
    Array.isArray(rule.allowedPaymentMethods) &&
    rule.allowedPaymentMethods.length > 0 &&
    !rule.allowedPaymentMethods.includes(order.paymentMethod)
  ) {
    return false;
  }

  // Exclude if already in order
  if (rule.excludeIfAlreadyInOrder && orderProductIds.has(String(rule.product?._id || rule.product))) {
    return false;
  }

  // Amount range check
  const orderSub = Number(order.subtotal || order.totalAmount || 0);
  if (rule.minOrderAmount > 0 && orderSub < rule.minOrderAmount) return false;
  if (rule.maxOrderAmount > 0 && orderSub > rule.maxOrderAmount) return false;

  // Trigger type check
  if (rule.triggerType === 'PRODUCTS') {
    const triggers = (rule.triggerProducts || []).map((id) => String(id));
    if (!triggers.some((id) => orderProductIds.has(id))) return false;
  } else if (rule.triggerType === 'CATEGORIES') {
    const triggers = (rule.triggerCategories || []).map((id) => String(id));
    if (!triggers.some((id) => orderCategoryIds.has(id))) return false;
  }

  return true;
}

export async function getEligibleUpsellsForOrder(orderNumber) {
  const config = await getUpsellConfig();
  if (!config.enabled) {
    return { enabled: false, config, offers: [], acceptedCount: 0, remainingSeconds: 0 };
  }

  const order = await Order.findOne({ orderNumber: String(orderNumber).trim() })
    .populate({ path: 'items.product', select: 'category categories' })
    .lean();
  if (!order) throw ApiError.notFound('Order not found');

  const isBlocked = order.fraudCheck?.status === 'BLOCKED';
  const isUnverified = Boolean(order.fraudCheck?.otpRequired && !order.fraudCheck?.otpVerified);
  if (isBlocked || isUnverified) {
    return { enabled: false, config, offers: [], acceptedCount: 0, remainingSeconds: 0 };
  }

  if (!config.eligibleOrderStatuses.includes(order.orderStatus)) {
    return { enabled: false, config, offers: [], acceptedCount: 0, remainingSeconds: 0 };
  }
  if (!config.eligiblePaymentMethods.includes(order.paymentMethod)) {
    return { enabled: false, config, offers: [], acceptedCount: 0, remainingSeconds: 0 };
  }
  if (!config.allowOnPaidOrders && order.paymentStatus === 'PAID') {
    return { enabled: false, config, offers: [], acceptedCount: 0, remainingSeconds: 0 };
  }

  const acceptedCount = (order.postPurchaseUpsells || []).length;
  if (!config.allowMultipleAccepts && acceptedCount > 0) {
    return {
      enabled: true,
      config,
      offers: [],
      acceptedCount,
      alreadyAccepted: order.postPurchaseUpsells || [],
      remainingSeconds: 0,
    };
  }

  const now = new Date();
  const orderProductIds = new Set(
    (order.items || []).map((it) => String(it.product?._id || it.product || ''))
  );
  const orderCategoryIds = new Set();
  for (const it of order.items || []) {
    if (it.product?.category) orderCategoryIds.add(String(it.product.category));
    if (Array.isArray(it.product?.categories)) {
      it.product.categories.forEach((c) => orderCategoryIds.add(String(c)));
    }
  }

  const rules = await PostPurchaseUpsell.find({ isActive: true })
    .populate({
      path: 'product',
      select: 'title slug basePrice discountPrice images variants totalStock stock shortDescription isActive',
    })
    .sort({ priority: -1, createdAt: -1 })
    .lean();

  const offers = [];
  for (const rule of rules) {
    if (!rule.product || rule.product.isActive === false) continue;
    if (!doesRuleMatchOrder(rule, order, orderProductIds, orderCategoryIds, now)) continue;

    const payload = formatOfferPayload(rule, rule.product, config, order.createdAt);
    if (payload.remainingSeconds <= 0) continue;
    if (payload.stockAvailable <= 0) continue;

    offers.push(payload);
    if (offers.length >= config.maxOffersToShow) break;
  }

  const globalExpiry = new Date(
    new Date(order.createdAt).getTime() + config.defaultTimerMinutes * 60 * 1000
  );
  const remainingSeconds =
    offers.length > 0
      ? Math.max(...offers.map((o) => o.remainingSeconds))
      : Math.max(0, Math.floor((globalExpiry.getTime() - Date.now()) / 1000));

  return {
    enabled: true,
    config,
    offers,
    acceptedCount,
    alreadyAccepted: order.postPurchaseUpsells || [],
    remainingSeconds,
  };
}

export async function acceptUpsellForOrder(orderNumber, upsellId, { quantity = 1, variantId = null } = {}) {
  const config = await getUpsellConfig();
  if (!config.enabled) throw ApiError.badRequest('Post-purchase upsells are currently disabled');

  const order = await Order.findOne({ orderNumber: String(orderNumber).trim() });
  if (!order) throw ApiError.notFound('Order not found');

  if (order.fraudCheck?.status === 'BLOCKED') {
    throw ApiError.badRequest('This order is not eligible for upsell offers');
  }
  if (order.fraudCheck?.otpRequired && !order.fraudCheck?.otpVerified) {
    throw ApiError.badRequest('Please verify OTP before adding items');
  }
  if (!config.eligibleOrderStatuses.includes(order.orderStatus)) {
    throw ApiError.badRequest('Order is already being fulfilled and cannot be modified');
  }
  if (!config.eligiblePaymentMethods.includes(order.paymentMethod)) {
    throw ApiError.badRequest('This payment method is not eligible for post-purchase upsells');
  }
  if (!config.allowOnPaidOrders && order.paymentStatus === 'PAID') {
    throw ApiError.badRequest('Paid orders cannot be modified automatically');
  }
  if (!config.allowMultipleAccepts && (order.postPurchaseUpsells || []).length > 0) {
    throw ApiError.badRequest('You have already claimed a post-purchase offer on this order');
  }

  const rule = await PostPurchaseUpsell.findById(upsellId);
  if (!rule || !rule.isActive) throw ApiError.notFound('Upsell offer not found or inactive');

  if ((order.postPurchaseUpsells || []).some((u) => String(u.upsellId) === String(rule._id))) {
    throw ApiError.badRequest('This offer has already been added to your order');
  }

  const windowMinutes = rule.timerMinutes > 0 ? rule.timerMinutes : config.defaultTimerMinutes;
  const expiresAt = new Date(new Date(order.createdAt).getTime() + windowMinutes * 60 * 1000);
  if (Date.now() > expiresAt.getTime()) {
    throw ApiError.badRequest('This post-purchase offer window has expired');
  }

  if (rule.maxRedemptions > 0 && Number(rule.stats?.accepted || 0) >= rule.maxRedemptions) {
    throw ApiError.badRequest('This offer has reached its redemption limit');
  }

  const qty = Math.max(1, Math.min(rule.maxQuantity || 1, Number(quantity) || 1));

  const product = await Product.findById(rule.product);
  if (!product || product.isActive === false) {
    throw ApiError.notFound('Offered product is no longer available');
  }

  // Resolve variant (locked by rule, or selected by customer, or first in-stock)
  const targetVariantId = rule.variantId || variantId || null;
  let variant = null;
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    if (targetVariantId) {
      variant = product.variants.find((v) => String(v._id) === String(targetVariantId));
    }
    if (!variant) {
      variant = product.variants.find((v) => Number(v.stock ?? 0) >= qty);
    }
    if (!variant) throw ApiError.badRequest('Selected variant is out of stock');
    if (Number(variant.stock ?? 0) < qty) {
      throw ApiError.badRequest(`Only ${variant.stock} left in stock for this variant`);
    }
  } else {
    const currentStock = Number(product.totalStock ?? product.stock ?? 0);
    if (currentStock < qty) {
      throw ApiError.badRequest(`Only ${currentStock} left in stock`);
    }
  }

  const originalUnitPrice = getOriginalUnitPrice(product, variant);
  const { upsellUnitPrice, savingsAmount } = computeUpsellPrice(
    originalUnitPrice,
    rule.discountType,
    rule.discountValue
  );
  const lineTotal = upsellUnitPrice * qty;
  const variantLabel = buildVariantLabel(variant);
  const imageSnapshot = getPrimaryImage(product, variant, rule.customImage);

  // Decrement stock safely
  if (variant) {
    variant.stock = Math.max(0, Number(variant.stock ?? 0) - qty);
    product.totalStock = product.variants.reduce((sum, v) => sum + Number(v.stock ?? 0), 0);
  } else if (typeof product.stock === 'number') {
    product.stock = Math.max(0, product.stock - qty);
    if (typeof product.totalStock === 'number') {
      product.totalStock = Math.max(0, product.totalStock - qty);
    }
  }
  await product.save();

  // Add item to order & recalculate totals
  order.items.push({
    product: product._id,
    variantId: variant ? variant._id : null,
    titleSnapshot: product.title,
    skuSnapshot: variant?.sku || product.sku || '',
    imageSnapshot,
    variantLabel,
    unitPrice: upsellUnitPrice,
    quantity: qty,
    lineTotal,
    isUpsell: true,
    upsellId: rule._id,
  });

  order.postPurchaseUpsells = order.postPurchaseUpsells || [];
  order.postPurchaseUpsells.push({
    upsellId: rule._id,
    product: product._id,
    titleSnapshot: product.title,
    variantLabel,
    quantity: qty,
    originalUnitPrice,
    upsellUnitPrice,
    discountAmount: savingsAmount * qty,
    lineTotal,
    addedAt: new Date(),
  });

  order.subtotal = Number(order.subtotal || 0) + lineTotal;
  order.totalAmount = Number(order.totalAmount || 0) + lineTotal;

  order.statusHistory.push({
    status: order.orderStatus,
    note: `Post-purchase upsell added: ${product.title}${variantLabel ? ` (${variantLabel})` : ''} x${qty} (+৳${lineTotal})`,
    updatedAt: new Date(),
  });

  await order.save();

  // Update offer analytics
  await PostPurchaseUpsell.findByIdAndUpdate(rule._id, {
    $inc: { 'stats.accepted': 1, 'stats.revenue': lineTotal },
  });

  invalidate('orders:');
  invalidate('stats:');

  const remaining = await getEligibleUpsellsForOrder(order.orderNumber);
  return {
    message: config.successMessage || 'Added to your order!',
    addedItem: {
      title: product.title,
      variantLabel,
      quantity: qty,
      upsellUnitPrice,
      lineTotal,
    },
    order,
    ...remaining,
  };
}

export async function declineUpsellForOrder(orderNumber, upsellId) {
  const order = await Order.findOne({ orderNumber: String(orderNumber).trim() });
  if (!order) throw ApiError.notFound('Order not found');

  const alreadyDeclined = (order.declinedUpsellIds || []).some(
    (id) => String(id) === String(upsellId)
  );
  if (!alreadyDeclined) {
    order.declinedUpsellIds = order.declinedUpsellIds || [];
    order.declinedUpsellIds.push(upsellId);
    await order.save();
    await PostPurchaseUpsell.findByIdAndUpdate(upsellId, {
      $inc: { 'stats.declined': 1 },
    });
  }

  return getEligibleUpsellsForOrder(orderNumber);
}

export async function trackUpsellImpressions(orderNumber, upsellIds = []) {
  if (!Array.isArray(upsellIds) || upsellIds.length === 0) return { ok: true };
  const validIds = upsellIds.filter((id) => /^[0-9a-fA-F]{24}$/.test(String(id)));
  if (!validIds.length) return { ok: true };
  await PostPurchaseUpsell.updateMany(
    { _id: { $in: validIds } },
    { $inc: { 'stats.impressions': 1 } }
  );
  return { ok: true };
}

// ─── Admin CRUD & Analytics ────────────────────────────────────────────────

export async function listUpsells() {
  const items = await PostPurchaseUpsell.find()
    .populate({
      path: 'product',
      select: 'title slug basePrice discountPrice images variants totalStock stock isActive',
    })
    .populate({ path: 'triggerProducts', select: 'title slug images' })
    .populate({ path: 'triggerCategories', select: 'name slug' })
    .sort({ priority: -1, createdAt: -1 })
    .lean();
  return items;
}

export async function createUpsell(payload = {}) {
  if (!payload.title?.trim()) throw ApiError.badRequest('Offer title is required');
  if (!payload.product) throw ApiError.badRequest('Please select a product for this upsell offer');

  const prod = await Product.findById(payload.product).select('_id').lean();
  if (!prod) throw ApiError.notFound('Selected product not found');

  const doc = await PostPurchaseUpsell.create({
    title: payload.title.trim(),
    description: payload.description?.trim() || '',
    badgeText: payload.badgeText?.trim() || '',
    isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
    priority: Number(payload.priority ?? 10) || 10,
    product: payload.product,
    variantId: payload.variantId || null,
    maxQuantity: Math.max(1, Math.min(10, Number(payload.maxQuantity ?? 1) || 1)),
    discountType: ['PERCENTAGE', 'FIXED', 'SPECIAL_PRICE'].includes(payload.discountType)
      ? payload.discountType
      : 'PERCENTAGE',
    discountValue: Math.max(0, Number(payload.discountValue ?? 0) || 0),
    triggerType: ['ALL', 'MIN_ORDER_AMOUNT', 'PRODUCTS', 'CATEGORIES'].includes(payload.triggerType)
      ? payload.triggerType
      : 'ALL',
    minOrderAmount: Math.max(0, Number(payload.minOrderAmount ?? 0) || 0),
    maxOrderAmount: Math.max(0, Number(payload.maxOrderAmount ?? 0) || 0),
    triggerProducts: Array.isArray(payload.triggerProducts) ? payload.triggerProducts : [],
    triggerCategories: Array.isArray(payload.triggerCategories) ? payload.triggerCategories : [],
    allowedPaymentMethods:
      Array.isArray(payload.allowedPaymentMethods) && payload.allowedPaymentMethods.length
        ? payload.allowedPaymentMethods.filter((p) => VALID_PAYMENTS.includes(p))
        : ['COD', 'SSLCOMMERZ'],
    excludeIfAlreadyInOrder:
      payload.excludeIfAlreadyInOrder !== undefined ? Boolean(payload.excludeIfAlreadyInOrder) : true,
    timerMinutes: Math.max(0, Math.min(120, Number(payload.timerMinutes ?? 0) || 0)),
    startsAt: payload.startsAt || null,
    expiresAt: payload.expiresAt || null,
    maxRedemptions: Math.max(0, Number(payload.maxRedemptions ?? 0) || 0),
    customHeading: payload.customHeading?.trim() || '',
    customSubheading: payload.customSubheading?.trim() || '',
    customImage: payload.customImage?.trim() || '',
    acceptButtonText: payload.acceptButtonText?.trim() || '',
    declineButtonText: payload.declineButtonText?.trim() || '',
    accentColor: payload.accentColor ? sanitizeColor(payload.accentColor, '') : '',
  });

  return PostPurchaseUpsell.findById(doc._id)
    .populate({ path: 'product', select: 'title slug basePrice discountPrice images variants totalStock stock' })
    .lean();
}

export async function updateUpsell(id, payload = {}) {
  const rule = await PostPurchaseUpsell.findById(id);
  if (!rule) throw ApiError.notFound('Upsell offer not found');

  const allowedFields = [
    'title',
    'description',
    'badgeText',
    'isActive',
    'priority',
    'product',
    'variantId',
    'maxQuantity',
    'discountType',
    'discountValue',
    'triggerType',
    'minOrderAmount',
    'maxOrderAmount',
    'triggerProducts',
    'triggerCategories',
    'allowedPaymentMethods',
    'excludeIfAlreadyInOrder',
    'timerMinutes',
    'startsAt',
    'expiresAt',
    'maxRedemptions',
    'customHeading',
    'customSubheading',
    'customImage',
    'acceptButtonText',
    'declineButtonText',
    'accentColor',
  ];

  for (const field of allowedFields) {
    if (payload[field] === undefined) continue;
    if (field === 'variantId' || field === 'startsAt' || field === 'expiresAt') {
      rule[field] = payload[field] || null;
    } else if (field === 'accentColor') {
      rule[field] = payload[field] ? sanitizeColor(payload[field], '') : '';
    } else if (typeof rule[field] === 'string' && typeof payload[field] === 'string') {
      rule[field] = payload[field].trim();
    } else {
      rule[field] = payload[field];
    }
  }

  await rule.save();
  return PostPurchaseUpsell.findById(rule._id)
    .populate({ path: 'product', select: 'title slug basePrice discountPrice images variants totalStock stock' })
    .populate({ path: 'triggerProducts', select: 'title slug images' })
    .populate({ path: 'triggerCategories', select: 'name slug' })
    .lean();
}

export async function deleteUpsell(id) {
  const deleted = await PostPurchaseUpsell.findByIdAndDelete(id);
  if (!deleted) throw ApiError.notFound('Upsell offer not found');
  return { deleted: true, _id: id };
}

export async function getUpsellAnalytics() {
  const rules = await PostPurchaseUpsell.find().lean();
  const totalOffers = rules.length;
  const activeOffers = rules.filter((r) => r.isActive).length;
  const impressions = rules.reduce((s, r) => s + Number(r.stats?.impressions || 0), 0);
  const accepted = rules.reduce((s, r) => s + Number(r.stats?.accepted || 0), 0);
  const declined = rules.reduce((s, r) => s + Number(r.stats?.declined || 0), 0);
  const revenue = rules.reduce((s, r) => s + Number(r.stats?.revenue || 0), 0);
  const conversionRate = impressions > 0 ? Number(((accepted / impressions) * 100).toFixed(1)) : 0;

  const recentOrders = await Order.find({
    'postPurchaseUpsells.0': { $exists: true },
  })
    .select('orderNumber shippingAddress.fullName shippingAddress.phone totalAmount orderStatus postPurchaseUpsells createdAt')
    .sort({ 'postPurchaseUpsells.addedAt': -1 })
    .limit(20)
    .lean();

  return {
    summary: {
      totalOffers,
      activeOffers,
      impressions,
      accepted,
      declined,
      revenue,
      conversionRate,
    },
    recentOrders,
  };
}
