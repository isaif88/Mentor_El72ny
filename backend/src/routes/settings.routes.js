import { Router } from 'express';
import * as adminController from '../controllers/admin.controller.js';

const router = Router();

router.get('/contest-mode', adminController.getContestMode);

export default router;
