# coTrack AI: the forecast model

**In one sentence:** a random forest predicts how much a user's total carbon footprint will **change** next week, using their last four weeks; on our synthetic test weeks it ties the simple "same as last week" baseline (MAE 1.325 kg vs 1.328 kg).

This page covers the data, features, split, baseline, metrics and limitations. The numbers come from `ml-service/train.py` (re-run on 27 Dec 2026 with the same result as `docs/ml/model_results.md`). The API is in `docs/API.md` (section 13).

| | |
|---|---|
| **Code** | `ml-service/features.py` (features), `ml-service/train.py` (training + test), `ml-service/main.py` (FastAPI service) |
| **Library** | scikit-learn `RandomForestRegressor`, pandas, joblib, FastAPI (versions pinned in `ml-service/requirements.txt`) |
| **Model file** | `ml-service/model/forecast_model.joblib`, made by `python train.py` (not in git; Render runs it during each build) |
| **Version** | `rf-delta-1.0+<first 8 characters of the dataset file's SHA-256>` |
| **Used by** | `GET /api/insights`, `GET /api/dashboard` and the monthly report, through `server/src/services/mlClient.js` |

Only the **weekly forecast** uses machine learning. Spikes and tips are simple rules (section 8), as the team playbook decided, because rules are easier to test and explain.

---

## 1. The question

> Given a user's weekly CO₂e totals so far, how many kg will next week be?

The answer is shown on the Dashboard and the AI Insights page as "next week's forecast", next to the baseline.

## 2. Data

We have no year of real user data, so the model trains on a **synthetic dataset**: `ml-service/data/synthetic_weekly.csv`, made by Anika's `ml-service/data/make_synthetic_data.py` (PR #18, regenerated with the Task 02 factors in PR #24). The script uses a fixed random seed; regenerating it today gives a byte-identical file.

| | |
|---|---|
| Rows | 520 = 10 pretend users × 52 weeks (weeks starting Monday 6 Jan 2025 to 29 Dec 2025) |
| Columns | `user_id`, `week_start`, `transport_kg`, `electricity_kg`, `food_kg`, `total_kg`, `household_size` |
| Users | 10 personalities: car commuter, bus + rickshaw student, big family, motorbike rider, metro office worker, CNG user, vegetarian household, AC-heavy flat, cyclist student, mixed family |
| How a week is made | Each personality has weekly km per travel mode, home kWh and meals. kg CO₂e = quantity × the team's Bangladesh factors (`docs/data/emission_factors_bd.json`). Home electricity is divided by household size. |
| Real-life effects | Electricity +40% from April to September (fans and AC); 6 extra beef meals in the Eid-ul-Adha week (2 Jun 2025); every quantity moves randomly by up to ±10% each week |
| Weekly totals | 21.4 to 151.6 kg, average 52.1 kg (transport 6.5, electricity 15.0, food 30.7 on average) |

| User | Household | Average week (kg) | Lowest | Highest |
|---|---|---|---|---|
| 1 car commuter | 4 | 79.9 | 70.5 | 133.0 |
| 2 bus + rickshaw student | 5 | 30.6 | 26.8 | 79.8 |
| 3 big family | 8 | 47.2 | 41.2 | 102.4 |
| 4 motorbike rider | 3 | 59.4 | 53.9 | 105.6 |
| 5 metro office worker | 2 | 48.3 | 42.0 | 100.8 |
| 6 CNG user | 4 | 53.8 | 48.7 | 102.2 |
| 7 vegetarian household | 4 | 24.9 | 21.4 | 74.7 |
| 8 AC-heavy flat | 3 | 97.6 | 87.2 | 151.6 |
| 9 cyclist student | 5 | 27.6 | 24.7 | 77.1 |
| 10 mixed family | 6 | 52.0 | 46.0 | 102.7 |

(Every user's highest week is the Eid week.)

## 3. Features

To forecast week *t*, the model only looks at the **4 weeks before it** (`ml-service/features.py`, shared by training and the API so both build exactly the same inputs):

| Feature | Meaning |
|---|---|
| `lag1_total` … `lag4_total` | Total kg 1, 2, 3 and 4 weeks before |
| `lag1_transport`, `lag1_electricity`, `lag1_food` | Last week's total per category |
| `week_of_year` | ISO week number of the week being forecast (meant for seasons such as summer and Eid) |

Each user's first 4 weeks only provide history, so the 520 rows give **480 examples** (48 per user).

## 4. Target and model

- **Target:** the *change* from last week: `next week's total − lag1_total`. The forecast is `lag1_total + predicted change`, never below 0.
- **Why the change and not the total?** A random forest can only predict values between those it saw in training (here about 21–152 kg a week). A real household that logs its whole electricity bill can easily be above that. Predicting the change lets the forecast follow such a user instead of getting stuck at the top of the training range.
- **Model:** `RandomForestRegressor(n_estimators=300, min_samples_leaf=5, random_state=42)`. These settings were fixed before looking at the test weeks and were **not tuned** on them.
- **Why a random forest?** It handles a mix of features without scaling, copes with non-linear effects (summer, Eid), is hard to over-fit with a leaf size of 5, and its feature importances can be explained. A linear regression can't learn "Eid week = food jumps"; a neural network needs far more than 480 examples.

## 5. Split: by time, no shuffling

Forecasting means predicting the **future from the past**, so the test weeks must come **after** every training week. Shuffling would let the model "see" weeks from November while learning, which is impossible in real life and would make the result look better than it is.

| Part | Examples | Forecast weeks |
|---|---|---|
| Train | 380 (80% of the weeks) | 3 Feb 2025 – 20 Oct 2025 |
| Test | 100 (last 20%: 10 weeks × 10 users) | 27 Oct 2025 – 29 Dec 2025 |

`train.py` checks this with `assert train.max() < test.min()` ("time split leaked" otherwise).

## 6. Baseline

**Next week = last week's total.** It's the simplest honest forecast, and the one to beat. The API also uses it when the model can't run (fewer than 4 weeks) and the server uses it when the ML service can't be reached.

## 7. Results on the 100 test weeks

| | MAE (kg) | RMSE (kg) | R² |
|---|---|---|---|
| Random forest (`rf-delta-1.0+aa417145`) | **1.325** | **1.705** | **0.9932** |
| Baseline: last week's total | 1.328 | 1.755 | 0.9928 |

- **MAE** (mean absolute error): the average miss, in kg CO₂e per week. Both miss by about 1.3 kg on weeks of about 50 kg.
- **RMSE** (root mean squared error): like MAE, but big misses count more. The model's RMSE is 0.05 kg lower, so it makes slightly fewer big misses.
- **R²**: the share of the week-to-week variation the forecast explains (1 = perfect). Both are above 0.99 because the users' weeks are very regular.
- The model is closer than the baseline in **50 of the 100** test weeks.

**What it means:** the model and the baseline are **practically tied** (MAE difference 0.003 kg, 0.2%). On this data, last week is already an excellent guess, because each pretend user keeps the same habits all year with only ±10% noise. The pipeline works end to end: features, a leak-free split, training, an honest comparison and serving. But this result does **not** show the model is better than the baseline, and it says nothing about accuracy for real people.

**Feature importance** (how much each feature helped the forest): `lag1_food` 0.56, `week_of_year` 0.38, `lag2_total` 0.02, `lag1_electricity` 0.01, `lag1_total` 0.01, `lag1_transport` 0.01, `lag3_total` 0.01, `lag4_total` 0.00. Food and the week number matter most because the biggest changes in the data are the Eid beef week and the week after it, when food drops back.

After the test, the same settings are **refit on all 480 examples** and saved; that is the model the API uses.

## 8. How it runs in the app

1. The server adds up the user's emission records into **7-day weeks ending today** (up to 104 weeks, 0 kg for empty weeks) and sends them to `POST /forecast`.
2. The ML service builds the features from the last 4 weeks and answers `predicted_kg`, `baseline_kg` and `model_version`. With fewer than 4 weeks it answers the baseline (`baseline-last-week`).
3. If the service isn't configured, takes longer than 8 seconds (Render's free plan sleeps after 15 minutes) or answers an error, the server uses last week's total itself (`fallback: true`, `reason` `ML_NOT_CONFIGURED`, `ML_TIMEOUT` or `ML_ERROR`). **The app never breaks because of the ML service.**
4. The server saves the forecast in `forecasts` (one per user per week) with a hash of the weekly totals, and reuses it until the totals change. A fallback is retried after a minute.
5. Inputs are checked: weeks must be 7 days apart, 1–104 weeks, each category 0–2000 kg (`422` otherwise). The 2000 kg cap is above anything the server's activity limits allow in a week (Task 07).

On Render the model is trained during the build (`pip install -r requirements.txt && python train.py`), so the deployed model is always the one these numbers describe.

### The rules next to the model (not machine learning)

| Insight | Rule | Code |
|---|---|---|
| **Spike** | A category's latest week is above the highest of **mean + 2 × standard deviation, 1.2 × mean and mean + 1 kg** of the user's earlier weeks, with at least 4 earlier weeks | `server/src/services/insights.js` (`spikeThreshold`, `detectSpikes`) |
| **Tip** | For each activity with a lower-factor option in the same unit: saving = amount in the last 30 days × (old factor − new factor); keep the biggest saving per activity; rank by saving | `insights.js` (`recommendationCandidates`) |
| **What-If** | after = amount × the other option's factor; saving = before − after | `server/src/services/simulations.js` |

## 9. Honest limitations

1. **Synthetic data.** The results show that the method works, not how accurate it is for real users. The team says exactly that in the report and the viva (playbook "honesty rule").
2. **The baseline is very strong on this data**, so beating it by a lot isn't expected. We report the tie as it came out instead of tuning until the model wins.
3. **One year only.** The test weeks (late October to December) have week numbers the model never saw in training, so `week_of_year` can't teach it anything about them; a second year of data would be needed for real seasonal learning.
4. **Ten invented users.** Real behaviour (travel, guests, holidays, power cuts, a missed week of logging) is messier than 10 personalities with ±10% noise.
5. **Different scale from the app.** The dataset divides home electricity by household size; the app stores the whole household's kWh. Real totals can be several times higher than the training range. Predicting the change keeps the forecast sensible, but the model has never seen such users.
6. **Needs 4 weeks.** New users get the baseline until they have logged 4 weeks.
7. **The spike rule needs a real rise (fixed).** With identical weeks the standard deviation is 0, so the old rule (mean + 2 × std only) called *any* increase a spike, even 5%. The rule now also needs more than 20% and more than 1 kg above the average. On the synthetic data this removed 31 of 75 spikes, all ordinary ±10% noise (1.06–1.14× the average), and kept every Eid and summer-electricity spike. The trade-off: a rise under 20% or under 1 kg is no longer flagged, even in a very steady household.
8. **The version suffix depends on line endings.** It is a hash of the CSV file: a Windows checkout (CRLF) gives `aa417145`, GitHub and Render (LF) give `b59c434c`. It is the same data and the same model, with the same metrics.
9. **Factors are partly provisional.** The food factors and metro are provisional (see `docs/emission_factors_bd.md`), and they feed both the dataset and the app.

## 10. Re-create the numbers

```powershell
cd ml-service
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt -r requirements-dev.txt
.\.venv\Scripts\python.exe train.py                   # prints the table above and saves the model
.\.venv\Scripts\python.exe -m pytest                  # 26 tests: features, split, API, fallback, limits
.\.venv\Scripts\python.exe train.py --write-results   # also rewrites docs/ml/model_results.md
```
