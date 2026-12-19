# Mentor El72ny (MentorLoop)

> **Competitive Programming Mentorship Platform** — connecting beginner competitive programmers with verified mentors through Codeforces performance analytics, prerequisite-based learning paths, and human-in-the-loop AI-assisted hints.

---

## Overview

**MentorLoop (Mentor El72ny)** complements **Codeforces** (without building a separate online judge) to guide learners from zero to confident problem-solving:

- **Codeforces Ownership Verification:** Passwordless handle linking using time-boxed deliberate Compilation Error challenges via the official Codeforces API (`user.info`, `user.status`, `problemset.problems`, `contest.list`).
- **Skill Profile & Analytics:** Topic-by-topic strength classification (`STRONG`, `MEDIUM`, `WEAK`, `INSUFFICIENT_DATA`) with confidence handling and Codeforces submission synchronization.
- **Prerequisite Learning Path:** Directed graph of competitive programming topics and prerequisites (e.g., `sortings -> binary search`, `dfs and similar -> graphs -> shortest paths`) with personalized next-topic recommendations.
- **AI-Assisted 4-Level Hint Workspace:** Mentors receive learner code and failing context with AI-drafted hints across 4 progressive levels (**1: Nudge**, **2: Concept**, **3: Approach**, **4: Live Session**). Output guardrails reject full-solution code leaks (`422 AI_OUTPUT_REJECTED`), and **mentors always review, edit, and approve** before a learner sees any hint.
- **Progressive Hint Gating & Feedback:** Learners unlock Level `N + 1` only after marking Level `N` as `STILL_STUCK`, or close the request as `HELPED`.
- **Real-Time Mentorship Chat:** Socket.IO rooms scoped to verified participants (`learnerId` / `mentorId`).
- **Saved Problems & Upsolve Tracking:** Full CRUD tracking for unresolved and practice problems.
- **Mentor Assessments & Committee Admin:** Role-based workflows (`LEARNER`, `MENTOR`, `ADMIN`), mentor application assessments, reassessments, user suspension, and **Contest Mode** (blocks new help requests, AI drafting, hint sending, and live chat during active contests).
- **Account & Session Security:** Email 6-digit OTP verification (for both standard and Google OAuth sign-ups), `bcrypt` (cost 12), `HS256` JWT pinning with `tokenVersion` server-side revocation on logout/password reset, Zod `.strict()` validation, and multi-layer rate limiting.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend (`client/`)** | Next.js 15 (App Router), React, JavaScript (ES6+), Tailwind CSS |
| **Backend (`server/`)** | Node.js (ES Modules), Express.js, Socket.IO |
| **Database & ORM** | PostgreSQL 16, Prisma ORM |
| **Auth & Validation** | JWT (`HS256`), bcrypt, Zod, Google OAuth (`id_token`), Nodemailer (SMTP OTP & notifications) |
| **Integrations** | Codeforces Official API, OpenAI-compatible LLM API |

*(Redis/BullMQ and Memgraph are optional and not required for core operation.)*

---

## Project Structure

```text
Mentor-El72ny/
├── client/                  # Next.js 15 frontend (App Router, Tailwind CSS)
│   ├── app/                 # Pages (dashboard, login, register, link-handle, workspace, admin, etc.)
│   ├── components/          # UI components, RouteGuard, Navbar, EmailVerificationCard, GoogleSignInButton
│   ├── context/             # AuthContext (session sync, bfcache/logout protection) & ThemeContext
│   └── lib/                 # API client & helpers
├── server/                  # Node.js + Express + Socket.IO backend
│   ├── prisma/              # schema.prisma, migrations/, seed.js
│   ├── scripts/security/    # Live authorization smoke test script (authz-smoke.js)
│   └── src/
│       ├── controllers/     # Thin HTTP controllers
│       ├── middleware/      # auth, validate (Zod), rateLimit, contestMode, errorHandler
│       ├── routes/          # REST API routes (/api/*)
│       ├── services/        # Business logic, Codeforces, AI guardrails, Email OTP
│       ├── sockets/         # Socket.IO auth & room handlers
│       ├── utils/           # AppError, prisma, jwt
│       └── validators/      # Strict Zod schemas
└── Security/                # Security audit, judge summary, and deferred breaking changes
    ├── SECURITY.md
    ├── SECURITY_AUDIT.md
    └── BREAKING.md
```

---

## Local Setup & Quick Start

### 1. Prerequisites
- **Node.js** 20+
- **Docker Desktop** (for PostgreSQL) or a local PostgreSQL 16 instance

### 2. Start PostgreSQL
```bash
cd server
docker compose up -d
```

### 3. Configure Backend Environment (`server/.env`)
```bash
cp server/.env.example server/.env
```
Set the required values in `server/.env`:
- `DATABASE_URL` — PostgreSQL connection string (matches `docker-compose.yml`, default port `5433`)
- `JWT_SECRET` — strong random secret (**at least 32 characters**):
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — strong admin credentials (12+ chars required in production)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — SMTP credentials for 6-digit email verification codes
- `LLM_API_URL`, `LLM_API_KEY`, `LLM_MODEL` — LLM endpoint for mentor hint drafts
- `GOOGLE_CLIENT_ID` — (optional) Google OAuth Client ID

### 4. Run Migrations & Seed Database
```bash
cd server
npm install
npx prisma migrate deploy
npm run seed
npm run dev
```
Backend runs at `http://localhost:4000` (`GET /api/health` returns `{ status: "ok" }`).

### 5. Configure & Start Frontend (`client/`)
Create `client/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```
Then install and start:
```bash
cd client
npm install
npm run dev
```
Frontend runs at `http://localhost:3000`.

---

## Security & Documentation

Detailed security architecture, route permission matrices, and audit findings are available in:
- [Security Summary (`Security/SECURITY.md`)](Security/SECURITY.md)
- [Security Audit (`Security/SECURITY_AUDIT.md`)](Security/SECURITY_AUDIT.md)
- [Deferred Breaking Improvements (`Security/BREAKING.md`)](Security/BREAKING.md)

### Useful Commands
- **Frontend lint & production build:** `cd client && npm run lint && npm run build`
- **Prisma schema validation:** `cd server && npx prisma validate`
- **Live role authorization smoke check (non-production):** `cd server && node scripts/security/authz-smoke.js`
