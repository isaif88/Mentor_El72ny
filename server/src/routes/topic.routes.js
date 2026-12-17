import { Router } from 'express';
import * as topicController from '../controllers/topic.controller.js';

const router = Router();

router.get('/', topicController.listTopics);

export default router;
