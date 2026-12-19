import test from 'node:test';
import assert from 'node:assert/strict';
import { pickWeakTopics } from '../src/services/analysis/pickWeakTopics.js';

const t = (name, score, solved, failed) => ({ topicId: name, name, score, solvedCount: solved, failedCount: failed });

test('weakest first, skips strong topics and topics with too little data', () => {
  const picked = pickWeakTopics([
    t('dp', 72, 3, 1), t('graphs', 0, 0, 1), t('binary search', 55, 4, 3),
    t('math', 30, 5, 5), t('greedy', 90, 19, 1), t('strings', 60, 6, 2), t('trees', 65, 3, 1),
  ]);
  assert.deepEqual(picked.map((x) => x.name), ['math', 'binary search', 'strings']);
});

test('nothing to pick when no topic has enough data', () => {
  assert.deepEqual(pickWeakTopics([t('graphs', 0, 0, 1)]), []);
});
