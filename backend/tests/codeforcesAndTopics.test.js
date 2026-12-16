import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { prisma } from '../src/utils/prisma.js';
import { checkVerification } from '../src/services/codeforcesVerify.service.js';
import { calculateTopicScores } from '../src/services/topicScore.service.js';
import {
  CF_MIN_INTERVAL_MS,
  getUserInfo,
  getUserSubmissions,
  resetCfStateForTest,
} from '../src/services/codeforces/index.js';
import { AppError } from '../src/utils/AppError.js';

const TEST_SECRET = 'test-jwt-secret-for-cf-topics';

function makeToken(id, role) {
  process.env.JWT_SECRET = TEST_SECRET;
  return jwt.sign({ sub: id, role }, TEST_SECRET, { expiresIn: '1h' });
}

function stubProp(t, obj, prop, impl) {
  const original = obj[prop];
  obj[prop] = impl;
  t.after(() => {
    obj[prop] = original;
  });
}

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('checkVerification rejects submission before or in same second as challenge and accepts strictly after', async (t) => {
  resetCfStateForTest();
  t.after(() => resetCfStateForTest());

  const challengeCreatedAt = new Date('2026-12-15T12:00:00.000Z');
  const challengeCreatedSec = Math.floor(challengeCreatedAt.getTime() / 1000);

  stubProp(t, prisma.verificationChallenge, 'findFirst', async () => ({
    id: 'ch-1',
    userId: 'learner-1',
    handle: 'tourist',
    contestId: 4,
    problemIndex: 'A',
    createdAt: challengeCreatedAt,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  }));

  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  // Submission 10s BEFORE challenge -> must be rejected
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        status: 'OK',
        result: [
          {
            contestId: 4,
            problem: { index: 'A' },
            creationTimeSeconds: challengeCreatedSec - 10,
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  const beforeRes = await checkVerification('learner-1', 'LEARNER');
  assert.deepEqual(beforeRes, { verified: false, reason: 'SUBMISSION_NOT_FOUND' });

  // Submission in the SAME second as challenge -> must be rejected
  resetCfStateForTest();
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        status: 'OK',
        result: [
          {
            contestId: 4,
            problem: { index: 'A' },
            creationTimeSeconds: challengeCreatedSec,
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  const sameSecRes = await checkVerification('learner-1', 'LEARNER');
  assert.deepEqual(sameSecRes, { verified: false, reason: 'SUBMISSION_NOT_FOUND' });

  // Submission 5s AFTER challenge -> accepted
  resetCfStateForTest();
  globalThis.fetch = async (url) => {
    if (String(url).includes('user.status')) {
      return new Response(
        JSON.stringify({
          status: 'OK',
          result: [
            {
              contestId: 4,
              problem: { index: 'A' },
              creationTimeSeconds: challengeCreatedSec + 5,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(
      JSON.stringify({
        status: 'OK',
        result: [{ handle: 'tourist', rating: 3500, rank: 'legendary grandmaster' }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  stubProp(t, prisma, '$transaction', async (fn) =>
    fn({
      learnerProfile: { update: async () => ({}) },
      verificationChallenge: { deleteMany: async () => ({ count: 1 }) },
    })
  );

  const afterRes = await checkVerification('learner-1', 'LEARNER');
  assert.deepEqual(afterRes, {
    verified: true,
    cfRating: 3500,
    cfRank: 'legendary grandmaster',
  });
});

test('checkVerification returns EXPIRED when challenge is past expiresAt', async (t) => {
  stubProp(t, prisma.verificationChallenge, 'findFirst', async () => ({
    id: 'ch-expired',
    userId: 'learner-1',
    handle: 'tourist',
    contestId: 4,
    problemIndex: 'A',
    createdAt: new Date(Date.now() - 20 * 60 * 1000),
    expiresAt: new Date(Date.now() - 1000),
  }));

  const res = await checkVerification('learner-1', 'LEARNER');
  assert.deepEqual(res, { verified: false, reason: 'EXPIRED' });
});

test('checkVerification resets APPROVED mentor status to PENDING when verifying a different handle', async (t) => {
  resetCfStateForTest();
  t.after(() => resetCfStateForTest());
  const challengeCreatedAt = new Date('2026-12-15T12:00:00.000Z');
  const challengeCreatedSec = Math.floor(challengeCreatedAt.getTime() / 1000);

  stubProp(t, prisma.verificationChallenge, 'findFirst', async () => ({
    id: 'ch-mentor',
    userId: 'mentor-1',
    handle: 'new_handle',
    contestId: 4,
    problemIndex: 'A',
    createdAt: challengeCreatedAt,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  }));

  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = async (url) => {
    if (String(url).includes('user.status')) {
      return new Response(
        JSON.stringify({
          status: 'OK',
          result: [
            {
              contestId: 4,
              problem: { index: 'A' },
              creationTimeSeconds: challengeCreatedSec + 1,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(
      JSON.stringify({
        status: 'OK',
        result: [{ handle: 'new_handle', rating: 1900, rank: 'candidate master' }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  let capturedMentorUpdate = null;
  stubProp(t, prisma, '$transaction', async (fn) =>
    fn({
      mentorProfile: {
        findUnique: async () => ({ status: 'APPROVED', cfHandle: 'old_handle' }),
        update: async ({ data }) => {
          capturedMentorUpdate = data;
          return data;
        },
      },
      verificationChallenge: { deleteMany: async () => ({ count: 1 }) },
    })
  );

  const res = await checkVerification('mentor-1', 'MENTOR');
  assert.equal(res.verified, true);
  assert.equal(capturedMentorUpdate.cfHandle, 'new_handle');
  assert.equal(capturedMentorUpdate.status, 'PENDING');
});

test('calculateTopicScores deduplicates problems and computes percentages', () => {
  const topics = [
    { id: 't-dp', name: 'dp' },
    { id: 't-math', name: 'math' },
  ];
  const submissions = [
    { contestId: 100, problem: { index: 'A', tags: ['dp', 'math'] }, verdict: 'WRONG_ANSWER' },
    { contestId: 100, problem: { index: 'A', tags: ['dp', 'math'] }, verdict: 'OK' },
    { contestId: 101, problem: { index: 'B', tags: ['dp'] }, verdict: 'TIME_LIMIT_EXCEEDED' },
  ];

  const scores = calculateTopicScores(submissions, topics);
  const dp = scores.find((s) => s.name === 'dp');
  const math = scores.find((s) => s.name === 'math');

  assert.deepEqual(dp, { topicId: 't-dp', name: 'dp', solvedCount: 1, failedCount: 1, score: 50 });
  assert.deepEqual(math, { topicId: 't-math', name: 'math', solvedCount: 1, failedCount: 0, score: 100 });
});

test('POST /api/learners/me/sync-topics replaces TopicScore snapshot atomically and handles empty/outage', async (t) => {
  resetCfStateForTest();
  t.after(() => resetCfStateForTest());

  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  stubProp(t, prisma.user, 'findUnique', async () => ({
    id: 'learner-1',
    role: 'LEARNER',
    isSuspended: false,
  }));

  // Unverified learner -> 403 FORBIDDEN
  stubProp(t, prisma.learnerProfile, 'findUnique', async () => ({
    id: 'lp-1',
    cfHandle: null,
    cfVerified: false,
  }));
  const unverifiedRes = await fetch(`${baseUrl}/api/learners/me/sync-topics`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken('learner-1', 'LEARNER')}` },
  });
  assert.equal(unverifiedRes.status, 403);
  assert.equal((await unverifiedRes.json()).error.code, 'FORBIDDEN');

  // Verified learner -> replaces TopicScore via deleteMany + createMany
  stubProp(t, prisma.learnerProfile, 'findUnique', async () => ({
    id: 'lp-1',
    cfHandle: 'ali_cf',
    cfVerified: true,
  }));
  stubProp(t, prisma.topic, 'findMany', async () => [{ id: 't-dp', name: 'dp' }]);

  const deletedWhere = [];
  const createdData = [];
  stubProp(t, prisma, '$transaction', async (fn) =>
    fn({
      topicScore: {
        deleteMany: async (args) => {
          deletedWhere.push(args.where);
          return { count: 2 };
        },
        createMany: async (args) => {
          createdData.push(...args.data);
          return { count: args.data.length };
        },
      },
    })
  );

  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = async (url) => {
    if (String(url).startsWith(baseUrl)) return originalFetch(url);
    return new Response(
      JSON.stringify({
        status: 'OK',
        result: [{ contestId: 200, problem: { index: 'C', tags: ['dp'] }, verdict: 'OK' }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const syncRes = await originalFetch(`${baseUrl}/api/learners/me/sync-topics`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken('learner-1', 'LEARNER')}` },
  });
  assert.equal(syncRes.status, 200);
  const syncBody = await syncRes.json();
  assert.equal(syncBody.items.length, 1);
  assert.equal(syncBody.items[0].score, 100);
  assert.deepEqual(deletedWhere, [{ learnerProfileId: 'lp-1' }]);
  assert.equal(createdData.length, 1);

  // Sync returning NO scored topics -> still deletes stale rows, skips createMany
  resetCfStateForTest();
  deletedWhere.length = 0;
  createdData.length = 0;
  globalThis.fetch = async (url) => {
    if (String(url).startsWith(baseUrl)) return originalFetch(url);
    return new Response(JSON.stringify({ status: 'OK', result: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const emptySyncRes = await originalFetch(`${baseUrl}/api/learners/me/sync-topics`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken('learner-1', 'LEARNER')}` },
  });
  assert.equal(emptySyncRes.status, 200);
  assert.deepEqual((await emptySyncRes.json()).items, []);
  assert.deepEqual(deletedWhere, [{ learnerProfileId: 'lp-1' }]);
  assert.equal(createdData.length, 0);

  // Codeforces outage -> 503 CF_UNAVAILABLE and does NOT delete existing rows
  resetCfStateForTest();
  deletedWhere.length = 0;
  globalThis.fetch = async (url) => {
    if (String(url).startsWith(baseUrl)) return originalFetch(url);
    throw new Error('ETIMEDOUT');
  };

  const outageRes = await originalFetch(`${baseUrl}/api/learners/me/sync-topics`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken('learner-1', 'LEARNER')}` },
  });
  assert.equal(outageRes.status, 503);
  assert.equal((await outageRes.json()).error.code, 'CF_UNAVAILABLE');
  assert.equal(deletedWhere.length, 0);
});

test('Codeforces client throttles concurrent outbound requests and preserves error shape', async (t) => {
  resetCfStateForTest();
  t.after(() => resetCfStateForTest());
  assert.equal(CF_MIN_INTERVAL_MS, 2000);

  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const callTimestamps = [];
  let callCount = 0;

  globalThis.fetch = async (url) => {
    callTimestamps.push(Date.now());
    callCount += 1;
    if (callCount === 1) {
      throw new Error('network glitch');
    }
    if (String(url).includes('user.info')) {
      return new Response(
        JSON.stringify({
          status: 'OK',
          result: [{ handle: 'tourist', rating: 3500, rank: 'legendary grandmaster' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ status: 'OK', result: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const [firstResult, secondResult] = await Promise.allSettled([
    getUserSubmissions('tourist', 5),
    getUserInfo('tourist'),
  ]);

  assert.equal(firstResult.status, 'rejected');
  assert.ok(firstResult.reason instanceof AppError);
  assert.equal(firstResult.reason.status, 503);
  assert.equal(firstResult.reason.code, 'CF_UNAVAILABLE');

  assert.equal(secondResult.status, 'fulfilled');
  assert.equal(secondResult.value.handle, 'tourist');

  assert.equal(callTimestamps.length, 2);
  const gapMs = callTimestamps[1] - callTimestamps[0];
  assert.ok(gapMs >= CF_MIN_INTERVAL_MS - 50, `Expected >= ~2000ms gap, got ${gapMs}ms`);
});
