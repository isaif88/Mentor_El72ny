import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { findMatchingMentors } from './matching.js';
import { pickWeakTopics } from './analysis/pickWeakTopics.js';

// Mentors who teach the learner's weakest topics.
export async function getRecommendedMentors(userId, limit = 5) {
  const profile = await prisma.learnerProfile.findUnique({
    where: { userId },
    include: { topicScores: { include: { topic: true } } },
  });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Learner profile not found');

  const topics = pickWeakTopics(
    profile.topicScores.map((s) => ({
      topicId: s.topicId,
      name: s.topic.name,
      score: s.score,
      solvedCount: s.solvedCount,
      failedCount: s.failedCount,
    }))
  );
  if (topics.length === 0) return { topics: [], items: [] };

  const nameById = new Map(topics.map((t) => [t.topicId, t.name]));
  const mentors = await findMatchingMentors(topics.map((t) => t.topicId));

  return {
    topics,
    items: mentors.slice(0, limit).map((m) => ({
      id: m.id,
      name: m.name,
      cfHandle: m.cfHandle,
      cfRating: m.cfRating,
      averageRating: m.averageRating,
      ratingsCount: m.ratingsCount,
      isAcceptingRequests: m.isAcceptingRequests,
      overlap: m.overlap,
      matchedTopics: m.matchedTopicIds.map((topicId) => ({ topicId, name: nameById.get(topicId) })),
    })),
  };
}
