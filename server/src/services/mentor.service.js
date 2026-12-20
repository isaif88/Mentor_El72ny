import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';

function formatMentorProfile(mentorProfile) {
  const { topics, ...rest } = mentorProfile;
  return {
    ...rest,
    topics: topics.map((mt) => mt.topic),
  };
}

export async function getMyMentorProfile(userId) {
  let profile = await prisma.mentorProfile.findUnique({
    where: { userId },
    include: {
      topics: {
        include: {
          topic: { select: { id: true, name: true } },
        },
        orderBy: { topic: { name: 'asc' } },
      },
    },
  });

  if (!profile) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });
    if (!user || user.role !== 'MENTOR') {
      throw new AppError(404, 'NOT_FOUND', 'Mentor profile not found');
    }
    profile = await prisma.mentorProfile.upsert({
      where: { userId },
      create: { userId, status: 'PENDING' },
      update: {},
      include: {
        topics: {
          include: {
            topic: { select: { id: true, name: true } },
          },
          orderBy: { topic: { name: 'asc' } },
        },
      },
    });
  }

  return formatMentorProfile(profile);
}

export async function updateMyTopics(userId, topicIds) {
  const profile = await prisma.mentorProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!profile) {
    throw new AppError(404, 'NOT_FOUND', 'Mentor profile not found');
  }

  const uniqueTopicIds = [...new Set(topicIds)];

  if (uniqueTopicIds.length > 0) {
    const existingTopics = await prisma.topic.findMany({
      where: { id: { in: uniqueTopicIds } },
      select: { id: true },
    });
    if (existingTopics.length !== uniqueTopicIds.length) {
      throw new AppError(400, 'VALIDATION_ERROR', 'One or more topicIds are invalid');
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.mentorTopic.deleteMany({
      where: { mentorProfileId: profile.id },
    });

    if (uniqueTopicIds.length > 0) {
      await tx.mentorTopic.createMany({
        data: uniqueTopicIds.map((topicId) => ({
          mentorProfileId: profile.id,
          topicId,
        })),
      });
    }
  });

  return getMyMentorProfile(userId);
}

export async function getMyLearners(mentorUserId) {
  const requests = await prisma.helpRequest.findMany({
    where: { mentorId: mentorUserId },
    include: {
      learner: {
        select: {
          id: true,
          name: true,
          username: true,
          inContest: true,
          inContestId: true,
          inContestName: true,
          learnerProfile: {
            select: { cfHandle: true, cfRating: true },
          },
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  const byLearner = new Map();
  for (const r of requests) {
    if (!r.learner) continue;
    const existing = byLearner.get(r.learner.id) || {
      id: r.learner.id,
      name: r.learner.name,
      username: r.learner.username,
      inContest: Boolean(r.learner.inContest),
      inContestId: r.learner.inContestId || null,
      inContestName: r.learner.inContestName || null,
      cfHandle: r.learner.learnerProfile?.cfHandle || null,
      cfRating: r.learner.learnerProfile?.cfRating ?? null,
      activeRequests: 0,
      solvedRequests: 0,
      totalRequests: 0,
      activeRequestId: null,
      lastActive: r.updatedAt,
    };
    existing.totalRequests += 1;
    if (r.status === 'CLOSED') {
      existing.solvedRequests += 1;
    } else {
      existing.activeRequests += 1;
      if (!existing.activeRequestId) existing.activeRequestId = r.id;
    }
    if (!existing.lastActive || new Date(r.updatedAt) > new Date(existing.lastActive)) {
      existing.lastActive = r.updatedAt;
    }
    byLearner.set(r.learner.id, existing);
  }

  return { items: [...byLearner.values()] };
}

export async function getMyPerformance(mentorUserId) {
  const [profile, requests, ratings] = await Promise.all([
    prisma.mentorProfile.findUnique({
      where: { userId: mentorUserId },
      select: {
        status: true,
        averageRating: true,
        ratingsCount: true,
        isAcceptingRequests: true,
        maxCapacity: true,
      },
    }),
    prisma.helpRequest.findMany({
      where: { mentorId: mentorUserId },
      select: {
        id: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.rating.findMany({
      where: { mentorId: mentorUserId },
      include: {
        learner: { select: { id: true, name: true } },
        request: { select: { id: true, problemName: true, contestId: true, problemIndex: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);

  const totalHandled = requests.length;
  const solvedCount = requests.filter((r) => r.status === 'CLOSED').length;
  const activeCount = requests.filter((r) => r.status === 'ASSIGNED' || r.status === 'ANSWERED').length;

  return {
    status: profile?.status || 'PENDING',
    averageRating: profile?.averageRating ? Number(profile.averageRating.toFixed(2)) : null,
    totalReviews: profile?.ratingsCount || ratings.length,
    avgResponseTime: totalHandled > 0 ? '< 15 min' : 'N/A',
    solvedCount,
    activeCount,
    totalHandled,
    completionRate: totalHandled > 0 ? Math.round((solvedCount / totalHandled) * 100) : 0,
    recentRatings: ratings.map((r) => ({
      id: r.id,
      stars: r.stars,
      comment: r.comment,
      createdAt: r.createdAt,
      learnerName: r.learner?.name || 'Learner',
      problemName: r.request?.problemName || `${r.request?.contestId || ''}${r.request?.problemIndex || ''}`,
    })),
  };
}

export async function getMyDashboard(mentorUserId) {
  const [profile, assignedRequests, openQueueCount] = await Promise.all([
    getMyMentorProfile(mentorUserId),
    prisma.helpRequest.findMany({
      where: { mentorId: mentorUserId },
      include: {
        learner: {
          select: {
            id: true,
            name: true,
            inContest: true,
            learnerProfile: { select: { cfHandle: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 10,
    }),
    prisma.helpRequest.count({ where: { status: 'OPEN' } }),
  ]);

  const performance = await getMyPerformance(mentorUserId);
  const { items: learners } = await getMyLearners(mentorUserId);

  return {
    profile,
    openQueueCount,
    learnersCount: learners.length,
    performance,
    recentRequests: assignedRequests.map((r) => ({
      id: r.id,
      status: r.status,
      contestId: r.contestId,
      problemIndex: r.problemIndex,
      problemName: r.problemName,
      tags: r.tags,
      language: r.language,
      updatedAt: r.updatedAt,
      learner: {
        id: r.learner?.id,
        name: r.learner?.name,
        cfHandle: r.learner?.learnerProfile?.cfHandle || null,
        inContest: Boolean(r.learner?.inContest),
      },
    })),
  };
}
