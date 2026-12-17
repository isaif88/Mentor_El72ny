import { z } from 'zod';

export const listUpsolveQuerySchema = z.object({
  status: z.enum(['TODO', 'SOLVED']).optional(),
});

export const createUpsolveSchema = z.object({
  contestId: z.coerce.number().int().positive(),
  problemIndex: z.string().trim().min(1, 'Problem index is required').max(10),
});

export const upsolveIdParamsSchema = z.object({
  id: z.string().min(1),
});

export const updateUpsolveSchema = z.object({
  status: z.enum(['TODO', 'SOLVED']),
});
