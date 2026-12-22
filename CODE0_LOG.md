# Code0 Development Log

How I used the Code0 VS Code extension while building this project: what I asked for, what Code0 produced, what I checked independently, and the outcome.

---

## 1. Planning the backend architecture

- **Task:** Design the Express + MongoDB API before writing any code.
- **How I used Code0:** In Planned mode, I asked for a backend plan covering JWT auth, CRUD for job applications, status filtering, validation, and centralized error handling, using a routes/controllers/models/middleware structure.
- **What Code0 produced:** A 12-task plan in 5 phases (setup, error handling, auth, applications, tests), with the folder layout, data models, endpoints, error-to-status mapping, and risks.
- **What I verified / changed:**
  - Reviewed each design decision (bcryptjs for Windows compatibility, PATCH for partial updates, 404 instead of 403 for other users' data so IDs can't be probed).
  - Found two gaps and asked Code0 to revise the plan:
    - `GET /api/auth/me`: the frontend needs it to restore a session after a page reload.
    - `GET /api/applications/stats`: per-status counts for the dashboard.
  - Checked two details Code0 raised in the revision: `/stats` must be registered before `/:id`, otherwise Express treats "stats" as an ID; and Mongoose doesn't cast IDs inside `aggregate()`, so the user ID must be converted to an ObjectId manually.
- **Outcome:** Approved the revised plan and ran it phase by phase, reviewing each phase before starting the next.

---

## 2. Project setup and dependency security audit

- **Task:** Scaffold the server (package.json, config, Express app, MongoDB connection).
- **How I used Code0:** Ran the "Project setup" phase.
- **What Code0 produced:** Server scaffold with an environment check that exits if required variables are missing. Code0 reported that it could not start the server and that npm showed 6 vulnerabilities (4 critical) it hadn't investigated.
- **What I verified / changed:**
  - Ran the server without a `.env` and confirmed the startup check fails with a clear message.
  - Set up MongoDB Atlas, created `.env`, and confirmed the server starts and connects. I noticed the data was going to the default `test` database and fixed the connection string to use `jobtracker`.
  - Ran `npm audit` myself. The critical issues were in the MongoDB driver used by Mongoose (runtime code); the moderate ones were in nodemon (dev-only).
  - Upgraded Mongoose to v9 before any models were written, so the breaking change cost nothing. I avoided `npm audit fix --force` and upgraded the packages deliberately instead. Then I told Code0 about the upgrade so later code would follow Mongoose 9's API.
- **Outcome:** 6 vulnerabilities reduced to 2 moderate ones in a dev-only dependency (documented under Known Limitations).

---

## 3. Authentication

- **Task:** User model, register/login with JWT, and route protection.
- **How I used Code0:** Ran the "Authentication" phase.
- **What Code0 produced:** User model with bcrypt hashing, register and login endpoints, `protect` middleware, and `GET /api/auth/me`.
- **What I verified:** Code0 noted none of this had run yet, so I tested it manually, first from the terminal and then in Postman (collection exported to `docs/postman_collection.json`):
  - Register returns the user and a token.
  - `/me` with the token returns the user without the password hash.
  - Duplicate email returns 409.
  - Wrong password returns 401 with a generic message.
  - Missing token returns 401.
  - In Atlas, the password is stored as a bcrypt hash, not in plain text.
- **Notable decisions I reviewed:** passwords are capped at 72 characters because bcrypt ignores anything longer; login runs a dummy hash comparison for unknown emails so response timing doesn't reveal which emails are registered.
- **Outcome:** Authentication works as specified.
---

## 4. Test suites and verification

- **Task:** Automated tests for the whole API.
- **How I used Code0:** Ran the "Tests" phase.
- **What Code0 produced:** 28 tests in 8 suites (node:test + supertest + mongodb-memory-server) covering auth, CRUD, the status filter, ownership rules and stats. While writing them, Code0 caught and fixed its own bug: the test helper read `user.id`, but the API returns `_id`.
- **What I verified / changed:**
  - Ran `npm test` myself: 28/28 passing.
  - Code0 flagged a Mongoose deprecation warning (`new: true`) but left it, because it was in an earlier phase. I fixed it by hand, replacing it with `returnDocument: 'after'` (a side effect of my Mongoose 9 upgrade), and re-ran the tests to confirm the warning was gone.
  - Built a Postman collection (with help from Claude) with automated status checks for all 17 requests, including the cross-user 404 case, and ran it against the live server with Atlas. All checks passed. Exported to `docs/postman_collection.json`.
- **Outcome:** Backend merged to `main` through PR #1 with full test coverage.

---

## 5. Building the React frontend

- **Task:** Build the React client for the existing API, as a non-frontend developer.
- **How I used Code0:** In Planned mode, I asked Code0 to read the server's routes, controllers and validators first and plan a frontend that matches them. After the first plan, I changed the styling from plain CSS to Tailwind CSS v4 and added design guidelines (one accent colour, coloured status badges, empty and loading states, responsive layout), drafted with help from Claude.
- **What Code0 produced:** An 11-task plan with an API contract taken from the actual backend code (exact response shapes, `_id` vs `id`, error format), then the full client: axios instance with interceptors, AuthContext, protected routes, auth pages, and a dashboard with stats, a filter and a reusable create/edit form.
- **What I verified / understood:**
  - Reviewed the key design decisions: a Vite dev proxy instead of CORS; the 401 interceptor skips login and register so a wrong password doesn't log the user out; an auth `loading` state prevents a redirect flash on refresh; Tailwind class names are written out in full so they aren't removed at build time.
  - Code0 could only run lint and build (both passed), so I did the full manual walkthrough in the browser myself: validation errors, duplicate email, wrong password, session restore on refresh, empty states, create/edit/delete updating the stats, the status filter, server-down error with Retry, and logout, at 375px, 768px and 1280px. All checks passed.
- **Outcome:** A working, responsive frontend matched to the API, with no bugs found in the walkthrough.

---

## 6. Code review and fixes with Code0's PR Reviewer

- **Task:** Review the frontend PR before merging.
- **How I used Code0:** Ran the PR Reviewer agent on PR #2 in review-only mode (no code changes), focused on bugs, auth and security, the API contract, React practices and readability.
- **What Code0 found:** No high-severity bugs. It confirmed the client matches the server's API contract exactly, and flagged several medium and low issues, mostly race conditions in the dashboard and one auth edge case.
- **What I decided:**
  - **Fixed (6):** a save closing a different form opened meanwhile; a stale list after a 404 (record deleted in another tab); overlapping deletes; an empty PATCH on unchanged edits; a late 401 from an old session logging out a newer one; and redirecting signed-in users away from /login and /register.
  - **Skipped, documented as known limitations:** a cleared-date edge case, a loading flash on reload, refactoring duplicated UI code, and frontend tests. These are lower impact than the deadline allowed for.
- **What I verified:** Code0 could only run lint and build, so I tested each fix in the browser. I used DevTools network throttling (Slow 3G) to reproduce the timing bugs and two tabs to reproduce the 404 case. All passed.
- **Outcome:** 6 fixes, one commit each, credited to Code0 with a co-author trailer.