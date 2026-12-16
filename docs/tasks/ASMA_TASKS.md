# 📋 Asma's task list

> **Asma:** when Anika says go, open Claude Code and say **"Do my next task."** Claude finds the next one, does the work with you, and opens the pull request. One task at a time, in order.
>
> **Claude:** follow `docs/tasks/HOW_CLAUDE_RUNS_A_TASK.md`. Each task below has a unique **Branch**, which is how you tell whether it's done (its PR is merged). Asma is an absolute beginner, so keep messages short and check she understands.

**Asma's role:** the Bangladesh emission factors, API testing, the full test run on the live site, and the user manual. Asma owns the **Profile, Monthly goal, Emission factors, Notifications** and **Monthly report** pages.

| # | Task | Difficulty | Needs | Done |
|---|---|---|---|---|
| 01 | Add Goal, Report and Notifications pages | Easy | – | ✅ |
| 02 | Bangladesh emission-factor table (with sources) | Medium | – | ✅ |
| 03 | Profile, Goal and Emission factors pages with real data | Medium | Alfi 04, Asma 02 |  |
| 04 | API test log | Easy | Alfi 03 |  |
| 05 | Notifications page with real data + spike test users | Medium | Alfi 06 |  |
| 06 | Monthly report with real data + Save as PDF | Medium | Anika 08 |  |
| 07 | Full test run on the live site + test report | Medium | Anika 05, Rajani 03 |  |
| 08 | User manual + data documentation | Easy | – |  |

---

### Task 01: Add Goal, Report and Notifications pages
- **Branch:** `feat/asma-plan-pages`
- **Detailed file:** `docs/tasks/ASMA_TASK_01.md` (follow it exactly)

### Task 02: Bangladesh emission-factor table (with sources)
- **Branch:** `docs/emission-factors`
- **Make:**
  - `docs/emission_factors_bd.md`: one row for each of the 13 options the app uses. These are the placeholder values in `FACTORS` in `client/src/api/mock.js`, shown on the Emission factors page.
    - **Columns:** category, subtype, kg CO₂e per unit, unit, source link, year, notes.
    - **Electricity:** the Bangladesh grid factor (per kWh).
    - **Transport:** per km, for each mode.
    - **Food:** per meal, converted from per-kg values, with the conversion shown.
  - **Real sources only** (IPCC, UK government factors, IEA, Our World in Data, papers). Mark anything unsure as **ESTIMATE**, and say how it was estimated. Asma opens every link to check the number is really there.
  - `docs/data/emission_factors_bd.json`: the same rows (`category`, `subtype`, `kg_co2e_per_unit`, `unit`, `source`, `year`, `estimate`), which Alfi's server will load.
- **Done when:** every row has a source or an ESTIMATE note, the JSON is valid, and Asma can explain one conversion.

### Task 03: Profile, Goal and Emission factors pages with real data
- **Branch:** `feat/asma-pages-live`
- **Needs:** Alfi's Task 04 and Asma's Task 02
- **Make:**
  - Run the app with `VITE_USE_MOCK=false` and Alfi's server running. Fix anything on Asma's Profile and Factors pages that doesn't match the real API.
  - Connect `GoalPage.jsx` to `GET`/`PUT /api/goals/current`, and remove its preview banner.
  - On the Factors page, show an **"estimate"** badge on rows marked as estimates.
  - Add loading, error and empty states.
- **Done when:** with the mock on **and** off, Asma can save her profile and a goal, and see the factor table.

### Task 04: API test log
- **Branch:** `test/api-test-log`
- **Needs:** Alfi's Task 03
- **Make:**
  - `docs/testing/api_tests.http`, for the VS Code **REST Client** extension (simpler than Postman): one request per endpoint, plus wrong inputs (bad password, future date, negative quantity).
  - `docs/testing/api_test_log.md`: ID, request, expected, actual, Pass/Fail. Run every request with Asma against the local server, and fill in the log.
  - Turn each failure into a GitHub Issue (`gh issue create`). Asma reads each one before it's posted.
- **Done when:** every endpoint has at least one passing test and one wrong-input test in the log.

### Task 05: Notifications page with real data + spike test users
- **Branch:** `feat/notifications-live`
- **Needs:** Alfi's Task 06
- **Make:**
  - `NotificationsPage.jsx` reads `api('/notifications')`. Remove the preview banner, and add the empty state *"You're all caught up."*
  - `docs/testing/insight_scenarios.md`: 3 test users with about 8 weeks of activities each: steady, an electricity spike, and a food spike.
  - Load the 3 users, check that Notifications and Anomalies show the right spikes, and record the results.
- **Done when:** the users with spikes get the right notifications, and the steady user gets none.

### Task 06: Monthly report with real data + Save as PDF
- **Branch:** `feat/report-live`
- **Needs:** Anika's Task 08
- **Make:**
  - `ReportPage.jsx` reads `GET /api/reports/monthly?month=YYYY-MM`, with a month picker. Remove the preview banner.
  - A **"Download PDF"** button that calls `window.print()`. Hide the sidebar and buttons with Tailwind `print:hidden`, and check the page fits on A4 (Ctrl+P → Save as PDF).
  - A friendly empty state for a month with no data.
- **Done when:** Asma saves a real report as a PDF, and it looks clean on A4.

### Task 07: Full test run on the live site + test report
- **Branch:** `test/full-qa-run`
- **Needs:** Anika's Task 05 (live server) and Rajani's Task 03 (her QA checklist)
- **Make:**
  - Run the whole `docs/testing/QA_CHECKLIST.md` (written by Rajani) on the **deployed** site with a fresh account, and fill in a "Run 2" column.
  - Turn each failure into a GitHub Issue (`gh issue create`): steps, expected vs actual, severity. Asma reads each one before it's posted.
  - `docs/testing/TEST_REPORT.md`: totals, pass rate, bugs found and fixed, known limitations.
- **Done when:** every check has a result, and every failure has an Issue.

### Task 08: User manual + data documentation
- **Branch:** `docs/user-manual`
- **Make:**
  - `docs/USER_MANUAL.md` with simple steps for each part of the app:
    - getting started, profile and goal
    - logging activities, the dashboard
    - AI insights, What-If, notifications, the report
    - Bangla and dark mode

    Use `![screenshot](...)` placeholders. Claude says which screenshots to take, and Asma takes them.
  - The "Emission factors & data" section of the final report: sources, assumptions (e.g. a rickshaw has zero direct emissions), and the limits of the synthetic data.
- **Done when:** a new user could follow the manual alone, and Asma can answer *"Why is a rickshaw zero?"*
