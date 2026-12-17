// Pure function: picks the weakest topics (topics with enough data come first),
// puts unmet prerequisites first,
// and suggests up to 3 unsolved problems near the learner's level.

import { MIN_PROBLEMS } from './computeTopicScores.js';

const STRONG_ABOVE = 70; // same limit as strengthOf()
const WEAK_TOPICS = 3;
const PROBLEMS_PER_TOPIC = 3;

export function buildLearningPath({ topics, prerequisites, scores, problems, solved, rating }) {
  const nameById = new Map(topics.map((t) => [t.id, t.name]));
  const scoreById = new Map(scores.map((s) => [s.topicId, s.score]));
  const isStrong = (id) => (scoreById.get(id) ?? 0) > STRONG_ABOVE;

  const enough = (s) => s.solvedCount + s.failedCount >= MIN_PROBLEMS;
  const weakest = scores
    .filter((s) => s.score <= STRONG_ABOVE)
    .sort((a, b) => enough(b) - enough(a) || a.score - b.score)
    .slice(0, WEAK_TOPICS);
  const weakIds = new Set(weakest.map((s) => s.topicId));

  const ordered = [];
  const seen = new Set();
  const visit = (topicId) => {
    if (seen.has(topicId)) return;
    seen.add(topicId);
    for (const edge of prerequisites) {
      if (edge.topicId === topicId && !isStrong(edge.prerequisiteTopicId)) {
        visit(edge.prerequisiteTopicId);
      }
    }
    ordered.push(topicId);
  };
  weakest.forEach((s) => visit(s.topicId));

  // Unrated learners get 800-1200, others a window around their rating.
  const min = rating ? Math.max(800, Math.min(rating - 100, 3200)) : 800;
  const max = rating ? min + 400 : 1200;

  const used = new Set(); // do not suggest the same problem under two topics
  return ordered.map((topicId, i) => {
    const topicName = nameById.get(topicId);
    const picked = problems
      .filter((p) => {
        const key = `${p.contestId}:${p.index}`;
        return (
          p.tags.includes(topicName) &&
          p.rating >= min &&
          p.rating <= max &&
          !solved.has(key) &&
          !used.has(key)
        );
      })
      .sort((a, b) => a.rating - b.rating)
      .slice(0, PROBLEMS_PER_TOPIC);
    picked.forEach((p) => used.add(`${p.contestId}:${p.index}`));

    return {
      order: i + 1,
      topicId,
      topicName,
      reason: weakIds.has(topicId) ? 'WEAK_TOPIC' : 'PREREQUISITE',
      problems: picked.map(({ contestId, index, name, rating: r, url }) => ({
        contestId,
        index,
        name,
        rating: r,
        url,
      })),
    };
  });
}
