import { z } from 'zod';

const imageSchema = z.object({
  url: z.string().min(1),
  publicId: z.string().optional(),
  isPrimary: z.boolean().optional(),
});

const variantAttributeSchema = z.object({
  name: z.string().trim().min(1),
  value: z.string().trim().min(1),
});

const variantSchema = z.object({
  size: z.string().trim().optional(),
  color: z.string().trim().optional(),
  colorHex: z.string().trim().optional(),
  material: z.string().trim().optional(),
  imageUrl: z.string().trim().optional(),
  attributes: z.array(variantAttributeSchema).optional(),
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
    shortDescription: z.string().trim().max(300).optional(),
    description: z.string().trim().min(10, 'Description must be at least 10 characters'),
    brand: z.string().trim().optional(),
    category: z.string().min(1).optional(),
    categories: z.array(z.string().min(1)).optional(),
    productType: z.enum(['SIMPLE', 'VARIABLE', 'BUNDLE', 'DIGITAL']).optional(),
    basePrice: z.number().min(0, 'Base price must be non-negative'),
    discountPrice: z.number().min(0).nullable().optional(),
    costPrice: z.number().min(0).nullable().optional(),
    sku: z.string().trim().min(2, 'SKU is required'),
    totalStock: z.number().int().min(0).optional(),
    lowStockThreshold: z.number().int().min(0).optional(),
    allowBackorder: z.boolean().optional(),
    isPreOrder: z.boolean().optional(),
    preOrderDate: z.string().trim().optional(),
    minOrderQty: z.number().int().min(1).optional(),
    maxOrderQty: z.number().int().min(1).nullable().optional(),
    tags: z.array(z.string().trim()).optional(),
    images: z.array(imageSchema).optional(),
    variationAttributes: z
      .array(
        z.object({
          name: z.string().trim().min(1),
          values: z.array(z.string().trim().min(1)),
        })
      )
      .optional(),
    variants: z.array(variantSchema).optional(),
    specifications: z.array(specificationSchema).optional(),
    productAttributes: z
      .array(
        z.object({
          attribute: z.string().min(1),
          slug: z.string().trim().min(1),
          name: z.string().trim().min(1),
          values: z.array(z.string().trim().min(1)),
        })
      )
      .optional(),
    shipping: z
      .object({
        weightGrams: z.number().min(0).nullable().optional(),
        lengthCm: z.number().min(0).nullable().optional(),
        widthCm: z.number().min(0).nullable().optional(),
        heightCm: z.number().min(0).nullable().optional(),
        shippingClass: z.enum(['STANDARD', 'HEAVY', 'FREE_SHIPPING']).optional(),
      })
      .optional(),
    seo: z
      .object({
        metaTitle: z.string().trim().max(120).optional(),
        metaDescription: z.string().trim().max(320).optional(),
        metaKeywords: z.string().trim().max(250).optional(),
      })
      .optional(),
    isFeatured: z.boolean().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateProductSchema = z.object({
  body: createProductSchema.shape.body.partial(),
});
