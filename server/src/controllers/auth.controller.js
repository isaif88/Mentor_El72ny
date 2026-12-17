import * as authService from '../services/auth.service.js';

export async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function me(req, res, next) {
  try {
    const result = await authService.getMe(req.user.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function logout(_req, res) {
  return res.json({ ok: true });
}

export async function requestPasswordReset(req, res, next) {
  try {
    const result = await authService.requestPasswordReset(req.body.email);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function confirmPasswordReset(req, res, next) {
  try {
    const result = await authService.confirmPasswordReset(
      req.body.token,
      req.body.newPassword
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
