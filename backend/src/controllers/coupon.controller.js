import { Coupon } from '../models/coupon.model.js';
import { evaluateCoupon } from '../services/coupon.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal } = req.body;
  const result = await evaluateCoupon(code, subtotal);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        code: result.code,
        discountType: result.discountType,
        discountValue: result.discountValue,
        discountAmount: result.discountAmount,
      },
      'Coupon is valid'
    )
  );
});

export const getCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  return res.status(200).json(new ApiResponse(200, { coupons }, 'Coupons fetched'));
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
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!coupon) {
    throw new ApiError(404, 'Coupon not found');
  }

  return res.status(200).json(new ApiResponse(200, { coupon }, 'Coupon updated'));
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const deleted = await Coupon.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new ApiError(404, 'Coupon not found');
  }
  return res.status(200).json(new ApiResponse(200, null, 'Coupon deleted'));
});
