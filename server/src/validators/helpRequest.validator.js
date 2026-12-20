import { z } from 'zod';

export const createHelpRequestSchema = z.object({
  contestId: z.coerce.number().int().positive(),
  problemIndex: z.string().trim().min(1, 'Problem index is required').max(10),
  language: z.enum(['CPP', 'JAVA', 'PYTHON']),
  code: z.string().min(1, 'Code is required').max(50000),
  verdict: z.string().trim().max(100).optional(),
  submissionId: z.union([z.string(), z.number()]).optional(),
  note: z.string().trim().max(2000).optional(),
}).strict();

const emptyToUndefined = (val) => (val === '' || val === null ? undefined : val);

export const listHelpRequestsQuerySchema = z.object({
  scope: z.preprocess(emptyToUndefined, z.enum(['available', 'mine']).optional()),
  status: z.preprocess(emptyToUndefined, z.enum(['OPEN', 'ASSIGNED', 'ANSWERED', 'CLOSED']).optional()),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const helpRequestIdParamsSchema = z.object({
  id: z.string().min(1),
});

export const hintParamsSchema = z.object({
  id: z.string().min(1),
  level: z.coerce.number().int().min(1).max(4),
});

export const upsertHintSchema = z.object({
  finalText: z.string().trim().min(1, 'Hint text is required').max(10000),
}).strict();

export const hintFeedbackSchema = z.object({
  feedback: z.enum(['HELPED', 'STILL_STUCK']),
}).strict();

export const closeHelpRequestSchema = z.object({
  solved: z.boolean(),
}).strict();

export const rateHelpRequestSchema = z.object({
  stars: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
}).strict();
