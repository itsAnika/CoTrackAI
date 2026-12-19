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
| GET | `/api/dashboard` | Totals, category breakdown, weekly trend, recent activity | Tested with Atlas ✓ for totals, breakdown, weekly trend, recent activity and `goal` (Task 04). Forecast and AI insights are still returned empty (later tasks) |
| GET/PUT | `/api/goals/current` | This month's reduction goal with progress (see "Monthly goal" below) | Tested with Atlas ✓ |
| GET | `/api/insights` | Spikes, top contributors, recommendations | Not started |
| GET | `/api/notifications` | Alerts from spikes, goal progress, top tip | Not started |
| POST | ML forecast (separate `ml-service/`) | Next-week prediction vs baseline | Not started |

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
| `forecasts` | none | Not started |
| `anomalies` | none | Not started |
| `recommendations` | none | Not started |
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
