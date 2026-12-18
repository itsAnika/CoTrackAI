"""
Make a synthetic (fake) weekly dataset for training the forecast model.

10 pretend users x 52 weeks = 520 rows, written to synthetic_weekly.csv
next to this file. Run it from the repo's top folder:

    py ml-service/data/make_synthetic_data.py

Only Python's standard library is used, so nothing needs installing.
The kg CO2e numbers use the team's real emission factors from
docs/data/emission_factors_bd.json (Asma's research).
"""

import csv
import json
import random
from datetime import date, timedelta
from pathlib import Path

# Same seed = same "random" numbers every run, so everyone gets the same CSV.
random.seed(42)

HERE = Path(__file__).parent
FACTORS_FILE = HERE.parent.parent / "docs" / "data" / "emission_factors_bd.json"
OUTPUT_FILE = HERE / "synthetic_weekly.csv"

FIRST_WEEK = date(2025, 1, 6)  # a Monday
WEEKS = 52
EID_UL_ADHA_WEEK = date(2025, 6, 2)  # Eid-ul-Adha 2025 was on 7 June

# Load the factors into a dictionary like {"bus": 0.102, "grid": 0.696, ...}
with open(FACTORS_FILE, encoding="utf-8") as f:
    FACTOR = {row["subtype"]: row["kg_co2e_per_unit"] for row in json.load(f)}

# Each pretend user has a "personality": how they travel (km per week),
# how much electricity their home uses (kWh per week), what they eat
# (meals per week, 21 meals in total), and how many people live with them.
USERS = [
    {"name": "car commuter", "household": 4, "km": {"car": 150, "walk": 5}, "kwh": 90,
     "meals": {"chicken": 8, "fish": 6, "beef": 2, "veg": 5}},
    {"name": "bus + rickshaw student", "household": 5, "km": {"bus": 60, "rickshaw": 15}, "kwh": 50,
     "meals": {"veg": 10, "fish": 7, "chicken": 4}},
    {"name": "big family", "household": 8, "km": {"bus": 30, "cng": 20}, "kwh": 140,
     "meals": {"veg": 8, "fish": 8, "chicken": 4, "beef": 1}},
    {"name": "motorbike rider", "household": 3, "km": {"motorbike": 120}, "kwh": 60,
     "meals": {"chicken": 9, "fish": 6, "veg": 4, "beef": 2}},
    {"name": "metro office worker", "household": 2, "km": {"metro": 70, "walk": 10}, "kwh": 45,
     "meals": {"fish": 7, "chicken": 7, "veg": 7}},
    {"name": "CNG user", "household": 4, "km": {"cng": 80, "rickshaw": 10}, "kwh": 70,
     "meals": {"fish": 8, "veg": 7, "chicken": 5, "beef": 1}},
    {"name": "vegetarian household", "household": 4, "km": {"bus": 40, "walk": 15}, "kwh": 55,
     "meals": {"veg": 19, "fish": 2}},
    {"name": "AC-heavy flat", "household": 3, "km": {"car": 60, "cng": 20}, "kwh": 160,
     "meals": {"chicken": 8, "fish": 5, "beef": 3, "veg": 5}},
    {"name": "cyclist student", "household": 5, "km": {"cycle": 50, "bus": 20}, "kwh": 40,
     "meals": {"veg": 11, "fish": 6, "chicken": 4}},
    {"name": "mixed family", "household": 6, "km": {"bus": 40, "car": 40, "rickshaw": 10}, "kwh": 100,
     "meals": {"fish": 8, "chicken": 6, "veg": 6, "beef": 1}},
]


def wiggle(value):
    """Small random up or down (about ±10%), because real life isn't smooth."""
    return value * random.uniform(0.9, 1.1)


def is_hot_month(day):
    """April to September: fans and AC run more, so electricity goes up."""
    return 4 <= day.month <= 9


rows = []
for user_id, user in enumerate(USERS, start=1):
    for week in range(WEEKS):
        week_start = FIRST_WEEK + timedelta(weeks=week)

        # Transport: km for each mode x that mode's factor.
        transport = sum(wiggle(km) * FACTOR[mode] for mode, km in user["km"].items())

        # Electricity: the home's kWh x grid factor, shared by everyone living there.
        kwh = user["kwh"] * (1.4 if is_hot_month(week_start) else 1.0)
        electricity = wiggle(kwh) * FACTOR["grid"] / user["household"]

        # Food: meals of each type x that meal's factor.
        meals = dict(user["meals"])
        if week_start == EID_UL_ADHA_WEEK:
            meals["beef"] = meals.get("beef", 0) + 6  # Eid: more beef and mutton
        food = sum(wiggle(count) * FACTOR[kind] for kind, count in meals.items())

        transport, electricity, food = round(transport, 2), round(electricity, 2), round(food, 2)
        total = round(transport + electricity + food, 2)
        # Check: the total must equal the sum of the three parts.
        assert abs(total - (transport + electricity + food)) < 0.01

        rows.append({
            "user_id": user_id,
            "week_start": week_start.isoformat(),
            "transport_kg": transport,
            "electricity_kg": electricity,
            "food_kg": food,
            "total_kg": total,
            "household_size": user["household"],
        })

with open(OUTPUT_FILE, "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
    writer.writeheader()
    writer.writerows(rows)

print(f"Wrote {len(rows)} rows to {OUTPUT_FILE}")
