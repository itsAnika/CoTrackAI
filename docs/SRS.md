# Software Requirements Specification: coTrack AI

Version 0.1 (draft) · Date: 2026-12-23 · Authors: Rajani (lead), team

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-23 | First draft: scope, users, functional and non-functional requirements, use cases, data model. |

> **How to read this document.** Each requirement has an ID (`FR-…` for features, `NFR-…` for qualities) so tests, pull requests and the viva can point to it. The **Status** column says what exists today: **Built** (works with the real backend), **Preview** (the page exists but shows sample data until its backend is ready), or **Planned** (scheduled for a later week).

---

## 1. Introduction

### 1.1 Purpose
This document describes what **coTrack AI** must do and how well it must do it. It is the shared "contract" the team builds against: the frontend, the backend, the ML service and the tests all refer back to these requirements. The readers are the four team members, the course supervisor and the viva examiners.

### 1.2 Scope
coTrack AI is a web application that helps a person in **Bangladesh** measure and reduce their personal carbon footprint. The user logs everyday activities (travel, electricity use and meals); the system converts each one into **kg CO₂e** using source-referenced emission factors, shows totals and trends, compares them with a monthly goal, and (in later weeks) forecasts next week's footprint, flags unusual spikes and suggests lower-emission alternatives.

**coTrack AI does:**
- track three categories: **transport** (8 modes, from walking to car), **electricity** (kWh from the meter, or the bill amount ÷ rate) and **food** (beef, chicken, fish or vegetarian meals)
- calculate emissions with one transparent formula: `kg CO₂e = quantity × emission factor`
- show a dashboard, an activity history, a monthly goal, and the emission-factor library with every source
- work in **English and Bangla**, on phones and laptops
- forecast next week's total with a machine-learning model that is always compared against a simple "same as last week" baseline (Planned)

**coTrack AI does NOT:**
- connect to smart meters, bank cards, ride-sharing apps or any other automatic data source: everything is entered by the user
- cover every source of emissions (for example flights, shopping, gas cooking or waste are out of scope)
- offer a chatbot, social features, leaderboards, payments or carbon offsets
- give official or certified carbon accounting: the numbers are estimates for personal awareness
- claim real-world accuracy for the ML forecast: it is trained on synthetic data (see §2.4)

### 1.3 Definitions

| Term | Meaning |
|---|---|
| **CO₂e** | Carbon dioxide equivalent: the amount of CO₂ that would have the same warming effect. Several factors in this project are **CO₂ only** (methane and nitrous oxide excluded); the factor library says which (`gasBasis`). |
| **Emission factor** | How many kg of CO₂e one unit of an activity produces, e.g. kg per km by bus, per kWh of grid electricity, or per beef meal. |
| **Activity** | One thing the user logged: e.g. "bus, 12 km, 2 trips, 23 Dec". |
| **Emission record** | The calculated result for one activity, with a copy of the factor used. |
| **Baseline** | The simple prediction the ML model must beat: "next week = this week". For a percentage goal, the baseline is last month's total. |
| **Anomaly (spike)** | A week where a category's total is higher than the user's usual level (mean + 2 × standard deviation of past weeks). |
| **MAE / RMSE / R²** | Error measures used to compare the forecast model with the baseline. |
| **JWT** | JSON Web Token: the signed login token, kept in an httpOnly cookie. |
| **Mock mode** | The frontend's built-in fake API (`VITE_USE_MOCK`), used to build pages before the backend existed. |

### 1.4 References
- [`docs/00_TEAM_PLAYBOOK.md`](00_TEAM_PLAYBOOK.md): stack, data model (§4), API contract (§5), carbon formula (§6), ML plan (§7)
- [`docs/emission_factors_bd.md`](emission_factors_bd.md): every emission factor with its source, year and method
- [`docs/ui-style-guide.md`](ui-style-guide.md): the visual design rules
- [`docs/diagrams/use-case.md`](diagrams/use-case.md): use-case diagram
- [`docs/diagrams/er.md`](diagrams/er.md): ER diagram of the 10 collections
- The real code: `client/` (pages), `server/src/routes/` (API), `server/src/models/` (database)

---

## 2. Overall Description

### 2.1 Product perspective
coTrack AI has three parts. The browser only ever talks to the Express server; only the server talks to the database and the ML service.

```mermaid
flowchart LR
  B["Browser<br/>React app (client/)<br/>hosted on Vercel"] -- "HTTPS /api/*<br/>login cookie" --> S["Express API (server/)<br/>hosted on Render"]
  S -- "Mongoose" --> D[("MongoDB Atlas<br/>database coTrackAI<br/>10 collections")]
  S -. "weekly totals → forecast<br/>(Planned)" .-> M["ML service (ml-service/)<br/>FastAPI + scikit-learn<br/>hosted on Render"]
```

### 2.2 User classes

| User class | Description | What they need most |
|---|---|---|
| **Registered user** (main actor) | A student or young professional in a Bangladeshi city who wants to understand their footprint. Uses a phone more often than a laptop. | Quick logging, clear numbers, Bangla option, simple tips. |
| **Household member** | Someone who also logs the family's electricity bill (household size is recorded in the profile). | Bill-based electricity entry, monthly view. |
| **Visitor** (not signed in) | Someone who opens the landing page. | Understand what the app does, then register or sign in. |
| **ML service** (system actor) | The Python service that returns a forecast when the server asks. Not a person. | Weekly totals in, prediction out. |

There is no administrator role in the app. The team maintains the emission-factor library directly in the database through reviewed scripts.

### 2.3 Operating environment
- **Client:** any modern browser (Chrome, Edge, Firefox, Safari) on phones from 375 px wide up to laptops. Built with React 19, Vite, Tailwind CSS and React Router.
- **Server:** Node.js 20 or newer with Express 5 and Mongoose, hosted on Render (free tier).
- **Database:** MongoDB Atlas free M0 cluster, database `coTrackAI`.
- **ML service:** Python 3.12, FastAPI, scikit-learn and pandas, hosted on Render (free tier).
- **Hosting:** Vercel serves the frontend and forwards `/api/*` to the Render server. In development, the Vite dev server forwards `/api` to `http://localhost:5000`.

### 2.4 Assumptions and constraints
- **A-01** Users enter their own data honestly; there is no automatic data source.
- **A-02** Bangladesh-specific factors are used where they exist (e.g. the DoE grid factor). Where none is published, a clearly labelled **regional proxy** (India GHG Program) or **derived estimate** (UK DESNZ scaled to the Bangladesh grid) is used, and the factor page shows this.
- **A-03** The ML model is trained on **synthetic** weekly data plus the team's test accounts. Results show the pipeline works; they do not prove real-world accuracy.
- **C-01** Everything must run on **free tiers**. Render services sleep after about 15 minutes idle, so the first request after a pause can take about a minute.
- **C-02** The project has **8 weeks** and **4 beginner developers**: the simplest readable solution is preferred, and the MVP comes before extras.
- **C-03** Secrets (database URI, JWT secret) live only in `server/.env`, never in the client or in Git.
- **C-04** Where the playbook and the code disagree, this SRS follows the **code** (see §6.3).

---

## 3. Functional Requirements

### 3.1 Accounts and access

| ID | Requirement | Page | Priority | Status |
|---|---|---|---|---|
| FR-01 | The landing page shall explain what coTrack AI does and link to Create account and Sign in. | Landing `/` | Must | Built |
| FR-02 | A visitor shall register with a name (2–80 characters), an email and a password. A second account with the same email shall be refused (`EMAIL_TAKEN`). | Register `/register` | Must | Built |
| FR-03 | A registered user shall sign in with email and password. A wrong email or password shall give one general error (`INVALID_CREDENTIALS`) without saying which was wrong. | Sign in `/login` | Must | Built |
| FR-04 | After registering or signing in, the system shall keep the user signed in for 7 days with a session cookie, and shall send signed-out users who open an app page to Sign in. | All app pages | Must | Built |
| FR-05 | The user shall be able to sign out from any app page. | Sidebar | Must | Built |

### 3.2 Profile and goal

| ID | Requirement | Page | Priority | Status |
|---|---|---|---|---|
| FR-06 | The user shall view and edit their name, email (must not belong to another account), division (one of Bangladesh's 8 divisions), household size (1–20) and usual transport modes. | Profile `/profile` | Must | Built |
| FR-07 | The user shall be able to fill their account with an 8-week sample dataset ("Restore demo data"), after a warning that it replaces their existing activities. | Profile `/profile` | Should | Built |
| FR-08 | The user shall set one goal per month, either as a **% reduction** (1–100 %) compared with last month's total or as a **kg CO₂e cap** (above 0), and change it later in the same month. A % goal needs last month's data. | Monthly goal `/goal` | Must | Built |

### 3.3 Logging activities and calculation

| ID | Requirement | Page | Priority | Status |
|---|---|---|---|---|
| FR-09 | The user shall log a **transport** activity: mode (walk, rickshaw, cycle, CNG auto-rickshaw, bus, metro, motorbike, car), distance per trip (0.1–10,000 km), number of trips (1–20) and date. | Transport `/transport` | Must | Built |
| FR-10 | The user shall log **electricity** use either as meter units (kWh) or as bill amount ÷ rate per kWh, and may add AC and fan hours (0–24) for their own reference. | Electricity `/electricity` | Must | Built |
| FR-11 | The user shall log **food** as a meal category (beef, chicken, fish, vegetarian) and a number of meals (1–10). | Food `/food` | Must | Built |
| FR-12 | Each entry form shall show the estimated kg CO₂e and the factor used **before** saving, and list the user's 5 most recent entries of that category. | Transport, Electricity, Food | Should | Built |
| FR-13 | The system shall reject a date in the future or before 2000-01-01, and any value outside the limits in FR-09 to FR-11, with a message next to the wrong field. | Transport, Electricity, Food | Must | Built |
| FR-14 | On save, the server shall calculate `kg CO₂e = quantity × factor` (transport: km per trip × trips × factor), using the **active** factor for that category and type, and store the activity, an emission record with a copy of the factor used, and the updated monthly summary. | (server) | Must | Built |
| FR-15 | The user shall view all their activities newest first, filter them by category, see month-by-month totals, and **edit** (recalculated) or **delete** (its emission record is deleted too) any entry. | Activity history `/history` | Must | Built |

### 3.4 Results and information

| ID | Requirement | Page | Priority | Status |
|---|---|---|---|---|
| FR-16 | The dashboard shall show this month's total, last month's total, the top emission category, a breakdown by category, an 8-week trend chart, the latest entries, and progress against the monthly goal. A new user shall see a friendly empty state. | Dashboard `/dashboard` | Must | Built |
| FR-17 | The user shall see and search the library of active emission factors: each factor's category, activity, value, unit, country, year and source (with a link to open it). Estimates shall be labelled "estimate", and factors without a source "Source to add". | Emission factors `/factors` | Must | Built |
| FR-18 | The user shall see a printable monthly report (totals, breakdown, goal result and top tips) and save it as PDF with the browser's "Save as PDF". | Monthly report `/report` | Should | Preview |
| FR-19 | The user shall see in-app notifications for a new spike, the goal reaching 80% or being exceeded, and a new top recommendation. | Notifications `/notifications` | Could | Preview |

### 3.5 AI insights

| ID | Requirement | Page | Priority | Status |
|---|---|---|---|---|
| FR-20 | The AI insights hub shall summarise the forecast, anomalies and recommendations and link to each detail page. | AI insights `/insights` | Should | Preview |
| FR-21 | The system shall forecast next week's total with the ML model and show it next to the baseline ("next week = this week"), with the model's MAE compared to the baseline's. If the ML service is unavailable, the system shall show the baseline and say so. | Forecast `/forecast` | Must | Preview |
| FR-22 | The system shall need at least 4 weeks of history before forecasting or detecting spikes, and shall explain this to newer users. | Forecast, Anomalies | Must | Preview |
| FR-23 | The system shall flag a week where a category's total is above the user's mean + 2 × standard deviation, with a plain-language explanation (e.g. "Transport was 38 kg this week vs your usual 15 kg"). | Anomalies `/anomalies` | Must | Preview |
| FR-24 | The system shall suggest lower-emission alternatives for the user's biggest categories, ranked by estimated saving = the user's quantity × (old factor − new factor). | Recommendations `/recommendations` | Must | Preview |
| FR-25 | The user shall mark a recommendation as done; the remaining ones shall be re-ranked. | Recommendations `/recommendations` | Should | Preview |
| FR-26 | The user shall pick one of their real activities and an alternative (e.g. bus instead of car) and see before, after and the saving. The original activity shall **not** change. | What-If simulator `/what-if` | Should | Preview |

### 3.6 Whole-app features

| ID | Requirement | Page | Priority | Status |
|---|---|---|---|---|
| FR-27 | The user shall switch the whole interface between **English and Bangla** at any time, and between light and dark themes; the choice shall be remembered on that device. | All pages | Must | Built |
| FR-28 | Every page that loads data shall show a loading state, an error message, and an empty state. | All app pages | Must | Built for live pages |

### 3.7 Page coverage check
Every page in the app has at least one functional requirement:

| # | Page | Route | Owner | Requirements |
|---|---|---|---|---|
| 1 | Landing | `/` | Anika | FR-01, FR-27 |
| 2 | Sign in | `/login` | Anika | FR-03, FR-04 |
| 3 | Create account | `/register` | Anika | FR-02, FR-04 |
| 4 | Dashboard | `/dashboard` | Anika | FR-16, FR-28 |
| 5 | AI insights | `/insights` | Anika | FR-20 |
| 6 | Transport | `/transport` | Alfi | FR-09, FR-12, FR-13, FR-14 |
| 7 | Electricity | `/electricity` | Alfi | FR-10, FR-12, FR-13, FR-14 |
| 8 | Food | `/food` | Alfi | FR-11, FR-12, FR-13, FR-14 |
| 9 | Activity history | `/history` | Alfi | FR-15 |
| 10 | Forecast | `/forecast` | Rajani | FR-21, FR-22 |
| 11 | Anomalies | `/anomalies` | Rajani | FR-22, FR-23 |
| 12 | Recommendations | `/recommendations` | Rajani | FR-24, FR-25 |
| 13 | What-If simulator | `/what-if` | Rajani | FR-26 |
| 14 | Monthly goal | `/goal` | Asma | FR-08 |
| 15 | Monthly report | `/report` | Asma | FR-18 |
| 16 | Emission factors | `/factors` | Asma | FR-17 |
| 17 | Notifications | `/notifications` | Asma | FR-19 |
| 18 | Profile | `/profile` | Asma | FR-06, FR-07 |

---

## 4. Non-Functional Requirements

| ID | Area | Requirement | How it is met today |
|---|---|---|---|
| NFR-01 | Security | Passwords shall never be stored or returned in plain text. | SHA-256 pre-hash, then bcrypt with cost 12; the hash is excluded from every API answer. |
| NFR-02 | Security | A user shall only ever see or change their **own** data. | Every query on user data filters by the signed-in user's id (`req.user._id`); another user's activity id returns "not found". |
| NFR-03 | Security | The login token shall not be readable by page scripts. | JWT (HS256, 7 days) in an `httpOnly`, `SameSite=Lax` cookie, `Secure` in production. |
| NFR-04 | Security | Requests that change data shall be protected against cross-site forgery. | POST, PUT, PATCH and DELETE must carry the `X-Requested-With: coTrack` header, or the server answers 403. |
| NFR-05 | Security | Repeated sign-in guessing shall be slowed down. | At most 30 register/sign-in attempts per 15 minutes per address. Unknown emails take the same time as wrong passwords. |
| NFR-06 | Security | Secrets shall never be in the client or in Git. | Database URI and JWT secret only in `server/.env` (git-ignored); the server never logs the URI. |
| NFR-07 | Performance | Normal API calls shall answer within 1 second on a warm server; the first call after Render's sleep may take up to about 1 minute. | Indexes on `userId` + `date`; monthly totals are pre-computed in `carbon_summaries`. |
| NFR-08 | Reliability | If the database is unreachable, the API shall answer with a clear error code (`DB_UNAVAILABLE`) instead of hanging, and keep retrying the connection. | Built into `server/src/server.js` and `app.js`. |
| NFR-09 | Accuracy | Every emission factor shall have a source name, link and year, or be clearly marked as an estimate or unsourced. Units of the quantity and the factor shall always match. | Factor library fields `source`, `sourceUrl`, `year`, `status`, `scope`, `methodology`; the Emission factors page shows the source, link, year and an "estimate" label. |
| NFR-10 | Accuracy (ML) | Every forecast claim shall be compared with the last-week baseline using MAE, RMSE and R² on a time-based split (never shuffled). | ML plan, Playbook §7 (Planned). |
| NFR-11 | Usability | Every page shall be usable on a 375 px wide phone screen as well as tablets and laptops. | Responsive Tailwind layout; checked in Rajani's Task 07. |
| NFR-12 | Usability | Logging one activity shall take no more than about 30 seconds and one screen. | Each category has one short form with sensible defaults and a live estimate. |
| NFR-13 | Bangla support | All interface text shall be available in **Bangla** as well as English, including numbers and dates in the chosen language. | Language switch in the top bar (English / বাংলা); translations in `client/src/i18n/`. |
| NFR-14 | Accessibility | Every input shall have a label, buttons shall have readable text, and colour shall never be the only signal. | Shared form components with labels; checked in Task 07. |
| NFR-15 | Maintainability | Code shall be simple, commented and reviewed: one task = one branch = one pull request, reviewed by a teammate before merging into `main`. | Team workflow in `docs/05_GITHUB_WORKFLOW.md`. |
| NFR-16 | Cost | The whole system shall run on free tiers (Vercel, Render, MongoDB Atlas M0). | See C-01. |

---

## 5. Use Cases

The use-case diagram is in [`docs/diagrams/use-case.md`](diagrams/use-case.md). The main actor is the **registered user**; the **ML service** is a secondary (system) actor in UC-07.

| ID | Use case | Requirements | Status |
|---|---|---|---|
| UC-01 | Register | FR-02, FR-04 | Built |
| UC-02 | Log in | FR-03, FR-04, FR-05 | Built |
| UC-03 | Set up profile | FR-06, FR-07 | Built |
| UC-04 | Set monthly goal | FR-08 | Built |
| UC-05 | Log an activity | FR-09 to FR-15 | Built |
| UC-06 | View dashboard | FR-16 | Built |
| UC-07 | View AI insights | FR-20 to FR-24 | Preview |
| UC-08 | Run a what-if simulation | FR-26 | Preview |
| UC-09 | Complete a recommended action | FR-25 | Preview |
| UC-10 | Download monthly report | FR-18 | Preview |

### UC-01: Register
- **Actor:** Visitor
- **Precondition:** The visitor is not signed in.
- **Main flow:** 1. Visitor opens Create account. 2. Enters name, email and password. 3. Clicks Create account. 4. System checks the input, stores the user with a hashed password, starts a session and opens the Dashboard.
- **Alternative flows:** 2a. Name shorter than 2 characters or email not valid → the field is marked and nothing is saved. 4a. Email already registered → "An account with this email already exists."
- **Postcondition:** A new user exists in `users` and the visitor is signed in.

### UC-02: Log in
- **Actor:** Registered user
- **Precondition:** The user has an account and is signed out.
- **Main flow:** 1. User opens Sign in. 2. Enters email and password. 3. System verifies them, sets the session cookie and opens the Dashboard.
- **Alternative flows:** 3a. Wrong email or password → "Incorrect email or password." 3b. More than 30 attempts in 15 minutes → "Too many attempts. Please wait a few minutes and try again."
- **Postcondition:** The user is signed in for up to 7 days or until they sign out.

### UC-03: Set up profile
- **Actor:** Registered user
- **Precondition:** The user is signed in.
- **Main flow:** 1. User opens Profile. 2. Chooses division, household size and usual transport modes. 3. Clicks Save. 4. System validates and stores the profile.
- **Alternative flows:** 2a. User clicks Restore demo data → confirms the warning → system replaces their activities with an 8-week sample. 3a. Household size outside 1–20, or the email already belongs to another account → error on that field.
- **Postcondition:** The profile is saved in `users.profile`.

### UC-04: Set monthly goal
- **Actor:** Registered user
- **Precondition:** The user is signed in.
- **Main flow:** 1. User opens Monthly goal. 2. Chooses "% reduction" or "kg cap" and enters a value. 3. Clicks Save. 4. System stores the goal for the current month with last month's total as the baseline. 5. Dashboard shows progress against it.
- **Alternative flows:** 2a. Percentage outside 1–100, or a cap of 0 or less → error on the value. 2b. "% reduction" chosen but last month has no data → error, because there is no baseline. 4a. A goal already exists this month → it is replaced, not duplicated.
- **Postcondition:** One `monthly_goals` document exists for this user and month.

### UC-05: Log an activity
- **Actor:** Registered user
- **Precondition:** The user is signed in.
- **Main flow:** 1. User opens Transport, Electricity or Food. 2. Chooses the type (e.g. bus). 3. Enters quantity and date; the form shows the estimated kg CO₂e. 4. Clicks Save. 5. System calculates kg CO₂e with the active factor and stores the activity, its emission record and the monthly summary. 6. The entry appears in Recent entries, History and the Dashboard.
- **Alternative flows:** 3a. Quantity ≤ 0 or above the limit → error next to the field. 3b. Date in the future → "The date cannot be in the future." 5a. Session expired → user is sent to Sign in.
- **Postcondition:** The activity and its emission record are saved; totals are updated.

### UC-06: View dashboard
- **Actor:** Registered user
- **Precondition:** The user is signed in.
- **Main flow:** 1. User opens Dashboard. 2. System shows this month's and last month's totals, the top category, a category breakdown, the 8-week trend, recent entries and goal progress.
- **Alternative flows:** 2a. No activities yet → friendly empty state with a "Log activity" button. 2b. Server unreachable → error message.
- **Postcondition:** None (read only).

### UC-07: View AI insights
- **Actors:** Registered user (primary), ML service (secondary)
- **Precondition:** The user is signed in and has at least 4 weeks of activities.
- **Main flow:** 1. User opens AI insights or Forecast. 2. Server sends the user's weekly totals to the ML service. 3. ML service returns the predicted total. 4. System shows the forecast next to the baseline, any spikes with their explanation, and ranked recommendations.
- **Alternative flows:** 1a. Fewer than 4 weeks of data → the page explains that more data is needed. 3a. ML service asleep or failing → system shows the baseline and "Showing the simple estimate (last week)".
- **Postcondition:** Forecast, anomalies and recommendations may be stored for this user.

### UC-08: Run a what-if simulation
- **Actor:** Registered user
- **Precondition:** The user is signed in and has at least one activity.
- **Main flow:** 1. User opens What-If simulator. 2. Picks one of their activities. 3. Picks an alternative (e.g. metro instead of car). 4. System calculates before, after and the saving with the same formula. 5. System shows the comparison.
- **Alternative flows:** 3a. Alternative is in a different category → not offered.
- **Postcondition:** A `simulation_runs` document is stored. The original activity is **unchanged** (non-destructive).

### UC-09: Complete a recommended action
- **Actor:** Registered user
- **Precondition:** The user is signed in and has at least one open recommendation.
- **Main flow:** 1. User opens Recommendations. 2. Clicks "Mark as done" on one. 3. System sets its status to completed with the date. 4. The remaining recommendations are re-ranked.
- **Alternative flows:** 2a. Server error → the item stays open and an error is shown.
- **Postcondition:** The recommendation's status is `completed`.

### UC-10: Download monthly report
- **Actor:** Registered user
- **Precondition:** The user is signed in.
- **Main flow:** 1. User opens Monthly report and picks a month. 2. System shows totals, the category breakdown, the goal result and top tips in a print-friendly layout. 3. User clicks Print / Save as PDF and saves the file.
- **Alternative flows:** 2a. No data for that month → empty state.
- **Postcondition:** None in the system; the user has a PDF.

---

## 6. Data Model

### 6.1 ER diagram
The full diagram with every field is in [`docs/diagrams/er.md`](diagrams/er.md). In short: **every collection except `emission_factors` belongs to one user** through a `userId` (or `user`) field, and each activity has exactly one emission record.

### 6.2 The 10 collections

| Collection | One document = | Links | Status |
|---|---|---|---|
| `users` | A user and their profile (hashed password, never returned) | — | Built |
| `emission_factors` | One factor version (e.g. `transport.bus` v2) with its source | — | Built |
| `activities` | One thing the user logged | `userId` → users, `emissionFactorId` → emission_factors | Built |
| `emission_records` | The calculated kg CO₂e for one activity, with a copy of the factor | `userId` → users, `activityId` → activities (one-to-one) | Built |
| `carbon_summaries` | One user's totals for one month | `userId` → users | Built |
| `monthly_goals` | One user's goal for one month | `user` → users | Built |
| `forecasts` | One weekly prediction with its baseline | `userId` → users | Planned |
| `anomalies` | One detected spike | `userId` → users | Planned |
| `recommendations` | One suggested action and its status | `userId` → users | Planned |
| `simulation_runs` | One what-if comparison | `userId` → users, `activityId` → activities | Planned |

### 6.3 Differences between the playbook and the code
The playbook (§4, §5) was the first agreed plan; the code changed a few names while it was being built. This SRS follows the **code**:

| Playbook says | The code does | Why it matters |
|---|---|---|
| `user_id`, `activity_date`, `subtype`, `kg_co2e` (snake_case) | `userId`, `date`, `type`, `kgCO2e` (camelCase); `monthly_goals` uses `user` | Field names in queries and the ER diagram. |
| Weekly `carbon_summaries` (`week_start`) | **Monthly** summaries (`periodKey` "2026-12") | Weekly totals for the ML model are worked out from `emission_records`. |
| `emission_records.factor_id` | A **copy** of the factor (`key`, `value`, `unit`, `version`) inside the record; the activity keeps `emissionFactorId` | Old results stay correct even after a factor is updated. |
| `Authorization: Bearer <token>` | JWT in an httpOnly **cookie** | Safer: page scripts can't read it. |
| `/api/users/profile`, `/api/emission-factors`, `/api/emissions/summary` | `/api/profile`, `/api/factors`, `/api/dashboard` | API paths. |
| Pages under `/activities/…` and `/insights/…` | Short paths: `/transport`, `/history`, `/forecast`, `/what-if` … | Page routes (§3.7). |
| Profile `city`, `onboarded` | Profile `division` (8 divisions of Bangladesh); no `onboarded` flag | Profile form (FR-06). |
