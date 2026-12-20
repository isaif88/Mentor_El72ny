import * as mentorService from '../services/mentor.service.js';
import * as mentorDiscoveryService from '../services/mentorDiscovery.service.js';
import * as inboxService from '../services/inbox.service.js';

export async function getMyProfile(req, res, next) {
  try {
    const profile = await mentorService.getMyMentorProfile(req.user.id);
    return res.json(profile);
  } catch (err) {
    return next(err);
  }
}

export async function updateMyTopics(req, res, next) {
  try {
    const profile = await mentorService.updateMyTopics(req.user.id, req.body.topicIds);
    return res.json(profile);
  } catch (err) {
    return next(err);
  }
}

export async function updateMyAvailability(req, res, next) {
  try {
    const profile = await mentorDiscoveryService.updateMentorAvailability(
      req.user.id,
      req.body
    );
    return res.json(profile);
  } catch (err) {
    return next(err);
  }
}

export async function getMyInbox(req, res, next) {
  try {
    const result = await inboxService.getMentorInbox(req.user.id, req.query);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getMyLearners(req, res, next) {
  try {
    const result = await mentorService.getMyLearners(req.user.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getMyPerformance(req, res, next) {
  try {
    const result = await mentorService.getMyPerformance(req.user.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getMyDashboard(req, res, next) {
  try {
    const result = await mentorService.getMyDashboard(req.user.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function listMentors(req, res, next) {
  try {
    const result = await mentorDiscoveryService.listPublicMentors({
      topic: req.query.topic,
      acceptingOnly: req.query.acceptingOnly === 'true',
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function recommendMentors(req, res, next) {
  try {
    const result = await mentorDiscoveryService.recommendMentors({
      topic: req.query.topic,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getMentorById(req, res, next) {
  try {
    const mentor = await mentorDiscoveryService.getPublicMentorById(req.params.id);
    return res.json(mentor);
  } catch (err) {
    return next(err);
  }
}
