import { Router } from 'express';
import * as resourceController from '../controllers/resource.controller.js';
import { validate } from '../middleware/validate.js';
import { listResourcesQuerySchema } from '../validators/resource.validator.js';

const router = Router();

router.get(
  '/',
  validate({ query: listResourcesQuerySchema }),
  resourceController.listResources
);

export default router;
