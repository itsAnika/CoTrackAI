# API test log (Asma, Task 04)

Every request is in [`api_tests.http`](api_tests.http). Open it in VS Code with the **REST Client** extension, then click **Send Request** above each request, running them from top to bottom.

## Run 1

| | |
|---|---|
| **Date** | 19 Dec 2026 |
| **Tested by** | Asma (with Claude Code) |
| **Server** | local `server/` on `http://localhost:5000`, code from `main` at `4cc3a0f` |
| **Database** | a temporary local MongoDB that starts empty for the run. It is not the team's Atlas database, so no real data was touched. The API code is the same either way. |
| **Result** | **67 / 67 passed**, 0 failed |

## Summary per endpoint

Every endpoint has at least one test that should succeed and one wrong-input test that should be rejected.

| Endpoint | Passing test | Wrong-input test |
|---|---|---|
| `GET /health` | H-01 | (takes no input) |
| `POST /auth/register` | A-01 | A-02, A-03, A-04, A-05 |
| `POST /auth/login` | A-06 | A-07 (bad password), A-08, A-10 |
| `POST /auth/logout` | S-08 | S-10 |
| `GET /auth/me` | A-09 | A-11 |
| `GET /profile` | P-01 | S-06, S-07 |
| `PUT /profile` | P-02 | P-03, P-04, P-05 |
| `GET /factors` | F-01 | F-02 |
| `GET /activities` | AC-14, AC-15 | AC-16 |
| `POST /activities` | AC-01 … AC-05 | AC-06 (future date), AC-07 (negative quantity), AC-08 … AC-13 |
| `GET /activities/monthly` | AC-20 | AC-24 |
| `POST /activities/demo` | G-07 | AC-25 |
| `GET /activities/:id` | AC-17 | AC-21, S-02 |
| `PUT /activities/:id` | AC-18 | AC-19, S-03 |
| `DELETE /activities/:id` | AC-22 | S-04 |
| `GET /dashboard` | D-01 | D-02 |
| `GET /goals/current` | G-01 | G-09 |
| `PUT /goals/current` | G-03, G-08 | G-02, G-04, G-05, G-06 |

## Results

### Health

| ID | Request | Expected | Actual | Result |
|---|---|---|---|---|
| H-01 | `GET /health` | 200, `ok: true`, db connected | 200, `ok: true`, db connected | ✅ Pass |

### Auth

| ID | Request | Expected | Actual | Result |
|---|---|---|---|---|
| A-01 | `POST /auth/register` new user A | 201 + user, login cookie set | 201, user created, cookie set | ✅ Pass |
| A-02 | `POST /auth/register` same email again | 409 `EMAIL_TAKEN` | 409 `EMAIL_TAKEN` | ✅ Pass |
| A-03 | `POST /auth/register` email `not-an-email` | 400 `VALIDATION` (email) | 400 `VALIDATION` | ✅ Pass |
| A-04 | `POST /auth/register` name `A` (1 letter) | 400 `VALIDATION` (name) | 400 `VALIDATION` | ✅ Pass |
| A-05 | `POST /auth/register` empty password | 400 `VALIDATION` (password) | 400 `VALIDATION` | ✅ Pass |
| A-06 | `POST /auth/login` correct password | 200 + user, cookie set | 200, logged in | ✅ Pass |
| A-07 | `POST /auth/login` **bad password** | 401 `INVALID_CREDENTIALS` | 401 `INVALID_CREDENTIALS` | ✅ Pass |
| A-08 | `POST /auth/login` unknown email | 401 `INVALID_CREDENTIALS` (same as A-07) | 401 `INVALID_CREDENTIALS` | ✅ Pass |
| A-09 | `GET /auth/me` logged in | 200 + user A | 200, user A | ✅ Pass |
| A-10 | `POST /auth/login` without `X-Requested-With` | 403 `FORBIDDEN` | 403 `FORBIDDEN` | ✅ Pass |
| A-11 | `GET /auth/me` logged out | 401 `UNAUTHORIZED` | 401 `UNAUTHORIZED` | ✅ Pass |
| A-12 | `POST /auth/login` again (setup) | 200 | 200, logged in | ✅ Pass |

### Profile

| ID | Request | Expected | Actual | Result |
|---|---|---|---|---|
| P-01 | `GET /profile` | 200 + user | 200, user returned | ✅ Pass |
| P-02 | `PUT /profile` Dhaka, household 4, bus + rickshaw | 200, saved values returned | 200, division `dhaka`, householdSize 4 | ✅ Pass |
| P-03 | `PUT /profile` householdSize 0 | 400 `VALIDATION` (householdSize) | 400 `VALIDATION` | ✅ Pass |
| P-04 | `PUT /profile` division `london` | 400 `VALIDATION` (division) | 400 `VALIDATION` | ✅ Pass |
| P-05 | `PUT /profile` transport mode `plane` | 400 `VALIDATION` (transportModes) | 400 `VALIDATION` | ✅ Pass |

### Emission factors

| ID | Request | Expected | Actual | Result |
|---|---|---|---|---|
| F-01 | `GET /factors` | 200, 13 factors | 200, 13 factors | ✅ Pass |
| F-02 | `GET /factors` logged out | 401 `UNAUTHORIZED` | 401 `UNAUTHORIZED` | ✅ Pass |

### Activities and the carbon formula

| ID | Request | Expected | Actual | Result |
|---|---|---|---|---|
| AC-01 | `POST /activities` bus 12 km × 2 trips | 201, 24 × 0.015161 = **0.3639 kg** | 201, 0.3639 kg | ✅ Pass |
| AC-02 | `POST /activities` electricity 50 kWh | 201, 50 × 0.62 = **31 kg** | 201, 31 kg | ✅ Pass |
| AC-03 | `POST /activities` bill ৳500 at ৳8/kWh | 201, 62.5 kWh × 0.62 = **38.75 kg** | 201, 62.5 kWh, 38.75 kg | ✅ Pass |
| AC-04 | `POST /activities` 1 beef meal | 201, 1 × 8.4384 = **8.4384 kg** | 201, 8.4384 kg | ✅ Pass |
| AC-05 | `POST /activities` rickshaw 3 km | 201, **0 kg** (no fuel) | 201, 0 kg | ✅ Pass |
| AC-06 | `POST /activities` **future date** (+5 days) | 400 `VALIDATION` (rule `future`) | 400 `VALIDATION` | ✅ Pass |
| AC-07 | `POST /activities` **negative quantity** −5 km | 400 `VALIDATION` (quantity, min 0.1) | 400 `VALIDATION` | ✅ Pass |
| AC-08 | `POST /activities` 0 meals | 400 `VALIDATION` (quantity, min 1) | 400 `VALIDATION` | ✅ Pass |
| AC-09 | `POST /activities` mode `plane` | 400 `VALIDATION` (type) | 400 `VALIDATION` | ✅ Pass |
| AC-10 | `POST /activities` 21 trips | 400 `VALIDATION` (trips, max 20) | 400 `VALIDATION` | ✅ Pass |
| AC-11 | `POST /activities` 11 meals | 400 `VALIDATION` (quantity, max 10) | 400 `VALIDATION` | ✅ Pass |
| AC-12 | `POST /activities` date `2026-02-30` | 400 `VALIDATION` (rule `date`) | 400 `VALIDATION` | ✅ Pass |
| AC-13 | `POST /activities` broken JSON | 400 `INVALID_JSON` | 400 `INVALID_JSON` | ✅ Pass |
| AC-14 | `GET /activities` | 200, total 5 | 200, total 5 | ✅ Pass |
| AC-15 | `GET /activities?category=food` | 200, total 1 | 200, total 1 | ✅ Pass |
| AC-16 | `GET /activities?category=plane` | 400 `VALIDATION` (category) | 400 `VALIDATION` | ✅ Pass |
| AC-17 | `GET /activities/:id` (bus trip) | 200 + that activity | 200, same id | ✅ Pass |
| AC-18 | `PUT /activities/:id` bus → 20 km × 2 | 200, recalculated 40 × 0.015161 = **0.6064 kg** | 200, 0.6064 kg | ✅ Pass |
| AC-19 | `PUT /activities/:id` change bus into a meal | 400 `VALIDATION` (rule `immutable`) | 400 `VALIDATION` | ✅ Pass |
| AC-20 | `GET /activities/monthly` | 200 + monthly items | 200, items returned | ✅ Pass |
| AC-21 | `GET /activities/not-an-id` | 404 `ACTIVITY_NOT_FOUND` | 404 `ACTIVITY_NOT_FOUND` | ✅ Pass |
| AC-22 | `DELETE /activities/:id` (electricity) | 200 `ok: true` | 200, deleted | ✅ Pass |
| AC-23 | `GET /activities/:id` after delete | 404 `ACTIVITY_NOT_FOUND` | 404 `ACTIVITY_NOT_FOUND` | ✅ Pass |
| AC-24 | `GET /activities/monthly?category=plane` | 400 `VALIDATION` (category) | 400 `VALIDATION` | ✅ Pass |
| AC-25 | `POST /activities/demo` without `X-Requested-With` | 403 `FORBIDDEN` | 403 `FORBIDDEN` | ✅ Pass |

### Security: user B must not touch user A's data

| ID | Request | Expected | Actual | Result |
|---|---|---|---|---|
| S-01 | `POST /auth/register` user B | 201 | 201, user B created | ✅ Pass |
| S-02 | B: `GET` A's activity | 404 `ACTIVITY_NOT_FOUND` | 404 `ACTIVITY_NOT_FOUND` | ✅ Pass |
| S-03 | B: `PUT` A's activity | 404 `ACTIVITY_NOT_FOUND` | 404 `ACTIVITY_NOT_FOUND` | ✅ Pass |
| S-04 | B: `DELETE` A's activity | 404 `ACTIVITY_NOT_FOUND` | 404 `ACTIVITY_NOT_FOUND` | ✅ Pass |
| S-05 | B: `GET /activities` | 200, total 0 | 200, total 0 | ✅ Pass |
| S-06 | `GET /profile` with no cookie | 401 `UNAUTHORIZED` | 401 `UNAUTHORIZED` | ✅ Pass |
| S-07 | `GET /profile` with a fake token | 401 `SESSION_EXPIRED` | 401 `SESSION_EXPIRED` | ✅ Pass |
| S-08 | `POST /auth/logout` | 200 `ok: true`, cookie cleared | 200, logged out | ✅ Pass |
| S-09 | `GET /profile` after logout | 401 `UNAUTHORIZED` | 401 `UNAUTHORIZED` | ✅ Pass |
| S-10 | `POST /auth/logout` without `X-Requested-With` | 403 `FORBIDDEN` | 403 `FORBIDDEN` | ✅ Pass |

### Dashboard

| ID | Request | Expected | Actual | Result |
|---|---|---|---|---|
| D-01 | `GET /dashboard?today=…` | 200 + thisMonth, lastMonth, weekly, recent, goal | 200, all fields present | ✅ Pass |
| D-02 | `GET /dashboard?today=2026-13-45` | 400 `VALIDATION` (today) | 400 `VALIDATION` | ✅ Pass |

### Monthly goal

| ID | Request | Expected | Actual | Result |
|---|---|---|---|---|
| G-01 | `GET /goals/current` (none yet) | 200 `goal: null` | 200, `goal: null` | ✅ Pass |
| G-02 | `PUT /goals/current` 15% cut, nothing logged last month | 400 `VALIDATION` (rule `noBaseline`) | 400 `VALIDATION` | ✅ Pass |
| G-03 | `PUT /goals/current` kg limit 200 | 200, targetKg 200 | 200, targetKg 200 | ✅ Pass |
| G-04 | `PUT /goals/current` kg limit 0 | 400 `VALIDATION` (goalValue) | 400 `VALIDATION` | ✅ Pass |
| G-05 | `PUT /goals/current` 150% cut | 400 `VALIDATION` (goalValue, max 100) | 400 `VALIDATION` | ✅ Pass |
| G-06 | `PUT /goals/current` type `weekly` | 400 `VALIDATION` (goalType) | 400 `VALIDATION` | ✅ Pass |
| G-07 | `POST /activities/demo` (setup: 8 weeks of data) | 200 + count | 200, sample entries added | ✅ Pass |
| G-08 | `PUT /goals/current` 20% cut | 200, reductionPct 20 | 200, reductionPct 20 | ✅ Pass |
| G-09 | `GET /goals/current` logged out | 401 `UNAUTHORIZED` | 401 `UNAUTHORIZED` | ✅ Pass |

### Other

| ID | Request | Expected | Actual | Result |
|---|---|---|---|---|
| X-01 | `GET /does-not-exist` | 404 `NOT_FOUND` | 404 `NOT_FOUND` | ✅ Pass |
## Failures → GitHub Issues

None. All 67 tests passed, so no Issues were opened.

## Observations (not failures)

- **OBS-01: a copied login token still works after logout.** Logging out deletes the cookie in the browser (S-08, S-09 pass). But if someone had copied the token *before* logout, it keeps working until it expires (7 days, `JWT_EXPIRES_IN`). This is how a stateless JWT normally behaves. Fixing it would need a "revoked tokens" list in the database. It's low risk for an MVP; left for Alfi's Task 07 (security pass) to decide.
- **The carbon formula checks out.** AC-01 to AC-05 and AC-18 match `quantity × factor` from `docs/emission_factors_bd.md` exactly, including the electricity bill conversion (bill ÷ rate = kWh).
- **Each user only sees their own data.** User B gets `404` for user A's entry (S-02 to S-04), the same answer as for an id that doesn't exist, so B can't even tell the entry exists.
- **Login error messages don't reveal which emails are registered.** A wrong password and an unknown email give the same `401 INVALID_CREDENTIALS` (A-07, A-08).
