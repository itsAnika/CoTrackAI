# 📋 Alfi's task list

> **Alfi:** when Anika says go, open Claude Code and say **"Do my next task."** Claude finds the next one, does the work with you, and opens the pull request. One task at a time, in order.
>
> **Claude:** follow `docs/tasks/HOW_CLAUDE_RUNS_A_TASK.md`. Each task below has a unique **Branch**, which is how you tell whether it's done (its PR is merged).

**Alfi's role:** backend (Express + database), the ML model, and security. Alfi owns the **Transport, Electricity, Food** and **Activity History** pages.

| # | Task | Difficulty | Needs |
|---|---|---|---|
| 00 | Upload my latest backend to `server/` | Easy | – |
| 01 | Move activity pages into `client/` | Easy | 00 |
| ⏸️ | **Tasks 02–10 are ON HOLD** until Anika re-plans them from what Task 00 shows | | |
| 02 | Supabase project + database tables | Medium | – |
| 03 | Express server skeleton | Medium | 02 |
| 04 | Login, register and profile API | Hard | 03 |
| 05 | Emission factors + activities API | Hard | 04 |
| 06 | Dashboard + monthly goal API | Medium | 05 |
| 07 | ML service + forecast model vs baseline | Hard | Anika 04 |
| 08 | Insights + notifications API | Hard | 06, 07 |
| 09 | Security pass + two-account test | Hard | Anika 08 |
| 10 | API and ML documentation | Medium | 09 |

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
- **After this task:** do Task 01 next. Then **stop**: tasks 02–10 are on hold until Anika updates this list.

### Task 01: Move activity pages into `client/`
- **Branch:** `feat/alfi-activity-pages`
- **Detailed file:** `docs/tasks/ALFI_TASK_01.md` (follow it exactly)

> ⏸️ **ON HOLD: Tasks 02–10 below will be re-planned by Anika from the status table in Task 00. Claude: do not start any of them; say "Waiting for Anika's new plan."**

### Task 02: Supabase project + database tables
- **Branch:** `chore/supabase-schema`
- **Make:**
  - Click by click with Alfi: create a free Supabase project named `coTrackAI` (region Singapore, the closest to Bangladesh), then invite the team (Project Settings → Team).
  - `server/db/schema.sql`: the 10 tables from Playbook §4 (`users`, `activities`, `emission_factors`, `emission_records`, `carbon_summaries`, `monthly_goals`, `forecasts`, `anomalies`, `recommendations`, `simulation_runs`), with primary keys, `user_id` foreign keys to `users.id`, and short comments.
  - Alfi pastes the file into Supabase **SQL Editor → Run**.
  - `server/db/README.md`: one line per table.
- **Done when:** all 10 tables show in the Supabase **Table Editor**.

### Task 03: Express server skeleton
- **Branch:** `chore/setup-server`
- **Needs:** 02
- **Make:** `server/` containing:
  - `package.json` with `dev` and `start` scripts
  - `src/index.js`: Express with a JSON body parser, on port 5000 (matches the Vite proxy)
  - `GET /api/health → { ok: true }`
  - a Supabase client that uses the **service-role key** from `.env`
  - a central error handler that returns `{ error: { code, details } }` (the shape `client/src/api/client.js` reads)
  - `.env.example` and `server/README.md`

  Alfi pastes the real keys into `server/.env` **himself**.
- **Done when:** `npm run dev` in `server/` starts, and http://localhost:5000/api/health shows `{"ok":true}`.

### Task 04: Login, register and profile API
- **Branch:** `feat/auth-api`
- **Needs:** 03
- **Make:** the endpoints `mock.js` already fakes: `POST /api/auth/register`, `/auth/login`, `/auth/logout`, `GET /api/auth/me`, and `GET`/`PUT /api/profile`.
  - Login and register use Supabase Auth (`signUp`, `signInWithPassword`); register also creates the `users` row.
  - The session lives in an **httpOnly cookie**.
  - Non-GET requests must have the `X-Requested-With` header.
  - `requireAuth` sets `req.user`. **Every query filters by `req.user.id`.**
  - Response shapes and error codes match `mock.js`.
- **Done when:** with `VITE_USE_MOCK=false` in `client/.env`, Alfi can register, log in, log out and save the Profile page.

### Task 05: Emission factors + activities API
- **Branch:** `feat/activities-api`
- **Needs:** 04
- **Make:**
  - Seed `emission_factors` from Asma's `docs/data/emission_factors_bd.json` if her Task 02 is merged; otherwise use the placeholder values in `mock.js` and say so in the PR.
  - `GET /api/factors`.
  - `server/src/services/carbon.js`: **one** function that finds the factor, checks the units match, and returns `quantity × factor`, rounded to 2 decimals.
  - Activities CRUD exactly as in `mock.js`: `GET`/`POST /activities`, `GET`/`PUT`/`DELETE /activities/:id` (`PUT` recalculates), `/activities/monthly`, `/activities/demo`.
  - The same validation as `mock.js`: no future dates, quantity greater than 0.
  - A tiny `node --test` for `carbon.js`.
- **Done when:** with the mock off, a 12 km bus trip shows the right kg CO₂e in Activity History, edit and delete work, and a second account can't see it.

### Task 06: Dashboard + monthly goal API
- **Branch:** `feat/dashboard-api`
- **Needs:** 05
- **Make:**
  - `GET /api/dashboard` with the same shape as `mock.js`: totals, category breakdown, weekly trend, goal progress.
  - `GET`/`PUT /api/goals/current`: a % reduction **or** a kg cap, saved in `monthly_goals`.
  - Add the goal endpoints to `mock.js` as well.
- **Done when:** with the mock off, the Dashboard shows real numbers, and a saved goal shows in goal progress.

### Task 07: ML service + forecast model vs baseline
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

### Task 08: Insights + notifications API
- **Branch:** `feat/insights-api`
- **Needs:** 06 and 07
- **Make:**
  - `server/src/services/mlClient.js`: calls the ML service with a timeout. If the service is asleep or fails, it returns the **baseline** plus a flag instead of crashing.
  - Spike rule: a category's latest week counts as a spike if it's above that user's mean + 2 × standard deviation, with at least 4 weeks of data. Each spike gets a one-sentence explanation.
  - Top 3 contributors.
  - Recommendations: lower-factor alternatives, with `saving = quantity × (old − new factor)`, ranked by saving.
  - `GET /api/insights` returns all of that in one response.
  - `GET /api/notifications` is built on the fly from spikes, goal ≥ 80% or exceeded, and the #1 tip.
  - Add both endpoints to `mock.js`.
- **Done when:** a test user with a deliberate spike gets a correct alert and sensible ranked tips.

### Task 09: Security pass + two-account test
- **Branch:** `fix/security-pass`
- **Needs:** Anika's Task 08 (all endpoints exist)
- **Make:**
  - Check every point:
    - the service-role key is only in `server/.env` and on Render
    - every query filters by user
    - inputs are validated
    - error responses contain no stack traces
    - CORS allows only the Vercel URL
  - Test with **two accounts**: A must never see or change B's data through any endpoint.
  - Fix what fails, then write `docs/testing/SECURITY_CHECK.md` as a ticked checklist.
- **Done when:** the whole checklist is ticked and every fix is in the PR.

### Task 10: API and ML documentation
- **Branch:** `docs/api-and-model`
- **Needs:** 09
- **Make:**
  - `docs/API.md`: every endpoint, with an example request and response.
  - `docs/ml/MODEL.md`: data, features, split, baseline, metrics, and honest limitations.
  - Draft text for the final report's Backend, Database and ML sections.
- **Done when:** Alfi can explain every endpoint and the model results without notes (Claude quizzes him).
