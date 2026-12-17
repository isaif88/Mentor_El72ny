import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { getTopicGraph, hasCycle } from './graph/index.js';
import { getProblemset, getUserInfo, getUserSubmissions } from './codeforces/index.js';
import { buildLearningPath } from './analysis/buildLearningPath.js';

export async function getLearnerLearningPath(userId) {
  const profile = await prisma.learnerProfile.findUnique({
    where: { userId },
    select: { id: true, cfHandle: true, cfVerified: true },
  });

  if (!profile) {
    throw new AppError(404, 'NOT_FOUND', 'Learner profile not found');
  }

  const [{ topics, prerequisites }, scores] = await Promise.all([
    getTopicGraph(),
    prisma.topicScore.findMany({
      where: { learnerProfileId: profile.id },
      select: { topicId: true, score: true, solvedCount: true, failedCount: true },
    }),
  ]);

  // No scores yet (skill profile never refreshed): nothing to recommend.
  if (scores.length === 0 || !profile.cfVerified || !profile.cfHandle) {
    return { items: [] };
  }

  const [user, submissions, problems] = await Promise.all([
    getUserInfo(profile.cfHandle),
    getUserSubmissions(profile.cfHandle, 1000),
    getProblemset(),
  ]);
  const solved = new Set(
    submissions
      .filter((s) => s.verdict === 'OK')
      .map((s) => `${s.contestId}:${s.problem.index}`)
  );

  return {
    items: buildLearningPath({
      topics,
      prerequisites,
      scores,
      problems,
      solved,
      rating: user.rating,
    }),
  };
}

export async function addTopicPrerequisite(topicId, prerequisiteTopicId) {
  if (topicId === prerequisiteTopicId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'A topic cannot require itself');
  }

  const { topics, prerequisites } = await getTopicGraph();
  const topicIds = new Set(topics.map((t) => t.id));
  if (!topicIds.has(topicId) || !topicIds.has(prerequisiteTopicId)) {
    throw new AppError(404, 'NOT_FOUND', 'One or both topics not found');
  }

  const exists = prerequisites.some(
    (p) => p.topicId === topicId && p.prerequisiteTopicId === prerequisiteTopicId
  );
  if (exists) {
    throw new AppError(409, 'CONFLICT', 'Prerequisite relationship already exists');
  }

  const nextEdges = [...prerequisites, { topicId, prerequisiteTopicId }];
  if (hasCycle(Array.from(topicIds), nextEdges)) {
    throw new AppError(409, 'CONFLICT', 'Adding this prerequisite would create a cycle');
  }

  const created = await prisma.topicPrerequisite.create({
    data: { topicId, prerequisiteTopicId },
  });

  return { prerequisite: created };
}

export async function removeTopicPrerequisite(topicId, prerequisiteTopicId) {
  const result = await prisma.topicPrerequisite.deleteMany({
    where: { topicId, prerequisiteTopicId },
  });
  if (result.count === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Prerequisite relationship not found');
  }
  return { removed: true };
}
