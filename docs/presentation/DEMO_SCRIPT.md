# coTrack AI: 5-minute demo script

A live demo on the deployed site, **https://co-track-ai.vercel.app**, using a demo account prepared the day before. Each step lists what to click, what the audience should see, and one line to say.

## The day before: prepare the demo account

1. On the live site, click **Create account** and use a fresh email and password that only the presenter knows. Don't write the password in this repo.
2. Go through the setup (**Profile → Goal**). Choose a division and household size, then set a goal of **20 % less than last month**.
3. Open **Profile** and click **Restore demo data**. It adds 147 sample activities over the last 2 months, which takes about 10 seconds.
4. Open **Recommendations** and mark **one** tip as done, so "Saved so far" is above 0 kg.
5. Check every page once: Dashboard, AI insights, Forecast, Anomalies, Recommendations, What-If and Monthly report all show numbers.

> **Spike alerts:** the demo weeks repeat exactly, so the spike rule can flag even a small increase ("1.0× your weekly average"). If you see one, say: *"The rule compares this week with the user's own average; on real data the weeks vary, so only big jumps are flagged."*

## 5 minutes before: wake the servers

The free Render servers sleep after about 15 minutes without visitors, and waking one takes up to a minute.

- Open https://cotrack-ai-server-sg.onrender.com/api/health. It should show `"db":"connected"`.
- Open https://cotrack-ai-ml.onrender.com/health. It should show `"model_loaded":true`.
- Sign in to the demo account, and set the browser zoom to 100 % (or 110 % for a projector).

**Backup:** keep the screen recording and the screenshots (see `SCREENSHOTS.md`) on the laptop in case the internet fails.

## The demo (about 5 minutes)

| Time | Who | Where | Do | Say |
|---|---|---|---|---|
| 0:00 | Anika | **Landing page** | Scroll from the top to the "Screens" grid. | "coTrack AI is a personal carbon tracker made for Bangladesh. You log daily transport, electricity and food, and it shows your footprint in kg CO₂e." |
| 0:30 | Anika | **Create account** (a second, new account) | Create an account, then show the "Step 1 of 2" banner on Profile and "Step 2 of 2" on Goal. | "A new user is guided through a two-step setup: profile, then a monthly reduction goal." |
| 1:00 | Alfi | **Transport** (demo account) | Log 10 km by car, one trip. | "The server multiplies the amount by a Bangladesh emission factor: 10 km × 0.153 kg per km = 1.53 kg CO₂e." |
| 1:20 | Alfi | **Food** | Log 2 beef meals. | "Beef is the biggest food factor, about 8.44 kg per meal, from a global average with Bangladesh portion sizes." |
| 1:40 | Anika | **Dashboard** | Point to the 4 stat cards, the goal bar, the striped and dotted weekly chart, and "Saved so far". | "The dashboard shows this month's total against the goal, the category breakdown and the weekly trend. The chart uses patterns as well as colours, so it works for colour-blind users." |
| 2:20 | Anika | **AI insights** | Show the 4 cards: forecast, spikes, top contributors, best actions. | "One page summarises the AI: next week's forecast, any spike, what causes most of my footprint, and what to change first." |
| 2:50 | Alfi | **Forecast** | Point to the model's number and the baseline. | "A Random Forest we trained ourselves predicts next week. We compare it with a simple guess, 'same as last week'. On our synthetic data the two are tied, and we report that honestly." |
| 3:20 | Rajani | **Anomalies** and **Recommendations** | Open a spike explanation, then the ranked tips with their sum. | "Spikes and tips are clear rules, so the user can see exactly why: for example, a car-to-bus swap saves 20 km × (0.153 − 0.015) = 2.76 kg." |
| 3:50 | Rajani | **What-If** | Pick the car trip and choose bus. | "What-If shows before and after without changing the real record." |
| 4:10 | Rajani | **Recommendations → Dashboard** | Mark a tip as done, then show "Saved so far" go up. | "Completed actions are tracked and the remaining tips re-rank." |
| 4:30 | Asma | **Monthly report** | Click **Download PDF**. | "The monthly report is one A4 page: totals, goal, trend, spikes, forecast and the top tips." |
| 4:45 | Asma | **Top bar** | Switch to **বাংলা**, then to Night mode, then back. | "The whole app works in Bangla and in dark mode." |
| 5:00 | Anika | — | Close. | "Built in 8 weeks by four beginners: React on Vercel, Express and MongoDB Atlas, and a Python ML service on Render. Thank you, we're happy to take questions." |

## If something goes wrong

| Problem | What to do |
|---|---|
| A page shows "Loading…" for a long time | A server is waking up. Talk about the next point and refresh after 30 seconds. |
| The forecast says "Simple estimate" | The ML service is asleep or needs 4 weeks of data. Say: "When the model can't answer, the app falls back to the baseline instead of failing." |
| You're signed out | Sign in again. Sessions last 7 days. |
| No internet | Switch to the screen recording, then the screenshots. |

## Rehearsal checklist

- [ ] The demo account is prepared and every page shows numbers
- [ ] Run through once with a timer: under 5 minutes 30 seconds
- [ ] Each person says their lines without reading
- [ ] The backup recording plays on the presentation laptop
