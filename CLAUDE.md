# coTrack AI: notes for Claude Code

Student Software Engineering project (4 beginners, 8 weeks). Personal carbon-footprint tracker localized for **Bangladesh**.
Full shared reference: `docs/00_TEAM_PLAYBOOK.md` (stack, tables, API contract, formula, ML plan). Read it before planning any task.

## Stack
- `client/`: React + Vite + Tailwind CSS + React Router + Recharts → Vercel
- `server/`: Node.js + Express + `@supabase/supabase-js` → Render
- `ml-service/`: Python 3.12 + FastAPI + scikit-learn + pandas → Render
- Database/Auth: Supabase (Postgres + Supabase Auth). The browser talks only to `server/`; only `server/` talks to Supabase and `ml-service/`.

## Rules
- The team is learning. Prefer the **simplest readable solution** over clever or abstract code. Explain non-obvious lines with short comments.
- For non-trivial tasks, propose a plan and list the files to touch before writing code.
- Follow the API paths, table names and error shape in `docs/00_TEAM_PLAYBOOK.md`. If a change to them is needed, say so explicitly.
- Every server query on user data must filter by the authenticated user's id (the server uses the service-role key).
- Carbon: `kg_co2e = quantity × kg_co2e_per_unit`; units must match; store kg with 2 decimals.
- ML claims must be compared against the last-week baseline (MAE, RMSE, R², time-based split).
- Never read, print or commit `.env` values or keys. `ref/` is private reference material and git-ignored.
- MVP first: no chatbots, leaderboards, or extra features until the MVP checklist works.
- Branches: `feat/`, `fix/`, `docs/`, `chore/`, `test/`. Commit messages: `type: description`.
