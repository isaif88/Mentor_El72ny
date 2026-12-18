# Codeforces, Analysis and Mentor Matching API

Base URL `/api`, header `Authorization: Bearer <JWT>`. Errors: `{"error":{"code","message","details?"}}`.
All endpoints below need role LEARNER, except verify, which also allows MENTOR.

## Verify a Codeforces handle

### POST /codeforces/verify/start
Body: `{ "handle": "tourist" }`

200:
```json
{
  "handle": "tourist",
  "challenge": {
    "contestId": 4, "index": "A", "problemName": "Watermelon",
    "problemUrl": "https://codeforces.com/problemset/problem/4/A",
    "instruction": "Submit code that does not compile (a Compilation Error) to this problem before expiresAt."
  },
  "expiresAt": "2026-12-19T01:10:00.000Z"
}
```
- The problem is picked at random (rating <= 800) and **changes on every call**. Show `problemName` and `problemUrl` from the response, never hardcode them.
- The user has until `expiresAt` (default 10 minutes, env `VERIFY_WINDOW_MINUTES`). Show a countdown.
- 404 `NOT_FOUND`: the handle does not exist on Codeforces.
- 409 `CONFLICT`: the handle is already verified by another account.
- 503 `CF_UNAVAILABLE`: Codeforces is down.

### POST /codeforces/verify/check
No body. Only a **Compilation Error** on the challenge problem, sent after `start` and before `expiresAt`, counts.

200: `{ "verified": true, "cfRating": 1500, "cfRank": "specialist" }`
or `{ "verified": false, "reason": "SUBMISSION_NOT_FOUND" | "EXPIRED" }`

`cfRating` and `cfRank` can be `null` for unrated users. A "Check" button can be pressed again until `expiresAt`
(Codeforces can take a few seconds to show a new submission).

## Skill profile (weakness analysis)

### GET /learners/me/skill-profile
```json
{
  "cfHandle": "mariam_20277",
  "cfRating": 1100,
  "topics": [
    { "topicId": "...", "name": "binary search", "score": 55, "solvedCount": 4, "failedCount": 3, "strength": "MEDIUM" }
  ],
  "updatedAt": "2026-12-19T00:10:00.000Z"
}
```
- `strength`: `WEAK` (score < 40), `MEDIUM` (40 to 70), `STRONG` (> 70), or `INSUFFICIENT_DATA` (fewer than 3 problems tried).
  For `INSUFFICIENT_DATA` the score is not meaningful: show "not enough data" instead of the number.
- `solvedCount` / `failedCount` count problems (failed = tried but never solved).
- The score weighs problem difficulty and failed attempts, not only the solved count.
- Topics are sorted weakest first. `topics` is empty and `updatedAt` is `null` until the first refresh.
- `cfRating` is `null` if the handle is not verified or Codeforces is unreachable.
- Only tags that exist as Topic rows are returned.

### POST /learners/me/skill-profile/refresh
Re-reads Codeforces, recalculates, saves, and returns the same shape. Rate limit: 1 per minute per user (429 `RATE_LIMITED`).
503 `CF_UNAVAILABLE` if Codeforces is down.

## Learning path

### GET /learners/me/learning-path
**Response shape changed** (`nextRecommended` was removed).
```json
{
  "items": [
    {
      "order": 1, "topicId": "...", "topicName": "graphs", "reason": "PREREQUISITE",
      "problems": [
        { "contestId": 115, "index": "A", "name": "Party", "rating": 900, "url": "https://codeforces.com/problemset/problem/115/A" }
      ]
    }
  ]
}
```
- `reason`: `WEAK_TOPIC` or `PREREQUISITE` (a topic that must be learned before a weak one).
- Up to 3 weakest topics, prerequisites first. Up to 3 unsolved problems per topic near the learner's rating (800 to 1200 if unrated).
- `problems` can be empty. `items` is empty if the handle is not verified or the skill profile was never refreshed:
  show a "Sync / refresh my level" button that calls the refresh endpoint.

## Mentor matching

### GET /learners/me/recommended-mentors?limit=5
`limit` 1 to 20, default 5. Finds approved, non-suspended mentors who teach the learner's weakest topics
(not STRONG, with enough data), ordered by number of shared topics, then rating.
```json
{
  "topics": [{ "topicId": "...", "name": "math" }],
  "items": [
    {
      "id": "<mentor user id>", "name": "Ahmed", "cfHandle": "ahmed", "cfRating": 1700,
      "averageRating": 4.2, "ratingsCount": 3, "isAcceptingRequests": true,
      "overlap": 2,
      "matchedTopics": [{ "topicId": "...", "name": "math" }, { "topicId": "...", "name": "strings" }]
    }
  ]
}
```
- `topics`: the weak topics used for matching. `items` is empty (and `topics` too) when the learner has no topic with enough data yet.
- `averageRating` can be `null` (no ratings yet).
- Check `isAcceptingRequests` before offering "Ask for Help".
- `id` is the mentor's user id (same as in `GET /mentors/:id`).

## Environment variables
- `CF_USE_FIXTURES=true`: use `server/data/fixtures` instead of Codeforces (demo backup, only the handle `demo_learner`).
- `VERIFY_WINDOW_MINUTES=10`: time allowed for the verification submission.
