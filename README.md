<div align="center">

<h1>
  <span style="color:#1F8ACB;">Mentor El72ny</span> <span style="color:#F9B916;">(MentorLoop)</span>
</h1>

<blockquote>
  <strong>Competitive Programming Mentorship Platform</strong> — connecting beginner competitive programmers with verified mentors through Codeforces performance analytics, prerequisite-based learning paths, and human-in-the-loop AI-assisted hints.
</blockquote>

<p>
  <img src="https://img.shields.io/badge/Next.js-15-0B1120?style=for-the-badge&logo=nextdotjs&logoColor=3898EC" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-0B1120?style=for-the-badge&logo=react&logoColor=3898EC" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-1F8ACB?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Node.js-Express-1F8ACB?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js Express" />
  <img src="https://img.shields.io/badge/Socket.IO-F9B916?style=for-the-badge&logo=socketdotio&logoColor=0B1120" alt="Socket.IO" />
  <img src="https://img.shields.io/badge/PostgreSQL_16-Prisma-10B981?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL Prisma" />
</p>

</div>

---

## <span style="color:#1F8ACB;">Overview</span>

![Overview](https://img.shields.io/badge/Platform-Overview-1F8ACB?style=flat-square)

**MentorLoop (Mentor El72ny)** complements **Codeforces** (without building a separate online judge) to guide learners from zero to confident problem-solving:

- <span style="color:#3898EC;">**Codeforces Ownership Verification:**</span> Passwordless handle linking using time-boxed deliberate Compilation Error challenges via the official Codeforces API (`user.info`, `user.status`, `problemset.problems`, `contest.list`).
- <span style="color:#3898EC;">**Skill Profile & Analytics:**</span> Topic-by-topic strength classification (`STRONG`, `MEDIUM`, `WEAK`, `INSUFFICIENT_DATA`) with confidence handling and Codeforces submission synchronization.
- <span style="color:#3898EC;">**Prerequisite Learning Path:**</span> Directed graph of competitive programming topics and prerequisites (e.g., `sortings -> binary search`, `dfs and similar -> graphs -> shortest paths`) with personalized next-topic recommendations.
- <span style="color:#10B981;">**AI-Assisted 4-Level Hint Workspace:**</span> Mentors receive learner code and failing context with AI-drafted hints across 4 progressive levels (**1: Nudge**, **2: Concept**, **3: Approach**, **4: Live Session**). Output guardrails reject full-solution code leaks (`422 AI_OUTPUT_REJECTED`), and **mentors always review, edit, and approve** before a learner sees any hint.
- <span style="color:#10B981;">**Progressive Hint Gating & Feedback:**</span> Learners unlock Level `N + 1` only after marking Level `N` as `STILL_STUCK`, or close the request as `HELPED`.
- <span style="color:#F9B916;">**Real-Time Mentorship Chat:**</span> Socket.IO rooms scoped to verified participants (`learnerId` / `mentorId`).
- <span style="color:#F9B916;">**Saved Problems & Upsolve Tracking:**</span> Full CRUD tracking for unresolved and practice problems.
- <span style="color:#CA2129;">**Mentor Assessments & Committee Admin:**</span> Role-based workflows (`LEARNER`, `MENTOR`, `ADMIN`), mentor application assessments, reassessments, user suspension, and **Contest Mode** (blocks new help requests, AI drafting, hint sending, and live chat during active contests).
- <span style="color:#CA2129;">**Account & Session Security:**</span> Email 6-digit OTP verification (for both standard and Google OAuth sign-ups), `bcrypt` (cost 12), `HS256` JWT pinning with `tokenVersion` server-side revocation on logout/password reset, Zod `.strict()` validation, and multi-layer rate limiting.

---

## <span style="color:#1F8ACB;">Tech Stack</span>

![Tech Stack](https://img.shields.io/badge/Core-Tech_Stack-F9B916?style=flat-square&labelColor=0B1120)

| Layer | Technologies |
| :--- | :--- |
| <span style="color:#3898EC;">**Frontend (`client/`)**</span> | Next.js 15 (App Router), React, JavaScript (ES6+), Tailwind CSS |
| <span style="color:#1F8ACB;">**Backend (`server/`)**</span> | Node.js (ES Modules), Express.js, Socket.IO |
| <span style="color:#10B981;">**Database & ORM**</span> | PostgreSQL 16, Prisma ORM |
| <span style="color:#F9B916;">**Auth & Validation**</span> | JWT (`HS256`), bcrypt, Zod, Google OAuth (`id_token`), Nodemailer (SMTP OTP & notifications) |
| <span style="color:#CA2129;">**Integrations**</span> | Codeforces Official API, OpenAI-compatible LLM API |

*(Redis/BullMQ and Memgraph are optional and not required for core operation.)*

---

## <span style="color:#1F8ACB;">Project Structure</span>

![Project Structure](https://img.shields.io/badge/Repository-Structure-10B981?style=flat-square)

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
└── security/                # Security audit, judge summary, and deferred breaking changes
    ├── SECURITY.md
    ├── SECURITY_AUDIT.md
    └── BREAKING.md
```

---

## <span style="color:#1F8ACB;">Local Setup & Quick Start</span>

![Quick Start](https://img.shields.io/badge/Local-Quick_Start-1F8ACB?style=flat-square)

### <span style="color:#3898EC;">1. Prerequisites</span>
- **Node.js** 20+
- **Docker Desktop** (for PostgreSQL) or a local PostgreSQL 16 instance

### <span style="color:#3898EC;">2. Start PostgreSQL</span>
```bash
cd server
docker compose up -d
```

### <span style="color:#3898EC;">3. Configure Backend Environment (`server/.env`)</span>
```bash
cp server/.env.example server/.env
```
Set the required values in `server/.env`:
- <span style="color:#F9B916;">`DATABASE_URL`</span> — PostgreSQL connection string (matches `docker-compose.yml`, default port `5433`)
- <span style="color:#F9B916;">`JWT_SECRET`</span> — strong random secret (**at least 32 characters**):
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- <span style="color:#F9B916;">`ADMIN_EMAIL`</span> / <span style="color:#F9B916;">`ADMIN_PASSWORD`</span> — strong admin credentials (12+ chars required in production)
- <span style="color:#F9B916;">`SMTP_HOST`</span>, <span style="color:#F9B916;">`SMTP_PORT`</span>, <span style="color:#F9B916;">`SMTP_USER`</span>, <span style="color:#F9B916;">`SMTP_PASS`</span>, <span style="color:#F9B916;">`SMTP_FROM`</span> — SMTP credentials for 6-digit email verification codes
- <span style="color:#F9B916;">`LLM_API_URL`</span>, <span style="color:#F9B916;">`LLM_API_KEY`</span>, <span style="color:#F9B916;">`LLM_MODEL`</span> — LLM endpoint for mentor hint drafts
- <span style="color:#F9B916;">`GOOGLE_CLIENT_ID`</span> — (optional) Google OAuth Client ID

### <span style="color:#3898EC;">4. Run Migrations & Seed Database</span>
```bash
cd server
npm install
npx prisma migrate deploy
npm run seed
npm run dev
```
Backend runs at `http://localhost:4000` (`GET /api/health` returns `{ status: "ok" }`).

### <span style="color:#3898EC;">5. Configure & Start Frontend (`client/`)</span>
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

## <span style="color:#CA2129;">Security & Documentation</span>

![Security](https://img.shields.io/badge/Platform-Security-CA2129?style=flat-square)

Detailed security architecture, route permission matrices, and audit findings are available in:
- [Security Summary (`security/SECURITY.md`)](security/SECURITY.md)
- [Security Audit (`security/SECURITY_AUDIT.md`)](security/SECURITY_AUDIT.md)
- [Deferred Breaking Improvements (`security/BREAKING.md`)](security/BREAKING.md)

### <span style="color:#10B981;">Useful Commands</span>
- **Frontend lint & production build:** `cd client && npm run lint && npm run build`
- **Prisma schema validation:** `cd server && npx prisma validate`
- **Live role authorization smoke check (non-production):** `cd server && node scripts/security/authz-smoke.js`

---

<div align="center">
  <img src="client/public/logo.png" alt="Mentor El72ny Logo" width="84" /><br />
  <sub style="color:#3898EC;"><strong>Mentor El72ny (MentorLoop) · BATU ICPC</strong></sub>
</div>
