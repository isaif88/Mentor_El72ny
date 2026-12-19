import { z } from 'zod';

export const updateLearnerProfileSchema = z
  .object({
    preferredLanguage: z.enum(['CPP', 'JAVA', 'PYTHON']).optional(),
    goal: z.enum(['LEARN_FROM_ZERO', 'PREPARE_ICPC', 'IMPROVE_RATING']).optional(),
    level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.preferredLanguage !== undefined ||
      data.goal !== undefined ||
      data.level !== undefined,
    { message: 'At least one profile field must be provided' }
  );
