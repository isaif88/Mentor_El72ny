import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { prisma } from '../src/utils/prisma.js';

const TEST_SECRET = 'test-jwt-secret-for-visibility';

function stubPrisma(t, delegate, methodName, impl) {
  const original = delegate[methodName];
  delegate[methodName] = impl;
  t.after(() => {
    delegate[methodName] = original;
  });
}

function makeToken(id, role) {
  process.env.JWT_SECRET = TEST_SECRET;
  return jwt.sign({ sub: id, role }, TEST_SECRET, { expiresIn: '1h' });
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

function makeHelpRequestRow(overrides = {}) {
  return {
    id: 'req-1',
    learnerId: 'learner-1',
    mentorId: null,
    status: 'OPEN',
    contestId: 1900,
    problemIndex: 'A',
    problemName: 'Test Problem',
    tags: ['dp', 'math'],
    problemRating: 1200,
    language: 'CPP',
    code: '#include <iostream>\nint main(){}',
    verdict: 'WRONG_ANSWER',
    failingTest: null,
    note: null,
    createdAt: new Date('2026-12-15T00:00:00.000Z'),
    updatedAt: new Date('2026-12-15T00:00:00.000Z'),
    learner: {
      id: 'learner-1',
      name: 'Ali',
      learnerProfile: { cfHandle: 'ali_cf' },
    },
    mentor: null,
    hints: [
      {
        id: 'hint-1',
        requestId: 'req-1',
        level: 1,
        aiDraft: 'secret ai draft',
        finalText: 'Check base case',
        approvedByMentor: true,
        sentAt: new Date('2026-12-15T01:00:00.000Z'),
        learnerFeedback: null,
      },
    ],
    ...overrides,
  };
}

function mockAuthUser(t, user) {
  stubPrisma(t, prisma.user, 'findUnique', async () => ({
    id: user.id,
    role: user.role,
    isSuspended: false,
  }));
}

function mockMentorProfile(t, status, topicNames = []) {
  stubPrisma(t, prisma.mentorProfile, 'findUnique', async () => ({
    status,
    topics: topicNames.map((name) => ({ topic: { name } })),
  }));
}

test('GET /api/help-requests?scope=available rejects unapproved mentor with 403 FORBIDDEN', async (t) => {
  mockAuthUser(t, { id: 'mentor-pending', role: 'MENTOR' });
  mockMentorProfile(t, 'PENDING', ['dp']);

  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const res = await fetch(`${baseUrl}/api/help-requests?scope=available`, {
    headers: { Authorization: `Bearer ${makeToken('mentor-pending', 'MENTOR')}` },
  });
  assert.equal(res.status, 403);
  const body = await res.json();
  assert.equal(body.error.code, 'FORBIDDEN');
  assert.equal(typeof body.error.message, 'string');
});

test('GET /api/help-requests?scope=available allows approved mentor and filters by topics', async (t) => {
  mockAuthUser(t, { id: 'mentor-ok', role: 'MENTOR' });
  mockMentorProfile(t, 'APPROVED', ['dp']);

  let capturedWhere = null;
  stubPrisma(t, prisma.helpRequest, 'findMany', async ({ where }) => {
    capturedWhere = where;
    return [makeHelpRequestRow()];
  });
  stubPrisma(t, prisma.helpRequest, 'count', async () => 1);

  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const res = await fetch(`${baseUrl}/api/help-requests?scope=available`, {
    headers: { Authorization: `Bearer ${makeToken('mentor-ok', 'MENTOR')}` },
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.items.length, 1);
  assert.deepEqual(capturedWhere, { status: 'OPEN', tags: { hasSome: ['dp'] } });
});

test('GET /api/help-requests/:id blocks unapproved mentor with 403 FORBIDDEN', async (t) => {
  mockAuthUser(t, { id: 'mentor-pending', role: 'MENTOR' });
  mockMentorProfile(t, 'PENDING', ['dp']);
  stubPrisma(t, prisma.helpRequest, 'findUnique', async () => makeHelpRequestRow());

  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const res = await fetch(`${baseUrl}/api/help-requests/req-1`, {
    headers: { Authorization: `Bearer ${makeToken('mentor-pending', 'MENTOR')}` },
  });
  assert.equal(res.status, 403);
  const body = await res.json();
  assert.equal(body.error.code, 'FORBIDDEN');
});

test('GET /api/help-requests/:id blocks approved mentor when OPEN request tags do not match topics', async (t) => {
  mockAuthUser(t, { id: 'mentor-ok', role: 'MENTOR' });
  mockMentorProfile(t, 'APPROVED', ['graphs']);
  stubPrisma(t, prisma.helpRequest, 'findUnique', async () =>
    makeHelpRequestRow({ tags: ['dp', 'math'] })
  );

  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const res = await fetch(`${baseUrl}/api/help-requests/req-1`, {
    headers: { Authorization: `Bearer ${makeToken('mentor-ok', 'MENTOR')}` },
  });
  assert.equal(res.status, 403);
  const body = await res.json();
  assert.equal(body.error.code, 'FORBIDDEN');
});

test('GET /api/help-requests/:id allows approved mentor when OPEN request matches topics', async (t) => {
  mockAuthUser(t, { id: 'mentor-ok', role: 'MENTOR' });
  mockMentorProfile(t, 'APPROVED', ['math']);
  stubPrisma(t, prisma.helpRequest, 'findUnique', async () =>
    makeHelpRequestRow({ tags: ['dp', 'math'] })
  );
  stubPrisma(t, prisma.topicScore, 'findMany', async () => []);

  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const res = await fetch(`${baseUrl}/api/help-requests/req-1`, {
    headers: { Authorization: `Bearer ${makeToken('mentor-ok', 'MENTOR')}` },
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.request.id, 'req-1');
});

test('GET /api/help-requests/:id allows approved mentor with no selected topics on any OPEN request', async (t) => {
  mockAuthUser(t, { id: 'mentor-notopics', role: 'MENTOR' });
  mockMentorProfile(t, 'APPROVED', []);
  stubPrisma(t, prisma.helpRequest, 'findUnique', async () =>
    makeHelpRequestRow({ tags: ['geometry'] })
  );
  stubPrisma(t, prisma.topicScore, 'findMany', async () => []);

  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const res = await fetch(`${baseUrl}/api/help-requests/req-1`, {
    headers: { Authorization: `Bearer ${makeToken('mentor-notopics', 'MENTOR')}` },
  });
  assert.equal(res.status, 200);
});

test('GET /api/help-requests/:id allows assigned approved mentor even if request is ASSIGNED and tags differ', async (t) => {
  mockAuthUser(t, { id: 'mentor-assigned', role: 'MENTOR' });
  mockMentorProfile(t, 'APPROVED', ['graphs']);
  stubPrisma(t, prisma.helpRequest, 'findUnique', async () =>
    makeHelpRequestRow({
      status: 'ASSIGNED',
      mentorId: 'mentor-assigned',
      tags: ['dp'],
    })
  );
  stubPrisma(t, prisma.topicScore, 'findMany', async () => []);

  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const res = await fetch(`${baseUrl}/api/help-requests/req-1`, {
    headers: { Authorization: `Bearer ${makeToken('mentor-assigned', 'MENTOR')}` },
  });
  assert.equal(res.status, 200);
});

test('GET /api/help-requests/:id enforces learner ownership and preserves ADMIN access', async (t) => {
  stubPrisma(t, prisma.helpRequest, 'findUnique', async () => makeHelpRequestRow());
  stubPrisma(t, prisma.topicScore, 'findMany', async () => []);

  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  // Different learner -> 403
  mockAuthUser(t, { id: 'learner-other', role: 'LEARNER' });
  const otherRes = await fetch(`${baseUrl}/api/help-requests/req-1`, {
    headers: { Authorization: `Bearer ${makeToken('learner-other', 'LEARNER')}` },
  });
  assert.equal(otherRes.status, 403);

  // Owner learner -> 200 without aiDraft
  mockAuthUser(t, { id: 'learner-1', role: 'LEARNER' });
  const ownerRes = await fetch(`${baseUrl}/api/help-requests/req-1`, {
    headers: { Authorization: `Bearer ${makeToken('learner-1', 'LEARNER')}` },
  });
  assert.equal(ownerRes.status, 200);
  const ownerBody = await ownerRes.json();
  assert.equal(ownerBody.hints[0].aiDraft, undefined);

  // ADMIN -> 200 with topicHistory
  mockAuthUser(t, { id: 'admin-1', role: 'ADMIN' });
  const adminRes = await fetch(`${baseUrl}/api/help-requests/req-1`, {
    headers: { Authorization: `Bearer ${makeToken('admin-1', 'ADMIN')}` },
  });
  assert.equal(adminRes.status, 200);
  const adminBody = await adminRes.json();
  assert.ok(Array.isArray(adminBody.topicHistory));
});
