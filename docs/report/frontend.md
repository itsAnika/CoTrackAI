# Final report: Frontend (draft)

## 1. Overview

The frontend is a single-page web app in `client/`, built with **React 19** and **Vite**, styled with **Tailwind CSS v4**, and deployed on **Vercel** at https://co-track-ai.vercel.app. It talks only to our own API (`server/`). It never connects to the database or the ML service directly. It works in English and Bangla, and in Day and Night themes.

## 2. Libraries

| Library | Used for |
|---|---|
| React 19 | Components and state (`useState`, `useEffect`, context) |
| React Router 7 | Page addresses, protected routes and redirects |
| Tailwind CSS 4 | Styling with design tokens (colours, spacing) defined once in `src/index.css` |
| Vite 8 | Development server (with an `/api` proxy) and the production build |
| oxlint | Code checks (`npm run lint`), run on every pull request |

The charts (weekly bars and the category donut) are **hand-written SVG components** in `src/components/app/charts.jsx`, not a chart library. That keeps the build small, and let us add patterns (stripes and dots) so the categories can be told apart without colour.

## 3. Pages

| Page | Address | Owner | What it does |
|---|---|---|---|
| Landing | `/` | Anika | Explains the app, with real screenshots |
| Sign in / Create account | `/login`, `/register` | Anika | Account forms; a new account is sent to the first-time setup |
| Dashboard | `/dashboard` | Anika | This month vs goal, category breakdown, weekly trend, forecast, "Saved so far" |
| AI insights | `/insights` | Anika | Forecast, spikes, top contributors and best actions in one place |
| Transport, Electricity, Food | `/transport`, `/electricity`, `/food` | Alfi | Log activities and see the kg CO₂e |
| Activity history | `/history` | Alfi | Edit or delete records, by day or by month |
| Forecast, Anomalies, Recommendations, What-If | `/forecast`, `/anomalies`, `/recommendations`, `/what-if` | Rajani | The AI pages |
| Monthly goal, Report, Notifications, Emission factors, Profile | `/goal`, `/report`, `/notifications`, `/factors`, `/profile` | Asma | Goal, PDF report, alerts, factor table, profile |

Each person registers their pages in their own file in `src/pageRoutes/` (`anika.jsx`, `alfi.jsx`, `rajani.jsx`, `asma.jsx`). Four people could add pages at the same time without merge conflicts.

## 4. Structure and shared components

```
client/src/
  main.jsx, App.jsx        start-up and routes (public pages, RequireAuth, GuestOnly)
  pageRoutes/              one route list per team member
  pages/, pages/app/       one file per page
  components/ui.jsx        shared buttons and the language switch
  components/app/          AppLayout (sidebar + top bar), ui.jsx (Card, Stat, Chip, Bar,
                           Field, Tabs, Alert…), charts.jsx, OnboardingBanner
  context/                 AuthContext (who is signed in), PreferencesContext (theme + language)
  api/client.js            the only place that calls fetch()
  api/mock.js              a fake API for development without the server
  lib/useApi.js            hook: load data, show loading and error states
  i18n/                    every piece of text in English and Bangla
```

Shared components keep all pages consistent. For example, every stat tile is the same `<Stat>`, and every form field is `<Field>` with a label and a message underneath. The rules are written down in `docs/ui-style-guide.md`.

## 5. How a click reaches the database

Example: the user logs **10 km by car** on the Transport page.

1. **Page:** the form checks the input in the browser (a number, not in the future), then calls `api('/activities', { method: 'POST', body })`.
2. **`api/client.js`:**
   - sends `fetch('/api/activities')` with the login cookie (`credentials: 'same-origin'`);
   - adds the header `X-Requested-With: coTrack`, which the server requires on every change, as protection against cross-site requests.
3. **Vercel:** `client/vercel.json` forwards `/api/...` to the Express server on Render (Singapore). To the browser it's the same address, so the httpOnly cookie works and no extra CORS setup is needed.
4. **Server:**
   - checks the JWT cookie and the input;
   - looks up the factor (car = 0.153 kg/km) and works out 10 × 0.153 = **1.53 kg CO₂e**;
   - saves the activity and an emission record in **MongoDB Atlas**, both tagged with the user's id.
5. **Back in the browser:**
   - the page shows the result;
   - it calls `refresh()` from the layout, so the Dashboard, the sidebar goal box and the AI pages load fresh numbers the next time they're shown.

Reading works the same way. A page calls `useApi('/dashboard')`, which shows "Loading…", then the data, or a clear error message. If the server answers **401** (the session has ended), the user is sent to Sign in.

## 6. Sign-in and protected pages

- **Login cookie:** after Sign in or Create account, the server sets an **httpOnly cookie**. JavaScript can't read it, so the login token can't be stolen by a script.
- **On load:** `AuthContext` asks `/api/auth/me` who is signed in.
- **Route guards:**
  - `RequireAuth` sends signed-out visitors to Sign in.
  - `GuestOnly` sends signed-in users away from the Sign-in page: to the Dashboard, or to the 2-step setup (Profile → Goal) just after Create account.

## 7. Accessibility and languages

- **Text:** every piece of text lives in `src/i18n/`, in English and Bangla. Numbers and dates switch to Bangla digits.
- **Contrast:** the colours were checked against WCAG AA (at least 4.5 : 1) in both themes. Several were fixed after Rajani's UI check (issues #47–#53).
- **Not by colour alone:** form errors are written in words under the field (linked with `aria-describedby`); chart categories also have patterns; unread notifications have a "New" label.
- **States:** every data page has loading, error and empty states.
- **Screen size:** the app is designed for laptop screens; phone layout was not a goal for this project.

## 8. Testing

- **Automatic checks:** every pull request must pass `npm run build` and `npm run lint` (a GitHub Actions check).
- **UI check:** a whole-app check of all 18 pages (`docs/testing/UI_CHECK.md`); every problem was logged as a GitHub Issue and fixed.
- **Full test run:** a run on the live site (`docs/testing/TEST_REPORT.md`): 80 of 81 checks passed, 0 failed.

## 9. Limitations

- The free Render servers sleep when idle, so the first page after a quiet period can take up to a minute.
- There's no automated browser test suite; frontend testing was done with checklists.
- The layout is for laptop screens; phones work, but they weren't a focus.
