import { Router } from 'express';
import { z } from 'zod';
import * as mentorController from '../controllers/mentor.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  updateAvailabilitySchema,
  updateMentorTopicsSchema,
} from '../validators/mentor.validator.js';
import { inboxQuerySchema } from '../validators/inbox.validator.js';

const router = Router();

router.get('/', requireAuth, mentorController.listMentors);
router.get('/recommendations', requireAuth, mentorController.recommendMentors);

router.get('/me', requireAuth, requireRole('MENTOR'), mentorController.getMyProfile);
router.put(
  '/me/topics',
  requireAuth,
  requireRole('MENTOR'),
  validate({ body: updateMentorTopicsSchema }),
  mentorController.updateMyTopics
);
router.patch(
  '/me/availability',
  requireAuth,
  requireRole('MENTOR'),
  validate({ body: updateAvailabilitySchema }),
  mentorController.updateMyAvailability
);
router.get(
  '/inbox',
  requireAuth,
  requireRole('MENTOR'),
  validate({ query: inboxQuerySchema }),
  mentorController.getMyInbox
);

router.get(
  '/:id',
  requireAuth,
  validate({ params: z.object({ id: z.string().min(1) }) }),
  mentorController.getMentorById
);

export default router;
