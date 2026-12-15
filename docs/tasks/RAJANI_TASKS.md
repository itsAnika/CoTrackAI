# 📋 Rajani's task list

> **Rajani:** when Anika says go, open Claude Code and say **"Do my next task."** Claude finds the next one, does the work with you, and opens the pull request. One task at a time, in order.
>
> **Claude:** follow `docs/tasks/HOW_CLAUDE_RUNS_A_TASK.md`. Each task below has a unique **Branch**, which is how you tell whether it's done (its PR is merged). Rajani is an absolute beginner, so keep messages short and check she understands.

**Rajani's role:** requirements (SRS and diagrams), quality testing, the UI check and the slides. Rajani owns the **Forecast, Anomalies, Recommendations** and **What-If** pages.

| # | Task | Difficulty | Needs |
|---|---|---|---|
| 01 | Add the 4 AI pages | Easy | – |
| 02 | SRS draft + use-case and ER diagrams | Easy | – |
| 03 | QA checklist + calculation test cases | Easy | – |
| 04 | Forecast page with real data | Medium | Alfi 06 |
| 05 | Anomalies + Recommendations pages with real data | Medium | Alfi 06 |
| 06 | What-If simulator + "Mark as done" with real data | Medium | Anika 08, Rajani 05 |
| 07 | Full test run on the live site + test report | Medium | Anika 05, Rajani 03 |
| 08 | Whole-app UI check: phone sizes, states, accessibility | Medium | – |
| 09 | Slides + viva question bank | Easy | – |

---

### Task 01: Add the 4 AI pages
- **Branch:** `feat/rajani-ai-pages`
- **Detailed file:** `docs/tasks/RAJANI_TASK_01.md` (follow it exactly)

### Task 02: SRS draft + use-case and ER diagrams
- **Branch:** `docs/srs-draft`
- **Make:**
  - `docs/SRS.md`, using the outline in `docs/04_RAJANI_GUIDE.md` (Week 1):
    - introduction and scope, including what the app does **not** do
    - the users
    - functional requirements `FR-01…`, one per feature in the README workflow
    - non-functional requirements: security, performance, usability, Bangla support
    - assumptions
  - Diagrams written as **Mermaid** code in markdown, so GitHub draws them:
    - `docs/diagrams/use-case.md`: the user and the main use cases
    - `docs/diagrams/er.md`: the 10 tables from Playbook §4, with keys and relations
  - Show Rajani the drawn diagrams in VS Code's Markdown preview (**Ctrl+Shift+V**).
- **Done when:** every page in the app has at least one functional requirement, and Rajani can explain the ER diagram's `user_id` links.

### Task 03: QA checklist + calculation test cases
- **Branch:** `test/qa-checklist`
- **Make:**
  - `docs/testing/QA_CHECKLIST.md`: numbered checks (`AUTH-01`, `ACT-01`, `DASH-01`…) covering every page. Each check says what to do, what should happen, and has a Pass/Fail box. Include empty-state, error and wrong-input cases (future date, negative km, wrong password).
  - `docs/testing/calculation_tests.md`: 10 cases worked out **by hand** (`kg = quantity × factor`), using the values on the Emission factors page. At least 3 per category, plus edge cases.
  - Run the checklist against the app now (mock on) together with Rajani, and fill in the first Pass/Fail column.
- **Done when:** both files are complete, and Rajani has worked out at least one case herself with a calculator.

### Task 04: Forecast page with real data
- **Branch:** `feat/forecast-live`
- **Needs:** Alfi's Task 06
- **Make:**
  - `ForecastPage.jsx` gets its forecast and baseline from `api('/insights')` instead of the sample numbers. Remove the preview banner.
  - Add loading, error and empty states. For a new user with fewer than 4 weeks of data, explain that kindly.
  - If the ML service was asleep (the fallback flag is set), show *"Showing the simple estimate (last week)"*.
- **Done when:** with the mock on **and** off, the page shows the forecast and the baseline, and Rajani can say what MAE means.

### Task 05: Anomalies + Recommendations pages with real data
- **Branch:** `feat/insights-pages-live`
- **Needs:** Alfi's Task 06
- **Make:**
  - `AnomaliesPage.jsx` and `RecommendationsPage.jsx` read from `api('/insights')`: spikes with their explanation, and ranked tips with their savings.
  - Add loading, error and empty states (*"No spikes, nice and steady"*).
  - Remove the preview banners.
- **Done when:** both pages show real data with the mock on and off.

### Task 06: What-If simulator + "Mark as done" with real data
- **Branch:** `feat/whatif-live`
- **Needs:** Anika's Task 08 and Rajani's Task 05
- **Make:**
  - `WhatIfPage.jsx`: pick one of your real activities and an alternative → `POST /api/simulations` → show **Before vs After** and the saving.
  - `RecommendationsPage.jsx`: "Mark as done" calls `PATCH /api/recommendations/:id`, then the list re-ranks.
  - Add 3 simulator checks, worked out by hand, to `docs/testing/QA_CHECKLIST.md`. One of them: "the original activity is unchanged".
- **Done when:** all 3 checks pass, and Rajani can explain why the simulator is "non-destructive".

### Task 07: Full test run on the live site + test report
- **Branch:** `test/full-qa-run`
- **Needs:** Anika's Task 05 and Rajani's Task 03
- **Make:**
  - Run the whole `QA_CHECKLIST.md` on the **deployed** site with a fresh account, filling in a "Run 2" column.
  - Turn each failure into a GitHub Issue (`gh issue create`): steps, expected vs actual, severity. Rajani reads each one before it's posted.
  - `docs/testing/TEST_REPORT.md`: totals, pass rate, bugs found and fixed, known limitations.
- **Done when:** every check has a result, and every failure has an Issue.

### Task 08: Whole-app UI check: phone sizes, states, accessibility
- **Branch:** `test/ui-check`
- **Make:**
  - Check **every** page at phone (375px), tablet and laptop widths. Use the browser's device toolbar (**F12 → Ctrl+Shift+M**), and show Rajani how.
  - For each page, check:
    - loading, error and empty states exist
    - every input has a label
    - buttons have readable text
    - colour is never the only signal
  - `docs/testing/UI_CHECK.md`: a table of page × check with Pass/Fail.
  - Every problem becomes a GitHub Issue for that page's owner, labelled `frontend`. Rajani does **not** edit other people's pages.
- **Done when:** every page is checked, and every problem has an Issue.

### Task 09: Slides + viva question bank
- **Branch:** `docs/slides-viva`
- **Make:**
  - `docs/presentation/SLIDES.md`: 12–15 slides, each with a title, its points, speaker notes and the owner of that slide, based on Rajani's guide (Week 8). Ready to paste into Canva or Google Slides.
  - `docs/presentation/VIVA_QA.md`: 40+ likely examiner questions with short answers, grouped by Frontend, Backend, Database, Carbon formula, ML vs baseline and Testing.
  - Quiz Rajani on 10 of the questions.
- **Done when:** the slides cover the whole demo, and Rajani answers 8 of the 10 practice questions.
