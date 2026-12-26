"""
coTrack AI forecast service (FastAPI).

    GET  /health    -> {"ok": true, "model_loaded": true, "model_version": "..."}
    POST /forecast  -> {"predicted_kg": 51.2, "baseline_kg": 50.8, "model_version": "rf-delta-1.0+..."}

POST /forecast body: the user's weekly totals, oldest first, one entry per week, 7 days apart:
    {"weeks": [{"week_start": "2025-12-01", "transport_kg": 12.5, "electricity_kg": 30.1, "food_kg": 9.4}, ...]}
It forecasts the week after the last entry. baseline_kg is the last week's total.
With fewer than 4 weeks (or no trained model) it returns the baseline as the forecast and
model_version "baseline-last-week".

Run locally:  uvicorn main:app --reload   (train first: python train.py)
"""

import os
from datetime import date, timedelta
from pathlib import Path

import joblib
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel, ConfigDict, Field, field_validator

from features import FEATURES, LAGS, feature_row, week_total

MODEL_FILE = Path(os.environ.get("MODEL_FILE", Path(__file__).parent / "model" / "forecast_model.joblib"))
BASELINE_VERSION = "baseline-last-week"
# Task 07: per category per week. The server's activity limits (1000 km of travel a day, 3000 kWh a month,
# 30 meals a day) give at most about 1860 kg in one category in one week, so real data always fits;
# anything above 2000 kg is a data error and gets a 422 (the server then uses the baseline).
MAX_KG = 2_000


def load_model(path=MODEL_FILE):
    try:
        bundle = joblib.load(path)
    except FileNotFoundError:
        return None
    if bundle.get("features") != FEATURES:
        raise RuntimeError("saved model was trained with different features; run python train.py again")
    return bundle


MODEL = load_model()

app = FastAPI(title="coTrack AI forecast service", version="1.0")


class Week(BaseModel):
    model_config = ConfigDict(extra="ignore")
    week_start: date
    transport_kg: float = Field(ge=0, le=MAX_KG)
    electricity_kg: float = Field(ge=0, le=MAX_KG)
    food_kg: float = Field(ge=0, le=MAX_KG)


class ForecastIn(BaseModel):
    weeks: list[Week] = Field(min_length=1, max_length=104)

    @field_validator("weeks")
    @classmethod
    def consecutive_weeks(cls, weeks):
        for prev, cur in zip(weeks, weeks[1:]):
            if cur.week_start - prev.week_start != timedelta(days=7):
                raise ValueError("weeks must be oldest first, exactly 7 days apart, with no gaps (send 0 kg for empty weeks)")
        return weeks


class ForecastOut(BaseModel):
    predicted_kg: float
    baseline_kg: float
    model_version: str


@app.get("/health")
def health():
    return {"ok": True, "model_loaded": MODEL is not None, "model_version": MODEL["model_version"] if MODEL else None}


@app.post("/forecast", response_model=ForecastOut)
def forecast(body: ForecastIn):
    weeks = [w.model_dump() for w in body.weeks]
    baseline = week_total(weeks[-1])
    if MODEL is None or len(weeks) < LAGS:
        return ForecastOut(predicted_kg=round(baseline, 2), baseline_kg=round(baseline, 2), model_version=BASELINE_VERSION)
    row = feature_row(weeks)
    change = float(MODEL["model"].predict(pd.DataFrame([row], columns=FEATURES))[0])
    predicted = max(0.0, row["lag1_total"] + change)
    return ForecastOut(predicted_kg=round(predicted, 2), baseline_kg=round(baseline, 2), model_version=MODEL["model_version"])
