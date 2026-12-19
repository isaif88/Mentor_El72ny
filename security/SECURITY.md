# MentorLoop Security Architecture & Hardening Summary

This document summarizes the authentication, authorization, and platform security controls enforced in the MentorLoop backend (`server/`).

---

## 1. Authentication Model

- **Password Hashing:** `bcrypt` with cost factor `12` (`BCRYPT_COST = 12` in `server/src/services/auth.service.js` and `server/prisma/seed.js`).
- **Password Policy (`server/src/validators/auth.validator.js`):**
  - Minimum length: `10` characters.
  - Maximum length: `72` UTF-8 bytes (aligned with bcrypt's 72-byte input limit).
  - Common-password blocklist rejected at registration and password reset confirmation.
- **Timing-Mitigated Login (`server/src/services/auth.service.js`):**
  - Unknown email and wrong password both return a generic `401 UNAUTHENTICATED` error.
  - When an email does not exist, `bcrypt.compare` still runs against a precomputed `DUMMY_BCRYPT_HASH` to reduce timing differences.
- **JWT Signing & Verification (`server/src/utils/jwt.js`):**
  - Algorithm pinned to `HS256` on both `jwt.sign` and `jwt.verify`.
  - `issuer` (`mentorloop-api`) and `audience` (`mentorloop-client`) are enforced on every token.
  - Default expiration: `8h` (`DEFAULT_JWT_EXPIRES_IN = '8h'`).
  - Startup guard (`assertJwtSecret()` in `server/src/server.js`): refuses to start outside `NODE_ENV=test` if `JWT_SECRET` is missing, shorter than 32 characters, or matches the `.env.example` placeholder.
- **Stateless Claims vs. Database Authority (`server/src/middleware/auth.js`):**
  - Strict `Bearer <token>` header parsing; uniform `401 UNAUTHENTICATED` errors without stack traces.
  - On every authenticated HTTP request and Socket.IO handshake, the user record is loaded from PostgreSQL. The `role` used for authorization comes from the database, never trusted blindly from JWT claims.
  - Suspended (`isSuspended: true`) or deleted users are rejected with `403 FORBIDDEN` / `401 UNAUTHENTICATED`.
- **Registration & Seeding:**
  - `POST /api/auth/register` uses `.strict()` Zod validation and only accepts `LEARNER` or `MENTOR` roles (`ADMIN` cannot be created through the API).
  - New `MENTOR` accounts start with `MentorProfile.status = 'PENDING'` unless `AUTO_ACTIVATE_MENTOR=true` **and** `NODE_ENV !== 'production'`.
  - `server/prisma/seed.js` refuses to seed the default placeholder `ADMIN_PASSWORD` or any password shorter than 12 characters when `NODE_ENV=production`.
- **Codeforces Handle Verification (`server/src/services/codeforcesVerify.service.js`):**
  - Time-boxed, single-use challenge per user (`deleteMany` on successful verification).
  - Requires a Codeforces submission strictly after the challenge start second.
  - Enforces one verified handle per account across `LearnerProfile` and `MentorProfile` (`409 CONFLICT` if already verified by another account).

---

## 2. Role & Permission Matrix

| Capability / Resource | Anonymous | `LEARNER` | Pending `MENTOR` | Approved `MENTOR` | `ADMIN` | Suspended User |
|---|---|---|---|---|---|---|
| `GET /api/health`, `/topics`, `/resources`, `/settings/contest-mode` | Allow | Allow | Allow | Allow | Allow | Allow (public) |
| `POST /api/auth/register`, `/login` | Allow | Allow | Allow | Allow | Allow | `403` on login |
| `GET /api/auth/me` | `401` | Own profile | Own profile | Own profile | Own profile | `403` |
| `PATCH /api/learners/me/*`, `/upsolve/*` | `401` | Own data only | `403` | `403` | `403` | `403` |
| `POST /api/help-requests` | `401` | Verified CF + not contest mode | `403` | `403` | `403` | `403` |
| `GET /api/help-requests?scope=available` | `401` | Own only | `403` | Matching OPEN requests | All | `403` |
| `POST /api/help-requests/:id/claim` | `401` | `403` | `403` | Topic match + capacity + atomic OPEN | `403` | `403` |
| `POST /api/help-requests/:id/draft-hints` | `401` | `403` | `403` | Assigned + approved + not contest mode | `403` | `403` |
| `PUT /api/help-requests/:id/hints/:level` | `401` | `403` | `403` | Assigned + approved + unsent hint | `403` | `403` |
| `POST /api/help-requests/:id/hints/:level/send` | `401` | `403` | `403` | Assigned + approved + level gating + not contest mode | `403` | `403` |
| `POST /api/help-requests/:id/hints/:level/feedback` | `401` | Owner + sent hint | `403` | `403` | `403` | `403` |
| `PUT /api/mentors/me/topics`, `PATCH /me/availability`, `GET /inbox` | `401` | `403` | `403` | Own profile/inbox | `403` | `403` |
| `GET/POST /api/conversations/:id/messages` | `401` | Participant only | Participant only | Participant only | `403`/`404` | `403` |
| `ALL /api/admin/*` | `401` | `403` | `403` | `403` | Allow | `403` |
| Socket.IO Handshake & Rooms | Reject | Own user room + owned request rooms | Own user room | Own user room + assigned rooms | Own user room | Reject |

---

## 3. Platform Hardening & Abuse Controls

- **HTTP Hardening (`server/src/app.js`):**
  - `helmet()` enabled; `x-powered-by` explicitly disabled.
  - CORS restricted to `FRONTEND_URL` allowlist.
  - `express.json({ limit: '100kb' })` body size cap.
  - `TRUST_PROXY` env support so rate limiters work accurately behind reverse proxies.
- **Rate Limiting (`server/src/middleware/rateLimit.js`):**
  - `authLimiter` (per-IP) and `loginEmailLimiter` (per-IP + normalized email with progressive backoff on failed logins).
  - `aiLimiter` (per-IP) and `aiUserLimiter` (per authenticated user ID) on `POST /api/help-requests/:id/draft-hints`.
  - `helpRequestLimiter` and `generalLimiter`.
- **Hint & AI Guardrails:**
  - Learners only see hints with `sentAt` populated and never receive `aiDraft`.
  - AI output filter (`422 AI_OUTPUT_REJECTED`) blocks complete-solution code leaks before saving drafts.
  - Contest Mode (`AppSetting` key `contestMode = "true"`) blocks creating help requests, drafting hints, sending hints, and Socket.IO `chat:send` messages (`403 CONTEST_MODE_ACTIVE`).
- **Error Handling & Hygiene:**
  - `errorHandler` omits `details` on `5xx` errors; upstream `cause: err.message` was removed from `503` responses.
  - `email.service.js` strips CR/LF characters from email headers (`from`, `to`, `subject`) to prevent header injection.
  - Recording uploads (`recordingStorage.js`) remain disabled by default (`RECORDING_STORAGE_MODE=disabled`), validate MIME type and 50MB max size, and use `path.basename()` against path traversal.
  - Zero `$queryRaw` or `$executeRaw` usages exist in `server/src/` or `server/prisma/`.
- **Database Container (`server/docker-compose.yml`):**
  - PostgreSQL port bound to `127.0.0.1:5433:5432` only; credentials read from environment variables.

---

## 4. Verification Results

- **Automated Security & Regression Tests (`npm test` in `server/`):**
  - `38/38` tests passed, `0` failed (including `server/tests/securityMatrix.test.js` covering JWT secret validation, strict registration/password policies, and role/IDOR/pending-mentor/suspended-user matrix).
- **Dependency Audit (`npm audit --json` in `server/`):**
  - `9` vulnerabilities reported (`0` info, `0` low, `2` moderate, `6` high, `1` critical), left without breaking major version upgrades per project constraints.

---

## 5. Known Limitations (Hackathon Scope)

1. **Client Token Storage:** The frontend currently stores the JWT in `localStorage` and sends `Authorization: Bearer <token>` (XSS-accessible if an XSS vulnerability existed on the client). See `BREAKING.md` for the `httpOnly` cookie migration path.
2. **In-Memory Rate Limiting:** Rate limiters and socket event limiters use in-memory maps/stores by default (per-process; not shared across multiple horizontally scaled instances without Redis).
3. **No Token Revocation List:** JWTs remain valid until expiration (`8h` default) unless the user is suspended or deleted in the database (`requireAuth` checks DB status on every request).
4. **Live Smoke Script:** `server/scripts/security/authz-smoke.js` is provided for end-to-end role verification against a running local server and PostgreSQL instance (`NODE_ENV !== 'production'`).
