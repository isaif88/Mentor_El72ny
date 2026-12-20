import test from 'node:test';
import assert from 'node:assert/strict';
import { findChallengeSubmission, pickChallengeProblem, FALLBACK_PROBLEM } from '../src/services/verification/challengeRules.js';

const challenge = {
  contestId: 7, problemIndex: 'A',
  createdAt: new Date(1000 * 1000), expiresAt: new Date(1600 * 1000),
};
const sub = (over) => ({ contestId: 7, problem: { index: 'A' }, verdict: 'COMPILATION_ERROR', creationTimeSeconds: 1100, ...over });

test('only a Compilation Error inside the window counts', () => {
  assert.ok(findChallengeSubmission([sub({})], challenge));
  assert.equal(findChallengeSubmission([sub({ verdict: 'WRONG_ANSWER' })], challenge), undefined);
  assert.equal(findChallengeSubmission([sub({ verdict: 'OK' })], challenge), undefined);
  assert.equal(findChallengeSubmission([sub({ creationTimeSeconds: 900 })], challenge), undefined);
  assert.equal(findChallengeSubmission([sub({ creationTimeSeconds: 1700 })], challenge), undefined);
  assert.equal(findChallengeSubmission([sub({ contestId: 8 })], challenge), undefined);
  assert.equal(findChallengeSubmission([sub({ problem: { index: 'B' } })], challenge), undefined);
});

test('picks only easy rated problems, falls back when none', () => {
  const problems = [
    { contestId: 1, index: 'A', name: 'x', rating: 800 },
    { contestId: 2, index: 'A', name: 'y', rating: 1500 },
    { contestId: 3, index: 'A', name: 'z', rating: null },
  ];
  for (const r of [0, 0.5, 0.99]) assert.equal(pickChallengeProblem(problems, () => r).contestId, 1);
  assert.deepEqual(pickChallengeProblem([problems[1]]), FALLBACK_PROBLEM);
});
