# Emission factors & data

*Section of the coTrack AI final report. Author: Asma. The full factor research and every source check are in [`docs/emission_factors_bd.md`](../emission_factors_bd.md).*

## 1. How a footprint is calculated

coTrack AI turns every logged activity into kilograms of CO₂-equivalent (kg CO₂e) with one formula:

> **kg CO₂e = quantity × emission factor**

| Category | Quantity | Unit of the factor | Example |
|---|---|---|---|
| Transport | distance per trip × trips | kg per km | Bus, 12 km × 2 trips × 0.015161 = **0.3639 kg** |
| Electricity | kWh used (typed in, or bill amount ÷ rate per kWh) | kg per kWh | 150 kWh × 0.62 = **93 kg** |
| Food | number of meals | kg per meal | 2 beef meals × 8.4384 = **16.88 kg** |

The units of the quantity and the factor must match. The server checks this, and it stores each result with the exact factor version used, so old results can always be explained. The same formula is used for recommendations (saving = quantity × (old factor − new factor)) and for the What-If simulator.

## 2. The factors and their sources

The app uses 13 factors. They are stored in the database with a version number, a source, a year and an `estimate` flag. All of them come from one file, `server/src/data/emissionFactors.js`, so the server, the fake (mock) API and the ML service all use the same numbers. A check script (`node scripts/task02/factorData.js --check`) confirms the copies match: **13 factors, 8 verified, 5 provisional, 0 without a source** (checked 27 Dec 2026).

| Activity | Factor | Unit | Status | Source |
|---|---|---|---|---|
| Walk, Cycle, Rickshaw | 0 | per km | verified | Method rule: no fuel burned |
| Bus | 0.015161 | per passenger-km | verified | India GHG Program, road transport paper (2015) |
| CNG auto-rickshaw | 0.10768 | per vehicle-km | verified | India GHG Program (2015) |
| Motorbike | 0.0319 | per vehicle-km | verified | India GHG Program (2015), <125 cc + 10 % uplift |
| Car | 0.153 | per vehicle-km | verified | India GHG Program (2015), petrol car + 8 % uplift |
| Metro (Dhaka MRT) | 0.1003 | per passenger-km | **estimate** | UK GHG conversion factors 2026, scaled to the Bangladesh grid |
| Grid electricity | 0.62 | per kWh | verified | Bangladesh Department of Environment, grid emission factor (FY2021-22, letter of 2025) |
| Vegetarian meal | 0.5337 | per meal | **estimate** | Poore & Nemecek (2018) via Our World in Data, with Bangladesh portions |
| Fish meal | 1.5704 | per meal | **estimate** | Poore & Nemecek (2018), Bangladesh portions |
| Chicken meal | 1.2696 | per meal | **estimate** | Poore & Nemecek (2018), Bangladesh portions |
| Beef meal | 8.4384 | per meal | **estimate** | Poore & Nemecek (2018), Bangladesh portions |

**Why these sources?**
- **Electricity** uses the official Bangladesh government value. It is the only factor measured for Bangladesh itself, and electricity is often a user's largest category.
- **Transport** uses Indian values as the closest regional match. No official per-km factors for Bangladesh were found. Indian buses, CNG three-wheelers and small motorbikes are much closer to Dhaka traffic than UK or global averages. For example, a UK local bus emits about 6.7 times more per passenger, because it carries far fewer people.
- **Food** uses the largest global food study (Poore & Nemecek, 2018), which gives kg CO₂e per **kg of food**. We turned this into **per meal** values using portion sizes from the *National Dietary Guidelines for Bangladesh 2025*. Every meal has 90 g rice and 150 g vegetables, plus 80 g fish, chicken or beef, or 30 g dal for a vegetarian meal.
- **Metro** has no published energy figure for Dhaka MRT. We took the UK light-rail factor and scaled it by how much more CO₂ the Bangladesh grid produces per kWh than the UK grid: 0.02093 × (0.62 ÷ 0.12943) = **0.1003**.

**What "Estimate" means:** the inputs are real, but the factor also depends on our own assumptions, such as the portion sizes or the metro scaling. The app shows these rows with an **Estimate** badge on the Emission factors page.

## 3. Assumptions

1. **A rickshaw has zero direct emissions.** A pedal rickshaw, like walking or cycling, burns no fuel, so riding it emits no CO₂ at the point of use. The app counts *direct* emissions only, the CO₂ from fuel or electricity used for the activity. Making the rickshaw, or the food the rider eats, is not counted for any activity. Battery (electric) rickshaws are not in the app; they would need an electricity-based factor like the metro's.
2. **Per passenger or per vehicle.** Bus and metro are shared, so their factors are per passenger. CNG, motorbike and car are **per vehicle**: if 3 friends share a CNG, the person who logs the trip counts the whole trip.
3. **CO₂ for energy, CO₂e for food.** The grid and transport sources give CO₂ only, while the food values include methane and other gases (CO₂e). For food, methane matters a lot, so CO₂e is the right measure. All totals are labelled kg CO₂e; energy results are therefore slightly low.
4. **Electricity losses are not included.** 0.62 kg per kWh is the national generation factor; power lost in the wires is not added.
5. **Farmed fish and beef-herd beef.** Most fish eaten in Bangladesh is farmed. Beef uses the beef-herd value (99.48 kg CO₂e per kg). Dairy-herd beef would give a beef meal of about 3.1 kg instead of 8.4 kg, so the factor stays an estimate.
6. **Bill entries use the user's own rate.** When electricity is entered from a bill, kWh = bill amount ÷ rate per kWh, both read from the user's bill.

## 4. The synthetic training data

The forecast model needs many weeks of history, and the app has no year of real user data yet. So the model is trained on a **made-up (synthetic) dataset**, `ml-service/data/synthetic_weekly.csv`:

- **10 pretend users × 52 weeks of 2025 = 520 weekly rows.** Each user has a personality: a car commuter, a bus + rickshaw student, a big family, a motorbike rider, a metro office worker, a CNG user, a vegetarian household, an AC-heavy flat, a cyclist student and a mixed family.
- **The emissions use the same Bangladesh factors** as the app (quantity × factor).
- **Bangladesh seasons and events are built in.** Electricity is 40 % higher from April to September (fans and AC), and the Eid-ul-Adha week (2 June 2025) adds 6 extra beef meals.
- **Every quantity varies randomly by up to ±10 % a week**, with a fixed random seed, so the same file is made every time.

## 5. Limits of the data

- **The synthetic data does not represent real users.** The habits are invented and only roughly match typical Bangladeshi households. Each pretend user keeps the same habits all year, apart from the hot months, Eid and the random variation.
- **So the model results show that the method works, not how accurate it is for real people.** On the test weeks, the Random Forest had an MAE of 1.325 kg a week against 1.328 kg for the simple baseline (next week = last week), practically a tie. On data this regular, last week is already a very good guess ([`docs/ml/model_results.md`](../ml/model_results.md)).
- **There's only 1 year of data**, so the model can't learn what is special about a time of year it never saw in training (for the test weeks, late October to December).
- **There's a scale difference.** The synthetic electricity is per person (divided by household size), while the app stores the whole household's kWh. This is one reason the model predicts the *change* from last week rather than the total.
- **Some factors are old or borrowed.** The transport values are from 2015 and from India, the electricity value is from FY2021-22, and 5 factors are estimates. They should be replaced when official Bangladesh figures are published, for example Dhaka MRT energy use per passenger-km.
- **A footprint is only as good as what the user logs.** Activities the user forgets, and parts of life the app doesn't cover (gas cooking, shopping, flights), are not counted.
