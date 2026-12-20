// Pure helpers for handle verification (no database, no network).

export const FALLBACK_PROBLEM = { contestId: 4, index: 'A', name: 'Watermelon' };
const MAX_RATING = 800;

// Picks a random easy problem (rating <= 800) from the problemset.
export function pickChallengeProblem(problems, random = Math.random) {
  const easy = problems.filter(
    (p) => p.rating !== null && p.rating !== undefined && p.rating <= MAX_RATING
  );
  if (easy.length === 0) return FALLBACK_PROBLEM;
  const { contestId, index, name } = easy[Math.floor(random() * easy.length)];
  return { contestId, index, name };
}

// Finds a Compilation Error on the challenge problem, sent after the challenge
// was created and before it expired.
export function findChallengeSubmission(submissions, challenge) {
  const fromSec = Math.floor(challenge.createdAt.getTime() / 1000);
  const toSec = Math.floor(challenge.expiresAt.getTime() / 1000);
  return submissions.find(
    (sub) =>
      sub.contestId === challenge.contestId &&
      String(sub.problem?.index ?? '').toUpperCase() === challenge.problemIndex.toUpperCase() &&
      sub.verdict === 'COMPILATION_ERROR' &&
      sub.creationTimeSeconds > fromSec &&
      sub.creationTimeSeconds <= toSec
  );
}
