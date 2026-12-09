import { z } from 'zod';

export const createReviewSchema = z.object({
  body: z.object({
    rating: z.number().int().min(1).max(5),
    title: z.string().trim().max(100).optional(),
    comment: z.string().trim().min(5, 'Review must be at least 5 characters').max(1000),
  }),
});
