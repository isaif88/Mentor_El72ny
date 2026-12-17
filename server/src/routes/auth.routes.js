import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import {
  loginSchema,
  passwordResetConfirmSchema,
  passwordResetRequestSchema,
  registerSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', authLimiter, validate({ body: registerSchema }), authController.register);
router.post('/login', authLimiter, validate({ body: loginSchema }), authController.login);
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.me);
router.post(
  '/password-reset/request',
  authLimiter,
  validate({ body: passwordResetRequestSchema }),
  authController.requestPasswordReset
);
router.post(
  '/password-reset/confirm',
  authLimiter,
  validate({ body: passwordResetConfirmSchema }),
  authController.confirmPasswordReset
);

export default router;
