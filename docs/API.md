# coTrack AI: API reference

This page lists **every endpoint** of the two backend services, each with an example request and the response it really returned.

| Service | Folder | Runs on | Who calls it |
|---|---|---|---|
| **API server** (Express + MongoDB Atlas) | `server/` | Render (`cotrack-ai-server`); locally `http://localhost:5000` | The React app, through `/api/...` |
| **ML service** (FastAPI + scikit-learn) | `ml-service/` | Render (`cotrack-ai-ml`, planned); locally `http://localhost:8000` | Only the API server (`server/src/services/mlClient.js`) |

**How the examples were made.** On 26 Dec 2026 the examples were recorded by running the server and ML service against a **throwaway local database** (not Atlas) and calling every endpoint in order: register → profile → Restore demo data → add activities → goal → dashboard → insights → simulator → report → errors. Long lists are shortened to their first one or two items (`…`), and the test email is shown as `rahim@example.com`. Everything else is exactly what the server answered.

---

## 1. Rules that apply to every API server endpoint

| Topic | Rule | Where in the code |
|---|---|---|
| **Base path** | Every path below starts with `/api`. In production the browser calls the Vercel site, and Vercel forwards `/api/*` to Render, so the browser only ever talks to one origin. | `server/src/app.js`, `client/vercel.json` |
| **Sign-in** | A JWT (HS256, 7 days) in an **httpOnly cookie** `cotrack_session`, `SameSite=Lax`, `Secure` in production. Page scripts can't read it. Endpoints marked 🔒 answer `401 UNAUTHORIZED` without it, or `401 SESSION_EXPIRED` if it is invalid or expired. | `middleware/auth.js` |
| **Own data only** | Every 🔒 endpoint works only on the signed-in user's data: each query filters by the user's id, so another user's id gives `404`, never their data. Tested with two accounts in Task 07 (`docs/testing/SECURITY_CHECK.md`). | all `services/*.js` |
| **CSRF header** | `POST`, `PUT`, `PATCH` and `DELETE` must send `X-Requested-With: coTrack`, otherwise `403 FORBIDDEN`. A different website can't add this header without the browser asking the server first (CORS preflight), and the server never approves that. | `utils/http.js` (`requireAppHeader`) |
| **CORS** | Only `CLIENT_ORIGIN` (the Vercel URL) gets CORS headers. | `middleware/cors.js` |
| **`today`** | Many endpoints take `today=YYYY-MM-DD`: the user's own calendar day, so "this week" and "this month" follow Bangladesh time, not the server's. It must be within 1 day of the server's date, otherwise the server's date is used. | `utils/validate.js` (`clientToday`) |
| **Body size** | JSON only, at most 50 kB (`413 PAYLOAD_TOO_LARGE`; broken JSON gives `400 INVALID_JSON`). | `app.js` |
| **Database down** | Every endpoint except `/api/health` answers `503 DB_UNAVAILABLE` at once while MongoDB is not connected. | `app.js` |
| **Caching** | Every `/api` answer has `Cache-Control: no-store`. | `app.js` |

### Error shape

Every error has the same shape, so the frontend can show a translated (English or বাংলা) message for `code`:

```json
{ "error": { "code": "VALIDATION", "details": { "field": "quantity", "rule": "max", "max": 1000 } } }
```

`details` only appears for validation errors. It names the `field`, the `rule` that failed (`required`, `type`, `number`, `integer`, `min`, `max`, `oneOf`, `email`, `date`, `future`, `month`, `total`, `same`, `unit`, `noBaseline`) and the limit. Errors never contain stack traces.

| Status | Codes |
|---|---|
| 400 | `VALIDATION`, `INVALID_JSON`, `FACTOR_MISSING` |
| 401 | `UNAUTHORIZED`, `SESSION_EXPIRED`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN` (missing CSRF header) |
| 404 | `NOT_FOUND` (unknown path), `ACTIVITY_NOT_FOUND`, `RECOMMENDATION_NOT_FOUND` |
| 409 | `EMAIL_TAKEN`, `DUPLICATE` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 429 | `TOO_MANY_ATTEMPTS` (register + login: 30 tries per 15 minutes per IP address) |
| 500 | `SERVER_ERROR` (logged on the server without request bodies or secrets) |
| 503 | `DB_UNAVAILABLE` |

---

## 2. All endpoints at a glance

🔒 = must be signed in. ✋ = needs the `X-Requested-With: coTrack` header.

| # | Method and path | | What it does | Route file |
|---|---|---|---|---|
| 1 | `GET /api/health` | | Is the server up, is MongoDB connected | `app.js` |
| 2 | `POST /api/auth/register` | ✋ | Create an account and sign in | `routes/auth.js` |
| 3 | `POST /api/auth/login` | ✋ | Sign in | `routes/auth.js` |
| 4 | `POST /api/auth/logout` | ✋ | Sign out (clears the cookie) | `routes/auth.js` |
| 5 | `GET /api/auth/me` | 🔒 | Who is signed in (restores the session after a reload) | `routes/auth.js` |
| 6 | `GET /api/profile` | 🔒 | Name, email and profile details | `routes/profile.js` |
| 7 | `PUT /api/profile` | 🔒✋ | Save the profile | `routes/profile.js` |
| 8 | `GET /api/activities` | 🔒 | List activities, newest first, plus the last-30-day total | `routes/activities.js` |
| 9 | `GET /api/activities/monthly` | 🔒 | Totals per month and category | `routes/activities.js` |
| 10 | `POST /api/activities/demo` | 🔒✋ | "Restore demo data": replace this user's activities with 8 weeks of sample data | `routes/activities.js` |
| 11 | `GET /api/activities/:id` | 🔒 | One activity (for the edit form) | `routes/activities.js` |
| 12 | `POST /api/activities` | 🔒✋ | Add a transport, electricity or food activity; the emission is calculated | `routes/activities.js` |
| 13 | `PUT /api/activities/:id` | 🔒✋ | Edit an activity; the emission is recalculated | `routes/activities.js` |
| 14 | `DELETE /api/activities/:id` | 🔒✋ | Delete an activity and its emission record | `routes/activities.js` |
| 15 | `GET /api/factors` | 🔒 | The 13 active emission factors | `routes/misc.js` |
| 16 | `GET /api/dashboard` | 🔒 | Everything the Dashboard shows | `routes/misc.js` |
| 17 | `GET /api/goals/current` | 🔒 | This month's goal and progress | `routes/goals.js` |
| 18 | `PUT /api/goals/current` | 🔒✋ | Set or replace this month's goal | `routes/goals.js` |
| 19 | `GET /api/insights` | 🔒 | Forecast, spikes, top contributors and ranked tips | `routes/insights.js` |
| 20 | `GET /api/notifications` | 🔒 | Alerts built from spikes, the goal and the top tip | `routes/insights.js` |
| 21 | `POST /api/simulations` | 🔒✋ | What-If: the saving if one activity had used another option | `routes/planner.js` |
| 22 | `PATCH /api/recommendations/:id` | 🔒✋ | Mark a tip as done | `routes/planner.js` |
| 23 | `GET /api/reports/monthly` | 🔒 | All data for the printable monthly report | `routes/planner.js` |
| 24 | `GET /health` (ML service) | | Is the model loaded | `ml-service/main.py` |
| 25 | `POST /forecast` (ML service) | | Forecast next week's total | `ml-service/main.py` |

In production the server also serves the built React app (`client/dist`) for every path that doesn't start with `/api`.

---

## 3. Health

### 1. `GET /api/health`
Public. Used by Render's health check and by the README's "is it connected?" step. It answers even while MongoDB is down.

```http
GET /api/health
```
```json
200 OK
{ "ok": true, "db": "connected" }
```
`db` is `"disconnected"` when MongoDB can't be reached (for example, Atlas Network Access doesn't allow the server's IP address).

---

## 4. Sign-in (`/api/auth`)

### 2. `POST /api/auth/register`
| Field | Rule |
|---|---|
| `name` | text, 2–80 characters (trimmed) |
| `email` | a valid email, at most 254 characters; saved in lower case; must not exist yet |
| `password` | any non-empty text, at most 4096 characters (kept exactly as typed) |

The password is stored only as a **bcrypt hash (cost 12)** of its SHA-256 digest, so every character of a long password counts (bcrypt alone reads only 72 bytes).

```http
POST /api/auth/register
Content-Type: application/json
X-Requested-With: coTrack

{ "name": "Rahim Uddin", "email": "rahim@example.com", "password": "correct horse battery" }
```
```json
201 Created
Set-Cookie: cotrack_session=<token>; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax

{
  "user": {
    "id": "6b3009ef46cc64a9a8dbddee",
    "name": "Rahim Uddin",
    "email": "rahim@example.com",
    "profile": { "division": null, "householdSize": null, "transportModes": [] },
    "createdAt": "2026-12-26T18:39:43.291Z"
  }
}
```
Errors: `400 VALIDATION` (e.g. `{ "field": "email", "rule": "email" }`), `409 EMAIL_TAKEN`, `429 TOO_MANY_ATTEMPTS`.

```json
409 Conflict
{ "error": { "code": "EMAIL_TAKEN" } }
```

### 3. `POST /api/auth/login`
```http
POST /api/auth/login
Content-Type: application/json
X-Requested-With: coTrack

{ "email": "rahim@example.com", "password": "correct horse battery" }
```
```json
200 OK
Set-Cookie: cotrack_session=<token>; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax

{ "user": { "id": "6b3009ef46cc64a9a8dbddee", "name": "Rahim Uddin", "email": "rahim@example.com",
            "profile": { "division": "dhaka", "householdSize": 4, "transportModes": ["bus", "rickshaw"] },
            "createdAt": "2026-12-26T18:39:43.291Z" } }
```
A wrong password and an unknown email give the **same** answer, and take about the same time (a dummy hash is checked), so nobody can find out which emails have accounts:
```json
401 Unauthorized
{ "error": { "code": "INVALID_CREDENTIALS" } }
```

### 4. `POST /api/auth/logout`
Doesn't need a session; it always clears the cookie.
```http
POST /api/auth/logout
X-Requested-With: coTrack
```
```json
200 OK
Set-Cookie: cotrack_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax

{ "ok": true }
```

### 5. `GET /api/auth/me` 🔒
```http
GET /api/auth/me
Cookie: cotrack_session=<token>
```
```json
200 OK
{ "user": { "id": "6b3009ef46cc64a9a8dbddee", "name": "Rahim Uddin", "email": "rahim@example.com",
            "profile": { "division": null, "householdSize": null, "transportModes": [] },
            "createdAt": "2026-12-26T18:39:43.291Z" } }
```
Without the cookie:
```json
401 Unauthorized
{ "error": { "code": "UNAUTHORIZED" } }
```

---

## 5. Profile (`/api/profile`) 🔒

### 6. `GET /api/profile`
Same answer as `/api/auth/me`: `{ "user": { … } }`.

### 7. `PUT /api/profile`
Saves the whole profile at once.

| Field | Rule |
|---|---|
| `name` | required, 2–80 characters |
| `email` | required, valid, not used by another account (`409 EMAIL_TAKEN`) |
| `division` | optional: `dhaka`, `chattogram`, `rajshahi`, `khulna`, `barishal`, `sylhet`, `rangpur`, `mymensingh` |
| `householdSize` | optional whole number, 1–20 |
| `transportModes` | optional list of `walk`, `rickshaw`, `cng`, `bus`, `metro`, `motorbike`, `car` (duplicates removed) |

```http
PUT /api/profile
Content-Type: application/json
X-Requested-With: coTrack

{ "name": "Rahim Uddin", "email": "rahim@example.com", "division": "dhaka", "householdSize": 4,
  "transportModes": ["bus", "rickshaw"] }
```
```json
200 OK
{ "user": { "id": "6b3009ef46cc64a9a8dbddee", "name": "Rahim Uddin", "email": "rahim@example.com",
            "profile": { "division": "dhaka", "householdSize": 4, "transportModes": ["bus", "rickshaw"] },
            "createdAt": "2026-12-26T18:39:43.291Z" } }
```
A division spelled differently (e.g. `"Dhaka"`) is refused: `400 { "field": "division", "rule": "oneOf" }`.

---

## 6. Activities (`/api/activities`) 🔒

**The calculation.** `kg CO₂e = amount × factor`, using the active factor for that activity (`GET /api/factors`):
- **Transport:** km per trip × trips × factor of the mode (kg/km).
- **Electricity:** kWh (typed in, or bill ÷ rate per kWh) × Bangladesh grid factor (kg/kWh).
- **Food:** meals × factor of the meal (kg/meal).

Saving an activity also writes its **emission record** (the amount, the result and a copy of the factor used) and updates the **monthly summary**. Code: `services/calculation.js`, `services/activities.js`, `services/summary.js`.

### Activity fields

| Field | Transport | Electricity | Food |
|---|---|---|---|
| `category` | `transport` | `electricity` | `food` |
| `type` | `walk`, `cycle`, `rickshaw`, `cng`, `bus`, `metro`, `motorbike`, `car` | always `grid` (sent or not) | `beef`, `chicken`, `fish`, `veg` |
| `date` | `YYYY-MM-DD`, not in the future, not before 2000-01-01 | same | same |
| `quantity` | km per trip, 0.1–1000 | kWh, 1–3000 (only when `inputMode` is `kwh`) | meals, whole number 1–10 |
| `trips` | whole number 1–20 (default 1) | – | – |
| `electricity` | – | `{ inputMode: "kwh" \| "bill", billAmount, ratePerKwh, acHours, fanHours }`. With `bill`: `billAmount` ৳1–100,000 and `ratePerKwh` ৳0.1–50; kWh = bill ÷ rate. `acHours`, `fanHours`: optional, 0–24 | – |
| **Total limit** (Task 07) | at most 1000 km per day | at most 3000 kWh per month | at most 30 meals per day |
| `today` | optional, the user's day (see section 1) | same | same |

### 8. `GET /api/activities?category=&limit=&offset=&today=`
`category` is optional; `limit` 1–200 (default 40); `offset` from 0. Newest first. `total` is the number of matching activities, and `last30Kg` is the total of the last 30 days (for that category, or for all three).

```http
GET /api/activities?category=transport&limit=2&today=2026-12-26
```
```json
200 OK
{
  "items": [
    { "id": "6b3009ef46cc64a9a8dbde82", "category": "transport", "type": "cng", "date": "2026-12-26",
      "quantity": 12, "unit": "km", "trips": 2, "emissionKg": 2.5843,
      "createdAt": "2026-12-26T18:39:43.726Z", "updatedAt": "2026-12-26T18:39:43.726Z" },
    { "id": "6b3009ef46cc64a9a8dbde7d", "category": "transport", "type": "cng", "date": "2026-12-24",
      "quantity": 8, "unit": "km", "trips": 1, "emissionKg": 0.8614, "…": "…" }
  ],
  "total": 65,
  "last30Kg": 33.5719
}
```

### 9. `GET /api/activities/monthly?category=`
Totals per month and category, newest first (at most 120 rows). `amount` is km, kWh or meals; `count` is the number of activities.

```http
GET /api/activities/monthly?category=food
```
```json
200 OK
{ "items": [
  { "month": "2026-12", "category": "food", "kg": 80.62, "amount": 37, "count": 36 },
  { "month": "2026-11", "category": "food", "kg": 67.8835, "amount": 40, "count": 40 }
] }
```

### 10. `POST /api/activities/demo`
"Restore demo data" on the Activity History page. It **deletes all of this user's activities and emission records** and adds 8 weeks (56 days) of sample bus, car, metro, CNG, electricity and meal entries ending on `today`, then rebuilds the monthly summaries. Nobody else's data is touched.

```http
POST /api/activities/demo
Content-Type: application/json
X-Requested-With: coTrack

{ "today": "2026-12-26" }
```
```json
200 OK
{ "ok": true, "count": 147 }
```

### 11. `GET /api/activities/:id`
```http
GET /api/activities/6b3009ef46cc64a9a8dbde82
```
```json
200 OK
{ "activity": { "id": "6b3009ef46cc64a9a8dbde82", "category": "transport", "type": "cng", "date": "2026-12-26",
                "quantity": 12, "unit": "km", "trips": 2, "emissionKg": 2.5843,
                "createdAt": "2026-12-26T18:39:43.726Z", "updatedAt": "2026-12-26T18:39:43.726Z" } }
```
An unknown id, or another user's activity:
```json
404 Not Found
{ "error": { "code": "ACTIVITY_NOT_FOUND" } }
```

### 12. `POST /api/activities`
**Transport:** 12 km × 2 trips × 0.10768 (CNG) = 2.5843 kg.
```http
POST /api/activities
Content-Type: application/json
X-Requested-With: coTrack

{ "category": "transport", "type": "cng", "date": "2026-12-26", "quantity": 12, "trips": 2, "today": "2026-12-26" }
```
```json
201 Created
{ "activity": { "id": "6b3009ef46cc64a9a8dbde82", "category": "transport", "type": "cng", "date": "2026-12-26",
                "quantity": 12, "unit": "km", "trips": 2, "emissionKg": 2.5843,
                "createdAt": "2026-12-26T18:39:43.726Z", "updatedAt": "2026-12-26T18:39:43.726Z" } }
```

**Electricity by meter reading:** 150 kWh × 0.62 = 93 kg.
```json
{ "category": "electricity", "date": "2026-12-26", "quantity": 150,
  "electricity": { "inputMode": "kwh", "acHours": 4, "fanHours": 10 }, "today": "2026-12-26" }
```
```json
201 Created
{ "activity": { "id": "6b3009ef46cc64a9a8dbde83", "category": "electricity", "type": "grid", "date": "2026-12-26",
                "quantity": 150, "unit": "kWh", "trips": 1,
                "electricity": { "inputMode": "kwh", "billAmount": null, "ratePerKwh": null, "acHours": 4, "fanHours": 10 },
                "emissionKg": 93, "…": "…" } }
```

**Electricity by bill:** ৳1800 ÷ ৳9 per kWh = 200 kWh × 0.62 = 124 kg.
```json
{ "category": "electricity", "date": "2026-12-26",
  "electricity": { "inputMode": "bill", "billAmount": 1800, "ratePerKwh": 9 }, "today": "2026-12-26" }
```
```json
201 Created
{ "activity": { "id": "6b3009ef46cc64a9a8dbde84", "category": "electricity", "type": "grid", "quantity": 200, "unit": "kWh",
                "electricity": { "inputMode": "bill", "billAmount": 1800, "ratePerKwh": 9, "acHours": null, "fanHours": null },
                "emissionKg": 124, "…": "…" } }
```

**Food:** 2 beef meals × 8.4384 = 16.8768 kg.
```json
{ "category": "food", "type": "beef", "date": "2026-12-26", "quantity": 2, "today": "2026-12-26" }
```
```json
201 Created
{ "activity": { "id": "6b3009ef46cc64a9a8dbde85", "category": "food", "type": "beef", "date": "2026-12-26",
                "quantity": 2, "unit": "meal", "trips": 1, "emissionKg": 16.8768, "…": "…" } }
```

**Errors.** Above the per-entry limit:
```json
400 Bad Request   ← { "category": "transport", "type": "car", "quantity": 5000, … }
{ "error": { "code": "VALIDATION", "details": { "field": "quantity", "rule": "max", "max": 1000 } } }
```
Above the daily total (24 meals already saved that day, 10 more sent):
```json
400 Bad Request
{ "error": { "code": "VALIDATION",
             "details": { "field": "quantity", "rule": "total", "period": "day", "max": 30, "used": 24, "unit": "meals" } } }
```
Without the CSRF header:
```json
403 Forbidden
{ "error": { "code": "FORBIDDEN" } }
```
`400 FACTOR_MISSING` means no active factor exists for that activity (it can't happen with the 13 seeded factors).

### 13. `PUT /api/activities/:id`
Same body as `POST`. The emission is recalculated with today's active factor. Changing the CNG trip above to bus: 24 km × 0.015161 = 0.3639 kg.
```http
PUT /api/activities/6b3009ef46cc64a9a8dbde82
Content-Type: application/json
X-Requested-With: coTrack

{ "category": "transport", "type": "bus", "date": "2026-12-26", "quantity": 12, "trips": 2, "today": "2026-12-26" }
```
```json
200 OK
{ "activity": { "id": "6b3009ef46cc64a9a8dbde82", "category": "transport", "type": "bus", "date": "2026-12-26",
                "quantity": 12, "unit": "km", "trips": 2, "emissionKg": 0.3639,
                "createdAt": "2026-12-26T18:39:43.726Z", "updatedAt": "2026-12-26T18:39:43.776Z" } }
```
When checking the total limit, the server leaves out the entry being edited, so editing never counts it twice.

### 14. `DELETE /api/activities/:id`
Deletes the activity and its emission record, then updates that month's summary.
```http
DELETE /api/activities/6b3009ef46cc64a9a8dbde82
X-Requested-With: coTrack
```
```json
200 OK
{ "ok": true }
```

---

## 7. Emission factors

### 15. `GET /api/factors` 🔒
The factors the calculation uses right now (13, version v2/v2.1, from Task 02). `status` says how sure we are: `verified` = read in the source document; `provisional` = real source, but our own assumption (e.g. the size of a meal) is part of the number. `estimate` is `true` for every factor that isn't `verified`. `gasBasis` is `CO2` (carbon dioxide only) or `CO2e` (all greenhouse gases). The full sources are in `docs/emission_factors_bd.md`.

```http
GET /api/factors
```
```json
200 OK
{ "factors": [
  { "id": "6b3009bc40cc6cd25fdc1f6e", "key": "electricity.grid", "category": "electricity", "activity": "grid",
    "value": 0.62, "unit": "kWh", "country": "Bangladesh", "year": 2025,
    "source": "Bangladesh Department of Environment (Article 6 DNA), Grid Emission Factor letter …",
    "version": "v2", "estimate": false, "status": "verified", "gasBasis": "CO2",
    "sourceUrl": "https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/…" },
  { "id": "6b3009bc40cc6cd25fdc1f7a", "key": "food.veg", "category": "food", "activity": "veg",
    "value": 0.5337, "unit": "meal", "country": "Global", "year": 2018,
    "source": "PROVISIONAL — Poore & Nemecek (2018), global average, other pulses 1.79 kg CO2e/kg; …",
    "version": "v2", "estimate": true, "status": "provisional", "gasBasis": "CO2e",
    "sourceUrl": "https://ourworldindata.org/grapher/ghg-per-kg-poore" },
  "… 11 more"
] }
```

| Key | kg CO₂e per | Value | Status | Gas basis | Country |
|---|---|---|---|---|---|
| `electricity.grid` | kWh | 0.62 | verified | CO2 | Bangladesh |
| `transport.walk` / `cycle` / `rickshaw` | km | 0 | verified | CO2 | Bangladesh |
| `transport.bus` | km | 0.015161 | verified | CO2 | India (regional proxy) |
| `transport.motorbike` | km | 0.0319 | verified | CO2 | India (regional proxy) |
| `transport.cng` | km | 0.10768 | verified | CO2 | India (regional proxy) |
| `transport.car` | km | 0.153 | verified | CO2 | India (regional proxy) |
| `transport.metro` | km | 0.1003 | provisional (v2.1) | CO2 | UK / Bangladesh estimate |
| `food.veg` | meal | 0.5337 | provisional | CO2e | Global average |
| `food.chicken` | meal | 1.2696 | provisional | CO2e | Global average |
| `food.fish` | meal | 1.5704 | provisional | CO2e | Global average |
| `food.beef` | meal | 8.4384 | provisional | CO2e | Global average |

---

## 8. Dashboard

### 16. `GET /api/dashboard?today=` 🔒
Everything the Dashboard shows, in one answer.

| Field | Meaning |
|---|---|
| `thisMonth` / `lastMonth` | This month's total and per-category totals; last month's total |
| `topCategory` | The category with the biggest share this month |
| `weekly` | The last 8 weeks (7-day weeks ending on `today`) per category, for the trend chart |
| `recent` | The 5 newest activities |
| `goal` | Same object as `GET /api/goals/current` (or `null`) |
| `forecast` | Next week's forecast (same object as in `/api/insights`) |
| `insights` | Preview for the Dashboard: weeks of data, number of spikes, the latest spike, the biggest contributor, the #1 tip and the tip counts |

```http
GET /api/dashboard?today=2026-12-26
```
```json
200 OK
{
  "today": "2026-12-26",
  "hasActivity": true,
  "activityCount": 151,
  "thisMonth": { "key": "2026-12", "totalKg": 423.7237,
                 "byCategory": { "transport": 30.6237, "electricity": 312.48, "food": 80.62 } },
  "lastMonth": { "key": "2026-11", "totalKg": 235.9989, "hasData": true },
  "topCategory": { "category": "electricity", "share": 0.7374616996877918 },
  "weekly": [
    { "end": "2026-11-07", "transport": 7.7469, "electricity": 27.28, "food": 16.2532 },
    "… 7 more weeks"
  ],
  "recent": [ { "id": "6b3009ef46cc64a9a8dbde85", "category": "food", "type": "beef", "emissionKg": 16.8768, "…": "…" }, "… 4 more" ],
  "goal": { "month": "2026-12", "goalType": "percent", "goalValue": 10, "baselineKg": 235.9989, "targetKg": 212.399,
            "usedKg": 423.7237, "percentUsed": 199.5, "reductionPct": 10, "status": "above",
            "updatedAt": "2026-12-26T18:39:43.793Z" },
  "forecast": { "id": "6b3009ef40cc6cd25fdc20bb", "targetWeekStart": "2026-12-27", "targetWeekEnd": "2027-01-02",
                "predictedKg": 296.24, "baselineKg": 299.69, "modelVersion": "rf-delta-1.0+aa417145",
                "source": "model", "fallback": false, "reason": null, "weeksUsed": 8,
                "updatedAt": "2026-12-26T18:39:43.831Z" },
  "insights": {
    "weeksOfData": 8,
    "anomalyCount": 3,
    "latestAnomaly": { "id": "6b3009ef46cc64a9a8dbde86", "category": "electricity", "observedKg": 257.92, "expectedKg": 27.28,
                       "explanation": "Electricity was 257.9 kg CO2e this week vs your usual 27.3 kg (9.5× your weekly average).", "…": "…" },
    "topContributor": { "category": "electricity", "activity": "grid", "kg": 312.48, "percent": 73.7 },
    "topTip": { "id": "6b3009ef40cc6cd25fdc20b6", "rank": 1, "title": "Swap beef meals for vegetable or lentil meals",
                "estSavingKg": 47.43, "status": "open", "…": "…" },
    "recommendationStats": { "open": 5, "completed": 0, "savedKg": 0 }
  }
}
```
(The electricity spike is large because the recording added 350 kWh on one day on top of the demo data.)

---

## 9. Monthly goal (`/api/goals`) 🔒

A goal is either **`percent`**: cut this month by 1–100% compared with last month, or **`kg_cap`**: stay under a number of kg (above 0, at most 1,000,000). One goal per user per month (`monthly_goals`, unique `{ user, month }`).

- `targetKg` = last month's total × (1 − percent ÷ 100) for `percent`, or the cap for `kg_cap`.
- `percentUsed` = this month's total ÷ `targetKg` × 100. `status` is `above` when the total is over the target, otherwise `on_track`.
- `baselineKg` is last month's total, saved when the goal is set.

### 17. `GET /api/goals/current?today=`
```http
GET /api/goals/current?today=2026-12-26
```
```json
200 OK
{ "goal": null }
```
`null` means no goal for this month yet. With a goal, the same object as below.

### 18. `PUT /api/goals/current?today=`
```http
PUT /api/goals/current?today=2026-12-26
Content-Type: application/json
X-Requested-With: coTrack

{ "goalType": "percent", "goalValue": 10 }
```
```json
200 OK
{ "goal": { "month": "2026-12", "goalType": "percent", "goalValue": 10, "baselineKg": 235.9989, "targetKg": 212.399,
            "usedKg": 423.7237, "percentUsed": 199.5, "reductionPct": 10, "status": "above",
            "updatedAt": "2026-12-26T18:39:43.793Z" } }
```
Errors: `400 { "field": "goalValue", "rule": "max", "max": 100 }` (a percent above 100), and `400 { "field": "goalType", "rule": "noBaseline" }` (a percent goal when there is no data for last month: there's nothing to cut from, so use a kg cap).

---

## 10. Insights and notifications (Task 06) 🔒

### 19. `GET /api/insights?today=`
Worked out from the user's own weekly totals (7-day weeks ending on `today`, up to 104 weeks):

- **`forecast`** – next week's total. The server sends the weeks to the ML service (section 13). `source` is `model` (random forest), `baseline` (fewer than 4 weeks, so the ML service used last week's total) or `fallback` (ML service not configured, asleep or failing; the server used last week's total itself, with `reason` `ML_NOT_CONFIGURED`, `ML_TIMEOUT` or `ML_ERROR`). A saved forecast is reused while the weekly totals stay the same (`inputHash`); a fallback is retried after one minute.
- **`anomalies`** – spikes: a category whose latest-week total is **above the highest of mean + 2 × standard deviation, 1.2 × mean and mean + 1 kg** of the user's earlier weeks, with at least 4 earlier weeks. `thresholdKg` is that bar. The 20% and 1 kg parts stop very steady weeks from turning a small, ordinary rise into a spike. Biggest spike first, with one sentence that says why.
- **`topContributors`** – this month's three biggest activity types.
- **`recommendations`** – one tip per activity the user does that has a lower-emission option with the same unit (car/CNG/motorbike → bus or metro; beef → chicken, fish or veg; fish → chicken or veg; chicken → veg). `estSavingKg = amount in the last 30 days × (old factor − new factor)`, using the option with the biggest saving. Open tips are ranked by saving (1 = biggest). Electricity has one factor only, so it gets no tip.
- **`weekly`** – the weekly totals used.

```http
GET /api/insights?today=2026-12-26
```
```json
200 OK
{
  "today": "2026-12-26",
  "weeksOfData": 8,
  "enoughData": { "forecast": true, "anomalies": true },
  "forecast": { "id": "6b3009ef40cc6cd25fdc20bb", "targetWeekStart": "2026-12-27", "targetWeekEnd": "2027-01-02",
                "predictedKg": 296.24, "baselineKg": 299.69, "modelVersion": "rf-delta-1.0+aa417145", "source": "model",
                "fallback": false, "reason": null, "weeksUsed": 8, "updatedAt": "2026-12-26T18:39:43.831Z" },
  "anomalies": [
    { "id": "6b3009ef46cc64a9a8dbde86", "category": "electricity", "weekStart": "2026-12-20", "weekEnd": "2026-12-26",
      "observedKg": 257.92, "expectedKg": 27.28, "stdKg": 0, "thresholdKg": 32.74, "changePct": 845,
      "weeksOfHistory": 7, "mainActivity": "grid",
      "explanation": "Electricity was 257.9 kg CO2e this week vs your usual 27.3 kg (9.5× your weekly average).",
      "detectedAt": "2026-12-26T18:39:43.811Z" },
    { "id": "6b3009ef46cc64a9a8dbde87", "category": "food", "observedKg": 33.66, "expectedKg": 16.41, "stdKg": 0.24,
      "thresholdKg": 19.69, "changePct": 105, "mainActivity": "beef",
      "explanation": "Food was 33.7 kg CO2e this week vs your usual 16.4 kg (2.1× your weekly average), mostly from beef meals.", "…": "…" },
    "… 1 more"
  ],
  "topContributors": { "month": "2026-12", "totalKg": 423.72, "items": [
    { "category": "electricity", "activity": "grid", "kg": 312.48, "percent": 73.7 },
    { "category": "food", "activity": "beef", "kg": 50.63, "percent": 11.9 },
    "… 1 more"
  ] },
  "recommendations": [
    { "id": "6b3009ef40cc6cd25fdc20b6", "rank": 1, "key": "food.beef>food.veg",
      "title": "Swap beef meals for vegetable or lentil meals",
      "detail": "You had 6.0 beef meals in the last 30 days; vegetable or lentil meals instead would save about 47.4 kg CO2e.",
      "category": "food", "fromActivity": "beef", "toActivity": "veg", "quantity": 6, "unit": "meal",
      "oldFactor": 8.4384, "newFactor": 0.5337, "estSavingKg": 47.43, "status": "open" },
    { "id": "6b3009ef40cc6cd25fdc20b7", "rank": 2, "key": "transport.car>transport.bus", "title": "Take the bus instead of a car",
      "quantity": 80, "unit": "km", "oldFactor": 0.153, "newFactor": 0.015161, "estSavingKg": 11.03, "…": "…" },
    "… 3 more"
  ],
  "recommendationStats": { "open": 5, "completed": 0, "savedKg": 0 },
  "weekly": [ { "weekStart": "2026-11-01", "weekEnd": "2026-11-07", "transport": 7.7469, "electricity": 27.28,
                "food": 16.2532, "totalKg": 51.2801 }, "… 7 more" ]
}
```
Each call saves the forecast, the spikes and the tips for this user (`forecasts`, `anomalies`, `recommendations`), so the Dashboard, the report and "mark as done" use the same ones. Tips that no longer apply are removed; completed tips are kept.

### 20. `GET /api/notifications?today=`
Built on the fly every time; nothing extra is stored. In this order: one alert per **spike**; a **goal** alert when this month has used at least 80% of the goal (`level: "warning"`) or more than 100% (`level: "exceeded"`); and the **#1 tip**.

```http
GET /api/notifications?today=2026-12-26
```
```json
200 OK
{ "notifications": [
  { "id": "anomaly:electricity:2026-12-20", "type": "anomaly", "category": "electricity",
    "title": "Electricity spike this week",
    "text": "Electricity was 257.9 kg CO2e this week vs your usual 27.3 kg (9.5× your weekly average).",
    "date": "2026-12-26", "anomalyId": "6b3009ef46cc64a9a8dbde86" },
  "… 2 more spikes",
  { "id": "goal:2026-12:exceeded", "type": "goal", "level": "exceeded", "title": "Monthly goal exceeded",
    "text": "You've used 423.7 kg of your 212.4 kg target this month (200%).", "date": "2026-12-26", "percentUsed": 199.5 },
  { "id": "tip:food.beef>food.veg", "type": "tip", "category": "food",
    "title": "Top tip: Swap beef meals for vegetable or lentil meals",
    "text": "You had 6.0 beef meals in the last 30 days; vegetable or lentil meals instead would save about 47.4 kg CO2e.",
    "date": "2026-12-26", "recommendationId": "6b3009ef40cc6cd25fdc20b6", "estSavingKg": 47.43 }
], "count": 5 }
```

---

## 11. Simulator, "mark as done" and report (Anika's Task 08) 🔒

### 21. `POST /api/simulations`
What-If: "what if this activity had used `altType` instead?". `altType` must be another type of the **same category** with the **same unit**. The result is saved in `simulation_runs`; **the activity itself never changes**.

`afterKg = amount × factor of altType`; `savingKg = beforeKg − afterKg`.

```http
POST /api/simulations
Content-Type: application/json
X-Requested-With: coTrack

{ "activityId": "6b3009ef46cc64a9a8dbde85", "altType": "veg" }
```
```json
201 Created
{ "simulation": { "id": "6b3009ef46cc64a9a8dbde89", "activityId": "6b3009ef46cc64a9a8dbde85", "category": "food",
                  "fromType": "beef", "altType": "veg", "amount": 2, "unit": "meal",
                  "beforeKg": 16.88, "afterKg": 1.07, "savingKg": 15.81, "savingPct": 93.7,
                  "createdAt": "2026-12-26T18:39:43.866Z" } }
```
Errors: the same type as the activity gives `400 { "field": "altType", "rule": "same" }`; another category's type gives `rule: "oneOf"`; another user's activity gives `404 ACTIVITY_NOT_FOUND`.

### 22. `PATCH /api/recommendations/:id`
Marks a tip as done. The answer has the tip, the open tips ranked again, and the totals; `savedKg` adds up the estimated savings of all completed tips.

```http
PATCH /api/recommendations/6b3009ef40cc6cd25fdc20b6
Content-Type: application/json
X-Requested-With: coTrack

{ "status": "completed" }
```
```json
200 OK
{
  "recommendation": { "id": "6b3009ef40cc6cd25fdc20b6", "rank": null, "key": "food.beef>food.veg",
                      "title": "Swap beef meals for vegetable or lentil meals", "estSavingKg": 47.43,
                      "status": "completed", "completedAt": "2026-12-26T18:39:43.871Z", "…": "…" },
  "recommendations": [
    { "id": "6b3009ef40cc6cd25fdc20b7", "rank": 1, "key": "transport.car>transport.bus",
      "title": "Take the bus instead of a car", "estSavingKg": 11.03, "status": "open", "completedAt": null, "…": "…" },
    "… 3 more"
  ],
  "stats": { "open": 4, "completed": 1, "savedKg": 47.43 }
}
```
`status` can only be `"completed"`. An unknown id or another user's tip gives `404 RECOMMENDATION_NOT_FOUND`.

### 23. `GET /api/reports/monthly?month=YYYY-MM&today=`
All data for the printable Monthly Report (`month` defaults to this month; it can't be in the future or before 2000-01).

```http
GET /api/reports/monthly?month=2026-12&today=2026-12-26
```
```json
200 OK
{ "report": {
  "month": "2026-12", "generatedAt": "2026-12-26T18:39:43.881Z", "isCurrentMonth": true, "hasData": true,
  "activityCount": 72, "totalKg": 423.72,
  "byCategory": { "transport": 30.62, "electricity": 312.48, "food": 80.62 },
  "topCategory": "electricity",
  "previousMonth": { "month": "2026-11", "totalKg": 236, "hasData": true, "changePct": 79.5 },
  "goal": { "month": "2026-12", "goalType": "percent", "goalValue": 10, "targetKg": 212.399, "usedKg": 423.72,
            "percentUsed": 199.5, "status": "above", "…": "…" },
  "weekly": [ { "from": "2026-12-01", "to": "2026-12-07", "transport": 7.75, "electricity": 27.28, "food": 16.25, "totalKg": 51.28 }, "… 4 more" ],
  "topContributors": [ { "category": "electricity", "activity": "grid", "kg": 312.48, "percent": 73.7 }, "… 2 more" ],
  "anomalies": [ { "id": "6b3009ef46cc64a9a8dbde86", "category": "electricity", "weekStart": "2026-12-20",
                   "observedKg": 257.92, "expectedKg": 27.28, "explanation": "Electricity was 257.9 kg CO2e …", "…": "…" }, "… 2 more" ],
  "forecast": { "targetWeekStart": "2026-12-27", "predictedKg": 296.24, "baselineKg": 299.69, "source": "model" },
  "recommendations": [ { "id": "6b3009ef40cc6cd25fdc20b7", "rank": 1, "title": "Take the bus instead of a car",
                         "category": "transport", "estSavingKg": 11.03, "…": "…" }, "… 2 more" ],
  "completedThisMonth": { "count": 1, "savedKg": 47.43 }
} }
```
```json
400 Bad Request   ← month=2099-01
{ "error": { "code": "VALIDATION", "details": { "field": "month", "rule": "future" } } }
```

---

## 12. Unknown paths
```http
GET /api/nope
```
```json
404 Not Found
{ "error": { "code": "NOT_FOUND" } }
```

---

## 13. ML service (`ml-service/`)

Public, no cookies, no CSRF header. Only the API server calls it (`ML_SERVICE_URL`, 8-second timeout `ML_TIMEOUT_MS`). If it can't be reached, the API server uses last week's total instead, so the app keeps working. How the model was built and tested: `docs/ml/MODEL.md`.

### 24. `GET /health`
```http
GET /health
```
```json
200 OK
{ "ok": true, "model_loaded": true, "model_version": "rf-delta-1.0+aa417145" }
```
`model_loaded: false` means `model/forecast_model.joblib` is missing (run `python train.py`); `/forecast` then returns the baseline.

### 25. `POST /forecast`
The user's weekly totals, **oldest first, exactly 7 days apart**, 1–104 weeks, each value 0–2000 kg. It forecasts the week after the last one.

```http
POST /forecast
Content-Type: application/json

{ "weeks": [
  { "week_start": "2026-11-02", "transport_kg": 24.1, "electricity_kg": 12,   "food_kg": 21.5 },
  { "week_start": "2026-11-09", "transport_kg": 25.3, "electricity_kg": 11.8, "food_kg": 22   },
  { "week_start": "2026-11-16", "transport_kg": 23.9, "electricity_kg": 12.4, "food_kg": 20.9 },
  { "week_start": "2026-11-23", "transport_kg": 26,   "electricity_kg": 12.9, "food_kg": 21.7 },
  { "week_start": "2026-11-30", "transport_kg": 24.8, "electricity_kg": 13.1, "food_kg": 22.3 },
  { "week_start": "2026-12-07", "transport_kg": 25.5, "electricity_kg": 12.7, "food_kg": 21   }
] }
```
```json
200 OK
{ "predicted_kg": 58.65, "baseline_kg": 59.2, "model_version": "rf-delta-1.0+aa417145" }
```
`baseline_kg` is last week's total (25.5 + 12.7 + 21 = 59.2). With **fewer than 4 weeks** the model can't build its features, so the answer is the baseline:
```json
200 OK   ← only the last 2 weeks sent
{ "predicted_kg": 59.2, "baseline_kg": 59.2, "model_version": "baseline-last-week" }
```
Bad input gets `422` with FastAPI's explanation, e.g. a value above 2000 kg:
```json
422 Unprocessable Entity   ← "transport_kg": 100000
{ "detail": [ { "type": "less_than_equal", "loc": ["body", "weeks", 0, "transport_kg"],
                "msg": "Input should be less than or equal to 2000", "input": 100000, "ctx": { "le": 2000 } } ] }
```
Weeks that aren't 7 days apart, more than 104 weeks, negative values and missing fields also give `422`.

---

## 14. Keeping this page correct
`node server/scripts/docs/apiDocsCheck.js` (from the repo's top folder) reads every route in `server/src` and the ML service, and fails if one of them is missing from this page or if this page lists a route that doesn't exist. Run it whenever an endpoint is added. The requests in `docs/testing/api_tests.http` can be sent from VS Code (REST Client extension) to try the endpoints by hand.
