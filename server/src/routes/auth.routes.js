import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter, loginEmailLimiter } from '../middleware/rateLimit.js';
import {
  googleLoginSchema,
  loginSchema,
  passwordResetConfirmSchema,
  passwordResetRequestSchema,
  registerSchema,
  resendVerificationSchema,
  verifyEmailSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', authLimiter, validate({ body: registerSchema }), authController.register);
router.post('/login', authLimiter, loginEmailLimiter, validate({ body: loginSchema }), authController.login);
router.post('/google', authLimiter, validate({ body: googleLoginSchema }), authController.googleLogin);
router.post('/verify-email', authLimiter, validate({ body: verifyEmailSchema }), authController.verifyEmail);
router.post(
  '/resend-verification',
  authLimiter,
  validate({ body: resendVerificationSchema }),
  authController.resendVerification
);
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
