import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { getMe } from './auth.service.js';

export async function updateMyUserProfile(userId, role, data) {
  if (role === 'ADMIN') {
    throw new AppError(403, 'FORBIDDEN', 'Admin accounts do not have a personal profile');
  }

  if (data.username) {
    const existing = await prisma.user.findFirst({
      where: {
        username: data.username,
        id: { not: userId },
      },
      select: { id: true },
    });
    if (existing) {
      throw new AppError(409, 'CONFLICT', 'Username is already taken. Please choose another.');
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        name: data.name,
        username: data.username,
        bio: data.bio ?? null,
        university: data.university ?? null,
        major: data.major ?? null,
        academicYear: data.academicYear ?? null,
        city: data.city ?? null,
        phone: data.phone || null,
        telegram: data.telegram || null,
        githubUrl: data.githubUrl || null,
        linkedinUrl: data.linkedinUrl || null,
        avatar: data.avatar ?? null,
        avatarPreset: data.avatarPreset || 'teal',
      },
    });

    if (
      role === 'LEARNER' &&
      (data.preferredLanguage !== undefined ||
        data.goal !== undefined ||
        data.level !== undefined)
    ) {
      await tx.learnerProfile.upsert({
        where: { userId },
        create: {
          userId,
          preferredLanguage: data.preferredLanguage || 'CPP',
          goal: data.goal || 'LEARN_FROM_ZERO',
          level: data.level || 'BEGINNER',
        },
        update: {
          ...(data.preferredLanguage !== undefined
            ? { preferredLanguage: data.preferredLanguage }
            : {}),
          ...(data.goal !== undefined ? { goal: data.goal } : {}),
          ...(data.level !== undefined ? { level: data.level } : {}),
        },
      });
    }
  });

  return getMe(userId);
}
