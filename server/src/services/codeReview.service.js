import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { createAndEmitNotification } from './notification.service.js';

function formatReview(row) {
  return {
    id: row.id,
    contestId: row.contestId,
    problemIndex: row.problemIndex,
    problemName: row.problemName,
    code: row.code,
    notes: row.notes,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    author: row.author
      ? {
          id: row.author.id,
          name: row.author.name,
          username: row.author.username,
          inContest: Boolean(row.author.inContest),
          cfHandle: row.author.learnerProfile?.cfHandle || null,
        }
      : null,
    comments: (row.comments || []).map((c) => ({
      id: c.id,
      comment: c.comment,
      createdAt: c.createdAt,
      mentor: c.mentor
        ? {
            id: c.mentor.id,
            name: c.mentor.name,
            username: c.mentor.username,
            inContest: Boolean(c.mentor.inContest),
            cfHandle: c.mentor.mentorProfile?.cfHandle || null,
          }
        : null,
    })),
  };
}

export async function listCodeReviews() {
  const rows = await prisma.codeReview.findMany({
    include: {
      author: {
        select: {
          id: true,
          name: true,
          username: true,
          inContest: true,
          learnerProfile: { select: { cfHandle: true } },
        },
      },
      comments: {
        include: {
          mentor: {
            select: {
              id: true,
              name: true,
              username: true,
              inContest: true,
              mentorProfile: { select: { cfHandle: true } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return { items: rows.map(formatReview) };
}

export async function createCodeReview(authorId, data) {
  const created = await prisma.codeReview.create({
    data: {
      authorId,
      contestId: data.contestId,
      problemIndex: data.problemIndex,
      problemName: data.problemName || null,
      code: data.code,
      notes: data.notes || null,
      status: 'OPEN',
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          username: true,
          inContest: true,
          learnerProfile: { select: { cfHandle: true } },
        },
      },
      comments: {
        include: {
          mentor: {
            select: {
              id: true,
              name: true,
              username: true,
              inContest: true,
              mentorProfile: { select: { cfHandle: true } },
            },
          },
        },
      },
    },
  });

  return { item: formatReview(created) };
}

export async function addCodeReviewComment(reviewId, mentorId, commentText) {
  const existing = await prisma.codeReview.findUnique({
    where: { id: reviewId },
    select: { id: true, authorId: true, contestId: true, problemIndex: true, problemName: true },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Code review submission not found');
  }

  const [comment] = await prisma.$transaction([
    prisma.codeReviewComment.create({
      data: {
        reviewId,
        mentorId,
        comment: commentText,
      },
      include: {
        mentor: {
          select: {
            id: true,
            name: true,
            username: true,
            inContest: true,
            mentorProfile: { select: { cfHandle: true } },
          },
        },
      },
    }),
    prisma.codeReview.update({
      where: { id: reviewId },
      data: { status: 'REVIEWED' },
    }),
  ]);

  if (existing.authorId && existing.authorId !== mentorId) {
    try {
      await createAndEmitNotification(existing.authorId, {
        type: 'CODE_REVIEW_COMMENT',
        requestId: reviewId,
        message: `${comment.mentor.name} reviewed your code for ${existing.contestId}${existing.problemIndex}${existing.problemName ? ` - ${existing.problemName}` : ''}`,
      });
    } catch (err) {
      console.error('Failed to emit code review notification:', err);
    }
  }

  return {
    comment: {
      id: comment.id,
      comment: comment.comment,
      createdAt: comment.createdAt,
      mentor: {
        id: comment.mentor.id,
        name: comment.mentor.name,
        username: comment.mentor.username,
        inContest: Boolean(comment.mentor.inContest),
        cfHandle: comment.mentor.mentorProfile?.cfHandle || null,
      },
    },
  };
}

export async function deleteCodeReview(reviewId, actorId = null) {
  const existing = await prisma.codeReview.findUnique({
    where: { id: reviewId },
    select: { id: true, contestId: true, problemIndex: true, authorId: true },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Code review submission not found');
  }

  await prisma.$transaction(async (tx) => {
    await tx.codeReview.delete({ where: { id: reviewId } });
    await tx.auditLog.create({
      data: {
        actorId,
        action: 'CODE_REVIEW_DELETED',
        targetType: 'CodeReview',
        targetId: reviewId,
        metadata: {
          contestId: existing.contestId,
          problemIndex: existing.problemIndex,
          authorId: existing.authorId,
        },
      },
    });
  });
  return { ok: true };
}

export async function deleteCodeReviewComment(reviewId, commentId, actorId = null) {
  const existing = await prisma.codeReviewComment.findFirst({
    where: { id: commentId, reviewId },
    select: { id: true, mentorId: true },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Review comment not found');
  }

  await prisma.$transaction(async (tx) => {
    await tx.codeReviewComment.delete({ where: { id: commentId } });
    const remainingCount = await tx.codeReviewComment.count({ where: { reviewId } });
    if (remainingCount === 0) {
      await tx.codeReview.update({
        where: { id: reviewId },
        data: { status: 'OPEN' },
      });
    }
    await tx.auditLog.create({
      data: {
        actorId,
        action: 'CODE_REVIEW_COMMENT_DELETED',
        targetType: 'CodeReviewComment',
        targetId: commentId,
        metadata: { reviewId, mentorId: existing.mentorId },
      },
    });
  });
  return { ok: true };
}
