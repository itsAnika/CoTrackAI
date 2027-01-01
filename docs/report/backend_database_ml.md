# Final report draft: Backend, Database and Machine Learning sections

> **Draft for the final report (Alfi, Task 08).** Anika assembles the report; these three sections can be pasted in as they are and renumbered. Figures to add: the architecture diagram (`docs/SRS.md` §5), the ER diagram (`docs/diagrams/er.md`) and the results table below. Every number here comes from the code or from a test run recorded in `docs/testing/`, `server/README.md` or `docs/ml/MODEL.md`.

---

## Backend

### Architecture
coTrack AI has three parts that talk over HTTP:

1. **React frontend** (Vite, Tailwind CSS), hosted on Vercel.
2. **API server** (Node.js, Express 5, Mongoose), hosted on Render. It holds all the business logic: sign-in, validation, the carbon calculation, goals, insights, the simulator and the report.
3. **ML service** (Python, FastAPI, scikit-learn), a separate Render service. It only forecasts next week's emissions.

The browser only ever talks to the Vercel site. Vercel forwards every `/api/*` request to the API server, so the frontend and the API share one origin, and the session cookie never has to cross sites. Only the API server talks to MongoDB Atlas and to the ML service; the browser can reach neither directly.

We kept the ML part as its own service because the model needs Python's data libraries while the rest of the backend is JavaScript, and because a slow or sleeping ML service must never stop the app: if it doesn't answer within 8 seconds, the API server falls back to last week's total and marks the forecast as a fallback.

### How a request is handled
Taking "add a transport activity" as the example (`POST /api/activities`):

1. **Security middleware** (`server/src/app.js`): Helmet sets secure HTTP headers, the JSON body is limited to 50 kB, CORS headers are given only to the Vercel origin, and state-changing requests must carry the header `X-Requested-With: coTrack` (a CSRF guard: another website cannot add it without a CORS preflight, which the server never approves).
2. **Authentication** (`middleware/auth.js`): the JWT in the httpOnly cookie `cotrack_session` is verified (HS256, 7 days) and the user is loaded. Without a valid token the answer is `401`.
3. **Validation** (`services/activities.js`, `utils/validate.js`): every field is checked against its type, its allowed values and realistic limits (for example, at most 1000 km per trip and per day, 3000 kWh per month, 10 meals per entry and 30 per day). Errors come back as `400` with the field and the rule that failed, which the frontend translates into English or Bangla.
4. **Calculation** (`services/calculation.js`): `kg CO₂e = amount × factor`, where the amount is km × trips, kWh (typed in, or bill ÷ rate per kWh) or meals, and the factor is the active Bangladesh emission factor for that activity.
5. **Saving**: the activity, its emission record (with a copy of the factor used) and the month's summary are written to MongoDB.
6. **Response**: `201` with the saved activity, including `emissionKg`.

All 23 endpoints follow the same pattern: routes in `server/src/routes/`, logic in `server/src/services/`, data shapes in `server/src/models/`. Every error uses one JSON shape, `{ "error": { "code", "details" } }`, and never includes a stack trace. The full list, with an example request and response for each, is in `docs/API.md`.

### Main features of the API
| Area | Endpoints | What the backend does |
|---|---|---|
| Accounts | register, login, logout, me, profile | bcrypt-hashed passwords (cost 12), httpOnly session cookie, rate-limited sign-in (30 attempts per 15 minutes per IP) |
| Activities | list, monthly totals, add, edit, delete, restore demo data | Validation, calculation, emission records and monthly summaries kept in step |
| Factors | list | The 13 active, source-referenced Bangladesh factors |
| Dashboard | dashboard | This month and last month, category breakdown, 8-week trend, recent entries, goal, forecast and an insights preview, in one call |
| Goal | get/set this month's goal | A percentage cut from last month, or a kg cap; progress and status worked out on every call |
| Insights | insights, notifications | Forecast (ML), spikes (above the highest of mean + 2 × std, 1.2 × mean and mean + 1 kg), top contributors, ranked tips; notifications built on the fly |
| Planner | simulations, mark tip as done, monthly report | What-If saving, total saved from completed tips, all data for the printable report |

### Security
The security pass (Task 07, `docs/testing/SECURITY_CHECK.md`) checked every point of the team checklist:
- Secrets (`MONGODB_URI`, `JWT_SECRET`) live only in `server/.env` and in Render's settings, never in git.
- Every query filters by the signed-in user's id, so one user can never read or change another user's data. A two-account test tried every endpoint with the other account's ids and got `404` each time.
- Inputs are validated with upper limits a real household cannot exceed.
- The session cookie is httpOnly (and Secure in production), so page scripts cannot steal it.
- Login and registration are rate-limited; a wrong password and an unknown email give the same answer in about the same time.

### Testing
| Test | Result |
|---|---|
| Real API check against MongoDB Atlas, two accounts (Task 03) | 42/42 |
| Monthly goal API (Task 04) | 37/37 |
| Insights and notifications, deliberate-spike and steady users, against Atlas (Task 06) | 46/46 |
| Spike, tip and forecast-fallback rules (Task 06) | 33/33 |
| Simulator, mark as done and report API (Anika, Task 08) | 32/32 |
| Security pass, two accounts, against Atlas (Task 07) | 90/90 |
| ML service unit and API tests | 26/26 |
| API documentation matches the code (`server/scripts/docs/apiDocsCheck.js`) | 25/25 endpoints |

Asma's QA run on the deployed site (`docs/testing/TEST_REPORT.md`) covers the same flows from the user's side.

---

## Database

### Choice
The project specification names **MongoDB Atlas with Mongoose**. We use one free M0 cluster with one database, `coTrackAI`. A document database suits the data: an activity's electricity details, an emission record's copy of the factor it used and a report's nested totals are naturally sub-documents, and Mongoose schemas still give us types, allowed values, required fields and indexes in the code.

### Collections
There are **10 collections**. Every collection except `emission_factors` belongs to one user: its documents store that user's `_id` (`userId` or `user`), and every query filters by it.

| Collection | One document is… | Key fields | Indexes |
|---|---|---|---|
| `users` | an account | `name`, `email`, `passwordHash` (never returned by the API), `profile { division, householdSize, transportModes }`, `lastLoginAt` | `email` unique |
| `emission_factors` | one factor in one version | `key` (e.g. `transport.bus`), `value` (kg CO₂e per unit), `unit`, `source`, `sourceUrl`, `status`, `gasBasis`, `version`, `isActive` | `{ key, version }` unique |
| `activities` | one logged activity | `userId`, `category`, `type`, `date`, `quantity`, `unit`, `trips`, `electricity { inputMode, billAmount, ratePerKwh, acHours, fanHours }`, `emissionKg` | `{ userId, date, createdAt }`, `{ userId, category, date }` |
| `emission_records` | the calculation for one activity | `userId`, `activityId`, `activityAmount`, `kgCO2e`, `factor { key, value, unit, version }`, `calculatedAt` | `activityId` unique, `{ userId, date }` |
| `carbon_summaries` | one user's month | `userId`, `periodKey` ("2026-12"), `totalKg`, `byCategory`, `activityCount` | `{ userId, period, periodKey }` unique |
| `monthly_goals` | one user's goal for one month | `user`, `month`, `goalType` (`percent` or `kg_cap`), `goalValue`, `baselineKg` | `{ user, month }` unique |
| `forecasts` | one user's forecast for one week | `user`, `targetWeekStart`, `predictedKg`, `baselineKg`, `modelVersion`, `fallback`, `reason`, `inputHash` | `{ user, targetWeekStart }` unique |
| `anomalies` | one detected spike | `user`, `category`, `weekStart`, `observedKg`, `expectedKg`, `stdKg`, `thresholdKg`, `explanation` | `{ user, category, weekStart }` |
| `recommendations` | one tip | `user`, `key`, `fromActivity`, `toActivity`, `quantity`, `oldFactor`, `newFactor`, `estSavingKg`, `rank`, `status`, `completedAt` | `{ user, key }` unique, `{ user, status, rank }` |
| `simulation_runs` | one What-If comparison | `user`, `activityId`, `fromType`, `altType`, `amount`, `beforeKg`, `afterKg`, `savingKg` | `{ user, createdAt }` |

The relationships are drawn in `docs/diagrams/er.md`: one user has many activities, summaries, goals, forecasts, spikes, tips and simulations; each activity has exactly one emission record.

### Design decisions
- **The factor is copied into each emission record.** When a factor is corrected (as happened when the metro value changed from v2 to v2.1), old records still show which value they were calculated with, and a migration can recalculate them deliberately, with a backup and a dry run, instead of their totals silently changing.
- **Factors are versioned, never deleted.** A new version is inserted and the old one is marked inactive (`isActive: false`, `supersededBy`), so the history stays.
- **Monthly summaries are stored, not worked out each time.** They are rebuilt for the affected months whenever an activity is added, edited or deleted, which keeps the Dashboard and the report fast.
- **Unique indexes enforce the rules** that the code relies on: one account per email, one record per activity, one goal per user per month, one forecast per user per week and one tip per user per alternative. They also stop duplicates when two requests arrive at the same moment.
- **Dates are calendar days.** Activities store the day as UTC midnight, and the client sends its own "today", so a week or month always follows the user's Bangladesh calendar.

### Data integrity
The Atlas migrations (the Round 2 factor update and the Task 02 metro update) were done with a backup, a read-only dry run, a single transaction and a post-migration check that every record still equals amount × factor. Before and after every test run against Atlas we compared fingerprints of all existing records to prove that tests only added their own test accounts' data.

---

## Machine learning

### Goal and data
The model forecasts a user's **total CO₂e for next week**. Because there is no year of real user data, it is trained on a **synthetic dataset** of 10 invented Bangladeshi households over 52 weeks of 2025 (520 weekly rows), generated with a fixed seed from the team's Bangladesh emission factors. The generator adds realistic effects: 40% more electricity from April to September, six extra beef meals in the Eid-ul-Adha week, and ±10% random variation every week.

### Method
- **Features:** the total of each of the previous 4 weeks, last week's transport, electricity and food totals, and the week of the year being forecast.
- **Target:** the change from last week; the forecast is last week's total plus the predicted change. A random forest can only predict values in the range it was trained on, and predicting the change lets it follow real households whose totals are higher than the synthetic ones.
- **Model:** a random forest regressor (300 trees, minimum 5 samples per leaf, fixed random seed). It handles non-linear effects such as Eid without feature scaling, resists over-fitting on a small dataset and can be explained through feature importances. The settings were fixed in advance, not tuned on the test data.
- **Split:** by time, without shuffling. The first 80% of the forecast weeks (380 examples, February to October) are for training and the last 20% (100 examples, late October to December) for testing, so the model never sees the future. Shuffling would leak future weeks into training and overstate the accuracy.
- **Baseline:** next week equals last week's total.

### Results
| On the 100 test weeks | MAE (kg) | RMSE (kg) | R² |
|---|---|---|---|
| Random forest | 1.325 | 1.705 | 0.9932 |
| Baseline (last week) | 1.328 | 1.755 | 0.9928 |

The model and the baseline are practically tied: the model's average miss is 0.003 kg smaller, its RMSE is slightly lower (fewer large misses), and it is closer in 50 of the 100 weeks. The most important features were last week's food total and the week of the year, which together capture the Eid spike. On data where each household keeps the same habits all year, last week is already an excellent predictor, so a large improvement was not expected. We report the result as it came out.

### Integration
The ML service exposes `GET /health` and `POST /forecast`. The API server sends the user's weekly totals and stores the answer in `forecasts`, reusing it until the totals change. With fewer than 4 weeks of data the service returns the baseline; if the service can't be reached, the API server uses the baseline itself and marks the forecast as a fallback. Spikes and recommendations are deliberately **rules, not machine learning**: a spike is a week above the user's mean plus two standard deviations, and a tip's saving is the amount in the last 30 days × (old factor − new factor). Rules are transparent and easy to test.

### Limitations
- The results are on synthetic data; they show that the pipeline works, not real-world accuracy.
- One year of data means the model cannot learn seasonal patterns for the test months.
- Ten invented households cannot represent real behaviour such as travel, guests or power cuts.
- The app stores whole-household electricity while the dataset divides it by household size, so real totals can lie outside the training range.
- New users need 4 weeks of data before the model is used.
- The spike rule also needs more than 20% and more than 1 kg above the usual week. Without that, perfectly regular weeks (such as the demo data) have a standard deviation of 0 and even a 5% increase was reported as a spike. The cost: smaller rises in very steady households are not flagged.

### Future work
Collect real, consented user data and retrain on it; add a second year for seasonality; compare with a simple seasonal model; and show a forecast range rather than a single number.
