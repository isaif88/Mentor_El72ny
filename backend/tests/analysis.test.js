import test from 'node:test';
import assert from 'node:assert/strict';
import { computeTopicScores, strengthOf } from '../src/services/analysis/computeTopicScores.js';

const sub = (index, verdict, rating, tags = ['dp']) => ({
  contestId: 1,
  verdict,
  problem: { index, rating, tags },
});

test('harder unsolved problems weigh more', () => {
  const [dp] = computeTopicScores([sub('A', 'OK', 800), sub('B', 'WRONG_ANSWER', 1600)]);
  assert.deepEqual(dp, { name: 'dp', score: 33, solvedCount: 1, failedCount: 1 });
});

test('failed attempts lower the score, compile errors do not', () => {
  const [dp] = computeTopicScores([
    sub('A', 'COMPILATION_ERROR'),
    sub('A', 'WRONG_ANSWER'),
    sub('A', 'OK'),
  ]);
  assert.equal(dp.score, 83);
});

test('strength limits', () => {
  assert.deepEqual(
    [39, 40, 70, 71].map((score) => strengthOf(score, 3)),
    ['WEAK', 'MEDIUM', 'MEDIUM', 'STRONG'],
  );
  assert.equal(strengthOf(0, 2), 'INSUFFICIENT_DATA');
});
