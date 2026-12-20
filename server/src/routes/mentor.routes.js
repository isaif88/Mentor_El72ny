import { Router } from 'express';
import { z } from 'zod';
import * as mentorController from '../controllers/mentor.controller.js';
import { requireApprovedMentor, requireAuth, requireRole } from '../middleware/auth.js';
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
router.get('/me/dashboard', requireAuth, requireRole('MENTOR'), mentorController.getMyDashboard);
router.get('/me/performance', requireAuth, requireRole('MENTOR'), mentorController.getMyPerformance);
router.get('/my-learners', requireAuth, requireRole('MENTOR'), mentorController.getMyLearners);
router.put(
  '/me/topics',
  requireAuth,
  requireApprovedMentor,
  validate({ body: updateMentorTopicsSchema }),
  mentorController.updateMyTopics
);
router.patch(
  '/me/availability',
  requireAuth,
  requireApprovedMentor,
  validate({ body: updateAvailabilitySchema }),
  mentorController.updateMyAvailability
);
router.get(
  '/inbox',
  requireAuth,
  requireApprovedMentor,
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
