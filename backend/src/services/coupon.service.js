import { Coupon } from '../models/coupon.model.js';
import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
import { ApiError } from '../utils/ApiError.js';

export const normalizePhoneDigits = (val = '') => {
  let digits = String(val || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('8801')) digits = digits.slice(2);
  else if (digits.startsWith('881') && digits.length >= 11) digits = `0${digits.slice(2)}`;
  if (digits.length === 10 && digits.startsWith('1')) digits = `0${digits}`;
  return digits;
};

const getProductCategoryIds = (product) => {
  if (!product) return [];
  const ids = new Set();
  if (product.category) ids.add(String(product.category?._id || product.category));
  if (Array.isArray(product.categories)) {
    product.categories.forEach((c) => {
      if (c) ids.add(String(c?._id || c));
    });
  }
  return [...ids];
};

const resolveCouponItems = async (rawItems = []) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return [];

  const missingProdIds = [];
  rawItems.forEach((item) => {
    const prodObj = item.product && typeof item.product === 'object' ? item.product : null;
    if (!prodObj || (!prodObj.category && !prodObj.categories && prodObj.basePrice === undefined)) {
      const pid = item.productId || prodObj?._id || (typeof item.product === 'string' ? item.product : null);
      if (pid) missingProdIds.push(String(pid));
    }
  });

  let prodMap = new Map();
  if (missingProdIds.length > 0) {
    const uniqueIds = [...new Set(missingProdIds)];
    const docs = await Product.find({ _id: { $in: uniqueIds } })
      .select('title basePrice discountPrice category categories')
      .lean();
    prodMap = new Map(docs.map((d) => [String(d._id), d]));
  }

  return rawItems.map((item) => {
    const prodObj = item.product && typeof item.product === 'object' ? item.product : null;
    const pid = String(
      item.productId || prodObj?._id || (typeof item.product === 'string' ? item.product : '')
    );
    const fetched = pid ? prodMap.get(pid) : null;
    const product = prodObj?.category || prodObj?.basePrice !== undefined ? prodObj : fetched;
    const quantity = Math.max(1, Number(item.quantity || 1));
    const unitPrice = Number(
      item.unitPrice ??
        product?.discountPrice ??
        product?.basePrice ??
        0
    );

    return {
      productId: pid,
      product,
      categoryIds: getProductCategoryIds(product),
      quantity,
      unitPrice,
      lineTotal: Number(item.lineTotal ?? unitPrice * quantity),
      isOnSale: Boolean(
        product &&
          product.discountPrice !== null &&
          product.discountPrice !== undefined &&
          Number(product.discountPrice) < Number(product.basePrice)
      ),
    };
  });
};

export const evaluateCoupon = async (code, subtotal, context = {}) => {
  if (!code) return null;

  const coupon = await Coupon.findOne({ code: code.trim().toUpperCase(), isActive: true });
  if (!coupon) {
    throw new ApiError(404, 'Invalid or inactive coupon code');
  }

  const now = new Date();
  if (coupon.startsAt && new Date(coupon.startsAt) > now) {
    throw new ApiError(
      400,
      `This coupon activates on ${new Date(coupon.startsAt).toLocaleDateString()}`
    );
  }
  if (coupon.expiresAt < now) {
    throw new ApiError(400, 'This coupon has expired');
  }

  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, 'This coupon has reached its usage limit');
  }

  const stage = context.stage || 'CART';
  const pendingConditions = [];

  if (coupon.allowWithCampaigns === false && Number(context.campaignDiscountAmount || 0) > 0) {
    throw new ApiError(400, 'This coupon cannot be combined with active campaign discounts');
  }

  if (coupon.registeredUsersOnly && !context.user) {
    throw new ApiError(400, 'Please sign in to your account to use this coupon');
  }

  const normalizedEmail = String(context.email || context.user?.email || '').trim().toLowerCase();
  const normalizedPhone = normalizePhoneDigits(context.phone || context.user?.phone || '');

  // Restricted email / phone VIP whitelist
  const allowedEmails = (coupon.allowedEmails || []).map((e) => e.trim().toLowerCase()).filter(Boolean);
  const allowedPhones = (coupon.allowedPhones || []).map(normalizePhoneDigits).filter(Boolean);

  if (allowedEmails.length > 0 || allowedPhones.length > 0) {
    const emailMatches = normalizedEmail && allowedEmails.includes(normalizedEmail);
    const phoneMatches = normalizedPhone && allowedPhones.includes(normalizedPhone);
    const hasIdentity = Boolean(normalizedEmail || normalizedPhone);

    if (hasIdentity) {
      if (!emailMatches && !phoneMatches) {
        throw new ApiError(400, 'This coupon is restricted to invited customers only');
      }
    } else if (stage === 'CHECKOUT') {
      throw new ApiError(400, 'Please enter an eligible phone number or email for this coupon');
    } else {
      pendingConditions.push('Verified eligible phone or email required at checkout');
    }
  }

  // Per-user usage limit / First-order-only check
  if (coupon.firstOrderOnly || coupon.perUserLimit !== null) {
    const orFilters = [];
    if (context.user?._id) orFilters.push({ user: context.user._id });
    if (normalizedEmail) orFilters.push({ 'shippingAddress.email': normalizedEmail });
    if (normalizedPhone) {
      const escaped = normalizedPhone.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      orFilters.push({ 'shippingAddress.phone': { $regex: escaped } });
    }

    if (orFilters.length > 0) {
      if (coupon.firstOrderOnly) {
        const priorOrderCount = await Order.countDocuments({
          orderStatus: { $ne: 'CANCELLED' },
          $or: orFilters,
        });
        if (priorOrderCount > 0) {
          throw new ApiError(400, 'This coupon is valid for first-time orders only');
        }
      }

      if (coupon.perUserLimit !== null) {
        const userUsedCount = await Order.countDocuments({
          couponCode: coupon.code,
          orderStatus: { $ne: 'CANCELLED' },
          $or: orFilters,
        });
        if (userUsedCount >= coupon.perUserLimit) {
          throw new ApiError(
            400,
            `You have already used this coupon ${userUsedCount}/${coupon.perUserLimit} time(s)`
          );
        }
      }
    } else if (stage === 'CHECKOUT') {
      throw new ApiError(400, 'Customer phone or sign-in is required to verify coupon eligibility');
    } else {
      if (coupon.firstOrderOnly) pendingConditions.push('Valid for first-time orders only');
      if (coupon.perUserLimit !== null) {
        pendingConditions.push(`Limited to ${coupon.perUserLimit} use(s) per customer`);
      }
    }
  }

  // Payment method condition
  const allowedPayments = (coupon.allowedPaymentMethods || []).filter(Boolean);
  if (allowedPayments.length > 0) {
    if (context.paymentMethod) {
      if (!allowedPayments.includes(context.paymentMethod)) {
        throw new ApiError(
          400,
          `This coupon is only valid for ${allowedPayments.join(' / ')} payment`
        );
      }
    } else if (stage === 'CART') {
      pendingConditions.push(`Valid only for ${allowedPayments.join(' / ')} payment`);
    }
  }

  // Delivery method condition
  const allowedDeliveries = (coupon.allowedDeliveryMethods || []).filter(Boolean);
  if (allowedDeliveries.length > 0) {
    if (context.deliveryMethod) {
      if (!allowedDeliveries.includes(context.deliveryMethod)) {
        throw new ApiError(
          400,
          `This coupon applies to ${allowedDeliveries.join(' / ')} delivery only`
        );
      }
    } else if (stage === 'CART') {
      pendingConditions.push(`Valid only for ${allowedDeliveries.join(' / ')} delivery`);
    }
  }

  // City / zone condition
  const allowedCities = (coupon.allowedCities || []).map((c) => c.trim().toLowerCase()).filter(Boolean);
  if (allowedCities.length > 0) {
    if (context.city) {
      const cityNorm = context.city.trim().toLowerCase();
      if (!allowedCities.includes(cityNorm)) {
        throw new ApiError(
          400,
          `This coupon is valid for deliveries in ${(coupon.allowedCities || []).join(', ')} only`
        );
      }
    } else if (stage === 'CART') {
      pendingConditions.push(`Delivery limited to ${(coupon.allowedCities || []).join(', ')}`);
    }
  }

  // Item-level resolution & targeting
  const resolvedItems = await resolveCouponItems(context.items || []);
  const hasItemList = resolvedItems.length > 0;

  if (Number(coupon.minItemsCount || 0) > 0 && hasItemList) {
    const totalQty = resolvedItems.reduce((sum, i) => sum + i.quantity, 0);
    if (totalQty < coupon.minItemsCount) {
      throw new ApiError(
        400,
        `Add at least ${coupon.minItemsCount} item(s) to use this coupon`
      );
    }
  }

  const appProdSet = new Set((coupon.applicableProducts || []).map(String));
  const exclProdSet = new Set((coupon.excludedProducts || []).map(String));
  const appCatSet = new Set((coupon.applicableCategories || []).map(String));
  const exclCatSet = new Set((coupon.excludedCategories || []).map(String));
  const hasTargeting =
    appProdSet.size > 0 ||
    exclProdSet.size > 0 ||
    appCatSet.size > 0 ||
    exclCatSet.size > 0 ||
    Boolean(coupon.excludeSaleItems);

  let eligibleItems = resolvedItems;
  let eligibleSubtotal = Number(subtotal || 0);

  if (hasItemList && hasTargeting) {
    eligibleItems = resolvedItems.filter((item) => {
      if (coupon.excludeSaleItems && item.isOnSale) return false;
      if (exclProdSet.has(item.productId)) return false;
      if (exclCatSet.size > 0 && item.categoryIds.some((cid) => exclCatSet.has(cid))) {
        return false;
      }

      if (appProdSet.size > 0 || appCatSet.size > 0) {
        const matchesProd = appProdSet.has(item.productId);
        const matchesCat = item.categoryIds.some((cid) => appCatSet.has(cid));
        return matchesProd || matchesCat;
      }
      return true;
    });

    eligibleSubtotal = eligibleItems.reduce((sum, item) => sum + item.lineTotal, 0);
    if (eligibleItems.length === 0 || eligibleSubtotal <= 0) {
      throw new ApiError(400, 'None of the items in your bag qualify for this coupon');
    }
  }

  // Min & max spend
  const spendToCheck = hasItemList && hasTargeting ? eligibleSubtotal : Number(subtotal || 0);
  if (spendToCheck < Number(coupon.minOrderAmount || 0)) {
    throw new ApiError(
      400,
      `Minimum eligible spend of ৳${Number(coupon.minOrderAmount).toLocaleString()} required for this coupon`
    );
  }

  if (coupon.maxOrderAmount !== null && Number(subtotal || 0) > Number(coupon.maxOrderAmount)) {
    throw new ApiError(
      400,
      `This coupon is valid on orders up to ৳${Number(coupon.maxOrderAmount).toLocaleString()}`
    );
  }

  // Discount calculation
  let discountAmount = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discountAmount = Math.round((eligibleSubtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount !== null) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    }
  } else if (coupon.discountType === 'FIXED') {
    discountAmount = coupon.discountValue;
  } else if (coupon.discountType === 'FREE_SHIPPING') {
    discountAmount = 0;
  } else if (coupon.discountType === 'BUY_X_GET_Y') {
    const buyQty = Math.max(1, Number(coupon.bogo?.buyQty || 2));
    const getQty = Math.max(1, Number(coupon.bogo?.getQty || 1));
    const getDiscountPercent = Math.min(100, Math.max(1, Number(coupon.bogo?.getDiscountPercent || 100)));
    const groupSize = buyQty + getQty;

    const unitPrices = [];
    if (hasItemList) {
      eligibleItems.forEach((item) => {
        for (let q = 0; q < item.quantity; q += 1) {
          unitPrices.push(item.unitPrice);
        }
      });
    }

    if (unitPrices.length < groupSize) {
      throw new ApiError(
        400,
        `Add at least ${groupSize} eligible item(s) for the Buy ${buyQty} Get ${getQty} coupon`
      );
    }

    unitPrices.sort((a, b) => a - b);
    const freeUnitsCount = Math.floor(unitPrices.length / groupSize) * getQty;
    for (let idx = 0; idx < freeUnitsCount; idx += 1) {
      discountAmount += Math.round((unitPrices[idx] * getDiscountPercent) / 100);
    }
    if (coupon.maxDiscount !== null) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    }
  }

  discountAmount = Math.min(Math.max(0, discountAmount), Number(eligibleSubtotal || subtotal || 0));
  const freeShippingUnlocked = Boolean(
    coupon.discountType === 'FREE_SHIPPING' || coupon.freeShipping
  );

  return {
    coupon,
    code: coupon.code,
    title: coupon.title || '',
    description: coupon.description || '',
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    maxDiscount: coupon.maxDiscount,
    discountAmount,
    freeShippingUnlocked,
    pendingConditions,
  };
};
