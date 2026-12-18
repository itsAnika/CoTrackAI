# 🌱 coTrack AI

**A personal carbon footprint & sustainability platform for Bangladesh.**
Log your transport, electricity and food. See your footprint in kg CO₂e, set a monthly reduction goal, get a forecast and ranked tips, and try "what-if" alternatives before you change a habit.

**Live site:** https://co-track-ai.vercel.app (uses built-in sample data until the backend is deployed)


---

## 🧱 Architecture

```
 ┌──────────────────────┐   HTTPS/JSON   ┌───────────────────────┐   HTTP/JSON   ┌────────────────────────┐
 │  client/             │ ─────────────▶ │  server/              │ ────────────▶ │  ml-service/           │
 │  React + Vite        │                │  Node.js + Express    │               │  Python + FastAPI      │
 │  Tailwind · Recharts │ ◀───────────── │  carbon calc · auth   │ ◀──────────── │  scikit-learn (RF)     │
 │  → Vercel (free)     │                │  → Render (free)      │               │  → Render (free)       │
 └──────────────────────┘                └──────────┬────────────┘               └────────────────────────┘
                                                    │ mongoose
                                                    ▼
                                         ┌───────────────────────┐
                                         │  MongoDB Atlas (M0)   │
                                         │  10 collections       │
                                         └───────────────────────┘
```

The browser only ever talks to **server/**. The server owns the database connection string and login secret and calls the ML service. This keeps secrets in one place and makes the system easy to explain in the viva.

## 📁 Repository layout

| Folder | What lives here | Lead |
|---|---|---|
| `client/` | React + Vite + Tailwind frontend (pages split across all four; see [Playbook §12](docs/00_TEAM_PLAYBOOK.md#12-frontend-pages-who-builds-what)) | Anika |
| `server/` | Express API, auth (JWT cookie), carbon calculation, MongoDB access | Alfi |
| `ml-service/` | FastAPI app, Random Forest forecast, anomaly + baseline logic | Alfi (with Asma) |
| `docs/` | Team playbook, personal guides, SRS, diagrams, test reports | Everyone |
| `ref/` | Private reference files — **git-ignored, never pushed** | — |

## 📚 Start here

1. Read **[docs/00_TEAM_PLAYBOOK.md](docs/00_TEAM_PLAYBOOK.md)**: architecture, data model, API list, Git workflow, Claude Code tips.
2. Then read your own guide:
   - [Anika: Frontend, UI/UX & Data Visualization](docs/01_ANIKA_GUIDE.md)
   - [Alfi: Backend, Database & ML Integration](docs/02_ALFI_GUIDE.md)
   - [Asma: Emission Data, Forms, API Testing & ML Datasets](docs/03_ASMA_GUIDE.md)
   - [Rajani: SRS, Diagrams, Presentational UI, QA & Demo](docs/04_RAJANI_GUIDE.md)

## ✅ Team rules (short version)

- **Branches:** `feat/...`, `fix/...`, `docs/...`, `chore/...`. Never `week1`.
- **Board:** `To Do → In Progress → In Review → Done`
- **Every change goes through a Pull Request** with at least one teammate's review.
- **The three golden rules:** finish the MVP before extras · integrate every week · keep ML claims honest (always compare against a baseline).
