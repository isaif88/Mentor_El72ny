import 'dotenv/config';

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to run authz-smoke.js in NODE_ENV=production');
  process.exit(1);
}

const BASE_URL = process.env.BASE_URL || 'http://localhost:4000/api';

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.status;
}

async function run() {
  const suffix = Date.now();
  const strongPassword = `SmokePass!${suffix}`;

  const learnerReg = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: `smoke_learner_${suffix}@example.com`,
      password: strongPassword,
      name: 'Smoke Learner',
      role: 'LEARNER',
    }),
  }).then((r) => r.json());

  const mentorReg = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: `smoke_mentor_${suffix}@example.com`,
      password: strongPassword,
      name: 'Smoke Mentor',
      role: 'MENTOR',
    }),
  }).then((r) => r.json());

  const checks = [
    { name: 'Anonymous GET /auth/me -> 401', status: await request('/auth/me'), expected: 401 },
    { name: 'Anonymous GET /admin/mentors -> 401', status: await request('/admin/mentors'), expected: 401 },
    { name: 'Learner GET /auth/me -> 200', status: await request('/auth/me', { token: learnerReg.token }), expected: 200 },
    { name: 'Learner GET /admin/mentors -> 403', status: await request('/admin/mentors', { token: learnerReg.token }), expected: 403 },
    { name: 'Pending Mentor PUT /mentors/me/topics -> 403', status: await request('/mentors/me/topics', { method: 'PUT', token: mentorReg.token, body: { topicIds: [] } }), expected: 403 },
  ];

  console.table(
    checks.map((c) => ({
      Check: c.name,
      Expected: c.expected,
      Actual: c.status,
      Result: c.status === c.expected ? 'PASS' : 'FAIL',
    }))
  );

  if (checks.some((c) => c.status !== c.expected)) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Smoke script failed:', err.message);
  process.exit(1);
});
