# 📋 Alfi's task list

> **Alfi:** when Anika says go, open Claude Code and say **"Do my next task."** Claude finds the next one, does the work with you, and opens the pull request. One task at a time, in order.
>
> **Claude:** follow `docs/tasks/HOW_CLAUDE_RUNS_A_TASK.md`. Each task below has a unique **Branch**, which is how you tell whether it's done (its PR is merged).

**Alfi's role:** backend (Express + MongoDB Atlas), the ML model, and security. Alfi owns the **Transport, Electricity, Food** and **Activity History** pages.

| # | Task | Difficulty | Needs |
|---|---|---|---|
| 00 | Upload my latest backend to `server/` | Easy | – |
| 01 | Move activity pages into `client/` | Easy | 00 |
| 02 | Real emission factors in the database | Medium | – |
| 03 | MongoDB Atlas setup + real test of the working endpoints | Medium | 02 |
| 04 | Monthly goal API | Medium | 03 |
| 05 | ML service + forecast model vs baseline | Hard | Anika 04 |
| 06 | Insights + notifications API | Hard | 04, 05 |
| 07 | Security pass + two-account test | Hard | Anika 08 |
| 08 | API and ML documentation | Medium | 07 |

---

### Task 00: Upload my latest backend to `server/`
- **Branch:** `feat/alfi-backend-upload`
- **Why:** Alfi already built part of the backend (Express + MongoDB) on his laptop. This puts his **latest** version on GitHub so the team can see what is done and plan the rest from there.
- **Make:**
  - Ask Alfi where his latest backend folder is on his laptop (it may be newer than `Alfi/backend/` on GitHub). Copy it into the repo's `server/` folder and delete `server/.gitkeep`. **Never** copy `node_modules/` or any `.env` file.
  - **Secret check:** search the copied files for passwords, keys or connection strings written into the code (e.g. `mongodb+srv://`, `apiKey`, `secret`). Move any you find into `.env` (not committed) and read them with `process.env`. Make `server/.env.example` with every variable name and **empty** values.
  - Make sure it starts: `cd server`, `npm install`, then the start script. Alfi puts his real values in `server/.env` **himself**.
  - `server/README.md`: how to run it, plus a **status table** of every endpoint: path, what it does, and **Works / Partly / Not started**. Also list which of the 10 tables exist as models. This table is what Anika plans the next tasks from.
  - Leave the `Alfi/` folder alone (Task 01 removes it) and don't change any other code.
- **Done when:** `server/` is in the PR, `git diff` shows no secrets, the server starts on Alfi's laptop, and the status table is filled in.
- **After this task:** do Task 01 next.

### Task 01: Move activity pages into `client/`
- **Branch:** `feat/alfi-activity-pages`
- **Detailed file:** `docs/tasks/ALFI_TASK_01.md` (follow it exactly)

### Task 02: Real emission factors in the database
- **Branch:** `feat/real-emission-factors`
- **Make:**
  - `server/src/services/factors.js`: replace the placeholder `DEFAULT_FACTORS` with the values from Asma's `docs/data/emission_factors_bd.json` (same 13 subtypes). Keep the existing shape, map `subtype` → `activity` and `kg_co2e_per_unit` → `value`, and save `source`, `year` and `estimate`. Use version `v2`, and mark the old `v1-draft` factors inactive when seeding, so `getActiveFactor` picks the new ones.
  - Add `estimate` to the `EmissionFactor` model if it's missing.
  - `client/src/api/mock.js`: set `FACTORS` to the same numbers and sources, so the fake API and the real server agree.
  - Explain to Alfi why bus is now 0.102 instead of 0.03 (a real source instead of a guess).
- **Done when:** `npm run seed:factors` loads 13 v2 factors, the Emission factors page shows the new values with the mock on, and `cd client && npm run build && npm run lint` pass.

### Task 03: MongoDB Atlas setup + real test of the working endpoints
- **Branch:** `test/backend-atlas-check`
- **Needs:** 02
- **Make:**
  - If it doesn't exist yet: guide Alfi click by click to make a free **M0** cluster on MongoDB Atlas (database `coTrackAI`), a database user, Network Access `0.0.0.0/0` (needed for Render later), and invite the team (Project → Access Manager). Alfi pastes the connection string into `server/.env` **himself**.
  - `npm run check:db`, then `npm run seed:factors`.
  - Run the app with `VITE_USE_MOCK=false` in `client/.env`. Test, with Alfi clicking, every endpoint marked **Works** in `server/README.md`:
    - register, log in, log out, reload while logged in
    - profile save
    - add, edit and delete an activity on Transport, Electricity and Food
    - history (daily and monthly), the Dashboard, demo data
  - Also test with a **second account**: it must not see the first account's activities.
  - Fix any bug in `server/`, and fix the old `backend/.env` / `frontend/dist` names in messages and comments.
  - In `server/README.md`, change "Works" to **"Tested with Atlas ✓"** for each endpoint that passed.
- **Done when:** every Works endpoint passes with a real Atlas database, and the second account sees only its own data.

### Task 04: Monthly goal API
- **Branch:** `feat/goal-api`
- **Needs:** 03
- **Make:**
  - `server/src/models/MonthlyGoal.js` (collection `monthly_goals`): `user`, `month` (YYYY-MM), `goalType` (`percent` / `kg_cap`), `goalValue`, `baselineKg`. One goal per user per month.
  - `GET /api/goals/current` and `PUT /api/goals/current`, with validation (percent 1–100, kg cap > 0). Follow the existing pattern: a route in `src/routes/`, logic in `src/services/`, checks in `src/utils/validate.js`, errors from `src/utils/http.js`.
  - `/api/dashboard`: fill `goal` (target kg, used kg, % used) instead of `null`.
  - Add both goal endpoints to `client/src/api/mock.js`, with the same shape.
  - Every query filters by `req.user._id`.
- **Done when:** with the mock off, a saved goal appears in the Dashboard goal progress, and the same works with the mock on.

### Task 05: ML service + forecast model vs baseline
- **Branch:** `feat/ml-forecast`
- **Needs:** Anika's Task 04 (the synthetic dataset)
- **Make:**
  - `ml-service/`: a FastAPI app with `GET /health` and `POST /forecast`, which returns `{ predicted_kg, baseline_kg, model_version }`.
  - `ml-service/train.py`:
    - features: the previous 1–4 weeks' totals, category totals, week of year
    - a **time-based split, no shuffling**
    - baseline = last week's total
    - a `RandomForestRegressor`
    - prints **MAE, RMSE, R²** for both the model and the baseline
    - saves the model with `joblib`
  - `requirements.txt`, and `docs/ml/model_results.md` with the real numbers, **even if the model loses**.
  - Deploy to Render, click by click: Root `ml-service`, Start `uvicorn main:app --host 0.0.0.0 --port $PORT`.
- **Done when:** `/forecast` answers both locally and on Render, and the results table is committed.

### Task 06: Insights + notifications API
- **Branch:** `feat/insights-api`
- **Needs:** 04 and 05
- **Make:**
  - Models: `Forecast.js`, `Anomaly.js`, `Recommendation.js` (collections `forecasts`, `anomalies`, `recommendations`), each with `user`.
  - `server/src/services/mlClient.js`: calls `ML_SERVICE_URL/forecast` with a timeout. If the service is asleep or fails, it returns the **baseline** (last week) plus a flag instead of crashing. Add `ML_SERVICE_URL` to `.env.example`.
  - Spike rule: a category's latest week counts as a spike if it's above that user's mean + 2 × standard deviation, with at least 4 weeks of data. Each spike gets a one-sentence explanation.
  - Top 3 contributors this month, with % of total.
  - Recommendations: lower-factor alternatives, with `saving = quantity × (old − new factor)`, ranked by saving.
  - `GET /api/insights` returns all of that in one response.
  - `GET /api/notifications` is built on the fly from spikes, goal ≥ 80% or exceeded, and the #1 tip.
  - `/api/dashboard`: fill `forecast` and the insights preview.
  - Add `/insights` and `/notifications` to `mock.js`, using the same sample data the preview pages show today.
- **Done when:** a test user with a deliberate spike gets a correct alert and sensible ranked tips, with the mock on and off.

### Task 07: Security pass + two-account test
- **Branch:** `fix/security-pass`
- **Needs:** Anika's Task 08 (all endpoints exist)
- **Make:**
  - Check every point:
    - `MONGODB_URI` and `JWT_SECRET` are only in `server/.env` and on Render
    - every query filters by `req.user._id`
    - inputs are validated
    - error responses contain no stack traces
    - the cookie is httpOnly, and Secure in production
    - CORS allows only the Vercel URL
    - login is rate-limited
  - Test with **two accounts**: A must never see or change B's data through any endpoint.
  - **Follow-ups from Anika's review of PR #33:**
    - **Upper limits on inputs.** `ml-service` `POST /forecast` accepts unrealistic values (100000 kg per category answered 300000): add a sensible maximum (e.g. 1000 kg per category per week) and return 422 above it, with a test. Do the same for activity quantities on the server (someone saved about 12,400 kg of electricity in one month); pick limits that a real Bangladeshi household could not exceed, and keep the client mock in step.
    - **Test accounts in Atlas.** List every test account in the shared database (`task06.*`, `task06-*`, other `@example.com` emails). Ask Alfi which to keep, then remove the rest together with their activities, emission records, summaries, goals, forecasts, anomalies and recommendations. Note in `SECURITY_CHECK.md` which test accounts remain and why.
    - **Issue #30** (History page scrolls sideways at 375 px): add `relative` to the History table wrapper, then close the issue in the PR (`Closes #30`). Low priority, the team is laptop-first.
  - Fix what fails, then write `docs/testing/SECURITY_CHECK.md` as a ticked checklist.
- **Done when:** the whole checklist is ticked, the three follow-ups above are done, and every fix is in the PR.

### Task 08: API and ML documentation
- **Branch:** `docs/api-and-model`
- **Needs:** 07
- **Make:**
  - `docs/API.md`: every endpoint, with an example request and response.
  - `docs/ml/MODEL.md`: data, features, split, baseline, metrics, and honest limitations.
  - Draft text for the final report's Backend, Database and ML sections.
- **Done when:** Alfi can explain every endpoint and the model results without notes (Claude quizzes him).
