import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { getProblem } from './codeforces/index.js';

export async function listUpsolveItems(learnerId, { status }) {
  const where = { learnerId };
  if (status) where.status = status;

  const items = await prisma.upsolveItem.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  });

  return { items };
}

export async function createUpsolveItem(learnerId, { contestId, problemIndex }) {
  const normalizedIndex = problemIndex.trim().toUpperCase();

  const existing = await prisma.upsolveItem.findUnique({
    where: {
      learnerId_contestId_problemIndex: {
        learnerId,
        contestId,
        problemIndex: normalizedIndex,
      },
    },
  });

  if (existing) {
    throw new AppError(409, 'CONFLICT', 'Problem is already in your upsolve list');
  }

  let problemName = null;
  try {
    const problem = await getProblem(contestId, normalizedIndex);
    problemName = problem.name;
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError(503, 'CF_UNAVAILABLE', 'Failed to fetch problem from Codeforces', {
      cause: err.message,
    });
  }

  const item = await prisma.upsolveItem.create({
    data: {
      learnerId,
      contestId,
      problemIndex: normalizedIndex,
      problemName,
      status: 'TODO',
    },
  });

  return { item };
}

export async function updateUpsolveItem(learnerId, itemId, status) {
  const existing = await prisma.upsolveItem.findUnique({
    where: { id: itemId },
  });

  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Upsolve item not found');
  }
  if (existing.learnerId !== learnerId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not own this upsolve item');
  }

  const item = await prisma.upsolveItem.update({
    where: { id: itemId },
    data: { status },
  });

  return { item };
}
