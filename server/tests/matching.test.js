import test from 'node:test';
import assert from 'node:assert/strict';
import { rankMentorsByOverlap } from '../src/services/matchingRules.js';

const m = (id, topicIds, averageRating = null, ratingsCount = 0) => ({ id, topicIds, averageRating, ratingsCount });

test('more shared topics first, then rating; no overlap is dropped', () => {
  const ranked = rankMentorsByOverlap(
    [m('low', ['a'], 4.9), m('both', ['a', 'b'], 3.0), m('high', ['a'], 5.0), m('none', ['z'], 5.0), m('unrated', ['a'])],
    ['a', 'b']
  );
  assert.deepEqual(ranked.map((x) => x.id), ['both', 'high', 'low', 'unrated']);
  assert.deepEqual(ranked[0].matchedTopicIds, ['a', 'b']);
});

test('no topics wanted gives no mentors', () => {
  assert.deepEqual(rankMentorsByOverlap([m('x', ['a'])], []), []);
});
