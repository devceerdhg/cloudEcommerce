import { z } from 'zod';

export const addCartItemSchema = z.object({
  body: z.object({
    productId: z.string().min(1, 'Product ID is required'),
    variantId: z.string().nullable().optional(),
    quantity: z.number().int().min(1).max(99).default(1),
  }),
});

export const updateCartItemSchema = z.object({
  body: z.object({
    quantity: z.number().int().min(0).max(99),
  }),
});

export const mergeCartSchema = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          variantId: z.string().nullable().optional(),
          quantity: z.number().int().min(1).max(99),
        })
      )
      .default([]),
  }),
});
