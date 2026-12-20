import { z } from 'zod';

export const createCodeReviewSchema = z
  .object({
    contestId: z.coerce.number().int().positive('Contest ID must be a positive integer'),
    problemIndex: z
      .string()
      .trim()
      .min(1, 'Problem index is required')
      .max(10, 'Problem index is too long')
      .transform((v) => v.toUpperCase()),
    problemName: z.string().trim().max(200).optional(),
    code: z.string().trim().min(1, 'Code is required').max(50000, 'Code is too long'),
    notes: z.string().trim().max(2000, 'Notes must not exceed 2000 characters').optional(),
  })
  .strict();

export const createCodeReviewCommentSchema = z
  .object({
    comment: z.string().trim().min(1, 'Review comment is required').max(4000),
  })
  .strict();

export const codeReviewIdParamsSchema = z.object({
  id: z.string().min(1),
});

export const codeReviewCommentParamsSchema = z.object({
  id: z.string().min(1),
  commentId: z.string().min(1),
});
