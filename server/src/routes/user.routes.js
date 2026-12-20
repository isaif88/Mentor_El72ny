import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateUserProfileSchema } from '../validators/user.validator.js';

const router = Router();

router.patch(
  '/me/profile',
  requireAuth,
  requireRole('LEARNER', 'MENTOR'),
  validate({ body: updateUserProfileSchema }),
  userController.updateMyProfile
);

export default router;
