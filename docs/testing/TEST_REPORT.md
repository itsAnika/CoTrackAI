# Test report: coTrack AI (Asma, Task 07)

This is the result of running the whole [QA checklist](QA_CHECKLIST.md) on the **deployed** app (Run 2). It also lists the bugs found and fixed during testing, and what the app still can't do.

## Run 2 at a glance

| | |
|---|---|
| **Date** | 26 Dec 2026 |
| **Tested by** | Asma (with Claude Code). A Playwright script in Microsoft Edge clicked and typed like a user, and each result was checked against the expected text in the checklist. |
| **App** | Deployed site `https://co-track-ai.vercel.app` (Vercel), with the real server on Render and the real MongoDB Atlas database, code from `main` at `fc38800` |
| **Accounts** | Fresh test accounts made for the run (`qa.run2…@example.com`), so no one's real data was touched |
| **Screen sizes** | Laptop 1280 px wide; phone 375 px for GEN-02 |
| **Result** | **80 Pass · 0 Fail · 1 N/A** of 81 checks |
| **Pass rate** | **100 %** of the 80 checks that could be run (80 / 80); 98.8 % of all 81 |
| **JavaScript errors in the browser** | 0 |

### Results per page

| Page | Checks | Pass | Fail | N/A |
|---|---|---|---|---|
| Landing | 5 | 5 | 0 | 0 |
| Create account / Sign in | 12 | 12 | 0 | 0 |
| Dashboard | 6 | 5 | 0 | 1 |
| Transport | 8 | 8 | 0 | 0 |
| Electricity | 5 | 5 | 0 | 0 |
| Food | 4 | 4 | 0 | 0 |
| Activity history | 7 | 7 | 0 | 0 |
| Monthly goal | 5 | 5 | 0 | 0 |
| Profile | 8 | 8 | 0 | 0 |
| Emission factors | 4 | 4 | 0 | 0 |
| AI insights, Forecast, Anomalies, Recommendations, What-If, Report, Notifications | 12 | 12 | 0 | 0 |
| Whole app (navigation, phone width, keyboard, labels) | 5 | 5 | 0 | 0 |
| **Total** | **81** | **80** | **0** | **1** |

### Run 1 compared with Run 2

| | Run 1 (Rajani, 24 Dec) | Run 2 (Asma, 26 Dec) |
|---|---|---|
| Where | Local, mock mode (fake API in the browser) | Deployed site, real API and database |
| Pass · Fail · N/A | 75 · 1 · 5 | **80 · 0 · 1** |
| Checks that needed the real server | N/A (AUTH-05, AUTH-07, ELEC-05, FOOD-03) | All 4 run and passed |
| GEN-02 (phone width) | ❌ Fail, Issue #30 | ✅ Pass (fixed by PR #57) |

### Notes on single checks

- **DASH-06 is N/A.** It needs the server to be switched off and the Dashboard reloaded. We can't stop the live server on Render, so this one only works on a local copy. Rajani's Run 1 marked it N/A for the same reason.
- **AUTH-01:** a new account now opens the first-time setup on Profile (`/profile?setup=1`, Anika's Task 07), not the Dashboard. That's the intended flow, so it counts as a pass. The checklist text is older than this flow.
- **Preview pages are live now.** INS-01, FORE-01, ANOM-01, REC-01, WHAT-01, REP-01 and DASH-05 were written when these pages showed sample figures with a "Preview" banner. They now show real data, so each is a pass with the note "page is live now".
- **The run was repeated for 3 checks.** On the first try, PROF-06, GOAL-04 and GOAL-05 failed because the test script didn't wait long enough for the slow live server (see F-01 below). With a longer wait, all 3 passed on a new fresh account.

## Bugs found and fixed during testing

Every Issue opened from our test runs has been fixed and closed.

| Issue | Found in | Problem | Fixed in |
|---|---|---|---|
| [#30](https://github.com/itsAnika/CoTrackAI/issues/30) | QA Run 1 (GEN-02) | Activity history scrolled sideways on 375 px phone screens | PR #57 |
| [#44](https://github.com/itsAnika/CoTrackAI/issues/44) | UI check | Transport, Electricity and Food had no loading or error state | PR #57 |
| [#45](https://github.com/itsAnika/CoTrackAI/issues/45) | UI check | A wrong field was marked by colour only | PR #57 |
| [#46](https://github.com/itsAnika/CoTrackAI/issues/46) | UI check | Activity history had no loading state | PR #57 |
| [#47](https://github.com/itsAnika/CoTrackAI/issues/47) | UI check | Dashboard showed "No goal set yet" while still loading | PR #56 |
| [#48](https://github.com/itsAnika/CoTrackAI/issues/48) | UI check | Sidebar "This month vs goal" hid errors | PR #56 |
| [#49](https://github.com/itsAnika/CoTrackAI/issues/49) | UI check | Low text contrast on lavender cards | PR #56 |
| [#50](https://github.com/itsAnika/CoTrackAI/issues/50) | UI check | Language switch hard to read in dark mode | PR #56 |
| [#51](https://github.com/itsAnika/CoTrackAI/issues/51) | UI check | Weekly chart told categories apart by colour only | PR #56 |
| [#52](https://github.com/itsAnika/CoTrackAI/issues/52) | UI check | Unread notifications marked by colour only | PR #55 |
| [#53](https://github.com/itsAnika/CoTrackAI/issues/53) | UI check | Profile Day/Night and language switches hard to read in dark mode | PR #55 |

The [API test log](api_test_log.md) (Task 04) found no failing endpoints: 67 of 67 passed.

## Things found in Run 2 that are not checklist failures

All 80 runnable checks passed, but Run 2 turned up 2 smaller problems:

- **F-01: "Restore demo data" takes about 106 seconds on the live site** ([#59](https://github.com/itsAnika/CoTrackAI/issues/59)). The button shows "Saving…" for almost 2 minutes before the success message appears. Measured directly against the server: 147 activities in 105.9 s. Locally it takes a few seconds. The cause is that `restoreDemoData` (`server/src/services/activities.js`) saves the 147 sample activities **one at a time**, with several database round trips each, and every round trip from Render to Atlas is slow. Saving them in one batch (`insertMany`) would make it much faster. It still works correctly, but during a demo it looks frozen.
- **F-02: the sidebar's "This month vs goal" stops at 100 %** ([#60](https://github.com/itsAnika/CoTrackAI/issues/60)). With 216 kg used against a 50 kg goal, the Dashboard says **431 %** ("Above target") while the sidebar says **100 %** (`Math.min(100, …)` in `AppLayout.jsx`). Capping the bar makes sense, but the number should show the real percentage, like the Dashboard does.

## Known limitations

- **The free Render server sleeps.** After about 15 minutes with no visitors, the first request wakes it up, which takes up to a minute. Until then `/api/health` shows `db: disconnected` and pages load slowly. All later requests are normal.
- **DASH-06 ("server is down" message)** can only be tested on a local copy, not on the deployed site.
- **A copied login token works until it expires.** Logging out clears the cookie in the browser, but a token copied before logout keeps working for 7 days (OBS-01 in the [API test log](api_test_log.md)). This is how a JWT without a "revoked tokens" list works, and it's low risk for an MVP.
- **The forecast is trained on synthetic data.** The model learned from made-up weekly data for 10 Bangladesh users (`ml-service/data/synthetic_weekly.csv`), not from real people. Its accuracy is compared against the simple "next week = this week" baseline, but real users may behave differently.
- **5 emission factors are estimates.** They have an "Estimate" badge on the Emission factors page. Rickshaw and walking count as 0 kg, because they use no fuel.
- **Spike alerts need at least 4 past weeks of data.** New users won't see any spike alerts until then.
- **Tested in Microsoft Edge only**, at 1280 px and 375 px wide. Other browsers (Chrome, Firefox, Safari) were not part of this run.
- **The run was automated.** A script did the clicking and typing; a person checked the results and the screenshots of anything unclear.
