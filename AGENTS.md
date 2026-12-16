## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

# PROJECT CONTEXT (shared by the whole team, do not change it without telling everyone)

MentorLoop: a hackathon project (5 days, team of 4). A mentorship platform for competitive programming beginners. Learners link their Codeforces handle and click "Ask for Help" with their code. A verified mentor receives it in a "Mentor Workspace" with AI-drafted hints in levels (1 nudge, 2 concept, 3 approach, 4 live session). The mentor always edits and approves before the learner sees anything. We do NOT build a judge or code runner: Codeforces is the judge.

## STACK (fixed)

Next.js + React + JavaScript (NO TypeScript) + Tailwind CSS | Node.js + Express + Socket.IO (ES modules) | PostgreSQL + Prisma | JWT + bcrypt + Zod | Codeforces API + an LLM API + Nodemailer. Memgraph and Redis/BullMQ are optional: the core must work without them. Do not add other libraries without telling me.

## CONVENTIONS

- Base URL /api, JSON, header "Authorization: Bearer <JWT>". Roles: LEARNER, MENTOR, ADMIN. IDs are strings (cuid). Dates are ISO 8601.
- Error shape: {"error":{"code","message","details?"}}. Codes: VALIDATION_ERROR 400, UNAUTHENTICATED 401, FORBIDDEN 403, CONTEST_MODE_ACTIVE 403, NOT_FOUND 404, CONFLICT 409, LEVEL_LOCKED 409, AI_OUTPUT_REJECTED 422, RATE_LIMITED 429, CF_UNAVAILABLE 503, AI_UNAVAILABLE 503.
- Backend layering: routes -> controllers -> services -> Prisma. Validate every input with Zod. Check roles AND ownership on the backend. Secrets only in .env (never commit it). Never return passwordHash.
- Shared helpers (fixed paths so everyone's code fits together):
  - backend/src/utils/AppError.js: class AppError(status, code, message, details)
  - backend/src/utils/prisma.js: shared PrismaClient
  - backend/src/middleware/auth.js: requireAuth (sets req.user = {id, role}), requireRole(...roles)
  - backend/src/middleware/validate.js: validate({body, query, params}) using Zod schemas
  - backend/src/middleware/rateLimit.js: authLimiter, aiLimiter, helpRequestLimiter, generalLimiter
  - backend/src/middleware/contestMode.js: blockInContestMode
  - backend/src/services/codeforces/index.js: getUserInfo(handle), getUserSubmissions(handle), getProblem(contestId, index) -> {contestId,index,name,tags,rating,url}
  - backend/src/services/ai/index.js: generateHintDrafts({problem, language, code, verdict, failingTest}) -> {level1, level2, level3}
  - If a helper owned by another teammate does not exist yet, create a temporary stub with exactly that signature and tell me.

## DATA MODEL (Prisma)

Topic.name = a real Codeforces tag name (e.g. "dp", "graphs", "binary search", "math").

- User: id, email(unique), name, passwordHash, role, isSuspended(default false), createdAt
- LearnerProfile: userId(unique), preferredLanguage(CPP|JAVA|PYTHON), goal(LEARN_FROM_ZERO|PREPARE_ICPC|IMPROVE_RATING), level(BEGINNER|INTERMEDIATE|ADVANCED), cfHandle?, cfVerified(default false)
- MentorProfile: userId(unique), status(PENDING|APPROVED|REJECTED), cfHandle?, cfVerified, cfRating?, averageRating?, ratingsCount(default 0)
- Topic: id, name(unique). TopicPrerequisite: topicId, prerequisiteTopicId. MentorTopic: mentorProfileId, topicId.
- TopicScore: learnerProfileId, topicId, score(0-100), solvedCount, failedCount, updatedAt
- VerificationChallenge: userId, handle, contestId, problemIndex, expiresAt
- HelpRequest: id, learnerId(User), mentorId?(User), status(OPEN|ASSIGNED|ANSWERED|CLOSED), contestId, problemIndex, problemName, tags(string[]), problemRating?, language, code, verdict?, failingTest?, note?, createdAt, updatedAt
- Hint: id, requestId, level(1-4), aiDraft?, finalText?, approvedByMentor(default false), sentAt?, learnerFeedback?(HELPED|STILL_STUCK). Unique(requestId, level).
- AppSetting: key(unique), value(string). Contest Mode = key "contestMode", value "true" or "false".

## CORE ENDPOINTS

- POST /auth/register {email,password(min 8),name,role: LEARNER|MENTOR} -> 201 {user:{id,email,name,role}, token}
- POST /auth/login {email,password} -> {user, token}
- GET /auth/me -> {user, profile}
- PATCH /learners/me/profile {preferredLanguage?,goal?,level?} -> profile
- GET /topics -> {items:[{id,name}]}
- POST /codeforces/verify/start {handle} -> {handle, challenge:{contestId,index,problemName,problemUrl,instruction}, expiresAt}
- POST /codeforces/verify/check -> {verified:true,cfRating,cfRank} or {verified:false,reason:"SUBMISSION_NOT_FOUND"|"EXPIRED"}
- POST /help-requests (LEARNER with verified handle) {contestId,problemIndex,language,code,verdict?,submissionId?,note?} -> 201 {request}
- GET /help-requests?scope=&status=&page=&limit= -> {items,page,limit,total}. Learner: own requests. Mentor: scope=available (OPEN requests matching their topics) or scope=mine (default). Admin: all.
- GET /help-requests/:id -> {request, hints, topicHistory} (topicHistory for mentor/admin only: [{topicId,name,score,solvedCount,failedCount}])
- POST /help-requests/:id/claim (approved MENTOR) -> {request} with status ASSIGNED, 409 if already claimed
- POST /help-requests/:id/draft-hints (assigned mentor) -> {hints:[{level:1,aiDraft},{level:2,aiDraft},{level:3,aiDraft}]}
- PUT /help-requests/:id/hints/:level {finalText} (assigned mentor, level 1-4) -> {hint}
- POST /help-requests/:id/hints/:level/send (assigned mentor) -> {hint}. Level N>1 only after level N-1 was sent AND the learner marked it STILL_STUCK, else 409 LEVEL_LOCKED. Sending sets approvedByMentor=true, sentAt, and request status ANSWERED.
- POST /help-requests/:id/hints/:level/feedback {feedback: HELPED|STILL_STUCK} (learner owner, hint must be sent) -> {hint, request}. HELPED sets the request to CLOSED; STILL_STUCK sets it back to ASSIGNED.
- POST /help-requests/:id/close {solved:boolean} (owner learner or assigned mentor) -> {request}
- GET /admin/mentors?status=PENDING -> {items:[{id,name,email,status,cfHandle,cfVerified,cfRating}],page,limit,total}
- POST /admin/mentors/:id/approve and POST /admin/mentors/:id/reject {reason} -> mentor object
- GET /settings/contest-mode -> {enabled}. PUT /admin/settings/contest-mode {enabled} (ADMIN only).
- Contest Mode ON: POST /help-requests, draft-hints and hint send return 403 CONTEST_MODE_ACTIVE.
- HelpRequest JSON: {id,status,learner:{id,name,cfHandle},mentor:null|{id,name},problem:{contestId,index,name,tags,rating,url},language,code,verdict,failingTest,note,createdAt,updatedAt}
- Hint visibility: a learner only sees hints that have sentAt, and NEVER sees aiDraft.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
 