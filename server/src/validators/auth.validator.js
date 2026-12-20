import { z } from 'zod';

const COMMON_PASSWORDS = new Set([
  'password123',
  'password1234',
  '1234567890',
  '123456789012',
  'qwerty1234',
  'qwertyuiop',
  'admin12345',
  'letmein123',
  'mentorloop',
  'mentorloop123',
]);

const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .refine((val) => Buffer.byteLength(val, 'utf8') <= 72, {
    message: 'Password must not exceed 72 bytes',
  })
  .refine((val) => !COMMON_PASSWORDS.has(val.toLowerCase()), {
    message: 'Password is too common',
  });

export const registerSchema = z
  .object({
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    password: passwordSchema,
    name: z.string().trim().min(1, 'Name is required').max(100),
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters')
      .max(30, 'Username must not exceed 30 characters')
      .regex(/^[a-zA-Z0-9_.]{3,30}$/, 'Username may only contain letters, numbers, underscores, and dots')
      .transform((v) => v.toLowerCase())
      .optional(),
    role: z.enum(['LEARNER', 'MENTOR']),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    password: z.string().min(1, 'Password is required').max(128),
  })
  .strict();

export const passwordResetRequestSchema = z
  .object({
    email: z.string().trim().email('Valid email is required').toLowerCase(),
  })
  .strict();

export const passwordResetConfirmSchema = z
  .object({
    token: z.string().trim().min(10, 'Valid reset token is required'),
    newPassword: passwordSchema,
  })
  .strict();

export const googleLoginSchema = z
  .object({
    idToken: z.string().min(10, 'Google ID token is required'),
    role: z.enum(['LEARNER', 'MENTOR']).optional(),
  })
  .strict();

export const verifyEmailSchema = z
  .object({
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Verification code must be 6 digits'),
  })
  .strict();

export const resendVerificationSchema = z
  .object({
    email: z.string().trim().email('Valid email is required').toLowerCase(),
  })
  .strict();
