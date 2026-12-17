import { z } from 'zod';

export const inboxQuerySchema = z.object({
  category: z
    .enum(['all', 'unread', 'priority', 'new', 'in_progress', 'waiting', 'completed'])
    .default('all'),
  search: z.string().trim().max(100).optional(),
});

export const conversationIdParamsSchema = z.object({
  id: z.string().min(1),
});

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1, 'Message body is required').max(4000),
});

export const updateConversationSchema = z
  .object({
    isPinned: z.boolean().optional(),
    isArchived: z.boolean().optional(),
  })
  .refine((d) => d.isPinned !== undefined || d.isArchived !== undefined, {
    message: 'isPinned or isArchived must be provided',
  });

export const createConversationSchema = z.object({
  requestId: z.string().min(1).optional(),
  learnerId: z.string().min(1),
});
