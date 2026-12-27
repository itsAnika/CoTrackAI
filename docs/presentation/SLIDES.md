# coTrack AI: final presentation slides

**14 slides, about 15 minutes** (5 of them are the live demo), then questions.
Based on the Week 8 plan in `docs/04_RAJANI_GUIDE.md`. Slide 10 (Security and privacy) was added to that plan because examiners often ask about it.

**How to use this file in Canva or Google Slides**
- Make one slide per `## Slide` heading. Copy the **Title** and the **On the slide** points onto the slide; keep each point short.
- Put the **Speaker notes** into the slide's notes box (Google Slides: "Click to add speaker notes"; Canva: "Notes"). Say them in your own words, don't read them.
- **Visual** says which picture to use. Screenshots are in `docs/images/manual/`; diagrams are in `docs/SRS.md` (architecture), `docs/diagrams/use-case.md` and `docs/diagrams/er.md`. To get a diagram as a picture, open the file on GitHub (it draws the Mermaid diagram) and take a screenshot.
- Every number on these slides comes from a file in this repository; the file is named under each slide as **Source**, so you can show it if an examiner asks.

| # | Slide | Presenter | Time |
|---|---|---|---|
| 1 | Title, team, roles | Rajani | 0:30 |
| 2 | The problem | Rajani | 1:00 |
| 3 | Our solution and key features | Anika | 1:00 |
| 4 | Architecture | Alfi | 1:00 |
| 5 | Database and ER diagram | Rajani | 1:00 |
| 6 | Carbon formula and Bangladesh factors | Asma | 1:00 |
| 7 | Live demo | Anika (with Alfi, Rajani, Asma) | 5:00 |
| 8 | ML: forecast vs baseline | Alfi | 1:00 |
| 9 | Forecast, anomalies, recommendations, What-If | Rajani / Alfi | 1:00 |
| 10 | Security and privacy | Alfi | 0:45 |
| 11 | Testing summary | Rajani / Asma | 1:00 |
| 12 | Challenges and what we learned | Everyone | 1:00 |
| 13 | Limitations and future work | Everyone | 0:45 |
| 14 | Thank you / Q&A | Rajani | 0:15 |

---

## Slide 1: coTrack AI

**Presenter:** Rajani (requirements, QA and presentation) · **Time:** 0:30

**On the slide**
- coTrack AI: a personal carbon-footprint tracker for Bangladesh
- Live at **co-track-ai.vercel.app**
- Team of 4, built in 8 weeks:
  - **Anika**: team lead, shared layout and design, Dashboard and AI insights, deployment
  - **Alfi**: backend API, database and the ML forecast
  - **Asma**: emission factors, Profile, Goal, Report, Notifications; final test run
  - **Rajani**: requirements (SRS and diagrams), QA and UI checks, Forecast, Anomalies, Recommendations and What-If pages

**Visual:** the app logo and the Dashboard screenshot (`docs/images/manual/09-dashboard.png`).

**Speaker notes**
Good morning. We are the coTrack AI team. coTrack AI helps a person in Bangladesh see how much carbon their daily life produces and how to reduce it. We are four beginners and built it in eight weeks. Each of us owns pages of the app and one part of the system, and each of us will present the part we built.

**Source:** `docs/report/frontend.md` §3 (page owners), `docs/00_TEAM_PLAYBOOK.md`.

---

## Slide 2: The problem

**Presenter:** Rajani · **Time:** 1:00

**On the slide**
- Climate change hits Bangladesh hard (floods, cyclones, heat), but most people have **no simple way to see their own footprint**
- Existing carbon calculators are made for Europe or the USA:
  - no **rickshaw, CNG auto-rickshaw or Dhaka Metro**
  - UK or US factors: a UK bus emits about **6.7 times more** per passenger than the Indian bus value we use
  - answers in tonnes per year, which is hard to act on
- People need: **daily logging, local factors, Bangla, and clear tips**

**Visual:** a short side-by-side: "Typical calculator" vs "coTrack AI" (modes, factors, language).

**Speaker notes**
Bangladesh is one of the countries most affected by climate change, yet ordinary people have no easy tool to measure their own impact. The calculators we found are built for Western life: they don't know a rickshaw or a CNG, they use UK or US emission factors, and they talk in tonnes per year. For example, a UK bus emits about six to seven times more per passenger than the regional value we use, because buses here carry far more people. So we set out to build a tracker with local travel modes, local factors, Bangla support and practical tips.

**Source:** `docs/report/EMISSION_FACTORS_AND_DATA.md` §2 ("Why these sources?"), `docs/SRS.md` §1.2.

---

## Slide 3: Our solution and key features

**Presenter:** Anika · **Time:** 1:00

**On the slide**
- Log **transport** (8 modes, walking to car), **electricity** (kWh, or bill ÷ rate) and **food** (beef, chicken, fish, vegetarian meals)
- Every entry becomes **kg CO₂e** with one transparent formula
- **Dashboard**: this month vs goal, category breakdown, 8-week trend, "Saved so far"
- **Monthly goal**: a % cut from last month, or a kg limit
- **AI insights**: next week's forecast, spike alerts, ranked tips, What-If simulator
- **Monthly report** as a one-page PDF
- **English and Bangla**, Day and Night themes

**Visual:** 3–4 screenshots in a grid: Transport (`05-transport.png`), Dashboard (`09-dashboard.png`), AI insights (`10-insights.png`), Bangla dark (`18-bangla-dark.png`).

**Speaker notes**
The user logs three everyday categories. The app turns each entry into kilograms of CO₂-equivalent and shows the results on a dashboard against a monthly goal. The AI pages forecast next week, flag unusual weeks, and rank the changes that would save the most. Everything works in English and Bangla, and in a dark theme. We deliberately left out chatbots, leaderboards and automatic data import, to finish a working MVP first.

**Source:** `docs/SRS.md` §1.2 and §3, `docs/USER_MANUAL.md`.

---

## Slide 4: Architecture

**Presenter:** Alfi · **Time:** 1:00

**On the slide**
- **Frontend:** React 19 + Vite + Tailwind CSS, on **Vercel**
- **API server:** Node.js + Express 5 + Mongoose, on **Render** (Singapore)
- **Database:** **MongoDB Atlas** (free M0 cluster), 10 collections
- **ML service:** Python + FastAPI + scikit-learn, on Render
- The browser talks **only** to the Vercel site; Vercel forwards `/api/*` to the server
- **Only the server** talks to the database and the ML service
- If the ML service is asleep or slow (8 s), the server uses the baseline: **the app never breaks**

**Visual:** the architecture diagram from `docs/SRS.md` (browser → Vercel → Express API → MongoDB Atlas and ML service).

**Speaker notes**
We have three parts. The React frontend is hosted on Vercel. Every request to `/api` is forwarded by Vercel to our Express server on Render, so to the browser everything is one website and the login cookie just works. Only the server can reach the database and the ML service; the browser never sees either. The forecast model runs as a separate Python service because it needs Python's data libraries. If it doesn't answer within eight seconds, the server falls back to last week's total, so a sleeping ML service never breaks the app.

**Source:** `docs/report/backend_database_ml.md` (Architecture), `docs/DEPLOY.md`.

---

## Slide 5: Database and ER diagram

**Presenter:** Rajani · **Time:** 1:00

**On the slide**
- MongoDB Atlas, database `coTrackAI`, **10 collections**
- Core: `users`, `activities`, `emission_records`, `emission_factors`
- Results: `carbon_summaries`, `monthly_goals`, `forecasts`, `anomalies`, `recommendations`, `simulation_runs`
- **Every collection except `emission_factors` stores the user's id**, and every query filters by it
- One user → many activities; **each activity → exactly one emission record**
- The emission record keeps a **copy of the factor** used, so old results stay explainable

**Visual:** the ER diagram from `docs/diagrams/er.md`.

**Speaker notes**
Our data lives in ten MongoDB collections. The centre is the user: a user has many activities, summaries, goals, forecasts, spikes, tips and simulations, and each of those documents stores the user's id. That's how we guarantee that one person can never see another person's data: every query filters by the signed-in user. Each activity has exactly one emission record, which also stores a copy of the factor used. When a factor is corrected later, old results still show which value they were calculated with. The only shared collection is the emission factor library.

**Source:** `docs/diagrams/er.md`, `docs/SRS.md` §6, `docs/report/backend_database_ml.md` (Database).

---

## Slide 6: Carbon formula and Bangladesh factors

**Presenter:** Asma · **Time:** 1:00

**On the slide**
- **kg CO₂e = quantity × emission factor** (the units must match)
- Examples:
  - Car, 10 km × 0.153 = **1.53 kg**
  - Electricity, 150 kWh × 0.62 = **93 kg**
  - 2 beef meals × 8.4384 = **16.88 kg**
- **13 factors**, each with a source, year and version: 8 verified, 5 marked "Estimate"
  - Electricity 0.62 kg/kWh: Bangladesh Department of Environment
  - Transport: India GHG Program (closest regional match)
  - Food: Poore & Nemecek (2018), converted with Bangladesh portion sizes
- Walking, cycling and pedal rickshaw = 0 (no fuel burned)

**Visual:** the Emission factors page (`docs/images/manual/17-factors.png`).

**Speaker notes**
Every result in the app comes from one formula: quantity times emission factor, with matching units. The electricity factor is the official Bangladesh grid value. There are no official per-kilometre transport factors for Bangladesh, so we used Indian values as the closest regional match. For food we converted a large global study into per-meal values using Bangladesh's dietary guideline portions. Five factors depend on our own assumptions, so the app labels them "Estimate". Users can see every factor and its source on the Emission factors page.

**Source:** `docs/report/EMISSION_FACTORS_AND_DATA.md`, `docs/emission_factors_bd.md`, `docs/testing/calculation_tests.md`.

---

## Slide 7: Live demo

**Presenter:** Anika, with Alfi, Rajani and Asma · **Time:** 5:00

**On the slide**
- Live: **co-track-ai.vercel.app**
- Landing → Create account and 2-step setup → Log transport and food → Dashboard → AI insights → Forecast → Anomalies and Recommendations → What-If → Mark a tip as done → Monthly report PDF → Bangla and Night mode
- Backup: screen recording and screenshots

**Visual:** the slide stays simple (title + URL); switch to the browser.

**Speaker notes**
Follow `docs/presentation/DEMO_SCRIPT.md` step by step (who clicks what, and the line to say). Wake both Render servers 5 minutes before (the health links are in the script). Rajani's part (3:20–4:30): open a spike explanation, show the ranked tips ("a car-to-bus swap saves 20 km × (0.153 − 0.015) = 2.76 kg"), run What-If on the car trip ("before and after, without changing the real record"), then mark a tip as done and show "Saved so far" go up. If the internet fails, switch to the recording, then the screenshots.

**Source:** `docs/presentation/DEMO_SCRIPT.md`, `docs/presentation/SCREENSHOTS.md`.

---

## Slide 8: ML: forecast vs baseline

**Presenter:** Alfi · **Time:** 1:00

**On the slide**
- Question: **how many kg will next week be?**
- Model: **Random Forest** (300 trees), predicts the **change** from last week
- Features: the last 4 weekly totals, last week's transport, electricity and food, week of the year
- Data: **synthetic**, 10 pretend Bangladeshi households × 52 weeks (520 rows)
- **Time-based split**, no shuffling: train Feb–Oct, test the last 100 weeks (late Oct–Dec)
- Results on the 100 test weeks:

| | MAE (kg) | RMSE (kg) | R² |
|---|---|---|---|
| Random Forest | **1.325** | **1.705** | **0.9932** |
| Baseline: last week | 1.328 | 1.755 | 0.9928 |

- **Practically a tie**, and we report it honestly

**Visual:** the table above, and the Forecast page (`docs/images/manual/11-forecast.png`).

**Speaker notes**
Only the weekly forecast uses machine learning. A random forest predicts how much next week's total will change, based on the last four weeks. We had no year of real data, so we trained on synthetic data for ten invented households. We split by time, so every test week comes after every training week; shuffling would let the model see the future. We compared it with the simplest honest guess: next week equals last week. The model's average miss is 1.325 kg against 1.328 for the baseline, practically a tie. On data this regular, last week is already an excellent guess. We report that as it came out instead of tuning until the model wins. The pipeline works end to end, but this does not prove accuracy for real people.

**Source:** `docs/ml/model_results.md`, `docs/ml/MODEL.md`.

---

## Slide 9: Forecast, anomalies, recommendations, What-If

**Presenter:** Rajani / Alfi · **Time:** 1:00

**On the slide**
- **Forecast**: next week's model forecast next to the baseline; falls back to "simple estimate" if the model can't run (fewer than 4 weeks of data, or the service is asleep)
- **Anomalies** (a rule, not ML): a category's week is a spike if it is above **mean + 2 × standard deviation** of the user's earlier weeks (needs 4+ earlier weeks)
- **Recommendations** (a rule): saving = amount in the last 30 days × (old factor − new factor), ranked by saving
  - Example: car → bus for 20 km saves 20 × (0.153 − 0.015) = **2.76 kg**
- **What-If**: compare an activity with another option; **never changes the real record**
- **Mark as done**: the tip is tracked in "Saved so far" and the other tips re-rank

**Visual:** Anomalies (`12-anomalies.png`), Recommendations (`13-recommendations.png`) and What-If (`14-what-if.png`) screenshots.

**Speaker notes**
These four pages turn the numbers into advice. The forecast shows the model next to the baseline so the user can compare. Spikes and tips are deliberately simple rules rather than machine learning, because rules are easy to test and the user can see exactly why: a spike is a week more than two standard deviations above the user's own average, and a tip's saving is the amount times the difference between the two factors. The What-If simulator only reads the activity and saves the comparison separately, so the real record is never changed. When a user marks a tip as done, it counts towards "Saved so far" and the remaining tips re-rank.

**Source:** `docs/ml/MODEL.md` §8, `server/src/services/insights.js`, `server/src/services/simulations.js`.

---

## Slide 10: Security and privacy

**Presenter:** Alfi · **Time:** 0:45

**On the slide**
- Passwords hashed with **bcrypt**; never sent back by the API
- Login = **JWT in an httpOnly cookie** (Secure in production, 7 days): page scripts can't read it
- **Every query filters by the signed-in user's id**; a two-account test tried every endpoint with the other account's ids and got 404
- All inputs validated with realistic limits; errors never show stack traces
- Sign-in rate-limited (30 attempts per 15 minutes per IP); CSRF header on every change
- Secrets only in `server/.env` and Render settings, never in git
- Security check: **90 / 90** automated checks passed

**Visual:** a small padlock icon and the checklist.

**Speaker notes**
Carbon data says a lot about someone's daily life, so we treated it as private. Passwords are hashed with bcrypt. The login token lives in an httpOnly cookie, so a script on the page can't steal it. Every database query includes the signed-in user's id; we proved this with a test where one account tried to read and change another account's data through every endpoint, and every attempt failed. Inputs are validated, sign-in is rate-limited, and no secret has ever been committed to git.

**Source:** `docs/testing/SECURITY_CHECK.md`, `docs/report/backend_database_ml.md` (Security).

---

## Slide 11: Testing summary

**Presenter:** Rajani / Asma · **Time:** 1:00

**On the slide**
- **QA checklist:** 81 checks over all 18 pages
  - Run 1 (local, fake API): 75 pass, 1 fail, 5 not testable
  - Run 2 (live site, real database): **80 pass, 0 fail**, 1 not testable
- **Calculation tests:** 16 hand-worked cases; every result matches the app
- **UI check:** 18 pages at phone, tablet and laptop widths; loading, error and empty states; labels, contrast, colour-only signals → **10 issues opened, all fixed**
- **API and backend:** 67 / 67 endpoint tests, 90 / 90 security checks
- **ML service:** 26 / 26 tests
- Every pull request must pass the build and lint check

**Visual:** a small table of the numbers above; optional screenshot of the closed GitHub Issues list.

**Speaker notes**
We tested at several levels. Rajani wrote a QA checklist of 81 checks covering every page and 16 calculation cases worked out by hand. The first run, on a local copy with a fake API, found one bug. Asma's second run on the live site with the real database passed all 80 checks that could be run. Rajani's UI check looked at every page at phone, tablet and laptop width and checked accessibility; it found ten problems, each became a GitHub Issue for the page's owner, and all ten were fixed. The backend has its own endpoint and security tests, and the ML service has 26 tests.

**Source:** `docs/testing/QA_CHECKLIST.md`, `docs/testing/TEST_REPORT.md`, `docs/testing/calculation_tests.md`, `docs/testing/UI_CHECK.md`, `docs/testing/api_test_log.md`, `docs/testing/SECURITY_CHECK.md`, `docs/ml/MODEL.md` §10.

---

## Slide 12: Challenges and what we learned

**Presenter:** Everyone (one point each) · **Time:** 1:00

**On the slide**
- **Anika:** keeping four people's pages looking like one app → shared components, a style guide and one route file per person
- **Alfi:** a sleeping free ML server must not break the app → an 8-second timeout and a baseline fallback
- **Asma:** no official Bangladesh factors for transport and food → regional and global sources, clearly marked "Estimate"
- **Rajani:** testing what users really experience → checklists, a UI check at phone width and GitHub Issues for every problem
- **All of us:** git branches, pull requests and code review; being honest when the model only ties the baseline

**Visual:** four small photos or initials, one point each.

**Speaker notes**
Each of us says one sentence about their biggest challenge. Our shared lesson: work in small pull requests that a teammate reviews, test against the real deployed system, and report results honestly, including when the machine-learning model only ties a simple baseline.

**Source:** `docs/report/frontend.md`, `docs/report/backend_database_ml.md`, `docs/report/EMISSION_FACTORS_AND_DATA.md`, `docs/testing/UI_CHECK.md`.

---

## Slide 13: Limitations and future work

**Presenter:** Everyone · **Time:** 0:45

**On the slide**
- **Limitations**
  - The model is trained on **synthetic data**: it shows the method works, not real-world accuracy
  - 5 factors are estimates; transport values are from 2015 and from India
  - Only transport, electricity and food (no flights, gas cooking or shopping)
  - Free servers sleep: the first page after a quiet period can take up to a minute
  - The spike rule is too sensitive when every week is identical (demo data)
- **Future work**
  - Retrain on real, consented user data; add a second year for seasons
  - Official Bangladesh factors (for example Dhaka MRT energy per passenger-km)
  - More categories; a minimum increase for spike alerts; a forecast range instead of one number

**Visual:** two columns: "Limits today" and "Next steps".

**Speaker notes**
We want to be clear about what the app can't do yet. The forecast was trained on synthetic data, some factors are estimates, and the app covers three categories. Our next steps would be real, consented data to retrain the model, official Bangladesh factors as they are published, more categories, and a smarter spike rule.

**Source:** `docs/ml/MODEL.md` §9, `docs/testing/TEST_REPORT.md` (Known limitations), `docs/report/EMISSION_FACTORS_AND_DATA.md` §5.

---

## Slide 14: Thank you / Q&A

**Presenter:** Rajani · **Time:** 0:15

**On the slide**
- Thank you!
- Try it: **co-track-ai.vercel.app**
- Code: **github.com/itsAnika/CoTrackAI**
- Questions?

**Visual:** the landing page screenshot or a QR code to the live site.

**Speaker notes**
Thank you for listening. You can try coTrack AI yourself at the address on the screen. We're happy to answer your questions. (For practice answers, see `docs/presentation/VIVA_QA.md`.)
