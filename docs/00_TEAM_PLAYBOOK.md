# 📘 coTrack AI: Team Playbook

> **Read this first, then your personal guide.**
> This is the shared reference for all four of us: the stack, the data model, the API list, how we use Git, and how we use Claude Code. Your personal guide links back here so we don't repeat everything four times.
>
> 📝 *This is a living document. If something here turns out to be wrong or too hard, change it in a `docs/...` PR and tell the team on Monday.*

---

## Table of contents

1. [What we changed from the original roadmap (and why)](#1-what-we-changed-from-the-original-roadmap-and-why)
2. [Free accounts everyone needs](#2-free-accounts-everyone-needs)
3. [The final tech stack](#3-the-final-tech-stack)
4. [Data model: the 10 MongoDB collections](#4-data-model-the-10-mongodb-collections)
5. [API contract](#5-api-contract)
6. [The carbon formula](#6-the-carbon-formula)
7. [The ML plan (kept honest)](#7-the-ml-plan-kept-honest)
8. [Git & Pull Request workflow](#8-git--pull-request-workflow)
9. [Using Claude Code Pro well](#9-using-claude-code-pro-well)
10. [Weekly routine, board & "Done"](#10-weekly-routine-board--done)
11. [The 8 weeks at a glance (who leads what)](#11-the-8-weeks-at-a-glance-who-leads-what)
12. [Frontend pages: who builds what](#12-frontend-pages-who-builds-what)

---

## 1. What we changed from the original roadmap (and why)

The first roadmap was a good starting point. We changed a few things to make it **easier for beginners, free, and safer to finish on time**:

| Original idea | What we do instead | Why |
|---|---|---|
| (Supabase, our first plan) | **MongoDB Atlas** (free M0) with Mongoose | Alfi had already built a working Express + MongoDB backend, so we kept it instead of starting again. Atlas has a free web view of every collection. |
| Supabase Auth | **bcrypt + JWT in an httpOnly cookie**, in Express | Passwords are hashed with bcrypt; the login token is a JWT the browser can't read from JavaScript (safer). Already built in `server/`. |
| "Tables" | **Collections** | Same 10 names; in MongoDB they're called collections, and each Mongoose model in `server/src/models/` is one collection. |
| ML for everything | **Random Forest for the forecast only.** Anomalies and recommendations use simple, explainable rules. | Rules are easier to build, test and *explain in the viva*. "Spike = more than mean + 2 × std" is a real, defensible method. |
| Deploy in Week 8 | **Deploy a "hello world" of every part in Week 2**, then redeploy every week | Deployment problems found in Week 8 are panic. Found in Week 2, they're a learning exercise. |
| PDF report library | **A print-styled Report page + browser "Save as PDF"** (upgrade to `jsPDF` only if time allows) | Zero extra libraries, works everywhere, looks good. |

---

## 2. Free accounts everyone needs

Create these in **Week 1**. All are free for students.

| Service | Used for | Who needs it | Notes |
|---|---|---|---|
| [GitHub](https://github.com) + [Student Developer Pack](https://education.github.com/pack) | Code, PRs, Issues, Project board | Everyone | The Student Pack also gives free GitHub Copilot, which is a good backup if Claude usage runs out. |
| [Claude Pro](https://claude.ai) → Claude Code | AI pair-programmer in VS Code / terminal | Whoever has Pro | See [§9](#9-using-claude-code-pro-well). If you don't have Pro, use free claude.ai chat for explanations. |
| [MongoDB Atlas](https://www.mongodb.com/atlas) | Database | Alfi creates the free M0 cluster, invites everyone | In **Network Access** allow `0.0.0.0/0` so Render can connect. Browse data under **Browse Collections**. |
| [Vercel](https://vercel.com) | Hosts `client/` | Anika | Sign in with GitHub. |
| [Render](https://render.com) | Hosts `server/` and `ml-service/` | Alfi | Free services **sleep after ~15 min idle**; the first request takes ~1 min to wake up. Open both URLs 2 minutes before a demo. |
| [Figma](https://figma.com) (Education plan) | Wireframes & UI design | Anika, Rajani | |
| [Postman](https://postman.com) or the VS Code **Thunder Client** extension | Testing APIs by hand | Everyone, especially Asma | |
| [draw.io](https://app.diagrams.net) / [dbdiagram.io](https://dbdiagram.io) | Use-case, ER, architecture diagrams | Rajani | Save the `.drawio` source files in `docs/diagrams/`. |
| [Google Colab](https://colab.research.google.com) | Trying ML ideas before putting them in `ml-service/` | Alfi, Asma | Nothing to install. |
| [Canva](https://canva.com) (Education) or Google Slides | Final presentation | Rajani, Anika | |

> ⚠️ **Never put a password, API key or `.env` file in Git, Discord, WhatsApp or a screenshot.** Share secrets only through a private message, and only the ones someone actually needs.

---

## 3. The final tech stack

| Layer | Tools | Why it's beginner-friendly |
|---|---|---|
| **Frontend** `client/` | React + Vite, Tailwind CSS, React Router, **Recharts** (charts), Axios or `fetch` | Vite starts in seconds; Tailwind means no separate CSS files; Recharts charts are just React components. |
| **Backend** `server/` | Node.js (LTS), Express, Mongoose, bcrypt, jsonwebtoken, `dotenv` | Express is the most-documented Node framework; tons of tutorials. |
| **Database & Auth** | MongoDB Atlas (Mongoose) + JWT cookie login | Free cloud database with a web view; login code already written in `server/`. |
| **ML service** `ml-service/` | Python 3.12, FastAPI, scikit-learn, pandas, joblib, uvicorn | FastAPI auto-generates a test page at `/docs`, so you can try endpoints in the browser. |
| **Hosting** | Vercel (client), Render (server + ML) | Both deploy automatically on every push to `main`. |

### Environment variables (names agreed now, values shared privately)

| File | Variable | Meaning |
|---|---|---|
| `server/.env` | `PORT` | e.g. `5000` |
| | `MONGODB_URI` | Atlas connection string (Database → Connect → Drivers). **Server only, never in the client.** |
| | `MONGODB_DB_NAME` | `coTrackAI` |
| | `JWT_SECRET` | Long random string that signs login tokens. **Server only.** Every query must still filter by the logged-in user's id. |
| | `ML_SERVICE_URL` | e.g. `http://localhost:8000` locally, the Render URL in production |
| | `CLIENT_ORIGIN` | e.g. `http://localhost:5173`, used for CORS |
| `client/.env` | `VITE_USE_MOCK` | `false` to use the real server; leave it out to use the built-in fake API |

Each folder will also contain a committed **`.env.example`** with the names but **no values**.

---

## 4. Data model: the 10 MongoDB collections

> This is the agreed *shape*. Alfi writes the Mongoose models in `server/src/models/` (5 exist already: users, activities, emission_factors, emission_records, carbon_summaries); Rajani draws it as the ER diagram. If you need a new column, propose it in a PR to this file first.

| Table | One row = | Key columns |
|---|---|---|
| `users` | A user and their profile (bcrypt password hash, never returned by the API) | `_id`, `name`, `email`, `password_hash`, `city`, `household_size`, `transport_modes` (list), `onboarded` (bool), `created_at` |
| `emission_factors` | One Bangladesh-referenced factor | `id`, `category` (`transport` / `electricity` / `food`), `subtype` (e.g. `bus`, `grid`, `beef_meal`), `unit` (`km`, `kWh`, `meal`), `kg_co2e_per_unit`, `source_name`, `source_url`, `source_year` |
| `activities` | One thing the user logged | `id`, `user_id`, `category`, `subtype`, `quantity`, `unit`, `activity_date`, `note`, `created_at` |
| `emission_records` | The calculated result for one activity | `id`, `activity_id`, `user_id`, `factor_id`, `kg_co2e`, `calculated_at` |
| `monthly_goals` | A user's goal for one month | `id`, `user_id`, `month` (first day of month), `goal_type` (`percent` / `kg_cap`), `goal_value`, `baseline_kg` |
| `carbon_summaries` | A weekly snapshot per user (the ML training rows) | `id`, `user_id`, `week_start`, `total_kg`, `transport_kg`, `electricity_kg`, `food_kg` |
| `forecasts` | One prediction | `id`, `user_id`, `target_week_start`, `predicted_kg`, `baseline_kg`, `model_version`, `created_at` |
| `anomalies` | One detected spike | `id`, `user_id`, `week_start`, `category`, `observed_kg`, `expected_kg`, `explanation`, `created_at` |
| `recommendations` | One suggested action | `id`, `user_id`, `title`, `category`, `est_saving_kg`, `rank`, `status` (`open` / `completed`), `completed_at` |
| `simulation_runs` | One what-if comparison | `id`, `user_id`, `activity_id`, `alt_subtype`, `before_kg`, `after_kg`, `saving_kg`, `created_at` |

Relationships: every table except `emission_factors` has a `user_id` → `users.id`. `emission_records.activity_id` → `activities.id` (delete activity → delete its record). `emission_records.factor_id` → `emission_factors.id`.

---

## 5. API contract

All routes are under `/api`. All responses are JSON. 🔒 = needs header `Authorization: Bearer <token>`.

**Standard error shape** (everyone uses this so the frontend can show errors the same way):
```json
{ "error": { "message": "Email is already registered", "field": "email" } }
```

| Week | Method & path | 🔒 | Purpose |
|---|---|---|---|
| 2 | `POST /api/auth/register` | | `{name, email, password}` → creates user + empty profile, returns `{token, user}` |
| 2 | `POST /api/auth/login` | | `{email, password}` → `{token, user}` |
| 2 | `GET /api/users/profile` | 🔒 | Current user's profile |
| 2 | `PUT /api/users/profile` | 🔒 | Update city, household size, transport modes; sets `onboarded = true` |
| 2 | `GET /api/goals/current` · `PUT /api/goals/current` | 🔒 | Read / set this month's goal |
| 3 | `GET /api/emission-factors` | | List of factors (the activity form uses it to fill dropdowns) |
| 3 | `POST /api/activities` | 🔒 | Create activity → server calculates and stores `kg_co2e` |
| 3 | `GET /api/activities?from=&to=&category=` | 🔒 | List the user's activities with their `kg_co2e` |
| 3 | `GET /api/activities/:id` · `PUT` · `DELETE` | 🔒 | Read / edit (recalculates) / delete one |
| 3 | `GET /api/emissions/summary?period=week\|month` | 🔒 | Totals, category breakdown, trend points, goal progress |
| 4–5 | `GET /api/insights` | 🔒 | Forecast + baseline, anomalies, top contributors, ranked recommendations |
| 6 | `POST /api/simulations` | 🔒 | `{activity_id, alt_subtype}` → before / after / saving (does **not** change the activity) |
| 6 | `PATCH /api/recommendations/:id` | 🔒 | `{status: "completed"}` → remaining recommendations are re-ranked |
| 6 | `GET /api/reports/monthly?month=2026-12` | 🔒 | All data needed for the printable report |
| 5 | `GET /api/notifications` | 🔒 | In-app alerts built on the fly (no extra table): new spike anomalies, goal reached 80% / exceeded, newly ranked top recommendation |

**ML service** (called only by the server, never the browser):

| Method & path | Purpose |
|---|---|
| `GET /health` | Returns `{status: "ok"}`. Also used to wake Render up. |
| `POST /forecast` | `{weeks: [{week_start, total_kg, transport_kg, ...}, ...]}` → `{predicted_kg, baseline_kg, model_version}` |

---

## 6. The carbon formula

```
kg CO₂e  =  quantity  ×  emission factor (kg CO₂e per unit)
```

| Category | User enters | Unit | Example |
|---|---|---|---|
| Transport | mode + distance | km | 12 km by CNG auto-rickshaw × factor for `cng_auto` |
| Electricity | meter usage | kWh | 150 kWh × Bangladesh grid factor |
| Food | food category + number of meals | meal | 4 beef meals × factor per beef meal |

**Rules everyone must follow**
- The factor's **unit must match** the quantity's unit. If a source gives grams, convert to kg *in the seed data*, not in the code.
- Store the result in **kg** with 2 decimals; show tonnes only in the UI if a number is above 1000.
- Every factor must have a **source name, URL and year** in `emission_factors`. "I found it online" is not a source.
- Zero-emission modes (walking, cycling, rickshaw) still get a row with `0` so they appear in the form and in the simulator.

---

## 7. The ML plan (kept honest)

| Feature | Method | Why this method |
|---|---|---|
| **Next-week forecast** | `RandomForestRegressor` trained on weekly rows: previous 1–4 weeks' totals, category totals, week-of-year, household size | Handles small, messy data; gives feature importances we can show as "top contributors". |
| **Baseline** | "Next week = this week" (last-week value) | The model is only worth using if it **beats** this. |
| **Evaluation** | MAE, RMSE, R² on a time-based split (train on earlier weeks, test on later weeks; never shuffle) | Shuffling leaks the future into training. |
| **Anomaly spikes** | Rule: week's category total > mean + 2 × std of that user's past weeks (needs ≥ 4 weeks of history) | Explainable: *"Transport was 38 kg this week vs your usual 15 kg."* |
| **Recommendations** | Rules: for the user's biggest categories, look up lower-emission alternatives in `emission_factors`, estimate saving = user's quantity × (old factor − new factor), rank by saving | Every number can be traced back to the formula. |

> 🧪 **Honesty rule.** We will train on **synthetic data** (Asma generates realistic Bangladesh weekly patterns) plus our own test accounts. In the report and viva we say exactly that: *"Results are on synthetic data and show the pipeline works; they do not prove real-world accuracy."* Report the baseline numbers next to the model numbers, even if the model only wins a little, or loses.

---

## 8. Git & Pull Request workflow

### Branch names

| Prefix | Use for | Example |
|---|---|---|
| `feat/` | New feature | `feat/transport-page` |
| `fix/` | Bug fix | `fix/login-error-message` |
| `docs/` | Documentation only | `docs/srs-section-3` |
| `chore/` | Setup, config, deps | `chore/setup-tailwind` |
| `test/` | Test checklists / test code | `test/auth-postman-collection` |

❌ Never `week1`, `anika-branch`, `final`, `final2`.

### The loop, every single task

```bash
git checkout main
git pull                          # 1. get everyone's latest work
git checkout -b feat/short-name   # 2. new branch for THIS task only
# ... do the work, save files ...
git status                        # 3. see what changed
git add path/to/file              # 4. add only the files you meant to change
git commit -m "feat: add profile form layout"
git push -u origin feat/short-name
```

Then on GitHub: **Compare & pull request** → fill in the template below → add a reviewer → move the card to **In Review**.

### PR description template (copy-paste)

```markdown
## What this does
<!-- one or two sentences -->

## Closes
Closes #<issue number>

## How to test it
1.
2.

## Screenshots (for UI changes)

## Checklist
- [ ] I ran it locally and it works
- [ ] No `.env`, keys or passwords in the diff
- [ ] I can explain every line in this PR
```

### Reviewing someone's PR
1. Read the description, then the **Files changed** tab.
2. Pull the branch and run it: `git fetch` → `git checkout feat/their-branch`.
3. Leave at least one specific comment (a question counts!), then **Approve** or **Request changes**.
4. The **author** merges after approval, using **Squash and merge**, then deletes the branch.

### Commit message style
`type: short description in present tense`, e.g. `fix: show error when kWh is negative`.

---

## 9. Using Claude Code Pro well

Claude Code is an AI assistant that can read our repo, explain code, and write or edit files for you. Used well, it's like a patient senior teammate. Used badly, it writes code you can't explain in the viva.

### Install (Windows)
1. Install **VS Code**, **Git** and **Node.js LTS** first (see your guide's setup section).
2. In VS Code → Extensions → search **"Claude Code"** (publisher: Anthropic) → Install.
3. Open the Claude Code panel → sign in with your **Claude Pro** account.
4. *(Optional, terminal version)* follow the install command on the official page: <https://docs.claude.com/en/docs/claude-code/overview>, then run `claude` inside the repo folder.

### Our shared `CLAUDE.md`
The repo root has a `CLAUDE.md`. Claude Code reads it automatically at the start of every session, so it already knows our stack, folder layout and rules. If Claude keeps getting something wrong, add a line there (in a PR).

### 7 habits that make it useful (and keep you viva-safe)

1. **Plan first.** For anything bigger than a small fix, ask for a plan before code: *"Don't write code yet. Give me a step-by-step plan for X and list the files you'd touch."* (Claude Code also has a **Plan mode**; toggle with `Shift+Tab`.)
2. **One task per conversation.** Start a fresh one (`/clear`) when you switch tasks. Long, mixed conversations get confused and burn your usage limit.
3. **Point at files.** Mention files with `@`, e.g. *"Look at @server/routes/activities.js and explain the DELETE route."*
4. **Ask "why", not just "do".** After it writes something: *"Explain this like I'm new to Express. What would break if I removed line 12?"*
5. **Read every diff before accepting.** If you can't explain a change, don't commit it. Ask until you can.
6. **Never paste secrets.** No keys or passwords in prompts. Use the variable names from [§3](#environment-variables-names-agreed-now-values-shared-privately).
7. **Mind the usage limit.** Pro has a usage window that resets every few hours. Batch your questions, use `/clear` often, and when you're out, use free claude.ai chat or GitHub Copilot (Student Pack) for small questions.

### Prompt templates

Copy one, then fill in the `< >` parts.

**Learn a concept**
> I'm a beginner on a React + Express + MongoDB student project. Explain `<concept, e.g. JWT>` in simple terms, then show where it's used in this repo. Keep it short and give one small example.

**Start a task**
> Task: `<what, e.g. build the Activity history table>` for coTrack AI. Read CLAUDE.md and `<@relevant files>`. Don't write code yet. Give me a short plan with the files you'll create or change, and anything I need to decide.

**Debug**
> I get this error when `<doing what>`: `<paste error, no secrets>`. Expected: `<…>`. Actual: `<…>`. Relevant file: `<@file>`. Explain the cause first, then suggest the smallest fix.

**Review before PR**
> Review my changes on this branch like a strict but kind senior dev. Check for: bugs, missing error handling, secrets, unclear names. List issues by importance. Don't change files.

**Viva prep**
> Quiz me with 5 viva questions about `<feature>` in this repo. Wait for my answer to each one before giving feedback.

---

## 10. Weekly routine, board & "Done"

| Day | What happens | Output |
|---|---|---|
| **Mon** | 30-min planning call: review the board, each person picks 2–4 cards | Cards assigned and in **To Do** |
| **Tue** | Build + learn (individual) | Cards in **In Progress** |
| **Wed** | Build + **pair session** (see your guide's pairing table) | Draft PRs opened |
| **Thu** | **Integration session**: merge PRs, run everything together on `main` | Working `main` branch |
| **Fri** | Test: run the QA checklists, log bugs as Issues | Bugs on the board |
| **Sat** | Fix bugs, update docs, redeploy | Card(s) in **Done** |

**Board columns:** `To Do` → `In Progress` → `In Review` → `Done`

**A card is "Done" only when:** the PR is merged · it works on `main` · it was tested against the QA checklist · docs are updated if needed.

**Stuck rule:** if you've been stuck **30 minutes**, ask Claude. If still stuck after **another 30 minutes**, message the team with: what you tried, the exact error, and a screenshot. Asking early is a skill, not a weakness.

---

## 11. The 8 weeks at a glance (who leads what)

| Week | Team goal | Anika | Alfi | Asma | Rajani |
|---|---|---|---|---|---|
| **1** Setup | Everyone can run the repo; plan agreed | Vite + Tailwind setup, Figma wireframes for all pages, UI style guide | MongoDB Atlas, models, Express server | Emission-factor research table | SRS draft, use-case + ER diagrams |
| **2** Auth | Register / login / profile / goal works end-to-end, **hello-world deployed** | **Landing**, **Sign-in + Create account** pages, layout, routing, Vercel | Auth + profile + goal APIs, Render deploy | **Profile** + **Monthly Goal** pages, Postman auth tests | Auth QA checklist, `EmptyState` component |
| **3** Activities | Log / edit / delete activities, see kg CO₂e | Shared form components; helps Alfi with activity pages | Activity CRUD + calculation + summary APIs; **Transport**, **Electricity**, **Food** pages | **Emission Factors** page, factor seed JSON | Calculation test cases, bug logging |
| **4** Dashboard | Dashboard + goal gauge; first forecast in a notebook | **Dashboard** charts & goal gauge | **Activity History** page; weekly summaries; ML skeleton + RF vs baseline | Synthetic weekly dataset (CSV) | **Forecast** page (fake data first), `StatCard`, dashboard QA |
| **5** Insights | AI Insights with forecast, spikes, recommendations, notifications | **AI Insights** hub page | `/forecast` integration, anomaly + recommendation rules, notifications API | **Notifications** page, anomaly test datasets | **Forecast** (live), **Anomalies**, **Recommendations** pages |
| **6** What-If + Report | Simulator, action tracker, printable monthly report | Integration, Landing polish, helps with charts & print styles | Simulation + recommendation-status + report APIs | **Monthly Report** page, simulator test cases | **What-If Simulator** page, "Mark as done" on Recommendations |
| **7** Integration | Everything works together; no critical bugs | E2E click-through, UI bug fixes, responsive | API + activity-page fixes, validation, security pass | Full API regression, user manual draft | Full QA run, bug triage |
| **8** Delivery | Deployed, documented, rehearsed | Final polish, screenshots, demo flow | Final deploy, API & ML docs | User manual, data/factor documentation | Slides, viva Q&A bank, final report assembly |

**Milestone:** by the end of **Week 4**, auth + activities + calculation + dashboard must work on the deployed site. Weeks 5–6 add intelligence; Weeks 7–8 are for quality.

---

## 12. Frontend pages: who builds what

Every member codes real pages in `client/`. **The page owner** builds the page, opens the PR, and fixes its bugs. **Alfi** owns every backend endpoint the pages call. **Anika** owns the shared layout, routing, style guide and shared components (Button, Card, Input, Select, chart wrappers), so every page looks like one app.

| Owner | Page | Route | Week | Backend it uses |
|---|---|---|---|---|
| **Anika** | Landing | `/` | 2 | — |
| | Sign-in + Create account | `/login`, `/register` | 2 | `POST /api/auth/login`, `POST /api/auth/register` |
| | Dashboard | `/dashboard` | 4 | `GET /api/emissions/summary` |
| | AI Insights (hub) | `/insights` | 5 | `GET /api/insights`, links to Rajani's detail pages |
| **Alfi** | Transport | `/activities/transport` | 3 | `GET /api/emission-factors`, `POST` / `PUT /api/activities` |
| | Electricity | `/activities/electricity` | 3 | same |
| | Food | `/activities/food` | 3 | same |
| | Activity History | `/activities` | 4 | `GET` / `DELETE /api/activities` (edit opens the matching category page) |
| **Rajani** | Forecast | `/insights/forecast` | 4–5 | `GET /api/insights` (forecast + baseline) |
| | Anomalies | `/insights/anomalies` | 5 | `GET /api/insights` (anomalies) |
| | Recommendations | `/insights/recommendations` | 5–6 | `GET /api/insights`, `PATCH /api/recommendations/:id` |
| | What-If Simulator | `/simulator` | 6 | `GET /api/activities`, `POST /api/simulations` |
| **Asma** | Profile (also the first-time setup) | `/profile` | 2 | `GET` / `PUT /api/users/profile` |
| | Monthly Goal | `/goal` | 2 | `GET` / `PUT /api/goals/current` |
| | Emission Factors | `/emission-factors` | 3 | `GET /api/emission-factors` |
| | Notifications | `/notifications` | 5 | `GET /api/notifications` |
| | Monthly Report | `/report` | 6 | `GET /api/reports/monthly` |

**Rules for pages**
- Build every page with **fake (hard-coded) data first**, then connect it to the API. That way you never wait for someone else.
- All API calls go through `client/src/services/api.js`. Don't call `fetch` directly inside a page.
- Every page needs a **loading**, **error** and **empty** state (use `EmptyState`).
- Need a new shared component? Ask Anika first, so we don't end up with three different buttons.
