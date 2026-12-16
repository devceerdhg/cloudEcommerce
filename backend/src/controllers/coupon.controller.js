import { Coupon } from '../models/coupon.model.js';
import { evaluateCoupon } from '../services/coupon.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const validateCoupon = asyncHandler(async (req, res) => {
  const {
    code,
    subtotal,
    items = [],
    paymentMethod,
    deliveryMethod,
    city,
    phone,
    email,
    campaignDiscountAmount = 0,
    stage = 'CART',
  } = req.body;

  const result = await evaluateCoupon(code, subtotal, {
    items,
    user: req.user || null,
    paymentMethod,
    deliveryMethod,
    city,
    phone,
    email,
    campaignDiscountAmount,
    stage,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        code: result.code,
        title: result.title,
        description: result.description,
        discountType: result.discountType,
        discountValue: result.discountValue,
        maxDiscount: result.maxDiscount,
        discountAmount: result.discountAmount,
        freeShippingUnlocked: result.freeShippingUnlocked,
        pendingConditions: result.pendingConditions,
      },
      'Coupon is valid'
    )
  );
});

export const getPublicCoupons = asyncHandler(async (_req, res) => {
  const now = new Date();
  const coupons = await Coupon.find({
    isActive: true,
    showOnCheckout: true,
    expiresAt: { $gte: now },
    $or: [{ startsAt: null }, { startsAt: { $lte: now } }],
  })
    .select(
      'code title description discountType discountValue maxDiscount freeShipping bogo minOrderAmount maxOrderAmount minItemsCount firstOrderOnly registeredUsersOnly allowedPaymentMethods allowedDeliveryMethods allowedCities excludeSaleItems allowWithCampaigns usageLimit usedCount expiresAt'
    )
    .sort({ createdAt: -1 })
    .lean();

  const available = coupons.filter(
    (c) => c.usageLimit === null || c.usageLimit === undefined || c.usedCount < c.usageLimit
  );

  return res.status(200).json(new ApiResponse(200, { coupons: available }, 'Public coupons fetched'));
});

export const getCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find()
    .populate('applicableCategories', 'name slug')
    .populate('excludedCategories', 'name slug')
    .populate('applicableProducts', 'title sku basePrice discountPrice')
    .populate('excludedProducts', 'title sku basePrice discountPrice')
    .sort({ createdAt: -1 })
    .lean();

  const now = new Date();
  const stats = {
    totalCount: coupons.length,
    activeCount: coupons.filter(
      (c) =>
        c.isActive &&
        new Date(c.expiresAt) >= now &&
        (!c.startsAt || new Date(c.startsAt) <= now)
    ).length,
    scheduledCount: coupons.filter(
      (c) => c.isActive && c.startsAt && new Date(c.startsAt) > now
    ).length,
    expiredCount: coupons.filter((c) => new Date(c.expiresAt) < now).length,
    totalRedemptions: coupons.reduce((sum, c) => sum + Number(c.usedCount || 0), 0),
  };

  return res.status(200).json(new ApiResponse(200, { coupons, stats }, 'Coupons fetched'));
});

export const createCoupon = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    code: req.body.code.trim().toUpperCase(),
  };

  const exists = await Coupon.findOne({ code: payload.code });
  if (exists) {
    throw new ApiError(409, 'Coupon code already exists');
  }

  const coupon = await Coupon.create(payload);
  return res.status(201).json(new ApiResponse(201, { coupon }, 'Coupon created'));
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (payload.code) {
    payload.code = payload.code.trim().toUpperCase();
    const conflict = await Coupon.findOne({ code: payload.code, _id: { $ne: req.params.id } });
    if (conflict) {
      throw new ApiError(409, 'Another coupon already uses this code');
    }
  }

  const coupon = await Coupon.findByIdAndUpdate(req.params.id, payload, {
    returnDocument: 'after',
    runValidators: true,
  })
    .populate('applicableCategories', 'name slug')
    .populate('excludedCategories', 'name slug')
    .populate('applicableProducts', 'title sku basePrice discountPrice')
    .populate('excludedProducts', 'title sku basePrice discountPrice');

  if (!coupon) {
    throw new ApiError(404, 'Coupon not found');
  }

  return res.status(200).json(new ApiResponse(200, { coupon }, 'Coupon updated'));
});

export const duplicateCoupon = asyncHandler(async (req, res) => {
  const source = await Coupon.findById(req.params.id).lean();
  if (!source) {
    throw new ApiError(404, 'Coupon not found');
  }

  let candidate = `${source.code}-COPY`;
  let suffix = 2;
  while (await Coupon.exists({ code: candidate })) {
    candidate = `${source.code}-COPY${suffix}`;
    suffix += 1;
  }

  const { _id, createdAt, updatedAt, usedCount, ...rest } = source;
  const cloned = await Coupon.create({
    ...rest,
    code: candidate,
    usedCount: 0,
    isActive: false,
  });

  return res.status(201).json(new ApiResponse(201, { coupon: cloned }, 'Coupon duplicated'));
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const deleted = await Coupon.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new ApiError(404, 'Coupon not found');
  }
  return res.status(200).json(new ApiResponse(200, null, 'Coupon deleted'));
});
