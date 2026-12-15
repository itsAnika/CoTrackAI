# 🔬 Asma's Guide: Emission Data, Forms, API Testing & ML Datasets

> **Stack update:** the database is **MongoDB Atlas** (not Supabase), with login done in Express (bcrypt + JWT cookie). Where this guide says Supabase, read MongoDB. Your task list in `docs/tasks/` is always the current plan.

> **Your role in one line:** you make sure coTrack AI's numbers are **real, sourced and tested**, and you build the forms where users enter their data.
>
> 📎 Shared reference: [00_TEAM_PLAYBOOK.md](00_TEAM_PLAYBOOK.md). You don't need to read it all at once. Each week below tells you which part to read.
> 📝 This guide is a living document. If a step is confusing, that's a bug in the guide, not in you. Tell Anika and we'll fix it.

---

## 1. Role Overview & Why Your Work Matters

### What you own

| Area | What that means | Why it's important |
|---|---|---|
| **🇧🇩 Bangladesh emission factors** | Research and document how much CO₂e each activity produces in Bangladesh (bus per km, grid electricity per kWh, beef per meal…) | **Every single number in the app comes from your table.** Wrong factor = wrong app. |
| **Seed data** | Turn your research into a JSON file the backend loads | Connects your research to the real database |
| **Your pages** | Profile, Monthly Goal, Emission Factors, Notifications, Monthly Report (see below) | Setup, goals, transparency and the final report all go through your pages |
| **API testing** | Test every endpoint in Postman with a checklist | You catch bugs before the examiner does |
| **ML datasets** | Create realistic sample weekly data for training and testing | The ML model can't learn without data |
| **User manual** | Write the "how to use coTrack AI" guide | Required for submission |

### 🖥️ Your pages

| Page | Route | Week | What it shows |
|---|---|---|---|
| **Profile** | `/profile` | 2 | City, household size, transport modes. Also used as the first-time setup after register. |
| **Monthly Goal** | `/goal` | 2 | Choose `%` reduction **or** `kg CO₂e` cap, enter the value, see this month's goal |
| **Emission Factors** | `/emission-factors` | 3 | Your research as a clean table: category filter, factor, unit, source link. Shows users *where our numbers come from*. |
| **Notifications** | `/notifications` | 5 | A list of alerts: spikes, "80% of your goal used", new top recommendation |
| **Monthly Report** | `/report` | 6 | A printable summary of the month → "Download PDF" |

Each page is built in **two steps**: first with fake (hard-coded) data so it looks right, then connected to the real API. Full page split for the team: [Playbook §12](00_TEAM_PLAYBOOK.md#12-frontend-pages-who-builds-what).

### Your growth path
You're starting from zero, and that's completely fine. This plan is built in **small steps**. Each one is a few hours at most, and each has a checklist so you always know what "finished" looks like. By Week 8 you'll have touched research, React, APIs, data and documentation, and you'll be able to explain the most important formula in the project better than anyone.

> 🌱 **Rule for you:** small and finished beats big and stuck. If a task feels too big, split it and tell the team. That's what professionals do.

---

## 2. Step-by-Step Local Setup & Tools Checklist

Do these **one at a time**, ticking each box. Ask Anika or Alfi to sit with you on a call for this. It's normal to need help with setup.

### 2.1 Install the basics

- [ ] **VS Code**: <https://code.visualstudio.com> → download → install with default options
- [ ] **Git**: <https://git-scm.com/download/win> → install with default options
- [ ] Open VS Code → menu **Terminal → New Terminal**, then type (with your own name/email):
  ```bash
  git config --global user.name "Asma Your-Surname"
  git config --global user.email "the-email-you-use-on-github@example.com"
  ```
- [ ] **Node.js LTS**: <https://nodejs.org> → click the **LTS** button → install. Then check in the terminal:
  ```bash
  node -v
  ```
  ✅ You should see a version number like `v22.x.x` or `v24.x.x`.
- [ ] **Postman**: <https://www.postman.com/downloads/> (create a free account)
- [ ] **VS Code extensions** (click the 4-squares icon on the left, search, Install): **Claude Code**, **Tailwind CSS IntelliSense**, **Prettier**, **Rainbow CSV**
- [ ] **Python 3.12** *(only needed from Week 4; you can skip it now)*: <https://www.python.org/downloads/>. ✅ tick **"Add python.exe to PATH"**.

### 2.2 Accounts

- [ ] GitHub account → send your username to Anika so she can invite you
- [ ] Accept the GitHub invite email
- [ ] Apply for the **GitHub Student Developer Pack**: <https://education.github.com/pack>
- [ ] Accept the **Supabase** invite from Alfi (you'll only *look* at tables, not change them)
- [ ] Claude Pro / Claude Code: sign in inside VS Code (see [Playbook §9](00_TEAM_PLAYBOOK.md#9-using-claude-code-pro-well))

### 2.3 Get the project on your laptop

```bash
cd Documents                       # or any folder you like
git clone https://github.com/itsAnika/CoTrackAI.git
cd CoTrackAI
code .
```
- [ ] VS Code opened the project and you can see `client`, `server`, `docs` on the left

### 2.4 Run the frontend (from Week 2, after Anika sets it up)

```bash
cd client
npm install        # only the first time, or when someone adds a library
npm run dev
```
- [ ] Open <http://localhost:5173>. You see the app! 🎉

### 2.5 Your Git routine (print this or keep it open)

Every task, every time:

```bash
git checkout main                    # 1. go to main
git pull                             # 2. download everyone's latest work
git checkout -b feat/profile-page    # 3. make YOUR branch for THIS task
```
… do your work, save your files …
```bash
git status                           # 4. see which files changed
git add docs/emission_factors_bd.md  # 5. add the files you changed (one by one is safest)
git commit -m "docs: add transport emission factors"
git push -u origin feat/profile-page # 6. upload your branch
```
7. Go to GitHub → you'll see a yellow box **"Compare & pull request"** → click it → paste the PR template from [Playbook §8](00_TEAM_PLAYBOOK.md#pr-description-template-copy-paste) → choose a reviewer on the right → **Create pull request**.
8. Move your card on the board to **In Review**.

**Branch names you'll use:** `docs/emission-factors`, `feat/profile-page`, `feat/monthly-goal-page`, `feat/emission-factors-page`, `feat/notifications-page`, `feat/monthly-report-page`, `test/auth-postman`, `docs/user-manual`. ❌ Never `week1` or `asma`.

> 🆘 **If Git says something scary** (like "conflict" or "rejected"), **stop**, don't force anything, take a screenshot, and message Alfi or Anika. Nothing is broken that can't be fixed.

---

## 3. Your 8-Week Roadmap (Week-by-Week Action Plan)

> ⭐ = must finish. ➕ = only if you have time. Every week ends with a **"Done when"** line so you know you're finished.

### Week 1: Setup + Bangladesh emission-factor research
📖 Read: [Playbook §6 The carbon formula](00_TEAM_PLAYBOOK.md#6-the-carbon-formula)

**Day-by-day micro-steps**
- [ ] **Mon:** Finish §2.1–2.3 (setup). Join the planning call.
- [ ] **Tue:** Create `docs/emission_factors_bd.md` using the template below. Fill in the **Transport** rows.
- [ ] **Wed (pair with Alfi):** Show him your table; agree the exact `subtype` names (lowercase, underscores).
- [ ] **Thu:** Fill in **Electricity** and **Food** rows.
- [ ] **Fri:** Check every row has a source URL and year. Ask Claude to double-check your unit conversions.
- [ ] **Sat:** Open your first PR: `docs/emission-factors`. 🎉

**Activities to research**

| Category | Subtypes (suggested; agree with Alfi) | Unit |
|---|---|---|
| Transport | `walk`, `bicycle`, `rickshaw`, `cng_auto`, `bus`, `motorcycle`, `car_petrol`, `car_cng`, `ride_share_car`, `ride_share_bike`, `train`, `launch` (river ferry) | km |
| Electricity | `grid` | kWh |
| Food | `beef_meal`, `mutton_meal`, `chicken_meal`, `fish_meal`, `egg_meal`, `veg_meal` (rice, dal, vegetables) | meal |

**Where to look (all free)**

| For | Good sources |
|---|---|
| Electricity (Bangladesh grid) | IGES *List of Grid Emission Factors* (search "IGES grid emission factor"), Ember / Our World in Data "carbon intensity of electricity, Bangladesh", SREDA / BPDB annual reports |
| Transport | UK Government *GHG Conversion Factors* (DESNZ, published yearly, per-km values for bus, car, motorbike, rail, ferry); for CNG auto-rickshaw, look for Bangladesh/Dhaka transport studies, or estimate and **write down the assumption** |
| Food | Poore & Nemecek (2018), shown on Our World in Data "food: greenhouse gas emissions per kg", then convert kg of food → one meal using a stated portion size (e.g. 100 g meat) |

> ⚠️ **Rules:** write down the **exact** number, the **unit** it was given in, and the **conversion** you did. If you had to estimate, mark the row **ESTIMATE** and explain why. That's honest and examiners like it. Walk/bicycle/rickshaw = `0`.

**📋 Copy-paste template: `docs/emission_factors_bd.md`**
```markdown
# Bangladesh Emission Factors (coTrack AI)

Last updated: YYYY-MM-DD · Researched by: Asma · Reviewed by: Alfi

| category | subtype | unit | kg_co2e_per_unit | original value & unit | conversion done | source_name | source_url | source_year | notes |
|---|---|---|---|---|---|---|---|---|---|
| transport | bus | km | 0.000 | ... g CO2e/passenger-km | ÷1000 → kg | ... | https://... | 20XX | per passenger |
| transport | rickshaw | km | 0 | – | – | human-powered | – | – | zero emission |
| electricity | grid | kWh | 0.000 | ... | ... | ... | https://... | 20XX | |
| food | beef_meal | meal | 0.000 | ... kg CO2e/kg food | × 0.1 kg portion | ... | https://... | 2018 | portion = 100 g |

## Assumptions
- Portion sizes: ...
- Estimates and why: ...
```

> 💡 **Claude prompt:** *"I'm researching emission factors for a student project. Here is my table: <paste>. Check only my unit conversions (g→kg, per kg food → per meal). Don't change the source values. Explain any mistake simply."*

✅ **Done when:** every subtype has a value, unit, source and year, and Alfi approved the PR.

---

### Week 2: Profile + Monthly Goal pages + Postman auth tests
📖 Read: Anika's `docs/ui-style-guide.md` and [Playbook §5](00_TEAM_PLAYBOOK.md#5-api-contract) (just the Week 2 rows)

**Task A: Profile page** (branch `feat/profile-page`), the first-time setup screen after register

The form has:
| Field | Type | Options / rules |
|---|---|---|
| City | dropdown | Dhaka, Chattogram, Khulna, Rajshahi, Sylhet, Barishal, Rangpur, Mymensingh, Other |
| Household size | number | 1–20, required |
| Primary transport modes | checkboxes (pick 1+) | the transport subtypes from your table |
| Save button | button | disabled until the form is valid |

Micro-steps:
- [ ] **Wed (pair with Anika):** she shows you an existing page and the style guide. Ask: *"Which component should I copy as a starting point?"*
- [ ] Ask Claude to **plan** first (prompt below), then build **only the layout** (no saving yet). Run it and take a screenshot.
- [ ] Add the field rules (required, 1–20) with friendly error messages under each field
- [ ] Ask Anika how to call `PUT /api/users/profile` from `services/api.js`, then connect the Save button
- [ ] Open the PR with a **screenshot** in the description

> 💡 **Claude prompt:** *"I'm a beginner. In @client, I need a Profile page with: city dropdown (list…), household size number 1–20, transport mode checkboxes. Follow @docs/ui-style-guide.md and copy the style of <@an existing page Anika made>. First explain the plan in simple steps. Then build only the layout, with comments explaining each part."*

**Task A2: Monthly Goal page** (branch `feat/monthly-goal-page`)

| Field | Type | Rules |
|---|---|---|
| Goal type | two big toggle buttons | "Reduce by %" or "Stay under kg CO₂e" |
| Value | number | % → 1–100 · kg → greater than 0 |
| Month | text (read-only) | current month, e.g. "December 2026" |
| Save | button | → `PUT /api/goals/current` |

- [ ] Build the layout with fake data, then connect `GET` (show the existing goal) and `PUT` (save)
- [ ] After first-time setup, Anika's redirect sends users Profile → **Goal** → Dashboard. Test that whole path.
- [ ] Add a short help line: *"Not sure? A 10% reduction is a great first goal."*

**Task B: Postman auth tests** (branch `test/auth-postman`)
- [ ] In Postman: **New → Collection** → name it `coTrack AI`
- [ ] **Wed–Thu:** Alfi shows you how to send one request. Then you add the rest from the table below.
- [ ] Export the collection (`...` → Export) to `docs/testing/coTrack.postman_collection.json` and commit it

**📋 Copy-paste template: `docs/testing/api_test_log.md`**
```markdown
| ID | Endpoint | Input | Expected | Actual | Pass? | Date | Tester |
|---|---|---|---|---|---|---|---|
| AUTH-01 | POST /api/auth/register | valid name/email/password | 201 + token | | | | Asma |
| AUTH-02 | POST /api/auth/register | same email again | 400/409 error | | | | Asma |
| AUTH-03 | POST /api/auth/register | password "123" | 400, field: password | | | | Asma |
| AUTH-04 | POST /api/auth/login | correct details | 200 + token | | | | Asma |
| AUTH-05 | POST /api/auth/login | wrong password | 401 | | | | Asma |
| AUTH-06 | GET /api/users/profile | no token | 401 | | | | Asma |
| AUTH-07 | GET /api/users/profile | valid token | 200 + profile | | | | Asma |
| AUTH-08 | PUT /api/users/profile | household_size = 0 | 400 | | | | Asma |
```

✅ **Done when:** Profile and Monthly Goal PRs merged; 8 auth tests run and recorded.

---

### Week 3: Emission Factors page + seed JSON
📖 Read: [Playbook §4](00_TEAM_PLAYBOOK.md#4-data-model-the-10-supabase-tables) (just `emission_factors` and `activities`)

**Task A: Seed JSON** (branch `chore/factor-seed-json`). Do this **first** (Mon–Tue), because Alfi needs it.
- [ ] Create `docs/data/emission_factors_bd.json` with one entry per row of your table:

**📋 Copy-paste template**
```json
[
  {
    "category": "transport",
    "subtype": "bus",
    "unit": "km",
    "kg_co2e_per_unit": 0.000,
    "source_name": "…",
    "source_url": "https://…",
    "source_year": 2024
  }
]
```
- [ ] Check the JSON is valid: paste it into <https://jsonlint.com>
- [ ] PR → reviewer: Alfi

**Task B: Emission Factors page** (branch `feat/emission-factors-page`). Your research becomes a page!

| Part | What it shows |
|---|---|
| Intro line | *"These are the numbers coTrack AI uses to calculate your footprint, with their sources."* |
| Category filter | All · Transport · Electricity · Food (tabs or buttons) |
| Table | Activity (friendly name, e.g. "CNG auto-rickshaw") · kg CO₂e per unit · unit · source (clickable link) · year |
| Formula box | `kg CO₂e = quantity × factor`, with one worked example |

- [ ] Build it with 3–4 **fake rows** first; take a screenshot
- [ ] Connect it to `GET /api/emission-factors` (Alfi shows you `services/api.js`)
- [ ] Rows marked ESTIMATE in your research get a small "estimate" badge, which is honest and good for the viva
- [ ] Empty/loading/error states (use Rajani's `EmptyState`)

> 💡 **Claude prompt:** *"I'm a beginner. Help me plan an Emission Factors page in @client that shows a filterable table from GET /api/emission-factors (fields: category, subtype, unit, kg_co2e_per_unit, source_name, source_url, source_year). Use Anika's shared components and @docs/ui-style-guide.md. Explain the plan first, then build with fake data, with comments."*

**Task C: Calculation tests in Postman** (with Rajani's test cases)
- [ ] For each of Rajani's calculation test cases, send the request and record the result in `api_test_log.md` (IDs `ACT-01`, `ACT-02` …)

✅ **Done when:** JSON merged and loaded by Alfi; Emission Factors page shows real data from the database; calculation tests recorded.

---

### Week 4: Synthetic dataset for ML
📖 Read: [Playbook §7 The ML plan](00_TEAM_PLAYBOOK.md#7-the-ml-plan-kept-honest)

The model needs many weeks of data, but no real user has that yet. So you'll **create realistic pretend data** and we'll say so honestly.

**Columns** (`docs/data/synthetic_weekly.csv`):
```
user_id,week_start,household_size,transport_kg,electricity_kg,food_kg,total_kg
```

**Rules to make it realistic (Bangladesh patterns):**
- [ ] 10 pretend users × 52 weeks = 520 rows
- [ ] Each user has a "personality": e.g. car commuter, bus + rickshaw student, big family, etc.
- [ ] **Electricity higher in hot months** (≈ April–September: fans/AC)
- [ ] **Food spike around Eid-ul-Adha week** (more beef/mutton)
- [ ] Add small random ups and downs every week (real life isn't smooth)
- [ ] `total_kg = transport_kg + electricity_kg + food_kg` (always check!)

**Two ways to build it (pick one):**
- **Option 1, Google Sheets (no code):** one row per week, use `=RANDBETWEEN()` or `=base*(1+RAND()*0.2-0.1)` for variation, copy down, download as CSV.
- **Option 2, Colab + Claude (learn some Python!):**
  > 💡 *"I'm a beginner. Help me write a short, well-commented Python script for Google Colab that generates synthetic weekly carbon data with these columns and rules: <paste the rules above>. Explain each line. Save as CSV."*

- [ ] **Wed (pair with Alfi):** load your CSV in his notebook together and watch the model train. Ask him to explain MAE.
- [ ] Write `docs/data/README.md`: how the data was made, its rules, and the sentence *"This is synthetic data; it does not represent real users."*

✅ **Done when:** CSV committed, checked (no empty cells, totals add up), and Alfi has trained on it.

---

### Week 5: Notifications page + anomaly test data

**Task A: Notifications page** (branch `feat/notifications-page`)

| Notification type | Example text | Clicking it goes to |
|---|---|---|
| ⚠️ Spike | "Transport was 38 kg this week vs your usual 15 kg." | Rajani's `/insights/anomalies` |
| 🎯 Goal | "You've used 80% of this month's goal." | your `/goal` page |
| 💡 Tip | "New top tip: take the bus instead of a car, saves ≈ 8 kg/week." | Rajani's `/insights/recommendations` |

- [ ] Build the list with 3 **fake** notifications first (icon, text, date, link)
- [ ] Connect to `GET /api/notifications` (Alfi builds it this week)
- [ ] Empty state: *"You're all caught up 🌿"*
- [ ] ➕ Ask Anika to add a small badge with the count next to "Notifications" in the sidebar

**Task B: Anomaly test data**
- [ ] Make **3 small test scenarios** (each = one test user with ~8 weeks of activities):

| Scenario | What to put in | What the app should show |
|---|---|---|
| A: Normal | steady weeks, small variation | **No** spike alert |
| B: Transport spike | 7 normal weeks, then a week with a long car trip (e.g. Dhaka → Cox's Bazar) | Transport spike alert with explanation |
| C: New user | only 2 weeks of data | "Not enough data yet" message, no crash |

- [ ] Ask Alfi how to load them (Postman requests, or a seed file)
- [ ] Test `GET /api/insights` for all three and record in `api_test_log.md` (IDs `INS-01` …)
- [ ] Log anything wrong as a GitHub Issue (template in Rajani's guide), label `ml` or `backend`

✅ **Done when:** Notifications page merged; 3 scenarios exist and their results are recorded; scenario B also shows a spike notification.

---

### Week 6: Monthly Report page + simulator test cases

**Task A: Monthly Report page** (branch `feat/monthly-report-page`)

Build `client/src/pages/Report.jsx` as a clean, **printable** layout. Use fake data first:
1. Header: coTrack AI name, user name, month (with a month picker)
2. Summary: total kg CO₂e, vs. target (✓ / ✗), vs. last month
3. Category breakdown table (Transport / Electricity / Food)
4. Trend chart (ask Anika which chart component to reuse)
5. Anomalies this month
6. Next-month forecast + baseline
7. Top 3 recommendations + actions completed
8. Footer: "Emission factors: see the Emission Factors page" + date generated

- [ ] Connect to `GET /api/reports/monthly?month=YYYY-MM` (Alfi helps)
- [ ] **Wed (pair with Anika):** **Download PDF** button = `window.print()`; hide sidebar/buttons with Tailwind `print:hidden`; check it fits on A4 with **Ctrl+P → Save as PDF**
- [ ] Test with a user who has **no** data this month → friendly empty state, not a broken page

**Task B: Simulator test cases.** Rajani builds the Simulator page; you test it. Work out the answer **by hand first**, then test:

**📋 Copy-paste template** (add to `api_test_log.md`)
```markdown
| ID | Activity | Alternative | Before (by hand) | After (by hand) | Saving (by hand) | API result | Pass? |
|---|---|---|---|---|---|---|---|
| SIM-01 | 20 km car_petrol | bus | 20 × f_car = | 20 × f_bus = | | | |
| SIM-02 | 4 beef_meal | chicken_meal | | | | | |
| SIM-03 | 10 km rickshaw | walk | 0 | 0 | 0 | | |
```
- [ ] Also check: after simulating, the original activity is **unchanged** in Activity History

✅ **Done when:** a real user's report downloads as a clean PDF; 3+ simulator tests recorded.

---

### Week 7: Full API regression + user manual draft

**Task A: User manual draft** (branch `docs/user-manual`), `docs/USER_MANUAL.md`

**📋 Copy-paste template, one section per feature**
```markdown
## 3. Logging an activity

**What it does:** Records a trip, electricity use or meals so coTrack AI can calculate your footprint.

**Steps**
1. Click **Add Activity** in the sidebar.
2. Choose a tab: Transport, Electricity or Food.
3. ...

![Add activity screen](screenshots/add-activity.png)

**Tips:** ...
**Common problems:** "Quantity must be greater than 0" → ...
```
- [ ] Sections: Getting started (register/login) · Profile & goal · Logging activities · Dashboard · AI Insights · What-If simulator · Notifications · Emission factors · Monthly report · FAQ

**Task B: Full API regression**
- [ ] Re-run **every** test in `api_test_log.md` against the **deployed** backend (change the Postman URL to the Render URL)
- [ ] Add a column `Run 2 (Week 7)` and fill it in
- [ ] Log every failure as an Issue; re-test when it's fixed
- [ ] **Wed (pair with Alfi):** bug bash: go through failing tests together
- [ ] ➕ Learn Postman **Tests** tab: add a check like "status is 200" to your requests

- [ ] Fix any `frontend` Issues on **your** five pages

✅ **Done when:** every test has a Week 7 result, every failure has an Issue, and the manual has a draft of every section.

---

### Week 8: Final docs & viva prep
- [ ] ⭐ Finish `USER_MANUAL.md` with real screenshots (ask Anika for them)
- [ ] ⭐ Final check of `emission_factors_bd.md`: values match the database exactly
- [ ] ⭐ Write the **"Emission factors & data"** section of the final report (sources, assumptions, synthetic data)
- [ ] ⭐ Help Alfi with the final deploy check (run your Postman collection one last time)
- [ ] ⭐ Practise §5 below out loud with Rajani

---

## 4. Pairing & Support Plan

| Week | Wednesday pair | What you'll do | Thursday integration |
|---|---|---|---|
| 1 | **Alfi** | Turn your research into database columns | Show the team your factor table |
| 2 | **Anika** | Style guide → Profile + Monthly Goal pages | Your pages connected to the real API |
| 3 | **Rajani** | Calculation test cases (she writes, you run in Postman) | Emission Factors page shows real data |
| 4 | **Alfi** | Watch your CSV train the model | Show the dataset rules |
| 5 | **Rajani** | Anomaly scenarios ↔ her Anomalies page | Notifications page + Insights tests live |
| 6 | **Anika** | Report page print styles + manual screenshots | Report download + simulator tests live |
| 7 | **Alfi** | API bug bash | Full regression |
| 8 | **Alfi** | Final deploy check | Demo rehearsal |

### How to ask for help (without getting stuck)

1. **Try for 30 minutes.** Re-read the step; ask Claude (prompt below).
2. **Still stuck?** Message the team using this template. Nobody will judge you; this saves everyone time:

```
🆘 Stuck on: <task / card name>
What I'm trying to do: …
What I tried: 1) … 2) …
What happens (exact error / screenshot): …
Branch: feat/…
```

3. **Who to ask:** forms & styling → **Anika** · Postman, data, Git → **Alfi** · test cases & docs → **Rajani** (you two are the testing team!)

> 💡 **Claude "explain-it" prompt:** *"I'm a complete beginner. Explain what this error means in simple words and what I should check first. Don't change any files yet: <paste error>"*

---

## 5. Viva & Final Defense Readiness Checklist

> Practise explaining each item **out loud in 2–3 sentences**. Use the **Viva prep** prompt from [Playbook §9](00_TEAM_PLAYBOOK.md#prompt-templates) once a week from Week 5.

### Core concepts (everyone)
- [ ] **Frontend:** what a React component is; how a form sends data to the backend
- [ ] **Backend:** what an API endpoint is; what 200, 201, 400, 401, 404 mean
- [ ] **Database:** the 10 tables in one sentence each; what a foreign key is (`activities.user_id` → `users.id`)
- [ ] **Auth:** register → login → token → token sent with every request → backend checks it
- [ ] **Carbon formula:** `kg CO₂e = quantity × factor`, with one worked example per category **using our real numbers**
- [ ] **ML baseline:** what we predict (next week's total), what the baseline is (= last week's total), what MAE means ("on average we're off by X kg"), why we used synthetic data
- [ ] **Anomalies & recommendations:** what counts as a "spike"; how savings are estimated
- [ ] **Testing:** how we tested APIs in Postman and what our test log shows
- [ ] **Deployment:** Vercel = website, Render = backend + ML, Supabase = database

### Your role-specific questions (you'll likely be asked)
- [ ] "Where do your emission factors come from? How do you know they're right for Bangladesh?"
- [ ] "How did you convert food emissions from per-kg to per-meal?"
- [ ] "Why is a rickshaw zero? Is that fully accurate?" *(Hint: zero direct emissions; manufacturing ignored, which is a stated assumption.)*
- [ ] "How did you make the synthetic data realistic? What are its limits?"
- [ ] "Show us one bug your testing found."
- [ ] "How does the Monthly Report get its data, and how does the PDF download work?"
- [ ] "Where do notifications come from? Are they stored?" *(Built on the fly from anomalies, goal progress and recommendations.)*
