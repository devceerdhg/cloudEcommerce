import { env } from '../config/env.js';
import { AbandonedCheckout } from '../models/abandonedCheckout.model.js';
import { Cart } from '../models/cart.model.js';
import { Campaign } from '../models/campaign.model.js';
import { Coupon } from '../models/coupon.model.js';
import { Order } from '../models/order.model.js';
import { Payment } from '../models/payment.model.js';
import { Product } from '../models/product.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { evaluateCartAgainstCampaigns } from '../services/campaign.service.js';
import { dispatchOrderPurchaseTracking } from '../services/tracking.service.js';
import { evaluateCoupon } from '../services/coupon.service.js';
import { isModuleEnabled } from '../services/hubLicense.service.js';
import { hasPermission } from '../config/permissions.js';
import { getClientIp } from '../utils/clientIp.js';
import {
  assertManualDiscountWithinLimit,
  buildOrderScopeFilter,
  maskOrderForUser,
  requiredPermissionForOrderStatus,
} from '../utils/rbacPolicy.js';
import {
  extractOrderToken,
  sanitizeOrderForCustomer,
  sanitizePaymentForCustomer,
  signOrderAccessToken,
  verifyOrderAccessToken,
} from '../utils/orderAccessToken.js';
import { diffFields, logActivity } from '../services/audit.service.js';
import {
  computeOrderStockDiff,
  computeShippingFee,
  deductStockAtomically,
  generateOrderNumber,
  restoreStock,
} from '../services/order.service.js';
import { getOrderCreationNote, isOnlinePaymentMethod } from '../services/orderHelpers.service.js';
import { earnPointsForOrder } from '../services/loyalty.service.js';
import {
  publishAllOrdersRead,
  publishOrderCreated,
  publishOrderRead,
  subscribeToOrderEvents,
  subscribeToOrderReadAllEvents,
  subscribeToOrderReadEvents,
} from '../services/orderEvents.service.js';
import { dispatchAutomatedOrderNotifications } from '../services/omnichannel.service.js';
import { markAbandonedAsRecovered } from '../services/abandonedCart.service.js';
import { assignOrderAutomatically } from '../services/staffAssignment.service.js';
import {
  evaluateOrderFraud,
  generateOtpCode,
  getFraudConfig,
  hashOtpCode,
  sendFraudOtpSms,
} from '../services/fraud.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const actorSnapshot = (req) =>
  req?.user
    ? { id: req.user._id, name: req.user.name || '', role: req.user.role || '' }
    : { id: null, name: 'Guest', role: 'GUEST' };

export const createOrder = asyncHandler(async (req, res) => {
  const {
    shippingAddress,
    deliveryMethod = 'STANDARD',
    deliveryArea = null,
    paymentMethod,
    notes = '',
    directItem = null,
    guestItems = null,
    couponCode: bodyCouponCode = null,
    campaignSlug = null,
    attribution: bodyAttribution = null,
    fraudSignals = null,
  } = req.body;

  let sourceItems = [];
  let cart = null;

  if (directItem) {
    const directProd = await Product.findById(directItem.productId);
    if (!directProd || !directProd.isActive) {
      throw new ApiError(404, 'Selected product is no longer available');
    }
    sourceItems = [
      {
        product: directProd,
        variantId: directItem.variantId || null,
        quantity: directItem.quantity || 1,
      },
    ];
  } else if (req.user) {
    cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      throw new ApiError(400, 'Your shopping bag is empty');
    }
    sourceItems = cart.items;
  } else if (Array.isArray(guestItems) && guestItems.length > 0) {
    const prodIds = [...new Set(guestItems.map((g) => g.productId))];
    const prods = await Product.find({ _id: { $in: prodIds }, isActive: true });
    const prodMap = new Map(prods.map((p) => [String(p._id), p]));
    sourceItems = guestItems.map((g) => ({
      product: prodMap.get(String(g.productId)) || null,
      variantId: g.variantId || null,
      quantity: g.quantity || 1,
    }));
  } else {
    throw new ApiError(400, 'Your shopping bag is empty');
  }

  const orderItems = [];

  for (const cartItem of sourceItems) {
    const product = cartItem.product;
    if (!product || !product.isActive) {
      throw new ApiError(400, 'One or more products in your bag are no longer available');
    }

    const variant = cartItem.variantId
      ? product.variants?.find((v) => String(v._id) === String(cartItem.variantId))
      : null;

    if (cartItem.variantId && !variant) {
      throw new ApiError(400, `Selected option for "${product.title}" is unavailable`);
    }

    const unitPrice = variant?.priceOverride ?? product.discountPrice ?? product.basePrice;
    const primaryImage =
      variant?.imageUrl ||
      product.images?.find((img) => img.isPrimary)?.url ||
      product.images?.[0]?.url ||
      '';

    const attrLabel =
      variant?.attributes?.length > 0
        ? variant.attributes.map((a) => `${a.name}: ${a.value}`).join(' · ')
        : [variant?.color, variant?.size, variant?.material].filter(Boolean).join(' · ');

    const unitCostSnapshot = Number(variant?.costPrice ?? product.costPrice ?? 0);

    orderItems.push({
      product: product._id,
      variantId: variant?._id || null,
      titleSnapshot: product.title,
      skuSnapshot: variant?.sku || product.sku,
      imageSnapshot: primaryImage,
      variantLabel: variant ? attrLabel : '',
      unitPrice,
      unitCostSnapshot: unitCostSnapshot > 0 ? unitCostSnapshot : null,
      quantity: cartItem.quantity,
      lineTotal: unitPrice * cartItem.quantity,
    });
  }

  const subtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);

  const evalItems = sourceItems.map((src, idx) => ({
    product: src.product,
    variantId: orderItems[idx].variantId,
    quantity: orderItems[idx].quantity,
    unitPrice: orderItems[idx].unitPrice,
  }));

  const [campaignsEnabled, fraudEnabled] = await Promise.all([
    isModuleEnabled('campaigns_coupons'),
    isModuleEnabled('fraud_shield'),
  ]);

  const campaignEval = campaignsEnabled
    ? await evaluateCartAgainstCampaigns(evalItems, {
        user: req.user || null,
        paymentMethod,
        campaignSlug,
        checkFirstOrder: Boolean(req.user),
      })
    : {
        appliedCampaigns: [],
        campaignDiscountAmount: 0,
        freeShippingUnlocked: false,
        allowCouponStacking: true,
        checkoutBlockers: [],
      };

  if (campaignEval.checkoutBlockers.length > 0) {
    throw new ApiError(
      400,
      campaignEval.checkoutBlockers[0].message,
      campaignEval.checkoutBlockers
    );
  }

  let couponDiscountAmount = 0;
  let couponCode = null;
  let couponFreeShipping = false;
  const activeCoupon = cart?.couponCode || bodyCouponCode;
  if (campaignsEnabled && !directItem && activeCoupon) {
    if (campaignEval.campaignDiscountAmount > 0 && campaignEval.allowCouponStacking === false) {
      throw new ApiError(
        400,
        'Coupon codes cannot be combined with the active campaign discount'
      );
    }
    const evaluated = await evaluateCoupon(activeCoupon, subtotal, {
      items: evalItems,
      user: req.user || null,
      phone: shippingAddress.phone,
      email: shippingAddress.email,
      paymentMethod,
      deliveryMethod,
      city: shippingAddress.city,
      campaignDiscountAmount: campaignEval.campaignDiscountAmount || 0,
      stage: 'CHECKOUT',
    });
    couponDiscountAmount = evaluated.discountAmount;
    couponCode = evaluated.code;
    couponFreeShipping = Boolean(evaluated.freeShippingUnlocked);
  }

  const campaignDiscountAmount = campaignEval.campaignDiscountAmount || 0;
  const discountAmount = Math.min(subtotal, couponDiscountAmount + campaignDiscountAmount);

  const storeCfg = await StoreConfig.findOne({ key: 'default' }).lean();
  const baseShippingFee = computeShippingFee(
    subtotal,
    shippingAddress.city,
    deliveryMethod,
    storeCfg?.deliveryMethods || null,
    deliveryArea
  );
  const shippingFee =
    campaignEval.freeShippingUnlocked || couponFreeShipping ? 0 : baseShippingFee;
  const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

  const clientIp = getClientIp(req);
  const userAgent = String(req.headers['user-agent'] || '').slice(0, 400);
  const fbpCookie = req.cookies?._fbp || '';
  const fbcCookie = req.cookies?._fbc || '';
  const ttpCookie = req.cookies?._ttp || '';
  const rawAttribution = bodyAttribution && typeof bodyAttribution === 'object' ? bodyAttribution : {};

  // Evaluate fraud rules BEFORE deducting inventory to prevent hard-blocked stock drainage DoS
  const fraudEval = fraudEnabled
    ? await evaluateOrderFraud({
        shippingAddress,
        paymentMethod,
        totalAmount,
        clientIp,
        userAgent,
        headers: req.headers,
        cookieId: req.cookies?.sb_cid || fraudSignals?.cookieId || '',
        fraudSignals: fraudSignals && typeof fraudSignals === 'object' ? fraudSignals : {},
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

  if (fraudEval.hardBlock) {
    throw new ApiError(403, fraudEval.blockMessage || 'Your order could not be processed due to security restrictions.');
  }

  // Atomically deduct stock (rolls back automatically if any item lacks stock)
  await deductStockAtomically(orderItems);

  let order;
  const orderNumber = generateOrderNumber();

  const otpCode = fraudEval.otpRequired ? generateOtpCode() : '';
  const otpNow = new Date();
  const otpExpiresAt = fraudEval.otpRequired
    ? new Date(otpNow.getTime() + fraudEval.config.otpExpiryMinutes * 60 * 1000)
    : null;

  try {
    order = await Order.create({
      orderNumber,
      user: req.user?._id || null,
      items: orderItems,
      shippingAddress,
      deliveryMethod,
      subtotal,
      shippingFee,
      discountAmount,
      campaignDiscountAmount,
      appliedCampaigns: campaignEval.appliedCampaigns.map((c) => ({
        campaignId: c.campaignId,
        title: c.title,
        campaignType: c.campaignType,
        discountAmount: c.discountAmount,
      })),
      totalAmount,
      couponCode,
      paymentMethod,
      paymentStatus: 'PENDING',
      orderStatus: 'PENDING',
      statusHistory: [
        {
          status: 'PENDING',
          note: getOrderCreationNote({ otpRequired: false, paymentMethod }),
          by: actorSnapshot(req),
        },
      ],
      notes,
      attribution: {
        utmSource: rawAttribution.utmSource || '',
        utmMedium: rawAttribution.utmMedium || '',
        utmCampaign: rawAttribution.utmCampaign || campaignSlug || '',
        utmContent: rawAttribution.utmContent || '',
        utmTerm: rawAttribution.utmTerm || '',
        fbclid: rawAttribution.fbclid || '',
        fbc: rawAttribution.fbc || fbcCookie || '',
        fbp: rawAttribution.fbp || fbpCookie || '',
        gclid: rawAttribution.gclid || '',
        ttclid: rawAttribution.ttclid || '',
        ttp: rawAttribution.ttp || ttpCookie || '',
        gaClientId: rawAttribution.gaClientId || '',
        landingPage: rawAttribution.landingPage || '',
        referrer: rawAttribution.referrer || '',
        checkoutUrl: rawAttribution.checkoutUrl || '',
        clientIp,
        userAgent,
        purchaseEventId: rawAttribution.purchaseEventId || `purchase_${orderNumber}`,
      },
      fraudCheck: {
        score: fraudEval.score,
        level: fraudEval.level,
        status: fraudEval.status,
        reasons: fraudEval.reasons,
        signals: fraudEval.signals,
        otpRequired: fraudEval.otpRequired,
        otpVerified: false,
        otpCodeHash: otpCode ? hashOtpCode(otpCode) : '',
        otpExpiresAt,
        otpAttempts: 0,
        otpSentAt: fraudEval.otpRequired ? otpNow : null,
        otpDeliveryStatus: '',
      },
    });

    if (couponCode) {
      await Coupon.updateOne({ code: couponCode }, { $inc: { usedCount: 1 } });
    }

    if (campaignEval.appliedCampaigns.length > 0) {
      await Promise.all(
        campaignEval.appliedCampaigns.map((c) =>
          Campaign.updateOne(
            { _id: c.campaignId },
            {
              $inc: {
                'rules.usedCount': 1,
                'analytics.ordersCount': 1,
                'analytics.revenueGenerated': totalAmount,
              },
            }
          )
        )
      );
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

    if (cart) {
      cart.items = [];
      cart.couponCode = null;
      await cart.save();
    }

    if (fraudEval.otpRequired && otpCode) {
      const smsResult = await sendFraudOtpSms(order, otpCode, fraudEval.config.otpExpiryMinutes).catch((e) => ({
        status: 'FAILED',
        errorMessage: e?.message || 'SMS failed',
      }));
      order.fraudCheck.otpDeliveryStatus = smsResult?.status || 'FAILED';
      await Order.updateOne(
        { _id: order._id },
        { $set: { 'fraudCheck.otpDeliveryStatus': order.fraudCheck.otpDeliveryStatus } }
      );
    } else {
      // Non-blocking Server-Side CAPI / GA4 MP / TikTok Events API Purchase dispatch
      dispatchOrderPurchaseTracking(order, { baseClientUrl: env.clientUrl }).catch(() => {});
      dispatchAutomatedOrderNotifications(order, 'ORDER_PLACED').catch(() => {});
    }
    assignOrderAutomatically(order).catch(() => {});
    publishOrderCreated(order);
    markAbandonedAsRecovered({
      order,
      recoveryToken: req.body?.recoveryToken || '',
      sessionId: req.body?.checkoutSessionId || '',
    }).catch(() => {});

    logActivity(req, {
      action: 'order.created',
      category: 'order',
      entityType: 'order',
      entityId: order._id,
      entityLabel: order.orderNumber,
      summary: `Order ${order.orderNumber} placed (${order.paymentMethod}, ৳${order.totalAmount})${
        fraudEval.otpRequired ? ` [Fraud Score ${fraudEval.score} - OTP Required]` : ''
      }`,
      meta: {
        itemCount: order.items.length,
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        fraudScore: fraudEval.score,
        otpRequired: fraudEval.otpRequired,
      },
    });
  } catch (err) {
    await restoreStock(orderItems);
    throw err;
  }

  const safeOrder = order.toObject ? order.toObject() : { ...order };
  if (safeOrder.fraudCheck) {
    delete safeOrder.fraudCheck.otpCodeHash;
  }

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        order: safeOrder,
        orderToken: signOrderAccessToken(order.orderNumber),
        requiresPayment: !fraudEval.otpRequired && isOnlinePaymentMethod(paymentMethod),
        otpRequired: Boolean(fraudEval.otpRequired),
      },
      fraudEval.otpRequired ? 'OTP verification required to confirm order' : 'Order placed successfully'
    )
  );
});

function assertFraudOtpOrderAccess(req, order) {
  const isStaff = Boolean(req.user && hasPermission(req.user, 'orders.view'));
  const isOwner = Boolean(order.user && req.user && String(order.user) === String(req.user._id));
  const hasValidToken = verifyOrderAccessToken(order.orderNumber, extractOrderToken(req));
  if (!isStaff && !isOwner && !hasValidToken) {
    throw new ApiError(403, 'Not authorized to verify this order');
  }
}

export const createAdminOrder = asyncHandler(async (req, res) => {
  const {
    shippingAddress,
    items = [],
    deliveryMethod = 'STANDARD',
    deliveryArea = null,
    shippingFee: manualShippingFee,
    discountAmount = 0,
    paymentMethod = 'COD',
    paymentStatus = 'PENDING',
    orderStatus = 'CONFIRMED',
    notes = '',
    adminNotes = '',
    deductStock = true,
    notifyCustomer = false,
    abandonedCheckoutId = null,
  } = req.body;

  const mergedEntries = new Map();
  for (const rawItem of items) {
    const normalizedVariantId = rawItem.variantId ? String(rawItem.variantId) : null;
    const key = `${String(rawItem.productId)}::${normalizedVariantId || 'SIMPLE'}`;
    const existing = mergedEntries.get(key);
    if (existing) {
      existing.quantity += Number(rawItem.quantity || 1);
      if (rawItem.unitPrice !== undefined) {
        existing.unitPrice = Number(rawItem.unitPrice);
      }
    } else {
      mergedEntries.set(key, {
        productId: String(rawItem.productId),
        variantId: normalizedVariantId,
        quantity: Math.max(1, Number(rawItem.quantity || 1)),
        unitPrice: rawItem.unitPrice !== undefined ? Number(rawItem.unitPrice) : undefined,
      });
    }
  }

  const productIds = [...new Set([...mergedEntries.values()].map((e) => e.productId))];
  const products = await Product.find({ _id: { $in: productIds } }).lean();
  const prodMap = new Map(products.map((p) => [String(p._id), p]));

  const orderItems = [];
  const stockItems = [];
  let subtotal = 0;

  for (const entry of mergedEntries.values()) {
    const product = prodMap.get(entry.productId);
    if (!product) {
      throw new ApiError(404, 'One of the selected products was not found');
    }

    let variant = null;
    if (entry.variantId) {
      variant = (product.variants || []).find((v) => String(v._id) === entry.variantId) || null;
      if (!variant) {
        throw new ApiError(400, `Selected variant not found for ${product.title}`);
      }
    }

    const basePrice = Number(product.basePrice ?? 0);
    const defaultPrice =
      variant?.priceOverride !== null && variant?.priceOverride !== undefined
        ? Number(variant.priceOverride)
        : product.discountPrice && Number(product.discountPrice) > 0 && Number(product.discountPrice) < basePrice
          ? Number(product.discountPrice)
          : basePrice;

    const unitPrice = Math.max(
      0,
      entry.unitPrice !== undefined ? Number(entry.unitPrice) : defaultPrice
    );
    const quantity = Math.max(1, Number(entry.quantity || 1));
    const lineTotal = unitPrice * quantity;
    subtotal += lineTotal;

    const primaryImg =
      variant?.imageUrl ||
      (Array.isArray(product.images)
        ? (product.images.find((img) => img?.isPrimary && img?.url) || product.images.find((img) => img?.url))?.url || ''
        : '');

    const variantLabel = variant
      ? variant.attributes?.length > 0
        ? variant.attributes.map((a) => `${a.name}: ${a.value}`).join(' · ')
        : [variant.color, variant.size, variant.material].filter(Boolean).join(' · ') || variant.sku || ''
      : '';

    orderItems.push({
      product: product._id,
      variantId: variant ? variant._id : null,
      titleSnapshot: product.title,
      skuSnapshot: variant?.sku || product.sku || '',
      imageSnapshot: primaryImg,
      variantLabel,
      unitPrice,
      unitCostSnapshot: product.costPrice !== undefined && product.costPrice !== null ? Number(product.costPrice) : null,
      quantity,
      lineTotal,
    });

    if (deductStock) {
      stockItems.push({
        product: product._id,
        variantId: variant ? variant._id : null,
        quantity,
        allowBackorder: true,
      });
    }
  }

  const storeConfig = await StoreConfig.findOne({ key: 'default' }).select('shippingSettings').lean();
  const computedShipping = computeShippingFee(
    subtotal,
    deliveryMethod,
    storeConfig?.shippingSettings || {},
    deliveryArea,
    shippingAddress?.city || ''
  );
  const shippingFee =
    manualShippingFee !== undefined && manualShippingFee !== null
      ? Math.max(0, Number(manualShippingFee))
      : computedShipping;

  const cleanDiscount = Math.max(0, Number(discountAmount || 0));
  if (cleanDiscount > 0) {
    assertManualDiscountWithinLimit(req.user, {
      discountAmount: cleanDiscount,
      subtotal,
      shippingOverriddenToFree: manualShippingFee !== undefined && Number(manualShippingFee) === 0 && computedShipping > 0,
    });
  }

  const totalAmount = Math.max(0, Math.round((subtotal + shippingFee - cleanDiscount) * 100) / 100);

  let stockDeducted = false;
  if (deductStock && stockItems.length > 0) {
    try {
      await deductStockAtomically(stockItems);
      stockDeducted = true;
    } catch {
      // Allow manual admin order even if stock is low/zero when explicitly creating from admin
      stockDeducted = false;
    }
  }

  const orderNumber = generateOrderNumber();
  const initialStatus = String(orderStatus || 'CONFIRMED').toUpperCase();
  const now = new Date();

  let order;
  try {
    order = await Order.create({
      orderNumber,
      user: null,
      items: orderItems,
      shippingAddress: {
        fullName: shippingAddress.fullName,
        phone: shippingAddress.phone,
        additionalPhone: shippingAddress.additionalPhone || '',
        email: shippingAddress.email || '',
        street: shippingAddress.street,
        city: shippingAddress.city || '',
        postalCode: shippingAddress.postalCode || '',
        country: shippingAddress.country || 'Bangladesh',
      },
      deliveryMethod,
      subtotal,
      shippingFee,
      discountAmount: cleanDiscount,
      totalAmount,
      paymentMethod,
      paymentStatus,
      orderStatus: initialStatus,
      deliveredAt: initialStatus === 'DELIVERED' ? now : null,
      notes: notes || '',
      adminNotes: adminNotes || '',
      isReadByAdmin: true,
      readAt: now,
      readBy: req.user?._id || null,
      assignedTo: req.user?._id || null,
      statusHistory: [
        {
          status: initialStatus,
          note: abandonedCheckoutId
            ? 'Manual order recovered from Abandoned Checkout'
            : 'Manual order created from Admin panel',
          by: actorSnapshot(req),
          updatedAt: now,
        },
      ],
      source: 'ADMIN_MANUAL',
      attribution: {
        utmSource: 'admin',
        utmMedium: 'manual',
        landingPage: '/admin/orders',
      },
    });
  } catch (err) {
    if (stockDeducted) {
      await restoreStock(stockItems).catch(() => {});
    }
    throw err;
  }

  const payment = await Payment.create({
    order: order._id,
    user: null,
    method: paymentMethod,
    amount: totalAmount,
    status: paymentStatus,
    transactionId: `MANUAL-${order.orderNumber}`,
    paidAt: paymentStatus === 'PAID' ? now : null,
  });

  if (abandonedCheckoutId) {
    await AbandonedCheckout.findByIdAndUpdate(abandonedCheckoutId, {
      $set: {
        status: 'RECOVERED',
        recoveredOrderId: order._id,
        recoveredOrderNumber: order.orderNumber,
        recoveredAt: now,
        nextReminderAt: null,
      },
    }).catch(() => {});
  }

  publishOrderCreated(order.toObject());

  if (notifyCustomer) {
    dispatchAutomatedOrderNotifications(order.toObject(), 'ORDER_PLACED').catch(() => {});
  }

  await logActivity(req, {
    action: 'ORDER_CREATE_MANUAL',
    entityType: 'ORDER',
    entityId: order._id,
    entityLabel: order.orderNumber,
    summary: `Manual order ${order.orderNumber} created by ${req.user?.name || 'Admin'} (${paymentMethod}, ৳${totalAmount})`,
  }).catch(() => {});

  return res.status(201).json(
    new ApiResponse(201, { order, payment }, 'Manual order created successfully')
  );
});

export const verifyOrderFraudOtp = asyncHandler(async (req, res) => {
  const { orderNumber } = req.params;
  const { otp } = req.body;

  const order = await Order.findOne({ orderNumber }).select('+fraudCheck.otpCodeHash');
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }
  assertFraudOtpOrderAccess(req, order);

  if (!order.fraudCheck?.otpRequired) {
    return res.status(200).json(
      new ApiResponse(
        200,
        { order: sanitizeOrderForCustomer(order), verified: true, requiresPayment: isOnlinePaymentMethod(order.paymentMethod) },
        'Order already cleared'
      )
    );
  }

  if (order.fraudCheck.status === 'BLOCKED') {
    throw new ApiError(403, 'This order has been blocked due to high fraud risk');
  }

  if (order.fraudCheck.otpVerified) {
    return res.status(200).json(
      new ApiResponse(
        200,
        { order: sanitizeOrderForCustomer(order), verified: true, requiresPayment: isOnlinePaymentMethod(order.paymentMethod) },
        'OTP already verified'
      )
    );
  }

  if ((order.fraudCheck.otpAttempts || 0) >= 5) {
    throw new ApiError(429, 'Too many failed OTP attempts. Our team will verify your order manually.');
  }

  if (!order.fraudCheck.otpExpiresAt || new Date(order.fraudCheck.otpExpiresAt) < new Date()) {
    throw new ApiError(400, 'OTP has expired. Please request a new OTP.');
  }

  const submittedHash = hashOtpCode(otp);
  if (submittedHash !== order.fraudCheck.otpCodeHash) {
    order.fraudCheck.otpAttempts = (order.fraudCheck.otpAttempts || 0) + 1;
    await order.save();
    throw new ApiError(400, 'Invalid OTP code. Please check and try again.');
  }

  order.fraudCheck.otpVerified = true;
  order.fraudCheck.status = 'CLEARED';
  order.fraudCheck.otpVerifiedAt = new Date();
  order.fraudCheck.otpCodeHash = '';
  order.statusHistory.push({
    status: order.orderStatus,
    note: 'Customer verified mobile number via Fraud OTP',
    by: actorSnapshot(req),
  });
  await order.save();

  // Dispatch Server-Side CAPI / GA4 MP / TikTok Events API Purchase ONLY after OTP verification
  dispatchOrderPurchaseTracking(order, { baseClientUrl: env.clientUrl }).catch(() => {});
  dispatchAutomatedOrderNotifications(order, 'ORDER_PLACED').catch(() => {});

  logActivity(req, {
    action: 'order.fraud_otp_verified',
    category: 'order',
    entityType: 'order',
    entityId: order._id,
    entityLabel: order.orderNumber,
    summary: `Customer verified Fraud OTP for ${order.orderNumber} (Score ${order.fraudCheck.score})`,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        order: sanitizeOrderForCustomer(order),
        verified: true,
        requiresPayment: isOnlinePaymentMethod(order.paymentMethod),
      },
      'OTP verified and order confirmed'
    )
  );
});

export const resendOrderFraudOtp = asyncHandler(async (req, res) => {
  const { orderNumber } = req.params;
  const order = await Order.findOne({ orderNumber }).select('+fraudCheck.otpCodeHash');
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }
  assertFraudOtpOrderAccess(req, order);

  if (!order.fraudCheck?.otpRequired || order.fraudCheck.otpVerified) {
    throw new ApiError(400, 'OTP verification is not pending for this order');
  }
  if (order.fraudCheck.status === 'BLOCKED') {
    throw new ApiError(403, 'This order has been blocked');
  }
  if ((order.fraudCheck.otpAttempts || 0) >= 5) {
    throw new ApiError(429, 'Too many incorrect OTP attempts. Our team will verify your order manually.');
  }

  const resendCount = Number(order.fraudCheck.otpResendCount || 0);
  if (resendCount >= 3) {
    throw new ApiError(429, 'Maximum OTP resend limit (3) reached for this order. Please contact support.');
  }

  const lastSent = order.fraudCheck.otpSentAt ? new Date(order.fraudCheck.otpSentAt).getTime() : 0;
  const cooldownMs = 45 * 1000;
  if (Date.now() - lastSent < cooldownMs) {
    const waitSec = Math.ceil((cooldownMs - (Date.now() - lastSent)) / 1000);
    throw new ApiError(429, `Please wait ${waitSec}s before requesting another OTP`);
  }

  const config = await getFraudConfig();
  const otpCode = generateOtpCode();
  const now = new Date();
  order.fraudCheck.otpCodeHash = hashOtpCode(otpCode);
  order.fraudCheck.otpExpiresAt = new Date(now.getTime() + config.otpExpiryMinutes * 60 * 1000);
  order.fraudCheck.otpResendCount = resendCount + 1;
  order.fraudCheck.otpSentAt = now;

  const smsResult = await sendFraudOtpSms(order, otpCode, config.otpExpiryMinutes).catch((e) => ({
    status: 'FAILED',
    errorMessage: e?.message || 'SMS failed',
  }));
  order.fraudCheck.otpDeliveryStatus = smsResult?.status || 'FAILED';
  await order.save();

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        otpDeliveryStatus: order.fraudCheck.otpDeliveryStatus,
        sent: order.fraudCheck.otpDeliveryStatus === 'SENT',
      },
      order.fraudCheck.otpDeliveryStatus === 'SENT'
        ? 'A new OTP has been sent to your mobile number'
        : smsResult?.errorMessage || 'Could not send SMS OTP'
    )
  );
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find({ user: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments({ user: req.user._id }),
  ]);

  const safeOrders = orders.map((o) => sanitizeOrderForCustomer(o));

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        orders: safeOrders,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      },
      'Orders fetched'
    )
  );
});

export const getOrderByNumber = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderNumber: req.params.orderNumber }).lean();
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const isStaff = Boolean(req.user && hasPermission(req.user, 'orders.view'));
  const isOwner = Boolean(req.user && order.user && String(order.user) === String(req.user._id));
  const hasValidToken = verifyOrderAccessToken(order.orderNumber, extractOrderToken(req));
  if (!isStaff && !isOwner && !hasValidToken) {
    throw new ApiError(403, 'You are not authorized to view this order');
  }

  const payment = await Payment.findOne({ order: order._id }).sort({ createdAt: -1 }).lean();
  if (isStaff) {
    return res.status(200).json(new ApiResponse(200, { order: maskOrderForUser(order, req.user), payment }, 'Order fetched'));
  }
  return res.status(200).json(
    new ApiResponse(
      200,
      { order: sanitizeOrderForCustomer(order), payment: sanitizePaymentForCustomer(payment) },
      'Order fetched'
    )
  );
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const isOwner = String(order.user) === String(req.user._id);
  if (!isOwner && !hasPermission(req.user, 'orders.status_cancel')) {
    throw new ApiError(403, 'Not authorized to cancel this order');
  }

  if (!hasPermission(req.user, 'orders.status_cancel') && order.paymentStatus === 'PAID') {
    throw new ApiError(
      400,
      'Paid orders cannot be self-cancelled online. Please contact our support team for cancellation and refund.'
    );
  }

  if (!['PENDING', 'CONFIRMED'].includes(order.orderStatus)) {
    throw new ApiError(400, `Order cannot be cancelled once it is ${order.orderStatus}`);
  }

  const prevStatus = order.orderStatus;
  order.orderStatus = 'CANCELLED';
  order.statusHistory.push({
    status: 'CANCELLED',
    note: isOwner ? 'Cancelled by customer' : `Cancelled by ${req.user.name}`,
    by: actorSnapshot(req),
  });
  await order.save();

  if (prevStatus !== 'CANCELLED') {
    dispatchAutomatedOrderNotifications(order, 'ORDER_CANCELLED').catch(() => {});
  }
  await restoreStock(order.items);

  await logActivity(req, {
    action: 'order.cancelled',
    category: 'order',
    entityType: 'order',
    entityId: order._id,
    entityLabel: order.orderNumber,
    summary: `Order ${order.orderNumber} cancelled by ${isOwner ? 'customer' : req.user.name}`,
    changes: [{ field: 'orderStatus', label: 'Order Status', from: prevStatus, to: 'CANCELLED' }],
  });

  const safeOrder = hasPermission(req.user, 'orders.view')
    ? maskOrderForUser(order, req.user)
    : sanitizeOrderForCustomer(order);
  return res.status(200).json(new ApiResponse(200, { order: safeOrder }, 'Order cancelled'));
});

export const getAllOrders = asyncHandler(async (req, res) => {
  const {
    status,
    paymentStatus,
    paymentMethod,
    dateFrom,
    dateTo,
    sort = 'newest',
    sortBy,
    sortDir,
    q,
    page = 1,
    limit = 15,
  } = req.query;
  const filter = {};
  const scopeFilter = buildOrderScopeFilter(req.user);
  if (scopeFilter) {
    filter.$and = [scopeFilter];
  }
  if (status) filter.orderStatus = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (paymentMethod) filter.paymentMethod = paymentMethod;
  if (dateFrom || dateTo) {
    const range = {};
    if (dateFrom) {
      const fromDt = new Date(dateFrom);
      if (!Number.isNaN(fromDt.getTime())) range.$gte = fromDt;
    }
    if (dateTo) {
      const toStr = String(dateTo).trim();
      const toDt = new Date(toStr);
      if (!Number.isNaN(toDt.getTime())) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(toStr)) {
          toDt.setHours(23, 59, 59, 999);
        }
        range.$lte = toDt;
      }
    }
    if (Object.keys(range).length > 0) filter.createdAt = range;
  }
  if (q && q.trim()) {
    const safeRegex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { orderNumber: safeRegex },
      { 'shippingAddress.fullName': safeRegex },
      { 'shippingAddress.phone': safeRegex },
      { 'shippingAddress.additionalPhone': safeRegex },
      { 'shippingAddress.email': safeRegex },
      { 'shippingAddress.city': safeRegex },
      { notes: safeRegex },
      { adminNotes: safeRegex },
    ];
  }

  const SORT_FIELD_MAP = {
    orderNumber: 'orderNumber',
    createdAt: 'createdAt',
    customer: 'shippingAddress.fullName',
    phone: 'shippingAddress.phone',
    city: 'shippingAddress.city',
    subtotal: 'subtotal',
    courier: 'tracking.courierName',
    settlement: 'tracking.settlementStatus',
    paymentMethod: 'paymentMethod',
    paymentStatus: 'paymentStatus',
    orderStatus: 'orderStatus',
    totalAmount: 'totalAmount',
  };

  const SORT_MAP = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    amount_desc: { totalAmount: -1 },
    amount_asc: { totalAmount: 1 },
  };

  const sortOrder =
    sortBy && SORT_FIELD_MAP[sortBy]
      ? { [SORT_FIELD_MAP[sortBy]]: sortDir === 'asc' ? 1 : -1, _id: -1 }
      : SORT_MAP[sort] || SORT_MAP.newest;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(200, Math.max(1, Number(limit) || 15));

  // Build stats filter from all active universal filters (excluding orderStatus
  // so status KPI pills stay meaningful while reacting to payment, date & search filters).
  const { orderStatus: _ignoredStatus, ...statsFilter } = filter;

  const [orders, total, statsAgg] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email phone')
      .sort(sortOrder)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Order.countDocuments(filter),
    Order.aggregate([
      ...(Object.keys(statsFilter).length > 0 ? [{ $match: statsFilter }] : []),
      {
        $group: {
          _id: '$orderStatus',
          count: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
    ]),
  ]);

  let totalCount = 0;
  let pendingCount = 0;
  let inTransitCount = 0;
  let deliveredCount = 0;
  let deliveredRevenue = 0;
  let cancelledCount = 0;

  for (const row of statsAgg) {
    const c = Number(row.count || 0);
    totalCount += c;
    if (row._id === 'PENDING') {
      pendingCount += c;
    } else if (row._id === 'CONFIRMED' || row._id === 'PROCESSING' || row._id === 'SHIPPED') {
      inTransitCount += c;
    } else if (row._id === 'DELIVERED') {
      deliveredCount += c;
      deliveredRevenue += Number(row.revenue || 0);
    } else if (row._id === 'CANCELLED') {
      cancelledCount += c;
    }
  }

  const maskedOrders = orders.map((o) => maskOrderForUser(o, req.user));

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        orders: maskedOrders,
        stats: {
          totalCount,
          pendingCount,
          inTransitCount,
          deliveredCount,
          deliveredRevenue,
          cancelledCount,
        },
        pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
      },
      'All orders fetched'
    )
  );
});

const CORE_ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const orderStatus = String(req.body.orderStatus || '').trim().toUpperCase();
  const note = req.body.note || '';
  const neededStatusPerm = requiredPermissionForOrderStatus(orderStatus);
  if (!hasPermission(req.user, neededStatusPerm)) {
    throw new ApiError(403, `You do not have permission to change order status to ${orderStatus}.`);
  }
  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.orderStatus === 'CANCELLED') {
    throw new ApiError(400, 'Cancelled orders cannot change status');
  }

  const storeCfg = await StoreConfig.findOne({ key: 'default' }).select('orderStatuses').lean();
  const configuredStatuses = Array.isArray(storeCfg?.orderStatuses) ? storeCfg.orderStatuses : [];
  const statusMeta = configuredStatuses.find(
    (s) => String(s?.key || '').trim().toUpperCase() === orderStatus
  );

  if (!CORE_ORDER_STATUSES.includes(orderStatus) && !statusMeta) {
    throw new ApiError(400, `Unknown order status: ${orderStatus}`);
  }

  const behavior = statusMeta?.behavior || {};
  const shouldMarkCodPaid =
    behavior.markCodPaid !== undefined ? Boolean(behavior.markCodPaid) : orderStatus === 'DELIVERED';
  const shouldRestock =
    behavior.restockOnEnter !== undefined ? Boolean(behavior.restockOnEnter) : orderStatus === 'CANCELLED';
  const shouldAwardPoints =
    behavior.awardPoints !== undefined ? Boolean(behavior.awardPoints) : orderStatus === 'DELIVERED';

  const prevStatus = order.orderStatus;
  const prevPayStatus = order.paymentStatus;

  order.orderStatus = orderStatus;
  if (orderStatus === 'DELIVERED' && !order.deliveredAt) {
    order.deliveredAt = new Date();
  }
  if (orderStatus === 'RETURNED' && !order.returnedAt) {
    order.returnedAt = new Date();
  }
  if (shouldMarkCodPaid && order.paymentMethod === 'COD') {
    order.paymentStatus = 'PAID';
  }
  if (shouldRestock && prevStatus !== orderStatus) {
    await restoreStock(order.items);
  }

  order.statusHistory.push({
    status: orderStatus,
    note: note || `Status updated to ${statusMeta?.label || orderStatus}`,
    by: actorSnapshot(req),
  });

  await order.save();

  if (shouldAwardPoints && order.user) {
    earnPointsForOrder({
      userId: order.user,
      orderNumber: order.orderNumber,
      orderTotal: order.totalAmount,
      createdBy: req.user?._id || null,
    }).catch(() => {});
  }

  if (
    orderStatus !== prevStatus &&
    ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'].includes(orderStatus)
  ) {
    dispatchAutomatedOrderNotifications(order, `ORDER_${orderStatus}`).catch(() => {});
  }

  const changes = diffFields(
    { orderStatus: prevStatus, paymentStatus: prevPayStatus },
    { orderStatus: order.orderStatus, paymentStatus: order.paymentStatus },
    [
      ['orderStatus', 'Order Status'],
      ['paymentStatus', 'Payment Status'],
    ]
  );

  await logActivity(req, {
    action: 'order.status_changed',
    category: 'order',
    entityType: 'order',
    entityId: order._id,
    entityLabel: order.orderNumber,
    summary: `Changed order ${order.orderNumber} status: ${prevStatus} → ${orderStatus}${note ? ` (${note})` : ''}`,
    changes,
    meta: note ? { note } : undefined,
  });

  return res.status(200).json(new ApiResponse(200, { order }, 'Order status updated'));
});

export const updateOrderDetails = asyncHandler(async (req, res) => {
  const { paymentStatus, notes, adminNotes, tracking, shippingAddress } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const before = order.toObject();

  if (paymentStatus !== undefined && paymentStatus !== order.paymentStatus) {
    if (!hasPermission(req.user, 'orders.payment_status')) {
      throw new ApiError(403, 'You do not have permission to update payment status.');
    }
    order.paymentStatus = paymentStatus;
  }
  if (notes !== undefined && notes !== order.notes) {
    if (!hasPermission(req.user, 'orders.notes_manage')) {
      throw new ApiError(403, 'You do not have permission to update order notes.');
    }
    order.notes = notes;
  }
  if (adminNotes !== undefined && adminNotes !== order.adminNotes) {
    if (!hasPermission(req.user, 'orders.notes_manage')) {
      throw new ApiError(403, 'You do not have permission to update admin notes.');
    }
    order.adminNotes = adminNotes;
  }
  if (tracking) {
    order.tracking = {
      ...(order.tracking?.toObject?.() || order.tracking || {}),
      ...tracking,
      courierName: tracking.courierName ?? order.tracking?.courierName ?? '',
      trackingNumber: tracking.trackingNumber ?? order.tracking?.trackingNumber ?? '',
      trackingUrl: tracking.trackingUrl ?? order.tracking?.trackingUrl ?? '',
    };
  }
  if (shippingAddress) {
    if (!hasPermission(req.user, 'orders.edit_customer')) {
      throw new ApiError(403, 'You do not have permission to edit customer shipping address.');
    }
    const existingAddr = order.shippingAddress?.toObject?.() || order.shippingAddress || {};
    order.shippingAddress = {
      ...existingAddr,
      ...shippingAddress,
    };
  }

  await order.save();

  const changes = diffFields(before, order.toObject(), [
    ['paymentStatus', 'Payment Status'],
    ['notes', 'Customer Note'],
    ['adminNotes', 'Admin Note'],
    ['tracking.courierName', 'Courier'],
    ['tracking.trackingNumber', 'Tracking #'],
    ['tracking.trackingUrl', 'Tracking URL'],
    ['shippingAddress.fullName', 'Recipient Name'],
    ['shippingAddress.phone', 'Primary Phone'],
    ['shippingAddress.additionalPhone', 'Additional Phone'],
    ['shippingAddress.email', 'Email'],
    ['shippingAddress.street', 'Street'],
    ['shippingAddress.city', 'City'],
    ['shippingAddress.postalCode', 'Postal Code'],
  ]);

  if (changes.length > 0) {
    await logActivity(req, {
      action: 'order.details_updated',
      category: 'order',
      entityType: 'order',
      entityId: order._id,
      entityLabel: order.orderNumber,
      summary: `Updated details on order ${order.orderNumber} (${changes.map((c) => c.label).join(', ')})`,
      changes,
    });
  } else {
    res.locals.auditLogged = true;
  }

  return res.status(200).json(new ApiResponse(200, { order }, 'Order details updated'));
});

const EDITABLE_ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING'];

export const editOrder = asyncHandler(async (req, res) => {
  const {
    items,
    shippingAddress,
    deliveryMethod,
    paymentMethod,
    paymentStatus,
    orderStatus,
    shippingFee,
    discountAmount,
    notes,
    adminNotes,
    editReason,
  } = req.body;

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const editingStructure =
    items !== undefined ||
    shippingFee !== undefined ||
    discountAmount !== undefined ||
    deliveryMethod !== undefined ||
    paymentMethod !== undefined;

  if (editingStructure && !EDITABLE_ORDER_STATUSES.includes(order.orderStatus)) {
    if (!hasPermission(req.user, 'orders.edit_locked')) {
      throw new ApiError(
        403,
        'Order items and pricing are locked after dispatch. Requires "Edit locked orders" permission.'
      );
    }
  }

  if (discountAmount !== undefined || shippingFee !== undefined) {
    if (!hasPermission(req.user, 'orders.edit_pricing')) {
      throw new ApiError(403, 'You do not have permission to edit pricing or discounts.');
    }
    const nextDisc = discountAmount !== undefined ? Number(discountAmount || 0) : Number(order.discountAmount || 0);
    const shippingWaived = shippingFee !== undefined && Number(shippingFee) === 0 && Number(order.shippingFee || 0) > 0;
    assertManualDiscountWithinLimit(req.user, {
      discountAmount: nextDisc,
      subtotal: Number(order.subtotal || 0),
      shippingOverriddenToFree: shippingWaived,
    });
  }

  const before = order.toObject();
  const oldItems = (order.items || []).map((i) => (i.toObject ? i.toObject() : { ...i }));
  let nextItems = oldItems;

  if (items !== undefined) {
    const mergedEntries = new Map();
    for (const rawItem of items) {
      const normalizedVariantId = rawItem.variantId ? String(rawItem.variantId) : null;
      const key = `${String(rawItem.productId)}::${normalizedVariantId || 'SIMPLE'}`;
      const existingMerged = mergedEntries.get(key);
      if (existingMerged) {
        existingMerged.quantity += Number(rawItem.quantity || 1);
        if (rawItem.unitPrice !== undefined) {
          existingMerged.unitPrice = Number(rawItem.unitPrice);
        }
      } else {
        mergedEntries.set(key, {
          productId: String(rawItem.productId),
          variantId: normalizedVariantId,
          quantity: Number(rawItem.quantity || 1),
          unitPrice: rawItem.unitPrice !== undefined ? Number(rawItem.unitPrice) : undefined,
        });
      }
    }

    const existingByKey = new Map(
      oldItems.map((i) => [
        `${String(i.product)}::${i.variantId ? String(i.variantId) : 'SIMPLE'}`,
        i,
      ])
    );

    const uniqueProductIds = [...new Set([...mergedEntries.values()].map((e) => e.productId))];
    const products = await Product.find({ _id: { $in: uniqueProductIds } }).lean();
    const prodMap = new Map(products.map((p) => [String(p._id), p]));

    nextItems = [];
    for (const [key, entry] of mergedEntries.entries()) {
      const existing = existingByKey.get(key);
      const product = prodMap.get(entry.productId);

      if (existing) {
        const unitPrice = Math.max(
          0,
          entry.unitPrice !== undefined ? entry.unitPrice : Number(existing.unitPrice || 0)
        );
        const qty = Math.max(1, Number(entry.quantity || 1));
        nextItems.push({
          product: existing.product,
          variantId: existing.variantId || null,
          titleSnapshot: product?.title || existing.titleSnapshot,
          skuSnapshot: existing.skuSnapshot || product?.sku || '',
          imageSnapshot: existing.imageSnapshot || '',
          variantLabel: existing.variantLabel || '',
          unitPrice,
          quantity: qty,
          lineTotal: unitPrice * qty,
        });
      } else {
        if (!product) {
          throw new ApiError(400, 'Selected product was not found');
        }
        const variant = entry.variantId
          ? product.variants?.find((v) => String(v._id) === String(entry.variantId))
          : null;
        if (entry.variantId && !variant) {
          throw new ApiError(400, `Selected option for "${product.title}" is unavailable`);
        }

        const defaultPrice = variant?.priceOverride ?? product.discountPrice ?? product.basePrice;
        const unitPrice = Math.max(
          0,
          entry.unitPrice !== undefined ? entry.unitPrice : Number(defaultPrice || 0)
        );
        const qty = Math.max(1, Number(entry.quantity || 1));
        const primaryImage =
          variant?.imageUrl ||
          product.images?.find((img) => img.isPrimary)?.url ||
          product.images?.[0]?.url ||
          '';
        const attrLabel =
          variant?.attributes?.length > 0
            ? variant.attributes.map((a) => `${a.name}: ${a.value}`).join(' · ')
            : [variant?.color, variant?.size, variant?.material].filter(Boolean).join(' · ');

        nextItems.push({
          product: product._id,
          variantId: variant?._id || null,
          titleSnapshot: product.title,
          skuSnapshot: variant?.sku || product.sku || '',
          imageSnapshot: primaryImage,
          variantLabel: variant ? attrLabel : '',
          unitPrice,
          quantity: qty,
          lineTotal: unitPrice * qty,
        });
      }
    }
  }

  const { toDeduct, toRestore } =
    items !== undefined ? computeOrderStockDiff(oldItems, nextItems) : { toDeduct: [], toRestore: [] };

  if (toDeduct.length > 0) {
    await deductStockAtomically(toDeduct);
  }

  try {
    if (items !== undefined) {
      order.items = nextItems;
    }
    if (deliveryMethod !== undefined) order.deliveryMethod = deliveryMethod;
    if (paymentMethod !== undefined) order.paymentMethod = paymentMethod;
    if (paymentStatus !== undefined) order.paymentStatus = paymentStatus;
    if (orderStatus !== undefined) {
      const nextStatus = String(orderStatus).trim().toUpperCase();
      if (nextStatus && nextStatus !== order.orderStatus) {
        const neededStatusPerm = requiredPermissionForOrderStatus(nextStatus);
        if (!hasPermission(req.user, neededStatusPerm)) {
          throw new ApiError(
            403,
            `You do not have permission to change order status to ${nextStatus}.`
          );
        }
        const storeCfg = await StoreConfig.findOne({ key: 'default' }).select('orderStatuses').lean();
        const configuredStatuses = Array.isArray(storeCfg?.orderStatuses) ? storeCfg.orderStatuses : [];
        const statusMeta = configuredStatuses.find(
          (s) => String(s?.key || '').trim().toUpperCase() === nextStatus
        );
        if (!CORE_ORDER_STATUSES.includes(nextStatus) && !statusMeta) {
          throw new ApiError(400, `Unknown order status: ${nextStatus}`);
        }
        order.orderStatus = nextStatus;
        if (nextStatus === 'DELIVERED' && !order.deliveredAt) {
          order.deliveredAt = new Date();
        }
      }
    }
    if (notes !== undefined) order.notes = notes;
    if (adminNotes !== undefined) order.adminNotes = adminNotes;

    if (shippingAddress) {
      const existingAddr = order.shippingAddress?.toObject?.() || order.shippingAddress || {};
      order.shippingAddress = {
        ...existingAddr,
        ...shippingAddress,
      };
    }

    const subtotal = order.items.reduce((sum, item) => sum + Number(item.lineTotal || 0), 0);
    const nextShippingFee =
      shippingFee !== undefined ? Math.max(0, Number(shippingFee)) : Number(order.shippingFee || 0);
    const rawDiscount =
      discountAmount !== undefined
        ? Math.max(0, Number(discountAmount))
        : Number(order.discountAmount || 0);
    const nextDiscount = Math.min(subtotal, rawDiscount);
    const totalAmount = Math.max(0, subtotal - nextDiscount + nextShippingFee);

    order.subtotal = subtotal;
    order.shippingFee = nextShippingFee;
    order.discountAmount = nextDiscount;
    order.totalAmount = totalAmount;

    order.statusHistory.push({
      status: order.orderStatus,
      note: editReason?.trim() || 'Order edited by admin',
      by: actorSnapshot(req),
    });

    await order.save();

    await Payment.updateOne(
      { order: order._id, gateway: 'COD', status: 'INITIATED' },
      { $set: { amount: order.totalAmount } }
    );

    const after = order.toObject();
    const changes = diffFields(before, after, [
      ['orderStatus', 'Order Status'],
      ['deliveryMethod', 'Delivery Method'],
      ['paymentMethod', 'Payment Method'],
      ['paymentStatus', 'Payment Status'],
      ['subtotal', 'Subtotal'],
      ['shippingFee', 'Shipping Fee'],
      ['discountAmount', 'Discount'],
      ['totalAmount', 'Total Amount'],
      ['notes', 'Customer Note'],
      ['adminNotes', 'Admin Note'],
      ['shippingAddress.fullName', 'Recipient Name'],
      ['shippingAddress.phone', 'Primary Phone'],
      ['shippingAddress.additionalPhone', 'Additional Phone'],
      ['shippingAddress.email', 'Email'],
      ['shippingAddress.street', 'Street'],
      ['shippingAddress.city', 'City'],
      ['shippingAddress.postalCode', 'Postal Code'],
    ]);

    if (items !== undefined) {
      const itemKey = (i) => `${String(i.product)}::${i.variantId ? String(i.variantId) : 'SIMPLE'}`;
      const oldMap = new Map(oldItems.map((i) => [itemKey(i), i]));
      const newMap = new Map(nextItems.map((i) => [itemKey(i), i]));
      const oldSummaries = [];
      const newSummaries = [];

      for (const [k, oldIt] of oldMap.entries()) {
        const newIt = newMap.get(k);
        if (!newIt) {
          oldSummaries.push(`${oldIt.titleSnapshot} ×${oldIt.quantity} (৳${oldIt.unitPrice})`);
          newSummaries.push(`Removed ${oldIt.titleSnapshot}`);
        } else if (newIt.quantity !== oldIt.quantity || Number(newIt.unitPrice) !== Number(oldIt.unitPrice)) {
          oldSummaries.push(`${oldIt.titleSnapshot} ×${oldIt.quantity} @ ৳${oldIt.unitPrice}`);
          newSummaries.push(`${newIt.titleSnapshot} ×${newIt.quantity} @ ৳${newIt.unitPrice}`);
        }
      }
      for (const [k, newIt] of newMap.entries()) {
        if (!oldMap.has(k)) {
          oldSummaries.push('—');
          newSummaries.push(`Added ${newIt.titleSnapshot} ×${newIt.quantity} @ ৳${newIt.unitPrice}`);
        }
      }
      if (oldSummaries.length > 0 || newSummaries.length > 0) {
        changes.unshift({
          field: 'items',
          label: 'Order Items',
          from: oldSummaries.join('; '),
          to: newSummaries.join('; '),
        });
      }
    }

    res.locals.auditLogged = true;
    if (changes.length > 0 || Boolean(editReason?.trim())) {
      const changedLabels = changes.map((c) => c.label).filter(Boolean).join(', ');
      await logActivity(req, {
        action: 'order.edited',
        category: 'order',
        entityType: 'order',
        entityId: order._id,
        entityLabel: order.orderNumber,
        summary: `Edited order ${order.orderNumber}${changedLabels ? ` (${changedLabels})` : ''}${editReason?.trim() ? ` — ${editReason.trim()}` : ''}`,
        changes,
        meta: editReason?.trim() ? { editReason: editReason.trim() } : undefined,
      });
    }
  } catch (err) {
    if (toDeduct.length > 0) {
      await restoreStock(toDeduct);
    }
    throw err;
  }

  if (toRestore.length > 0) {
    await restoreStock(toRestore);
  }

  const populatedOrder = await Order.findById(order._id).populate('user', 'name email phone').lean();
  return res
    .status(200)
    .json(new ApiResponse(200, { order: populatedOrder || order }, 'Order updated successfully'));
});

export const deleteOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }
  if (!['CANCELLED', 'PENDING'].includes(order.orderStatus)) {
    throw new ApiError(400, 'Only PENDING or CANCELLED orders can be deleted');
  }
  if (order.orderStatus === 'PENDING') {
    await restoreStock(order.items);
  }
  await order.deleteOne();
  await logActivity(req, {
    action: 'order.deleted',
    category: 'order',
    entityType: 'order',
    entityId: order._id,
    entityLabel: order.orderNumber,
    summary: `Deleted ${order.orderStatus} order ${order.orderNumber} (৳${order.totalAmount})`,
  });
  return res.status(200).json(new ApiResponse(200, null, 'Order deleted'));
});

export const getUnreadOrders = asyncHandler(async (_req, res) => {
  const orders = await Order.find({
    readAt: null,
    orderNumber: { $not: /^WP-/ },
  })
    .sort({ createdAt: -1 })
    .limit(30)
    .select(
      '_id orderNumber totalAmount orderStatus paymentStatus paymentMethod createdAt items shippingAddress.fullName shippingAddress.city shippingAddress.phone readAt readBy'
    )
    .lean();

  const compact = orders.map((o) => ({
    _id: o._id,
    orderNumber: o.orderNumber,
    totalAmount: Number(o.totalAmount || 0),
    orderStatus: o.orderStatus || 'PENDING',
    paymentStatus: o.paymentStatus || 'PENDING',
    paymentMethod: o.paymentMethod || 'COD',
    createdAt: o.createdAt,
    itemsCount: Array.isArray(o.items) ? o.items.length : 1,
    shippingAddress: {
      fullName: o.shippingAddress?.fullName || '',
      city: o.shippingAddress?.city || '',
      phone: o.shippingAddress?.phone || '',
    },
    readAt: o.readAt || null,
    readBy: o.readBy || null,
  }));

  return res.status(200).json(new ApiResponse(200, { orders: compact }, 'Unread orders fetched'));
});

export const markOrderAsRead = asyncHandler(async (req, res) => {
  res.locals.auditLogged = true;
  const now = new Date();
  const readBy = {
    id: req.user?._id || null,
    name: req.user?.name || '',
  };

  const updated = await Order.findOneAndUpdate(
    { _id: req.params.id, readAt: null },
    { $set: { readAt: now, readBy } },
    { returnDocument: 'after' }
  )
    .select('_id orderNumber readAt readBy')
    .lean();

  if (updated) {
    publishOrderRead({
      orderId: String(updated._id),
      orderNumber: updated.orderNumber,
      readAt: updated.readAt,
      readBy: updated.readBy,
    });
    await logActivity(req, {
      action: 'order.viewed',
      category: 'order',
      entityType: 'order',
      entityId: updated._id,
      entityLabel: updated.orderNumber,
      summary: `Viewed new order ${updated.orderNumber}`,
    });
  } else {
    // Still verify order exists (if already read, return idempotently)
    const existing = await Order.findById(req.params.id)
      .select('_id orderNumber readAt readBy')
      .lean();
    if (!existing) {
      throw new ApiError(404, 'Order not found');
    }
    return res
      .status(200)
      .json(new ApiResponse(200, { order: existing }, 'Order already marked as read'));
  }

  return res.status(200).json(new ApiResponse(200, { order: updated }, 'Order marked as read'));
});

export const markAllOrdersAsRead = asyncHandler(async (req, res) => {
  res.locals.auditLogged = true;
  const now = new Date();
  const readBy = {
    id: req.user?._id || null,
    name: req.user?.name || '',
  };

  const result = await Order.updateMany(
    { readAt: null },
    { $set: { readAt: now, readBy } }
  );

  publishAllOrdersRead({
    readAt: now.toISOString(),
    readBy,
  });

  if ((result.modifiedCount || 0) > 0) {
    await logActivity(req, {
      action: 'order.read_all',
      category: 'order',
      entityType: 'order',
      summary: `Marked ${result.modifiedCount} new order(s) as read`,
      meta: { count: result.modifiedCount },
    });
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { modifiedCount: result.modifiedCount || 0 },
        'All orders marked as read'
      )
    );
});

export const streamAdminOrders = (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(
    `event: connected\ndata: ${JSON.stringify({ ok: true, serverTime: new Date().toISOString() })}\n\n`
  );

  const unsubscribeNew = subscribeToOrderEvents((orderPayload) => {
    if (res.writableEnded) return;
    res.write(
      `id: ${orderPayload._id}\nevent: order:new\ndata: ${JSON.stringify(orderPayload)}\n\n`
    );
  });

  const unsubscribeRead = subscribeToOrderReadEvents((payload) => {
    if (res.writableEnded) return;
    res.write(`event: order:read\ndata: ${JSON.stringify(payload)}\n\n`);
  });

  const unsubscribeReadAll = subscribeToOrderReadAllEvents((payload) => {
    if (res.writableEnded) return;
    res.write(`event: order:read_all\ndata: ${JSON.stringify(payload)}\n\n`);
  });

  const heartbeat = setInterval(() => {
    if (!res.writableEnded) {
      res.write(': heartbeat\n\n');
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    unsubscribeNew();
    unsubscribeRead();
    unsubscribeReadAll();
    if (!res.writableEnded) {
      res.end();
    }
  });
};
