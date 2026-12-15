# 🎨 Anika's Guide: Frontend, UI/UX & Data Visualization

> **Stack update:** the database is **MongoDB Atlas** (not Supabase), with login done in Express (bcrypt + JWT cookie). Where this guide says Supabase, read MongoDB. Your task list in `docs/tasks/` is always the current plan.

> **Your role in one line:** you make coTrack AI something people can *see and use*, and you keep the team integrating every week.
>
> 📎 Shared reference: [00_TEAM_PLAYBOOK.md](00_TEAM_PLAYBOOK.md) (stack, tables, API list, Git, Claude Code tips).
> 📝 This guide is a living document. If a task is too big or too small, change it in a `docs/` PR.

---

## 1. Role Overview & Why Your Work Matters

### What you own

| Area | What that means |
|---|---|
| **Frontend foundation** | Vite + React + Tailwind setup, routing, page layout, navigation, the shared look and feel |
| **UI/UX & design** | Figma wireframes → React pages; a small **UI style guide** that Asma and Rajani follow |
| **Data visualization** | Dashboard charts (Recharts), monthly-goal gauge, forecast chart, before/after simulator bars |
| **Your pages** | Landing, Sign-in + Create account, Dashboard, AI Insights (see the table below) |
| **Shared components** | Layout, routing, Button, Card, Input, Select, chart wrappers, which the other three reuse in their pages |
| **Integration coordinator** | You run Thursday integration and keep the GitHub board honest |
| **Presentation polish** | Screenshots, demo flow, final UI polish |

### 🖥️ Your pages

| Page | Route | Week | What it shows |
|---|---|---|---|
| **Landing** | `/` | 2 | What coTrack AI is, 3 key features, "Get started" + "Sign in" buttons |
| **Sign-in + Create account** | `/login`, `/register` | 2 | Login form; register form (name, email, password) |
| **Dashboard** | `/dashboard` | 4 | Stat cards, category breakdown, trends, monthly goal gauge |
| **AI Insights** | `/insights` | 5 | Hub: a summary card for each of Forecast, Anomalies, Recommendations (linking to Rajani's pages) + top contributors |

The full page split for all four of us is in [Playbook §12](00_TEAM_PLAYBOOK.md#12-frontend-pages-who-builds-what).

### Why it matters
The examiners will judge the project in the first 60 seconds of the demo, and what they see is **your** work. A clear dashboard turns "a database of numbers" into "I can see my footprint dropping." Because you coordinate integration, you're also the person who stops the team from discovering in Week 7 that nothing fits together.

### Your growth path
You start as the frontend lead. From **Week 3** you pair with Alfi on the API side, so by Week 6 you can trace any button click all the way to the database and back. That full-stack picture is exactly what the viva tests.

> 💪 **Your strengths:** hardworking and detail-oriented. That's perfect for UI work, where spacing, empty states, error messages and loading spinners are what make an app feel finished.

---

## 2. Step-by-Step Local Setup & Tools Checklist

### 2.1 Install the tools (Week 1, Day 1)

- [ ] **VS Code**: <https://code.visualstudio.com>
- [ ] **Git**: <https://git-scm.com/download/win>. During install, keep the defaults. Then set your name:
  ```bash
  git config --global user.name "Your Name"
  git config --global user.email "your-github-email@example.com"
  ```
- [ ] **Node.js LTS**: <https://nodejs.org> (pick the version labelled *LTS*). Check it worked:
  ```bash
  node -v
  npm -v
  ```
- [ ] **VS Code extensions:** Claude Code (Anthropic), ES7+ React snippets, **Tailwind CSS IntelliSense**, Prettier, GitLens, Thunder Client
- [ ] **Accounts:** GitHub (+ Student Pack), Claude Pro, Figma (Education), Vercel (sign in with GitHub), Supabase (accept Alfi's invite)
- [ ] **Claude Code** signed in inside VS Code (see [Playbook §9](00_TEAM_PLAYBOOK.md#9-using-claude-code-pro-well))

### 2.2 Clone the repo

```bash
cd "C:/Uni Stuff/SWE Lab"          # or wherever you keep projects
git clone https://github.com/itsAnika/CoTrackAI.git
cd CoTrackAI
code .                              # opens the folder in VS Code
```

> 📌 You already have this starter folder on your laptop, so you don't need to clone. Do the **first push** once instead: `git init` → `git add .` → `git commit -m "chore: initial repo structure and team guides"` → `git branch -M main` → `git remote add origin https://github.com/itsAnika/CoTrackAI.git` → `git push -u origin main`. (`ref/` is git-ignored, so your private files stay local.)

**As repo owner, also do this once:**
- [ ] Repo **Settings → Collaborators**: invite Alfi, Asma, Rajani
- [ ] **Settings → Branches → Add rule** for `main`: require a pull request + 1 approval before merging
- [ ] Add a **PR template**: create `.github/pull_request_template.md` with the template from [Playbook §8](00_TEAM_PLAYBOOK.md#pr-description-template-copy-paste)
- [ ] Add **Issue labels**: `frontend`, `backend`, `ml`, `docs`, `bug`, `critical`, `good first issue`

### 2.3 Create the React app (your first real task: `chore/setup-client`)

> These are setup commands, run once by you. Everyone else just runs `npm install` afterwards.

```bash
git checkout -b chore/setup-client
npm create vite@latest client -- --template react     # answer "Ignore files and continue" if asked about the existing folder
cd client
npm install
npm install tailwindcss @tailwindcss/vite react-router-dom recharts axios
npm run dev                                            # open http://localhost:5173
```

Then follow the official **Tailwind + Vite** guide to finish the setup: <https://tailwindcss.com/docs/installation/using-vite>. Ask Claude:
> *"I've installed tailwindcss and @tailwindcss/vite in @client. Walk me through the remaining Tailwind setup steps one by one and explain each change."*

- [ ] Delete `client/.gitkeep` once real files exist
- [ ] Create `client/.env.example` containing `VITE_API_URL=`
- [ ] Commit, push and open your first PR (see below)

### 2.4 Suggested `client/src` layout (agree with the team before building)

```
client/src/
├── pages/          # one file per screen (owners in Playbook §12): Landing, Login, Register, Dashboard, Insights,
│                   #   Transport, Electricity, Food, ActivityHistory, Forecast, Anomalies, Recommendations,
│                   #   Simulator, Profile, MonthlyGoal, EmissionFactors, Notifications, Report
├── components/     # reusable pieces: Button, Card, Input, EmptyState, StatCard, charts/...
├── layouts/        # AppLayout (sidebar/topbar), AuthLayout
├── services/       # api.js (all calls to the backend in one place)
├── context/        # AuthContext (who is logged in + token)
└── utils/          # formatKg, formatDate
```

### 2.5 Branch & Pull Request routine

Branches: `feat/dashboard-charts`, `fix/navbar-mobile`, `chore/setup-client`, `docs/ui-style-guide`. **Never** `week1`.
Full step-by-step and the PR template: [Playbook §8](00_TEAM_PLAYBOOK.md#8-git--pull-request-workflow).

- [ ] My first PR (`chore/setup-client`) is open, reviewed by Alfi, and merged

---

## 3. Your 8-Week Roadmap (Week-by-Week Action Plan)

> ⭐ = must finish this week (MVP). ➕ = nice to have if time allows.

### Week 1: Planning & Setup
**Goal:** the frontend runs for everyone, and the team agrees what each screen looks like.

- [ ] ⭐ Install everything in §2.1 and clone the repo
- [ ] ⭐ First push + repo-owner setup (§2.2): invites, branch protection, PR template, labels
- [ ] ⭐ Create the GitHub **Project board** (`To Do`, `In Progress`, `In Review`, `Done`) and add the Week 1–2 cards for everyone
- [ ] ⭐ `chore/setup-client`: Vite + React + Tailwind + Router running
- [ ] ⭐ Figma **low-fidelity wireframes** (boxes + labels are enough) for **all 17 pages** in [Playbook §12](00_TEAM_PLAYBOOK.md#12-frontend-pages-who-builds-what). Each owner can refine their own pages later, but the team needs one shared picture now.
- [ ] ⭐ Write `docs/ui-style-guide.md`: 1 primary colour (a calm green), 1 accent, grey scale, font sizes, button styles, card style, spacing rule (e.g. "use `p-4`/`gap-4`"). Asma and Rajani will copy these patterns.
- [ ] Review Rajani's use-case diagram against your wireframes. Does every use case have a screen?
- [ ] 📚 Learn: React components & props, `useState`, Tailwind basics ([react.dev/learn](https://react.dev/learn), [Tailwind docs](https://tailwindcss.com/docs))

**Deliverable:** `npm run dev` works on all four laptops; wireframes linked in `docs/`.

### Week 2: Authentication
**Goal:** a real user can register, log in, finish profile setup and set a monthly goal.

- [ ] ⭐ **Landing page** (`/`): hero line, 3 feature cards (Track · Understand · Reduce), "Get started" → register, "Sign in" → login. Keep it simple; polish it in Week 6.
- [ ] ⭐ `AuthLayout` + **Sign-in** and **Create account** pages (name, email, password, confirm password, inline error messages)
- [ ] ⭐ `AppLayout`: sidebar/topbar with links to every page in Playbook §12 (create empty placeholder pages so each owner has a file to start from)
- [ ] ⭐ Shared components: `Button`, `Card`, `Input`, `Select`. Everyone else builds their pages from these.
- [ ] ⭐ `services/api.js`: one place that adds `Authorization: Bearer <token>` to every request
- [ ] ⭐ `AuthContext`: stores the token after login; **protected routes** redirect to `/login` when logged out
- [ ] ⭐ After first login, if `onboarded` is false → send the user to Asma's **Profile** page → then Asma's **Monthly Goal** page → then the Dashboard. You own the redirect logic; Asma owns the two pages.
- [ ] ⭐ Deploy `client/` to **Vercel** (import repo → Root Directory `client` → add `VITE_API_URL` env var). It's fine if the backend isn't connected yet; this is the "hello world" deploy.
- [ ] Review Asma's Profile and Monthly Goal PRs: give kind, specific feedback on styling
- [ ] 📚 Learn: React Router, `useEffect`, `fetch`/Axios, what a JWT is

> 💡 **Claude prompt:** *"Don't write code yet. Plan how to add protected routes to @client/src using React Router and an AuthContext that stores the token from POST /api/auth/login (see docs/00_TEAM_PLAYBOOK.md §5). List the files and explain the flow."*

**Deliverable:** on the deployed site, register → login → profile setup → goal → lands on an empty dashboard.

### Week 3: Activity Tracking *(start pairing on backend)*
**Goal:** users can add activities and see the kg CO₂e of each. Alfi builds the Transport, Electricity and Food pages this week (as well as the API), so your job is to make that fast for him.

- [ ] ⭐ Shared form pieces for activity pages: `NumberInput` (with unit label), `DateInput`, `FormCard`, a `KgPreview` badge (*"≈ 1.23 kg CO₂e"*). Alfi's three pages and Asma's pages reuse them.
- [ ] ⭐ Sidebar: an **Add activity** group with Transport / Electricity / Food links
- [ ] ⭐ Make sure every page uses Rajani's `EmptyState` and a shared loading spinner
- [ ] ⭐ **Pair with Alfi (Wed):** help on his activity pages (frontend), and he walks you through the `POST /api/activities` route (backend). Be able to explain where `kg_co2e` is calculated.
- [ ] Review Asma's **Emission Factors** page PR
- [ ] Run Thursday integration: merge PRs in order (backend first, then frontend), click through the whole flow on `main`
- [ ] 📚 Learn: how a request travels: React → Express route → Supabase → back

**Deliverable:** on `main`, adding "12 km by bus" on the Transport page saves it with its kg CO₂e.

### Week 4: Dashboard ⭐ MVP milestone week
**Goal:** the dashboard tells the user their story at a glance.

- [ ] ⭐ **Stat cards** (with Rajani): Total this month, Transport, Electricity, Food
- [ ] ⭐ **Category breakdown** chart (Recharts `PieChart` or horizontal `BarChart`)
- [ ] ⭐ **Trend** chart with a Daily / Weekly / Monthly toggle (`LineChart` or `AreaChart`)
- [ ] ⭐ **Goal gauge:** actual vs. monthly target as a progress bar (green → amber → red)
- [ ] ⭐ Empty state for new users: *"Log your first activity to see your footprint"* + button
- [ ] ⭐ Check the deployed site: auth + activities + dashboard all work **on Vercel**, not just locally
- [ ] ➕ Tooltips that show exact kg values; responsive layout on a phone-width screen
- [ ] 📚 Learn: Recharts basics (<https://recharts.org>). Keep chart colours consistent: one colour per category (Transport / Electricity / Food) everywhere in the app.

> 💡 **Claude prompt:** *"Using Recharts and our style guide @docs/ui-style-guide.md, plan a category-breakdown chart for the data shape returned by GET /api/emissions/summary. Explain which chart type fits best and why before writing code."*

**Deliverable:** a new user sees the empty state; a user with data sees cards, breakdown, trend and goal progress.

### Week 5: AI Insights hub *(pair on ML integration)*
**Goal:** one clear **AI Insights** page that answers "what's next and what should I do?" at a glance. Rajani builds the detailed Forecast, Anomalies and Recommendations pages; your hub summarises them and links to each.

- [ ] ⭐ **Forecast summary card:** "Next week ≈ X kg CO₂e (last-week baseline: Y kg)" + a small sparkline → links to `/insights/forecast`
- [ ] ⭐ **Spike summary card:** number of alerts + the newest one's explanation → links to `/insights/anomalies`
- [ ] ⭐ **Top contributors:** the 3 biggest sources this month, with % of total (this lives only on your page)
- [ ] ⭐ **Top 3 recommendations** preview → links to `/insights/recommendations`
- [ ] ⭐ "Not enough data yet" message when the user has < 4 weeks of history
- [ ] Agree with Rajani on a shared chart colour per category so the hub and her pages match
- [ ] ⭐ **Pair with Alfi (Wed):** follow `GET /api/insights` from Express to the FastAPI `/forecast` call. You should be able to draw this flow on a whiteboard.
- [ ] 📚 Learn: what a Random Forest is (one paragraph level), and what MAE means

**Deliverable:** the Insights hub works for a seeded test user with 8+ weeks of data, and every card links to Rajani's detail page.

### Week 6: Integration week for Simulator & Report (you support, others own)
**Goal:** Rajani's **What-If Simulator** and Asma's **Monthly Report** land smoothly. Use the spare time to polish your own pages.

- [ ] ⭐ Help Rajani with the **Before vs After** bar chart on her Simulator page (Recharts tips, colours)
- [ ] ⭐ **Pair with Asma (Wed):** print styles for her **Monthly Report** page: `window.print()` + Tailwind `print:hidden` for the sidebar and buttons, fits A4
- [ ] ⭐ Dashboard: add a "Saved so far" stat from completed recommendations (Rajani's "Mark as done")
- [ ] ⭐ **Landing page polish:** real screenshots of the app, clear call to action
- [ ] ➕ Replace print with `jsPDF` only if everything else is done
- [ ] 📚 Learn: controlled forms, lifting state up (read Rajani's simulator code with her)

**Deliverable:** simulator, action tracker and a printable monthly report all work on the deployed site.

### Week 7: Integration & Testing
**Goal:** it works every time, on every screen size.

- [ ] ⭐ Full click-through of the **Definition of Success** flow (Playbook §11) on the deployed site, twice, with a fresh account each time
- [ ] ⭐ Fix every UI bug Rajani logs with label `frontend` (highest priority first)
- [ ] ⭐ Responsive check at phone (375px), tablet, laptop widths
- [ ] ⭐ Consistent loading / error / empty states on **every** page
- [ ] Basic accessibility: every input has a label, buttons have readable text, colour isn't the only signal
- [ ] Ask Claude for a review of `client/` (template in Playbook §9) and fix the top issues

**Deliverable:** zero open `critical` frontend bugs.

### Week 8: Deployment & Submission
**Goal:** a polished demo and confident viva.

- [ ] ⭐ Final UI polish pass: spacing, alignment, typos, favicon, page titles
- [ ] ⭐ Take clean **screenshots** of every page (for the report and slides)
- [ ] ⭐ Write the **demo script** with Rajani: a 5-minute story using a prepared demo account with realistic data
- [ ] ⭐ Write the Frontend section of the final report (architecture, pages, key components, libraries)
- [ ] ⭐ Rehearse the demo twice. Wake Render up 2 minutes before!
- [ ] ⭐ Go through §5 (viva checklist) with the team

---

## 4. Pairing & Support Plan

### Your pairing schedule

| Week | Wednesday pair | What you do together | Thursday integration role |
|---|---|---|---|
| 1 | **Rajani** | Match wireframes to use cases and the SRS | Run the "can everyone start the app?" check |
| 2 | **Asma** | Teach her the style guide; build Profile form side by side | Drive: connect login UI to Alfi's API |
| 3 | **Alfi** | You help on his activity pages; he teaches you the activity route + calculation | Drive frontend merge; click-through on `main` |
| 4 | **Rajani** | Stat cards + empty states into the dashboard | Drive; check Vercel deploy |
| 5 | **Alfi** | Trace `/api/insights` → FastAPI and back | Drive; Insights page with real data |
| 6 | **Asma** | Print styles for her Monthly Report page | Drive; simulator + report integration |
| 7 | **Rajani** | Bug bash on UI bugs | Run full regression with the team |
| 8 | **Rajani** | Demo script + slides screenshots | Final rehearsal |

### You as the helper
Alfi, Asma and Rajani are all building pages inside *your* frontend. Make it easy for them:
- [ ] Give each of them a **"good first component"** with a screenshot of what it should look like
- [ ] Review their PRs within 24 hours, with one thing they did well + one thing to improve
- [ ] Never silently rewrite their code. Suggest the change and let them make it.

### Getting help early
1. Stuck **30 min** → ask Claude with the **Debug** template (Playbook §9).
2. Still stuck **30 more min** → message Alfi (backend/data issues) or the team chat (anything else) with: what you tried, the exact error, a screenshot.
3. Unsure about a design choice → put a quick Figma frame in the team chat and ask *"A or B?"*

---

## 5. Viva & Final Defense Readiness Checklist

> Every member must be able to explain all of this **without notes** by Week 8. Practice explaining each one out loud in 2–3 sentences.

### Core concepts (everyone)
- [ ] **Frontend:** what React components, props and state are; how a page fetches data; how protected routes work
- [ ] **Backend:** what Express does; what a route, middleware and HTTP status code (200, 201, 400, 401, 404, 500) are
- [ ] **Database:** the 10 tables and how they relate; why we chose Supabase (Postgres) over MongoDB
- [ ] **Auth:** register → login → JWT → `Authorization` header → middleware checks it → `user_id` used in queries
- [ ] **Carbon formula:** `kg CO₂e = quantity × factor`; one worked example per category; where our Bangladesh factors come from
- [ ] **ML baseline:** what the Random Forest predicts, what the "last week" baseline is, what MAE/RMSE/R² mean, and our honest result
- [ ] **Anomaly & recommendations:** the mean + 2·std rule; how savings are estimated and ranked
- [ ] **Testing:** how we tested (QA checklists, Postman, calculation test cases), and one bug we found and fixed
- [ ] **Deployment:** what runs on Vercel, what runs on Render, why the first request can be slow

### Your role-specific questions (be ready for these)
- [ ] "Walk us through what happens when a user clicks **Save** on an activity", from the button to the database and back
- [ ] "Why Recharts? Why this chart type for this data?"
- [ ] "How do you handle a user with no data?"
- [ ] "How does the frontend know the user is logged in? What happens when the token expires?"
- [ ] "Where are the API calls made, and why in one file?"
- [ ] "How do the AI Insights hub and the Forecast / Anomalies / Recommendations pages fit together?"
- [ ] "How did four people build one consistent-looking frontend?" *(shared components + style guide)*

> 🎯 **Practice:** use the **Viva prep** prompt from Playbook §9 on `client/` once a week from Week 5.
