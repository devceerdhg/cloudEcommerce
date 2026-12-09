import { z } from 'zod';

const imageSchema = z.object({
  url: z.string().min(1),
  publicId: z.string().optional(),
  isPrimary: z.boolean().optional(),
});

const variantSchema = z.object({
  size: z.string().trim().optional(),
  color: z.string().trim().optional(),
  colorHex: z.string().trim().optional(),
  sku: z.string().trim().min(1, 'Variant SKU is required'),
  priceOverride: z.number().min(0).nullable().optional(),
  stock: z.number().int().min(0),
});

const specificationSchema = z.object({
  key: z.string().trim().min(1),
  value: z.string().trim().min(1),
});

export const createProductSchema = z.object({
  body: z.object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(180),
    slug: z.string().trim().optional(),
    description: z.string().trim().min(10, 'Description must be at least 10 characters'),
    brand: z.string().trim().optional(),
    category: z.string().min(1, 'Category ID is required'),
    basePrice: z.number().min(0, 'Base price must be non-negative'),
    discountPrice: z.number().min(0).nullable().optional(),
    sku: z.string().trim().min(2, 'SKU is required'),
    totalStock: z.number().int().min(0).optional(),
    images: z.array(imageSchema).optional(),
    variants: z.array(variantSchema).optional(),
    specifications: z.array(specificationSchema).optional(),
    isFeatured: z.boolean().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateProductSchema = z.object({
  body: createProductSchema.shape.body.partial(),
});
