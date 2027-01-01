import { z } from 'zod';

export const createOrderSchema = z.object({
  body: z.object({
    shippingAddress: z.object({
      fullName: z.string().trim().min(2, 'Full name is required'),
      phone: z
        .string()
        .trim()
        .transform((val) => {
          let digits = val.replace(/\D/g, '');
          if (digits.startsWith('8801')) digits = digits.slice(2);
          else if (digits.startsWith('881') && digits.length >= 11) digits = `0${digits.slice(2)}`;
          if (digits.startsWith('1')) digits = `0${digits}`;
          return digits.slice(0, 11);
        })
        .refine((val) => /^01[2-9]\d{8}$/.test(val), {
          message: 'Phone must be an 11-digit Bangladesh mobile number (012–019)',
        }),
      email: z.string().trim().email('Valid email is required').optional().or(z.literal('')),
      street: z.string().trim().min(4, 'Street address is required'),
      city: z.string().trim().optional().default(''),
      postalCode: z.string().trim().optional(),
      country: z.string().trim().optional(),
      customFields: z.record(z.string(), z.any()).optional(),
    }),
    deliveryMethod: z.enum(['STANDARD', 'EXPRESS']).default('STANDARD'),
    deliveryArea: z.enum(['DHAKA_CITY', 'OUTSIDE_DHAKA']).optional(),
    paymentMethod: z.enum(['COD', 'SSLCOMMERZ', 'BKASH', 'NAGAD']),
    notes: z.string().trim().max(500).optional(),
    couponCode: z.string().trim().nullable().optional(),
    campaignSlug: z.string().trim().nullable().optional(),
    guestItems: z
      .array(
        z.object({
          productId: z.string().min(1),
          variantId: z.string().nullable().optional(),
          quantity: z.number().int().min(1).max(99).default(1),
        })
      )
      .optional(),
    directItem: z
      .object({
        productId: z.string().min(1),
        variantId: z.string().nullable().optional(),
        quantity: z.number().int().min(1).max(99).default(1),
      })
      .optional(),
    attribution: z
      .object({
        utmSource: z.string().trim().max(120).optional(),
        utmMedium: z.string().trim().max(120).optional(),
        utmCampaign: z.string().trim().max(160).optional(),
        utmContent: z.string().trim().max(160).optional(),
        utmTerm: z.string().trim().max(160).optional(),
        fbclid: z.string().trim().max(300).optional(),
        fbc: z.string().trim().max(350).optional(),
        fbp: z.string().trim().max(200).optional(),
        gclid: z.string().trim().max(300).optional(),
        ttclid: z.string().trim().max(300).optional(),
        ttp: z.string().trim().max(200).optional(),
        gaClientId: z.string().trim().max(120).optional(),
        landingPage: z.string().trim().max(500).optional(),
        referrer: z.string().trim().max(500).optional(),
        checkoutUrl: z.string().trim().max(500).optional(),
        purchaseEventId: z.string().trim().max(120).optional(),
      })
      .optional(),
    fraudSignals: z
      .object({
        deviceFingerprint: z.string().trim().max(120).optional(),
        timezone: z.string().trim().max(80).optional(),
        language: z.string().trim().max(40).optional(),
        screen: z.string().trim().max(40).optional(),
        webdriver: z.boolean().optional(),
        checkoutDurationSec: z.number().min(0).max(86400).nullable().optional(),
      })
      .optional(),
    checkoutSessionId: z.string().trim().max(120).optional(),
    recoveryToken: z.string().trim().max(120).optional(),
  }),
});

export const updateOrderStatusSchema = z.object({
  body: z.object({
    orderStatus: z
      .string()
      .trim()
      .min(2, 'Order status is required')
      .max(40, 'Order status is too long')
      .regex(/^[A-Za-z0-9_]+$/, 'Order status key may only contain letters, numbers, and underscores')
      .transform((val) => val.toUpperCase()),
    note: z.string().trim().max(300).optional(),
  }),
});

export const updateOrderDetailsSchema = z.object({
  body: z.object({
    paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'CANCELLED', 'REFUNDED']).optional(),
    notes: z.string().trim().max(500).optional(),
    adminNotes: z.string().trim().max(1000).optional(),
    tracking: z
      .object({
        courierName: z.string().trim().max(80).optional(),
        trackingNumber: z.string().trim().max(120).optional(),
        trackingUrl: z.string().trim().max(300).optional(),
      })
      .optional(),
    shippingAddress: z
      .object({
        fullName: z.string().trim().min(2).optional(),
        phone: z.string().trim().min(6).optional(),
        additionalPhone: z.string().trim().max(40).optional(),
        email: z.string().trim().optional(),
        street: z.string().trim().min(4).optional(),
        city: z.string().trim().optional(),
        postalCode: z.string().trim().optional(),
        country: z.string().trim().max(80).optional(),
        customFields: z.record(z.string(), z.any()).optional(),
      })
      .optional(),
  }),
});

export const editOrderSchema = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          variantId: z.string().nullable().optional(),
          quantity: z.coerce.number().int().min(1).max(999),
          unitPrice: z.coerce.number().min(0).optional(),
        })
      )
      .min(1, 'Order must contain at least one item')
      .optional(),
    shippingAddress: z
      .object({
        fullName: z.string().trim().min(2).optional(),
        phone: z.string().trim().min(6).optional(),
        additionalPhone: z.string().trim().max(40).optional(),
        email: z.string().trim().max(120).optional(),
        street: z.string().trim().min(2).optional(),
        city: z.string().trim().max(80).optional(),
        postalCode: z.string().trim().max(30).optional(),
        country: z.string().trim().max(80).optional(),
        customFields: z.record(z.string(), z.any()).optional(),
      })
      .optional(),
    deliveryMethod: z.enum(['STANDARD', 'EXPRESS']).optional(),
    paymentMethod: z.enum(['COD', 'SSLCOMMERZ', 'BKASH', 'NAGAD']).optional(),
    paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'CANCELLED', 'REFUNDED']).optional(),
    orderStatus: z
      .string()
      .trim()
      .min(2)
      .max(40)
      .regex(/^[A-Za-z0-9_]+$/)
      .transform((val) => val.toUpperCase())
      .optional(),
    shippingFee: z.coerce.number().min(0).optional(),
    discountAmount: z.coerce.number().min(0).optional(),
    notes: z.string().trim().max(500).optional(),
    adminNotes: z.string().trim().max(1000).optional(),
    editReason: z.string().trim().max(300).optional(),
  }),
});

export const createAdminOrderSchema = z.object({
  body: z.object({
    shippingAddress: z.object({
      fullName: z.string().trim().min(2, 'Customer name is required'),
      phone: z
        .string()
        .trim()
        .min(6, 'Phone number is required')
        .max(25, 'Phone number is too long'),
      additionalPhone: z.string().trim().max(40).optional().default(''),
      email: z.string().trim().email('Valid email is required').optional().or(z.literal('')),
      street: z.string().trim().min(2, 'Street address is required'),
      city: z.string().trim().max(80).optional().default(''),
      postalCode: z.string().trim().max(30).optional().default(''),
      country: z.string().trim().max(80).optional().default('Bangladesh'),
    }),
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          variantId: z.string().nullable().optional(),
          quantity: z.coerce.number().int().min(1).max(999),
          unitPrice: z.coerce.number().min(0).optional(),
        })
      )
      .min(1, 'Please add at least one product'),
    deliveryMethod: z.enum(['STANDARD', 'EXPRESS']).default('STANDARD'),
    deliveryArea: z.enum(['DHAKA_CITY', 'OUTSIDE_DHAKA']).optional(),
    shippingFee: z.coerce.number().min(0).optional(),
    discountAmount: z.coerce.number().min(0).optional().default(0),
    paymentMethod: z.enum(['COD', 'SSLCOMMERZ', 'BKASH', 'NAGAD']).default('COD'),
    paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'CANCELLED', 'REFUNDED']).default('PENDING'),
    orderStatus: z
      .string()
      .trim()
      .min(2)
      .max(40)
      .regex(/^[A-Za-z0-9_]+$/)
      .transform((val) => val.toUpperCase())
      .optional()
      .default('CONFIRMED'),
    notes: z.string().trim().max(500).optional().default(''),
    adminNotes: z.string().trim().max(1000).optional().default(''),
    deductStock: z.boolean().optional().default(true),
    notifyCustomer: z.boolean().optional().default(false),
    abandonedCheckoutId: z
      .string()
      .trim()
      .regex(/^[a-fA-F0-9]{24}$/, 'Invalid abandoned checkout ID')
      .optional(),
  }),
});

export const verifyFraudOtpSchema = z.object({
  body: z.object({
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
  }),
});
