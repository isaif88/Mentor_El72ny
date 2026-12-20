const DEFAULT_RATING = 800;
const FAIL_PENALTY = 0.2;

const IGNORED_VERDICTS = new Set(['TESTING', 'COMPILATION_ERROR', 'SKIPPED']);

export const MIN_PROBLEMS = 3;

export function strengthOf(score, attempted) {
  if (attempted < MIN_PROBLEMS) return 'INSUFFICIENT_DATA';
  if (score < 40) return 'WEAK';
  if (score > 70) return 'STRONG';
  return 'MEDIUM';
}

export function computeTopicScores(submissions) {
  const problems = new Map();

  for (const sub of submissions) {
    const index = sub?.problem?.index;
    const { contestId, verdict } = sub ?? {};
    if (!contestId || !index || !verdict || IGNORED_VERDICTS.has(verdict)) continue;

    const key = `${contestId}:${String(index).toUpperCase()}`;
    if (!problems.has(key)) {
      problems.set(key, {
        tags: new Set(sub.problem.tags ?? []),
        weight: sub.problem.rating ?? DEFAULT_RATING,
        solved: false,
        fails: 0,
      });
    }
    const problem = problems.get(key);
    if (verdict === 'OK') problem.solved = true;
    else problem.fails += 1;
  }

  const tags = new Map();
  for (const { tags: names, weight, solved, fails } of problems.values()) {
    for (const name of names) {
      if (!tags.has(name)) {
        tags.set(name, { name, earned: 0, total: 0, solvedCount: 0, failedCount: 0 });
      }
      const tag = tags.get(name);
      tag.total += weight;
      if (solved) {
        tag.earned += weight / (1 + FAIL_PENALTY * fails);
        tag.solvedCount += 1;
      } else {
        tag.failedCount += 1;
      }
    }
  }

  return [...tags.values()].map(({ name, earned, total, solvedCount, failedCount }) => ({
    name,
    score: Math.round((100 * earned) / total),
    solvedCount,
    failedCount,
  }));
}
