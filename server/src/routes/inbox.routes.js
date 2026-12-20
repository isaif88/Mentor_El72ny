import { Router } from 'express';
import * as inboxController from '../controllers/inbox.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { blockInContestMode } from '../middleware/contestMode.js';
import { validate } from '../middleware/validate.js';
import {
  conversationIdParamsSchema,
  createConversationSchema,
  sendMessageSchema,
  updateConversationSchema,
} from '../validators/inbox.validator.js';

const router = Router();

router.use(requireAuth);

router.post(
  '/',
  blockInContestMode,
  validate({ body: createConversationSchema }),
  inboxController.createConversation
);

router.get(
  '/:id/messages',
  validate({ params: conversationIdParamsSchema }),
  inboxController.listMessages
);

router.post(
  '/:id/messages',
  blockInContestMode,
  validate({ params: conversationIdParamsSchema, body: sendMessageSchema }),
  inboxController.sendMessage
);

router.post(
  '/:id/read',
  validate({ params: conversationIdParamsSchema }),
  inboxController.markRead
);

router.patch(
  '/:id',
  validate({ params: conversationIdParamsSchema, body: updateConversationSchema }),
  inboxController.updateConversation
);

export default router;
