# MentorLoop Security Audit (`server/`)

> **Scope:** Read-only security audit of `server/` (Express + Prisma + PostgreSQL + Socket.IO).  
> **Note:** No secret values, tokens, passwords, or learner code are included in this document.

---

## 1. Route Inventory

| Method | Path | Auth Required | Allowed Roles | Ownership / Approval Rule & Enforcement |
|---|---|---|---|---|
| GET | `/api/health` | No | Public | None |
| POST | `/api/auth/register` | No | Public (`LEARNER` \| `MENTOR`) | Role restricted in `auth.validator.js` (`LEARNER` \| `MENTOR` only); `MENTOR` starts `PENDING` |
| POST | `/api/auth/login` | No | Public | Password verified via bcrypt; suspended users blocked (`403`) |
| POST | `/api/auth/google` | No | Public | Google ID token verified via Google tokeninfo + audience check |
| POST | `/api/auth/logout` | Yes | Any | `requireAuth` |
| GET | `/api/auth/me` | Yes | Any | `requireAuth`; `userId = req.user.id` |
| POST | `/api/auth/password-reset/request` | No | Public | Uniform `{ ok: true }` response; token hashed (SHA-256) in DB |
| POST | `/api/auth/password-reset/confirm` | No | Public | Single-use SHA-256 token + expiry check |
| PATCH | `/api/learners/me/profile` | Yes | `LEARNER` | `requireRole('LEARNER')`; `userId = req.user.id` |
| POST | `/api/learners/me/sync-topics` | Yes | `LEARNER` | `requireRole('LEARNER')`; verified handle check |
| GET | `/api/learners/me/skill-profile` | Yes | `LEARNER` | `requireRole('LEARNER')`; `userId = req.user.id` |
| POST | `/api/learners/me/skill-profile/refresh` | Yes | `LEARNER` | `requireRole('LEARNER')`; `userId = req.user.id` |
| GET | `/api/learners/me/dashboard` | Yes | `LEARNER` | `requireRole('LEARNER')`; `userId = req.user.id` |
| GET | `/api/learners/me/analytics` | Yes | `LEARNER` | `requireRole('LEARNER')`; `userId = req.user.id` |
| GET | `/api/learners/me/learning-path` | Yes | `LEARNER` | `requireRole('LEARNER')`; `userId = req.user.id` |
| GET | `/api/learners/me/recommended-mentors` | Yes | `LEARNER` | `requireRole('LEARNER')`; `userId = req.user.id` |
| GET | `/api/learners/me/saved-problems` | Yes | `LEARNER` | `requireRole('LEARNER')`; `learnerId = req.user.id` |
| POST | `/api/learners/me/saved-problems` | Yes | `LEARNER` | `requireRole('LEARNER')`; `learnerId = req.user.id` |
| PATCH | `/api/learners/me/saved-problems/:id` | Yes | `LEARNER` | `requireRole('LEARNER')`; `learnerId === req.user.id` |
| DELETE | `/api/learners/me/saved-problems/:id` | Yes | `LEARNER` | `requireRole('LEARNER')`; `learnerId === req.user.id` |
| GET | `/api/topics` | No | Public | Read-only catalog |
| GET | `/api/resources` | No | Public | Read-only catalog (`topicId` optional) |
| GET | `/api/settings/contest-mode` | No | Public | Read-only `{ enabled }` flag |
| POST | `/api/codeforces/verify/start` | Yes | `LEARNER`, `MENTOR` | `userId = req.user.id`; handle uniqueness check |
| POST | `/api/codeforces/verify/check` | Yes | `LEARNER`, `MENTOR` | `userId = req.user.id`; single-use challenge |
| GET | `/api/codeforces/contests` | Yes | Any | `requireAuth` |
| GET | `/api/codeforces/problems` | Yes | Any | `requireAuth` |
| POST | `/api/help-requests` | Yes | `LEARNER` | Verified CF handle + `blockInContestMode` |
| GET | `/api/help-requests` | Yes | Any | Scoped by role (`learnerId` / `mentorId` or approved `available`) |
| GET | `/api/help-requests/:id` | Yes | Any | Learner owner / Approved mentor (assigned or matching OPEN) / Admin |
| POST | `/api/help-requests/:id/claim` | Yes | `MENTOR` | Approved mentor + topic match + capacity + atomic `OPEN` claim |
| POST | `/api/help-requests/:id/draft-hints` | Yes | `MENTOR` | Assigned + approved mentor + `blockInContestMode` + `aiLimiter` |
| PUT | `/api/help-requests/:id/hints/:level` | Yes | `MENTOR` | Assigned + approved mentor; unsent hint only |
| POST | `/api/help-requests/:id/hints/:level/send` | Yes | `MENTOR` | Assigned + approved mentor + `blockInContestMode` + level gating |
| POST | `/api/help-requests/:id/hints/:level/feedback` | Yes | `LEARNER` | Learner owner + sent hint |
| POST | `/api/help-requests/:id/close` | Yes | `LEARNER`, `MENTOR` | Learner owner or assigned mentor |
| POST | `/api/help-requests/:id/rating` | Yes | `LEARNER` | Learner owner + `CLOSED` request + once per request |
| GET | `/api/mentors` | Yes | Any | Approved, non-suspended mentors only |
| GET | `/api/mentors/recommendations` | Yes | Any | Approved, accepting, non-suspended mentors |
| GET | `/api/mentors/:id` | Yes | Any | Approved, non-suspended mentor only |
| GET | `/api/mentors/me` | Yes | `MENTOR` | `userId = req.user.id` |
| PUT | `/api/mentors/me/topics` | Yes | `MENTOR` | `userId = req.user.id` |
| PATCH | `/api/mentors/me/availability` | Yes | `MENTOR` | `userId = req.user.id` |
| GET | `/api/mentors/inbox` | Yes | `MENTOR` | `mentorId = req.user.id` |
| POST | `/api/conversations` | Yes | Any | Participant (`mentorId` / `learnerId`) |
| GET/POST | `/api/conversations/:id/messages` | Yes | Any | `learnerId === userId \|\| mentorId === userId` |
| POST/PATCH | `/api/conversations/:id/read` & `/:id` | Yes | Any | `learnerId === userId \|\| mentorId === userId` |
| GET/POST/PATCH | `/api/upsolve` & `/:id` | Yes | `LEARNER` | `learnerId = req.user.id` |
| GET/POST/PATCH | `/api/notifications` & `/:id/read` | Yes | Any | `userId = req.user.id` |
| POST/GET | `/api/assessments/*` | Yes | `LEARNER` (`apply`) / Any | Attempt ownership `attempt.userId === userId` (or `ADMIN`) |
| ALL | `/api/admin/*` | Yes | `ADMIN` | `requireAuth` + `requireRole('ADMIN')` on router |

---

## 2. Security Findings

| ID | Severity | Location | Description | Planned Fix | Status |
|---|---|---|---|---|---|
| F-01 | High | `server/src/services/auth.service.js:8-15`, `middleware/auth.js:27` | JWT lacks pinned `HS256` algorithm, `issuer`, `audience`, startup secret-strength validation (`>= 32` chars, non-placeholder), and `<= 8h` default expiry. | Pin `HS256`, `issuer`, `audience`, default `8h`, and validate `JWT_SECRET` at startup (outside `NODE_ENV=test`). | Fixed in Phase 1 |
| F-02 | High | `server/src/validators/*.validator.js` | Zod schemas do not use `.strict()`, allowing unknown fields in `req.body` / `req.query`. | Add `.strict()` to auth and core mutation Zod schemas. | Fixed in Phase 1 |
| F-03 | High | `server/src/validators/auth.validator.js:5`, `services/auth.service.js:36` | Password minimum is 8 chars (no 72-byte bcrypt limit, no common-password check, bcrypt cost 10). | Enforce min 10 chars, max 72 bytes, common-password blocklist, and bcrypt cost 12. | Fixed in Phase 1 |
| F-04 | Medium | `server/src/services/auth.service.js:82-84` | Login returns immediately when user email does not exist (timing oracle); rate limiting is IP-only without per-email progressive backoff. | Compare against dummy bcrypt hash when user is missing; add per-email + IP progressive backoff limiter. | Fixed in Phase 1 |
| F-05 | High | `server/prisma/seed.js:58-62` | `seed.js` accepts default placeholder `ADMIN_PASSWORD` in production and uses bcrypt cost 10. | Refuse placeholder/weak admin password when `NODE_ENV=production`; use cost 12. | Fixed in Phase 1 |
| F-06 | Medium | `server/src/services/helpRequest.service.js`, `mentor.routes.js` | Unapproved mentors can call `draft-hints`, `upsertHint`, `sendHint`, or `PUT /mentors/me/topics`; `draft-hints` lacks per-user rate limiter. | Add `requireApprovedMentor` middleware on mentor actions and per-user AI limiter on `draft-hints`. | Fixed in Phase 1 |
| F-07 | Medium | `server/src/services/*.service.js` | Several `:id` lookups return `403` after finding the record, leaking resource existence to unauthorized users (IDOR enumeration). | Scope queries by ownership (`where: { id, learnerId: userId }`) or return `404` when unauthorized. | Fixed in Phase 1 |
| F-08 | Medium | `server/src/sockets/index.js` | Socket.IO handshake lacks `HS256`/`issuer`/`audience` pinning; event payloads lack Zod validation; no per-socket rate limit or contest mode check on `chat:send`. | Align JWT verification with `requireAuth`, validate payloads with Zod, enforce contest mode on `chat:send`, add per-socket rate limit. | Fixed in Phase 1 |
| F-09 | Medium | `server/src/app.js:20-30` | `x-powered-by` not explicitly disabled, `express.json` limit is `1mb` (instead of `100kb`), and `trust proxy` is not configurable via env. | Disable `x-powered-by`, set `express.json({ limit: '100kb' })`, configure `trust proxy` via `TRUST_PROXY` env. | Fixed in Phase 1 |
| F-10 | Medium | `server/src/services/helpRequest.service.js:96`, `topicScore.service.js:36`, `upsolve.service.js:43` | `cause: err.message` passed in `AppError` details for `503` errors; `email.service.js` does not strip CR/LF from headers. | Remove `cause: err.message` from 503 `AppError` details; sanitize CR/LF in email subjects/names. | Fixed in Phase 1 |
| F-11 | Medium | `server/docker-compose.yml:11` | PostgreSQL port `5433:5432` binds to `0.0.0.0` instead of `127.0.0.1`, and credentials are hardcoded instead of read from env. | Bind `127.0.0.1:5433:5432` and read `POSTGRES_*` from env with dev defaults. | Fixed in Phase 1 |
| F-12 | Info | `server/` (`npm audit`) | `npm audit` reported 9 vulnerabilities (2 moderate, 6 high, 1 critical — transitive CLI/dev/runtime deps). | Documented without breaking major version upgrades. | Documented |
