import * as learnerService from '../services/learner.service.js';
import * as topicScoreService from '../services/topicScore.service.js';
import * as analyticsService from '../services/analytics.service.js';
import * as learningPathService from '../services/learningPath.service.js';
import * as savedProblemService from '../services/savedProblem.service.js';
import * as skillProfileService from '../services/analysis/skillProfile.js';
import * as recommendedMentorsService from '../services/recommendedMentors.service.js';

export async function updateMyProfile(req, res, next) {
  try {
    const profile = await learnerService.updateMyProfile(req.user.id, req.body);
    return res.json(profile);
  } catch (err) {
    return next(err);
  }
}

export async function syncMyTopics(req, res, next) {
  try {
    const result = await topicScoreService.syncLearnerTopicScores(req.user.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getMySkillProfile(req, res, next) {
  try {
    return res.json(await skillProfileService.getSkillProfile(req.user.id));
  } catch (err) {
    return next(err);
  }
}

export async function refreshMySkillProfile(req, res, next) {
  try {
    return res.json(await skillProfileService.refreshSkillProfile(req.user.id));
  } catch (err) {
    return next(err);
  }
}

export async function getMyDashboard(req, res, next) {
  try {
    const result = await analyticsService.getLearnerDashboard(req.user.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getMyAnalytics(req, res, next) {
  try {
    const result = await analyticsService.getLearnerAnalytics(req.user.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getMyRecommendedMentors(req, res, next) {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 5, 1), 20);
    return res.json(await recommendedMentorsService.getRecommendedMentors(req.user.id, limit));
  } catch (err) {
    return next(err);
  }
}

export async function getMyLearningPath(req, res, next) {
  try {
    const result = await learningPathService.getLearnerLearningPath(req.user.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function listSavedProblems(req, res, next) {
  try {
    const result = await savedProblemService.listSavedProblems(req.user.id, req.query);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function createSavedProblem(req, res, next) {
  try {
    const result = await savedProblemService.createSavedProblem(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function updateSavedProblem(req, res, next) {
  try {
    const result = await savedProblemService.updateSavedProblem(
      req.user.id,
      req.params.id,
      req.body
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function deleteSavedProblem(req, res, next) {
  try {
    const result = await savedProblemService.deleteSavedProblem(req.user.id, req.params.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
