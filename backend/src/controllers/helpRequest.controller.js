import * as helpRequestService from '../services/helpRequest.service.js';

export async function createHelpRequest(req, res, next) {
  try {
    const result = await helpRequestService.createHelpRequest(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function listHelpRequests(req, res, next) {
  try {
    const result = await helpRequestService.listHelpRequests(req.user, req.query);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getHelpRequestById(req, res, next) {
  try {
    const result = await helpRequestService.getHelpRequestById(req.user, req.params.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function claimHelpRequest(req, res, next) {
  try {
    const result = await helpRequestService.claimHelpRequest(req.user.id, req.params.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function upsertHint(req, res, next) {
  try {
    const result = await helpRequestService.upsertHint(
      req.user.id,
      req.params.id,
      req.params.level,
      req.body.finalText
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function sendHint(req, res, next) {
  try {
    const result = await helpRequestService.sendHint(
      req.user.id,
      req.params.id,
      req.params.level
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function submitHintFeedback(req, res, next) {
  try {
    const result = await helpRequestService.submitHintFeedback(
      req.user.id,
      req.params.id,
      req.params.level,
      req.body.feedback
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function closeHelpRequest(req, res, next) {
  try {
    const result = await helpRequestService.closeHelpRequest(
      req.user,
      req.params.id,
      req.body.solved
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function rateHelpRequest(req, res, next) {
  try {
    const result = await helpRequestService.rateHelpRequest(
      req.user.id,
      req.params.id,
      req.body
    );
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function draftHints(req, res, next) {
  try {
    const result = await helpRequestService.draftHintsForRequest(
      req.user.id,
      req.params.id
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
