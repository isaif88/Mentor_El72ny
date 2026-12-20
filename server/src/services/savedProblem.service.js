import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';

export async function listSavedProblems(learnerId, { topicName, difficulty, status }) {
  const where = { learnerId };
  if (topicName) where.topicName = topicName;
  if (difficulty !== undefined) where.difficulty = difficulty;
  if (status) where.status = status;

  const items = await prisma.savedProblem.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
  });

  return { items };
}

export async function createSavedProblem(learnerId, data) {
  const normalizedIndex = data.problemIndex ? data.problemIndex.toUpperCase() : null;
  const existing = await prisma.savedProblem.findFirst({
    where: { learnerId, url: data.url },
  });

  if (existing) {
    const item = await prisma.savedProblem.update({
      where: { id: existing.id },
      data: {
        contestId: data.contestId ?? existing.contestId,
        problemIndex: normalizedIndex ?? existing.problemIndex,
        title: data.title || existing.title,
        topicName: data.topicName ?? existing.topicName,
        difficulty: data.difficulty ?? existing.difficulty,
        notes: data.notes ?? existing.notes,
        status: data.status ?? existing.status,
      },
    });
    return { item, alreadySaved: true };
  }

  const item = await prisma.savedProblem.create({
    data: {
      learnerId,
      contestId: data.contestId ?? null,
      problemIndex: normalizedIndex,
      title: data.title,
      url: data.url,
      topicName: data.topicName ?? null,
      difficulty: data.difficulty ?? null,
      notes: data.notes ?? null,
      status: data.status ?? 'SAVED',
    },
  });

  return { item };
}

export async function updateSavedProblem(learnerId, id, updates) {
  const existing = await prisma.savedProblem.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Saved problem not found');
  }
  if (existing.learnerId !== learnerId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not own this saved problem');
  }

  const item = await prisma.savedProblem.update({
    where: { id },
    data: updates,
  });

  return { item };
}

export async function deleteSavedProblem(learnerId, id) {
  const existing = await prisma.savedProblem.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Saved problem not found');
  }
  if (existing.learnerId !== learnerId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not own this saved problem');
  }

  await prisma.savedProblem.delete({ where: { id } });
  return { deleted: true };
}
