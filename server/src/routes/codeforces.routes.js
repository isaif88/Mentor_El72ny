import { Router } from 'express';
import * as codeforcesController from '../controllers/codeforces.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { contestStatusSchema, startVerifySchema } from '../validators/codeforces.validator.js';

const router = Router();

router.get('/contests', requireAuth, codeforcesController.listContests);
router.get('/problems', requireAuth, codeforcesController.listProblems);

router.use(requireAuth, requireRole('LEARNER', 'MENTOR'));

router.post(
  '/contest-status',
  validate({ body: contestStatusSchema }),
  codeforcesController.setContestStatus
);

router.post(
  '/verify/start',
  validate({ body: startVerifySchema }),
  codeforcesController.startVerification
);

router.post('/verify/check', codeforcesController.checkVerification);

export default router;
