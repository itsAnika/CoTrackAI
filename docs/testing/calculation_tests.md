# Calculation tests: coTrack AI

Hand-worked checks of the carbon formula ([SRS FR-14](../SRS.md), [Playbook §6](../00_TEAM_PLAYBOOK.md#6-the-carbon-formula)):

```
kg CO₂e = quantity × emission factor            (electricity, food)
kg CO₂e = distance per trip × trips × factor    (transport)
```

**How these were made**
1. The **factor** in each row is copied from the app's **Emission factors** page (`/factors`), which shows 4 decimals.
2. The **expected** value was worked out **by hand** with a calculator, then rounded to 2 decimals, because the app shows at most 2 decimals and drops trailing zeros (93, not 93.00).
3. **App shows** is the "Estimated emissions" value on the entry form, checked again in **Activity history** after saving. Run: 2026-12-24, local app in mock mode (same factors and formula as the server).

## Factors used (from the Emission factors page)

| Category | Activity | Factor | Unit |
|---|---|---|---|
| Transport | Bus | 0.0152 | kg CO₂e per km |
| Transport | CNG auto | 0.1077 | kg CO₂e per km |
| Transport | Car | 0.153 | kg CO₂e per km |
| Transport | Rickshaw | 0 | kg CO₂e per km |
| Electricity | Grid electricity | 0.62 | kg CO₂e per kWh |
| Food | Beef | 8.4384 | kg CO₂e per meal |
| Food | Chicken | 1.2696 | kg CO₂e per meal |
| Food | Vegetarian | 0.5337 | kg CO₂e per meal |

## The 10 main cases (at least 3 per category)

| ID | Category | Activity | Quantity | Factor | Worked out by hand | Expected | App shows | Pass? |
|---|---|---|---|---|---|---|---|---|
| CALC-01 | Transport | Bus | 12 km × 2 trips | 0.0152 | 12 × 2 = 24 km; 24 × 0.0152 = 0.3648 | **0.36** | form 0.36 kg; History 0.36 kg | ✅ Pass |
| CALC-02 | Transport | CNG auto | 8 km × 1 trip | 0.1077 | 8 × 0.1077 = 0.8616 | **0.86** | form 0.86 kg; History 0.86 kg | ✅ Pass |
| CALC-03 | Transport | Car | 20 km × 1 trip | 0.153 | 20 × 0.153 = 3.06 | **3.06** | form 3.06 kg; History 3.06 kg | ✅ Pass |
| CALC-04 | Transport | Rickshaw | 5 km × 2 trips | 0 | 10 × 0 = 0 | **0** | form 0 kg; History 0 kg | ✅ Pass |
| CALC-05 | Electricity | Meter reading | 150 kWh | 0.62 | 150 × 0.62 = 93 | **93** | form 93 kg; History 93 kg | ✅ Pass |
| CALC-06 | Electricity | From my bill | ৳1200 at ৳8.5 per kWh | 0.62 | 1200 ÷ 8.5 = 141.18 kWh; 141.18 × 0.62 = 87.5316 | **87.53** | form 87.53 kg; History 87.53 kg | ✅ Pass |
| CALC-07 | Electricity | Meter reading | 1 kWh (smallest allowed) | 0.62 | 1 × 0.62 = 0.62 | **0.62** | form 0.62 kg; History 0.62 kg | ✅ Pass |
| CALC-08 | Food | Beef | 4 meals | 8.4384 | 4 × 8.4384 = 33.7536 | **33.75** | form 33.75 kg; History 33.75 kg | ✅ Pass |
| CALC-09 | Food | Vegetarian | 2 meals | 0.5337 | 2 × 0.5337 = 1.0674 | **1.07** | form 1.07 kg; History 1.07 kg | ✅ Pass |
| CALC-10 | Food | Chicken | 1 meal | 1.2696 | 1 × 1.2696 = 1.2696 | **1.27** | form 1.27 kg; History 1.27 kg | ✅ Pass |

## Edge cases

| ID | What is tested | Input | Worked out by hand | Expected | App shows | Pass? |
|---|---|---|---|---|---|---|
| CALC-11 | Negative distance | Bus, **-3 km** × 1 trip | A distance can't be negative. | Error **"Please check the highlighted values."**; nothing saved | "Please check the highlighted values."; saved: no | ✅ Pass |
| CALC-12 | Zero quantity | Bus, **0 km** × 1 trip | Smallest distance is 0.1 km. | Same error; nothing saved | "Please check the highlighted values."; saved: no | ✅ Pass |
| CALC-13 | Too many meals *(real API)* | Beef, **11 meals** | The limit is 1–10 meals. | Same error; nothing saved | N/A in mock mode (no upper meal limit); check with the real API | ➖ N/A |
| CALC-14 | Editing recalculates | Edit CALC-01 from **12 → 20 km** (still 2 trips) | 20 × 2 = 40 km; 40 × 0.0152 = 0.608 | **0.61** (the old 0.36 is replaced) | form 0.61 kg; History 0.61 kg; 1 row (old 0.36 replaced) | ✅ Pass |
| CALC-15 | Totals add up | New account: log CALC-02, CALC-05 and CALC-08 on the same day | 0.8616 + 93 + 33.7536 = 127.6152 | Dashboard "This month" **128** kg (it rounds to whole kg); History → Monthly: Transport **0.86**, Electricity **93**, Food **33.75** | Dashboard 128 kg; Monthly: Transport 0.86, Electricity 93, Food 33.75 | ✅ Pass |
| CALC-16 | Rounded factor on the page | Bus, **100 km × 2 trips** | With the page's 0.0152: 200 × 0.0152 = 3.04. The app uses the full value **0.015161** (shown in the Source text): 200 × 0.015161 = 3.0322 | **3.03**: the 0.01 difference comes only from the page rounding the factor to 4 decimals | form 3.03 kg; History 3.03 kg | ✅ Pass |

## Worked by Rajani with a calculator

| Case | Rajani's working | Rajani's result | Matches expected? |
|---|---|---|---|
| CALC-05: electricity, 150 kWh × 0.62 | 150 × 62 ÷ 100 = 9300 ÷ 100 = 93 | **93** kg CO₂e | ✅ Yes (expected 93, the app showed 93) |

## What we learned
- The formula is applied the same way for all three categories; only the factor and the unit change.
- **Rounding:** the app stores results with 4 decimals and shows at most 2, so hand calculations must round **at the end**, not in the middle (CALC-15: 0.86 + 93 + 33.75 = 127.61, but the stored values add up to 127.62).
- **Displayed factors are rounded** (CALC-16). Bus (0.015161) and CNG auto (0.10768) have more decimals than the page shows, so for long distances a hand result can be 0.01 off. For Bus, the full value is written in its source text. This is a display limit, not a calculation error.
