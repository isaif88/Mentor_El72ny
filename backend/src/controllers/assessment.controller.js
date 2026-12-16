import * as assessmentService from '../services/assessment.service.js';

export async function applyForMentor(req, res, next) {
  try {
    const result = await assessmentService.applyForMentor(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function listAssessments(_req, res, next) {
  try {
    const result = await assessmentService.listActiveAssessments();
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function startAssessment(req, res, next) {
  try {
    const result = await assessmentService.startAssessment(
      req.user.id,
      req.params.id,
      req.body
    );
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function submitAssessment(req, res, next) {
  try {
    const result = await assessmentService.submitAssessment(
      req.user.id,
      req.params.attemptId,
      req.body
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getAttemptResult(req, res, next) {
  try {
    const result = await assessmentService.getAttemptResult(
      req.user.id,
      req.user.role,
      req.params.attemptId
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function uploadRecording(req, res, next) {
  try {
    const result = await assessmentService.uploadAttemptRecording(
      req.user.id,
      req.params.attemptId,
      req.body
    );
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}
