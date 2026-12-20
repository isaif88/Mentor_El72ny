import { z } from 'zod';

export const startVerifySchema = z.object({
  handle: z
    .string()
    .trim()
    .min(1, 'Codeforces handle is required')
    .max(40, 'Codeforces handle is too long'),
}).strict();

export const contestStatusSchema = z
  .object({
    inContest: z.boolean(),
    contestId: z.coerce.number().int().positive().optional().nullable(),
    contestName: z.string().trim().max(200).optional().nullable(),
  })
  .strict();
