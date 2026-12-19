import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import express from 'express';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-at-least-32-characters-long-12345';

const { default: app } = await import('../src/app.js');
const { prisma } = await import('../src/utils/prisma.js');
const { assertJwtSecret, signJwt } = await import('../src/utils/jwt.js');
const { createEmailBackoffLimiter } = await import('../src/middleware/rateLimit.js');

function stubProp(t, obj, prop, replacement) {
  const original = obj[prop];
  obj[prop] = replacement;
  t.after(() => {
    obj[prop] = original;
  });
}

async function startTestServer(customApp = app) {
  const server = http.createServer(customApp);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return { server, baseUrl: `http://127.0.0.1:${addr.port}` };
}

test('assertJwtSecret rejects short or placeholder secrets outside test env', () => {
  const origEnv = process.env.NODE_ENV;
  const origSecret = process.env.JWT_SECRET;
  try {
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'short';
    assert.throws(() => assertJwtSecret(), /at least 32 characters/i);

    process.env.JWT_SECRET = 'change-me-to-a-long-random-secret';
    assert.throws(() => assertJwtSecret(), /placeholder/i);

    process.env.JWT_SECRET = 'a'.repeat(32);
    assert.doesNotThrow(() => assertJwtSecret());
  } finally {
    process.env.NODE_ENV = origEnv;
    process.env.JWT_SECRET = origSecret;
  }
});

test('Registration enforces strict schema, role restriction, and password policy', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const adminRole = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'a@example.com',
      password: 'StrongPassword!99',
      name: 'Alice',
      role: 'ADMIN',
    }),
  });
  assert.equal(adminRole.status, 400);

  const extraField = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'a@example.com',
      password: 'StrongPassword!99',
      name: 'Alice',
      role: 'LEARNER',
      isSuspended: false,
    }),
  });
  assert.equal(extraField.status, 400);

  const commonPwd = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'a@example.com',
      password: 'password123',
      name: 'Alice',
      role: 'LEARNER',
    }),
  });
  assert.equal(commonPwd.status, 400);
});

test('loginEmailLimiter resets on 200 success and blocks after max failed attempts', async (t) => {
  const miniApp = express();
  miniApp.use(express.json());
  const limiter = createEmailBackoffLimiter({ baseWindowMs: 5000, maxAttempts: 2 });
  miniApp.post('/login', limiter, (req, res) => {
    if (req.body.ok) return res.status(200).json({ ok: true });
    return res.status(401).json({ error: { code: 'UNAUTHENTICATED' } });
  });
  miniApp.use((err, _req, res, _next) => {
    res.status(err.status || 500).json({ error: { code: err.code, message: err.message } });
  });

  const { server, baseUrl } = await startTestServer(miniApp);
  t.after(() => new Promise((resolve) => server.close(resolve)));

  // Repeated successful logins should never lock out the user
  for (let i = 0; i < 4; i++) {
    const okRes = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'good@example.com', ok: true }),
    });
    assert.equal(okRes.status, 200);
  }

  // Failed attempts exceeding maxAttempts should trigger 429
  for (let i = 0; i < 3; i++) {
    await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bad@example.com', ok: false }),
    });
  }
  const blocked = await fetch(`${baseUrl}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'bad@example.com', ok: false }),
  });
  assert.equal(blocked.status, 429);
});

test('Email verification blocks unverified users and logout revokes JWT via tokenVersion', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  let savedUser = null;
  let savedOtp = null;

  stubProp(t, prisma, '$transaction', async (arg) => {
    if (typeof arg === 'function') {
      return arg({
        user: {
          create: async ({ data }) => {
            savedUser = {
              id: 'sec-user-1',
              ...data,
              tokenVersion: 0,
              createdAt: new Date(),
              learnerProfile: { id: 'lp-1', userId: 'sec-user-1' },
              mentorProfile: null,
            };
            return savedUser;
          },
        },
        learnerProfile: { create: async () => ({ id: 'lp-1' }) },
        mentorProfile: { create: async () => ({ id: 'mp-1' }) },
      });
    }
    return Promise.all(arg);
  });

  stubProp(t, prisma.user, 'findUnique', async ({ where }) => {
    if (!savedUser) return null;
    if (where.email === savedUser.email || where.id === savedUser.id) return savedUser;
    return null;
  });
  stubProp(t, prisma.user, 'update', async ({ where, data }) => {
    if (savedUser && where.id === savedUser.id) {
      if (data.emailVerified !== undefined) savedUser.emailVerified = data.emailVerified;
      if (data.tokenVersion?.increment) {
        savedUser.tokenVersion += data.tokenVersion.increment;
      }
    }
    return savedUser;
  });
  stubProp(t, prisma.emailVerificationCode, 'updateMany', async () => ({ count: 0 }));
  stubProp(t, prisma.emailVerificationCode, 'create', async ({ data }) => {
    savedOtp = { id: 'otp-1', ...data, attempts: 0, usedAt: null, createdAt: new Date() };
    return savedOtp;
  });
  stubProp(t, prisma.emailVerificationCode, 'findFirst', async () => savedOtp);
  stubProp(t, prisma.emailVerificationCode, 'update', async ({ data }) => {
    if (data.usedAt) savedOtp.usedAt = data.usedAt;
    return savedOtp;
  });

  const reg = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'verifyme@example.com',
      password: 'StrongPassword!99',
      name: 'Verify User',
      role: 'LEARNER',
    }),
  });
  assert.equal(reg.status, 201);
  const regBody = await reg.json();
  assert.equal(regBody.requiresVerification, true);

  const blockedMe = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${signJwt(savedUser)}` },
  });
  assert.equal(blockedMe.status, 403);

  let validCode = null;
  for (let c = 100000; c <= 999999; c++) {
    const candidate = String(c);
    const h = crypto.createHash('sha256').update(`${savedUser.id}:${candidate}`).digest('hex');
    if (h === savedOtp.codeHash) {
      validCode = candidate;
      break;
    }
  }
  assert.ok(validCode);

  const verified = await fetch(`${baseUrl}/api/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'verifyme@example.com', code: validCode }),
  });
  assert.equal(verified.status, 200);
  const { token } = await verified.json();
  assert.ok(token);

  const beforeLogout = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(beforeLogout.status, 200);

  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(logoutRes.status, 200);

  const afterLogout = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(afterLogout.status, 401);
});
