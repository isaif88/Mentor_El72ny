import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { verifyJwt } from '../utils/jwt.js';

export function parseBearerToken(authHeader) {
  if (typeof authHeader !== 'string') return null;
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    return null;
  }
  return parts[1];
}

export async function requireAuth(req, _res, next) {
  try {
    const token = parseBearerToken(req.headers.authorization);
    if (!token) {
      return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'));
    }

    let payload;
    try {
      payload = verifyJwt(token);
    } catch {
      return next(new AppError(401, 'UNAUTHENTICATED', 'Invalid or expired token'));
    }

    if (!payload || typeof payload.sub !== 'string' || !payload.sub) {
      return next(new AppError(401, 'UNAUTHENTICATED', 'Invalid or expired token'));
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        role: true,
        isSuspended: true,
        emailVerified: true,
        tokenVersion: true,
      },
    });

    if (!user) {
      return next(new AppError(401, 'UNAUTHENTICATED', 'Invalid or expired token'));
    }

    if (typeof user.tokenVersion === 'number' && payload.tv !== user.tokenVersion) {
      return next(new AppError(401, 'UNAUTHENTICATED', 'Session has expired. Please sign in again'));
    }

    if (user.isSuspended) {
      return next(new AppError(403, 'FORBIDDEN', 'Account is suspended'));
    }

    if (user.emailVerified === false) {
      return next(new AppError(403, 'EMAIL_NOT_VERIFIED', 'Please verify your email address first'));
    }

    req.user = { id: user.id, role: user.role };
    return next();
  } catch {
    return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'));
  }
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'Insufficient permissions'));
    }
    return next();
  };
}

export async function requireApprovedMentor(req, _res, next) {
  try {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'));
    }
    if (req.user.role !== 'MENTOR') {
      return next(new AppError(403, 'FORBIDDEN', 'Insufficient permissions'));
    }
    const profile = await prisma.mentorProfile.findUnique({
      where: { userId: req.user.id },
      select: { status: true },
    });
    if (!profile || profile.status !== 'APPROVED') {
      return next(new AppError(403, 'FORBIDDEN', 'Approved mentor status required'));
    }
    return next();
  } catch (err) {
    return next(err);
  }
}
