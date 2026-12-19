import { Router } from 'express';
import * as helpRequestController from '../controllers/helpRequest.controller.js';
import { requireApprovedMentor, requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { blockInContestMode } from '../middleware/contestMode.js';
import { aiLimiter, aiUserLimiter, helpRequestLimiter } from '../middleware/rateLimit.js';
import {
  closeHelpRequestSchema,
  createHelpRequestSchema,
  helpRequestIdParamsSchema,
  hintFeedbackSchema,
  hintParamsSchema,
  listHelpRequestsQuerySchema,
  rateHelpRequestSchema,
  upsertHintSchema,
} from '../validators/helpRequest.validator.js';

const router = Router();

router.post(
  '/',
  requireAuth,
  requireRole('LEARNER'),
  blockInContestMode,
  helpRequestLimiter,
  validate({ body: createHelpRequestSchema }),
  helpRequestController.createHelpRequest
);

router.get(
  '/',
  requireAuth,
  validate({ query: listHelpRequestsQuerySchema }),
  helpRequestController.listHelpRequests
);

router.get(
  '/:id',
  requireAuth,
  validate({ params: helpRequestIdParamsSchema }),
  helpRequestController.getHelpRequestById
);

router.post(
  '/:id/claim',
  requireAuth,
  requireApprovedMentor,
  validate({ params: helpRequestIdParamsSchema }),
  helpRequestController.claimHelpRequest
);

router.post(
  '/:id/draft-hints',
  requireAuth,
  requireApprovedMentor,
  blockInContestMode,
  aiLimiter,
  aiUserLimiter,
  validate({ params: helpRequestIdParamsSchema }),
  helpRequestController.draftHints
);

router.put(
  '/:id/hints/:level',
  requireAuth,
  requireApprovedMentor,
  validate({ params: hintParamsSchema, body: upsertHintSchema }),
  helpRequestController.upsertHint
);

router.post(
  '/:id/hints/:level/send',
  requireAuth,
  requireApprovedMentor,
  blockInContestMode,
  validate({ params: hintParamsSchema }),
  helpRequestController.sendHint
);

router.post(
  '/:id/hints/:level/feedback',
  requireAuth,
  requireRole('LEARNER'),
  validate({ params: hintParamsSchema, body: hintFeedbackSchema }),
  helpRequestController.submitHintFeedback
);

router.post(
  '/:id/close',
  requireAuth,
  requireRole('LEARNER', 'MENTOR'),
  validate({ params: helpRequestIdParamsSchema, body: closeHelpRequestSchema }),
  helpRequestController.closeHelpRequest
);

router.post(
  '/:id/rating',
  requireAuth,
  requireRole('LEARNER'),
  validate({ params: helpRequestIdParamsSchema, body: rateHelpRequestSchema }),
  helpRequestController.rateHelpRequest
);

export default router;
