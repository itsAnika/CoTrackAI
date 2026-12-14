# coTrack AI

AI-powered personal carbon intelligence and sustainability platform, localised for Bangladesh.

| Part | Stack | Folder |
|---|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router | `frontend/` |
| Backend API | Node.js, Express, Mongoose | `backend/` |
| Database | MongoDB Atlas — database `coTrackAI` | — |

## Phase status (first 25%)

**Working:** registration and login (any non-empty password; SHA-256 + bcrypt hashing, JWT session in an httpOnly cookie), protected routes, persistent sessions,
user profile (name and email loaded from MongoDB, editable profile details), adding transport / electricity / food activities,
automatic emission calculation from the emission factor library, dashboard totals, breakdown and weekly trend,
activity history (daily and monthly views, edit, delete), the emission factor library page, day/night themes and English/বাংলা.

**UI only (later phases):** Monthly goal, Forecast, Anomalies, AI insights, Recommendations, What-If simulator, Monthly report.
These screens show the design's sample figures and a notice that the feature is not active yet.

## Setup

1. **Backend environment.** Create `backend/.env` (see `backend/.env.example`):
   - `MONGODB_URI`: Atlas connection string for a *database user* (Atlas → Security → Database Access).
   - `JWT_SECRET`: a long random string (at least 32 characters).

   In Atlas → Security → Network Access, allow your IP address.
2. **Install:**
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
3. **Check the database connection.** This prints only yes/no findings, never secrets:
   ```bash
   npm install          # once, at the project root
   npm run check:db
   ```
4. **Run everything with one command.** The API runs on http://localhost:5000 and the app on http://localhost:5173:
   ```bash
   npm run dev
   ```
   The app needs the API running. If you start only `frontend`, you get "server is not running".
   The API restarts automatically when `backend/.env` changes.
   If MongoDB is unreachable, the API stays up, logs the reason (for example, Atlas rejecting the credentials), retries every 15 s and answers `503 DB_UNAVAILABLE`.
   On first start the API checks the 10 collections and seeds missing default emission factors into `emission_factors`.

**Production:** run `npm run build` in `frontend/`, then `NODE_ENV=production npm start` in `backend/`. The API then serves the built app from the same origin.

## Security notes

- Secrets live only in `backend/.env`, which is git-ignored (see the root `.gitignore`). No secret is sent to the frontend.
- Passwords: any non-empty password is accepted as typed. It is reduced with SHA-256 (so no 72-byte bcrypt truncation) and hashed with bcrypt (cost 12). The session is a signed JWT in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production).
- Login and registration are rate-limited. State-changing requests require an app header, which guards against CSRF.
- Every activity query is scoped to the signed-in user.

## MongoDB collections

| Collection | Used in this phase | Purpose |
|---|---|---|
| `users` | ✔ | account, hashed password, profile (division, household size, transport modes) |
| `activities` | ✔ | recorded transport / electricity / food entries |
| `emission_factors` | ✔ | factor library used by the calculation engine (seeded with the design's draft v1 values) |
| `emission_records` | ✔ | one calculated kg CO₂e result per activity, with a snapshot of the factor used |
| `carbon_summaries` | ✔ | per-user monthly totals, recalculated whenever activities change |
| `monthly_goals`, `forecasts`, `anomalies`, `recommendations`, `simulation_runs` | — | reserved for later phases (not read or written yet) |
