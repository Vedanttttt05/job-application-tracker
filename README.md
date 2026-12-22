# Job Application Tracker

A web app for keeping track of job applications in one place. Each user signs up, adds the roles they have applied for (company, role, status, applied date and notes), and sees them on a dashboard with counts per status and a filter to show only the applications at a given stage, such as interviews. Without a single list, applications get lost across email threads and spreadsheets, and it is hard to see at a glance where a search stands. Each user only ever sees their own applications.

The project is an Express and MongoDB API in `server/` and a React single-page app in `client/`.

## Features

**Backend (`server/`)**

- Register and log in with email and password. Passwords are hashed with bcrypt (cost 12) and never returned by the API.
- JWT sign-in: tokens are signed with a secret from the environment and expire after 7 days by default. `GET /api/auth/me` returns the signed-in user.
- Create, list, read, update (`PATCH`, partial) and delete job applications.
- List applications newest first, with an optional `?status=` filter.
- Per-status counts and a total (`GET /api/applications/stats`), computed in MongoDB.
- Input validation on every write, with field-level error messages.
- Every application query is scoped to the signed-in user. Another user's application returns 404, so IDs cannot be probed.
- Centralised error handling, with the same `{ message, errors? }` shape for every error.
- `GET /api/health` for a simple liveness check.

**Frontend (`client/`)**

- Sign in and create account pages, with field-level validation errors and a form-level message for other errors (such as a wrong password).
- Protected dashboard: the session is restored on page reload, and signed-in users are sent away from the login and register pages.
- Five stat cards (Total, Applied, Interview, Offer, Rejected).
- Status filter with pill buttons, and an empty state for each filter.
- One reusable form to create and edit applications. Editing sends only the fields that changed.
- Delete with a confirmation prompt.
- Responsive layout, checked at 375px, 768px and 1280px.

## Tech stack

| Area | Technologies |
|---|---|
| Server | Node.js, Express 4, MongoDB with Mongoose 9, bcryptjs, jsonwebtoken, express-validator, cors, dotenv |
| Client | React 19, React Router 7, Vite 8, axios, Tailwind CSS v4 |
| Tests | `node:test` (built in), supertest, mongodb-memory-server |
| Screenshots | Playwright (root dev dependency) |
| Tools | Postman collection (`docs/postman_collection.json`) |

## Architecture

### Folder overview

```
job-application-tracker/
├── server/
│   ├── src/
│   │   ├── server.js        loads env, connects to MongoDB, starts the HTTP listener
│   │   ├── app.js           Express app: CORS, JSON body parsing, routes, error handlers
│   │   ├── config/          env.js (dotenv and required-variable check), db.js (Mongoose connect)
│   │   ├── routes/          auth.routes.js, application.routes.js
│   │   ├── controllers/     auth.controller.js, application.controller.js
│   │   ├── validators/      express-validator rules for auth and applications
│   │   ├── middleware/      auth.js (protect), validate.js, errorHandler.js, notFound.js
│   │   ├── models/          User.js (bcrypt hook, JSON cleanup), Application.js (index)
│   │   └── utils/           AppError.js, asyncHandler.js
│   ├── tests/               auth.test.js, applications.test.js
│   ├── .env.example         template for the environment variables
│   └── package.json
├── client/
│   ├── src/
│   │   ├── api/             client.js (axios instance and interceptors), auth.js, applications.js
│   │   ├── context/         AuthContext.jsx, createAuthContext.js
│   │   ├── hooks/           useAuth.js, useApplications.js
│   │   ├── components/      ProtectedRoute, GuestRoute, ApplicationForm, ApplicationList, StatsCards, ...
│   │   ├── pages/           LoginPage, RegisterPage, DashboardPage
│   │   ├── utils/           errors.js (API error to message and field errors), format.js
│   │   ├── App.jsx          routes
│   │   └── main.jsx         BrowserRouter and AuthProvider
│   ├── vite.config.js       React and Tailwind plugins, /api proxy to port 5000
│   └── package.json
├── docs/
│   ├── postman_collection.json
│   └── screenshots/
├── scripts/
│   └── screenshots.mjs      Playwright script that captures the screenshots
├── CODE0_LOG.md             how Code0 was used, task by task
└── package.json             root tooling (Playwright only)
```

### How a request flows

1. A React page calls a function in `client/src/api/`, which uses the shared axios instance.
2. The axios request interceptor adds `Authorization: Bearer <token>` from `localStorage`.
3. The request goes to `/api/...` on the Vite dev server (port 5173). Vite proxies `/api` to Express on port 5000, so the browser makes no cross-origin request.
4. Express (`app.js`) applies CORS and JSON parsing, then the router for `/api/auth` or `/api/applications`.
5. Route middleware runs next: `validate` (express-validator rules) and, for protected routes, `protect`, which verifies the JWT and loads the user into `req.user`.
6. The controller runs, wrapped in `asyncHandler` so rejected promises reach the error handler. It queries the Mongoose model, and every application query includes the signed-in user's ID.
7. Mongoose talks to MongoDB.
8. Any error goes to `errorHandler`, which returns `{ message, errors? }` with the right status code. On the client, `getApiError` turns that into a form-level message and per-field messages.

### Design decisions

- **Centralised error handling.** Controllers throw `AppError` for expected failures (400, 401, 404, 409). `errorHandler`, registered last, maps those plus Mongoose validation errors, bad ObjectIds (404), duplicate emails (409) and JWT errors (401) to responses. Stack traces are never sent. Unexpected errors show a generic message in production.
- **404 instead of 403 for other users' data.** Queries are filtered by the signed-in user's ID, so an application that belongs to someone else looks the same as one that does not exist.
- **The 401 interceptor and its exceptions.** An axios response interceptor clears the token and signs the user out on a 401, with two exceptions. Login and register are skipped, because a wrong password is also a 401 and must not log the user out or redirect. A 401 also only counts if the failing request sent the token still stored, so a late response from an old session cannot sign out a newer one.
- **The Vite proxy instead of CORS.** During development the browser only talks to the Vite server, so the API needs no cross-origin setup from the browser's side. The server still has CORS set to `CLIENT_ORIGIN` for other callers.
- **Route order.** `GET /api/applications/stats` is registered before `GET /api/applications/:id`. Otherwise Express would read `stats` as an ID.
- **Login timing.** When the email is unknown, login still runs a bcrypt compare against a dummy hash, so the response time does not reveal which emails are registered.
- **Passwords.** bcryptjs (pure JavaScript, so it installs on Windows without a native build), capped at 72 characters because bcrypt ignores anything longer.

## API reference

Base path: `/api`. Protected routes need `Authorization: Bearer <token>`. Errors are `{ "message": "...", "errors": [{ "field", "message" }] }`, where `errors` appears only for validation failures.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | no | Returns `{ "status": "ok" }`. |
| POST | `/api/auth/register` | no | Create an account (`name`, `email`, `password` of 8 to 72 characters). Returns 201 with `{ user, token }`. Duplicate email returns 409. |
| POST | `/api/auth/login` | no | Sign in (`email`, `password`). Returns `{ user, token }`. Wrong email or password returns 401. |
| GET | `/api/auth/me` | yes | Returns `{ user }` for the signed-in user. |
| POST | `/api/applications` | yes | Create an application (`company` and `role` required; optional `status`, `appliedDate`, `notes`). Returns 201. |
| GET | `/api/applications` | yes | List the user's applications, newest `appliedDate` first. Optional `?status=applied\|interview\|offer\|rejected`. |
| GET | `/api/applications/stats` | yes | Returns `{ applied, interview, offer, rejected, total }` for the user. |
| GET | `/api/applications/:id` | yes | Get one application. Another user's ID returns 404. |
| PATCH | `/api/applications/:id` | yes | Update any subset of the create fields. Returns the updated application. |
| DELETE | `/api/applications/:id` | yes | Delete an application. Returns 204. |

## Setup and installation

### Prerequisites

- Node.js and npm. The repo does not pin a Node version.
- A MongoDB database. The steps below use MongoDB Atlas, the hosted service, but a local MongoDB also works.

### MongoDB Atlas

1. Create a free cluster in Atlas.
2. Under Database Access, create a database user with a password.
3. Under Network Access, allow your IP address.
4. Click Connect, choose "Drivers", and copy the connection string.
5. Add the database name `jobtracker` before the `?` in that string, for example `.../jobtracker?retryWrites=true&w=majority`. Without a database name, MongoDB uses `test`.

### Server environment

Copy the template and fill in the values. Do not commit the real `.env` file. It is listed in `.gitignore`.

```bash
cp server/.env.example server/.env
```

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `MONGODB_URI` | yes | none | MongoDB connection string from Atlas (or a local URI). |
| `JWT_SECRET` | yes | none | Secret for signing tokens. Use a long random string. |
| `PORT` | no | `5000` | Port for the API. |
| `JWT_EXPIRES_IN` | no | `7d` | Token lifetime, such as `12h`. |
| `CLIENT_ORIGIN` | no | `http://localhost:5173` | Origin allowed by CORS. |
| `NODE_ENV` | no | `development` | Set to `production` to hide unexpected error messages. |

The server exits at startup with a message if `MONGODB_URI` or `JWT_SECRET` is missing.

## Running the app

Install the dependencies for each part:

```bash
npm --prefix server install
npm --prefix client install
```

Start the API in one terminal (it reloads on changes with nodemon):

```bash
npm --prefix server run dev
```

Start the client in another terminal:

```bash
npm --prefix client run dev
```

Open http://localhost:5173. The client's dev server proxies `/api` to the API on port 5000, so both must be running.

For a production-style start of the API, use `npm --prefix server start`.

## Testing

### Backend tests

```bash
npm --prefix server test
```

This runs 28 tests with Node's built-in test runner. They cover registration, login, `/me`, application CRUD, the status filter, ownership (another user's data returns 404), validation errors and the stats endpoint. The tests use mongodb-memory-server, so they do not need Atlas. The first run downloads a MongoDB binary, which takes a while and needs network access.

![Backend test results](docs/screenshots/tests.png)

### API checks with Postman

`docs/postman_collection.json` contains the 17 API requests, with automated checks on each one, including the cross-user 404 case. It was run against the live server and Atlas.

![Postman collection run](docs/screenshots/postman-runner.png)

### Manual frontend walkthrough

There are no automated frontend tests. The frontend was checked by hand in the browser at 375px, 768px and 1280px. The checks covered:

- Validation errors on the register and login pages, duplicate email, and a wrong password.
- Session restore on page reload, and sign-out.
- Empty states, creating, editing and deleting applications, and the stats updating after each change.
- The status filter and its empty state.
- The server being down, showing an error with Retry, and then recovering.
- Race conditions found in review, reproduced with network throttling and two tabs: a save closing a different form opened meanwhile, a stale list after a record was deleted in another tab, and overlapping deletes.

## Screenshots

Captured by `scripts/screenshots.mjs` (see [Regenerating the screenshots](#regenerating-the-screenshots)).

**Login**

![Login page](docs/screenshots/login.png)

**Register validation**

![Register page showing field errors](docs/screenshots/register-validation.png)

**Dashboard (desktop, 1280px)**

![Dashboard on desktop](docs/screenshots/dashboard.png)

**Interview filter active**

![Dashboard filtered to interviews](docs/screenshots/dashboard-filtered.png)

**New application form**

![New application form open](docs/screenshots/application-form.png)

**Dashboard (mobile, 375px)**

![Dashboard on a 375px screen](docs/screenshots/dashboard-mobile.png)

### Regenerating the screenshots

The script registers a new demo user and creates six sample applications each time it runs, so run it against a development database. Start the API and the client first, then from the repo root:

```bash
npm install
npx playwright install chromium
npm run screenshots
```

## Demo video

Demo video: https://drive.google.com/file/d/1yxMr5kIASshJqq_bHdi-Hkc2__UBC_B2/view?usp=sharing

## AI development experience with Code0

I built this project with the Code0 VS Code extension, working in Planned mode. For each feature Code0 wrote a plan first. I read the plan, changed what I did not want, and approved it before any code was written. Then I ran the plan phase by phase and reviewed each phase before starting the next. For the frontend review I ran Code0's PR Reviewer agent on the pull request, in review-only mode, and then fixed what it found.

These are the five tasks from [`CODE0_LOG.md`](CODE0_LOG.md) that mattered most:

1. **Planning the backend architecture (§1).** Code0 produced a 12-task plan in five phases. I asked it to add two endpoints it had missed (`/api/auth/me` and `/api/applications/stats`). It also raised a route-order problem and a Mongoose aggregation casting detail, which I checked before approving. *Outcome:* the API matched the plan.
2. **Project setup and dependency audit (§2).** Code0 scaffolded the server and reported six npm vulnerabilities it had not investigated. I ran `npm audit` myself, upgraded Mongoose to v9 before any models existed, and avoided `npm audit fix --force`. *Outcome:* the two remaining moderate advisories are in a dev-only dependency, listed under known limitations.
3. **Test suites (§4).** Code0 wrote 28 tests with `node:test`, supertest and mongodb-memory-server. While writing them it caught its own bug: the test helper read `user.id`, but the API returns `_id`. I ran the tests myself, fixed a Mongoose deprecation warning by hand, and built a Postman collection with automated checks. *Outcome:* 28 of 28 passing, and the Postman checks passed against the live server.
4. **Building the React frontend (§5).** I asked Code0 to read the server's routes and validators first, so the client matched the real API contract, including `_id` and the error shape. I changed the styling to Tailwind v4. Code0 could only run lint and build, so I walked through the app in the browser at three widths. *Outcome:* a responsive client with no bugs found in the walkthrough.
5. **Code review and fixes with the PR Reviewer (§6).** The PR Reviewer found no high-severity bugs, but flagged several medium race conditions and an auth edge case. I fixed six, one commit each, and skipped four lower-impact items, documenting them as limitations. I tested each fix in the browser with network throttling and two tabs. *Outcome:* six fixes merged.

The full log is in [`CODE0_LOG.md`](CODE0_LOG.md).

Code0 was useful for planning and for reviewing structure. A plan that lists its files, order and risks made the work easy to check, and the PR Reviewer caught real race conditions I would have missed. Its limits were practical: it could not start the server, could not open a browser, and could only run lint and build. So the runtime checks, the browser walkthroughs and the Postman run were done by hand. Plans also sometimes left gaps, such as the missing `/me` endpoint, so reviewing each plan before approval mattered. I also used Claude for reviewing plans, for debugging help, and for drafting the Postman collection.

## Known limitations

- No automated frontend tests. The frontend was checked by hand.
- The JWT is stored in `localStorage`, so any script running on the page can read it. Logout clears the token in the browser but does not revoke it on the server; it stays valid until it expires (7 days by default).
- Editing the same application in two tabs is last-write-wins: the later save overwrites the earlier one.
- Clearing the applied date on edit is ignored, so the stored date is kept.
- `npm audit` reports 2 moderate advisories in `nodemon`. It is a dev-only dependency and is not part of the running API.
- No pagination of the application list.
- No password reset or email verification.
- No deployment configuration.
