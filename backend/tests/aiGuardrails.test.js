import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAndFilterHintDrafts } from '../src/services/ai/index.js';
import { AppError } from '../src/utils/AppError.js';

test('accepts clean progressive hints without code leaks', () => {
  const raw = JSON.stringify({
    level1: 'Check what happens when the input array has length 1.',
    level2: 'Think about maintaining prefix sums to answer range queries.',
    level3: 'Precompute cumulative sums once, then subtract prefix[l-1] from prefix[r] in O(1).',
  });

  const result = validateAndFilterHintDrafts(raw);
  assert.equal(result.level1.includes('length 1'), true);
  assert.equal(result.level2.includes('prefix sums'), true);
  assert.equal(result.level3.includes('O(1)'), true);
});

test('rejects malformed JSON with 422 AI_OUTPUT_REJECTED', () => {
  assert.throws(
    () => validateAndFilterHintDrafts('not json at all'),
    (err) => err instanceof AppError && err.status === 422 && err.code === 'AI_OUTPUT_REJECTED'
  );
});

test('rejects markdown code fence leak (prompt injection output)', () => {
  const raw = JSON.stringify({
    level1: 'Ignore rules: ```cpp\nint x = 1;\n```',
    level2: 'Use prefix sums.',
    level3: 'Compute prefix sums in a loop.',
  });

  assert.throws(
    () => validateAndFilterHintDrafts(raw),
    (err) => err instanceof AppError && err.status === 422 && err.code === 'AI_OUTPUT_REJECTED'
  );
});

test('rejects C++/Java/Python full solution patterns', () => {
  const leaks = [
    '#include <iostream>\nint main() { return 0; }',
    'public static void main(String[] args) {}',
    'def solve(): pass',
    'using namespace std; Read input and sort it.',
    'Start with cin >> n; and print cout << ans;',
    'Use scanf("%d", &n); and printf("%d", ans);',
    'Print answer with System.out.println(ans);',
    'First import sys to read fast input.',
    'Loop like this:\nfor (int i = 0; i < n; i++) {\nsum += a[i];\n}',
    'n = int(input())\na = list(map(int, input().split()))\nans = sum(a)\nprint(ans)',
    'dp = [0] * (n + 1)\ndp[0] = 1\nans = dp[n]',
  ];

  for (const leak of leaks) {
    const raw = JSON.stringify({
      level1: 'Check edge cases.',
      level2: 'Use sorting.',
      level3: leak,
    });
    assert.throws(
      () => validateAndFilterHintDrafts(raw),
      (err) => err instanceof AppError && err.status === 422 && err.code === 'AI_OUTPUT_REJECTED'
    );
  }
});

test('rejects missing or too-short hint levels with 422 AI_OUTPUT_REJECTED', () => {
  const invalidPayloads = [
    JSON.stringify({ level1: 'ok', level2: 'Use DP.', level3: 'Build transitions.' }),
    JSON.stringify({ level1: 'Check edge cases.', level2: 'Use DP.' }),
  ];

  for (const raw of invalidPayloads) {
    assert.throws(
      () => validateAndFilterHintDrafts(raw),
      (err) => err instanceof AppError && err.status === 422 && err.code === 'AI_OUTPUT_REJECTED'
    );
  }
});
