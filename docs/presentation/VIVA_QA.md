# coTrack AI: viva question bank

**54 likely examiner questions with short answers**, in six groups: Frontend, Backend, Database, Carbon formula, ML vs baseline, and Testing.

**How to use it**
- Each answer is 2–3 sentences: say it in your own words, then stop. If the examiner wants more, they will ask.
- **First** is who answers first (the person who built that part); **Backup** helps if they get stuck.
- Every answer is based on the code or a document in this repository; the **Where to check** line under each group says where.
- Mock viva: each member picks 5 questions from groups that are **not** their own and asks another member.

---

## 1. Frontend

*Where to check:* `docs/report/frontend.md`, `client/src/`.

| # | Question | Short answer | First | Backup |
|---|---|---|---|---|
| F1 | What is the frontend built with? | React 19 with Vite for the development server and build, Tailwind CSS v4 for styling and React Router 7 for the pages. It is deployed on Vercel. | Anika | Rajani |
| F2 | How does a page get its data? | A page calls `useApi('/dashboard')` (`client/src/lib/useApi.js`), which shows "Loading…", then the data or an error message. All requests go through one file, `client/src/api/client.js`, the only place that calls `fetch()`. | Anika | Rajani |
| F3 | How do you stop a signed-out person from opening the Dashboard? | `RequireAuth` in `App.jsx` checks who is signed in (from `/api/auth/me`) and sends signed-out visitors to Sign in. The server also refuses every data request without a valid login cookie (401), so the check doesn't depend on the browser. | Anika | Alfi |
| F4 | Why does the browser never call the Render server directly? | Vercel forwards every `/api/*` request to the server (`client/vercel.json`), so the browser sees one website. That way the httpOnly login cookie works without cross-site settings, and the server's address is never needed in the frontend. | Anika | Alfi |
| F5 | What is the mock API and why did you have it? | `client/src/api/mock.js` is a fake API that runs in the browser with the same paths and answers as the real server. With `VITE_USE_MOCK=true` we could build and test pages before the backend existed; with `false` the same pages use the real server. | Rajani | Anika |
| F6 | How did four people add pages without merge conflicts? | Each person has their own route file in `client/src/pageRoutes/` (`anika.jsx`, `alfi.jsx`, `rajani.jsx`, `asma.jsx`) and only edits their own pages. Shared parts like buttons, cards and charts live in shared components owned by Anika. | Anika | Rajani |
| F7 | How does the Bangla version work? | Every piece of text lives in `client/src/i18n/` in English and Bangla, and pages read it from the language setting instead of writing text directly. Numbers and dates also switch to Bangla digits. | Asma | Anika |
| F8 | What did you do for accessibility? | Every input has a label, errors are written in words under the field, chart categories use patterns as well as colours, and unread notifications have a "New" label. Contrast was checked against WCAG AA (4.5 : 1) in both themes, and every data page has loading, error and empty states. | Rajani | Anika |
| F9 | Which chart library did you use? | None: the weekly bars and the donut are hand-written SVG components in `client/src/components/app/charts.jsx`. That keeps the app small and let us add stripes and dots so categories can be told apart without colour. | Anika | Rajani |

## 2. Backend

*Where to check:* `docs/report/backend_database_ml.md`, `docs/API.md`, `docs/testing/SECURITY_CHECK.md`, `server/src/`.

| # | Question | Short answer | First | Backup |
|---|---|---|---|---|
| B1 | What does the backend do? | It is a Node.js + Express 5 API on Render with all the business logic: sign-in, validation, the carbon calculation, goals, insights, the What-If simulator and the report. It is the only part that talks to MongoDB Atlas and the ML service. | Alfi | Anika |
| B2 | Walk me through what happens when a user saves an activity. | `POST /api/activities` passes the security middleware, then the login check (JWT cookie), then validation. The server multiplies the amount by the active factor, saves the activity, its emission record and the month's summary, and answers 201 with `emissionKg`. | Alfi | Rajani |
| B3 | How does login work? | The password is checked with bcrypt and the server sets a JWT (signed with HS256, valid 7 days) in an httpOnly cookie called `cotrack_session`. On each request the middleware verifies the token and loads the user; without a valid token the answer is 401. | Alfi | Anika |
| B4 | How are passwords stored? | Only a bcrypt hash with cost 12 is stored (`passwordHash`), never the password. The API never sends the hash back, and a wrong password and an unknown email get the same answer in about the same time. | Alfi | Asma |
| B5 | Why an httpOnly cookie and not localStorage? | JavaScript on the page can't read an httpOnly cookie, so a malicious script can't steal the login token. In production it is also Secure (HTTPS only) and SameSite=Lax. | Alfi | Anika |
| B6 | How do you make sure a user sees only their own data? | Every query on user data filters by the signed-in user's id (`req.user._id`); an activity is looked up by `{ _id, userId }`, so another user's id gives 404. A two-account security test tried every endpoint with the other account's ids and never got their data. | Alfi | Rajani |
| B7 | How do you validate input? | Every body and query value goes through `server/src/utils/validate.js`: types, required fields, allowed values, realistic limits (for example at most 1000 km a trip, 10 meals per entry) and no future dates. Objects like `{ "$gt": "" }` are refused, so NoSQL injection fails with 400. | Alfi | Asma |
| B8 | What does an error response look like? | Always `{ "error": { "code", "details" } }`, for example `400 VALIDATION` (with the field and the rule that failed) or `401 UNAUTHORIZED`. Unexpected errors become `500 SERVER_ERROR` with no stack trace, and the frontend turns the code into an English or Bangla message. | Alfi | Rajani |
| B9 | What other protections did you add? | Helmet security headers, a 50 kB body limit, CORS only for the Vercel site, a required `X-Requested-With: coTrack` header on every change (against cross-site requests) and a sign-in rate limit of 30 attempts per 15 minutes per IP. Secrets live only in `server/.env` and on Render, never in git. | Alfi | Anika |

## 3. Database

*Where to check:* `docs/diagrams/er.md`, `docs/SRS.md` §6, `docs/report/backend_database_ml.md` (Database), `server/src/models/`.

| # | Question | Short answer | First | Backup |
|---|---|---|---|---|
| D1 | Which database did you use and why? | MongoDB Atlas (free M0 cluster) with Mongoose, as the project specification asks. Nested data like an activity's electricity details or a record's copy of the factor fits documents well, and Mongoose schemas still give types, required fields and indexes. | Alfi | Rajani |
| D2 | How many collections are there? | Ten: `users`, `activities`, `emission_records`, `emission_factors`, `carbon_summaries`, `monthly_goals`, `forecasts`, `anomalies`, `recommendations` and `simulation_runs`. | Rajani | Alfi |
| D3 | Explain the main relationships in your ER diagram. | One user has many activities, summaries, goals, forecasts, spikes, tips and simulations; each of those stores the user's `_id` as `userId` or `user`. Each activity has exactly one emission record, linked by `activityId`, which is unique. | Rajani | Alfi |
| D4 | MongoDB has no foreign keys, so how do you keep the links correct? | The links are ids stored in the documents, and the server code enforces them: it always checks the activity belongs to the user before writing its record, and deleting an activity also deletes its record. Unique indexes stop duplicates, for example one record per activity and one goal per user per month. | Alfi | Rajani |
| D5 | Why copy the factor into each emission record? | So every old result can be explained with the exact value it used. When a factor is corrected (like the metro value, v2 to v2.1), old records don't change silently; a migration can recalculate them on purpose. | Asma | Alfi |
| D6 | Which collection doesn't belong to a user, and why? | `emission_factors`: it's shared reference data that every user reads and nobody can change through the API. Factors are versioned, never deleted; an old version is marked `isActive: false`. | Asma | Rajani |
| D7 | Why store monthly summaries instead of adding up every time? | `carbon_summaries` keeps each user's monthly totals, rebuilt whenever an activity in that month is added, edited or deleted. That keeps the Dashboard and the report fast. | Alfi | Anika |
| D8 | What indexes did you add? | For example `email` unique on users, `{ userId, date, createdAt }` on activities, `activityId` unique on emission records, `{ user, month }` unique on goals and `{ user, targetWeekStart }` unique on forecasts. They speed up the common queries and enforce the "only one" rules. | Alfi | Rajani |

## 4. Carbon formula

*Where to check:* `docs/report/EMISSION_FACTORS_AND_DATA.md`, `docs/emission_factors_bd.md`, `docs/testing/calculation_tests.md`, `server/src/services/calculation.js`.

| # | Question | Short answer | First | Backup |
|---|---|---|---|---|
| C1 | What is the formula? | kg CO₂e = quantity × emission factor, and the units of the quantity and the factor must match (km with per-km, kWh with per-kWh, meals with per-meal). The server stores the result with 4 decimals and the app shows at most 2. | Asma | Rajani |
| C2 | Work out 150 kWh of electricity. | 150 × 0.62 = 93 kg CO₂e. This is test case CALC-05 in our calculation tests, and the app shows 93. | Rajani | Asma |
| C3 | Work out a 10 km car trip, and the same by bus. | Car: 10 × 0.153 = 1.53 kg. Bus: 10 × 0.015161 = 0.15 kg, about ten times less, because a bus is shared by many passengers. | Asma | Rajani |
| C4 | Where does the electricity factor come from? | 0.62 kg per kWh is the official Bangladesh grid emission factor from the Department of Environment (FY2021-22, published 2025). It is the only factor measured for Bangladesh itself. | Asma | Rajani |
| C5 | Why use Indian transport factors? | We found no official per-km transport factors for Bangladesh, and Indian buses, CNGs and small motorbikes are the closest regional match (India GHG Program, 2015). A UK bus factor would be about 6.7 times higher per passenger. | Asma | Alfi |
| C6 | How did you get "per meal" food factors? | We took kg CO₂e per kg of food from Poore & Nemecek (2018) and multiplied by Bangladesh portion sizes from the National Dietary Guidelines 2025 (90 g rice, 150 g vegetables, plus 80 g fish, chicken or beef, or 30 g dal). For example a beef meal is 8.4384 kg. | Asma | Rajani |
| C7 | Why is a rickshaw 0? | A pedal rickshaw, like walking or cycling, burns no fuel, and the app counts direct emissions only. Battery rickshaws are not included. | Asma | Rajani |
| C8 | What does "Estimate" mean on the factors page? | The inputs are real sources, but the value also depends on our own assumptions, like portion sizes or scaling the UK metro value to the Bangladesh grid. Five of the 13 factors are estimates: metro and the four food types. | Asma | Rajani |
| C9 | How is electricity from a bill calculated? | kWh = bill amount ÷ rate per kWh, both taken from the user's own bill, then kWh × 0.62. For example a 1240-taka bill at 8 taka per kWh is 155 kWh, so 96.1 kg CO₂e. | Asma | Alfi |

## 5. ML vs baseline

*Where to check:* `docs/ml/MODEL.md`, `docs/ml/model_results.md`, `ml-service/`.

| # | Question | Short answer | First | Backup |
|---|---|---|---|---|
| M1 | What does the model predict? | A user's total kg CO₂e for next week. It predicts the change from last week, and the forecast is last week's total plus that change. | Alfi | Rajani |
| M2 | What is the baseline and why do you need it? | The baseline is "next week = last week's total". A model is only worth using if it beats the simplest honest guess, so the playbook requires every ML claim to be compared against it. | Alfi | Rajani |
| M3 | What are your results? | On 100 test weeks the Random Forest has MAE 1.325 kg, RMSE 1.705 kg and R² 0.9932; the baseline has 1.328, 1.755 and 0.9928. That's practically a tie, and we report it honestly. | Alfi | Rajani |
| M4 | What do MAE, RMSE and R² mean? | MAE is the average miss in kg per week, so smaller is better. RMSE is like MAE but big misses count more. R² is the share of the week-to-week variation the forecast explains, where 1 is perfect. | Rajani | Alfi |
| M5 | Why did you split by time and not randomly? | Forecasting means predicting the future from the past, so every test week must come after every training week. A random shuffle would let the model learn from later weeks, which is impossible in real life and makes results look too good. | Alfi | Rajani |
| M6 | What data did you train on? | Synthetic data: 10 pretend Bangladeshi households × 52 weeks of 2025 = 520 rows, made with our own factors, with summer electricity, an Eid beef week and ±10% random noise. We had no year of real user data. | Alfi | Asma |
| M7 | Why does the model not beat the baseline? | Each pretend household keeps the same habits all year with only ±10% noise, so last week is already an excellent guess. We fixed the settings in advance and did not tune on the test weeks to make the model win. | Alfi | Rajani |
| M8 | Why a Random Forest? | It handles a mix of features without scaling, can learn non-linear jumps like the Eid week, resists overfitting with a minimum leaf size of 5, and shows feature importances. A linear model can't learn "Eid week = food jumps", and a neural network needs far more than 480 examples. | Alfi | Rajani |
| M9 | What happens if the ML service is down or the user is new? | With fewer than 4 weeks of data the service returns the baseline. If the service is slow (8 seconds) or not reachable, the server uses last week's total itself and marks it as a fallback, so the page shows "simple estimate" and never breaks. | Rajani | Alfi |
| M10 | Are spikes and tips machine learning? | No, they are rules, because rules are easy to test and to explain. A spike is a week above the user's mean + 2 × standard deviation (with 4+ earlier weeks); a tip's saving is the amount in the last 30 days × (old factor − new factor). | Rajani | Alfi |

## 6. Testing

*Where to check:* `docs/testing/` (QA checklist, test report, calculation tests, UI check, API test log, security check).

| # | Question | Short answer | First | Backup |
|---|---|---|---|---|
| T1 | How did you test the app? | A QA checklist of 81 checks over all 18 pages, 16 hand-worked calculation cases, a whole-app UI check, API and security tests on the backend, and 26 tests in the ML service. Every pull request must also pass the build and lint check. | Rajani | Asma |
| T2 | What were the QA results? | Run 1 (local, fake API): 75 pass, 1 fail, 5 not testable. Run 2 on the live site with the real database: 80 pass, 0 fail, 1 not testable (it needs the server switched off, which we can't do on Render). | Asma | Rajani |
| T3 | What did the UI check find? | All 18 pages at 375, 768 and 1280 px, checking loading, error and empty states, labels, button text, colour-only signals and contrast. It found 10 problems, such as missing loading states and low contrast; each became a GitHub Issue for the page's owner and all were fixed. | Rajani | Anika |
| T4 | How did you test the carbon calculations? | We worked out 16 cases by hand (at least 3 per category plus 6 edge cases such as a negative or zero distance, too many meals and editing an entry) and compared them with what the app showed. Every case matched. | Rajani | Asma |
| T5 | What happens when you find a bug? | It becomes a GitHub Issue with steps to reproduce, assigned to the page's owner with labels like `bug` and `frontend`. The owner fixes it in a pull request, a teammate reviews it, and the test is run again. | Rajani | Anika |
| T6 | How did you test security? | An automated script with 90 checks, including a two-account test where one account tries to read and change the other's data through every endpoint. It also checks validation, rate limiting, error responses and the cookie settings; all 90 passed. | Alfi | Rajani |
| T7 | How did you test the API? | Each endpoint was called with good and bad input (for example missing fields, wrong ids, no login) and the status code and response were compared with `docs/API.md`; 67 of 67 checks passed. | Alfi | Asma |
| T8 | What are the known limitations of your testing? | We tested in Microsoft Edge only, mostly with automated scripts, and the ML results are on synthetic data. There is no automated browser test suite for the frontend; we used checklists instead. | Asma | Rajani |
| T9 | How do you keep tests from touching real users' data? | Test runs used fresh test accounts (for example `qa.run2…@example.com`), and the backend team compared fingerprints of existing records before and after each run against Atlas. | Asma | Alfi |

---

**Total: 54 questions** (Frontend 9, Backend 9, Database 8, Carbon formula 9, ML vs baseline 10, Testing 9).

## Practice quiz (Task 08)

On 27 Dec 2026 Rajani answered 10 questions from this bank in her own words: **10 of 10 correct** (goal: 8).

| Question | Topic | Result |
|---|---|---|
| M4 | MAE, RMSE and R² | ✅ |
| M2 | What the baseline is and why we need it | ✅ |
| M5 | Time-based split | ✅ |
| D3 | User, activity and emission record links | ✅ |
| C2 | 150 kWh × 0.62 = 93 kg CO₂e | ✅ |
| M10 | Spikes and tips are rules, not ML | ✅ |
| F5 | The mock API | ✅ |
| T3 | The UI check and its issues | ✅ |
| B6 | Each user sees only their own data | ✅ |
| M9 | ML service down, or fewer than 4 weeks | ✅ |

Points to add next time: name our exact baseline ("next week = last week's total"), say the unit **kg CO₂e**, give the tip formula (amount × (old factor − new factor)), and say all 10 UI-check issues are fixed.
