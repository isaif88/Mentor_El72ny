import { MIN_PROBLEMS } from './computeTopicScores.js';

const STRONG_ABOVE = 70; // same limit as strengthOf()
const HOW_MANY = 3;

// Weakest topics (not STRONG) that have enough data to judge, lowest score first.
// scores: [{ topicId, name, score, solvedCount, failedCount }]
export function pickWeakTopics(scores, howMany = HOW_MANY) {
  return scores
    .filter((s) => s.solvedCount + s.failedCount >= MIN_PROBLEMS)
    .filter((s) => s.score <= STRONG_ABOVE)
    .sort((a, b) => a.score - b.score)
    .slice(0, howMany)
    .map(({ topicId, name }) => ({ topicId, name }));
}
