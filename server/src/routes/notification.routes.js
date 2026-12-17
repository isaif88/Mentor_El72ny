import { Router } from 'express';
import { z } from 'zod';
import * as notificationController from '../controllers/notification.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);

router.get('/', notificationController.listNotifications);
router.post('/read-all', notificationController.markAllRead);
router.patch(
  '/:id/read',
  validate({ params: z.object({ id: z.string().min(1) }) }),
  notificationController.markRead
);

export default router;
