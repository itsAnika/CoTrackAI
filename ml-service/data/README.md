# Synthetic weekly dataset

**This is synthetic data; it does not represent real users.**

We don't have a year of real user data yet, so the forecast model (Alfi's Task 05) trains on this made-up dataset instead.

## Files
- `make_synthetic_data.py`: the script that makes the data.
- `synthetic_weekly.csv`: the data it makes (520 rows).

Run it again from the repo's top folder with `py ml-service/data/make_synthetic_data.py`. It uses a fixed random seed, so it gives the same CSV every time.

## The columns
| Column | Meaning |
|---|---|
| `user_id` | 1–10, one pretend user each |
| `week_start` | Monday of the week (52 weeks from 6 Jan 2025) |
| `transport_kg` | kg CO₂e from travel that week |
| `electricity_kg` | kg CO₂e from home electricity, divided by household size |
| `food_kg` | kg CO₂e from meals that week |
| `total_kg` | transport + electricity + food (the script checks this) |
| `household_size` | people living in the home |

## How it's made
- **10 personalities:** car commuter, bus + rickshaw student, big family, motorbike rider, metro office worker, CNG user, vegetarian household, AC-heavy flat, cyclist student and mixed family. Each has its own weekly km per travel mode, home kWh, meals and household size.
- **Real factors:** kg CO₂e = quantity × factor, using the team's researched Bangladesh factors in `docs/data/emission_factors_bd.json`.
- **Hot months:** electricity is 40% higher from April to September (fans and AC).
- **Eid-ul-Adha:** the week of 2 June 2025 adds 6 extra beef meals, so food spikes that week.
- **Real life isn't smooth:** every quantity moves randomly by up to ±10% each week.

## Limits
- The habits are invented, and the numbers only roughly match typical Bangladeshi households.
- Each user's habits stay the same all year, apart from the hot months, Eid and the random wiggle.
- So a model trained on this shows that the method works. It doesn't prove how accurate it would be for real users.
