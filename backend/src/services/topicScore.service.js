import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { getUserSubmissions } from './codeforces/index.js';

/**
 * Compute per-topic scores from a learner's Codeforces submissions.
 * Rule:
 * - Deduplicate submissions by problem (contestId + index).
 * - A problem with at least one verdict === 'OK' adds +1 to solvedCount for each matching topic tag.
 * - A problem with no 'OK' verdict and at least one failed verdict adds +1 to failedCount for each matching topic tag.
 * - score = round((solvedCount / (solvedCount + failedCount)) * 100), or 0 if no attempts.
 */
export function calculateTopicScores(submissions, topics) {
  const topicByName = new Map(topics.map((t) => [t.name, t]));
  const problemStats = new Map();

  for (const sub of submissions) {
    const contestId = sub?.contestId;
    const index = sub?.problem?.index;
    if (!contestId || !index) continue;

    const key = `${contestId}:${String(index).toUpperCase()}`;
    let entry = problemStats.get(key);
    if (!entry) {
      entry = {
        tags: Array.isArray(sub.problem?.tags) ? sub.problem.tags : [],
        solved: false,
        failed: false,
      };
      problemStats.set(key, entry);
    }

    if (sub.verdict === 'OK') {
      entry.solved = true;
    } else if (sub.verdict) {
      entry.failed = true;
    }
  }

  const countsByTopicId = new Map();

  for (const prob of problemStats.values()) {
    const seenTags = new Set(prob.tags);
    for (const tag of seenTags) {
      const topic = topicByName.get(tag);
      if (!topic) continue;

      let counts = countsByTopicId.get(topic.id);
      if (!counts) {
        counts = {
          topicId: topic.id,
          name: topic.name,
          solvedCount: 0,
          failedCount: 0,
        };
        countsByTopicId.set(topic.id, counts);
      }

      if (prob.solved) {
        counts.solvedCount += 1;
      } else if (prob.failed) {
        counts.failedCount += 1;
      }
    }
  }

  return Array.from(countsByTopicId.values())
    .filter((c) => c.solvedCount + c.failedCount > 0)
    .map((c) => ({
      topicId: c.topicId,
      name: c.name,
      solvedCount: c.solvedCount,
      failedCount: c.failedCount,
      score: Math.round((c.solvedCount / (c.solvedCount + c.failedCount)) * 100),
    }));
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
    submissions = await getUserSubmissions(profile.cfHandle, 100);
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
