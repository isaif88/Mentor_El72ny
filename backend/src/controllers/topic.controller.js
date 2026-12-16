import * as topicService from '../services/topic.service.js';

export async function listTopics(_req, res, next) {
  try {
    const result = await topicService.listTopics();
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
