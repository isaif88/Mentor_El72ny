import { z } from 'zod';

export const updateMentorTopicsSchema = z.object({
  topicIds: z.array(z.string().min(1)).max(50),
}).strict();

export const updateAvailabilitySchema = z
  .object({
    isAcceptingRequests: z.boolean().optional(),
    maxCapacity: z.coerce.number().int().min(1).max(50).optional(),
  })
  .strict()
  .refine(
    (d) => d.isAcceptingRequests !== undefined || d.maxCapacity !== undefined,
    { message: 'isAcceptingRequests or maxCapacity must be provided' }
  );
