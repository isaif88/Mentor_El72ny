import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';

export function getDataConfidence(attempts) {
  if (attempts < 3) return 'INSUFFICIENT_DATA';
  if (attempts < 6) return 'LOW';
  if (attempts < 15) return 'MEDIUM';
  return 'HIGH';
}

export async function getLearnerAnalytics(userId) {
  const profile = await prisma.learnerProfile.findUnique({
    where: { userId },
    select: { id: true, cfHandle: true, cfVerified: true, level: true, goal: true },
  });

  if (!profile) {
    throw new AppError(404, 'NOT_FOUND', 'Learner profile not found');
  }

  const scores = await prisma.topicScore.findMany({
    where: { learnerProfileId: profile.id },
    include: { topic: { select: { id: true, name: true } } },
    orderBy: { score: 'asc' },
  });

  const topicBreakdown = scores.map((s) => {
    const attempts = s.solvedCount + s.failedCount;
    const confidence = getDataConfidence(attempts);
    return {
      topicId: s.topic.id,
      name: s.topic.name,
      score: s.score,
      solvedCount: s.solvedCount,
      failedCount: s.failedCount,
      attempts,
      confidence,
      isWeak: confidence !== 'INSUFFICIENT_DATA' && s.score < 60,
    };
  });

  const weakTopics = topicBreakdown.filter((t) => t.isWeak);
  const strongTopics = topicBreakdown.filter(
    (t) => t.confidence !== 'INSUFFICIENT_DATA' && t.score >= 75
  );

  return {
    cfHandle: profile.cfHandle,
    cfVerified: profile.cfVerified,
    topicBreakdown,
    weakTopics,
    strongTopics,
  };
}

export async function getLearnerDashboard(userId) {
  const [analytics, openRequests, totalRequests, upsolveTodo, savedCounts] =
    await Promise.all([
      getLearnerAnalytics(userId),
      prisma.helpRequest.count({
        where: { learnerId: userId, status: { in: ['OPEN', 'ASSIGNED', 'ANSWERED'] } },
      }),
      prisma.helpRequest.count({ where: { learnerId: userId } }),
      prisma.upsolveItem.count({ where: { learnerId: userId, status: 'TODO' } }),
      prisma.savedProblem.groupBy({
        by: ['status'],
        where: { learnerId: userId },
        _count: { _all: true },
      }),
    ]);

  return {
    analytics,
    activity: {
      openHelpRequests: openRequests,
      totalHelpRequests: totalRequests,
      upsolveTodoCount: upsolveTodo,
      savedProblemsByStatus: Object.fromEntries(
        savedCounts.map((row) => [row.status, row._count._all])
      ),
    },
  };
}
