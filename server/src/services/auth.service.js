import crypto from 'crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { sendPasswordResetEmail } from './email.service.js';

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ sub: user.id, role: user.role }, secret, { expiresIn });
}

function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export async function register({ email, password, name, role }) {
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(409, 'CONFLICT', 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        email,
        name,
        passwordHash,
        role,
      },
    });

    if (role === 'LEARNER') {
      await tx.learnerProfile.create({
        data: { userId: createdUser.id },
      });
    } else if (role === 'MENTOR') {
      await tx.mentorProfile.create({
        data: { userId: createdUser.id, status: 'PENDING' },
      });
    }

    return createdUser;
  });

  const token = signToken(user);
  return { user: sanitizeUser(user), token };
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Invalid email or password');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Invalid email or password');
  }

  if (user.isSuspended) {
    throw new AppError(403, 'FORBIDDEN', 'Account is suspended');
  }

  const token = signToken(user);
  return { user: sanitizeUser(user), token };
}

export async function getMe(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isSuspended: true,
      createdAt: true,
      learnerProfile: true,
      mentorProfile: {
        include: {
          topics: {
            include: {
              topic: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }

  let profile = null;
  if (user.role === 'LEARNER') {
    profile = user.learnerProfile;
  } else if (user.role === 'MENTOR' && user.mentorProfile) {
    const { topics, ...rest } = user.mentorProfile;
    profile = {
      ...rest,
      topics: topics.map((mt) => mt.topic),
    };
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      isSuspended: user.isSuspended,
      createdAt: user.createdAt,
    },
    profile,
  };
}

export async function requestPasswordReset(email) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, isSuspended: true },
  });

  if (user && !user.isSuspended) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    void sendPasswordResetEmail(user.email, user.name, rawToken);
  }

  return { ok: true };
}

export async function confirmPasswordReset(token, newPassword) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
  });

  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid or expired password reset token');
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return { ok: true };
}
