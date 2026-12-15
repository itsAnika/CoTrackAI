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
- Some messages and comments still say `backend/.env` and `frontend/dist` (the old folder names). They mean `server/.env` and `client/dist`. The code itself reads `.env` from the `server/` folder, so it works.

## Endpoint status
"Works" means the code is complete and matches what the frontend's fake API (`client/src/api/mock.js`) returns. It was checked to start; the database calls still need a test with a real Atlas database.

| Method | Path | What it does | Status |
|---|---|---|---|
| GET | `/api/health` | Is the server up, is the database connected | Works |
| POST | `/api/auth/register` | Create an account (bcrypt-hashed password), start a session | Works |
| POST | `/api/auth/login` | Check email and password, start a session (rate-limited) | Works |
| POST | `/api/auth/logout` | End the session (clears the cookie) | Works |
| GET | `/api/auth/me` | The signed-in user (restores the session on reload) | Works |
| GET | `/api/profile` | The signed-in user's name, email and profile | Works |
| PUT | `/api/profile` | Update name, email, division, household size, transport modes | Works |
| GET | `/api/factors` | The emission factor list | Works |
| GET | `/api/activities` | The user's activities, newest first, with a 30-day total | Works |
| POST | `/api/activities` | Add an activity; kg CO₂e is calculated automatically | Works |
| GET | `/api/activities/:id` | One of the user's activities | Works |
| PUT | `/api/activities/:id` | Edit an activity; kg CO₂e is recalculated | Works |
| DELETE | `/api/activities/:id` | Delete an activity | Works |
| GET | `/api/activities/monthly` | Month-by-month totals (History "Monthly" view) | Works |
| POST | `/api/activities/demo` | Replace the user's data with demo data | Works |
| GET | `/api/dashboard` | Totals, category breakdown, weekly trend, recent activity | Partly (goal, forecast and AI insights are returned empty) |
| GET/PUT | `/api/goals/current` | Monthly reduction goal | Not started |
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
| `monthly_goals` | none | Not started |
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
- `scripts/`: database check and factor seeding
