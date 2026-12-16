import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { prisma } from '../src/utils/prisma.js';
import {
  hasCycle,
  recommendNextTopics,
  topologicalSort,
} from '../src/services/graph/index.js';
import { getDataConfidence } from '../src/services/analytics.service.js';
import { scoreMentorCandidate } from '../src/services/mentorDiscovery.service.js';
import { computeConversationPriority } from '../src/services/inbox.service.js';
import { gradeObjectiveAnswers } from '../src/services/assessment.service.js';
import { saveRecording } from '../src/services/storage/recordingStorage.js';
import { AppError } from '../src/utils/AppError.js';

const TEST_SECRET = 'test-jwt-secret-platform-modules';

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

test('graph algorithms detect cycles, sort topologically, and recommend unlocked topics', () => {
  const topics = [
    { id: 't1', name: 'arrays' },
    { id: 't2', name: 'prefix sums' },
    { id: 't3', name: 'binary search' },
  ];
  const edges = [
    { topicId: 't2', prerequisiteTopicId: 't1' },
    { topicId: 't3', prerequisiteTopicId: 't2' },
  ];

  assert.equal(hasCycle(['t1', 't2', 't3'], edges), false);
  assert.equal(
    hasCycle(['t1', 't2', 't3'], [...edges, { topicId: 't1', prerequisiteTopicId: 't3' }]),
    true
  );

  const sorted = topologicalSort(topics, edges).map((t) => t.name);
  assert.deepEqual(sorted, ['arrays', 'prefix sums', 'binary search']);

  const recs = recommendNextTopics(topics, edges, [
    { topicId: 't1', score: 85, solvedCount: 5, failedCount: 1 },
  ]);
  assert.equal(recs.find((r) => r.name === 'prefix sums').recommended, true);
  assert.equal(recs.find((r) => r.name === 'binary search').recommended, false);
});

test('getDataConfidence guards against small submission counts', () => {
  assert.equal(getDataConfidence(0), 'INSUFFICIENT_DATA');
  assert.equal(getDataConfidence(2), 'INSUFFICIENT_DATA');
  assert.equal(getDataConfidence(4), 'LOW');
  assert.equal(getDataConfidence(10), 'MEDIUM');
  assert.equal(getDataConfidence(20), 'HIGH');
});

test('scoreMentorCandidate excludes suspended, non-accepting, and full-capacity mentors', () => {
  assert.equal(
    scoreMentorCandidate({
      status: 'APPROVED',
      isSuspended: true,
      isAcceptingRequests: true,
      maxCapacity: 5,
      activeCount: 1,
      topics: [],
    }),
    null
  );
  assert.equal(
    scoreMentorCandidate({
      status: 'APPROVED',
      isSuspended: false,
      isAcceptingRequests: false,
      maxCapacity: 5,
      activeCount: 1,
      topics: [],
    }),
    null
  );
  assert.equal(
    scoreMentorCandidate({
      status: 'APPROVED',
      isSuspended: false,
      isAcceptingRequests: true,
      maxCapacity: 3,
      activeCount: 3,
      topics: [],
    }),
    null
  );

  const valid = scoreMentorCandidate(
    {
      status: 'APPROVED',
      isSuspended: false,
      isAcceptingRequests: true,
      maxCapacity: 5,
      activeCount: 1,
      averageRating: 4.5,
      cfRating: 1900,
      topics: [{ name: 'dp' }],
    },
    { topic: 'dp' }
  );
  assert.ok(valid.score > 100);
});

test('computeConversationPriority does not mark single new message URGENT and scores multi-factor urgency', () => {
  const singleNew = computeConversationPriority({
    unreadCount: 1,
    waitingHours: 0,
    isPinned: false,
  });
  assert.equal(singleNew.priorityLevel, 'LOW');

  const soonContest = new Date(Date.now() + 12 * 60 * 60 * 1000);
  const urgent = computeConversationPriority({
    unreadCount: 3,
    waitingHours: 25,
    targetContestDate: soonContest,
    isPinned: true,
  });
  assert.equal(urgent.priorityLevel, 'URGENT');
  assert.ok(urgent.reasons.length >= 3);
});

test('gradeObjectiveAnswers calculates pass and fail scores', () => {
  const questions = [
    { id: 'q1', points: 10, isObjective: true, correctAnswer: 'O(N log N)' },
    { id: 'q2', points: 10, isObjective: true, correctAnswer: 'Binary Search' },
  ];

  const pass = gradeObjectiveAnswers(
    questions,
    [
      { questionId: 'q1', answer: 'o(n log n)' },
      { questionId: 'q2', answer: 'Binary Search' },
    ],
    70
  );
  assert.equal(pass.score, 100);
  assert.equal(pass.passed, true);

  const fail = gradeObjectiveAnswers(
    questions,
    [
      { questionId: 'q1', answer: 'O(N^2)' },
      { questionId: 'q2', answer: 'Binary Search' },
    ],
    70
  );
  assert.equal(fail.score, 50);
  assert.equal(fail.passed, false);
});

test('saveRecording fails clearly with 503 STORAGE_NOT_CONFIGURED when storage is disabled', async () => {
  const prev = process.env.RECORDING_STORAGE_MODE;
  process.env.RECORDING_STORAGE_MODE = 'disabled';
  try {
    await assert.rejects(
      () =>
        saveRecording({
          mimeType: 'video/webm',
          dataBase64: Buffer.from('test').toString('base64'),
        }),
      (err) => err instanceof AppError && err.status === 503 && err.code === 'STORAGE_NOT_CONFIGURED'
    );
  } finally {
    if (prev === undefined) delete process.env.RECORDING_STORAGE_MODE;
    else process.env.RECORDING_STORAGE_MODE = prev;
  }
});

test('claimHelpRequest enforces mentor workload capacity and accepting status', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  stubProp(t, prisma.user, 'findUnique', async () => ({
    id: 'mentor-1',
    role: 'MENTOR',
    isSuspended: false,
  }));

  stubProp(t, prisma.mentorProfile, 'findUnique', async () => ({
    status: 'APPROVED',
    isAcceptingRequests: true,
    maxCapacity: 2,
    topics: [],
  }));
  stubProp(t, prisma.helpRequest, 'count', async () => 2);

  const res = await fetch(`${baseUrl}/api/help-requests/req-1/claim`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken('mentor-1', 'MENTOR')}` },
  });
  assert.equal(res.status, 409);
  assert.equal((await res.json()).error.code, 'CONFLICT');
});

test('Saved Problems CRUD and RBAC routes enforce auth and roles', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  stubProp(t, prisma.user, 'findUnique', async () => ({
    id: 'learner-1',
    role: 'LEARNER',
    isSuspended: false,
  }));

  stubProp(t, prisma.savedProblem, 'create', async ({ data }) => ({
    id: 'sp-1',
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  }));

  const createRes = await fetch(`${baseUrl}/api/learners/me/saved-problems`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken('learner-1', 'LEARNER')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: 'Watermelon',
      url: 'https://codeforces.com/problemset/problem/4/A',
      topicName: 'math',
      difficulty: 800,
      status: 'SAVED',
    }),
  });
  assert.equal(createRes.status, 201);
  assert.equal((await createRes.json()).item.title, 'Watermelon');

  // Learner cannot access admin audit logs
  const adminRes = await fetch(`${baseUrl}/api/admin/audit-logs`, {
    headers: { Authorization: `Bearer ${makeToken('learner-1', 'LEARNER')}` },
  });
  assert.equal(adminRes.status, 403);
  assert.equal((await adminRes.json()).error.code, 'FORBIDDEN');
});
