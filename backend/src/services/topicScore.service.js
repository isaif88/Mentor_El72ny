import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { getUserSubmissions } from './codeforces/index.js';
import { computeTopicScores } from './analysis/computeTopicScores.js';

// Keeps only tags that exist as Topic rows. The formula is in analysis/computeTopicScores.js.
export function calculateTopicScores(submissions, topics) {
  const topicIdByName = new Map(topics.map((t) => [t.name, t.id]));
  return computeTopicScores(submissions)
    .filter((t) => topicIdByName.has(t.name))
    .map((t) => ({ topicId: topicIdByName.get(t.name), ...t }));
}

export async function syncLearnerTopicScores(userId) {
  const profile = await prisma.learnerProfile.findUnique({
    where: { userId },
    select: { id: true, cfHandle: true, cfVerified: true },
  });

  if (!profile || !profile.cfVerified || !profile.cfHandle) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Codeforces handle must be verified before syncing topic scores'
    );
  }

  let submissions;
  try {
    submissions = await getUserSubmissions(profile.cfHandle, 1000, { fresh: true });
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError(503, 'CF_UNAVAILABLE', 'Failed to fetch submissions from Codeforces', {
      cause: err.message,
    });
  }

  const topics = await prisma.topic.findMany({
    select: { id: true, name: true },
  });

  const computed = calculateTopicScores(submissions, topics);

  await prisma.$transaction(async (tx) => {
    await tx.topicScore.deleteMany({
      where: { learnerProfileId: profile.id },
    });

    if (computed.length > 0) {
      await tx.topicScore.createMany({
        data: computed.map((item) => ({
          learnerProfileId: profile.id,
          topicId: item.topicId,
          score: item.score,
          solvedCount: item.solvedCount,
          failedCount: item.failedCount,
        })),
      });
    }
  });

  return { items: computed };
}
