import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { signJwt } from '../utils/jwt.js';
import {
  sendEmailVerificationCodeEmail,
  sendPasswordResetEmail,
} from './email.service.js';

const BCRYPT_COST = 12;
const EMAIL_VERIFICATION_TTL_MINUTES = 10;
const EMAIL_VERIFICATION_RESEND_COOLDOWN_MS = 60 * 1000;
const EMAIL_VERIFICATION_MAX_ATTEMPTS = 5;
const DUMMY_BCRYPT_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6V6y0hI8XJm8k9o3P1K9z2w9Y5r1Q2m';

function hashVerificationCode(userId, code) {
  return crypto
    .createHash('sha256')
    .update(`${userId}:${String(code).trim()}`)
    .digest('hex');
}

async function issueAndSendVerificationCode(user, { enforceCooldown = false } = {}) {
  if (enforceCooldown) {
    const latest = await prisma.emailVerificationCode.findFirst({
      where: { userId: user.id, usedAt: null },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    if (
      latest &&
      Date.now() - latest.createdAt.getTime() < EMAIL_VERIFICATION_RESEND_COOLDOWN_MS
    ) {
      return false;
    }
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hashVerificationCode(user.id, code);
  const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TTL_MINUTES * 60 * 1000);

  await prisma.$transaction([
    prisma.emailVerificationCode.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.emailVerificationCode.create({
      data: {
        userId: user.id,
        codeHash,
        expiresAt,
      },
    }),
  ]);

  void sendEmailVerificationCodeEmail(
    user.email,
    user.name,
    code,
    EMAIL_VERIFICATION_TTL_MINUTES
  );
  return true;
}

function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    username: user.username || null,
    name: user.name,
    role: user.role,
    phone: user.phone || null,
    bio: user.bio || null,
    university: user.university || null,
    major: user.major || null,
    academicYear: user.academicYear || null,
    city: user.city || null,
    telegram: user.telegram || null,
    githubUrl: user.githubUrl || null,
    linkedinUrl: user.linkedinUrl || null,
    avatar: user.avatar || null,
    avatarPreset: user.avatarPreset || 'teal',
    inContest: Boolean(user.inContest),
    inContestId: user.inContestId || null,
    inContestName: user.inContestName || null,
  };
}

export async function register({ email, password, name, username, role }) {
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(409, 'CONFLICT', 'An account with this email already exists');
  }

  if (username) {
    const existingUsername = await prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });
    if (existingUsername) {
      throw new AppError(409, 'CONFLICT', 'Username is already taken. Please choose another.');
    }
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const autoActivateMentor =
    process.env.AUTO_ACTIVATE_MENTOR === 'true' && process.env.NODE_ENV !== 'production';

  const user = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        email,
        username: username || null,
        name,
        passwordHash,
        role,
        emailVerified: false,
      },
    });

    if (role === 'LEARNER') {
      await tx.learnerProfile.create({
        data: { userId: createdUser.id },
      });
    } else if (role === 'MENTOR') {
      await tx.mentorProfile.create({
        data: {
          userId: createdUser.id,
          status: autoActivateMentor ? 'APPROVED' : 'PENDING',
        },
      });
    }

    return createdUser;
  });

  await issueAndSendVerificationCode(user);

  return {
    requiresVerification: true,
    email: user.email,
    user: sanitizeUser(user),
    message: 'Verification code sent to your email',
  };
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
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

  const hashToCompare = user ? user.passwordHash : DUMMY_BCRYPT_HASH;
  const valid = await bcrypt.compare(password, hashToCompare);

  if (!user || !valid) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Invalid email or password');
  }

  if (user.isSuspended) {
    throw new AppError(403, 'FORBIDDEN', 'Account is suspended');
  }

  if (!user.emailVerified) {
    await issueAndSendVerificationCode(user, { enforceCooldown: true });
    throw new AppError(
      403,
      'EMAIL_NOT_VERIFIED',
      'Please verify your email address before signing in',
      { requiresVerification: true, email: user.email }
    );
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

  const token = signJwt(user);
  return { user: sanitizeUser(user), profile, token };
}

export async function getMe(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      username: true,
      name: true,
      role: true,
      isSuspended: true,
      phone: true,
      bio: true,
      university: true,
      major: true,
      academicYear: true,
      city: true,
      telegram: true,
      githubUrl: true,
      linkedinUrl: true,
      avatar: true,
      avatarPreset: true,
      inContest: true,
      inContestId: true,
      inContestName: true,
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
      ...sanitizeUser(user),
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

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash, tokenVersion: { increment: 1 } },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return { ok: true };
}

export async function logout(userId) {
  await prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
  });
  return { ok: true };
}

export async function loginWithGoogle({ idToken, role = 'LEARNER' }) {
  let tokenInfoRes;
  try {
    tokenInfoRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
      { signal: AbortSignal.timeout(10000) }
    );
  } catch {
    throw new AppError(503, 'AUTH_UNAVAILABLE', 'Unable to reach Google authentication service');
  }

  if (!tokenInfoRes.ok) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Invalid Google ID token');
  }

  const info = await tokenInfoRes.json();
  const configuredClientId = process.env.GOOGLE_CLIENT_ID;
  if (configuredClientId && info.aud !== configuredClientId) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Google token audience mismatch');
  }

  const isVerified = info.email_verified === 'true' || info.email_verified === true;
  if (!isVerified || !info.email) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Google account email is not verified');
  }

  const email = String(info.email).toLowerCase().trim();
  const name = String(info.name || email.split('@')[0]).trim().slice(0, 100);

  let user = await prisma.user.findUnique({
    where: { email },
    include: {
      learnerProfile: true,
      mentorProfile: {
        include: {
          topics: { include: { topic: { select: { id: true, name: true } } } },
        },
      },
    },
  });

  if (!user) {
    const randomHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), BCRYPT_COST);
    user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          name,
          passwordHash: randomHash,
          role,
          emailVerified: false,
        },
      });
      if (role === 'LEARNER') {
        await tx.learnerProfile.create({ data: { userId: created.id } });
      } else {
        await tx.mentorProfile.create({ data: { userId: created.id, status: 'PENDING' } });
      }
      return tx.user.findUnique({
        where: { id: created.id },
        include: {
          learnerProfile: true,
          mentorProfile: {
            include: {
              topics: { include: { topic: { select: { id: true, name: true } } } },
            },
          },
        },
      });
    });
  }

  if (user.isSuspended) {
    throw new AppError(403, 'FORBIDDEN', 'Account is suspended');
  }

  if (!user.emailVerified) {
    await issueAndSendVerificationCode(user, { enforceCooldown: true });
    return {
      requiresVerification: true,
      email: user.email,
      user: sanitizeUser(user),
      message: 'Verification code sent to your email',
    };
  }

  let profile = null;
  if (user.role === 'LEARNER') {
    profile = user.learnerProfile;
  } else if (user.role === 'MENTOR' && user.mentorProfile) {
    const { topics, ...rest } = user.mentorProfile;
    profile = { ...rest, topics: topics.map((mt) => mt.topic) };
  }

  const token = signJwt(user);
  return { user: sanitizeUser(user), profile, token };
}

export async function verifyEmail({ email, code }) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      learnerProfile: true,
      mentorProfile: {
        include: {
          topics: { include: { topic: { select: { id: true, name: true } } } },
        },
      },
    },
  });

  if (!user) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid verification code');
  }

  if (user.isSuspended) {
    throw new AppError(403, 'FORBIDDEN', 'Account is suspended');
  }

  const record = await prisma.emailVerificationCode.findFirst({
    where: { userId: user.id, usedAt: null },
    orderBy: { createdAt: 'desc' },
  });

  if (!record) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'No active verification code found. Please request a new code.'
    );
  }

  if (record.expiresAt.getTime() < Date.now()) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Verification code has expired. Please request a new one.'
    );
  }

  if (record.attempts >= EMAIL_VERIFICATION_MAX_ATTEMPTS) {
    throw new AppError(
      429,
      'RATE_LIMITED',
      'Too many incorrect attempts. Please request a new verification code.'
    );
  }

  const expectedHash = Buffer.from(record.codeHash, 'hex');
  const providedHash = Buffer.from(hashVerificationCode(user.id, code), 'hex');
  const matches =
    expectedHash.length === providedHash.length &&
    crypto.timingSafeEqual(expectedHash, providedHash);

  if (!matches) {
    await prisma.emailVerificationCode.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid verification code');
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true },
    }),
    prisma.emailVerificationCode.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  let profile = null;
  if (user.role === 'LEARNER') {
    profile = user.learnerProfile;
  } else if (user.role === 'MENTOR' && user.mentorProfile) {
    const { topics, ...rest } = user.mentorProfile;
    profile = { ...rest, topics: topics.map((mt) => mt.topic) };
  }

  const token = signJwt(user);
  return { user: sanitizeUser(user), profile, token };
}

export async function resendVerificationCode(email) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      name: true,
      emailVerified: true,
      isSuspended: true,
    },
  });

  if (user && !user.emailVerified && !user.isSuspended) {
    await issueAndSendVerificationCode(user, { enforceCooldown: true });
  }

  return {
    ok: true,
    message: 'If an unverified account exists, a new verification code has been sent.',
  };
}
