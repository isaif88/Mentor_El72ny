import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';

export function scoreMentorCandidate(mentor, { topic } = {}) {
  const activeCount = mentor.activeCount ?? 0;
  const maxCapacity = mentor.maxCapacity ?? 5;
  if (mentor.isSuspended || mentor.status !== 'APPROVED' || !mentor.isAcceptingRequests) {
    return null;
  }
  if (activeCount >= maxCapacity) {
    return null;
  }

  let score = 0;
  const reasons = [];

  if (topic && mentor.topics.some((t) => t.name === topic)) {
    score += 50;
    reasons.push(`Matches topic: ${topic}`);
  }
  if (typeof mentor.averageRating === 'number') {
    score += Math.round(mentor.averageRating * 10);
    reasons.push(`Rating ${mentor.averageRating.toFixed(1)}/5`);
  }
  const remaining = maxCapacity - activeCount;
  score += remaining * 5;
  reasons.push(`${remaining} capacity slot(s) available`);

  if (typeof mentor.cfRating === 'number' && mentor.cfRating >= 1600) {
    score += 10;
    reasons.push(`CF rating ${mentor.cfRating}`);
  }

  return { score, reasons };
}

export async function listPublicMentors({ topic, acceptingOnly = false } = {}) {
  const where = {
    status: 'APPROVED',
    user: { isSuspended: false },
    ...(acceptingOnly ? { isAcceptingRequests: true } : {}),
    ...(topic
      ? { topics: { some: { topic: { name: topic } } } }
      : {}),
  };

  const rows = await prisma.mentorProfile.findMany({
    where,
    include: {
      user: { select: { id: true, name: true } },
      topics: { include: { topic: { select: { id: true, name: true } } } },
    },
    orderBy: [{ averageRating: 'desc' }, { ratingsCount: 'desc' }],
  });

  return {
    items: rows.map((m) => ({
      id: m.user.id,
      name: m.user.name,
      cfHandle: m.cfHandle,
      cfRating: m.cfRating,
      averageRating: m.averageRating,
      ratingsCount: m.ratingsCount,
      maxCapacity: m.maxCapacity,
      isAcceptingRequests: m.isAcceptingRequests,
      topics: m.topics.map((mt) => mt.topic),
    })),
  };
}

export async function getPublicMentorById(id) {
  const row = await prisma.mentorProfile.findFirst({
    where: {
      OR: [{ userId: id }, { id }],
      status: 'APPROVED',
      user: { isSuspended: false },
    },
    include: {
      user: { select: { id: true, name: true } },
      topics: { include: { topic: { select: { id: true, name: true } } } },
    },
  });

  if (!row) {
    throw new AppError(404, 'NOT_FOUND', 'Mentor not found');
  }

  return {
    id: row.user.id,
    name: row.user.name,
    cfHandle: row.cfHandle,
    cfRating: row.cfRating,
    averageRating: row.averageRating,
    ratingsCount: row.ratingsCount,
    maxCapacity: row.maxCapacity,
    isAcceptingRequests: row.isAcceptingRequests,
    topics: row.topics.map((mt) => mt.topic),
  };
}

export async function recommendMentors({ topic } = {}) {
  const rows = await prisma.mentorProfile.findMany({
    where: {
      status: 'APPROVED',
      isAcceptingRequests: true,
      user: { isSuspended: false },
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          isSuspended: true,
          _count: {
            select: {
              mentorHelpRequests: {
                where: { status: { in: ['ASSIGNED', 'ANSWERED'] } },
              },
            },
          },
        },
      },
      topics: { include: { topic: { select: { id: true, name: true } } } },
    },
  });

  const ranked = [];
  for (const row of rows) {
    const candidate = {
      id: row.user.id,
      name: row.user.name,
      status: row.status,
      isSuspended: row.user.isSuspended,
      isAcceptingRequests: row.isAcceptingRequests,
      maxCapacity: row.maxCapacity,
      activeCount: row.user._count.mentorHelpRequests,
      averageRating: row.averageRating,
      cfRating: row.cfRating,
      topics: row.topics.map((mt) => mt.topic),
    };

    const scored = scoreMentorCandidate(candidate, { topic });
    if (scored) {
      ranked.push({
        id: candidate.id,
        name: candidate.name,
        cfRating: candidate.cfRating,
        averageRating: candidate.averageRating,
        activeCount: candidate.activeCount,
        maxCapacity: candidate.maxCapacity,
        topics: candidate.topics,
        matchScore: scored.score,
        reasons: scored.reasons,
      });
    }
  }

  ranked.sort((a, b) => b.matchScore - a.matchScore);
  return { items: ranked };
}

export async function updateMentorAvailability(userId, { isAcceptingRequests, maxCapacity }) {
  const existing = await prisma.mentorProfile.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Mentor profile not found');
  }

  const updated = await prisma.mentorProfile.update({
    where: { userId },
    data: {
      ...(isAcceptingRequests !== undefined ? { isAcceptingRequests } : {}),
      ...(maxCapacity !== undefined ? { maxCapacity } : {}),
    },
    include: {
      topics: {
        include: {
          topic: { select: { id: true, name: true } },
        },
        orderBy: { topic: { name: 'asc' } },
      },
    },
  });

  return {
    ...updated,
    topics: updated.topics.map((mt) => mt.topic),
  };
}
