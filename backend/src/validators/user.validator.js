import { z } from 'zod';

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
    phone: z.string().trim().max(30).optional(),
    avatar: z.string().trim().max(500).optional(),
    preferences: z
      .object({
        orderEmails: z.boolean().optional(),
        orderSms: z.boolean().optional(),
        newsletter: z.boolean().optional(),
      })
      .optional(),
  }),
});

export const changePasswordSchema = z.object({
  body: z
    .object({
      currentPassword: z.string().min(1, 'Current password is required'),
      newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
      confirmPassword: z.string().min(1, 'Please confirm your new password'),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: 'New passwords do not match',
      path: ['confirmPassword'],
    }),
});

export const addressSchema = z.object({
  body: z.object({
    label: z.string().trim().min(1, 'Label is required').max(30).default('Home'),
    fullName: z.string().trim().min(2, 'Full name is required').max(80),
    phone: z.string().trim().min(6, 'Valid phone number is required').max(30),
    street: z.string().trim().min(4, 'Street address is required').max(200),
    city: z.string().trim().min(2, 'City is required').max(60),
    postalCode: z.string().trim().max(20).optional().default(''),
    country: z.string().trim().max(60).optional().default('Bangladesh'),
    isDefault: z.boolean().optional().default(false),
  }),
});
