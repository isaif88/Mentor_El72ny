import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { getProblemset, getUserInfo, getUserSubmissions } from './codeforces/index.js';
import { findChallengeSubmission, pickChallengeProblem } from './verification/challengeRules.js';
import { syncLearnerTopicScores } from './topicScore.service.js';

const DEFAULT_WINDOW_MINUTES = 10;

function windowMs() {
  const minutes = Number(process.env.VERIFY_WINDOW_MINUTES);
  return (minutes > 0 ? minutes : DEFAULT_WINDOW_MINUTES) * 60 * 1000;
}

async function assertHandleFree(userId, handle) {
  const where = {
    cfHandle: { equals: handle, mode: 'insensitive' },
    cfVerified: true,
    userId: { not: userId },
  };
  const [learner, mentor] = await Promise.all([
    prisma.learnerProfile.findFirst({ where, select: { id: true } }),
    prisma.mentorProfile.findFirst({ where, select: { id: true } }),
  ]);
  if (learner || mentor) {
    throw new AppError(409, 'CONFLICT', 'This Codeforces handle is already verified by another account');
  }
}

export async function startVerification(userId, handle) {
  const account = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (account?.role === 'ADMIN') {
    throw new AppError(403, 'FORBIDDEN', 'Admin accounts cannot link a Codeforces handle');
  }

  const info = await getUserInfo(handle);
  await assertHandleFree(userId, info.handle);

  const problem = pickChallengeProblem(await getProblemset());
  const expiresAt = new Date(Date.now() + windowMs());

  await prisma.verificationChallenge.deleteMany({ where: { userId } });
  await prisma.verificationChallenge.create({
    data: {
      userId,
      handle: info.handle,
      contestId: problem.contestId,
      problemIndex: problem.index,
      expiresAt,
    },
  });

  return {
    handle: info.handle,
    challenge: {
      contestId: problem.contestId,
      index: problem.index,
      problemName: problem.name,
      problemUrl: `https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`,
      instruction:
        'Submit code that does not compile (a Compilation Error) to this problem before expiresAt.',
    },
    expiresAt: expiresAt.toISOString(),
  };
}

export async function checkVerification(userId, role) {
  if (role === 'ADMIN') {
    throw new AppError(403, 'FORBIDDEN', 'Admin accounts cannot link a Codeforces handle');
  }

  const challenge = await prisma.verificationChallenge.findFirst({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  if (!challenge) {
    throw new AppError(404, 'NOT_FOUND', 'No active verification challenge found');
  }

  if (challenge.expiresAt.getTime() < Date.now()) {
    return { verified: false, reason: 'EXPIRED' };
  }

  const submissions = await getUserSubmissions(challenge.handle, 50, { fresh: true });
  const matched = findChallengeSubmission(submissions, challenge);

  if (!matched) {
    return { verified: false, reason: 'SUBMISSION_NOT_FOUND' };
  }

  const info = await getUserInfo(challenge.handle);
  await assertHandleFree(userId, info.handle);

  await prisma.$transaction(async (tx) => {
    if (role === 'LEARNER') {
      await tx.learnerProfile.update({
        where: { userId },
        data: { cfHandle: info.handle, cfVerified: true, cfRating: info.rating },
      });
    } else if (role === 'MENTOR') {
      const existingMentor = await tx.mentorProfile.findUnique({
        where: { userId },
        select: { status: true, cfHandle: true },
      });

      const handleChanged =
        Boolean(existingMentor?.cfHandle) &&
        existingMentor.cfHandle.toLowerCase() !== info.handle.toLowerCase();
      const nextStatus =
        existingMentor?.status === 'APPROVED' && handleChanged
          ? 'PENDING'
          : existingMentor?.status;

      await tx.mentorProfile.update({
        where: { userId },
        data: {
          cfHandle: info.handle,
          cfVerified: true,
          cfRating: info.rating,
          ...(nextStatus ? { status: nextStatus } : {}),
        },
      });
    }

    await tx.verificationChallenge.deleteMany({
      where: { userId },
    });
  });

  if (role === 'LEARNER') {
    try {
      await syncLearnerTopicScores(userId);
    } catch (err) {

      console.error('Failed to sync topic scores after verification:', err);
    }
  }

  return {
    verified: true,
    cfRating: info.rating,
    cfRank: info.rank,
  };
}
