# Security check (Task 07)

Alfi's security pass over the whole API (`server/`), the ML service (`ml-service/`) and the client's fake API (`client/src/api/mock.js`). It covers every endpoint, including Anika's Task 08 endpoints (`/simulations`, `/recommendations/:id`, `/reports/monthly`).

- **Branch:** `fix/security-pass`. **Date:** 27 Dec 2026.
- **Automated test:** `node server/scripts/task07/securityCheck.js` (90 checks; how to run it is below).

## Checklist

- [x] **`MONGODB_URI` and `JWT_SECRET` live only in `server/.env` and on Render.**
  - Every commit in the repository was searched: no `.env` file was ever committed (only `server/.env.example` and `client/.env.example`, which hold placeholders), and no Atlas address with a password, JWT secret or API key appears anywhere in the history.
  - `.gitignore` ignores `.env` and `.env.*` (except `.env.example`).
  - The server reads secrets only in `src/config/env.js`. A missing variable is reported by name, never by value, and the error log removes Atlas addresses (`<redacted-uri>`).
  - `client/.env` only switches the mock on or off. It holds no secrets, because everything in it is built into the public JavaScript.
- [x] **Every query filters by the signed-in user (`req.user._id`).** I read every database call in `server/src` (about 60):
  - Activities, emission records, summaries, goals, forecasts, anomalies, tips and simulations: each read and write has `userId`/`user` in its filter. An activity found by its id is looked up as `{ _id, userId }`, so another user's id gives `404`.
  - **Fixed:** two emission-record writes matched only the activity id: saving the record after a create or edit, and deleting it with the activity. They were safe because the activity is always checked first, but they now filter by `userId` too.
  - **Not filtered by user, on purpose:** emission factors (shared reference data, read-only through the API); the email lookups when signing in, registering or changing the email (to find the account and to stop duplicates).
- [x] **Inputs are validated.**
  - Every request body and query value goes through `src/utils/validate.js`: types, required fields, allowed values, number ranges, real dates, no future dates, ids, and the report month. Objects such as `{ "$gt": "" }` are refused, so NoSQL operator injection fails with `400`.
  - JSON bodies are limited to 50 kb (`413`), and malformed JSON gets `400 INVALID_JSON`.
  - **Added:** the upper limits below.
- [x] **Error responses contain no stack traces.**
  - Every error goes through `src/middleware/errors.js` and is answered as `{ error: { code, details? } }`. Unexpected errors become `500 SERVER_ERROR`, with no message, stack, file path or database text.
  - Tested in development and production mode: malformed JSON, a body that is too big, an unknown path, operator objects, bad ids and bad query values.
- [x] **The session cookie is httpOnly, and Secure in production.** `cotrack_session` is `HttpOnly; SameSite=Lax; Path=/`, and `Secure` when `NODE_ENV=production`. Both cases were tested.
  - The JWT is signed with HS256 and only HS256 is accepted, so a forged token with `alg: none` gets `401`.
  - The password and its hash are never sent back.
- [x] **CORS allows only the Vercel URL.**
  - **Before:** `CLIENT_ORIGIN` was in `.env.example` and on Render, but the code never used it, so the API sent no CORS headers for any origin.
  - **Now:** `src/middleware/cors.js` sends `Access-Control-Allow-Origin` (with credentials) only for `CLIENT_ORIGIN`, the Vercel URL on Render (`http://localhost:5173` by default). It approves preflights only from that origin. Every other origin, including look-alikes such as `https://co-track-ai.vercel.app.evil.example`, gets no CORS headers.
  - Normally the browser doesn't even need CORS, because Vercel (and the Vite dev server) forward `/api` to the server from the same origin.
  - State-changing requests also need the `X-Requested-With: coTrack` header (CSRF guard). A cross-site form POST gets `403`.
- [x] **Login is rate-limited.**
  - Sign-in and registration share a limit of 30 attempts per 15 minutes per IP address.
  - Request 31 gets `429 TOO_MANY_ATTEMPTS`, even with the right password, together with `RateLimit` headers that tell the client when to retry.
  - Unknown emails take as long as known ones, using a dummy bcrypt hash.
- [x] **Two-account test: A never sees or changes B's data through any endpoint.**
  - A logs activities, sets a goal, gets tips and runs a What-If simulation. B then tries every endpoint:
    - listing, monthly history, dashboard, goal, insights, notifications, report and profile show none of A's data;
    - reading, editing and deleting A's activity, simulating on it and marking A's tip as done all give `404`;
    - taking A's email gives `409`;
    - an activity posted with A's user id in the body is saved for B.
  - Afterwards, A's list, activity, month total, report, goal and tip are exactly as before.
  - The same was checked the other way round (A against B's data).
  - All 19 data endpoints answer `401` without a session.

## Follow-ups from Anika's review of PR #33

- [x] **Upper limits on inputs.**
  - **ML service:** `POST /forecast` accepts at most **2000 kg per category per week** and answers `422` above that. Before, 100000 kg was accepted and gave about 300000 kg. Tests: `ml-service/tests/test_api.py` (2000.01 kg and 100000 kg are refused for each category, 2000 kg is accepted).
    - Why not the example 1000 kg: the server limits below allow up to about 1860 kg in one category in one week (3000 kWh × 0.62 kg/kWh logged in one week). A cap of 1000 kg would refuse real data the server accepts. 2000 kg stays above every value the server can produce.
    - If the service ever refuses data, the server falls back to last week's total (`reason: "ML_ERROR"`).
  - **Server** (`server/src/services/activities.js`, `LIMITS`), for new and edited activities:

    | Category | Per entry | Total per user | Why a household can't go past it |
    |---|---|---|---|
    | Transport | 1000 km per trip, and distance × trips ≤ 1000 km | 1000 km per day | Teknaf–Tetulia, the longest road trip in Bangladesh, is about 1000 km; nobody drives further in a day |
    | Electricity | 3000 kWh (a meter reading or bill ÷ rate); bill ≤ ৳100,000; rate ≤ ৳50/kWh | 3000 kWh per calendar month | A large home with several ACs uses about 1500 kWh a month in summer; residential rates are about ৳5–15/kWh |
    | Food | 10 meals (as before) | 30 meals per day | 10 people × 3 meals |

    - The roughly 12,400 kg electricity month from the review (about 20,000 kWh) is now refused.
    - Above a limit the server answers `400 VALIDATION` with `details`: `{ field, rule: "max", max }` for one entry, or `{ field, rule: "total", period, max, used, unit }` for the period total. An edit counts the entry's new amount instead of adding it twice.
    - The Transport, Electricity and Food pages show this under the field: "Enter 1000 or less." or "Too much: the limit is 3000 kWh per month in total." (in English and Bangla).
  - **Client mock** (`client/src/api/mock.js`): the same limits and the same error details.
  - **Existing data is not changed.** One saved electricity entry in Atlas is above 3000 kWh. It stays as it is, and only an edit of it would have to respect the limit.
- [x] **Test accounts in Atlas** (decided by Alfi on 27 Dec 2026: **keep all for now**, nothing deleted).
  - **38 test accounts, all `@example.com`:**

    | Accounts | Count | From |
    |---|---|---|
    | `atlas.test.*` | 3 | Alfi's Atlas login checks |
    | `round2.test.*`, `round2.other.*`, `round2.trace.*` | 8 | Alfi's Round 2 (emission factor migration) tests |
    | `task03.*`, `task03.ui.*` | 9 | Alfi's Task 03 Atlas test |
    | `task04.*`, `task04.ui.*` | 4 | Alfi's Task 04 goal test |
    | `test.cotrack.*` | 1 | An early Atlas check |
    | `task06-*`, `task06.*.spike`, `task06.*.steady` | 3 | Alfi's Task 06 test; the spike/steady pair is the subject of the README's Task 06 Atlas results |
    | `task07.*.a`, `task07.*.b` | 2 | This Task 07 Atlas run |
    | `task08.*` | 2 | Anika's Task 08 test |
    | `qa.*` | 6 | Rajani's QA runs |

  - **Why they remain:** Alfi chose to keep them all for now. They are clearly marked (`@example.com`), they only hold their own data, and no one else can see them (see the two-account test).
  - **To remove them later:** export them first; delete only by their own account ids, together with their activities, emission records, summaries, goals, forecasts, anomalies, recommendations and simulation runs; then compare a fingerprint of every other record before and after.
  - The 6 non-test accounts (the team's own) are never touched.
- [x] **Issue #30** (History page scrolls sideways at 375 px): fixed and closed by PR #57 (merged). The hidden "Actions" label now sits inside a `relative` element, so it stays inside the table's scroll box.

## Test results

| Test | Where | Result |
|---|---|---|
| `securityCheck.js` | Local test database, development mode | 90 passed, 0 failed |
| `securityCheck.js --production --origin https://co-track-ai.vercel.app` | Local test database, `NODE_ENV=production`, `CLIENT_ORIGIN` = Vercel URL | 90 passed, 0 failed |
| `securityCheck.js` | **Atlas** (`coTrackAI`), development mode | **90 passed, 0 failed** |
| `securityCheck.js` against the server *before* Task 07 | Local test database | 68 passed, 19 failed (no CORS allowlist, no limits, no Task 08 endpoints): the test does catch these problems |
| `ml-service` pytest | Local | 26 passed (23 before + 3 new) |
| Regression: `task03/apiCheck`, `task04/goalCheck`, `task06/insightsCheck --ml`, `task06/rulesCheck`, `task08/plannerCheck`, Task 02 dataset check | Local test database, with the Task 07 server | 42, 37, 46, 33, 32 passed; dataset OK; 0 failed |
| Client build + lint | | pass |
| Client mock: the new limits (6 checks) and the existing smoke test (10 checks) | Mock mode | 16 passed |
| Activity pages browser test (#30, #44–#46 + the new limit messages) | Real-API mode, API faked in the browser | 49 passed |

**The Atlas run** used 2 new accounts, `task07.1798308862059.a/.b@example.com`. They are kept, and so are their 330 records (2 users, 156 activities, 156 emission records, 3 summaries, 2 goals, 2 forecasts, 2 anomalies, 6 recommendations, 1 simulation).
- **Fingerprints:** a read-only fingerprint of all 10 collections before and after showed every index and validator unchanged, and every existing record unchanged except for one non-test account. That account was using the app at the same time (it signed in before the run), and its own insights refresh updated its anomaly and tips. No other existing record changed.
- **Indexes:** the server ran with index creation turned off. All indexes the models declare already exist in Atlas, including Task 06's and Task 08's, so a normal start creates none.

## How to run it

```
cd server
npm run dev                                   # in another terminal
node scripts/task07/securityCheck.js          # creates task07.<number>.a/.b@example.com
```

- **Production checks:** start the server with `NODE_ENV=production` and add `--production`. If `CLIENT_ORIGIN` is set, pass the same value with `--origin`.
- **Run it last:** the rate-limit check uses up this computer's login limit for 15 minutes. Use `--skip-rate-limit` to leave it out.

## Known limits

- **Rate limit behind two proxies:** in production the limit counts per address as Express sees it behind Vercel and Render (`trust proxy` = 1). Check after deploying that `req.ip` is the visitor's address and not a Vercel address, or every visitor will share one limit. Deploying is not part of this task.
- **Two saves at the same moment:** the per-day and per-month totals are checked before saving, so two saves sent at exactly the same time could together pass a limit once. This is acceptable for a household tracker.
