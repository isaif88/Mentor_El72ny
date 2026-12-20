import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';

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
    select: { id: true },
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

  return {
    comment: {
      id: comment.id,
      comment: comment.comment,
      createdAt: comment.createdAt,
      mentor: {
        id: comment.mentor.id,
        name: comment.mentor.name,
        username: comment.mentor.username,
        cfHandle: comment.mentor.mentorProfile?.cfHandle || null,
      },
    },
  };
}

export async function deleteCodeReview(reviewId) {
  const existing = await prisma.codeReview.findUnique({
    where: { id: reviewId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Code review submission not found');
  }

  await prisma.codeReview.delete({ where: { id: reviewId } });
  return { ok: true };
}

export async function deleteCodeReviewComment(reviewId, commentId) {
  const existing = await prisma.codeReviewComment.findFirst({
    where: { id: commentId, reviewId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Review comment not found');
  }

  await prisma.codeReviewComment.delete({ where: { id: commentId } });
  const remainingCount = await prisma.codeReviewComment.count({ where: { reviewId } });
  if (remainingCount === 0) {
    await prisma.codeReview.update({
      where: { id: reviewId },
      data: { status: 'OPEN' },
    });
  }
  return { ok: true };
}
