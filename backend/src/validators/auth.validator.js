import { z } from 'zod';

const strongPassword = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(100)
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Password must contain letters and numbers');

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    password: strongPassword,
    phone: z.string().trim().max(20).optional(),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    password: z.string().min(1, 'Password is required').max(200),
  }),
});

export const twoFactorLoginSchema = z.object({
  body: z.object({
    challengeToken: z.string().min(10),
    code: z.string().trim().min(6).max(20),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    identifier: z.string().trim().min(5, 'Enter your email or phone').max(120),
  }),
});

export const resetPasswordSchema = z.object({
  body: z
    .object({
      token: z.string().trim().min(20).max(200).optional(),
      identifier: z.string().trim().max(120).optional(),
      code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code').optional(),
      password: strongPassword,
    })
    .refine((b) => b.token || (b.identifier && b.code), 'Provide the reset link token or your email/phone with the code'),
});

export const phoneOtpRequestSchema = z.object({
  body: z.object({ phone: z.string().trim().min(10).max(20) }),
});

export const phoneOtpVerifySchema = z.object({
  body: z.object({
    phone: z.string().trim().min(10).max(20),
    code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code'),
  }),
});

export const twoFactorCodeSchema = z.object({
  body: z.object({ code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code') }),
});

export const twoFactorConfirmSchema = z.object({
  body: z.object({
    password: z.string().min(1, 'Password is required'),
    code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code'),
  }),
});
