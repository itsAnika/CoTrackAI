# coTrack AI forecast service (Task 05)

A small **FastAPI** service that forecasts a user's **next week** of kg CO₂e from their last 4 weeks, and always returns the **baseline** (last week's total) next to it.
It trains on the synthetic dataset in `data/` (see `data/README.md`). The real numbers, including how the model compares with the baseline, are in [`docs/ml/model_results.md`](../docs/ml/model_results.md).

| File | What it does |
|---|---|
| `features.py` | Builds the model's inputs; shared by training and the API so they always match |
| `train.py` | Trains the model, prints MAE / RMSE / R² for the model and the baseline, saves `model/forecast_model.joblib` |
| `main.py` | The API: `GET /health`, `POST /forecast` |
| `tests/` | pytest tests for training and the API |
| `requirements.txt` | Packages for running (pinned); `requirements-dev.txt` adds the test tools |
| `.python-version` | Python 3.12 (used by Render too) |

## Run it on your laptop (Windows)
Needs Python 3.12 (`py -3.12 --version`; install with `winget install Python.Python.3.12`).
```
cd ml-service
py -3.12 -m venv .venv
.venv\Scripts\activate
pip install -r requirements-dev.txt
python train.py                      # trains and prints the results table
uvicorn main:app --reload            # http://localhost:8000/health
pytest                               # all tests
```
`python train.py --write-results` also rewrites `docs/ml/model_results.md` with the numbers from that run.

The trained model (`model/`) is **not committed**. `python train.py` rebuilds it, and the same settings and random seed give the same model every time.

## The API
**`GET /health`** → `{"ok": true, "model_loaded": true, "model_version": "rf-delta-1.0+aa417145"}`

**`POST /forecast`**: the user's weekly totals, **oldest first**, exactly **7 days apart** (send 0 kg for an empty week), 1–104 weeks:
```json
{"weeks": [
  {"week_start": "2025-12-01", "transport_kg": 12.5, "electricity_kg": 30.1, "food_kg": 9.4},
  {"week_start": "2025-12-08", "transport_kg": 11.0, "electricity_kg": 29.0, "food_kg": 10.2},
  {"week_start": "2025-12-15", "transport_kg": 13.1, "electricity_kg": 31.5, "food_kg": 8.8},
  {"week_start": "2025-12-22", "transport_kg": 12.0, "electricity_kg": 30.0, "food_kg": 9.9}
]}
```
→ `{"predicted_kg": 54.96, "baseline_kg": 51.9, "model_version": "rf-delta-1.0+aa417145"}` (the real answer for this example)

- It forecasts the week **after** the last entry. Only the last 4 weeks are used.
- `baseline_kg` = the last week's total.
- **Fewer than 4 weeks** (or no trained model): `predicted_kg` = `baseline_kg` and `model_version` = `"baseline-last-week"`.
- Wrong input (missing field, negative kg, more than 2000 kg in one category in one week, bad date, weeks out of order or with gaps) → `422`.

**How the forecast works:** the random forest predicts the **change** from last week, and the forecast is last week's total + that change. A random forest can only output values it saw in training (about 22–152 kg a week here); predicting the change lets it follow a real user whose totals are higher.

## Deploy on Render (one time)
This needs the Render account that owns the team's server (`cotrack-ai-server`, see `docs/DEPLOY.md`). Do it after this PR is merged, or pick the `feat/ml-forecast` branch to try it first.

1. https://dashboard.render.com → **New +** → **Web Service** → pick the **CoTrackAI** repo → **Connect**.
2. Fill in:

   | Field | Value |
   |---|---|
   | Name | `cotrack-ai-ml` |
   | Region | the same region as `cotrack-ai-server` |
   | Branch | `main` |
   | Root Directory | `ml-service` |
   | Runtime | **Python 3** |
   | Build Command | `pip install -r requirements.txt && python train.py` |
   | Start Command | `uvicorn main:app --host 0.0.0.0 --port $PORT` |
   | Instance Type | **Free** |

3. **Environment Variables** → add `PYTHON_VERSION` = `3.12.10`. No secrets are needed; this service never touches the database.
4. **Create Web Service**. In the build log you should see the results table from `train.py`, then `Uvicorn running`.
5. Check it (replace the address with the one Render shows):
   - Open `https://cotrack-ai-ml.onrender.com/health` → `"model_loaded": true`.
   - In PowerShell:
     ```
     $b = '{"weeks":[{"week_start":"2025-12-01","transport_kg":12.5,"electricity_kg":30.1,"food_kg":9.4},{"week_start":"2025-12-08","transport_kg":11,"electricity_kg":29,"food_kg":10.2},{"week_start":"2025-12-15","transport_kg":13.1,"electricity_kg":31.5,"food_kg":8.8},{"week_start":"2025-12-22","transport_kg":12,"electricity_kg":30,"food_kg":9.9}]}'
     Invoke-RestMethod -Method Post -Uri https://cotrack-ai-ml.onrender.com/forecast -ContentType 'application/json' -Body $b
     ```
     It answers with `predicted_kg`, `baseline_kg` and `model_version`.
6. Send the service address to Alfi. Connecting the server to it (`ML_SERVICE_URL`) is Alfi's Task 06.

**Free plan:** the service sleeps after 15 minutes without requests; the first request after that takes about 30–60 seconds. The server's Task 06 client uses a timeout and falls back to the baseline when the service is asleep.
