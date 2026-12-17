import { Router } from 'express';
import * as upsolveController from '../controllers/upsolve.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createUpsolveSchema,
  listUpsolveQuerySchema,
  updateUpsolveSchema,
  upsolveIdParamsSchema,
} from '../validators/upsolve.validator.js';

const router = Router();

router.use(requireAuth, requireRole('LEARNER'));

router.get(
  '/',
  validate({ query: listUpsolveQuerySchema }),
  upsolveController.listUpsolveItems
);

router.post(
  '/',
  validate({ body: createUpsolveSchema }),
  upsolveController.createUpsolveItem
);

router.patch(
  '/:id',
  validate({ params: upsolveIdParamsSchema, body: updateUpsolveSchema }),
  upsolveController.updateUpsolveItem
);

export default router;
