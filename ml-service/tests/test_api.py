from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

import main
import train


@pytest.fixture(scope="module")
def client():
    main.MODEL = main.load_model()  # the session fixture has just trained it
    return TestClient(main.app)


def weeks(n, start=date(2025, 11, 3), kg=(10.0, 20.0, 15.0)):
    return [{"week_start": (start + timedelta(weeks=i)).isoformat(), "transport_kg": kg[0], "electricity_kg": kg[1], "food_kg": kg[2]} for i in range(n)]


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["ok"] is True and body["model_loaded"] is True and body["model_version"].startswith("rf-delta-1.0+")


def test_forecast_shape_and_values(client):
    r = client.post("/forecast", json={"weeks": weeks(4)})
    assert r.status_code == 200
    body = r.json()
    assert set(body) == {"predicted_kg", "baseline_kg", "model_version"}
    assert body["baseline_kg"] == 45.0
    assert body["model_version"].startswith("rf-delta-1.0+")
    assert 0 <= body["predicted_kg"] < 200 and abs(body["predicted_kg"] - 45.0) < 15


def test_forecast_matches_the_trained_model_on_real_rows(client):
    df = train.load_rows()
    user = df[df["user_id"] == 1].to_dict("records")[-5:-1]
    payload = [{"week_start": u["week_start"].isoformat(), "transport_kg": u["transport_kg"], "electricity_kg": u["electricity_kg"], "food_kg": u["food_kg"]} for u in user]
    body = client.post("/forecast", json={"weeks": payload}).json()
    assert abs(body["baseline_kg"] - round(user[-1]["total_kg"], 2)) < 0.011
    assert abs(body["predicted_kg"] - 80) < 20  # user 1 averages ~80 kg a week


def test_more_than_four_weeks_uses_the_last_four(client):
    a = client.post("/forecast", json={"weeks": weeks(4, start=date(2025, 11, 3))}).json()
    longer = weeks(2, start=date(2025, 10, 20), kg=(99.0, 99.0, 99.0)) + weeks(4, start=date(2025, 11, 3))
    b = client.post("/forecast", json={"weeks": longer}).json()
    assert a == b


def test_same_input_same_output(client):
    body = {"weeks": weeks(6)}
    assert client.post("/forecast", json=body).json() == client.post("/forecast", json=body).json()


def test_fewer_than_four_weeks_returns_the_baseline(client):
    body = client.post("/forecast", json={"weeks": weeks(2, kg=(5.0, 6.0, 7.0))}).json()
    assert body == {"predicted_kg": 18.0, "baseline_kg": 18.0, "model_version": "baseline-last-week"}


@pytest.mark.parametrize("field", ["transport_kg", "electricity_kg", "food_kg"])
def test_more_than_2000_kg_per_category_per_week_is_refused(client, field):
    # Task 07: 100000 kg used to be accepted (and answered about 300000 kg)
    week = {"week_start": "2025-11-03", "transport_kg": 1, "electricity_kg": 1, "food_kg": 1}
    assert client.post("/forecast", json={"weeks": [{**week, field: 2000.01}]}).status_code == 422
    assert client.post("/forecast", json={"weeks": [{**week, field: 100000}]}).status_code == 422
    assert client.post("/forecast", json={"weeks": [{**week, field: 2000}]}).status_code == 200


def test_heavy_user_is_not_capped_at_the_training_range(client):
    body = client.post("/forecast", json={"weeks": weeks(4, kg=(100.0, 250.0, 60.0))}).json()
    assert body["baseline_kg"] == 410.0 and body["predicted_kg"] > 300


def test_no_model_falls_back_to_the_baseline(client, monkeypatch):
    monkeypatch.setattr(main, "MODEL", None)
    body = client.post("/forecast", json={"weeks": weeks(4)}).json()
    assert body["model_version"] == "baseline-last-week" and body["predicted_kg"] == body["baseline_kg"] == 45.0
    assert client.get("/health").json()["model_loaded"] is False


@pytest.mark.parametrize("payload", [
    {},
    {"weeks": []},
    {"weeks": [{"week_start": "2025-11-03", "transport_kg": -1, "electricity_kg": 0, "food_kg": 0}]},
    {"weeks": [{"week_start": "not-a-date", "transport_kg": 1, "electricity_kg": 1, "food_kg": 1}]},
    {"weeks": [{"week_start": "2025-11-03", "transport_kg": "lots", "electricity_kg": 1, "food_kg": 1}]},
    {"weeks": [{"week_start": "2025-11-03", "transport_kg": 1, "electricity_kg": 1}]},
    {"weeks": list(reversed(weeks(4)))},
    {"weeks": [weeks(4)[0], weeks(4)[2], weeks(4)[3]]},
    {"weeks": weeks(105)},
])
def test_bad_input_is_refused_with_422(client, payload):
    assert client.post("/forecast", json=payload).status_code == 422
