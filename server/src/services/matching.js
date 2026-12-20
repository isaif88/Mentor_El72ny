import { prisma } from '../utils/prisma.js';
import { rankMentorsByOverlap } from './matchingRules.js';

export async function findMatchingMentors(topicIds) {
  if (!Array.isArray(topicIds) || topicIds.length === 0) return [];

  const rows = await prisma.mentorProfile.findMany({
    where: {
      status: 'APPROVED',
      user: { isSuspended: false },
      topics: { some: { topicId: { in: topicIds } } },
    },
    include: {
      user: { select: { id: true, name: true } },
      topics: { select: { topicId: true } },
    },
  });

  const mentors = rows.map((row) => ({
    id: row.user.id,
    name: row.user.name,
    cfHandle: row.cfHandle,
    cfRating: row.cfRating,
    averageRating: row.averageRating,
    ratingsCount: row.ratingsCount,
    isAcceptingRequests: row.isAcceptingRequests,
    topicIds: row.topics.map((t) => t.topicId),
  }));

  return rankMentorsByOverlap(mentors, topicIds);
}
