import { Router } from 'express';
import * as codeReviewController from '../controllers/codeReview.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  codeReviewCommentParamsSchema,
  codeReviewIdParamsSchema,
  createCodeReviewCommentSchema,
  createCodeReviewSchema,
} from '../validators/codeReview.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', codeReviewController.listCodeReviews);

router.post(
  '/',
  requireRole('LEARNER'),
  validate({ body: createCodeReviewSchema }),
  codeReviewController.createCodeReview
);

router.post(
  '/:id/comments',
  requireRole('MENTOR'),
  validate({ params: codeReviewIdParamsSchema, body: createCodeReviewCommentSchema }),
  codeReviewController.addComment
);

router.delete(
  '/:id',
  requireRole('ADMIN'),
  validate({ params: codeReviewIdParamsSchema }),
  codeReviewController.deleteCodeReview
);

router.delete(
  '/:id/comments/:commentId',
  requireRole('ADMIN'),
  validate({ params: codeReviewCommentParamsSchema }),
  codeReviewController.deleteComment
);

export default router;
