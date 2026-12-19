import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLearningPath } from '../src/services/analysis/buildLearningPath.js';

const problem = (index, rating, tags) => ({ contestId: 1, index, name: index, rating, tags, url: '' });

test('prerequisite first, then the weak topic; solved and hard problems are skipped', () => {
  const items = buildLearningPath({
    topics: [{ id: 'g', name: 'graphs' }, { id: 's', name: 'shortest paths' }],
    prerequisites: [{ topicId: 's', prerequisiteTopicId: 'g' }],
    scores: [{ topicId: 's', score: 10 }],
    problems: [
      problem('A', 900, ['graphs']),
      problem('B', 900, ['shortest paths']),
      problem('C', 2500, ['shortest paths']),
      problem('D', 1000, ['shortest paths']),
    ],
    solved: new Set(['1:D']),
    rating: null,
  });
  assert.deepEqual(
    items.map((i) => [i.topicName, i.reason, i.problems.map((p) => p.index)]),
    [['graphs', 'PREREQUISITE', ['A']], ['shortest paths', 'WEAK_TOPIC', ['B']]],
  );
});

test('topics with enough data come before one-problem topics', () => {
  const items = buildLearningPath({
    topics: [{ id: 'g', name: 'graphs' }, { id: 'b', name: 'binary search' }],
    prerequisites: [],
    scores: [
      { topicId: 'g', score: 0, solvedCount: 0, failedCount: 1 },
      { topicId: 'b', score: 55, solvedCount: 4, failedCount: 3 },
    ],
    problems: [],
    solved: new Set(),
    rating: null,
  });
  assert.deepEqual(items.map((i) => i.topicName), ['binary search', 'graphs']);
});
