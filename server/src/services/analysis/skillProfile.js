import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { getUserInfo, getUserSubmissions } from '../codeforces/index.js';
import { syncLearnerTopicScores } from '../topicScore.service.js';
import { strengthOf } from './computeTopicScores.js';

function summarizeSubmissions(submissions = []) {
  const solvedKeys = new Set();
  const verdictCounts = new Map();
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const nowSec = Math.floor(Date.now() / 1000);
  const weekStartSec = nowSec - 6 * 24 * 60 * 60;

  const dailyBuckets = new Map();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    dailyBuckets.set(key, { day: dayNames[d.getUTCDay()], solved: 0, upsolved: 0 });
  }

  for (const sub of submissions) {
    const v = sub?.verdict || 'OTHER';
    verdictCounts.set(v, (verdictCounts.get(v) || 0) + 1);

    if (v === 'OK' && sub?.contestId && sub?.problem?.index) {
      const pKey = `${sub.contestId}:${String(sub.problem.index).toUpperCase()}`;
      solvedKeys.add(pKey);

      if (sub.creationTimeSeconds >= weekStartSec) {
        const dayKey = new Date(sub.creationTimeSeconds * 1000).toISOString().slice(0, 10);
        const bucket = dailyBuckets.get(dayKey);
        if (bucket) {
          bucket.solved += 1;
        }
      }
    }
  }

  const verdictData = [...verdictCounts.entries()]
    .map(([verdict, count]) => ({ verdict, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    totalSolved: solvedKeys.size,
    verdictData,
    weeklyData: [...dailyBuckets.values()],
  };
}

export async function getSkillProfile(userId) {
  const profile = await prisma.learnerProfile.findUnique({
    where: { userId },
    include: { topicScores: { include: { topic: true }, orderBy: { score: 'asc' } } },
  });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Learner profile not found');

  let cfRating = null;
  let totalSolved = 0;
  let verdictData = [];
  let weeklyData = [];

  if (profile.cfVerified && profile.cfHandle) {
    const [info, submissions] = await Promise.all([
      getUserInfo(profile.cfHandle).catch(() => null),
      getUserSubmissions(profile.cfHandle, 10000).catch(() => []),
    ]);
    cfRating = info?.rating ?? null;
    const summary = summarizeSubmissions(submissions);
    totalSolved = summary.totalSolved;
    verdictData = summary.verdictData;
    weeklyData = summary.weeklyData;
  }

  const dates = profile.topicScores.map((s) => s.updatedAt.getTime());
  return {
    cfHandle: profile.cfHandle,
    cfRating,
    totalSolved,
    verdictData,
    weeklyData,
    topics: profile.topicScores.map((s) => ({
      topicId: s.topicId,
      name: s.topic.name,
      score: s.score,
      solvedCount: s.solvedCount,
      failedCount: s.failedCount,
      strength: strengthOf(s.score, s.solvedCount + s.failedCount),
    })),
    updatedAt: dates.length ? new Date(Math.max(...dates)).toISOString() : null,
  };
}

export async function refreshSkillProfile(userId) {
  await syncLearnerTopicScores(userId);
  return getSkillProfile(userId);
}
