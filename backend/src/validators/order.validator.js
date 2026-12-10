import { z } from 'zod';

export const createOrderSchema = z.object({
  body: z.object({
    shippingAddress: z.object({
      fullName: z.string().trim().min(2, 'Full name is required'),
      phone: z.string().trim().min(6, 'Valid phone number is required'),
      street: z.string().trim().min(4, 'Street address is required'),
      city: z.string().trim().optional().default('Dhaka'),
      postalCode: z.string().trim().optional(),
      country: z.string().trim().optional(),
    }),
    deliveryMethod: z.enum(['STANDARD', 'EXPRESS']).default('STANDARD'),
    paymentMethod: z.enum(['COD', 'SSLCOMMERZ']),
    notes: z.string().trim().max(500).optional(),
    couponCode: z.string().trim().nullable().optional(),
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
  }),
});

export const updateOrderStatusSchema = z.object({
  body: z.object({
    orderStatus: z.enum([
      'PENDING',
      'CONFIRMED',
      'PROCESSING',
      'SHIPPED',
      'DELIVERED',
      'CANCELLED',
    ]),
    note: z.string().trim().max(300).optional(),
  }),
});
