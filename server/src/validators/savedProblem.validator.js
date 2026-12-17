import { z } from 'zod';

const savedStatuses = [
  'SAVED',
  'NEED_PRACTICE',
  'IN_PROGRESS',
  'SOLVED',
  'NEED_MENTOR_HELP',
];

export const listSavedProblemsQuerySchema = z.object({
  topicName: z.string().trim().min(1).optional(),
  difficulty: z.coerce.number().int().min(800).max(3500).optional(),
  status: z.enum(savedStatuses).optional(),
});

export const createSavedProblemSchema = z.object({
  contestId: z.coerce.number().int().positive().optional(),
  problemIndex: z.string().trim().min(1).max(10).optional(),
  title: z.string().trim().min(1, 'Title is required').max(200),
  url: z.string().trim().url('Valid URL is required').max(500),
  topicName: z.string().trim().min(1).max(100).optional(),
  difficulty: z.coerce.number().int().min(800).max(3500).optional(),
  notes: z.string().trim().max(4000).optional(),
  status: z.enum(savedStatuses).default('SAVED'),
});

export const updateSavedProblemSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    topicName: z.string().trim().min(1).max(100).nullable().optional(),
    difficulty: z.coerce.number().int().min(800).max(3500).nullable().optional(),
    notes: z.string().trim().max(4000).nullable().optional(),
    status: z.enum(savedStatuses).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'At least one field must be provided',
  });

export const savedProblemIdParamsSchema = z.object({
  id: z.string().min(1),
});
