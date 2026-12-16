import { z } from 'zod';

const stringArrayField = z.array(z.string().trim().min(1)).optional().default([]);
const idArrayField = z.array(z.string().trim().min(1)).optional().default([]);

const couponFieldsShape = {
  code: z.string().trim().min(3, 'Coupon code must be at least 3 characters').max(30),
  title: z.string().trim().max(120).optional().default(''),
  description: z.string().trim().max(240).optional().default(''),
  discountType: z.enum(['PERCENTAGE', 'FIXED', 'FREE_SHIPPING', 'BUY_X_GET_Y']),
  discountValue: z.coerce.number().min(0).optional().default(0),
  freeShipping: z.boolean().optional().default(false),
  bogo: z
    .object({
      buyQty: z.coerce.number().int().min(1).max(99).default(2),
      getQty: z.coerce.number().int().min(1).max(99).default(1),
      getDiscountPercent: z.coerce.number().min(1).max(100).default(100),
    })
    .optional(),
  startsAt: z.string().nullable().optional().default(null),
  expiresAt: z.string().min(1, 'Expiry date is required'),
  minOrderAmount: z.coerce.number().min(0).optional().default(0),
  maxOrderAmount: z.coerce.number().min(0).nullable().optional().default(null),
  minItemsCount: z.coerce.number().int().min(0).optional().default(0),
  maxDiscount: z.coerce.number().min(0).nullable().optional().default(null),
  excludeSaleItems: z.boolean().optional().default(false),
  applicableCategories: idArrayField,
  excludedCategories: idArrayField,
  applicableProducts: idArrayField,
  excludedProducts: idArrayField,
  usageLimit: z.coerce.number().int().min(1).nullable().optional().default(null),
  perUserLimit: z.coerce.number().int().min(1).nullable().optional().default(null),
  firstOrderOnly: z.boolean().optional().default(false),
  registeredUsersOnly: z.boolean().optional().default(false),
  allowedEmails: z
    .array(z.string().trim().toLowerCase().min(1))
    .optional()
    .default([]),
  allowedPhones: stringArrayField,
  allowedPaymentMethods: z.array(z.enum(['COD', 'SSLCOMMERZ'])).optional().default([]),
  allowedDeliveryMethods: z.array(z.enum(['STANDARD', 'EXPRESS'])).optional().default([]),
  allowedCities: stringArrayField,
  allowWithCampaigns: z.boolean().optional().default(true),
  showOnCheckout: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
};

export const createCouponSchema = z.object({
  body: z.object(couponFieldsShape).superRefine((data, ctx) => {
    if (
      (data.discountType === 'PERCENTAGE' || data.discountType === 'FIXED') &&
      Number(data.discountValue || 0) <= 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['discountValue'],
        message: 'Discount value must be greater than 0',
      });
    }
    if (data.discountType === 'PERCENTAGE' && Number(data.discountValue || 0) > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['discountValue'],
        message: 'Percentage discount cannot exceed 100%',
      });
    }
    if (data.startsAt && data.expiresAt && new Date(data.startsAt) >= new Date(data.expiresAt)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['expiresAt'],
        message: 'Expiry date must be after start date',
      });
    }
  }),
});

export const updateCouponSchema = z.object({
  body: z.object(couponFieldsShape).partial(),
});

export const validateCouponSchema = z.object({
  body: z.object({
    code: z.string().trim().min(1, 'Coupon code is required'),
    subtotal: z.coerce.number().min(0),
    items: z
      .array(
        z.object({
          productId: z.string().optional(),
          product: z.any().optional(),
          quantity: z.coerce.number().int().min(1).default(1),
          unitPrice: z.coerce.number().min(0).optional(),
          lineTotal: z.coerce.number().min(0).optional(),
        })
      )
      .optional(),
    paymentMethod: z.enum(['COD', 'SSLCOMMERZ']).optional(),
    deliveryMethod: z.enum(['STANDARD', 'EXPRESS']).optional(),
    city: z.string().trim().optional(),
    phone: z.string().trim().optional(),
    email: z.string().trim().optional(),
    campaignDiscountAmount: z.coerce.number().min(0).optional(),
    stage: z.enum(['CART', 'CHECKOUT']).optional(),
  }),
});
