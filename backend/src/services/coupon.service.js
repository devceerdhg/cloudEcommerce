import { Coupon } from '../models/coupon.model.js';
import { ApiError } from '../utils/ApiError.js';

export const evaluateCoupon = async (code, subtotal) => {
  if (!code) return null;

  const coupon = await Coupon.findOne({ code: code.trim().toUpperCase(), isActive: true });
  if (!coupon) {
    throw new ApiError(404, 'Invalid or inactive coupon code');
  }

  if (coupon.expiresAt < new Date()) {
    throw new ApiError(400, 'This coupon has expired');
  }

  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, 'This coupon has reached its usage limit');
  }

  if (subtotal < coupon.minOrderAmount) {
    throw new ApiError(
      400,
      `Minimum order of ৳${coupon.minOrderAmount.toLocaleString()} required for this coupon`
    );
  }

  let discountAmount = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discountAmount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount !== null) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    }
  } else {
    discountAmount = coupon.discountValue;
  }

  discountAmount = Math.min(discountAmount, subtotal);

  return {
    coupon,
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    discountAmount,
  };
};
