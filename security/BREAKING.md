# Deferred Breaking Security Changes (`BREAKING.md`)

To preserve full compatibility with the existing Next.js frontend (`client/`) and API contract during the hackathon, the following security improvements were **documented rather than applied**, as they would alter response shapes, status codes, or client auth transport:

1. **Moving JWT from `Authorization: Bearer` / `localStorage` to `httpOnly` + `SameSite` Cookies**
   - **Why deferred:** The frontend reads `{ token }` from `POST /api/auth/login` and `POST /api/auth/register`, stores it in `localStorage`, and attaches `Authorization: Bearer <JWT>` on API and Socket.IO requests.
   - **Recommended future change:** Issue the JWT in an `HttpOnly; Secure; SameSite=Lax` cookie, omit `token` from JSON bodies, and pair state-changing requests with CSRF protection (e.g., double-submit cookie or custom header).

2. **Returning `404 NOT_FOUND` instead of `403 FORBIDDEN` on Certain `:id` Ownership Checks**
   - **Why deferred:** Some frontend error handlers and existing unit/integration expectations check specifically for `403 FORBIDDEN` when a learner or mentor accesses a resource owned by or assigned to someone else (e.g., `GET /api/help-requests/:id`, `POST /api/help-requests/:id/claim`, `POST /api/help-requests/:id/close`).
   - **Recommended future change:** Scope `:id` lookups by ownership/assignment in the Prisma `where` clause so unauthorized users consistently receive `404 NOT_FOUND` without confirming whether an ID exists.

3. **Token Refresh & Immediate Logout Revocation (Stateful Session Store)**
   - **Why deferred:** Adding a mandatory refresh-token endpoint + token blacklist table/Redis store would require frontend interceptor changes for silent token rotation.
   - **Recommended future change:** Use short-lived access tokens (15m) with rotating `httpOnly` refresh tokens and server-side session revocation on `POST /api/auth/logout` and password reset.

4. **Strict `httpOnly` Cookie Auth for Socket.IO Handshake**
   - **Why deferred:** The client passes the JWT via Socket.IO `auth: { token }` / `Authorization` header.
   - **Recommended future change:** Read the `httpOnly` session cookie during the Socket.IO HTTP upgrade handshake and validate `Origin` against `FRONTEND_URL`.

5. **Major Dependency Upgrades for `npm audit` Findings**
   - **Why deferred:** `npm audit` in `server/` reported 9 vulnerabilities (2 moderate, 6 high, 1 critical) in transitive/ecosystem packages; upgrading across major versions risks breaking Prisma/Express/Socket.IO compatibility.
   - **Recommended future change:** Schedule `npm audit fix` / major dependency upgrades with full E2E regression testing after the hackathon.
