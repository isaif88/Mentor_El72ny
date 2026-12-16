import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { validate } from '../src/middleware/validate.js';
import { createRateLimiter } from '../src/middleware/rateLimit.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { requireRole } from '../src/middleware/auth.js';
import { AppError } from '../src/utils/AppError.js';

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('validate middleware passes parsed body and rejects invalid body with 400 VALIDATION_ERROR', () => {
  const middleware = validate({
    body: z.object({ count: z.coerce.number().int().positive() }),
  });

  const validReq = { body: { count: '5' } };
  let capturedErr = null;
  middleware(validReq, {}, (err) => {
    capturedErr = err || null;
  });
  assert.equal(capturedErr, null);
  assert.equal(validReq.body.count, 5);

  const invalidReq = { body: { count: -1 } };
  middleware(invalidReq, {}, (err) => {
    capturedErr = err;
  });
  assert.ok(capturedErr instanceof AppError);
  assert.equal(capturedErr.status, 400);
  assert.equal(capturedErr.code, 'VALIDATION_ERROR');
  assert.ok(Array.isArray(capturedErr.details));
});

test('createRateLimiter blocks requests over max with 429 RATE_LIMITED', () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 2, keyPrefix: 'test' });
  const req = { ip: '127.0.0.1' };
  const results = [];

  for (let i = 0; i < 3; i++) {
    limiter(req, {}, (err) => results.push(err || null));
  }

  assert.equal(results[0], null);
  assert.equal(results[1], null);
  assert.ok(results[2] instanceof AppError);
  assert.equal(results[2].status, 429);
  assert.equal(results[2].code, 'RATE_LIMITED');
});

test('createRateLimiter prunes expired IP entries on cleanup', async () => {
  const limiter = createRateLimiter({ windowMs: 20, max: 5, keyPrefix: 'prune' });

  limiter({ ip: '10.0.0.1' }, {}, () => {});
  limiter({ ip: '10.0.0.2' }, {}, () => {});
  assert.equal(limiter._hits.size, 2);

  await new Promise((resolve) => setTimeout(resolve, 30));

  limiter({ ip: '10.0.0.3' }, {}, () => {});
  assert.equal(limiter._hits.has('prune:10.0.0.1'), false);
  assert.equal(limiter._hits.has('prune:10.0.0.2'), false);
  assert.equal(limiter._hits.has('prune:10.0.0.3'), true);
  assert.equal(limiter._hits.size, 1);
});

test('errorHandler formats AppError and masks unexpected errors', () => {
  const res1 = createMockRes();
  errorHandler(new AppError(409, 'LEVEL_LOCKED', 'Locked'), {}, res1, () => {});
  assert.equal(res1.statusCode, 409);
  assert.deepEqual(res1.body, { error: { code: 'LEVEL_LOCKED', message: 'Locked' } });

  const res2 = createMockRes();
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    errorHandler(new Error('secret db string'), {}, res2, () => {});
  } finally {
    console.error = originalConsoleError;
  }
  assert.equal(res2.statusCode, 500);
  assert.equal(res2.body.error.code, 'INTERNAL_ERROR');
  assert.equal(res2.body.error.message.includes('secret'), false);
});

test('requireRole enforces authentication and role membership', () => {
  const guard = requireRole('ADMIN');
  let err1 = null;
  guard({}, {}, (err) => {
    err1 = err;
  });
  assert.equal(err1.status, 401);
  assert.equal(err1.code, 'UNAUTHENTICATED');

  let err2 = null;
  guard({ user: { id: 'u1', role: 'LEARNER' } }, {}, (err) => {
    err2 = err;
  });
  assert.equal(err2.status, 403);
  assert.equal(err2.code, 'FORBIDDEN');

  let err3 = null;
  guard({ user: { id: 'u2', role: 'ADMIN' } }, {}, (err) => {
    err3 = err || null;
  });
  assert.equal(err3, null);
});
