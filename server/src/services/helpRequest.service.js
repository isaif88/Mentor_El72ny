import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { getProblem } from './codeforces/index.js';
import { generateHintDrafts } from './ai/index.js';
import { createAndEmitNotification } from './notification.service.js';
import { sendHintSentEmail, sendRequestClaimedEmail } from './email.service.js';

export const helpRequestInclude = {
  learner: {
    select: {
      id: true,
      name: true,
      inContest: true,
      inContestId: true,
      inContestName: true,
      learnerProfile: {
        select: { cfHandle: true },
      },
    },
  },
  mentor: {
    select: {
      id: true,
      name: true,
      inContest: true,
      inContestId: true,
      inContestName: true,
    },
  },
};

export function formatHelpRequest(reqRow) {
  return {
    id: reqRow.id,
    status: reqRow.status,
    learner: {
      id: reqRow.learner.id,
      name: reqRow.learner.name,
      cfHandle: reqRow.learner.learnerProfile?.cfHandle ?? null,
      inContest: Boolean(reqRow.learner.inContest),
      inContestId: reqRow.learner.inContestId ?? null,
      inContestName: reqRow.learner.inContestName ?? null,
    },
    mentor: reqRow.mentor
      ? {
          id: reqRow.mentor.id,
          name: reqRow.mentor.name,
          inContest: Boolean(reqRow.mentor.inContest),
          inContestId: reqRow.mentor.inContestId ?? null,
          inContestName: reqRow.mentor.inContestName ?? null,
        }
      : null,
    problem: {
      contestId: reqRow.contestId,
      index: reqRow.problemIndex,
      name: reqRow.problemName,
      tags: reqRow.tags,
      rating: reqRow.problemRating,
      url: `https://codeforces.com/contest/${reqRow.contestId}/problem/${reqRow.problemIndex}`,
    },
    language: reqRow.language,
    code: reqRow.code,
    verdict: reqRow.verdict,
    failingTest: reqRow.failingTest,
    note: reqRow.note,
    createdAt: reqRow.createdAt,
    updatedAt: reqRow.updatedAt,
  };
}

function formatHintForRole(hint, role) {
  if (role === 'LEARNER') {
    return {
      id: hint.id,
      requestId: hint.requestId,
      level: hint.level,
      finalText: hint.finalText,
      approvedByMentor: hint.approvedByMentor,
      sentAt: hint.sentAt,
      learnerFeedback: hint.learnerFeedback,
    };
  }
  return hint;
}

export async function createHelpRequest(learnerId, data) {
  const [userRecord, profile] = await Promise.all([
    prisma.user.findUnique({
      where: { id: learnerId },
      select: { inContest: true, inContestName: true },
    }),
    prisma.learnerProfile.findUnique({
      where: { userId: learnerId },
      select: { cfVerified: true },
    }),
  ]);

  if (userRecord?.inContest) {
    throw new AppError(
      403,
      'CONTEST_MODE_ACTIVE',
      `You cannot submit Ask for Help while you are in an active contest${userRecord.inContestName ? ` (${userRecord.inContestName})` : ''}.`
    );
  }

  if (!profile || !profile.cfVerified) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Codeforces handle must be verified before creating a help request'
    );
  }

  let problem;
  try {
    problem = await getProblem(data.contestId, data.problemIndex);
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError(503, 'CF_UNAVAILABLE', 'Failed to fetch problem from Codeforces');
  }

  const created = await prisma.helpRequest.create({
    data: {
      learnerId,
      status: 'OPEN',
      contestId: problem.contestId,
      problemIndex: problem.index,
      problemName: problem.name,
      tags: problem.tags ?? [],
      problemRating: problem.rating ?? null,
      language: data.language,
      code: data.code,
      verdict: data.verdict ?? null,
      note: data.note ?? null,
    },
    include: helpRequestInclude,
  });

  try {
    const tags = created.tags ?? [];
    const matchingMentors = await prisma.mentorProfile.findMany({
      where: {
        status: 'APPROVED',
        isAcceptingRequests: true,
        user: { isSuspended: false },
        ...(tags.length > 0
          ? {
              OR: [
                { topics: { none: {} } },
                { topics: { some: { topic: { name: { in: tags } } } } },
              ],
            }
          : {}),
      },
      select: { userId: true },
      take: 25,
    });
    for (const m of matchingMentors) {
      if (m.userId !== learnerId) {
        await createAndEmitNotification(m.userId, {
          type: 'NEW_HELP_REQUEST',
          requestId: created.id,
          message: `${created.learner.name} asked for help on ${created.contestId}${created.problemIndex} - ${created.problemName}`,
        });
      }
    }
  } catch (err) {
    console.error('Failed to notify mentors of new help request:', err);
  }

  return { request: formatHelpRequest(created) };
}

async function getMentorProfileWithTopics(userId) {
  return prisma.mentorProfile.findUnique({
    where: { userId },
    select: {
      status: true,
      isAcceptingRequests: true,
      maxCapacity: true,
      topics: {
        include: {
          topic: { select: { name: true } },
        },
      },
    },
  });
}

export async function listHelpRequests(user, { scope, status, page, limit }) {
  const where = {};

  if (user.role === 'LEARNER') {
    where.learnerId = user.id;
    if (status) where.status = status;
  } else if (user.role === 'MENTOR') {
    if (scope === 'available') {
      const mentorProfile = await getMentorProfileWithTopics(user.id);
      if (!mentorProfile || mentorProfile.status !== 'APPROVED') {
        throw new AppError(
          403,
          'FORBIDDEN',
          'Only approved mentors can browse available help requests'
        );
      }

      where.status = 'OPEN';
      const topicNames = mentorProfile.topics.map((mt) => mt.topic.name);
      if (topicNames.length > 0) {
        where.tags = { hasSome: topicNames };
      }
    } else {
      where.mentorId = user.id;
      if (status) where.status = status;
    }
  } else if (user.role === 'ADMIN') {
    if (status) where.status = status;
  }

  const skip = (page - 1) * limit;
  const [rows, total] = await Promise.all([
    prisma.helpRequest.findMany({
      where,
      include: helpRequestInclude,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.helpRequest.count({ where }),
  ]);

  return {
    items: rows.map(formatHelpRequest),
    page,
    limit,
    total,
  };
}

export async function getHelpRequestById(user, requestId) {
  const row = await prisma.helpRequest.findUnique({
    where: { id: requestId },
    include: {
      ...helpRequestInclude,
      hints: {
        orderBy: { level: 'asc' },
      },
    },
  });

  if (!row) {
    throw new AppError(404, 'NOT_FOUND', 'Help request not found');
  }

  if (user.role === 'LEARNER' && row.learnerId !== user.id) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this help request');
  }

  if (user.role === 'MENTOR') {
    const mentorProfile = await getMentorProfileWithTopics(user.id);
    if (!mentorProfile || mentorProfile.status !== 'APPROVED') {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Only approved mentors can view help request details'
      );
    }

    const isAssigned = row.mentorId === user.id;
    const topicNames = mentorProfile.topics.map((mt) => mt.topic.name);
    const matchesTopics =
      topicNames.length === 0 || row.tags.some((tag) => topicNames.includes(tag));
    const isAvailableMatch = row.status === 'OPEN' && matchesTopics;

    if (!isAssigned && !isAvailableMatch) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this help request');
    }
  }

  const visibleHints =
    user.role === 'LEARNER'
      ? row.hints.filter((h) => h.sentAt !== null).map((h) => formatHintForRole(h, user.role))
      : row.hints.map((h) => formatHintForRole(h, user.role));

  const response = {
    request: formatHelpRequest(row),
    hints: visibleHints,
  };

  if (user.role === 'MENTOR' || user.role === 'ADMIN') {
    const scores =
      row.tags.length > 0
        ? await prisma.topicScore.findMany({
            where: {
              learnerProfile: { userId: row.learnerId },
              topic: { name: { in: row.tags } },
            },
            include: {
              topic: { select: { id: true, name: true } },
            },
          })
        : [];

    response.topicHistory = scores.map((s) => ({
      topicId: s.topic.id,
      name: s.topic.name,
      score: s.score,
      solvedCount: s.solvedCount,
      failedCount: s.failedCount,
    }));
  }

  return response;
}

export async function claimHelpRequest(mentorUserId, requestId) {
  const mentorProfile = await getMentorProfileWithTopics(mentorUserId);

  if (!mentorProfile || mentorProfile.status !== 'APPROVED') {
    throw new AppError(403, 'FORBIDDEN', 'Only approved mentors can claim help requests');
  }

  if (mentorProfile.isAcceptingRequests === false) {
    throw new AppError(409, 'CONFLICT', 'You are currently not accepting new requests');
  }

  if (typeof mentorProfile.maxCapacity === 'number' && mentorProfile.maxCapacity > 0) {
    const activeCount = await prisma.helpRequest.count({
      where: {
        mentorId: mentorUserId,
        status: { in: ['ASSIGNED', 'ANSWERED'] },
      },
    });
    if (activeCount >= mentorProfile.maxCapacity) {
      throw new AppError(409, 'CONFLICT', 'Mentor active workload capacity reached');
    }
  }

  const topicNames = mentorProfile.topics.map((mt) => mt.topic.name);
  const claimWhere = {
    id: requestId,
    status: 'OPEN',
    mentorId: null,
    ...(topicNames.length > 0 ? { tags: { hasSome: topicNames } } : {}),
  };

  const claimed = await prisma.helpRequest.updateMany({
    where: claimWhere,
    data: {
      mentorId: mentorUserId,
      status: 'ASSIGNED',
    },
  });

  if (claimed.count === 0) {
    const existing = await prisma.helpRequest.findUnique({
      where: { id: requestId },
      select: { id: true, status: true, mentorId: true },
    });
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Help request not found');
    }
    if (existing.status !== 'OPEN' || existing.mentorId !== null) {
      throw new AppError(409, 'CONFLICT', 'Help request has already been claimed');
    }
    throw new AppError(403, 'FORBIDDEN', 'Help request tags do not match your topics');
  }

  const updated = await prisma.helpRequest.findUnique({
    where: { id: requestId },
    include: {
      ...helpRequestInclude,
      learner: {
        select: {
          id: true,
          name: true,
          email: true,
          learnerProfile: { select: { cfHandle: true } },
        },
      },
    },
  });

  await createAndEmitNotification(updated.learnerId, {
    type: 'REQUEST_CLAIMED',
    requestId,
    message: `${updated.mentor?.name ?? 'A mentor'} claimed your help request for ${updated.problemName}`,
  });

  if (updated.learner?.email) {
    void sendRequestClaimedEmail(
      updated.learner.email,
      updated.learner.name,
      updated.mentor?.name ?? 'A mentor',
      updated.problemName
    );
  }

  return { request: formatHelpRequest(updated) };
}

export async function upsertHint(mentorUserId, requestId, level, finalText) {
  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId },
    select: { id: true, mentorId: true, status: true },
  });

  if (!request) {
    throw new AppError(404, 'NOT_FOUND', 'Help request not found');
  }
  if (request.mentorId !== mentorUserId) {
    throw new AppError(403, 'FORBIDDEN', 'You are not the assigned mentor for this request');
  }
  if (request.status === 'CLOSED') {
    throw new AppError(409, 'CONFLICT', 'Cannot edit hints on a closed help request');
  }

  const existingHint = await prisma.hint.findUnique({
    where: {
      requestId_level: { requestId, level },
    },
    select: { sentAt: true },
  });

  if (existingHint?.sentAt) {
    throw new AppError(409, 'CONFLICT', 'Cannot edit a hint after it has been sent');
  }

  const hint = await prisma.hint.upsert({
    where: {
      requestId_level: { requestId, level },
    },
    create: {
      requestId,
      level,
      finalText,
    },
    update: {
      finalText,
    },
  });

  return { hint };
}

export async function sendHint(mentorUserId, requestId, level) {
  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId },
    select: {
      id: true,
      learnerId: true,
      mentorId: true,
      status: true,
      problemName: true,
      learner: { select: { email: true, name: true } },
    },
  });

  if (!request) {
    throw new AppError(404, 'NOT_FOUND', 'Help request not found');
  }
  if (request.mentorId !== mentorUserId) {
    throw new AppError(403, 'FORBIDDEN', 'You are not the assigned mentor for this request');
  }
  if (request.status === 'CLOSED') {
    throw new AppError(409, 'CONFLICT', 'Cannot send hints on a closed help request');
  }

  if (level > 1) {
    const prevHint = await prisma.hint.findUnique({
      where: {
        requestId_level: { requestId, level: level - 1 },
      },
      select: { sentAt: true, learnerFeedback: true },
    });

    if (!prevHint || !prevHint.sentAt || prevHint.learnerFeedback !== 'STILL_STUCK') {
      throw new AppError(
        409,
        'LEVEL_LOCKED',
        `Level ${level} is locked until level ${level - 1} is sent and marked STILL_STUCK`
      );
    }
  }

  const existingHint = await prisma.hint.findUnique({
    where: {
      requestId_level: { requestId, level },
    },
  });

  if (!existingHint || !existingHint.finalText) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Hint finalText must be saved before sending');
  }
  if (existingHint.sentAt) {
    throw new AppError(409, 'CONFLICT', 'Hint has already been sent');
  }

  const [updatedHint, updatedRequest] = await prisma.$transaction([
    prisma.hint.update({
      where: { id: existingHint.id },
      data: {
        approvedByMentor: true,
        sentAt: new Date(),
      },
    }),
    prisma.helpRequest.update({
      where: { id: requestId },
      data: { status: 'ANSWERED' },
      include: helpRequestInclude,
    }),
  ]);

  await createAndEmitNotification(request.learnerId, {
    type: 'HINT_SENT',
    requestId,
    message: `Level ${level} hint sent for ${request.problemName}`,
  });

  if (request.learner?.email) {
    void sendHintSentEmail(
      request.learner.email,
      request.learner.name,
      request.problemName,
      level
    );
  }

  return { hint: updatedHint, request: formatHelpRequest(updatedRequest) };
}

export async function submitHintFeedback(learnerUserId, requestId, level, feedback) {
  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId },
    select: { id: true, learnerId: true, status: true },
  });

  if (!request) {
    throw new AppError(404, 'NOT_FOUND', 'Help request not found');
  }
  if (request.learnerId !== learnerUserId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not own this help request');
  }
  if (request.status === 'CLOSED') {
    throw new AppError(409, 'CONFLICT', 'Help request is already closed');
  }

  const hint = await prisma.hint.findUnique({
    where: {
      requestId_level: { requestId, level },
    },
  });

  if (!hint) {
    throw new AppError(404, 'NOT_FOUND', 'Hint not found');
  }
  if (!hint.sentAt) {
    throw new AppError(409, 'CONFLICT', 'Cannot submit feedback on an unsent hint');
  }

  const nextStatus = feedback === 'HELPED' ? 'CLOSED' : 'ASSIGNED';

  const [updatedHint, updatedRequest] = await prisma.$transaction([
    prisma.hint.update({
      where: { id: hint.id },
      data: { learnerFeedback: feedback },
    }),
    prisma.helpRequest.update({
      where: { id: requestId },
      data: { status: nextStatus },
      include: helpRequestInclude,
    }),
  ]);

  if (updatedRequest.mentorId) {
    await createAndEmitNotification(updatedRequest.mentorId, {
      type: 'HINT_FEEDBACK',
      requestId,
      message: `Learner marked Level ${level} hint as ${feedback} on ${updatedRequest.problemName}`,
    });
  }

  return {
    hint: formatHintForRole(updatedHint, 'LEARNER'),
    request: formatHelpRequest(updatedRequest),
  };
}

export async function closeHelpRequest(user, requestId, solved) {
  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId },
    select: {
      id: true,
      learnerId: true,
      mentorId: true,
      status: true,
      contestId: true,
      problemIndex: true,
      problemName: true,
    },
  });

  if (!request) {
    throw new AppError(404, 'NOT_FOUND', 'Help request not found');
  }

  const isOwnerLearner = user.role === 'LEARNER' && request.learnerId === user.id;
  const isAssignedMentor = user.role === 'MENTOR' && request.mentorId === user.id;

  if (!isOwnerLearner && !isAssignedMentor) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to close this help request');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const closed = await tx.helpRequest.update({
      where: { id: requestId },
      data: { status: 'CLOSED' },
      include: helpRequestInclude,
    });

    if (!solved) {
      await tx.upsolveItem.upsert({
        where: {
          learnerId_contestId_problemIndex: {
            learnerId: request.learnerId,
            contestId: request.contestId,
            problemIndex: request.problemIndex,
          },
        },
        create: {
          learnerId: request.learnerId,
          contestId: request.contestId,
          problemIndex: request.problemIndex,
          problemName: request.problemName,
          status: 'TODO',
        },
        update: {
          status: 'TODO',
          problemName: request.problemName,
        },
      });
    }

    return closed;
  });

  return { request: formatHelpRequest(updated) };
}

export async function rateHelpRequest(learnerUserId, requestId, { stars, comment }) {
  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId },
    select: {
      id: true,
      learnerId: true,
      mentorId: true,
      status: true,
      rating: { select: { id: true } },
    },
  });

  if (!request) {
    throw new AppError(404, 'NOT_FOUND', 'Help request not found');
  }
  if (request.learnerId !== learnerUserId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not own this help request');
  }
  if (request.status !== 'CLOSED') {
    throw new AppError(409, 'CONFLICT', 'Help request must be CLOSED before rating');
  }
  if (!request.mentorId) {
    throw new AppError(409, 'CONFLICT', 'Cannot rate a help request with no assigned mentor');
  }
  if (request.rating) {
    throw new AppError(409, 'CONFLICT', 'This help request has already been rated');
  }

  const rating = await prisma.$transaction(async (tx) => {
    const created = await tx.rating.create({
      data: {
        requestId,
        learnerId: learnerUserId,
        mentorId: request.mentorId,
        stars,
        comment: comment ?? null,
      },
    });

    const stats = await tx.rating.aggregate({
      where: { mentorId: request.mentorId },
      _avg: { stars: true },
      _count: { _all: true },
    });

    await tx.mentorProfile.update({
      where: { userId: request.mentorId },
      data: {
        averageRating: stats._avg.stars,
        ratingsCount: stats._count._all,
      },
    });

    return created;
  });

  return { rating };
}

export async function draftHintsForRequest(mentorUserId, requestId) {
  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId },
  });

  if (!request) {
    throw new AppError(404, 'NOT_FOUND', 'Help request not found');
  }
  if (request.mentorId !== mentorUserId) {
    throw new AppError(403, 'FORBIDDEN', 'You are not the assigned mentor for this request');
  }
  if (request.status === 'CLOSED') {
    throw new AppError(409, 'CONFLICT', 'Cannot draft hints on a closed help request');
  }

  const drafts = await generateHintDrafts({
    problem: {
      contestId: request.contestId,
      index: request.problemIndex,
      name: request.problemName,
      tags: request.tags,
      rating: request.problemRating,
      url: `https://codeforces.com/contest/${request.contestId}/problem/${request.problemIndex}`,
    },
    language: request.language,
    code: request.code,
    verdict: request.verdict,
    failingTest: request.failingTest,
  });

  const levels = [
    { level: 1, aiDraft: drafts.level1 },
    { level: 2, aiDraft: drafts.level2 },
    { level: 3, aiDraft: drafts.level3 },
  ];

  await prisma.$transaction(
    levels.map(({ level, aiDraft }) =>
      prisma.hint.upsert({
        where: {
          requestId_level: { requestId, level },
        },
        create: {
          requestId,
          level,
          aiDraft,
        },
        update: {
          aiDraft,
        },
      })
    )
  );

  return { hints: levels };
}
