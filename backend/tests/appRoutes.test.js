import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('HTTP smoke tests for health, 404 shape, validation, and auth guard', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthBody = await healthRes.json();
    assert.equal(healthBody.status, 'ok');

    const notFoundRes = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(notFoundRes.status, 404);
    const notFoundBody = await notFoundRes.json();
    assert.equal(notFoundBody.error.code, 'NOT_FOUND');

    const badRegisterRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bad', password: '123', name: '', role: 'ADMIN' }),
    });
    assert.equal(badRegisterRes.status, 400);
    const badRegisterBody = await badRegisterRes.json();
    assert.equal(badRegisterBody.error.code, 'VALIDATION_ERROR');

    const unauthMeRes = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(unauthMeRes.status, 401);
    const unauthMeBody = await unauthMeRes.json();
    assert.equal(unauthMeBody.error.code, 'UNAUTHENTICATED');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
