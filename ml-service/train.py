"""
Train the weekly forecast model and compare it with the baseline.

    python train.py                  train, print the metrics, save model/forecast_model.joblib
    python train.py --write-results  also rewrite docs/ml/model_results.md with these numbers

- Data: data/synthetic_weekly.csv (synthetic, 10 users x 52 weeks; see data/README.md).
- Features: see features.py (previous 1-4 weeks' totals, last week's category totals, week of year).
- Split by TIME, no shuffling: the first 80% of forecast weeks train the model, the last 20% test it.
  Every training week comes before every test week.
- Baseline: next week = last week's total.
- Model: RandomForestRegressor that predicts the CHANGE from last week; forecast = last week + change.
  Predicting the change (not the total) lets the forecast follow users whose totals are outside the
  training range; a forest cannot predict values it never saw.
- Prints MAE, RMSE and R2 for the model and the baseline on the test weeks.
- After the test, the model is refit on ALL weeks and saved with joblib for the API.
"""

import argparse
import hashlib
import math
import sys
from datetime import date
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

from features import CATEGORIES, FEATURES, LAGS, feature_row, to_date

HERE = Path(__file__).parent
DATA_FILE = HERE / "data" / "synthetic_weekly.csv"
MODEL_FILE = HERE / "model" / "forecast_model.joblib"
RESULTS_FILE = HERE.parent / "docs" / "ml" / "model_results.md"

TEST_SHARE = 0.2
SEED = 42
# Chosen before looking at the test weeks and not tuned on them.
FOREST = {"n_estimators": 300, "min_samples_leaf": 5, "random_state": SEED, "n_jobs": 1}
MODEL_NAME = "rf-delta-1.0"


def load_rows(path=DATA_FILE):
    df = pd.read_csv(path)
    df["week_start"] = df["week_start"].map(to_date)
    return df.sort_values(["user_id", "week_start"]).reset_index(drop=True)


def make_examples(df):
    """One example per user per week that has LAGS earlier weeks: features, actual total, baseline."""
    examples = []
    for user_id, user in df.groupby("user_id", sort=True):
        weeks = user.to_dict("records")
        for i in range(LAGS, len(weeks)):
            row = feature_row(weeks[i - LAGS:i])
            actual = float(weeks[i]["total_kg"])
            examples.append({
                "user_id": user_id,
                "week_start": weeks[i]["week_start"],
                **row,
                "actual": actual,
                "baseline": row["lag1_total"],
            })
    return pd.DataFrame(examples)


def time_split(ex, test_share=TEST_SHARE):
    weeks = sorted(ex["week_start"].unique())
    cut = weeks[int(round(len(weeks) * (1 - test_share)))]
    train, test = ex[ex["week_start"] < cut], ex[ex["week_start"] >= cut]
    assert train["week_start"].max() < test["week_start"].min(), "time split leaked"
    return train, test, cut


def fit(train):
    model = RandomForestRegressor(**FOREST)
    model.fit(train[FEATURES], train["actual"] - train["lag1_total"])
    return model


def predict_total(model, frame):
    return frame["lag1_total"].to_numpy() + model.predict(frame[FEATURES])


def metrics(actual, predicted):
    return {
        "MAE": float(mean_absolute_error(actual, predicted)),
        "RMSE": float(math.sqrt(mean_squared_error(actual, predicted))),
        "R2": float(r2_score(actual, predicted)),
    }


def data_fingerprint(path=DATA_FILE):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()[:8]


def run():
    df = load_rows()
    ex = make_examples(df)
    train, test, cut = time_split(ex)
    model = fit(train)
    pred = predict_total(model, test)
    results = {
        "model": metrics(test["actual"], pred),
        "baseline": metrics(test["actual"], test["baseline"]),
    }
    # Per-test-week view: how often the model beats last week
    err_model = np.abs(test["actual"].to_numpy() - pred)
    err_base = np.abs(test["actual"].to_numpy() - test["baseline"].to_numpy())
    info = {
        "rows": len(df), "users": df["user_id"].nunique(),
        "examples": len(ex), "train": len(train), "test": len(test),
        "train_weeks": (train["week_start"].min(), train["week_start"].max()),
        "test_weeks": (test["week_start"].min(), test["week_start"].max()),
        "cut": cut,
        "model_wins": int((err_model < err_base).sum()),
        "importances": sorted(zip(FEATURES, model.feature_importances_), key=lambda x: -x[1]),
        "fingerprint": data_fingerprint(),
    }

    # Final model for the API: same settings, refit on every week.
    final = fit(ex)
    version = f"{MODEL_NAME}+{info['fingerprint']}"
    MODEL_FILE.parent.mkdir(exist_ok=True)
    joblib.dump({"model": final, "features": FEATURES, "model_version": version, "target": "change_from_last_week"}, MODEL_FILE)
    info["version"] = version
    return results, info


def print_report(results, info):
    print(f"Data: {info['rows']} rows, {info['users']} users -> {info['examples']} examples (first {LAGS} weeks of each user only give lags)")
    print(f"Time split (no shuffling): train {info['train']} examples, weeks {info['train_weeks'][0]} .. {info['train_weeks'][1]}")
    print(f"                           test  {info['test']} examples, weeks {info['test_weeks'][0]} .. {info['test_weeks'][1]}")
    print()
    print(f"{'':10}{'MAE':>8}{'RMSE':>8}{'R2':>8}")
    for name in ("model", "baseline"):
        m = results[name]
        print(f"{name:10}{m['MAE']:8.3f}{m['RMSE']:8.3f}{m['R2']:8.4f}")
    winner = "model" if results["model"]["MAE"] < results["baseline"]["MAE"] else "baseline"
    print(f"\nLower MAE: {winner}. The model is closer than the baseline in {info['model_wins']} of {info['test']} test weeks.")
    print("Feature importance:", ", ".join(f"{n} {v:.2f}" for n, v in info["importances"]))
    print(f"Saved {MODEL_FILE.relative_to(HERE)} (model_version {info['version']}, refit on all {info['examples']} examples)")


def write_results(results, info):
    m, b = results["model"], results["baseline"]
    better = lambda k, low=True: "model" if (m[k] < b[k] if low else m[k] > b[k]) else "baseline"
    lines = [
        "# Forecast model results (Task 05)",
        "",
        f"Generated by `python ml-service/train.py --write-results` on {date.today().isoformat()}. "
        "These are the real numbers from that run.",
        "",
        "**The data is synthetic** (`ml-service/data/synthetic_weekly.csv`, 10 pretend users x 52 weeks of 2025). "
        "It does not represent real users, so these numbers show that the method works, not how accurate it is for real people.",
        "",
        "## Results on the test weeks",
        "",
        "| | MAE (kg) | RMSE (kg) | R² |",
        "|---|---|---|---|",
        f"| Random forest (`{info['version']}`) | {m['MAE']:.3f} | {m['RMSE']:.3f} | {m['R2']:.4f} |",
        f"| Baseline: last week's total | {b['MAE']:.3f} | {b['RMSE']:.3f} | {b['R2']:.4f} |",
        f"| Better | {better('MAE')} | {better('RMSE')} | {better('R2', low=False)} |",
        "",
        f"The model's forecast is closer than the baseline in **{info['model_wins']} of {info['test']}** test weeks. "
        f"The MAE difference is {abs(m['MAE'] - b['MAE']):.3f} kg ({abs(m['MAE'] - b['MAE']) / b['MAE'] * 100:.1f}% of the baseline's MAE)"
        + (", which is practically a tie." if abs(m['MAE'] - b['MAE']) / b['MAE'] < 0.05 else "."),
        "",
        "- **MAE**: the average miss, in kg CO₂e per week.",
        "- **RMSE**: like MAE, but big misses count more.",
        "- **R²**: the share of the variation the forecast explains (1 = perfect).",
        "",
        "## How it was tested",
        f"- {info['rows']} rows → {info['examples']} examples. Each user's first {LAGS} weeks are only used as history.",
        f"- **Time-based split, no shuffling:** train = {info['train']} examples (forecast weeks {info['train_weeks'][0]} to {info['train_weeks'][1]}), "
        f"test = {info['test']} examples (forecast weeks {info['test_weeks'][0]} to {info['test_weeks'][1]}). Every training week is earlier than every test week.",
        "- **Features** (`ml-service/features.py`): the previous 1–4 weeks' totals, last week's transport, electricity and food totals, and the week of the year being forecast.",
        "- **Baseline:** next week = last week's total.",
        f"- **Model:** `RandomForestRegressor` ({', '.join(f'{k}={v}' for k, v in FOREST.items() if k != 'n_jobs')}). "
        "The settings were fixed before looking at the test weeks and were not tuned on them.",
        "- **What it predicts:** the *change* from last week. The forecast is last week's total + that change. "
        "A random forest can only predict values it has seen; predicting the change lets the forecast follow a real user whose totals are above the training range (about 22–152 kg a week).",
        "- **Feature importance:** " + ", ".join(f"{n} {v:.2f}" for n, v in info["importances"]) + ".",
        "- **Saved model:** after the test, the same settings are refit on all weeks and saved with joblib. Render trains it during the build (`python train.py`), so the deployed model is this one.",
        "",
        "## Honest limitations",
        "- **The baseline is very strong on this data.** Each pretend user keeps the same habits all year with ±10% random noise, so last week is already a close guess. "
        "Beating it by a lot is not expected; the result above is reported as it came out.",
        "- **One year only.** The test weeks (late October to December) have week-of-year values the model never saw in training, so it cannot learn anything season-specific for them.",
        "- **Synthetic habits.** The dataset divides home electricity by household size; the app stores the whole household's kWh. Real users' totals will be on a different scale, which is one reason the model predicts the change rather than the total.",
        "- **Ten users.** Patterns from 10 invented personalities will not cover real behaviour (travel, guests, holidays, power cuts).",
        "- **Needs 4 weeks of history.** With fewer weeks the API returns the baseline (`model_version: \"baseline-last-week\"`).",
        "",
    ]
    RESULTS_FILE.parent.mkdir(parents=True, exist_ok=True)
    RESULTS_FILE.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {RESULTS_FILE}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--write-results", action="store_true", help="rewrite docs/ml/model_results.md")
    args = parser.parse_args()
    res, inf = run()
    print_report(res, inf)
    if args.write_results:
        write_results(res, inf)
    sys.exit(0)
