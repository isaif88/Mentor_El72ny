import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { getUserInfo } from '../codeforces/index.js';
import { syncLearnerTopicScores } from '../topicScore.service.js';
import { strengthOf } from './computeTopicScores.js';

export async function getSkillProfile(userId) {
  const profile = await prisma.learnerProfile.findUnique({
    where: { userId },
    include: { topicScores: { include: { topic: true }, orderBy: { score: 'asc' } } },
  });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Learner profile not found');

  // The rating is not stored for learners. If Codeforces is down, still show the scores.
  let cfRating = null;
  if (profile.cfVerified && profile.cfHandle) {
    cfRating = await getUserInfo(profile.cfHandle).then((u) => u.rating, () => null);
  }

  const dates = profile.topicScores.map((s) => s.updatedAt.getTime());
  return {
    cfHandle: profile.cfHandle,
    cfRating,
    topics: profile.topicScores.map((s) => ({
      topicId: s.topicId,
      name: s.topic.name,
      score: s.score,
      solvedCount: s.solvedCount,
      failedCount: s.failedCount,
      strength: strengthOf(s.score, s.solvedCount + s.failedCount),
    })),
    updatedAt: dates.length ? new Date(Math.max(...dates)).toISOString() : null,
  };
}

export async function refreshSkillProfile(userId) {
  await syncLearnerTopicScores(userId);
  return getSkillProfile(userId);
}
