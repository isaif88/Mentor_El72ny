# MentorLoop Backend Progress

## Stages Completed

### Stage 1 — Setup
- Initialized `backend/` as a Node.js ES modules Express application.
- Configured PostgreSQL via `docker-compose.yml` and `.env.example`.
- Added central error handling (`errorHandler`, `notFoundHandler`), `AppError`, shared `PrismaClient`, and Zod `validate` middleware.
- Created full Prisma schema (`prisma/schema.prisma`) and seed script (`prisma/seed.js`) for the initial `ADMIN` user, 20 Codeforces topics, 5 `TopicPrerequisite` rows, and `contestMode` setting.

### Stage 2 — Auth
- Implemented `requireAuth` (JWT verification + suspended user `403 FORBIDDEN` check) and `requireRole(...roles)` in `backend/src/middleware/auth.js`.
- Implemented `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`.
- Implemented `PATCH /api/learners/me/profile` (`LEARNER` role) and `GET /api/topics`.
- Added `jsonwebtoken` dependency.

### Stage 3 — Help Requests
- Added shared helper stubs/implementations: `backend/src/middleware/rateLimit.js` (stub), `backend/src/middleware/contestMode.js` (`blockInContestMode`), and `backend/src/services/codeforces/index.js` (stub).
- Implemented `POST /api/help-requests` (verified CF handle check, `blockInContestMode`, `helpRequestLimiter`, `getProblem` lookup).
- Implemented `GET /api/help-requests` (role-based filtering, pagination, mentor `scope=available` topic matching or all `OPEN` if no topics).
- Implemented `GET /api/help-requests/:id` (ownership checks, learner hint visibility rule, `topicHistory` for mentor/admin).

### Stage 4 — Mentor Actions
- Implemented `POST /api/help-requests/:id/claim` (approved mentor check, atomic `OPEN` -> `ASSIGNED` claim, `409 CONFLICT` if already claimed).
- Implemented `PUT /api/help-requests/:id/hints/:level` (assigned mentor ownership check, upsert `finalText` for levels 1–4).
- Implemented `POST /api/help-requests/:id/hints/:level/send` (assigned mentor check, `blockInContestMode`, level gating returning `409 LEVEL_LOCKED` unless level `N-1` was sent and marked `STILL_STUCK`, sets `approvedByMentor=true`, `sentAt`, and request `status='ANSWERED'`).
- Implemented `POST /api/help-requests/:id/hints/:level/feedback` (learner owner check, sent hint check, updates `learnerFeedback` and sets request to `CLOSED` on `HELPED` or `ASSIGNED` on `STILL_STUCK`).
- Implemented `POST /api/help-requests/:id/close` (owner learner or assigned mentor check, sets status `CLOSED`).

### Stage 5 — Admin & Mentor Profile
- Implemented `GET /api/admin/mentors` (paginated, optional `status` filter), `POST /api/admin/mentors/:id/approve` (requires `cfVerified: true`), and `POST /api/admin/mentors/:id/reject` (`reason` validated).
- Implemented `GET /api/settings/contest-mode` and `PUT /api/admin/settings/contest-mode`.
- Implemented `GET /api/mentors/me` and `PUT /api/mentors/me/topics` (`{ topicIds }`).

### Stage 6 — Extras (Rating, Upsolve, Resources)
- Added `Rating`, `UpsolveItem` (`UpsolveStatus`), and `Resource` models to `prisma/schema.prisma`, and seeded curated resources in `prisma/seed.js`.
- Implemented `POST /api/help-requests/:id/rating` (learner owner, `CLOSED` request, one per request, recalculates mentor `averageRating` and `ratingsCount`).
- Implemented `GET /api/upsolve`, `POST /api/upsolve`, `PATCH /api/upsolve/:id`, plus automatic `UpsolveItem` creation when closing a help request with `solved: false`.
- Implemented `GET /api/resources?topicId=`.

### Stage 7 — Real-time & Email
- Installed `socket.io` and `nodemailer`, and added SMTP env vars to `backend/.env.example`.
- Implemented `backend/src/sockets/index.js` with JWT handshake auth (`auth.token`), `user:<id>` rooms, `notification:new`, `contest-mode:changed`, and non-persisted `chat:join` / `chat:send` (learner & assigned mentor only), initialized in `backend/src/server.js`.
- Implemented `backend/src/services/email.service.js` using Nodemailer (SMTP from env, safe no-op if unconfigured) and hooked notifications/emails into `helpRequest.service.js` and `admin.service.js`.

### Post-Stage Hardening & Integrations (In-Scope)
- Replaced `backend/src/middleware/rateLimit.js` stub with a zero-dependency in-memory rate limiter (`authLimiter`, `aiLimiter`, `helpRequestLimiter`, `generalLimiter`) returning `429 RATE_LIMITED`.
- Implemented `backend/src/services/codeforces/index.js` using built-in `fetch` with problemset caching, plus `POST /api/codeforces/verify/start` and `POST /api/codeforces/verify/check`.
- Implemented `backend/src/services/ai/index.js` (`generateHintDrafts`, `validateAndFilterHintDrafts`) with prompt-injection separation, Zod validation, and code-leak output filtering (`422 AI_OUTPUT_REJECTED`), plus `POST /api/help-requests/:id/draft-hints`.
- Added automated `node:test` suite (`backend/tests/*.test.js`, 9/9 passing).

## Files Created / Changed

- `PROGRESS.md`
- `backend/package.json`
- `backend/.env.example`
- `backend/docker-compose.yml`
- `backend/prisma/schema.prisma`
- `backend/prisma/seed.js`
- `backend/src/app.js`
- `backend/src/server.js`
- `backend/src/utils/AppError.js`
- `backend/src/utils/prisma.js`
- `backend/src/middleware/validate.js`
- `backend/src/middleware/errorHandler.js`
- `backend/src/middleware/auth.js`
- `backend/src/middleware/rateLimit.js`
- `backend/src/middleware/contestMode.js`
- `backend/src/services/codeforces/index.js`
- `backend/src/services/ai/index.js`
- `backend/src/validators/auth.validator.js`
- `backend/src/validators/learner.validator.js`
- `backend/src/validators/helpRequest.validator.js`
- `backend/src/validators/admin.validator.js`
- `backend/src/validators/mentor.validator.js`
- `backend/src/validators/upsolve.validator.js`
- `backend/src/validators/resource.validator.js`
- `backend/src/validators/codeforces.validator.js`
- `backend/src/services/auth.service.js`
- `backend/src/services/learner.service.js`
- `backend/src/services/topic.service.js`
- `backend/src/services/helpRequest.service.js`
- `backend/src/services/admin.service.js`
- `backend/src/services/mentor.service.js`
- `backend/src/services/upsolve.service.js`
- `backend/src/services/resource.service.js`
- `backend/src/services/email.service.js`
- `backend/src/services/codeforcesVerify.service.js`
- `backend/src/sockets/index.js`
- `backend/src/controllers/auth.controller.js`
- `backend/src/controllers/learner.controller.js`
- `backend/src/controllers/topic.controller.js`
- `backend/src/controllers/helpRequest.controller.js`
- `backend/src/controllers/admin.controller.js`
- `backend/src/controllers/mentor.controller.js`
- `backend/src/controllers/upsolve.controller.js`
- `backend/src/controllers/resource.controller.js`
- `backend/src/controllers/codeforces.controller.js`
- `backend/src/routes/auth.routes.js`
- `backend/src/routes/learner.routes.js`
- `backend/src/routes/topic.routes.js`
- `backend/src/routes/helpRequest.routes.js`
- `backend/src/routes/admin.routes.js`
- `backend/src/routes/mentor.routes.js`
- `backend/src/routes/settings.routes.js`
- `backend/src/routes/upsolve.routes.js`
- `backend/src/routes/resource.routes.js`
- `backend/src/routes/codeforces.routes.js`
- `backend/tests/aiGuardrails.test.js`
- `backend/tests/middleware.test.js`
- `backend/tests/appRoutes.test.js`

## How to Run and Test

1. Start PostgreSQL and configure environment:
   ```powershell
   cd backend
   Copy-Item .env.example .env
   docker compose up -d
   npx prisma migrate dev --name init
   npm run prisma:seed
   npm run dev
   ```
2. Test health and Stage 2 endpoints:
   ```powershell
   # Health check
   Invoke-RestMethod http://localhost:4000/api/health

   # List topics
   Invoke-RestMethod http://localhost:4000/api/topics

   # Register a learner
   $reg = Invoke-RestMethod -Method Post http://localhost:4000/api/auth/register `
     -ContentType "application/json" `
     -Body '{"email":"learner@example.com","password":"password123","name":"Ali","role":"LEARNER"}'

   # Get current user & profile
   Invoke-RestMethod http://localhost:4000/api/auth/me `
     -Headers @{ Authorization = "Bearer $($reg.token)" }

   # Update learner profile
   Invoke-RestMethod -Method Patch http://localhost:4000/api/learners/me/profile `
     -Headers @{ Authorization = "Bearer $($reg.token)" } `
     -ContentType "application/json" `
     -Body '{"preferredLanguage":"PYTHON","goal":"PREPARE_ICPC"}'

   # Login
   Invoke-RestMethod -Method Post http://localhost:4000/api/auth/login `
     -ContentType "application/json" `
     -Body '{"email":"learner@example.com","password":"password123"}'
   ```

## Known Issues / Unfinished Items
- Live PostgreSQL migration (`20261215220654_init`), seeding, and HTTP smoke tests (`/api/health`, `/api/topics`, `/api/resources`, `/api/auth/register`, `/api/auth/me`, `/api/auth/login`, `/api/admin/mentors`) have been verified against Docker Postgres (port `5433` locally if `5432` is occupied).
- Unit and HTTP smoke tests (`npm test`, 9/9 tests) pass.
- `frontend/` Next.js application is not created yet.
