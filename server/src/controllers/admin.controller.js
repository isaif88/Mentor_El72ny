import * as adminService from '../services/admin.service.js';
import * as assessmentService from '../services/assessment.service.js';
import * as reassessmentService from '../services/reassessment.service.js';
import * as learningPathService from '../services/learningPath.service.js';

export async function listMentors(req, res, next) {
  try {
    const result = await adminService.listMentors(req.query);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function approveMentor(req, res, next) {
  try {
    const mentor = await adminService.approveMentor(req.params.id);
    return res.json(mentor);
  } catch (err) {
    return next(err);
  }
}

export async function rejectMentor(req, res, next) {
  try {
    const mentor = await adminService.rejectMentor(req.params.id, req.body.reason);
    return res.json(mentor);
  } catch (err) {
    return next(err);
  }
}

export async function getContestMode(_req, res, next) {
  try {
    const result = await adminService.getContestMode();
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function setContestMode(req, res, next) {
  try {
    const result = await adminService.setContestMode(req.body.enabled);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getDashboard(_req, res, next) {
  try {
    const result = await adminService.getAdminDashboard();
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const result = await adminService.listUsers(req.query);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    const result = await adminService.updateUserStatus(
      req.user.id,
      req.params.id,
      req.body
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function reassignHelpRequest(req, res, next) {
  try {
    const result = await adminService.reassignHelpRequest(
      req.user.id,
      req.params.id,
      req.body.mentorId
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function listAuditLogs(req, res, next) {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 30;
    const result = await adminService.listAuditLogs({ page, limit });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function createAssessment(req, res, next) {
  try {
    const result = await assessmentService.createAssessment(req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function deleteUser(req, res, next) {
  try {
    const result = await adminService.deleteUser(req.user.id, req.params.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function updateAssessmentPassingScore(req, res, next) {
  try {
    const result = await adminService.updateAssessmentPassingScore(
      req.user.id,
      req.params.id,
      req.body.passingScore
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function listMentorApplications(_req, res, next) {
  try {
    const result = await adminService.listMentorApplications();
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function approveMentorApplication(req, res, next) {
  try {
    const result = await assessmentService.approveMentorApplication(
      req.user.id,
      req.params.id,
      req.body.reviewNote
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function scheduleReassessment(req, res, next) {
  try {
    const result = await reassessmentService.scheduleReassessment(
      req.user.id,
      req.params.id,
      req.body
    );
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function listReassessments(_req, res, next) {
  try {
    const result = await adminService.listReassessments();
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function completeReassessment(req, res, next) {
  try {
    const result = await reassessmentService.completeReassessment(
      req.user.id,
      req.params.id,
      req.body
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function addTopicPrerequisite(req, res, next) {
  try {
    const result = await learningPathService.addTopicPrerequisite(
      req.body.topicId,
      req.body.prerequisiteTopicId
    );
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function removeTopicPrerequisite(req, res, next) {
  try {
    const result = await learningPathService.removeTopicPrerequisite(
      req.body.topicId,
      req.body.prerequisiteTopicId
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getRecording(req, res, next) {
  try {
    const { meta, buffer } = await adminService.getRecordingForAdmin(
      req.user.id,
      req.params.id
    );
    res.setHeader('Content-Type', meta.mimeType);
    return res.send(buffer);
  } catch (err) {
    return next(err);
  }
}

export async function listLearners(_req, res, next) {
  try {
    const result = await adminService.listLearners();
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function listAssessmentResults(_req, res, next) {
  try {
    const result = await adminService.listAssessmentResults();
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
