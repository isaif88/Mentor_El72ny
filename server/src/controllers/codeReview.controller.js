import * as codeReviewService from '../services/codeReview.service.js';

export async function listCodeReviews(_req, res, next) {
  try {
    const result = await codeReviewService.listCodeReviews();
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function createCodeReview(req, res, next) {
  try {
    const result = await codeReviewService.createCodeReview(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function addComment(req, res, next) {
  try {
    const result = await codeReviewService.addCodeReviewComment(
      req.params.id,
      req.user.id,
      req.body.comment
    );
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function deleteCodeReview(req, res, next) {
  try {
    const result = await codeReviewService.deleteCodeReview(req.params.id, req.user.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function deleteComment(req, res, next) {
  try {
    const result = await codeReviewService.deleteCodeReviewComment(
      req.params.id,
      req.params.commentId,
      req.user.id
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
