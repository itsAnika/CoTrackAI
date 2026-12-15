# ⚙️ Alfi's Guide: Backend APIs, Database & ML Service Integration

> **Stack update:** the database is **MongoDB Atlas** (not Supabase), with login done in Express (bcrypt + JWT cookie). Where this guide says Supabase, read MongoDB. Your task list in `docs/tasks/` is always the current plan.

> **Your role in one line:** you build the engine. Every number the user sees is stored, calculated or predicted by code you own.
>
> 📎 Shared reference: [00_TEAM_PLAYBOOK.md](00_TEAM_PLAYBOOK.md) (stack, tables, API contract, formula, ML plan, Git, Claude Code).
> 📝 This guide is a living document. Adjust it with a `docs/` PR when reality changes.

---

## 1. Role Overview & Why Your Work Matters

### What you own

| Area | What that means |
|---|---|
| **Supabase** | Create the `coTrackAI` project, the 10 tables, keep the schema SQL in Git, invite the team |
| **Express API** (`server/`) | Every route in the [API contract](00_TEAM_PLAYBOOK.md#5-api-contract), the auth middleware, input validation, the standard error shape |
| **Carbon calculation service** | The single function that turns an activity into kg CO₂e using `emission_factors` |
| **ML service** (`ml-service/`) | FastAPI app, weekly features, Random Forest vs. last-week baseline, MAE/RMSE/R² |
| **Insights logic** | Anomaly rule, top contributors, recommendation ranking, simulator maths |
| **Your frontend pages** | Transport, Electricity, Food, Activity History (see the table below) |
| **Deployment** | `server/` and `ml-service/` on Render; Supabase connected; env vars set |
| **Reviewer & mentor** | You review Asma's and Rajani's backend/data PRs and help them hit endpoints with Postman |

### 🖥️ Your frontend pages

You build both sides of activity tracking: the API **and** the pages that call it. Nobody understands that feature end-to-end better than you will.

| Page | Route | Week | What it shows |
|---|---|---|---|
| **Transport** | `/activities/transport` | 3 | Mode dropdown (from `emission_factors`), distance in km, date, live kg CO₂e preview, Save |
| **Electricity** | `/activities/electricity` | 3 | kWh used, date or billing month, live preview, Save |
| **Food** | `/activities/food` | 3 | Food category dropdown, number of meals, date, live preview, Save |
| **Activity History** | `/activities` | 4 | List of all activities with kg CO₂e, filters (category, date range), edit (opens the matching page in edit mode) and delete |

Build them from Anika's shared components (`FormCard`, `NumberInput`, `DateInput`, `KgPreview`). The three category pages are almost the same page with different fields. Build Transport first, then copy the pattern. Full page split: [Playbook §12](00_TEAM_PLAYBOOK.md#12-frontend-pages-who-builds-what).

### Why it matters
If the calculation is wrong, every chart is wrong. If auth is weak, any user can read anyone else's data. Your work is what makes the app **correct** and **trustworthy**, and it's where most viva questions about "how does it actually work?" will land.

### Your growth path
You'll go from "I can write a route" to "I designed a 3-service system and deployed it." The rotation spirit still applies: by Week 6 Anika should be able to explain your routes, and Asma and Rajani should each have merged at least one small backend or ML change with your help. **Don't become the only person who understands the backend.** That's a team risk *and* a viva risk.

> 💪 **Your strengths:** hardworking and technical. Use them to keep things *simple*. The best student backend is boring, consistent and well-tested, not clever.

---

## 2. Step-by-Step Local Setup & Tools Checklist

### 2.1 Install the tools (Week 1, Day 1)

- [ ] **VS Code**, **Git** (set `user.name` / `user.email`), **Node.js LTS**: see links in [Anika's guide §2.1](01_ANIKA_GUIDE.md#21-install-the-tools-week-1-day-1)
- [ ] **Python 3.12**: <https://www.python.org/downloads/>. ✅ Tick **"Add python.exe to PATH"** in the installer. Check:
  ```bash
  python --version
  pip --version
  ```
- [ ] **VS Code extensions:** Claude Code, Python (Microsoft), Pylance, Thunder Client, GitLens, Prettier, **Jupyter** (for notebooks)
- [ ] **Postman** desktop app (or use Thunder Client)
- [ ] **Accounts:** GitHub (+ Student Pack), Claude Pro, **Supabase**, **Render** (sign in with GitHub), Google (for Colab)

### 2.2 Clone the repo

```bash
git clone https://github.com/itsAnika/CoTrackAI.git
cd CoTrackAI
code .
```

- [ ] Send your GitHub username to **Anika** (repo owner) and accept the collaborator invite

### 2.3 Create the Supabase project (`chore/setup-supabase`)

1. [ ] supabase.com → **New project** → name `coTrackAI` → region **Southeast Asia (Singapore)** (closest to Bangladesh) → save the database password in a password manager.
2. [ ] **Authentication → Sign In / Providers → Email**: for development, turn **off** "Confirm email" so test accounts work instantly. Note in the report that production would turn it back on.
3. [ ] **Project Settings → API**: copy `Project URL`, `anon` key, `service_role` key into your local `server/.env` (**never** commit it).
4. [ ] **Organization → Team**: invite the other three as members.
5. [ ] Create the 10 tables from [Playbook §4](00_TEAM_PLAYBOOK.md#4-data-model-the-10-supabase-tables) using the **SQL Editor**, and save the same SQL in `server/db/schema.sql` so the schema lives in Git.
6. [ ] Ask Claude to help you draft the SQL, then **read every line**:
   > *"Using the table list in @docs/00_TEAM_PLAYBOOK.md §4, draft Postgres CREATE TABLE statements for Supabase. users.id must reference auth.users(id). Add sensible NOT NULL, CHECK and ON DELETE CASCADE rules. Explain each constraint. Don't create any other files."*

### 2.4 Create the Express server (`chore/setup-server`)

```bash
git checkout -b chore/setup-server
cd server
npm init -y
npm install express cors dotenv @supabase/supabase-js
npm install --save-dev nodemon
```

- [ ] Add scripts in `package.json`: `"dev": "nodemon src/index.js"`, `"start": "node src/index.js"`
- [ ] Create `server/.env.example` with the variable names from [Playbook §3](00_TEAM_PLAYBOOK.md#environment-variables-names-agreed-now-values-shared-privately)
- [ ] First route: `GET /api/health` → `{ "status": "ok" }`. Run `npm run dev` and open <http://localhost:5000/api/health>

Suggested layout:
```
server/src/
├── index.js            # app setup, cors, json, mount routes
├── config/supabase.js  # creates the Supabase client(s)
├── middleware/         # requireAuth.js, errorHandler.js
├── routes/             # auth.js, users.js, activities.js, emissions.js, insights.js, simulations.js, reports.js
├── services/           # carbon.js (THE formula), summary.js, insights.js, mlClient.js
└── db/schema.sql       # the SQL you ran in Supabase
```

### 2.5 Create the ML service (`chore/setup-ml-service`)

```bash
cd ml-service
python -m venv venv
venv\Scripts\activate              # Windows (Git Bash: source venv/Scripts/activate)
pip install fastapi uvicorn scikit-learn pandas joblib
pip freeze > requirements.txt
```

- [ ] `GET /health` → `{"status": "ok"}`; run with `uvicorn main:app --reload --port 8000`
- [ ] Open <http://localhost:8000/docs>. FastAPI gives you a free test page.
- [ ] Put experiments in `ml-service/notebooks/` (or Colab), and only move **working** code into the app

### 2.6 Branch & Pull Request routine
Branch names like `feat/activity-crud`, `feat/carbon-service`, `fix/summary-week-boundary`, `chore/render-deploy`. Never `week2`. Steps and template: [Playbook §8](00_TEAM_PLAYBOOK.md#8-git--pull-request-workflow).

---

## 3. Your 8-Week Roadmap (Week-by-Week Action Plan)

> ⭐ = must finish this week (MVP). ➕ = nice to have.

### Week 1: Planning & Setup
- [ ] ⭐ Accept Anika's repo invite and clone (§2.2)
- [ ] ⭐ Supabase project + 10 tables + `schema.sql` (§2.3)
- [ ] ⭐ Express skeleton with `/api/health` (§2.4)
- [ ] ⭐ ML service skeleton with `/health` (§2.5)
- [ ] ⭐ Agree the **API request/response formats** with Anika; update Playbook §5 if anything changes
- [ ] **Pair with Asma (Wed):** turn her emission-factor research into the `emission_factors` columns
- [ ] Review Rajani's ER diagram against your SQL. They must match.
- [ ] 📚 Learn: REST basics, HTTP status codes, Postgres primary/foreign keys

**Deliverable:** all three parts start locally; schema in Git; ER diagram matches.

### Week 2: Authentication + first deploy
- [ ] ⭐ `POST /api/auth/register`: validate name/email/password (min 8 chars) → `supabase.auth.signUp` → insert a `users` row → return `{token, user}`
- [ ] ⭐ `POST /api/auth/login`: `signInWithPassword` → return `{token, user}`; wrong password → **401** with the standard error shape
- [ ] ⭐ `requireAuth` middleware: reads `Authorization: Bearer <token>`, verifies with `supabase.auth.getUser(token)`, sets `req.user`
- [ ] ⭐ `GET` / `PUT /api/users/profile` and `GET` / `PUT /api/goals/current`
- [ ] ⭐ Central `errorHandler` so every error uses `{ error: { message, field } }`
- [ ] ⭐ **Deploy `server/` to Render** (New → Web Service → repo → Root Directory `server` → Build `npm install` → Start `npm start` → add env vars). Set `CLIENT_ORIGIN` to the Vercel URL.
- [ ] ⭐ **Deploy `ml-service/` to Render** (Root `ml-service` → Build `pip install -r requirements.txt` → Start `uvicorn main:app --host 0.0.0.0 --port $PORT`)
- [ ] **Pair with Rajani (Wed):** walk through each auth endpoint in Postman while she writes the QA checklist
- [ ] 📚 Learn: what's inside a JWT (paste one into <https://jwt.io>), CORS, why the service-role key must stay on the server

> 💡 **Claude prompt:** *"Plan the Express auth flow for @server using Supabase Auth (signUp, signInWithPassword, getUser). The client must only receive the access token. Follow the API paths and error shape in @docs/00_TEAM_PLAYBOOK.md. List files first; no code until I approve."*

**Deliverable:** register/login/profile/goal work from the deployed frontend to the deployed backend.

### Week 3: Activities & carbon calculation (API + 3 pages)

> ⏱️ **Your busiest week.** Do the API on **Mon–Tue**, then the pages on **Wed–Sat**, with Anika pairing on Wednesday. If you fall behind, ship Transport this week and Electricity/Food early next week. Say so on Monday; don't silently overrun.

**Backend (Mon–Tue)**
- [ ] ⭐ Seed `emission_factors` from Asma's `docs/data/emission_factors_bd.json` (a small seed script or a SQL insert, kept in Git)
- [ ] ⭐ `GET /api/emission-factors` (used to fill the form dropdowns)
- [ ] ⭐ `services/carbon.js`: **one** function: look up factor by `category` + `subtype` → check units match → `quantity × factor` → round to 2 decimals. Reject unknown subtype or negative quantity with **400**.
- [ ] ⭐ Activity CRUD: `POST`, `GET` (with `from`, `to`, `category` filters), `GET /:id`, `PUT /:id` (recalculate!), `DELETE /:id`. **Every query filters by `req.user.id`.**
- [ ] ⭐ `GET /api/emissions/summary?period=week|month`: total, per-category totals, trend points, and goal progress

**Frontend (Wed–Sat)**
- [ ] ⭐ **Transport page:** mode dropdown filled from `GET /api/emission-factors?category=transport`, distance (km > 0), date (not in the future), live *"≈ X kg CO₂e"* preview, Save → `POST /api/activities` → success message
- [ ] ⭐ **Electricity page:** kWh (> 0), date/billing month, preview, Save
- [ ] ⭐ **Food page:** food category dropdown, number of meals (> 0), date, preview, Save
- [ ] ⭐ Each page also works in **edit mode** (`/activities/transport?id=...` loads the activity and saves with `PUT`); you'll use this from Activity History next week
- [ ] ⭐ **Pair with Anika (Wed):** she helps you with the page layout and shared components; you walk her through the `POST /api/activities` route line by line
- [ ] Review Rajani's calculation test cases; make sure your function passes every one
- [ ] ➕ A tiny automated test for `carbon.js` (Node's built-in `node --test` is enough)
- [ ] 📚 Learn: SQL `GROUP BY` / `SUM`, date ranges, why you never trust input from the client

**Deliverable:** "12 km by bus" entered on the Transport page is stored with the correct kg CO₂e; another user can't see or delete it (test it!).

### Week 4: Activity History, dashboard data & first ML model ⭐ MVP milestone
- [ ] ⭐ **Activity History page:** list grouped by date with category icon, quantity + unit, **kg CO₂e**; filters for category + date range (`GET /api/activities?category=&from=&to=`); **Edit** opens the matching Transport/Electricity/Food page in edit mode; **Delete** asks *"Are you sure?"*; empty state via Rajani's `EmptyState`
- [ ] ⭐ Weekly snapshots: write the logic that fills `carbon_summaries` (one row per user per week). It can run whenever the summary is requested.
- [ ] ⭐ Make sure `/api/emissions/summary` gives Anika exactly the shape her charts need (agree it on Monday)
- [ ] ⭐ **Pair with Asma (Wed):** load her synthetic weekly CSV into a Colab notebook:
  - [ ] Features: previous 1–4 weeks' totals, category totals, week-of-year, household size
  - [ ] Time-based split (first ~80% of weeks train, last ~20% test). **No shuffling.**
  - [ ] Baseline: `prediction = last week's total`
  - [ ] Train `RandomForestRegressor`; compute **MAE, RMSE, R²** for both model and baseline
  - [ ] Save the results table in `docs/ml/model_results.md` (copy-paste the numbers, even if the model loses)
- [ ] ⭐ Save the trained model with `joblib` and load it in the FastAPI app; `POST /forecast` returns `{predicted_kg, baseline_kg, model_version}`
- [ ] ⭐ Check the whole MVP (auth + activities + dashboard) works on the **deployed** URLs
- [ ] 📚 Learn: what overfitting is, what a train/test split is, what each metric means in plain words

**Deliverable:** dashboard works live; forecast endpoint returns a number; results table committed.

### Week 5: AI Insights & anomaly detection
- [ ] ⭐ `services/mlClient.js`: calls `ML_SERVICE_URL/forecast` with a timeout. If the ML service is asleep or fails, return the **baseline** and a flag instead of crashing.
- [ ] ⭐ Anomaly rule: for each category, flag the latest week if `> mean + 2 × std` of that user's previous weeks (≥ 4 weeks needed). Store in `anomalies` with an explanation sentence.
- [ ] ⭐ Top contributors: the user's 3 biggest subtypes this month with % of total
- [ ] ⭐ Recommendations: for top contributors, find lower-factor alternatives in the same category → `est_saving_kg = quantity × (old − new factor)` → rank → store in `recommendations`
- [ ] ⭐ `GET /api/insights` returns forecast + baseline + anomalies + contributors + recommendations in one response. Rajani's Forecast, Anomalies and Recommendations pages and Anika's hub all read from it, so agree the response shape with both on Monday.
- [ ] ⭐ `GET /api/notifications` for Asma's Notifications page: build the list **on the fly** (no new table) from new anomalies, goal progress ≥ 80% / exceeded, and the current #1 recommendation
- [ ] ⭐ **Pair with Anika (Wed):** trace the full Insights flow together
- [ ] Help **Asma** add her anomaly test dataset and run your endpoint against it in Postman
- [ ] 📚 Learn: mean, standard deviation, what an "explainable" model means

**Deliverable:** a seeded user with a deliberate spike sees a correct alert and sensible ranked tips.

### Week 6: What-If simulator, action tracker & report API
- [ ] ⭐ `POST /api/simulations`: look up the activity, recalculate with the alternative subtype, save a `simulation_runs` row, return before/after/saving. **Never modify the activity.**
- [ ] ⭐ `PATCH /api/recommendations/:id` with `{status: "completed"}` → set `completed_at`, re-rank the remaining open ones, return total saved
- [ ] ⭐ `GET /api/reports/monthly?month=YYYY-MM`: everything the report page needs in one call
- [ ] ⭐ **Pair with Rajani (Wed):** connect her **What-If Simulator** page to `POST /api/simulations` and her Recommendations page's "Mark as done" to `PATCH`. Let her make the change while you guide.
- [ ] Help **Asma** connect her **Monthly Report** page to `GET /api/reports/monthly`, and check her simulator test cases (before/after values worked out by hand)

**Deliverable:** simulator, action tracker and report data all correct against hand-calculated tests.

### Week 7: Integration, security & bug fixing
- [ ] ⭐ Fix every `backend` / `ml` Issue, critical first, plus `frontend` Issues on your four activity pages
- [ ] ⭐ **Security pass:** service-role key only on the server · every query filtered by user · inputs validated · no stack traces in error responses · CORS only allows the Vercel URL
- [ ] ⭐ Test with **two** accounts: user A must never see user B's data via any endpoint
- [ ] ⭐ Re-run the ML evaluation on the final dataset; update `docs/ml/model_results.md`
- [ ] Ask Claude for a backend review (Playbook §9) and fix the top issues
- [ ] ➕ Turn on Supabase Row Level Security for extra protection (only if everything else is done)

**Deliverable:** zero open `critical` backend bugs; security checklist ticked.

### Week 8: Deployment & submission
- [ ] ⭐ Final deploy of server + ML service; confirm env vars; confirm Supabase isn't paused
- [ ] ⭐ `docs/API.md`: every endpoint with an example request + response (export your Postman collection too)
- [ ] ⭐ `docs/ml/MODEL.md`: data, features, split, baseline, metrics, honest limitations
- [ ] ⭐ Backend + Database + ML sections of the final report
- [ ] ⭐ Run the §5 viva checklist **with** Asma and Rajani. Quiz them on the backend.

---

## 4. Pairing & Support Plan

| Week | Wednesday pair | What you do together | Thursday integration role |
|---|---|---|---|
| 1 | **Asma** | Factor research → `emission_factors` columns | Make sure everyone can run server + ML locally |
| 2 | **Rajani** | Auth endpoints in Postman → her QA checklist | Connect Anika's login to your API; deploy |
| 3 | **Anika** | She helps on your activity pages; you teach her the activity route & calculation | Merge backend PRs first, then frontend |
| 4 | **Asma** | Synthetic data → RF vs baseline notebook | Activity History + dashboard summary ↔ charts |
| 5 | **Anika** | Insights flow, Express → FastAPI | Insights end-to-end |
| 6 | **Rajani** | Simulator page ↔ simulations API | Simulator + report end-to-end |
| 7 | **Asma** | API bug bash with her Postman regression | Full regression |
| 8 | **Asma** | Final deploy + API docs | Final rehearsal |

### You as the mentor
- [ ] Label 1–2 Issues per week as **`good first issue`** for Asma/Rajani (e.g. "add validation message for empty `city`", "add a factor row", "add a test case")
- [ ] When they're stuck, **ask questions before giving answers**: *"What does the error say? Which line?"*
- [ ] Review their PRs within 24 hours; praise one thing specifically
- [ ] Explain one backend concept in the Monday call each week (5 minutes max)

### Getting help yourself
1. Stuck **30 min** → Claude with the **Debug** template; paste the error but **never** a key.
2. Still stuck → team chat, or check the docs: [Express](https://expressjs.com), [Supabase JS](https://supabase.com/docs/reference/javascript), [FastAPI](https://fastapi.tiangolo.com), [scikit-learn](https://scikit-learn.org/stable/user_guide.html).
3. Deployment issue → read the Render **Logs** tab first; 90% of the time it's a missing env var or wrong root directory.

---

## 5. Viva & Final Defense Readiness Checklist

### Core concepts (everyone)
- [ ] **Frontend:** components, state, how pages fetch data, protected routes
- [ ] **Backend:** Express routes, middleware, status codes, the standard error shape
- [ ] **Database:** the 10 tables, primary/foreign keys, why Supabase (Postgres) over MongoDB
- [ ] **Auth:** register → login → JWT → `Authorization` header → `requireAuth` → `user_id` filter
- [ ] **Carbon formula:** `kg CO₂e = quantity × factor`, unit consistency, a worked example per category, factor sources
- [ ] **ML baseline:** features, time-based split, last-week baseline, MAE/RMSE/R², our honest result, synthetic-data limitation
- [ ] **Anomaly & recommendations:** mean + 2·std rule; saving formula; ranking
- [ ] **Testing:** QA checklists, Postman regression, calculation test cases, the two-account security test
- [ ] **Deployment:** Vercel vs Render vs Supabase; env vars; cold starts

### Your role-specific questions (be ready for these)
- [ ] "Walk us through the Transport page: from typing 12 km to the row in the database and back to Activity History."
- [ ] "Why three services instead of one? What happens if the ML service is down?"
- [ ] "How do you stop user A reading user B's activities?"
- [ ] "Where exactly is the carbon formula in the code, and how do you know it's correct?"
- [ ] "Why Random Forest? Why not just linear regression or a neural network?"
- [ ] "Your model's MAE is X and the baseline's is Y. What does that tell us?"
- [ ] "Why shouldn't you shuffle time-series data before splitting?"
- [ ] "What would you change to support 10,000 real users?"

> 🎯 Use the **Viva prep** prompt (Playbook §9) on `server/` and `ml-service/` weekly from Week 5.
