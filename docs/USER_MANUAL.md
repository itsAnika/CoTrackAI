# coTrack AI user manual

coTrack AI helps you see how much carbon (CO₂e) your daily life in Bangladesh produces, from your trips, your electricity and your meals, and how to cut it. This manual walks you through every part of the app, step by step.

**Open the app:** https://co-track-ai.vercel.app

> **First visit of the day?** The server is on a free plan and goes to sleep when nobody uses it. The first page can take up to a minute to load. After that everything is fast.

## Contents
1. [Getting started](#1-getting-started)
2. [Your profile](#2-your-profile)
3. [Your monthly goal](#3-your-monthly-goal)
4. [Logging activities](#4-logging-activities)
5. [Activity history: edit or delete](#5-activity-history-edit-or-delete)
6. [The Dashboard](#6-the-dashboard)
7. [AI insights, Forecast, Anomalies and Recommendations](#7-ai-insights-forecast-anomalies-and-recommendations)
8. [What-If simulator](#8-what-if-simulator)
9. [Notifications](#9-notifications)
10. [Monthly report (PDF)](#10-monthly-report-pdf)
11. [Emission factors](#11-emission-factors)
12. [Bangla and dark mode](#12-bangla-and-dark-mode)
13. [Problems and answers](#13-problems-and-answers)

---

## 1. Getting started

### Create an account
1. Open the app and click **Get started**.
2. Enter your **Name**, **Email** and a **Password**.
3. Click **Create account**.

![screenshot](images/manual/01-create-account.png)

The app now starts a short **first-time setup** of 2 steps:
- **Step 1 of 2, Tell us about you:** fill in your profile (see [section 2](#2-your-profile)), click **Save profile**, then **Continue to goal**.
- **Step 2 of 2, Set your monthly goal:** pick a goal (see [section 3](#3-your-monthly-goal)), click **Save goal**, then **Go to my Dashboard**.

You can click **Skip for now** to go straight to the Dashboard and do this later.

![screenshot](images/manual/02-setup-banner.png)

### Sign in and sign out
- **Sign in:** open the app, click **Sign in**, enter your email and password, click **Sign in**.
- **Sign out:** click **Sign out** at the bottom of the left menu.
- If you type a wrong password you'll see **"Incorrect email or password."** After too many wrong tries, wait a few minutes.
- **Forgot your password?** Ask the app admin (the coTrack AI team) to reset it.

### Finding your way
The **left menu** has every page, in 4 groups:

| Group | Pages |
|---|---|
| Overview | Dashboard, AI insights |
| Track | Transport, Electricity, Food, Activity history |
| AI intelligence | Forecast, Anomalies, Recommendations, What-If simulator |
| Plan & account | Monthly goal, Monthly report, Emission factors, Notifications, Profile |

The **top bar** has the night mode button (moon), the **English / বাংলা** switch and your initial.

---

## 2. Your profile

**Menu → Profile.** Your profile helps the app personalise your results.

1. **Full name:** your name.
2. **Division:** where you live, for example Dhaka or Chattogram.
3. **Household size:** how many people share your electricity bill.
4. **Main transport modes:** tap every mode you usually use (Walk, Rickshaw, CNG auto, Bus, Metro, Motorbike, Car).
5. Click **Save profile**. You'll see **"Profile saved."**

![screenshot](images/manual/03-profile.png)

Under **Preferences** you can also change the language and Day/Night colours (see [section 12](#12-bangla-and-dark-mode)).

### Restore demo data
**Restore demo data → Reset** fills your account with about 2 months of sample activities, so you can explore every page without typing anything.

> ⚠️ It **replaces all your own activities**, and you can't undo it. The app asks you to confirm first. On the live site it can take up to 2 minutes while the button says "Saving…". Wait for **"Demo data restored: … sample activities added."**

---

## 3. Your monthly goal

**Menu → Monthly goal.** Pick one of 2 kinds of goal:

| Goal type | What it means | Example |
|---|---|---|
| **Cut by %** | Produce less than last month, by a percentage. **10–20 % is a realistic first goal.** | Last month 236 kg, cut 15 % → this month's target is **201 kg** |
| **Monthly kg limit** | A fixed maximum for this month | At most **150 kg** CO₂e |

1. Click **Cut by %** or **Monthly kg limit**.
2. Enter the number.
3. Click **Save goal**. You'll see **"Goal saved."** Next time the button says **Update goal**.

![screenshot](images/manual/04-goal.png)

**Progress this month** shows how much of the target you have used. A **Cut by %** goal needs last month's data. In your first month the app tells you to set a **kg limit** instead.

---

## 4. Logging activities

Every entry is turned into kg of CO₂e with one simple rule:

> **kg CO₂e = amount × emission factor**

The factor is the CO₂e of one unit: 1 km, 1 kWh or 1 meal. The form shows the factor and the **Estimated emissions** before you save.

### Transport (Menu → Transport)
1. Pick the **Transport mode**: Walk, Rickshaw, CNG auto, Bus, Metro, Motorbike or Car.
2. Enter the **Distance per trip (km)** and the **Trips per day** (1 to 20).
3. Choose the **Date** (today or earlier, not in the future).
4. Click **Save**. You'll see **"Saved. Your totals are updated."**

*Example:* bus, 12 km, 2 trips → 12 × 2 × 0.015 = **0.36 kg CO₂e**.

![screenshot](images/manual/05-transport.png)

### Electricity (Menu → Electricity)
Choose one of 2 ways:
- **Meter reading (kWh):** enter the **Units used (kWh)** since your last entry.
- **From my bill:** enter the **Bill amount (৳)** and the **Rate per kWh (৳)** from your bill. The app works out the kWh for you.

You can also add **AC hours per day** and **Fan hours per day**. They're optional, but they help explain changes later. Then click **Save**.

*Example:* 150 kWh × 0.62 = **93 kg CO₂e**.

![screenshot](images/manual/06-electricity.png)

### Food (Menu → Food)
1. Pick the **Meal category**: Beef, Chicken, Fish or Vegetarian.
2. Enter the **Number of meals** (1 to 10).
3. Click **Save**.

*Example:* 2 beef meals × 8.44 = **16.9 kg CO₂e**. The same 2 meals vegetarian: 2 × 0.53 = **1.1 kg**.

![screenshot](images/manual/07-food.png)

**Recent entries** under each form shows what you logged on that page. If a number is wrong or too big, the field turns red and a short message tells you what to enter, for example **"Enter 20 or less."**

---

## 5. Activity history: edit or delete

**Menu → Activity history** lists everything you logged.

- **All / Transport / Electricity / Food** shows one category only.
- **Daily** lists every entry. **Monthly** shows totals per month and category.
- **Edit** opens the entry. Change it and click **Save changes**, and the kg is recalculated.
- **Delete** asks *"Delete this entry? Your totals will be recalculated."* Click **OK** to delete it.

![screenshot](images/manual/08-history.png)

---

## 6. The Dashboard

**Menu → Dashboard** is your month at a glance.

| Card | What it shows |
|---|---|
| **This month** | Your total kg CO₂e this month, and the % change vs last month |
| **Monthly target** | Your goal for this month |
| **Next week forecast** | What the AI expects for next week, with last week's total for comparison |
| **Top emission category** | Which of transport, electricity or food is biggest this month |
| **Saved so far** | kg saved by tips you marked as done (see [section 7](#recommendations)) |
| **Weekly trend** | A bar chart of the last 8 weeks, split by category |
| **Category breakdown** | A ring chart of this month by category |
| **Target comparison** | How much of your target you've used; **Above target** means over the goal |
| **Recent activity** | Your latest entries; **View all** opens Activity history |
| **AI insights** | Spikes, your top source and the best next action; **Open insight panel** shows more |

The small **This month vs goal** box at the bottom of the left menu follows your goal on every page.

A brand-new account shows **Start tracking** with buttons to Transport, Electricity and Food.

![screenshot](images/manual/09-dashboard.png)

---

## 7. AI insights, Forecast, Anomalies and Recommendations

### AI insights (Menu → AI insights)
One page with next week's forecast, anomaly alerts, your top contributors this month and the best next actions. Click **Details** or **View all** to open the full page for each.

![screenshot](images/manual/10-insights.png)

### Forecast (Menu → Forecast)
- Shows your **predicted total for next week** next to a simple **baseline**: last week's total.
- The chart shows your recent weeks (**Actual**) and next week's **Forecast** as a dashed line.
- The AI model needs **at least 4 weeks** of data. Until then, the forecast is simply last week's total.
- **How good is the forecast?** explains the accuracy (MAE) honestly. The model was trained on made-up (synthetic) data, so for now it is about as good as "same as last week".

![screenshot](images/manual/11-forecast.png)

### Anomalies (Menu → Anomalies)
An anomaly, or **spike**, is a week where one category jumps far above your normal.

- The app takes your earlier weeks (at least 4) and works out your **average** and how much it usually varies (the **spread**).
- This week is a spike when it is **above average + 2 × spread**.
- *Example:* your electricity is usually 14–16 kg a week. A week of 38 kg is flagged as **"Electricity spiked this week"**, with the biggest source.
- Spike detection needs **5 weeks** of data: 4 earlier weeks plus this one.
- **See actions that help** opens Recommendations, and **View records** opens Activity history.

![screenshot](images/manual/12-anomalies.png)

### Recommendations
**Menu → Recommendations** suggests lower-emission choices, ranked by how much CO₂e they would save, using your last 30 days.

- *Example:* "Swap beef meals for vegetable or lentil meals: saves about 15.8 kg CO₂e."
- Each tip shows its maths: **amount × (old factor − new factor)**.
- When you've done a tip, click **Mark as completed**. The saving is added to **Saved so far** on the Dashboard.

![screenshot](images/manual/13-recommendations.png)

---

## 8. What-If simulator

**Menu → What-If simulator.** Try a different choice and see the difference **without changing anything you logged**.

1. **Your activity:** pick one of your logged trips or meals.
2. **Instead, travel by** or **Instead, eat:** pick the alternative, for example Bus instead of Car.
3. Click **Compare**.

**Before vs After** shows both results and **You would avoid … kg CO₂e**. Your real activities and totals stay exactly as they were. Electricity has only one factor (the national grid), so it has nothing to compare against.

![screenshot](images/manual/14-what-if.png)

---

## 9. Notifications

**Menu → Notifications** collects important alerts in one place:
- **Spikes:** e.g. "Electricity spike this week"
- **Goal alerts:** "You've used 80% of your monthly goal" or "Monthly goal exceeded"
- **The best new tip** from Recommendations

Unread alerts have a red dot and a **New** label. Click **Open** to go to the related page, or **Mark all as read**. With nothing new you'll see **"You're all caught up."**

![screenshot](images/manual/15-notifications.png)

---

## 10. Monthly report (PDF)

**Menu → Monthly report** gives a one-page summary of a month: total emissions, the target, the forecast, anomalies, the category breakdown, the weekly trend, top contributors and top recommendations.

1. Choose the **Month** at the top.
2. Click **Download PDF**. The print window opens.
3. Choose **Save as PDF** and paper size **A4**, then click **Save**.

The PDF is always a clean single page in light colours, even if you use night mode.

![screenshot](images/manual/16-report.png)

---

## 11. Emission factors

**Menu → Emission factors** lists all 13 factors the app uses, with their value, unit, country, year and source. Use **Search factors** to find one.

Rows with an **Estimate** badge are provisional: no verified Bangladesh figure exists yet, so the value is borrowed or scaled from another source. Why rickshaws and walking are **0** is explained in [Emission factors & data](report/EMISSION_FACTORS_AND_DATA.md).

![screenshot](images/manual/17-factors.png)

---

## 12. Bangla and dark mode

- **Bangla:** click **বাংলা** in the top bar, or **Profile → Preferences → Language**. Every screen switches; the brand name stays "coTrack AI". Click **English** to switch back.
- **Night mode:** click the **moon** in the top bar, or **Profile → Preferences → Appearance → Night**. Click **Day** to switch back.

The app remembers both choices next time you open it on the same browser.

![screenshot](images/manual/18-bangla-dark.png)

---

## 13. Problems and answers

| Problem | What to do |
|---|---|
| The first page is very slow or says the server can't be reached | The free server is waking up. Wait a minute and reload. |
| "Incorrect email or password." | Check both. With **Caps Lock** on, the password is wrong. |
| "An account with this email already exists." | Use **Sign in** instead of Create account. |
| "Your session has ended. Please sign in again." | You were signed out (for example after 7 days). Sign in again. |
| "The date cannot be in the future." | Choose today or an earlier date. |
| A **Cut by %** goal isn't possible | You have no data for last month yet. Set a **Monthly kg limit** instead. |
| The forecast says "simple estimate" | You have fewer than 4 weeks of data, or the AI service is waking up. Keep logging, or reload in a minute. |
| No spikes are ever shown | Spike detection needs 5 weeks of data. |
| Restore demo data stays on "Saving…" | On the live site it can take up to 2 minutes. Don't click again; just wait. |
