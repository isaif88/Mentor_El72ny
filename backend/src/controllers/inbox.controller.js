import * as inboxService from '../services/inbox.service.js';

export async function getMentorInbox(req, res, next) {
  try {
    const result = await inboxService.getMentorInbox(req.user.id, req.query);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function createConversation(req, res, next) {
  try {
    const conv = await inboxService.getOrCreateConversation({
      requestId: req.body.requestId ?? null,
      learnerId: req.body.learnerId,
      mentorId: req.user.id,
    });
    return res.status(201).json({ conversation: conv });
  } catch (err) {
    return next(err);
  }
}

export async function listMessages(req, res, next) {
  try {
    const result = await inboxService.listMessages(req.user.id, req.params.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function sendMessage(req, res, next) {
  try {
    const result = await inboxService.sendMessage(
      req.user.id,
      req.params.id,
      req.body.body
    );
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function markRead(req, res, next) {
  try {
    const result = await inboxService.markConversationRead(req.user.id, req.params.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function updateConversation(req, res, next) {
  try {
    const result = await inboxService.updateConversation(
      req.user.id,
      req.params.id,
      req.body
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
