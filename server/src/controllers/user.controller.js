import * as userService from '../services/user.service.js';

export async function updateMyProfile(req, res, next) {
  try {
    const result = await userService.updateMyUserProfile(
      req.user.id,
      req.user.role,
      req.body
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
