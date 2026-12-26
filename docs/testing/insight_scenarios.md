# Spike test users (Asma, Task 05)

Three test users with 8 weeks of activities each, used to check that **spikes (anomalies)** and **notifications** appear for the right people, and only for them.

| User | Email | What happens in the latest week | Expected spike | Expected notifications |
|---|---|---|---|---|
| Steady Sadia | `steady.user@example.com` | Same habits as every other week | none | none ("You're all caught up.") |
| Electric Emon | `electricity.spike@example.com` | A heatwave week: 90 kWh instead of about 40 | electricity | 1: electricity spike |
| Foodie Farhan | `food.spike@example.com` | An Eid week: beef every day instead of once a week | food | 2: food spike + top tip (swap beef) |

Password for all three: `Test-only-123`. These are dummy test accounts, never real people.

## How to load them

1. Start the server: `cd server`, then `npm run dev`.
2. From the repo's top folder: `node docs/testing/load_insight_users.mjs`
   (another server: `node docs/testing/load_insight_users.mjs https://…/api`).
3. The script registers the 3 users (or logs in and deletes their old activities), adds the activities through the normal API, then reads `GET /api/insights` and `GET /api/notifications` and prints **PASS/FAIL** for each user.
4. Sign in on the site as any of them to see the pages.

Activities are dated backwards from the day you run it, so the "latest week" is always the 7 days ending today.

## The rule being tested

From `server/src/services/insights.js` (Alfi's Task 06):

> A category's **latest week** is a spike when it is **above the mean + 2 × standard deviation** of the user's **previous weeks**, and there are at least **4 previous weeks**.

Weeks are rolling 7-day blocks ending today. Notifications are built from spikes in the latest week, the monthly goal at 80% or more (or exceeded), and the #1 recommendation.

## What each user logs

All three share the same base week, so that only one thing changes:

| Activity | Every week (weeks 1–7 before the latest) | kg CO₂e per week |
|---|---|---|
| Bus, 2 trips a day | 10, 11, 10, 9, 10, 11, 10 km per trip (by week) | 14 trips × km × 0.015161 ≈ 1.91–2.33 |
| Rickshaw, 2 km a day | same every week | 0 (no fuel) |
| Electricity, 1 reading a week | 38, 42, 40, 41, 39, 40, 42 kWh (by week) | kWh × 0.62 ≈ 23.6–26.0 |
| Food, 1 meal a day | 7 vegetable meals (Farhan: 6 veg + 1 beef) | 7 × 0.5337 = 3.74 (Farhan: 6 × 0.5337 + 8.4384 = 11.64) |

Bus, rickshaw, vegetable meals and grid electricity have **no lower-emission alternative** in our factor list. So Sadia and Emon get no "top tip", and any notification they get must come from a spike.

### The latest week

| User | Change | Latest week |
|---|---|---|
| Sadia | none: 10 km bus trips, 40 kWh, 7 veg meals | transport 2.12, electricity 24.8, food 3.74 kg |
| Emon | **90 kWh** | electricity **90 × 0.62 = 55.8 kg** |
| Farhan | **7 beef meals** | food **7 × 8.4384 = 59.07 kg** |

## Worked check (by hand)

**Emon, electricity.** The previous 7 weeks are 38, 42, 40, 41, 39, 40, 42 kWh.
- Mean = 40.29 kWh = **24.98 kg**
- Standard deviation = 1.39 kWh = **0.86 kg**
- Threshold = 24.98 + 2 × 0.86 = **26.69 kg**
- The latest week is 55.8 kg, which is above 26.69 → **spike** ✅
- Sadia's latest week is 24.8 kg, which is not above 26.69 → no spike ✅

**Farhan, food.** Every previous week is 11.64 kg, so the standard deviation is 0 and the threshold is 11.64 kg. The latest week is 59.07 kg, which is above that → **spike** ✅. For Sadia and Emon, food is 3.74 kg every week, including the latest, and *equal* is not *above* → no spike ✅.

**Transport (everyone).** Mean 2.15 kg, std 0.14 kg, threshold 2.42 kg. The latest week is 2.12 kg → no spike ✅.

**Farhan's tip.** He had 10 beef meals in the last 30 days (7 this week plus 3 earlier weeks). Saving = 10 × (8.4384 − 0.5337) = **79.05 kg** → "Swap beef meals for vegetable or lentil meals" ✅

## Results

### Run 1: 26 Dec 2026

- **Server:** local `server/` on `http://localhost:5000`, code from `main` at `3d2639e`. It used a fresh temporary local MongoDB, not the team's Atlas database.
- **ML service:** not running. That only affects the forecast, which falls back to "last week"; spikes and notifications don't use it.
- **Run by:** Asma (with Claude Code). The script was run twice; the second run (users already existed) gave the same results.

| User | Spikes from `GET /api/insights` | Notifications from `GET /api/notifications` | Result |
|---|---|---|---|
| Steady Sadia | none | none | ✅ Pass |
| Electric Emon | electricity: observed 55.8 kg, usual 24.98 kg, std 0.86, threshold 26.69 kg | **Electricity spike this week**: "Electricity was 55.8 kg CO2e this week vs your usual 25.0 kg (2.2× your weekly average)." | ✅ Pass |
| Foodie Farhan | food: observed 59.07 kg, usual 11.64 kg, std 0, threshold 11.64 kg | **Food spike this week**: "Food was 59.1 kg CO2e this week vs your usual 11.6 kg (5.1× your weekly average), mostly from beef meals."<br>**Top tip**: "Swap beef meals for vegetable or lentil meals. You had 10.0 beef meals in the last 30 days; vegetable or lentil meals instead would save about 79.1 kg CO2e." | ✅ Pass |

**3 / 3 passed.** The users with spikes get the right notifications, and the steady user gets none.

### Pages

- **Notifications page:** shows the items above for Emon and Farhan, and "You're all caught up." for Sadia.
- **Anomalies page:** still the preview with sample figures. Connecting it is Rajani's Task 05, so the spikes were checked through `GET /api/insights` (the API that page will read). Re-check the page with these users once Rajani's task is merged.

## Notes

- **No goal was set** for these users, so no goal notification was expected. A goal at 80% or more would add a "goal" notification; that path is covered by the API itself (`server/src/services/insights.js`).
- **A heavy week that is "normal" for you isn't a spike.** A user who always logs 60 kg of electricity never gets an electricity alert: the rule compares you with *yourself*.
- **The notification sentences come from the server in English.** In Bangla mode the page translates the titles, but the explanation sentence stays in English.
