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

export async function logout(req, res, next) {
  try {
    await authService.logout(req.user.id);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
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

export async function googleLogin(req, res, next) {
  try {
    const result = await authService.loginWithGoogle(req.body);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function verifyEmail(req, res, next) {
  try {
    const result = await authService.verifyEmail(req.body);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function resendVerification(req, res, next) {
  try {
    const result = await authService.resendVerificationCode(req.body.email);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
