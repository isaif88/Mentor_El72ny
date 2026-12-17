import * as codeforcesVerifyService from '../services/codeforcesVerify.service.js';

export async function startVerification(req, res, next) {
  try {
    const result = await codeforcesVerifyService.startVerification(
      req.user.id,
      req.body.handle
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function checkVerification(req, res, next) {
  try {
    const result = await codeforcesVerifyService.checkVerification(
      req.user.id,
      req.user.role
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
