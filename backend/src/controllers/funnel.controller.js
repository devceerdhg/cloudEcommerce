import slugify from 'slugify';
import { env } from '../config/env.js';
import { getClientIp } from '../utils/clientIp.js';
import { Coupon } from '../models/coupon.model.js';
import { Funnel } from '../models/funnel.model.js';
import { Order } from '../models/order.model.js';
import { Payment } from '../models/payment.model.js';
import { Product } from '../models/product.model.js';
import { evaluateCoupon } from '../services/coupon.service.js';
import {
  deductStockAtomically,
  generateOrderNumber,
  restoreStock,
} from '../services/order.service.js';
import { dispatchOrderPurchaseTracking } from '../services/tracking.service.js';
import { publishOrderCreated } from '../services/orderEvents.service.js';
import { dispatchAutomatedOrderNotifications } from '../services/omnichannel.service.js';
import { markAbandonedAsRecovered } from '../services/abandonedCart.service.js';
import { evaluateOrderFraud } from '../services/fraud.service.js';
import { isModuleEnabled } from '../services/hubLicense.service.js';
import {
  editRawHtmlWithAi,
  generateFunnelFromReference,
  getAiCloneJob,
  startAiCloneJob,
} from '../services/aiFunnelCloner.service.js';
import { cleanupFunnelAssociatedData } from '../services/funnelCleanup.service.js';
import { ApiError } from '../utils/ApiError.js';
import { detectShippingZoneFromAddress } from '../utils/bdAddressZone.js';
import { sanitizeRawHtmlDocument } from '../utils/htmlSanitizer.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signOrderAccessToken } from '../utils/orderAccessToken.js';

const PRODUCT_POPULATE_FIELDS =
  'title slug sku basePrice discountPrice totalStock images variants isActive brand';

const populateFunnelQuery = (query) =>
  query
    .populate({ path: 'packages.items.productId', select: PRODUCT_POPULATE_FIELDS })
    .populate({ path: 'orderBumps.productId', select: PRODUCT_POPULATE_FIELDS });

const buildUniqueSlug = async (rawTitleOrSlug, excludeId = null) => {
  const base =
    slugify(rawTitleOrSlug || '', { lower: true, strict: true }) ||
    `funnel-${Date.now().toString(36).slice(-5)}`;
  let candidate = base;
  let suffix = 2;

  while (true) {
    const query = excludeId ? { slug: candidate, _id: { $ne: excludeId } } : { slug: candidate };
    const existing = await Funnel.exists(query);
    if (!existing) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
};

const getVariantLabel = (variant) => {
  if (!variant) return '';
  if (variant.attributes?.length > 0) {
    return variant.attributes.map((a) => `${a.name}: ${a.value}`).join(' · ');
  }
  return [variant.color, variant.size, variant.material].filter(Boolean).join(' · ');
};

const getPrimaryImage = (product, variant = null, overrideUrl = '') =>
  overrideUrl ||
  variant?.imageUrl ||
  product.images?.find((img) => img.isPrimary)?.url ||
  product.images?.[0]?.url ||
  '';

/* ─────────────────────────── PUBLIC ENDPOINTS ─────────────────────────── */

export const getFunnelBySlug = asyncHandler(async (req, res) => {
  const rawSlug = String(req.params.slug || '')
    .trim()
    .toLowerCase();
  if (!rawSlug) {
    throw new ApiError(400, 'Funnel slug is required');
  }

  const isPreview = req.query.preview === '1' && ['ADMIN', 'STAFF'].includes(req.user?.role);
  const filter = isPreview ? { slug: rawSlug } : { slug: rawSlug, status: 'ACTIVE' };

  const funnel = await populateFunnelQuery(Funnel.findOne(filter).select('-htmlRevisions')).lean();
  if (!funnel) {
    throw new ApiError(404, 'Landing page not found or not active');
  }

  if (!isPreview) {
    Funnel.updateOne({ _id: funnel._id }, { $inc: { 'analytics.views': 1 } }).catch(() => {});
  }

  let recentOrders = [];
  if (funnel.socialProof?.orderPopupEnabled && funnel.socialProof?.orderPopupMode === 'REAL') {
    const productIds = [];
    for (const pkg of funnel.packages || []) {
      for (const item of pkg.items || []) {
        const id =
          item?.productId && typeof item.productId === 'object'
            ? item.productId._id
            : item?.productId;
        if (id) productIds.push(id);
      }
    }
    const escapedSlug = rawSlug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matchClauses = [{ 'attribution.landingPage': new RegExp(escapedSlug, 'i') }];
    if (productIds.length > 0) {
      matchClauses.push({ 'items.product': { $in: productIds } });
    }

    let rawOrders = await Order.find({
      orderStatus: { $ne: 'CANCELLED' },
      $or: matchClauses,
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('shippingAddress.fullName shippingAddress.city createdAt')
      .lean();

    if (rawOrders.length === 0) {
      rawOrders = await Order.find({ orderStatus: { $ne: 'CANCELLED' } })
        .sort({ createdAt: -1 })
        .limit(20)
        .select('shippingAddress.fullName shippingAddress.city createdAt')
        .lean();
    }

    recentOrders = rawOrders.map((o) => {
      const fullName = String(o.shippingAddress?.fullName || '').trim();
      const firstName = fullName ? fullName.split(/\s+/)[0] : 'একজন ক্রেতা';
      const district = String(o.shippingAddress?.city || '').trim() || 'ঢাকা';
      return {
        name: firstName,
        district,
        createdAt: o.createdAt,
      };
    });
  }

  return res.status(200).json(new ApiResponse(200, { funnel, recentOrders }, 'Funnel loaded'));
});

export const placeFunnelOrder = asyncHandler(async (req, res) => {
  const rawSlug = String(req.params.slug || '')
    .trim()
    .toLowerCase();
  const {
    packageId,
    packageQuantity = 1,
    selectedPackages = null,
    bumpIds = [],
    shippingAddress,
    shippingZone: rawShippingZone,
    paymentMethod = 'COD',
    notes = '',
    couponCode: bodyCouponCode = null,
    attribution: bodyAttribution = null,
  } = req.body;

  const funnel = await Funnel.findOne({ slug: rawSlug, status: 'ACTIVE' }).lean();
  if (!funnel) {
    throw new ApiError(404, 'This offer page is no longer active');
  }

  // Normalize single or multi-package selection (merge duplicate packageIds)
  const rawSelections =
    Array.isArray(selectedPackages) && selectedPackages.length > 0
      ? selectedPackages
      : [{ packageId, quantity: packageQuantity }];
  const selectionMap = new Map();
  for (const sel of rawSelections) {
    const id = String(sel?.packageId || '').trim();
    if (!id) continue;
    const qty = Math.max(1, Math.min(20, Number(sel?.quantity || 1)));
    selectionMap.set(id, Math.min(20, (selectionMap.get(id) || 0) + qty));
  }
  const normalizedSelections = Array.from(selectionMap.entries()).map(([id, quantity]) => ({
    packageId: id,
    quantity,
  }));

  if (normalizedSelections.length === 0) {
    throw new ApiError(400, 'Please select at least one package');
  }
  if (funnel.checkout?.allowMultiSelect === false && normalizedSelections.length > 1) {
    throw new ApiError(400, 'Only one package can be selected for this offer');
  }

  const resolvedPackages = [];
  for (const sel of normalizedSelections) {
    const pkg = (funnel.packages || []).find((p) => p.id === sel.packageId);
    if (!pkg || !Array.isArray(pkg.items) || pkg.items.length === 0) {
      throw new ApiError(400, 'Selected package is invalid or has no products configured');
    }
    resolvedPackages.push({ pkg, quantity: sel.quantity });
  }

  if (paymentMethod === 'COD' && funnel.checkout?.allowCod === false) {
    throw new ApiError(400, 'Cash on Delivery is disabled for this offer');
  }
  if (paymentMethod === 'SSLCOMMERZ' && funnel.checkout?.allowSslcommerz === false) {
    throw new ApiError(400, 'Online payment is disabled for this offer');
  }

  const uniqueBumpIds = [...new Set(Array.isArray(bumpIds) ? bumpIds : [])];
  const selectedBumps = (funnel.orderBumps || []).filter(
    (b) => b.enabled !== false && uniqueBumpIds.includes(b.id)
  );

  // Fetch all referenced products from database authoritatively
  const productIdsNeeded = [
    ...resolvedPackages.flatMap((rp) => rp.pkg.items.map((it) => String(it.productId))),
    ...selectedBumps.map((b) => String(b.productId)),
  ];
  const dbProducts = await Product.find({
    _id: { $in: [...new Set(productIdsNeeded)] },
    isActive: true,
  });
  const productMap = new Map(dbProducts.map((p) => [String(p._id), p]));

  // Resolve each selected package and distribute its offer price proportionally across its items
  const orderItems = [];
  for (const { pkg, quantity: pkgQty } of resolvedPackages) {
    const resolvedPkgEntries = [];
    let catalogPkgTotal = 0;

    for (const pkgItem of pkg.items) {
      const product = productMap.get(String(pkgItem.productId));
      if (!product) {
        throw new ApiError(400, 'One or more products in this package are no longer available');
      }
      const variant = pkgItem.variantId
        ? product.variants?.find((v) => String(v._id) === String(pkgItem.variantId))
        : null;
      if (pkgItem.variantId && !variant) {
        throw new ApiError(400, `Selected variant for "${product.title}" is unavailable`);
      }

      const catalogUnitPrice = Math.max(
        1,
        Number(variant?.priceOverride ?? product.discountPrice ?? product.basePrice ?? 1)
      );
      const totalQty = Number(pkgItem.quantity || 1) * Number(pkgQty || 1);
      const catalogLine = catalogUnitPrice * totalQty;
      catalogPkgTotal += catalogLine;

      resolvedPkgEntries.push({
        product,
        variant,
        quantity: totalQty,
        catalogUnitPrice,
        catalogLine,
      });
    }

    // Authoritative package price per pack * pkgQty
    const singlePackOffer =
      Number(pkg.offerPrice) > 0
        ? Number(pkg.offerPrice)
        : catalogPkgTotal / Math.max(1, Number(pkgQty || 1));
    const targetPackageTotal = Math.round(singlePackOffer * Number(pkgQty || 1));

    let allocatedPkgTotal = 0;
    resolvedPkgEntries.forEach((entry, idx) => {
      const isLast = idx === resolvedPkgEntries.length - 1;
      let lineTotal;
      if (isLast) {
        lineTotal = Math.max(0, targetPackageTotal - allocatedPkgTotal);
      } else {
        const ratio =
          catalogPkgTotal > 0 ? entry.catalogLine / catalogPkgTotal : 1 / resolvedPkgEntries.length;
        lineTotal = Math.round(targetPackageTotal * ratio);
        allocatedPkgTotal += lineTotal;
      }

      const effectiveUnitPrice = Math.round(lineTotal / Math.max(1, entry.quantity));
      const attrLabel = getVariantLabel(entry.variant);
      const packTag =
        resolvedPkgEntries.length > 1 || Number(pkgQty) > 1
          ? [attrLabel, pkg.name].filter(Boolean).join(' · ')
          : attrLabel;

      orderItems.push({
        product: entry.product._id,
        variantId: entry.variant?._id || null,
        titleSnapshot: entry.product.title,
        skuSnapshot: entry.variant?.sku || entry.product.sku,
        imageSnapshot: getPrimaryImage(entry.product, entry.variant, pkg.imageUrl),
        variantLabel: packTag,
        unitPrice: effectiveUnitPrice,
        quantity: entry.quantity,
        lineTotal,
      });
    });
  }

  // Resolve selected Order Bumps
  for (const bump of selectedBumps) {
    const product = productMap.get(String(bump.productId));
    if (!product) {
      throw new ApiError(400, 'An add-on item is no longer available');
    }
    const variant = bump.variantId
      ? product.variants?.find((v) => String(v._id) === String(bump.variantId))
      : null;
    if (bump.variantId && !variant) {
      throw new ApiError(400, `Selected variant for add-on "${product.title}" is unavailable`);
    }

    const bumpQty = Math.max(1, Number(bump.quantity || 1));
    const fallbackPrice = Number(variant?.priceOverride ?? product.discountPrice ?? product.basePrice ?? 0);
    const bumpTotal =
      Number(bump.offerPrice) >= 0 && bump.offerPrice !== undefined && bump.offerPrice !== null
        ? Number(bump.offerPrice)
        : fallbackPrice * bumpQty;
    const unitPrice = Math.round(bumpTotal / bumpQty);
    const attrLabel = getVariantLabel(variant);

    orderItems.push({
      product: product._id,
      variantId: variant?._id || null,
      titleSnapshot: product.title,
      skuSnapshot: variant?.sku || product.sku,
      imageSnapshot: getPrimaryImage(product, variant, bump.imageUrl),
      variantLabel: [attrLabel, 'Add-On Offer'].filter(Boolean).join(' · '),
      unitPrice,
      quantity: bumpQty,
      lineTotal: bumpTotal,
    });
  }

  const subtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);

  // Coupon evaluation
  let couponDiscountAmount = 0;
  let couponCode = null;
  let couponFreeShipping = false;
  // Smart Bangladesh address -> shipping zone & city resolution (never blindly force Dhaka)
  const detectedAddress = detectShippingZoneFromAddress(
    shippingAddress?.street || '',
    shippingAddress?.city || ''
  );
  const rawCityLower = String(shippingAddress?.city || '').trim().toLowerCase();
  let effectiveShippingZone = rawShippingZone;
  if (!effectiveShippingZone) {
    if (detectedAddress?.zone) {
      effectiveShippingZone = detectedAddress.zone;
    } else if (
      funnel.checkout?.defaultShippingZone === 'DHAKA' ||
      funnel.checkout?.defaultShippingZone === 'OUTSIDE'
    ) {
      effectiveShippingZone = funnel.checkout.defaultShippingZone;
    } else {
      throw new ApiError(400, 'Please select your delivery area (Inside Dhaka or Outside Dhaka)');
    }
  } else if (
    effectiveShippingZone === 'DHAKA' &&
    detectedAddress?.zone === 'OUTSIDE' &&
    (!rawCityLower || rawCityLower === 'dhaka')
  ) {
    // Customer left DHAKA selected but typed a non-Dhaka district in street address (e.g. Comilla)
    effectiveShippingZone = 'OUTSIDE';
  }
  const resolvedCity =
    effectiveShippingZone === 'OUTSIDE'
      ? detectedAddress?.zone === 'OUTSIDE'
        ? detectedAddress.city
        : rawCityLower && rawCityLower !== 'dhaka'
          ? shippingAddress.city.trim()
          : 'Outside Dhaka'
      : detectedAddress?.zone === 'DHAKA'
        ? 'Dhaka'
        : shippingAddress?.city?.trim() || 'Dhaka';

  const [campaignsEnabled, fraudEnabled] = await Promise.all([
    isModuleEnabled('campaigns_coupons'),
    isModuleEnabled('fraud_shield'),
  ]);

  if (campaignsEnabled && bodyCouponCode && funnel.checkout?.allowCoupon !== false) {
    const evalItems = orderItems.map((oi) => ({
      product: productMap.get(String(oi.product)) || oi.product,
      quantity: oi.quantity,
      unitPrice: oi.unitPrice,
      lineTotal: oi.lineTotal,
    }));
    const evaluated = await evaluateCoupon(bodyCouponCode, subtotal, {
      items: evalItems,
      user: req.user || null,
      phone: shippingAddress.phone,
      email: shippingAddress.email,
      paymentMethod,
      deliveryMethod: 'STANDARD',
      city: resolvedCity,
      stage: 'CHECKOUT',
    });
    couponDiscountAmount = evaluated.discountAmount;
    couponCode = evaluated.code;
    couponFreeShipping = Boolean(evaluated.freeShippingUnlocked);
  }

  const discountAmount = Math.min(subtotal, couponDiscountAmount);

  // Funnel shipping calculation
  const freeAbove = Number(funnel.checkout?.freeShippingAbove || 0);
  const qualifiesFree =
    resolvedPackages.some((rp) => Boolean(rp.pkg.freeShipping)) ||
    couponFreeShipping ||
    (freeAbove > 0 && subtotal >= freeAbove);
  const isDhaka = effectiveShippingZone === 'DHAKA';
  const shippingFee = qualifiesFree
    ? 0
    : isDhaka
      ? Number(funnel.checkout?.dhakaShippingFee ?? 70)
      : Number(funnel.checkout?.outsideDhakaShippingFee ?? 120);

  const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

  const clientIp = getClientIp(req);
  const userAgent = String(req.headers['user-agent'] || '').slice(0, 400);
  const fbpCookie = req.cookies?._fbp || '';
  const fbcCookie = req.cookies?._fbc || '';
  const ttpCookie = req.cookies?._ttp || '';
  const fraudCookieId = req.cookies?._sb_did || req.body?.fraudSignals?.cookieId || '';
  const rawAttribution =
    bodyAttribution && typeof bodyAttribution === 'object' ? bodyAttribution : {};

  // Enforce Fraud Detection & velocity rules (Phone / IP / Device / Cookie limits, blocklists, VPN/Incognito)
  const fraudEval = fraudEnabled
    ? await evaluateOrderFraud({
        shippingAddress,
        paymentMethod,
        totalAmount,
        clientIp,
        userAgent,
        fraudSignals: req.body?.fraudSignals || {},
        cookieId: fraudCookieId,
        headers: req.headers,
      })
    : {
        score: 0,
        level: 'LOW',
        status: 'CLEARED',
        reasons: [],
        signals: {},
        hardBlock: false,
        otpRequired: false,
        config: { otpExpiryMinutes: 10 },
      };

  if (fraudEval?.hardBlock) {
    throw new ApiError(
      403,
      fraudEval.blockMessage ||
        'Order blocked by fraud protection. Please try again later or contact support.'
    );
  }

  // Atomic stock deduction across package products + bump products
  await deductStockAtomically(orderItems);

  let order;
  const orderNumber = generateOrderNumber();

  try {
    order = await Order.create({
      orderNumber,
      user: req.user?._id || null,
      items: orderItems,
      shippingAddress: {
        ...shippingAddress,
        city: resolvedCity,
      },
      deliveryMethod: 'STANDARD',
      subtotal,
      shippingFee,
      discountAmount,
      campaignDiscountAmount: 0,
      appliedCampaigns: [],
      totalAmount,
      couponCode,
      paymentMethod,
      paymentStatus: 'PENDING',
      orderStatus: 'PENDING',
      statusHistory: [
        {
          status: 'PENDING',
          note:
            paymentMethod === 'COD'
              ? `Funnel order (${funnel.slug}) placed with Cash on Delivery`
              : `Funnel order (${funnel.slug}) created, awaiting SSLCommerz payment`,
        },
      ],
      notes,
      funnel: {
        funnelId: funnel._id,
        slug: funnel.slug,
        title: funnel.title,
        packageName: resolvedPackages
          .map((rp) => (rp.quantity > 1 ? `${rp.pkg.name} ×${rp.quantity}` : rp.pkg.name))
          .join(' + '),
        bumpCount: selectedBumps.length,
      },
      attribution: {
        utmSource: rawAttribution.utmSource || '',
        utmMedium: rawAttribution.utmMedium || '',
        utmCampaign: rawAttribution.utmCampaign || funnel.slug,
        utmContent: rawAttribution.utmContent || '',
        utmTerm: rawAttribution.utmTerm || '',
        fbclid: rawAttribution.fbclid || '',
        fbc: rawAttribution.fbc || fbcCookie || '',
        fbp: rawAttribution.fbp || fbpCookie || '',
        gclid: rawAttribution.gclid || '',
        ttclid: rawAttribution.ttclid || '',
        ttp: rawAttribution.ttp || ttpCookie || '',
        gaClientId: rawAttribution.gaClientId || '',
        landingPage: rawAttribution.landingPage || `/lp/${funnel.slug}`,
        referrer: rawAttribution.referrer || '',
        checkoutUrl: rawAttribution.checkoutUrl || '',
        clientIp,
        userAgent,
        purchaseEventId: rawAttribution.purchaseEventId || `purchase_${orderNumber}`,
      },
      fraudCheck: fraudEval?.fraudCheck || undefined,
    });

    if (couponCode) {
      await Coupon.updateOne({ code: couponCode }, { $inc: { usedCount: 1 } });
    }

    if (paymentMethod === 'COD') {
      await Payment.create({
        order: order._id,
        user: req.user?._id || null,
        transactionId: `COD-${order.orderNumber}`,
        gateway: 'COD',
        amount: totalAmount,
        status: 'INITIATED',
      });
    }

    await Funnel.updateOne(
      { _id: funnel._id },
      {
        $inc: {
          'analytics.ordersCount': 1,
          'analytics.revenueGenerated': totalAmount,
          'analytics.bumpAcceptedCount': selectedBumps.length,
        },
      }
    );

    // Non-blocking Server-Side CAPI / GA4 MP / TikTok Purchase dispatch
    dispatchOrderPurchaseTracking(order, { baseClientUrl: env.clientUrl }).catch(() => {});
    markAbandonedAsRecovered({
      order,
      recoveryToken: req.body?.recoveryToken || '',
      sessionId: req.body?.checkoutSessionId || '',
    }).catch(() => {});
    publishOrderCreated(order);
    dispatchAutomatedOrderNotifications(order, 'ORDER_PLACED').catch(() => {});
  } catch (err) {
    await restoreStock(orderItems);
    throw err;
  }

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        order,
        orderToken: signOrderAccessToken(order.orderNumber),
        requiresPayment: paymentMethod === 'SSLCOMMERZ',
      },
      'Order placed successfully'
    )
  );
});

/* ─────────────────────────── ADMIN ENDPOINTS ─────────────────────────── */

export const getAdminFunnels = asyncHandler(async (req, res) => {
  const { search = '', status = '', niche = '' } = req.query;
  const query = {};
  if (status) query.status = status;
  if (niche) query.niche = niche;
  if (search) {
    const rx = new RegExp(String(search).trim(), 'i');
    query.$or = [{ title: rx }, { slug: rx }, { templateId: rx }];
  }

  const funnels = await populateFunnelQuery(
    Funnel.find(query).select('-rawHtml -htmlRevisions').sort({ updatedAt: -1 })
  ).lean();

  const summary = funnels.reduce(
    (acc, f) => {
      acc.total += 1;
      if (f.status === 'ACTIVE') acc.active += 1;
      else if (f.status === 'DRAFT') acc.draft += 1;
      else if (f.status === 'PAUSED') acc.paused += 1;
      acc.totalViews += Number(f.analytics?.views || 0);
      acc.totalOrders += Number(f.analytics?.ordersCount || 0);
      acc.totalRevenue += Number(f.analytics?.revenueGenerated || 0);
      return acc;
    },
    {
      total: 0,
      active: 0,
      draft: 0,
      paused: 0,
      totalViews: 0,
      totalOrders: 0,
      totalRevenue: 0,
      conversionRate: 0,
    }
  );
  summary.conversionRate =
    summary.totalViews > 0 ? Number(((summary.totalOrders / summary.totalViews) * 100).toFixed(2)) : 0;

  return res.status(200).json(new ApiResponse(200, { funnels, summary }, 'Funnels fetched'));
});

export const getAdminFunnelById = asyncHandler(async (req, res) => {
  const funnel = await populateFunnelQuery(Funnel.findById(req.params.id)).lean();
  if (!funnel) {
    throw new ApiError(404, 'Funnel not found');
  }
  return res.status(200).json(new ApiResponse(200, { funnel }, 'Funnel fetched'));
});

export const createFunnel = asyncHandler(async (req, res) => {
  const body = { ...req.body };
  if (typeof body.rawHtml === 'string') {
    body.rawHtml = body.rawHtml.trim() ? sanitizeRawHtmlDocument(body.rawHtml) : '';
  }
  body.slug = await buildUniqueSlug(body.slug || body.title);
  body.createdBy = req.user?._id || null;

  const created = await Funnel.create(body);
  const funnel = await populateFunnelQuery(Funnel.findById(created._id)).lean();

  return res.status(201).json(new ApiResponse(201, { funnel }, 'Funnel created successfully'));
});

export const updateFunnel = asyncHandler(async (req, res) => {
  const existing = await Funnel.findById(req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Funnel not found');
  }

  const updates = { ...req.body };
  let htmlRevisionPush = null;
  if (typeof updates.rawHtml === 'string') {
    updates.rawHtml = updates.rawHtml.trim() ? sanitizeRawHtmlDocument(updates.rawHtml) : '';
    if (existing.rawHtml && updates.rawHtml && existing.rawHtml !== updates.rawHtml) {
      htmlRevisionPush = {
        htmlRevisions: {
          $each: [
            {
              savedAt: new Date(),
              savedBy: req.user?.name || 'Admin',
              label: String(req.body?.revisionLabel || 'Auto snapshot').slice(0, 80),
              rawHtml: existing.rawHtml,
            },
          ],
          $slice: -15,
        },
      };
    }
  }
  if (updates.slug !== undefined) {
    updates.slug = await buildUniqueSlug(updates.slug || existing.title, existing._id);
  }

  const updated = await populateFunnelQuery(
    Funnel.findByIdAndUpdate(
      existing._id,
      { $set: updates, ...(htmlRevisionPush ? { $push: htmlRevisionPush } : {}) },
      { returnDocument: 'after', runValidators: true }
    )
  ).lean();

  return res.status(200).json(new ApiResponse(200, { funnel: updated }, 'Funnel updated'));
});

export const updateFunnelStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const updated = await populateFunnelQuery(
    Funnel.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { returnDocument: 'after', runValidators: true }
    )
  ).lean();

  if (!updated) {
    throw new ApiError(404, 'Funnel not found');
  }

  return res.status(200).json(new ApiResponse(200, { funnel: updated }, 'Funnel status updated'));
});

export const duplicateFunnel = asyncHandler(async (req, res) => {
  const source = await Funnel.findById(req.params.id).lean();
  if (!source) {
    throw new ApiError(404, 'Funnel not found');
  }

  const cloneTitle = `${source.title} (Copy)`.slice(0, 160);
  const cloneSlug = await buildUniqueSlug(`${source.slug}-copy`);

  const { _id, createdAt, updatedAt, __v, analytics, htmlRevisions, ...rest } = source;
  const created = await Funnel.create({
    ...rest,
    title: cloneTitle,
    slug: cloneSlug,
    status: 'DRAFT',
    renderMode: source.renderMode === 'raw_html' ? 'raw_html' : 'builder',
    rawHtml: typeof source.rawHtml === 'string' ? source.rawHtml : '',
    htmlRevisions: [],
    analytics: { views: 0, ordersCount: 0, revenueGenerated: 0, bumpAcceptedCount: 0 },
    createdBy: req.user?._id || null,
  });

  const funnel = await populateFunnelQuery(Funnel.findById(created._id)).lean();
  return res.status(201).json(new ApiResponse(201, { funnel }, 'Funnel duplicated'));
});

export const deleteFunnel = asyncHandler(async (req, res) => {
  const deleted = await Funnel.findByIdAndDelete(req.params.id).lean();
  if (!deleted) {
    throw new ApiError(404, 'Funnel not found');
  }

  let cleanup = {
    candidateAssetsCount: 0,
    deletedAssetsCount: 0,
    skippedSharedAssetsCount: 0,
    deletedFormSubmissionsCount: 0,
  };
  try {
    cleanup = await cleanupFunnelAssociatedData(deleted);
  } catch (err) {
    console.error('[deleteFunnel] Failed to clean up associated funnel data:', err);
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      { id: req.params.id, cleanup },
      cleanup.deletedAssetsCount > 0
        ? `Funnel deleted (${cleanup.deletedAssetsCount} associated file${cleanup.deletedAssetsCount === 1 ? '' : 's'} removed)`
        : 'Funnel deleted'
    )
  );
});

const extractAiCloneParams = (req) => {
  const uploadedFiles = [
    ...(Array.isArray(req.files?.screenshots) ? req.files.screenshots : []),
    ...(Array.isArray(req.files?.screenshot) ? req.files.screenshot : []),
    ...(req.file ? [req.file] : []),
  ];
  const screenshotBuffers = uploadedFiles.map((f) => f?.buffer).filter(Boolean);
  const rawMode = String(
    req.body?.mode || (screenshotBuffers.length > 0 ? 'screenshot' : 'url')
  ).toLowerCase();
  const mode = ['url', 'screenshot', 'html'].includes(rawMode) ? rawMode : 'url';

  const rawProvider = String(req.body?.preferredProvider || 'auto').toLowerCase();
  const preferredProvider = ['auto', 'gemini', 'groq'].includes(rawProvider)
    ? rawProvider
    : 'auto';
  const preferredModel = String(req.body?.preferredModel || '').trim();

  const rawOutputMode = String(req.body?.outputMode || 'builder').toLowerCase();
  const outputMode = rawOutputMode === 'raw_html' ? 'raw_html' : 'builder';

  return {
    mode,
    url: String(req.body?.url || '').trim(),
    htmlSource: String(req.body?.htmlSource || '').trim(),
    screenshotBuffers,
    notes: String(req.body?.notes || '').trim(),
    productId: req.body?.productId ? String(req.body.productId).trim() : null,
    targetContext: String(req.body?.targetContext || 'FUNNEL').toUpperCase() === 'PAGE' ? 'PAGE' : 'FUNNEL',
    outputMode,
    preferredProvider,
    preferredModel,
    userId: req.user?._id || null,
  };
};

export const aiCloneFunnel = asyncHandler(async (req, res) => {
  const params = extractAiCloneParams(req);
  const result = await generateFunnelFromReference(params);
  return res
    .status(200)
    .json(new ApiResponse(200, result, 'AI layout generated successfully'));
});

export const startAiCloneFunnelJob = asyncHandler(async (req, res) => {
  const params = extractAiCloneParams(req);
  const job = await startAiCloneJob(params);
  return res
    .status(202)
    .json(new ApiResponse(202, job, 'AI clone job started'));
});

export const getAiCloneFunnelJobStatus = asyncHandler(async (req, res) => {
  const job = await getAiCloneJob(req.params.jobId);
  return res
    .status(200)
    .json(new ApiResponse(200, { job }, 'AI clone job status fetched'));
});

export const aiEditRawHtml = asyncHandler(async (req, res) => {
  const rawProvider = String(req.body?.preferredProvider || 'auto').toLowerCase();
  const preferredProvider = ['auto', 'gemini', 'groq'].includes(rawProvider)
    ? rawProvider
    : 'auto';
  const result = await editRawHtmlWithAi({
    currentHtml: req.body?.currentHtml || '',
    selectedHtml: req.body?.selectedHtml || '',
    selectedHtmls: Array.isArray(req.body?.selectedHtmls) ? req.body.selectedHtmls : [],
    selectedStyleContext: String(req.body?.selectedStyleContext || '').trim(),
    conversationHistory: Array.isArray(req.body?.conversationHistory)
      ? req.body.conversationHistory.slice(-12)
      : [],
    referenceImages: Array.isArray(req.body?.referenceImages)
      ? req.body.referenceImages.slice(0, 4)
      : [],
    referenceUrl: String(req.body?.referenceUrl || '').trim(),
    referenceHtml: String(req.body?.referenceHtml || '').trim().slice(0, 32000),
    instruction: req.body?.instruction || '',
    preferredProvider,
    preferredModel: String(req.body?.preferredModel || '').trim(),
  });
  return res
    .status(200)
    .json(new ApiResponse(200, result, 'HTML updated with AI'));
});
