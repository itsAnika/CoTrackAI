# 📐 Rajani's Guide: SRS, Diagrams, Presentational UI, QA & Demo

> **Stack update:** the database is **MongoDB Atlas** (not Supabase), with login done in Express (bcrypt + JWT cookie). Where this guide says Supabase, read MongoDB. Your task list in `docs/tasks/` is always the current plan.

> **Your role in one line:** you make sure coTrack AI is **well-specified, well-tested and well-presented**. You're the team's quality guardian and storyteller.
>
> 📎 Shared reference: [00_TEAM_PLAYBOOK.md](00_TEAM_PLAYBOOK.md). Each week below tells you which part to read; you don't need it all at once.
> 📝 This guide is a living document. If a step is confusing, that's a bug in the guide. Tell Anika and we'll fix it together.

---

## 1. Role Overview & Why Your Work Matters

### What you own

| Area | What that means | Why it's important |
|---|---|---|
| **SRS** (Software Requirements Specification) | The official description of what coTrack AI must do | It's a graded document, and it's the "contract" the whole team builds against |
| **Diagrams** | Use-case diagram, ER diagram, architecture diagram | Examiners *love* diagrams. They prove we designed before coding. |
| **Your pages** | Forecast, Anomalies, Recommendations, What-If Simulator (see below) | These are the "AI" in coTrack AI, the pages examiners will ask about most |
| **Shared components** | `EmptyState`, `StatCard`, `AnomalyAlertCard`, `RecommendationCard` | Small, self-contained, and everyone reuses them |
| **QA / testing checklists** | A step-by-step checklist for every feature | Turns "I think it works" into "we proved it works" |
| **Bug tracking** | Logging clear bugs on GitHub Issues | Bugs that aren't written down don't get fixed |
| **Demo & viva prep** | Slides, demo script, viva Q&A bank | This is the final impression of 8 weeks of work |

### 🖥️ Your pages

| Page | Route | Week | What it shows |
|---|---|---|---|
| **Forecast** | `/insights/forecast` | 4–5 | Line chart: last ~8 weeks (actual) + next week (predicted, dashed) + the last-week baseline, with a plain-English sentence explaining it |
| **Anomalies** | `/insights/anomalies` | 5 | List of spike alerts (`AnomalyAlertCard`), each with its explanation, e.g. *"Transport was 38 kg this week vs your usual 15 kg."* |
| **Recommendations** | `/insights/recommendations` | 5–6 | Ranked tips (`RecommendationCard`) with estimated savings + **"Mark as done"** + a Completed list with total saved |
| **What-If Simulator** | `/simulator` | 6 | Pick one of your activities → pick an alternative → Before vs After bar chart + "You'd save X kg CO₂e". Nothing is changed. |

Anika's **AI Insights** page is the hub that links to your three insights pages, so agree on colours and wording with her. Each page is built in **two steps**: first with fake (hard-coded) data so it looks right, then connected to the real API. Full page split: [Playbook §12](00_TEAM_PLAYBOOK.md#12-frontend-pages-who-builds-what).

### Your growth path
You're starting from zero, and that's completely fine. Your tasks are **structured**: each has a template, a checklist and a clear "done when". By Week 8 you'll understand the project from the requirement all the way to the test result, which is exactly the "big picture" view examiners ask about.

> 🌱 **Rule for you:** small and finished beats big and stuck. A presentational component is just a nice-looking box that shows data it's given. You can absolutely do this.

---

## 2. Step-by-Step Local Setup & Tools Checklist

Do these **one at a time**. Ask Anika to sit with you on a call for setup. Everyone needs help with setup.

### 2.1 Install the basics

- [ ] **VS Code**: <https://code.visualstudio.com> → install with default options
- [ ] **Git**: <https://git-scm.com/download/win> → install with default options
- [ ] In VS Code → **Terminal → New Terminal**, type (with your own name/email):
  ```bash
  git config --global user.name "Rajani Your-Surname"
  git config --global user.email "the-email-you-use-on-github@example.com"
  ```
- [ ] **Node.js LTS**: <https://nodejs.org> → **LTS** button → install. Check:
  ```bash
  node -v
  ```
  ✅ You should see something like `v22.x.x` or `v24.x.x`.
- [ ] **VS Code extensions:** **Claude Code**, **Tailwind CSS IntelliSense**, **Prettier**, **Markdown All in One**, **Draw.io Integration** (lets you edit diagrams inside VS Code)

### 2.2 Accounts

- [ ] GitHub account → send your username to Anika → accept the invite
- [ ] **GitHub Student Developer Pack**: <https://education.github.com/pack>
- [ ] **Figma** (Education plan), **draw.io** (<https://app.diagrams.net>, no account needed), **dbdiagram.io** (free), **Canva** (Education) or Google Slides
- [ ] Claude Pro / Claude Code: sign in inside VS Code (see [Playbook §9](00_TEAM_PLAYBOOK.md#9-using-claude-code-pro-well))

### 2.3 Get the project on your laptop

```bash
cd Documents
git clone https://github.com/itsAnika/CoTrackAI.git
cd CoTrackAI
code .
```

### 2.4 Run the frontend (from Week 2)

```bash
cd client
npm install        # first time only, or when a library was added
npm run dev
```
- [ ] Open <http://localhost:5173>. The app runs. 🎉

### 2.5 Your Git routine (keep this open)

```bash
git checkout main
git pull
git checkout -b docs/srs-draft          # a NEW branch for THIS task
# … do your work, save files …
git status
git add docs/SRS.md
git commit -m "docs: add SRS sections 1-2"
git push -u origin docs/srs-draft
```
Then on GitHub: **Compare & pull request** → paste the template from [Playbook §8](00_TEAM_PLAYBOOK.md#pr-description-template-copy-paste) → pick a reviewer → **Create pull request** → move your card to **In Review**.

**Branch names you'll use:** `docs/srs-draft`, `docs/use-case-diagram`, `feat/empty-state`, `feat/forecast-page`, `feat/anomalies-page`, `feat/recommendations-page`, `feat/simulator-page`, `test/auth-qa-checklist`, `docs/slides`. ❌ Never `week1` or `rajani`.

> 🆘 If Git shows "conflict" or "rejected": **stop**, don't force anything, screenshot it, message Alfi or Anika.

---

## 3. Your 8-Week Roadmap (Week-by-Week Action Plan)

> ⭐ = must finish. ➕ = only if you have time. Each week ends with **"Done when"**.

### Week 1: SRS draft + Use-case & ER diagrams
📖 Read: the [README](../README.md) workflow and [Playbook §4](00_TEAM_PLAYBOOK.md#4-data-model-the-10-supabase-tables)

**Day-by-day micro-steps**
- [ ] **Mon:** Setup (§2). Join the planning call; write down every feature mentioned.
- [ ] **Tue:** Create `docs/SRS.md` from the template below; fill sections 1–2.
- [ ] **Wed (pair with Anika):** compare her wireframes with your use cases. Every use case needs a screen.
- [ ] **Thu:** Use-case diagram in draw.io → save as `docs/diagrams/use-case.drawio` **and** export `use-case.png`
- [ ] **Fri:** ER diagram from Playbook §4 (dbdiagram.io or draw.io) → `docs/diagrams/er.png`. Ask Alfi to check it matches his tables.
- [ ] **Sat:** PR `docs/srs-draft` 🎉

**📋 Copy-paste template: `docs/SRS.md`**
```markdown
# Software Requirements Specification: coTrack AI
Version 0.1 · Date: YYYY-MM-DD · Authors: Rajani (lead), team

## 1. Introduction
### 1.1 Purpose
### 1.2 Scope (what coTrack AI does and does NOT do)
### 1.3 Definitions (CO₂e, emission factor, baseline, anomaly …)
### 1.4 References (roadmap, emission-factor sources)

## 2. Overall Description
### 2.1 Product perspective (architecture diagram)
### 2.2 User classes (e.g. student, household head)
### 2.3 Operating environment (browser, Vercel, Render, Supabase)
### 2.4 Assumptions & constraints (free tier, synthetic ML data, Bangladesh factors)

## 3. Functional Requirements
| ID | Requirement | Priority | Week |
|---|---|---|---|
| FR-01 | The user shall register with name, email and password. | Must | 2 |
| FR-02 | The user shall log in and receive a session token. | Must | 2 |
| FR-03 | The user shall set city, household size and transport modes. | Must | 2 |
| FR-04 | The user shall set a monthly goal as % reduction or kg CO₂e cap. | Must | 2 |
| FR-05 | The user shall add, view, edit and delete transport, electricity and food activities. | Must | 3 |
| FR-06 | The system shall calculate kg CO₂e = quantity × emission factor. | Must | 3 |
| … | … | … | … |

## 4. Non-Functional Requirements
| ID | Requirement |
|---|---|
| NFR-01 | Passwords are never stored in plain text. |
| NFR-02 | A user can only access their own data. |
| NFR-03 | Pages are usable on a 375px-wide phone screen. |

## 5. Use Cases
(diagram + one description per use case, using the use-case template)

## 6. Data Model
(ER diagram + table list)
```

**📋 Use-case description template** (one per use case: Register, Log in, Set up profile, Set goal, Log activity, View dashboard, View insights, Run what-if, Complete action, Download report)
```markdown
### UC-05: Log an activity
- **Actor:** Registered user
- **Precondition:** User is logged in and onboarded
- **Main flow:** 1. User opens Add Activity. 2. Chooses a category. 3. Enters quantity and date. 4. Clicks Save. 5. System calculates kg CO₂e and shows it in history.
- **Alternative flow:** 3a. Quantity ≤ 0 → system shows an error.
- **Postcondition:** Activity and its emission record are saved.
```

> 💡 **Claude prompt:** *"I'm writing the SRS for coTrack AI. Read @README.md and @docs/00_TEAM_PLAYBOOK.md. List functional requirements I may have missed compared to my draft @docs/SRS.md. Don't edit the file. Just list them with a short reason."*

✅ **Done when:** SRS v0.1 + use-case + ER diagrams merged; Alfi confirmed the ER matches.

---

### Week 2: Auth QA checklist + EmptyState component
📖 Read: [Playbook §5](00_TEAM_PLAYBOOK.md#5-api-contract) (Week 2 rows) and Anika's `docs/ui-style-guide.md`

**Task A: QA checklist** (branch `test/auth-qa-checklist`)
- [ ] **Wed (pair with Alfi):** he shows each auth endpoint in Postman; you write down what *should* happen.
- [ ] Create `docs/testing/QA_CHECKLIST.md` with this template:

**📋 Copy-paste template**
```markdown
# QA Checklist: coTrack AI

## Feature: Registration & Login
Tester: ____ · Date: ____ · Environment: local / deployed

| ID | Steps | Expected result | Pass/Fail | Issue # |
|---|---|---|---|---|
| QA-AUTH-01 | Register with valid name, email, password | Redirected to the Profile page (first-time setup) | | |
| QA-AUTH-02 | Register with an email already used | Clear error message, no crash | | |
| QA-AUTH-03 | Password shorter than 8 characters | Error shown under password field | | |
| QA-AUTH-04 | Log in with wrong password | "Incorrect email or password" | | |
| QA-AUTH-05 | Open /dashboard while logged out | Redirected to /login | | |
| QA-AUTH-06 | Log out, press browser Back | Cannot see private pages | | |
| QA-AUTH-07 | Refresh the page while logged in | Still logged in | | |
```

**Task B: `EmptyState` component** (branch `feat/empty-state`). Your first React component!

It shows: an icon/emoji, a title, a short message, and an optional button. It receives these as **props** (inputs), so any page can reuse it:

| Prop | Example |
|---|---|
| `icon` | 🌱 |
| `title` | "No activities yet" |
| `message` | "Log your first trip, meal or electricity bill to see your footprint." |
| `actionLabel` | "Add activity" |
| `onAction` | what happens when the button is clicked |

- [ ] Ask Claude to explain props first (prompt below), then build it in `client/src/components/EmptyState.jsx`
- [ ] Show it temporarily on a page to check it looks right; take a screenshot for the PR

> 💡 **Claude prompt:** *"I'm a complete beginner in React. First explain what 'props' are with a tiny example. Then help me build a presentational EmptyState component in @client/src/components with props icon, title, message, actionLabel, onAction, using Tailwind and @docs/ui-style-guide.md. Add a comment above each part explaining it."*

✅ **Done when:** QA checklist (auth) merged and run once; EmptyState merged and used by Anika.

---

### Week 3: Calculation test cases + bug logging
📖 Read: [Playbook §6](00_TEAM_PLAYBOOK.md#6-the-carbon-formula) and Asma's `docs/emission_factors_bd.md`

**Task A: Calculation test cases** (branch `test/calculation-cases`). Work them out **by hand** with a calculator.
- [ ] **Wed (pair with Asma):** you write the cases, she runs them in Postman.

**📋 Copy-paste template** (add to `docs/testing/calculation_tests.md`)
```markdown
| ID | Category | Subtype | Quantity | Factor (from table) | Expected kg CO₂e (by hand) | App shows | Pass? |
|---|---|---|---|---|---|---|---|
| CALC-01 | transport | bus | 12 km | | 12 × f = | | |
| CALC-02 | transport | rickshaw | 5 km | 0 | 0 | | |
| CALC-03 | electricity | grid | 150 kWh | | | | |
| CALC-04 | food | beef_meal | 4 meals | | | | |
| CALC-05 | transport | bus | 0 km | – | error message | | |
| CALC-06 | transport | bus | -3 km | – | error message | | |
| CALC-07 | edit | bus 12 → 20 km | | | new value | | |
| CALC-08 | summary | 3 activities above | | | sum of all | | |
```

**Task B: QA checklist for Activities.** Add a section to `QA_CHECKLIST.md`: add / view / filter / edit / delete / empty history / delete confirmation.

**Task C: Log bugs as GitHub Issues.** Repo → **Issues → New issue**:

**📋 Bug report template**
```markdown
**Title:** [Bug] Activity total doesn't update after edit

**Steps to reproduce**
1. Log in as test user
2. Add 12 km bus
3. Edit it to 20 km

**Expected:** kg CO₂e updates to 20 × factor
**Actual:** still shows the old value
**Where:** local / deployed · Browser: Chrome
**Screenshot:** (paste)
**Severity:** critical / major / minor
```
Add labels (`bug` + `frontend`/`backend`/`ml`) and put it on the board in **To Do**.

✅ **Done when:** 8+ calculation cases written and run; Activities QA section done; bugs logged.

---

### Week 4: Forecast page (fake data) + StatCard + Dashboard QA
- [ ] **Wed (pair with Anika):** build `StatCard` together: props `label`, `value`, `unit`, `icon`, optional `trend` (e.g. "▼ 12% vs last month")
- [ ] Anika uses four of them on the Dashboard (Total, Transport, Electricity, Food)
- [ ] ⭐ **Forecast page, step 1 (fake data)** (branch `feat/forecast-page`):
  - [ ] Make a small fake array of 8 weeks, e.g. `{ week: "Nov 3", actual: 42 }`, plus one predicted week
  - [ ] Recharts `LineChart`: solid line for actual weeks, **dashed** line for the predicted week
  - [ ] Two `StatCard`s under the chart: "Forecast next week" and "Baseline (= last week)"
  - [ ] One sentence explaining it: *"We predict about X kg next week. If nothing changed from last week, it would be Y kg."*
  - [ ] Ask Anika which chart colours to use

> 💡 **Claude prompt:** *"I'm a complete beginner. Help me build a Forecast page in @client with a Recharts LineChart from fake data: 8 weeks of actual kg CO₂e and 1 predicted week shown as a dashed line. Explain what each Recharts component does (LineChart, XAxis, Line…) before writing it. Use @docs/ui-style-guide.md."*
- [ ] Add a **Dashboard** section to `QA_CHECKLIST.md`:
  - [ ] new user sees empty state, not broken charts
  - [ ] totals match the sum in Activity History (check by hand!)
  - [ ] category breakdown adds up to the total
  - [ ] goal progress shows the right % and colour
  - [ ] Daily / Weekly / Monthly toggle changes the chart
- [ ] Update the SRS with any requirement that changed (keep a **Version history** table at the top)

✅ **Done when:** StatCard merged; Forecast page (fake data) merged; Dashboard QA run on the **deployed** site.

---

### Week 5: Forecast (live), Anomalies & Recommendations pages
> This is your biggest week. Do the steps **in order**; each one is small.

- [ ] ⭐ **Forecast page, step 2:** replace the fake array with data from `GET /api/insights` (ask Alfi for the response shape on Monday). Show *"Not enough data yet: log at least 4 weeks"* when there's no forecast.
- [ ] ⭐ `AnomalyAlertCard` component: props `category`, `observedKg`, `expectedKg`, `explanation` → a soft amber warning box
- [ ] ⭐ **Anomalies page** (branch `feat/anomalies-page`): list of `AnomalyAlertCard`s, newest first; empty state *"No unusual spikes. Nice and steady! 🌿"*
- [ ] ⭐ `RecommendationCard` component: props `rank`, `title`, `category`, `estSavingKg`, `status`, `onComplete` → "#1 · Take the bus instead of a car · saves ≈ 8.4 kg CO₂e/week · [Mark as done]"
- [ ] ⭐ **Recommendations page** (branch `feat/recommendations-page`): ranked list of open tips (the "Mark as done" button can do nothing until next week)
- [ ] Build each with **fake data first**, then connect to `GET /api/insights`
- [ ] **Wed (pair with Asma):** check your Anomalies page against her 3 scenarios (normal / spike / new user)
- [ ] Add an **AI Insights** section to `QA_CHECKLIST.md` (forecast shown, baseline shown, "not enough data" case, alerts make sense, recommendations sorted by saving, hub links open the right page)

✅ **Done when:** all three pages show real data and Anika's hub links to them.

---

### Week 6: What-If Simulator page + "Mark as done"

**Task A: What-If Simulator page** (branch `feat/simulator-page`)

| Step on the page | What the user does | What you show |
|---|---|---|
| 1 | Picks one of their activities from a dropdown (`GET /api/activities`) | "20 km by car (petrol), 3 Dec" |
| 2 | Picks an alternative in the **same category** (e.g. bus, CNG, rickshaw) | the options from `GET /api/emission-factors` |
| 3 | Clicks **Compare** → `POST /api/simulations` | Before vs After **bar chart** + big text *"You'd save 3.1 kg CO₂e"* |
| 4 | — | A note: *"This is a what-if. Your real activity hasn't changed."* |

- [ ] Build the layout + bar chart with fake numbers first (Anika helps with the chart)
- [ ] **Wed (pair with Alfi):** connect it to `POST /api/simulations` (you make the change, he guides)
- [ ] Check in Activity History that the real activity is **unchanged** after simulating

**Task B: "Mark as done" on your Recommendations page**
- [ ] Button → `PATCH /api/recommendations/:id` with `{status: "completed"}` → card moves to a **Completed** section → remaining tips re-ranked → "Total saved: X kg CO₂e" at the top

**Task C:** Add **What-If** and **Recommendations** sections to `QA_CHECKLIST.md`

✅ **Done when:** simulator works on the deployed site; completing a tip updates the list and total saved.

---

### Week 7: Full QA run & bug triage
- [ ] ⭐ Run the **entire** `QA_CHECKLIST.md` on the **deployed** site with a fresh account
- [ ] ⭐ Log every failure as an Issue with the bug template; mark severity honestly
- [ ] ⭐ Run Monday's **bug triage**: sort Issues by severity, make sure each has an owner
- [ ] ⭐ Re-test fixed bugs and close them (comment "Verified on deployed site ✅")
- [ ] **Wed (pair with Anika):** UI bug bash on phone-width screens
- [ ] Write `docs/testing/TEST_REPORT.md`: how many tests, how many passed, bugs found/fixed, known limitations

✅ **Done when:** zero open `critical` bugs; test report drafted.

---

### Week 8: Slides, viva Q&A bank, final report
- [ ] ⭐ **Slides** (Canva / Google Slides), about 12–15 slides:

| # | Slide | Owner of content |
|---|---|---|
| 1 | Title, team, roles | Rajani |
| 2 | Problem: why personal carbon tracking in Bangladesh? | Rajani |
| 3 | Solution & key features | Anika |
| 4 | Architecture diagram | Alfi |
| 5 | Database / ER diagram | Rajani |
| 6 | Carbon formula + Bangladesh factors | Asma |
| 7 | Live demo (or screenshots as backup) | Anika |
| 8 | ML: forecast vs baseline results table | Alfi |
| 9 | Forecast, anomalies, recommendations, what-if | Rajani / Alfi |
| 10 | Testing summary | Rajani / Asma |
| 11 | Challenges & what we learned | Everyone |
| 12 | Limitations & future work | Everyone |
| 13 | Thank you / Q&A | Rajani |

- [ ] ⭐ **Demo script** with Anika: a 5-minute story, with screenshots as a **backup** in case the internet fails
- [ ] ⭐ **Viva Q&A bank** `docs/VIVA_QA.md`: collect 30+ likely questions with short answers, tagged by who answers first:
  ```markdown
  | # | Question | Short answer (2–3 sentences) | First answerer | Backup |
  |---|---|---|---|---|
  | 1 | Why Supabase instead of MongoDB? | … | Alfi | Rajani |
  ```
- [ ] ⭐ **Assemble the final report**: collect everyone's sections, consistent headings, numbered figures, table of contents
- [ ] ⭐ Run 2 mock vivas: each member asks the others 5 questions from the bank

---

## 4. Pairing & Support Plan

| Week | Wednesday pair | What you'll do | Thursday integration |
|---|---|---|---|
| 1 | **Anika** | Wireframes ↔ use cases ↔ SRS | Present SRS + diagrams to the team |
| 2 | **Alfi** | Auth endpoints → QA checklist | Run the auth QA checklist live |
| 3 | **Asma** | Calculation test cases (you write, she runs) | Log bugs as Issues |
| 4 | **Anika** | StatCard + Forecast chart colours | Dashboard QA on deployed site |
| 5 | **Asma** | Anomaly scenarios ↔ your Anomalies page | Your 3 insights pages with real data |
| 6 | **Alfi** | Simulator page ↔ simulations API | Simulator + "Mark as done" end-to-end |
| 7 | **Anika** | UI bug bash | Full QA run |
| 8 | **Anika** | Demo script + slides | Final rehearsal |

### How to ask for help (without getting stuck)

1. **Try for 30 minutes.** Re-read the step; ask Claude (prompt below).
2. **Still stuck?** Post in the team chat. Asking early saves everyone time:

```
🆘 Stuck on: <task / card name>
What I'm trying to do: …
What I tried: 1) … 2) …
What happens (exact error / screenshot): …
Branch: feat/…
```

3. **Who to ask:** components & styling → **Anika** · API / database / Git → **Alfi** · test data & Postman → **Asma** (you two are the testing team!)

> 💡 **Claude "explain-it" prompt:** *"I'm a complete beginner. Explain this in simple words, then tell me the single next thing I should check. Don't change any files: <paste error or question>"*

---

## 5. Viva & Final Defense Readiness Checklist

> Practise explaining each item **out loud in 2–3 sentences**. From Week 5, use the **Viva prep** prompt from [Playbook §9](00_TEAM_PLAYBOOK.md#prompt-templates) once a week.

### Core concepts (everyone)
- [ ] **Frontend:** what a React component and props are; presentational vs. "smart" components
- [ ] **Backend:** what an API endpoint is; what 200, 201, 400, 401, 404 mean
- [ ] **Database:** the 10 tables in one sentence each; one relationship from the ER diagram
- [ ] **Auth:** register → login → token → token sent with every request → backend checks it
- [ ] **Carbon formula:** `kg CO₂e = quantity × factor`, with one worked example per category
- [ ] **ML baseline:** what we predict, what the "last week" baseline is, what MAE means, why synthetic data limits our claims
- [ ] **Anomalies & recommendations:** what counts as a spike; how savings are estimated and ranked
- [ ] **Testing:** QA checklists, calculation tests, Postman, bug tracking, and the numbers in our test report
- [ ] **Deployment:** Vercel = website, Render = backend + ML, Supabase = database

### Your role-specific questions (you'll likely be asked)
- [ ] "Walk us through your use-case diagram. Who are the actors?"
- [ ] "Explain one relationship in your ER diagram and why it's one-to-many."
- [ ] "What's the difference between functional and non-functional requirements? Give one of each."
- [ ] "How did you test the carbon calculation? Show one test case."
- [ ] "What was the most serious bug you found, and how was it fixed?"
- [ ] "How do you know the app works for a brand-new user?" *(empty states!)*
- [ ] "Explain your Forecast chart. What's the dashed line, and what is the baseline?"
- [ ] "How is the What-If simulator non-destructive? How did you check?"
- [ ] "What happens to the list when a user marks a recommendation as done?"
