import { z } from 'zod';

export const listResourcesQuerySchema = z.object({
  topicId: z.string().min(1).optional(),
});
