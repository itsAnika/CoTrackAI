"""
Features for the weekly forecast, shared by train.py and main.py so training and the API
always build exactly the same inputs.

Given a user's last 4 weeks (oldest first), we predict the NEXT week's total kg CO2e.

Features (all from the 4 weeks before the predicted week):
- lag1_total .. lag4_total   total kg 1, 2, 3 and 4 weeks before
- lag1_transport / lag1_electricity / lag1_food   last week's category totals
- week_of_year               ISO week number of the week being predicted (seasons, Eid)

The model learns the CHANGE from last week (target = next total - lag1_total); the forecast is
lag1_total + predicted change. The baseline is simply last week's total.
"""

from datetime import date, timedelta

CATEGORIES = ["transport", "electricity", "food"]
LAGS = 4
FEATURES = [
    "lag1_total", "lag2_total", "lag3_total", "lag4_total",
    "lag1_transport", "lag1_electricity", "lag1_food",
    "week_of_year",
]


def week_total(week):
    """total kg for one week dict with transport_kg, electricity_kg and food_kg."""
    return sum(float(week[f"{c}_kg"]) for c in CATEGORIES)


def feature_row(weeks):
    """
    weeks: the last LAGS weeks, oldest first. Each is a dict with week_start (date) and the
    three *_kg values. Returns the feature dict for the week after the last one.
    """
    if len(weeks) < LAGS:
        raise ValueError(f"need {LAGS} weeks, got {len(weeks)}")
    recent = weeks[-LAGS:]
    last = recent[-1]
    target_week = last["week_start"] + timedelta(days=7)
    row = {f"lag{i}_total": week_total(recent[-i]) for i in range(1, LAGS + 1)}
    for c in CATEGORIES:
        row[f"lag1_{c}"] = float(last[f"{c}_kg"])
    row["week_of_year"] = target_week.isocalendar().week
    return row


def to_date(value):
    return value if isinstance(value, date) else date.fromisoformat(str(value))
