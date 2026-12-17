import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { getUserInfo, getUserSubmissions } from './codeforces/index.js';
import { syncLearnerTopicScores } from './topicScore.service.js';

const CHALLENGE_CONTEST_ID = 4;
const CHALLENGE_PROBLEM_INDEX = 'A';
const CHALLENGE_PROBLEM_NAME = 'Watermelon';
const CHALLENGE_TTL_MS = 10 * 60 * 1000;

export async function startVerification(userId, handle) {
  const info = await getUserInfo(handle);
  const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS);

  await prisma.verificationChallenge.create({
    data: {
      userId,
      handle: info.handle,
      contestId: CHALLENGE_CONTEST_ID,
      problemIndex: CHALLENGE_PROBLEM_INDEX,
      expiresAt,
    },
  });

  return {
    handle: info.handle,
    challenge: {
      contestId: CHALLENGE_CONTEST_ID,
      index: CHALLENGE_PROBLEM_INDEX,
      problemName: CHALLENGE_PROBLEM_NAME,
      problemUrl: `https://codeforces.com/contest/${CHALLENGE_CONTEST_ID}/problem/${CHALLENGE_PROBLEM_INDEX}`,
      instruction:
        'Make any submission (for example, a Compilation Error) to this problem strictly after this challenge starts (wait at least 1 second) and before expiresAt.',
    },
    expiresAt: expiresAt.toISOString(),
  };
}

export async function checkVerification(userId, role) {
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

  const submissions = await getUserSubmissions(challenge.handle, 20, { fresh: true });
  const windowStartSec = Math.floor(challenge.createdAt.getTime() / 1000);

  const matched = submissions.find(
    (sub) =>
      sub.contestId === challenge.contestId &&
      String(sub.problem?.index || '').toUpperCase() === challenge.problemIndex &&
      sub.creationTimeSeconds > windowStartSec
  );

  if (!matched) {
    return { verified: false, reason: 'SUBMISSION_NOT_FOUND' };
  }

  const info = await getUserInfo(challenge.handle);

  await prisma.$transaction(async (tx) => {
    if (role === 'LEARNER') {
      await tx.learnerProfile.update({
        where: { userId },
        data: { cfHandle: info.handle, cfVerified: true },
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
        existingMentor?.status === 'APPROED' && handleChanged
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

  // Auto-sync topic scores for learners after verification
  if (role === 'LEARNER') {
    try {
      await syncLearnerTopicScores(userId);
    } catch (err) {
      // Don't fail verification if sync fails, just log it
      console.error('Failed to sync topic scores after verification:', err);
    }
  }

  return {
    verified: true,
    cfRating: info.rating,
    cfRank: info.rank,
  };
}
