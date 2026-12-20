import { Router } from 'express';
import { z } from 'zod';
import * as assessmentController from '../controllers/assessment.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  applyMentorSchema,
  startAssessmentSchema,
  submitAssessmentSchema,
  uploadRecordingSchema,
} from '../validators/assessment.validator.js';

const router = Router();

router.use(requireAuth);

router.post(
  '/apply',
  requireRole('LEARNER'),
  validate({ body: applyMentorSchema }),
  assessmentController.applyForMentor
);

router.get('/', assessmentController.listAssessments);

router.post(
  '/:id/start',
  requireRole('LEARNER'),
  validate({ params: z.object({ id: z.string().min(1) }), body: startAssessmentSchema }),
  assessmentController.startAssessment
);

router.post(
  '/attempts/:attemptId/submit',
  requireRole('LEARNER'),
  validate({ params: z.object({ attemptId: z.string().min(1) }), body: submitAssessmentSchema }),
  assessmentController.submitAssessment
);

router.get(
  '/attempts/:attemptId/result',
  validate({ params: z.object({ attemptId: z.string().min(1) }) }),
  assessmentController.getAttemptResult
);

router.post(
  '/attempts/:attemptId/recordings',
  validate({ params: z.object({ attemptId: z.string().min(1) }), body: uploadRecordingSchema }),
  assessmentController.uploadRecording
);

export default router;
