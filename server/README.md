# coTrack AI server (Express + MongoDB Atlas)

Alfi's backend, uploaded as-is from his laptop (Task 00) so the team can see what is done and plan the rest.
It is **Express + MongoDB Atlas (Mongoose)** with JWT sessions in an httpOnly cookie, not Supabase.

## How to run it
1. Install Node.js 20 or newer.
2. `cd server` and `npm install`
3. Copy `.env.example` to `.env` and fill in your own values (MongoDB Atlas connection string and a long random `JWT_SECRET`). **Never commit `.env`.**
4. `npm run dev` (restarts when you change code) or `npm start`
5. Open http://localhost:5000/api/health. It shows `{"ok":true,"db":"connected"}` when MongoDB is reachable.
6. Optional: `npm run check:db` checks your connection string, and `npm run seed:factors` loads the default emission factors.

The frontend's Vite proxy sends `/api` to port 5000, so with `VITE_USE_MOCK=false` in `client/.env` the app talks to this server.

Notes:
- If the database is not reachable, the server still starts. Every `/api` call except `/health` answers `503 DB_UNAVAILABLE` and the server retries the connection every 15 seconds.
- Errors use the shape `{ error: { code, details } }`, the same as `client/src/api/client.js` reads.
- `POST`, `PUT`, `PATCH` and `DELETE` need the header `X-Requested-With: coTrack`, which the frontend already sends (CSRF guard).
- Messages and comments now use the current folder names (`server/.env`, `client/dist`). In production the server serves the built frontend from `client/dist`. The Round 2 tools in `scripts/round2/` (part of Task 02) still say `backend/.env` in one label and one comment; they mean `server/.env`.

## Endpoint status
"Tested with Atlas ✓" means the endpoint passed a real test (Task 03): the real frontend with `VITE_USE_MOCK=false`, this server, and the real Atlas `coTrackAI` database, with two accounts to check that each one sees only its own data. See "Atlas setup and real test" below.

| Method | Path | What it does | Status |
|---|---|---|---|
| GET | `/api/health` | Is the server up, is the database connected | Tested with Atlas ✓ |
| POST | `/api/auth/register` | Create an account (bcrypt-hashed password), start a session | Tested with Atlas ✓ |
| POST | `/api/auth/login` | Check email and password, start a session (rate-limited) | Tested with Atlas ✓ |
| POST | `/api/auth/logout` | End the session (clears the cookie) | Tested with Atlas ✓ |
| GET | `/api/auth/me` | The signed-in user (restores the session on reload) | Tested with Atlas ✓ |
| GET | `/api/profile` | The signed-in user's name, email and profile | Tested with Atlas ✓ |
| PUT | `/api/profile` | Update name, email, division, household size, transport modes | Tested with Atlas ✓ |
| GET | `/api/factors` | The emission factor list | Tested with Atlas ✓ |
| GET | `/api/activities` | The user's activities, newest first, with a 30-day total | Tested with Atlas ✓ |
| POST | `/api/activities` | Add an activity; kg CO₂e is calculated automatically | Tested with Atlas ✓ |
| GET | `/api/activities/:id` | One of the user's activities | Tested with Atlas ✓ |
| PUT | `/api/activities/:id` | Edit an activity; kg CO₂e is recalculated | Tested with Atlas ✓ |
| DELETE | `/api/activities/:id` | Delete an activity | Tested with Atlas ✓ |
| GET | `/api/activities/monthly` | Month-by-month totals (History "Monthly" view) | Tested with Atlas ✓ |
| POST | `/api/activities/demo` | Replace the user's data with demo data | Tested with Atlas ✓ |
| GET | `/api/dashboard` | Totals, category breakdown, weekly trend, recent activity | Tested with Atlas ✓ for totals, breakdown, weekly trend, recent activity and `goal` (Task 04). `forecast` and the `insights` preview (Task 06): tested with Atlas ✓ |
| GET/PUT | `/api/goals/current` | This month's reduction goal with progress (see "Monthly goal" below) | Tested with Atlas ✓ |
| GET | `/api/insights` | Forecast + baseline, spikes, top 3 contributors, ranked recommendations (see "AI insights" below) | Tested with Atlas ✓ (with the ML service) |
| GET | `/api/notifications` | Alerts built on the fly from spikes, goal ≥ 80% / exceeded, the #1 tip | Tested with Atlas ✓ |
| POST | ML forecast (separate `ml-service/`) | Next-week prediction vs baseline | Built in Task 05; the server calls it through `src/services/mlClient.js` (Task 06) |

Every query on user data filters by the signed-in user's id (`req.user._id`).

## The 10 tables (MongoDB collections)
| Table | Model in `src/models/` | Status |
|---|---|---|
| `users` | `User.js` | Exists |
| `activities` | `Activity.js` | Exists |
| `emission_factors` | `EmissionFactor.js` | Exists |
| `emission_records` | `EmissionRecord.js` | Exists |
| `carbon_summaries` | `CarbonSummary.js` | Exists |
| `monthly_goals` | `MonthlyGoal.js` | Exists |
| `forecasts` | `Forecast.js` | Exists (Task 06) |
| `anomalies` | `Anomaly.js` | Exists (Task 06) |
| `recommendations` | `Recommendation.js` | Exists (Task 06) |
| `simulation_runs` | none | Not started |

At startup the server lists which of the 10 collections exist in Atlas and warns about missing ones.

## Folders
- `src/server.js`: starts the server, then connects to MongoDB (with retry)
- `src/app.js`: Express setup (security headers, JSON body, cookies, routes)
- `src/config/`: reads `.env`, connects to the database
- `src/middleware/`: login check (`auth.js`), errors and the CSRF guard (`errors.js`)
- `src/models/`: the database tables (Mongoose schemas)
- `src/routes/`: the API endpoints
- `src/services/`: the logic (carbon calculation, activities, dashboard, summaries, factors)
- `src/utils/`: input validation and HTTP error helpers
- `scripts/`: database check, factor seeding, the Task 02 factor tools (`task02/`, `round2/`) the Task 03 real-API check (`task03/apiCheck.js`) and the Task 04 goal check (`task04/goalCheck.js`)

## Atlas setup and real test (Task 03)
The team database already exists: an Atlas cluster with the database `coTrackAI` and the 10 collections above. Do not create a second one.

**Get access (once per teammate)**
1. Ask Alfi to invite you in Atlas (Project → Access Manager) or to give you a database user (Database Access).
2. Atlas only accepts connections from allowed IP addresses (Security → Network Access). Add your current IP there, or ask Alfi to. Home internet often changes IP from day to day; if the server suddenly logs `MongooseServerSelectionError` or the TLS handshake fails, your IP is the first thing to check.
3. Copy `server/.env.example` to `server/.env` and put in the connection string and a long random `JWT_SECRET`. Keep `server/.env` on your own laptop only.

**Check the connection**
```
cd server
npm run check:db       # checks the format of MONGODB_URI, then connects (never prints the URI)
npm run seed:factors   # adds any missing emission factors; safe to run again (it changed nothing on 19 Dec 2026)
```

**Run the real app**
1. `cd server` → `npm run dev`. Wait for `connected to "coTrackAI" — 10/10 collections found`.
2. Copy `client/.env.example` to `client/.env` and set `VITE_USE_MOCK=false`.
3. `cd client` → `npm run dev`, open http://localhost:5173. The app now reads and writes the real database.

**Automated real-API check**
With the server running:
```
cd server
node scripts/task03/apiCheck.js            # or: --base http://localhost:5000
```
It creates two new test accounts (`task03.<number>.a@example.com` and `.b@example.com`, random passwords that are never printed) and tests every endpoint marked "Tested with Atlas ✓": sign-up, login, logout, session restore, profile, factors, adding, editing and deleting activities in all three categories, history, the Dashboard and demo data. It also checks that the second account cannot see, edit or delete the first account's entries. It prints PASS/FAIL per check and exits with code 1 if anything fails.

The test accounts stay in the database (nothing is deleted automatically). They all end in `@example.com`.

**Results on 19 Dec 2026 (Task 03)**
- `npm run check:db`: connected, 10 collections.
- `npm run seed:factors`: 0 added, 0 switched; 13 active factors.
- `apiCheck.js`: 42 passed, 0 failed.
- Browser test of the real UI with `VITE_USE_MOCK=false`: 38 passed, 0 failed. It covered register, reload, sign out, wrong password, login, profile save and reload, add/edit/delete on Transport, Electricity (kWh and bill) and Food, History daily and monthly, Dashboard numbers, demo data, the second-account check and no browser errors.
- With the server stopped, the login page shows "The coTrack AI server is not running or cannot be reached."

## Monthly goal (Task 04)
One goal per user per month, stored in `monthly_goals` (`user`, `month` "YYYY-MM", `goalType`, `goalValue`, `baselineKg`; unique index on `user` + `month`).

- `GET /api/goals/current?today=YYYY-MM-DD` → `{ goal: null }` or `{ goal: {...} }` for the user's current month.
- `PUT /api/goals/current` with `{ "goalType": "percent", "goalValue": 15 }` or `{ "goalType": "kg_cap", "goalValue": 200 }` sets the goal, or replaces it if the month already has one.
  - `percent`: 1–100, a cut compared with last month. `baselineKg` is last month's total, saved when the goal is set. Without a last-month total the API answers `400 VALIDATION` with `details: { field: "goalType", rule: "noBaseline" }`; use a kg cap instead.
  - `kg_cap`: more than 0 (up to 1,000,000) kg CO₂e for the month.
- The goal object (also returned as `goal` by `/api/dashboard`): `month`, `goalType`, `goalValue`, `baselineKg`, `targetKg`, `usedKg` (this month so far), `percentUsed` (null only when the target is 0 kg and something was logged), `reductionPct` (target vs last month, null without a baseline), `status` (`on_track` / `above`), `updatedAt`.
- `client/src/api/mock.js` has both endpoints, with the same rules and shape.

Test it with the server running: `node scripts/task04/goalCheck.js`. It creates two `task04.<number>.a/.b@example.com` accounts and checks:
- the 401 and 403 guards;
- every validation rule;
- percent and kg-cap goals with hand-worked numbers;
- that a second save replaces the month's goal;
- the Dashboard `goal`, and that progress follows new and deleted activities;
- that the second account can't see or change the first account's goal.

Result on 19 Dec 2026: 37 passed, 0 failed.

## AI insights and notifications (Task 06)
Everything is worked out from the signed-in user's own `emission_records`. **Weeks** are rolling 7-day weeks that end today (the same buckets as the dashboard's weekly chart), from the user's first entry (at most 104 weeks); a week with nothing logged counts as 0 kg.

- `GET /api/insights?today=YYYY-MM-DD` returns, in one response:
  - `forecast`: next week's total from the ML service (`ml-service/`, Task 05) — `predictedKg`, `baselineKg` (last week's total), `modelVersion`, `source` (`model`, `baseline` = fewer than 4 weeks, or `fallback`), `fallback` and `reason`. `null` when the user has no data.
  - `anomalies`: spikes. A category's latest week is a spike when it is **above the highest of the user's mean + 2 × standard deviation, 1.2 × mean and mean + 1 kg** of the previous weeks, with **at least 4 previous weeks** (`thresholdKg` is that bar). The monthly report only lists saved spikes that are above this bar. Each has `observedKg`, `expectedKg` (the mean), `stdKg`, `thresholdKg`, `changePct`, `mainActivity` and a one-sentence `explanation`.
  - `topContributors`: the top 3 activities this month with their kg and `percent` of the month's total.
  - `recommendations`: lower-emission alternatives, `estSavingKg = quantity × (old factor − new factor)` with the user's quantity of the last 30 days, ranked by saving (`rank` 1 = biggest). One tip per activity (its biggest saving). Alternatives: car or CNG → bus or metro, motorbike → bus, beef → chicken, fish or vegetable meals, fish → chicken or vegetable meals, chicken → vegetable meals. Electricity has one grid factor, so there is no lower-factor alternative for it. Plus `recommendationStats` (`open`, `completed`, `savedKg`).
  - `weeksOfData`, `enoughData` (`forecast`: 4 weeks, `anomalies`: 5 weeks) and `weekly` (the last 8 weeks, for charts).
- `GET /api/notifications?today=YYYY-MM-DD` → `{ notifications, count }`, built on the fly (no extra table): one per spike (`type: "anomaly"`), the monthly goal at ≥ 80% (`type: "goal"`, `level: "warning"`) or exceeded (`level: "exceeded"`), and the #1 tip (`type: "tip"`).
- `GET /api/dashboard` now also fills `forecast` (the same object) and `insights` (`weeksOfData`, `anomalyCount`, `latestAnomaly`, `topContributor`, `topTip`). If the insights fail, the dashboard still answers with `forecast: null, insights: null`.
- Results are saved per user: `forecasts` (one per user per target week; reused while the weekly totals don't change), `anomalies` (a history log, one document per spike) and `recommendations` (one per user per tip; completed tips keep their status for `PATCH /api/recommendations/:id`, Anika's Task 08).
- **The ML service** is called by `src/services/mlClient.js` at `ML_SERVICE_URL/forecast` (set it in `server/.env`, e.g. `http://localhost:8000`), with a timeout (`ML_TIMEOUT_MS`, default 8000). If it is not set, asleep or failing, the forecast is the baseline (last week) with `fallback: true` and a `reason` (`ML_NOT_CONFIGURED`, `ML_TIMEOUT`, `ML_ERROR`) instead of an error.
- `client/src/api/mock.js` answers `/insights`, `/notifications` and the dashboard fields with the same rules and shapes, worked out from the mock's sample activities. The mock has no ML model, so its forecast is the baseline (`source: "baseline"`, `modelVersion: "mock-last-week"`).

Indexes the models declare for the new collections. A normal server start creates them if they are missing (`createIndexes` only adds, it never drops or changes an index):
- `forecasts`: `{ user: 1, targetWeekStart: 1 }` unique: one forecast per user per week.
- `anomalies`: `{ user: 1, category: 1, weekStart: -1 }`: finds a user's latest spike in a category.
- `recommendations`: `{ user: 1, key: 1 }` unique: one tip per user per alternative.
- `recommendations`: `{ user: 1, status: 1, rank: 1 }`: lists a user's open tips in rank order.

Tests:
- `node scripts/task06/rulesCheck.js` (no server or database): the weekly totals, the spike rule and its explanation, the savings and ranking, and the ML client's fallback (not configured, timeout, error, bad answer).
- `node scripts/task06/insightsCheck.js [--ml http://localhost:8000]` with the server running: creates two `task06.<number>.spike/.steady@example.com` accounts. The spike account logs 7 weeks of steady activity plus a 200 km car trip today; the steady account logs the same amounts every week. It checks the alert and its numbers against a hand calculation, the ranked tips, the top contributors, the forecast (and that it equals the ML service's own answer), the dashboard fields, the goal notifications, that the steady account gets no spike, tip or notification, that neither account sees the other's data, and that deleting the car trip removes the spike.

Results on 25 Dec 2026, on a local test database: `rulesCheck` 33 passed; `insightsCheck` 46 passed with the ML service, and 45 passed (no direct ML comparison) with the ML service asleep (timeout), unreachable and not configured; 0 failed.

**Atlas (25 Dec 2026):** `insightsCheck` 46 passed, 0 failed against the real `coTrackAI` database, with the ML service. It used 2 new `task06.<number>.spike/.steady@example.com` accounts, which added 95 test records (2 users, 42 activities, 42 emission records, 4 monthly summaries, 1 goal, 2 forecasts, 1 anomaly, 1 recommendation); they are kept. A read-only fingerprint of all 10 collections before and after showed every existing record, index and validator unchanged. For that run the server was started with index creation turned off, so the Task 06 indexes listed below were not created yet.

## Security pass (Task 07)
The full ticked checklist, with how each point was checked, is in `docs/testing/SECURITY_CHECK.md`.

- **CORS** (`src/middleware/cors.js`): only `CLIENT_ORIGIN` (the Vercel URL on Render, `http://localhost:5173` by default) gets `Access-Control-Allow-Origin` with credentials and approved preflights. Every other origin gets no CORS headers.
- **Upper limits for activities** (`LIMITS` in `src/services/activities.js`; the client mock uses the same):
  - transport: 1000 km per trip and per day;
  - electricity: 3000 kWh per entry and per calendar month, with a bill of at most ৳100,000 and a rate of at most ৳50/kWh;
  - food: 10 meals per entry and 30 per day.

  Above a limit the server answers `400 VALIDATION` with `details` `{ field, rule: "max", max }` for one entry, or `{ field, rule: "total", period, max, used, unit }` for the day's or month's total. Saved activities are not changed.
- **Emission-record writes** (after a create or edit, and the delete) now filter by `userId` as well as by the activity id.
- **The ML service** refuses more than 2000 kg per category per week (`422`). The server then uses last week's total.
- **Test:** `node scripts/task07/securityCheck.js [--production] [--origin <CLIENT_ORIGIN>] [--skip-rate-limit]` with the server running. It checks 90 points: headers and CORS, errors without stack traces, the CSRF header, `401` on every data endpoint without a session, the cookie flags, validation and the limits, two accounts against each other on every endpoint, and the login rate limit. It creates 2 `task07.<number>.a/.b@example.com` accounts.
- **Results on 27 Dec 2026:** 90 passed, 0 failed, on a local test database (development mode, and production mode with the Vercel origin) and on Atlas. On Atlas, every existing record, index and validator was unchanged, apart from the insights of one account that was using the app at the same time. All indexes the models declare already exist in Atlas, including Task 06's and Task 08's.
