import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { prisma } from '../src/utils/prisma.js';

const TEST_SECRET = 'test-jwt-secret-for-fixes';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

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

function mockAuthUser(t, user) {
  stubProp(t, prisma.user, 'findUnique', async () => ({
    id: user.id,
    role: user.role,
    isSuspended: false,
  }));
}

function mockMentorProfile(t, status, topicNames = []) {
  stubProp(t, prisma.mentorProfile, 'findUnique', async () => ({
    status,
    topics: topicNames.map((name) => ({ topic: { name } })),
  }));
}

function makeHelpRequestRow(overrides = {}) {
  return {
    id: 'req-1',
    learnerId: 'learner-1',
    mentorId: 'mentor-1',
    status: 'ASSIGNED',
    contestId: 1900,
    problemIndex: 'A',
    problemName: 'Test Problem',
    tags: ['dp', 'math'],
    problemRating: 1200,
    language: 'CPP',
    code: 'int main(){}',
    verdict: 'WRONG_ANSWER',
    failingTest: null,
    note: null,
    createdAt: new Date('2026-12-15T00:00:00.000Z'),
    updatedAt: new Date('2026-12-15T00:00:00.000Z'),
    learner: {
      id: 'learner-1',
      name: 'Ali',
      email: 'ali@example.com',
      learnerProfile: { cfHandle: 'ali_cf' },
    },
    mentor: { id: 'mentor-1', name: 'Sara' },
    ...overrides,
  };
}

test('POST /api/help-requests/:id/claim enforces approved mentor and topic matching atomically', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  // Unapproved mentor -> 403
  mockAuthUser(t, { id: 'mentor-pending', role: 'MENTOR' });
  mockMentorProfile(t, 'PENDING', ['dp']);
  const pendingRes = await fetch(`${baseUrl}/api/help-requests/req-1/claim`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken('mentor-pending', 'MENTOR')}` },
  });
  assert.equal(pendingRes.status, 403);
  assert.equal((await pendingRes.json()).error.code, 'FORBIDDEN');

  // Approved mentor with mismatched topics -> 403
  mockAuthUser(t, { id: 'mentor-mismatch', role: 'MENTOR' });
  mockMentorProfile(t, 'APPROVED', ['graphs']);
  stubProp(t, prisma.helpRequest, 'updateMany', async () => ({ count: 0 }));
  stubProp(t, prisma.helpRequest, 'findUnique', async () => ({
    id: 'req-1',
    status: 'OPEN',
    mentorId: null,
  }));
  const mismatchRes = await fetch(`${baseUrl}/api/help-requests/req-1/claim`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken('mentor-mismatch', 'MENTOR')}` },
  });
  assert.equal(mismatchRes.status, 403);
  assert.equal((await mismatchRes.json()).error.code, 'FORBIDDEN');

  // Already claimed request -> 409 CONFLICT
  mockMentorProfile(t, 'APPROVED', ['dp']);
  stubProp(t, prisma.helpRequest, 'findUnique', async () => ({
    id: 'req-1',
    status: 'ASSIGNED',
    mentorId: 'other-mentor',
  }));
  const conflictRes = await fetch(`${baseUrl}/api/help-requests/req-1/claim`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken('mentor-mismatch', 'MENTOR')}` },
  });
  assert.equal(conflictRes.status, 409);
  assert.equal((await conflictRes.json()).error.code, 'CONFLICT');

  // Missing request -> 404 NOT_FOUND
  stubProp(t, prisma.helpRequest, 'findUnique', async () => null);
  const notFoundRes = await fetch(`${baseUrl}/api/help-requests/missing/claim`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken('mentor-mismatch', 'MENTOR')}` },
  });
  assert.equal(notFoundRes.status, 404);
  assert.equal((await notFoundRes.json()).error.code, 'NOT_FOUND');

  // Approved mentor with matching topics -> 200 and atomic where includes tags
  let capturedWhere = null;
  mockAuthUser(t, { id: 'mentor-1', role: 'MENTOR' });
  mockMentorProfile(t, 'APPROVED', ['dp']);
  stubProp(t, prisma.helpRequest, 'updateMany', async ({ where }) => {
    capturedWhere = where;
    return { count: 1 };
  });
  stubProp(t, prisma.helpRequest, 'findUnique', async () => makeHelpRequestRow());
  const okRes = await fetch(`${baseUrl}/api/help-requests/req-1/claim`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken('mentor-1', 'MENTOR')}` },
  });
  assert.equal(okRes.status, 200);
  assert.deepEqual(capturedWhere, {
    id: 'req-1',
    status: 'OPEN',
    mentorId: null,
    tags: { hasSome: ['dp'] },
  });

  // Approved mentor with no selected topics -> 200 and no tags filter
  mockMentorProfile(t, 'APPROVED', []);
  const okNoTopicsRes = await fetch(`${baseUrl}/api/help-requests/req-1/claim`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken('mentor-1', 'MENTOR')}` },
  });
  assert.equal(okNoTopicsRes.status, 200);
  assert.deepEqual(capturedWhere, {
    id: 'req-1',
    status: 'OPEN',
    mentorId: null,
  });
});

test('PUT /api/help-requests/:id/hints/:level allows unsent edit and rejects sent hint edit with 409', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  mockAuthUser(t, { id: 'mentor-1', role: 'MENTOR' });
  stubProp(t, prisma.helpRequest, 'findUnique', async () => ({
    id: 'req-1',
    mentorId: 'mentor-1',
    status: 'ANSWERED',
  }));

  // Unsent hint -> 200
  stubProp(t, prisma.hint, 'findUnique', async () => ({ sentAt: null }));
  stubProp(t, prisma.hint, 'upsert', async () => ({
    id: 'hint-1',
    requestId: 'req-1',
    level: 1,
    finalText: 'Updated hint',
    sentAt: null,
  }));
  const okRes = await fetch(`${baseUrl}/api/help-requests/req-1/hints/1`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${makeToken('mentor-1', 'MENTOR')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ finalText: 'Updated hint' }),
  });
  assert.equal(okRes.status, 200);

  // Already sent hint -> 409 CONFLICT
  stubProp(t, prisma.hint, 'findUnique', async () => ({
    sentAt: new Date('2026-12-15T01:00:00.000Z'),
  }));
  const sentRes = await fetch(`${baseUrl}/api/help-requests/req-1/hints/1`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${makeToken('mentor-1', 'MENTOR')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ finalText: 'Too late' }),
  });
  assert.equal(sentRes.status, 409);
  assert.equal((await sentRes.json()).error.code, 'CONFLICT');
});

test('POST /api/help-requests and POST /api/upsolve preserve 404 NOT_FOUND vs 503 CF_UNAVAILABLE', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  mockAuthUser(t, { id: 'learner-1', role: 'LEARNER' });
  stubProp(t, prisma.learnerProfile, 'findUnique', async () => ({ cfVerified: true }));
  stubProp(t, prisma.appSetting, 'findUnique', async () => ({ value: 'false' }));
  stubProp(t, prisma.upsolveItem, 'findUnique', async () => null);

  // Stub global fetch so problemset.problems returns an empty list, then contest.standings returns "not found"
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = async (url) => {
    if (String(url).startsWith(baseUrl)) {
      return originalFetch(url);
    }
    if (String(url).includes('problemset.problems')) {
      return new Response(JSON.stringify({ status: 'OK', result: { problems: [] } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(
      JSON.stringify({ status: 'FAILED', comment: 'contestId: Contest with id 999999 not found' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  };

  // Help request -> 404 NOT_FOUND
  const hrNotFound = await originalFetch(`${baseUrl}/api/help-requests`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken('learner-1', 'LEARNER')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contestId: 999999,
      problemIndex: 'A',
      language: 'CPP',
      code: 'int main(){}',
    }),
  });
  assert.equal(hrNotFound.status, 404);
  assert.equal((await hrNotFound.json()).error.code, 'NOT_FOUND');

  // Upsolve -> 404 NOT_FOUND
  const upNotFound = await originalFetch(`${baseUrl}/api/upsolve`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken('learner-1', 'LEARNER')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ contestId: 999999, problemIndex: 'A' }),
  });
  assert.equal(upNotFound.status, 404);
  assert.equal((await upNotFound.json()).error.code, 'NOT_FOUND');

  // Network failure -> 503 CF_UNAVAILABLE
  globalThis.fetch = async (url) => {
    if (String(url).startsWith(baseUrl)) {
      return originalFetch(url);
    }
    throw new Error('ECONNREFUSED');
  };

  const hrUnavailable = await originalFetch(`${baseUrl}/api/help-requests`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken('learner-1', 'LEARNER')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contestId: 1900,
      problemIndex: 'A',
      language: 'CPP',
      code: 'int main(){}',
    }),
  });
  assert.equal(hrUnavailable.status, 503);
  assert.equal((await hrUnavailable.json()).error.code, 'CF_UNAVAILABLE');

  const upUnavailable = await originalFetch(`${baseUrl}/api/upsolve`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken('learner-1', 'LEARNER')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ contestId: 1900, problemIndex: 'A' }),
  });
  assert.equal(upUnavailable.status, 503);
  assert.equal((await upUnavailable.json()).error.code, 'CF_UNAVAILABLE');
});

test('git ignores backend/.env while keeping backend/.env.example unignored', () => {
  const ignored = execFileSync('git', ['check-ignore', 'backend/.env'], {
    cwd: repoRoot,
    encoding: 'utf8',
  }).trim();
  assert.equal(ignored, 'backend/.env');

  assert.throws(() => {
    execFileSync('git', ['check-ignore', 'backend/.env.example'], {
      cwd: repoRoot,
      stdio: 'ignore',
    });
  });
});
