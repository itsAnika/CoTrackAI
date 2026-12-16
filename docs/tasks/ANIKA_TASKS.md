# 📋 Anika's task list

> **Anika:** when it's time, open Claude Code and say **"Do my next task."** Claude finds the next one, does the work with you, and opens the pull request. One task at a time, in order.
>
> **Claude:** follow `docs/tasks/HOW_CLAUDE_RUNS_A_TASK.md`. Each task below has a unique **Branch**, which is how you tell whether it's done (its PR is merged). Anika's PRs are reviewed by **Alfi** (`--reviewer alfishahriar`), because nobody can approve their own PR.

**Anika's role:** frontend lead, deployment, the synthetic dataset, the simulator and report API, and reviewer of everyone's PRs. Anika owns the **Landing, Sign-in / Create account, Dashboard** and **AI Insights** pages.

| # | Task | Difficulty | Needs | Done |
|---|---|---|---|---|
| 01 | Landing, Sign-in, Dashboard, AI Insights pages | Easy | – (already merged) | ✅ |
| 02 | Deploy the frontend to Vercel | Easy | – |  |
| 03 | UI style guide | Easy | – |  |
| 04 | Synthetic weekly dataset for the ML model | Medium | – |  |
| 05 | Deploy the server to Render | Medium | Alfi 03, Anika 02 |  |
| 06 | Sign-in, Create account and Dashboard with the real API | Medium | Alfi 03 |  |
| 07 | First-time flow: Profile → Goal → Dashboard | Medium | Alfi 04, Asma 03 |  |
| 08 | Simulator, "mark as done" + monthly report API | Hard | Alfi 06 |  |
| 09 | AI Insights hub with real data | Medium | Alfi 06 |  |
| 10 | "Saved so far" on the Dashboard + Landing polish | Easy | Anika 08 |  |
| 11 | Screenshots, demo script, Frontend report section | Easy | – |  |

---

### Task 01: Landing, Sign-in, Dashboard, AI Insights pages
- **Branch:** `feat/dashboard-insights` (PR #2, already merged ✅; Claude skips it)

### Task 02: Deploy the frontend to Vercel
- **Branch:** `chore/deploy-client`
- **Make:**
  - Click by click: Vercel → sign in with GitHub → **Add New Project** → `itsAnika/CoTrackAI` → Root Directory `client` → Deploy. The fake backend is on by default, so the live site already works as a demo.
  - `client/vercel.json` with a rewrite of every path to `index.html`, so page refreshes work with React Router.
  - The live link added to `README.md`.
- **Done when:** the Vercel link opens, sign-in works with the fake backend, and refreshing `/dashboard` doesn't give a 404.

### Task 03: UI style guide
- **Branch:** `docs/ui-style-guide`
- **Make:** `docs/ui-style-guide.md`, written by reading the **existing** code (`client/src/index.css`, `components/ui.jsx`, `buttonStyles.js`, `components/app/ui.jsx`, `styles.js`, `charts.jsx`). It covers:
  - colours, with one colour per category (Transport, Electricity, Food)
  - font sizes, buttons, cards and spacing (`gap-4 md:gap-5`)
  - loading, error and empty states
  - how to add a page and its Bangla text
  - copy-paste examples

  Teammates' Claude will follow it.
- **Done when:** Anika can point to each section's code in the app.

### Task 04: Synthetic weekly dataset for the ML model
- **Branch:** `chore/synthetic-dataset`
- **Make:**
  - `ml-service/data/make_synthetic_data.py`: a short, commented Python script that writes `ml-service/data/synthetic_weekly.csv`:
    - 10 pretend users × 52 weeks
    - each user has a "personality" (car commuter, bus + rickshaw student, big family…)
    - electricity is higher in April–September
    - a food spike in Eid-ul-Adha week
    - small random ups and downs, with a fixed random seed
    - columns `user_id, week_start, transport_kg, electricity_kg, food_kg, total_kg, household_size`
    - `total_kg` = the sum of the three, checked in the script
  - `ml-service/data/README.md`: how the data is made, plus the sentence *"This is synthetic data; it does not represent real users."*
  - Open the CSV with Anika and spot the Eid spike together.
- **Done when:** `py ml-service/data/make_synthetic_data.py` runs and the CSV has 520 rows.

### Task 05: Deploy the server to Render
- **Branch:** `chore/deploy-server`
- **Needs:** Alfi's Task 03 and Anika's Task 02
- **Make:**
  - Click by click: a Render **Web Service** from the repo:
    - Root Directory `server`, Build `npm install`, Start `npm start`
    - env vars added in Render's dashboard, never in git: `MONGODB_URI`, `MONGODB_DB_NAME`, `JWT_SECRET`, `NODE_ENV=production`, `CLIENT_ORIGIN` (the Vercel URL), `ML_SERVICE_URL`. Ask Alfi for the values, and paste them **yourself**. In MongoDB Atlas, Network Access must allow `0.0.0.0/0` so Render can connect.
  - In `client/vercel.json`, add a rewrite of `/api/*` to the Render URL, **before** the catch-all rewrite, so the login cookie stays same-origin.
  - In Vercel → Settings → Environment Variables, set `VITE_USE_MOCK` = `false`, then redeploy.
  - `docs/DEPLOY.md`: the steps, plus the note that the free tier sleeps after 15 minutes.
- **Done when:** the live Vercel site can register, log in and save an activity using the real server.

### Task 06: Sign-in, Create account and Dashboard with the real API
- **Branch:** `feat/anika-pages-live`
- **Needs:** Alfi's Task 03
- **Make:** run the app with `VITE_USE_MOCK=false` and Alfi's server. Fix anything on **Anika's** pages that doesn't match the real API: sign-in errors, register checks, Dashboard numbers and the empty state.
- **Done when:** with the mock off, a new account sees the empty Dashboard, and after adding activities it sees the right totals.

### Task 07: First-time flow: Profile → Goal → Dashboard
- **Branch:** `feat/onboarding-flow`
- **Needs:** Alfi's Task 04 and Asma's Task 03
- **Make:** after **Create account**, send the user to the Profile page, then Monthly goal, then the Dashboard, only the first time. Do this in the auth and route logic Anika owns. Don't edit Asma's pages; ask her if a small change is needed.
- **Done when:** a brand-new account goes Profile → Goal → Dashboard once, and normal sign-ins go straight to the Dashboard.

### Task 08: Simulator, "mark as done" + monthly report API
- **Branch:** `feat/simulator-report-api`
- **Needs:** Alfi's Task 06
- **Make:** in `server/`, following how Alfi's routes, services and models are written (Express + Mongoose):
  - `POST /api/simulations`: works out before / after / saving for an alternative choice and saves it in `simulation_runs` (a new Mongoose model `server/src/models/SimulationRun.js`). It **never changes the activity**.
  - `PATCH /api/recommendations/:id` with `{status:"completed"}`: re-ranks the remaining tips and returns the total saved.
  - `GET /api/reports/monthly?month=YYYY-MM`: everything the report page needs.
  - Add all three to `client/src/api/mock.js`, with the same shapes.
  - Every query filters by the signed-in user.
- **Done when:** results match before/after values worked out by hand, and the original activity is unchanged after a simulation.

### Task 09: AI Insights hub with real data
- **Branch:** `feat/insights-hub-live`
- **Needs:** Alfi's Task 06
- **Make:** `InsightsPage.jsx` reads `api('/insights')` and shows:
  - a forecast card, with the baseline
  - the newest spike
  - the top 3 contributors, with % of total
  - the top 3 tips

  Each card links to Rajani's page. Add a "not enough data yet" message for fewer than 4 weeks of data, and remove the preview banner.
- **Done when:** it works with the mock on and off.

### Task 10: "Saved so far" on the Dashboard + Landing polish
- **Branch:** `feat/saved-so-far`
- **Needs:** Anika's Task 08
- **Make:**
  - A **"Saved so far"** stat card on the Dashboard: the kg saved by recommendations marked as done.
  - The Landing page gets real app screenshots and a clear "Get started" button.
- **Done when:** marking a tip as done raises "Saved so far", and the Landing page shows the real app.

### Task 11: Screenshots, demo script, Frontend report section
- **Branch:** `docs/demo-and-frontend-report`
- **Make:**
  - `docs/presentation/DEMO_SCRIPT.md`: a 5-minute demo story using a prepared demo account.
  - A list of screenshots for Anika to take of every page.
  - Draft text for the final report's **Frontend** section: pages, components, libraries, and how a click reaches the database.
- **Done when:** the demo has been rehearsed once using the script.
