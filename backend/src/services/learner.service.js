import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';

export async function updateMyProfile(userId, updates) {
  const existing = await prisma.learnerProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Learner profile not found');
  }

  return prisma.learnerProfile.update({
    where: { userId },
    data: updates,
  });
}
