import { MIN_PROBLEMS } from './computeTopicScores.js';

const STRONG_ABOVE = 70;
const HOW_MANY = 3;

export function pickWeakTopics(scores, howMany = HOW_MANY) {
  return scores
    .filter((s) => s.solvedCount + s.failedCount >= MIN_PROBLEMS)
    .filter((s) => s.score <= STRONG_ABOVE)
    .sort((a, b) => a.score - b.score)
    .slice(0, howMany)
    .map(({ topicId, name }) => ({ topicId, name }));
}
