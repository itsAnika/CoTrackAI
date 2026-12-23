from datetime import timedelta

import pandas as pd

import train
from features import FEATURES, LAGS, feature_row


def test_dataset_is_the_expected_synthetic_csv():
    df = train.load_rows()
    assert len(df) == 520 and df["user_id"].nunique() == 10
    assert set(["transport_kg", "electricity_kg", "food_kg", "total_kg"]) <= set(df.columns)
    parts = df["transport_kg"] + df["electricity_kg"] + df["food_kg"]
    assert (abs(parts - df["total_kg"]) < 0.011).all()


def test_examples_use_only_earlier_weeks():
    df = train.load_rows()
    ex = train.make_examples(df)
    assert len(ex) == 10 * (52 - LAGS)
    # spot-check one example against the raw rows
    user = df[df["user_id"] == 3].reset_index(drop=True)
    e = ex[(ex["user_id"] == 3) & (ex["week_start"] == user.loc[10, "week_start"])].iloc[0]
    assert e["lag1_total"] == user.loc[9, "total_kg"] or abs(e["lag1_total"] - user.loc[9, "total_kg"]) < 0.011
    assert abs(e["lag4_total"] - user.loc[6, "total_kg"]) < 0.011
    assert e["actual"] == user.loc[10, "total_kg"] and e["baseline"] == e["lag1_total"]
    assert e["week_of_year"] == user.loc[10, "week_start"].isocalendar().week


def test_time_split_has_no_shuffling_or_overlap():
    ex = train.make_examples(train.load_rows())
    tr, te, cut = train.time_split(ex)
    assert tr["week_start"].max() < cut <= te["week_start"].min()
    assert len(tr) + len(te) == len(ex)
    assert set(tr.index).isdisjoint(te.index)
    assert 0.15 <= len(te) / len(ex) <= 0.25


def test_training_is_reproducible():
    a, _ = train.run()
    b, _ = train.run()
    assert a == b


def test_metrics_are_reported_for_model_and_baseline(trained_model):
    results, info = trained_model
    for name in ("model", "baseline"):
        assert set(results[name]) == {"MAE", "RMSE", "R2"}
        assert results[name]["MAE"] >= 0 and results[name]["RMSE"] >= results[name]["MAE"]
    assert info["test"] == 100 and info["train"] == 380


def test_api_features_match_training_features():
    df = train.load_rows()
    ex = train.make_examples(df)
    user = df[df["user_id"] == 7].to_dict("records")
    row = feature_row(user[20:24])
    want = ex[(ex["user_id"] == 7) & (ex["week_start"] == user[24]["week_start"])].iloc[0]
    assert all(abs(row[f] - want[f]) < 1e-9 for f in FEATURES)
    assert user[24]["week_start"] - user[23]["week_start"] == timedelta(days=7)
