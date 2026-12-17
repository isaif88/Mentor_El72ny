import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  name: z.string().trim().min(1, 'Name is required').max(100),
  role: z.enum(['LEARNER', 'MENTOR']),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const passwordResetRequestSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
});

export const passwordResetConfirmSchema = z.object({
  token: z.string().trim().min(10, 'Valid reset token is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
});
