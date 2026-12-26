# Whole-app UI check: phone sizes, states, accessibility

**Task:** Rajani's Task 07 · **Run date:** 26 Dec 2026 · **App version:** `main` at `eab6cb1`
**Checked by:** Rajani (tasnimrajani15-oss)

This file records one check of **every page** of coTrack AI: does it fit on a phone, tablet and laptop,
does it show loading / error / empty states, and is it usable for everyone (labels, button text,
colour, contrast). Every problem found has a GitHub Issue for the page's owner (label `frontend`).
Following the team rule, nobody's page was edited here: this file only reports.

---

## 1. How to check a page yourself (device toolbar)

1. Start the app: `cd client` → `npm run dev` → open http://localhost:5173 in Chrome or Edge.
2. Press **F12** to open Developer Tools.
3. Press **Ctrl+Shift+M** to turn on the **device toolbar** (the phone/tablet icon at the top left of DevTools).
4. In the bar above the page, choose **Responsive** and type the width:
   - **375** = phone (iPhone SE size)
   - **768** = tablet
   - **1280** = laptop
5. Scroll the whole page. **Pass** = nothing is cut off and the page never scrolls sideways.
6. To see the **loading** state, open the **Network** tab and set **No throttling → Slow 4G**, then reload.
   To see the **error** state, set it to **Offline** and reload (with the real backend), or stop the server.
7. Press Ctrl+Shift+M again to turn the toolbar off.

## 2. How this run was done

- **Mode:** the mock API (`VITE_USE_MOCK=true`), run as a separate temporary copy on port 5174, so
  `client/.env` stayed unchanged. Signed in as the mock demo user (about 59 activities).
- **Tool:** Microsoft Edge driven by a Playwright script, so every page was checked the same way.
- **Layout:** each page at 375, 768 and 1280 px wide; "Fail" when the page is wider than the screen.
- **Loading:** the mock API was slowed by 4 seconds before each page load, and the page was looked at during the wait.
- **Error:** the mock API was made to answer "500 server error" for every request, then the page was loaded.
- **Empty:** a brand-new mock account with no activities.
- **Labels, button text, contrast:** the free **axe-core** accessibility checker (WCAG 2.1 AA rules) on every page,
  in light mode and in dark mode, in English and in Bangla, plus reading the page code.
- **Colour only:** each page's code and screenshots were read by hand, looking for meaning that is shown only by colour.

## 3. Results: page × check

**P** = Pass · **F** = Fail (see the Issue column) · **–** = not applicable (the page loads no data)

| # | Page | 375 | 768 | 1280 | Loading | Error | Empty | Labels | Button text | Not colour-only | Contrast (light) | Contrast (dark) | Issue |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Landing `/` | P | P | P | – | – | – | P | P | P | P | F | #50 |
| 2 | Sign in `/login` | P | P | P | P | P | P | P | P | P | P | F | #50 |
| 3 | Create account `/register` | P | P | P | P | P | P | P | P | P | P | F | #50 |
| 4 | Dashboard | P | P | P | F | P | P | P | P | F | F | F | #47, #49, #51, #50 |
| 5 | AI insights | P | P | P | P | P | P | P | P | P | F | F | #49, #50 |
| 6 | Transport | P | P | P | F | F | P | P | P | F | P | F | #44, #45, #50 |
| 7 | Electricity | P | P | P | F | F | P | P | P | F | P | F | #44, #45, #50 |
| 8 | Food | P | P | P | F | F | P | P | P | F | P | F | #44, #45, #50 |
| 9 | Activity history | F | P | P | F | P | P | P | P | P | P | F | #30, #46, #50 |
| 10 | Forecast | P | P | P | P | P | P | P | P | P | F | F | #49, #50 |
| 11 | Anomalies | P | P | P | P | P | P | P | P | F | P | F | #51, #50 |
| 12 | Recommendations | P | P | P | P | P | P | P | P | P | P | F | #50 |
| 13 | What-If | P | P | P | P | P | P | P | P | P | P | F | #50 |
| 14 | Monthly goal | P | P | P | P | P | P | P | P | P | P | F | #50 |
| 15 | Monthly report | P | P | P | P | P | P | P | P | P | F | F | #49, #50 |
| 16 | Emission factors | P | P | P | P | P | P | P | P | P | P | F | #50 |
| 17 | Notifications | P | P | P | P | P | P | P | P | F | P | F | #52, #50 |
| 18 | Profile | P | P | P | P | P | P | P | P | P | P | F | #53, #50 |
| – | Sidebar (on every signed-in page) | P | P | P | F | F | – | P | P | P | P | P | #48 |

**Totals:** 18 pages + the sidebar checked. Every input has a label and every button has readable text on
every page (axe found no `label`, `button-name`, `link-name` or `select-name` problems). Layout passes
everywhere except Activity history on a phone (already Issue #30).

## 4. Problems found

| Issue | Page(s) | Owner | Problem | How to see it |
|---|---|---|---|---|
| #30 | Activity history | Alfi | At 375 px the page scrolls sideways (page is 648 px wide): a hidden label in the "Actions" column escapes the table. Found in Task 03, not filed again. | Device toolbar, 375 px, open History. |
| #44 | Transport, Electricity, Food | Alfi | **No loading or error state.** If the factors or recent entries fail to load, the error is ignored: the estimate shows "0 kg" with no factor and "Recent entries" says "0 kg CO₂e in the last 30 days", as if all were fine. While loading, nothing says "Loading…". | Stop the server (or Offline), open Transport. |
| #45 | Transport, Electricity, Food | Alfi | **A wrong field is shown by colour only.** When the server rejects a value, the message is "Please check the highlighted values." and the field only gets a red border. People who can't see red can't tell which field is wrong. | Save a value the server rejects. |
| #46 | Activity history | Alfi | **No loading state.** While the list loads, the table is empty with no "Loading…" text, so it looks like there is no data. | Slow 4G, open History. |
| #47 | Dashboard | Anika | **Loading looks like "no data".** While loading, the cards say "No goal set yet" and "No data yet" next to "—", which is wrong for a user who has data. | Slow 4G, open Dashboard. |
| #48 | Sidebar ("This month vs goal") | Anika | **Errors are hidden.** The sidebar box ignores a failed `/dashboard` request and shows "0 kg CO₂e · no goal set", both while loading and after an error. | Offline, open any signed-in page. |
| #49 | Dashboard, AI insights, Forecast, Report | Anika | **Text contrast too low on lavender cards** (shared `Stat` / `Chip` with `tone="lav"` in `components/app/ui.jsx`): grey text on lavender is 4.49 : 1 and lavender text is 3.88 : 1; the minimum is 4.5 : 1. | axe, or compare the small grey text on lavender cards. |
| #50 | All pages | Anika | **Dark mode: the inactive language button is hard to read** (`LanguageSwitch` in `components/ui.jsx` uses a fixed `#5e6f66`): 3.12 : 1 on the dark background; minimum 4.5 : 1. | Profile → dark theme, look at the top bar's English / বাংলা switch. |
| #51 | Dashboard, Anomalies | Anika | **Chart categories told apart by colour only.** The stacked weekly bars (`WeeklyBars` in `components/app/charts.jsx`) separate transport / electricity / food only by colour. The legend helps, but a colour-blind user can't match segments to it. | Look at the weekly bar chart. |
| #52 | Notifications | Asma | **Unread shown by colour only.** An unread notification is marked by a red dot (hidden from screen readers) and a tinted background, with no text such as "New". | Open Notifications with unread items. |
| #53 | Profile | Asma | **Dark mode: inactive options in the Profile switches are hard to read** (`PillSwitch` uses the same fixed `#5e6f66`): 3.12 : 1. | Profile → dark theme, look at the theme / language switches. |

### Notes

- **Rajani's own pages:** Forecast (#49) and Anomalies (#51) fail only because of shared
  components owned by Anika. Fixing those shared components fixes these pages too, so no separate issue was filed.
- **What passed and why:** Dashboard changes use ▲ / ▼ with words; Goal shows a text chip ("on track" / "above");
  the Forecast chart uses dashed lines plus a legend; What-If shows "+" and "would add" for a worse choice;
  Anomalies spikes have an icon and a title. All empty states have a clear message and a next step.
- **Register server error** was tested separately: with a valid name, the page shows
  "Something went wrong on the server. Please try again." and stays on the form.
- **Limits of this run:** done in mock mode on one desktop browser (Edge) with simulated phone widths; a check on a
  real phone and with a screen reader is still useful later.
