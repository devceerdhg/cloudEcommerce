import { z } from 'zod';

export const createCategorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(80),
    slug: z.string().trim().optional(),
    description: z.string().trim().max(500).optional(),
    image: z.string().trim().optional(),
    coverImage: z.string().trim().optional(),
    coverPosition: z.string().trim().max(40).optional(),
    parentId: z.string().nullable().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateCategorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    slug: z.string().trim().optional(),
    description: z.string().trim().max(500).optional(),
    image: z.string().trim().optional(),
    coverImage: z.string().trim().optional(),
    coverPosition: z.string().trim().max(40).optional(),
    parentId: z.string().nullable().optional(),
    isActive: z.boolean().optional(),
  }),
});
