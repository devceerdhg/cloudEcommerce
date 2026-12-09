import { z } from 'zod';

export const createCouponSchema = z.object({
  body: z.object({
    code: z.string().trim().min(3, 'Coupon code must be at least 3 characters').max(30),
    description: z.string().trim().max(200).optional(),
    discountType: z.enum(['PERCENTAGE', 'FIXED']),
    discountValue: z.number().positive('Discount value must be greater than 0'),
    minOrderAmount: z.number().min(0).optional(),
    maxDiscount: z.number().min(0).nullable().optional(),
    usageLimit: z.number().int().min(1).nullable().optional(),
    expiresAt: z.string().min(1, 'Expiry date is required'),
    isActive: z.boolean().optional(),
  }),
});

export const validateCouponSchema = z.object({
  body: z.object({
    code: z.string().trim().min(1, 'Coupon code is required'),
    subtotal: z.number().min(0),
  }),
});
