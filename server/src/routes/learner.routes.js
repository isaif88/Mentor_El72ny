import { Router } from 'express';
import * as learnerController from '../controllers/learner.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { updateLearnerProfileSchema } from '../validators/learner.validator.js';
import {
  createSavedProblemSchema,
  listSavedProblemsQuerySchema,
  savedProblemIdParamsSchema,
  updateSavedProblemSchema,
} from '../validators/savedProblem.validator.js';

const router = Router();
const refreshLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 1, keyPrefix: 'skill' });

router.use(requireAuth, requireRole('LEARNER'));

router.patch(
  '/me/profile',
  validate({ body: updateLearnerProfileSchema }),
  learnerController.updateMyProfile
);

router.post('/me/sync-topics', learnerController.syncMyTopics);
router.get('/me/skill-profile', learnerController.getMySkillProfile);
router.post(
  '/me/skill-profile/refresh',
  refreshLimiter,
  learnerController.refreshMySkillProfile
);
router.get('/me/dashboard', learnerController.getMyDashboard);
router.get('/me/analytics', learnerController.getMyAnalytics);
router.get('/me/learning-path', learnerController.getMyLearningPath);
router.get('/me/recommended-mentors', learnerController.getMyRecommendedMentors);

router.get(
  '/me/saved-problems',
  validate({ query: listSavedProblemsQuerySchema }),
  learnerController.listSavedProblems
);
router.post(
  '/me/saved-problems',
  validate({ body: createSavedProblemSchema }),
  learnerController.createSavedProblem
);
router.patch(
  '/me/saved-problems/:id',
  validate({ params: savedProblemIdParamsSchema, body: updateSavedProblemSchema }),
  learnerController.updateSavedProblem
);
router.delete(
  '/me/saved-problems/:id',
  validate({ params: savedProblemIdParamsSchema }),
  learnerController.deleteSavedProblem
);

export default router;
