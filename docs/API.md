# MentorLoop Backend API & Real-Time Documentation

- **Base URL:** `/api`
- **Authentication:** `Authorization: Bearer <JWT>`
- **Roles:** `LEARNER`, `MENTOR`, `ADMIN`
- **Standard Error Shape:** `{"error":{"code":"...","message":"...","details?":...}}`

## 1. Auth (`/api/auth`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register `LEARNER` or `MENTOR` |
| POST | `/api/auth/login` | Public | Login and receive JWT |
| POST | `/api/auth/logout` | Any | Logout acknowledgement |
| GET | `/api/auth/me` | Any | Current user & profile |
| POST | `/api/auth/password-reset/request` | Public | Request password reset token (emailed if SMTP configured) |
| POST | `/api/auth/password-reset/confirm` | Public | Reset password with token |

## 2. Codeforces (`/api/codeforces`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/codeforces/verify/start` | `LEARNER`, `MENTOR` | Start handle ownership challenge |
| POST | `/api/codeforces/verify/check` | `LEARNER`, `MENTOR` | Verify submission strictly after challenge start |

## 3. Learner (`/api/learners`, `/api/upsolve`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| PATCH | `/api/learners/me/profile` | `LEARNER` | Update language, goal, level |
| POST | `/api/learners/me/sync-topics` | `LEARNER` | Sync `TopicScore` snapshot from CF submissions |
| GET | `/api/learners/me/dashboard` | `LEARNER` | Analytics + activity summary |
| GET | `/api/learners/me/analytics` | `LEARNER` | Topic breakdown with data confidence |
| GET | `/api/learners/me/learning-path` | `LEARNER` | Topologically sorted topic recommendations |
| GET/POST | `/api/learners/me/saved-problems` | `LEARNER` | List (filter by topic/difficulty/status) & save problem |
| PATCH/DELETE | `/api/learners/me/saved-problems/:id` | `LEARNER` | Update or delete saved problem |
| GET/POST | `/api/upsolve` | `LEARNER` | List or add upsolve items |
| PATCH | `/api/upsolve/:id` | `LEARNER` | Update upsolve status (`TODO` / `SOLVED`) |

## 4. Help Requests & AI Hint Ladder (`/api/help-requests`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/help-requests` | `LEARNER` (verified) | Create request (blocked in Contest Mode) |
| GET | `/api/help-requests` | Any | List requests (`scope=available\|mine` for mentors) |
| GET | `/api/help-requests/:id` | Owner / Approved Mentor / Admin | View request, visible hints, `topicHistory` |
| POST | `/api/help-requests/:id/claim` | `MENTOR` (approved) | Atomic claim with topic & capacity check |
| POST | `/api/help-requests/:id/draft-hints` | Assigned `MENTOR` | Generate AI hint drafts (levels 1–3, blocked in Contest Mode) |
| PUT | `/api/help-requests/:id/hints/:level` | Assigned `MENTOR` | Edit unsent hint `finalText` |
| POST | `/api/help-requests/:id/hints/:level/send` | Assigned `MENTOR` | Approve & send hint (level gating, blocked in Contest Mode) |
| POST | `/api/help-requests/:id/hints/:level/feedback` | Owner `LEARNER` | Submit `HELPED` or `STILL_STUCK` |
| POST | `/api/help-requests/:id/close` | Owner / Assigned Mentor | Close request (auto-adds upsolve if `solved=false`) |
| POST | `/api/help-requests/:id/rating` | Owner `LEARNER` | Rate mentor (1–5 stars) on closed request |

## 5. Mentors, Inbox & Conversations (`/api/mentors`, `/api/conversations`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/mentors` | Any | List approved, active mentors |
| GET | `/api/mentors/recommendations` | Any | Rule-based mentor recommendations |
| GET | `/api/mentors/:id` | Any | Public mentor profile |
| GET | `/api/mentors/me` | `MENTOR` | Own mentor profile |
| PUT | `/api/mentors/me/topics` | `MENTOR` | Set mentor expertise topics |
| PATCH | `/api/mentors/me/availability` | `MENTOR` | Set `isAcceptingRequests` and `maxCapacity` |
| GET | `/api/mentors/inbox` | `MENTOR` | Smart Priority Inbox (`category`, `search`) |
| POST | `/api/conversations` | Any | Create or get conversation |
| GET/POST | `/api/conversations/:id/messages` | Participant | List or send persisted messages |
| POST | `/api/conversations/:id/read` | Participant | Mark conversation read |
| PATCH | `/api/conversations/:id` | Participant | Pin or archive conversation |

## 6. Assessments & Proctoring (`/api/assessments`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/assessments/apply` | `LEARNER` | Apply to become a mentor |
| GET | `/api/assessments` | Any | List active assessments |
| POST | `/api/assessments/:id/start` | Any | Start attempt (with `proctoringConsent`) |
| POST | `/api/assessments/attempts/:attemptId/submit` | Owner | Submit & auto-grade objective answers |
| GET | `/api/assessments/attempts/:attemptId/result` | Owner / `ADMIN` | View attempt result |
| POST | `/api/assessments/attempts/:attemptId/recordings` | Owner | Upload recording via configured storage adapter |

## 7. Admin, Notifications, Topics, Resources & Settings
- `GET /api/topics`, `GET /api/resources?topicId=`, `GET /api/settings/contest-mode`
- `GET /api/notifications`, `POST /api/notifications/read-all`, `PATCH /api/notifications/:id/read`
- `ADMIN` (`/api/admin`): `dashboard`, `users`, `PATCH /users/:id/status`, `mentors`, `mentors/:id/approve|reject`, `mentor-applications`, `mentor-applications/:id/approve`, `assessments`, `reassessments`, `mentors/:id/reassessments`, `reassessments/:id/complete`, `help-requests/:id/reassign`, `topics/prerequisites`, `settings/contest-mode`, `audit-logs`, `recordings/:id`.

## 8. Socket.IO Events
- Handshake: `auth: { token: "<JWT>" }` -> auto-joins `user:<id>`.
- Client -> Server: `chat:join` `{ requestId }`, `chat:send` `{ requestId, text }`, `conversation:join` `{ conversationId }`.
- Server -> Client: `notification:new`, `contest-mode:changed`, `chat:message`, `message:new`, `message:read`, `mentor:inbox-updated`.
