# Deploying coTrack AI

| Part | Where | Address |
|---|---|---|
| Website (`client/`) | Vercel | https://co-track-ai.vercel.app |
| API (`server/`) | Render (free Web Service) | https://cotrack-ai-server-sg.onrender.com (reached through Vercel at `/api/...`) |
| Database | MongoDB Atlas (free M0) | `coTrackAI` |

**How they connect:** the browser only talks to the Vercel site. `client/vercel.json` forwards every `/api/...` request to the Render server, so the login cookie stays on the same website (no CORS needed). The server talks to MongoDB Atlas.

---

## 1. Server on Render (one time)

1. Go to https://render.com → **Get Started** → **GitHub** (sign in as the repo owner).
2. **New +** → **Web Service** → pick **CoTrackAI** → **Connect**.
3. Fill in:

   | Field | Value |
   | Name | `cotrack-ai-server-sg` |
   | Region | **Singapore** (next to the Atlas database in Mumbai; Oregon made every page ~3× slower) |
   | Name | `cotrack-ai-server` |
   | Branch | `main` |
   | Root Directory | `server` |
   | Runtime | Node |
   | Build Command | `npm install` |
   | Start Command | `npm start` |
   | Instance Type | **Free** |

4. **Environment Variables** (add each one here, never in git):

   | Key | Value |
   |---|---|
   | `MONGODB_URI` | the Atlas connection string (ask Alfi) |
   | `MONGODB_DB_NAME` | `coTrackAI` |
   | `JWT_SECRET` | a long random string, 32+ characters |
   | `NODE_ENV` | `production` |
   | `CLIENT_ORIGIN` | `https://co-track-ai.vercel.app` |
   | `ML_SERVICE_URL` | leave out until the ML service is deployed |

5. **Create Web Service** and wait until the log says the server is listening.
6. Check it: open `https://cotrack-ai-server-sg.onrender.com/api/health`. It should show `{"ok":true,"db":"connected"}`.

## 2. MongoDB Atlas (one time)

Render's address changes, so Atlas must accept any address:
Atlas → **Network Access** → **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`) → **Confirm**.
The database is still protected by its username and password.

## 3. Website on Vercel

1. `client/vercel.json` sends `/api/(.*)` to the Render URL. This rule must come **before** the catch-all rule.
2. Vercel → project **co-track-ai** → **Settings** → **Environment Variables** → add `VITE_USE_MOCK` = `false` (all environments) → **Save**.
3. **Deployments** → the latest one → **⋯** → **Redeploy**. Every push to `main` also redeploys automatically.

## 4. Check it works

On https://co-track-ai.vercel.app:
- [ ] Create an account
- [ ] Sign out and sign in again
- [ ] Save a Transport activity and see it in Activity history and on the Dashboard

---

## Good to know

- **The free Render server sleeps after 15 minutes without visits.** The first request after that takes about 30–60 seconds. Before a demo, open `/api/health` a minute early to wake it up.
- **Never put secrets in git.** They live only in Render's Environment Variables and in each person's own `server/.env`.
- **Back to sample data:** set `VITE_USE_MOCK` to `true` on Vercel and redeploy.
- **Something broke after a deploy:** Render → **Logs** shows server errors; Vercel → **Deployments** → a deployment → **Build Logs** shows website errors.
