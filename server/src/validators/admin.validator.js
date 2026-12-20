import { z } from 'zod';

const emptyToUndefined = (val) => (val === '' || val === null ? undefined : val);

export const listMentorsQuerySchema = z.object({
  status: z.preprocess(emptyToUndefined, z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional()),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const mentorIdParamsSchema = z.object({
  id: z.string().min(1),
});

export const rejectMentorSchema = z.object({
  reason: z.string().trim().min(1, 'Rejection reason is required').max(1000),
}).strict();

export const setContestModeSchema = z.object({
  enabled: z.boolean(),
}).strict();

export const listUsersQuerySchema = z.object({
  role: z.preprocess(emptyToUndefined, z.enum(['LEARNER', 'MENTOR', 'ADMIN']).optional()),
  search: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const updateUserStatusSchema = z.object({
  isSuspended: z.boolean(),
  reason: z.string().trim().min(1, 'Reason is required').max(1000),
}).strict();

export const reassignRequestSchema = z.object({
  mentorId: z.string().min(1),
}).strict();

export const scheduleReassessmentSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
  deadlineDays: z.coerce.number().int().min(1).max(90).default(7),
}).strict();

export const completeReassessmentSchema = z.object({
  status: z.enum(['PASSED', 'FAILED', 'EXPIRED']),
  score: z.coerce.number().int().min(0).max(100).optional(),
}).strict();

export const topicPrerequisiteSchema = z.object({
  topicId: z.string().min(1),
  prerequisiteTopicId: z.string().min(1),
}).strict();

export const approveApplicationSchema = z.object({
  reviewNote: z.string().trim().max(1000).optional(),
}).strict();

export const updatePassingScoreSchema = z.object({
  passingScore: z.coerce.number().int().min(1).max(100),
}).strict();
