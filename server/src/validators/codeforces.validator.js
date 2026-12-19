import { z } from 'zod';

export const startVerifySchema = z.object({
  handle: z
    .string()
    .trim()
    .min(1, 'Codeforces handle is required')
    .max(40, 'Codeforces handle is too long'),
}).strict();
