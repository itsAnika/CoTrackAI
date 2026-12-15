# coTrack AI: notes for Claude Code

Student Software Engineering project (4 beginners, 8 weeks). Personal carbon-footprint tracker localized for **Bangladesh**.
Full shared reference: `docs/00_TEAM_PLAYBOOK.md` (stack, tables, API contract, formula, ML plan). Read it before planning any task.

## Stack
- `client/`: React + Vite + Tailwind CSS + React Router + Recharts → Vercel
- `server/`: Node.js + Express + MongoDB Atlas (Mongoose) → Render
- `ml-service/`: Python 3.12 + FastAPI + scikit-learn + pandas → Render
- Database/Auth: MongoDB Atlas (free M0) via Mongoose; login = bcrypt-hashed passwords + a JWT in an httpOnly cookie. The browser talks only to `server/`; only `server/` talks to MongoDB and `ml-service/`.

## Rules
- The team is learning. Prefer the **simplest readable solution** over clever or abstract code. Explain non-obvious lines with short comments.
- For non-trivial tasks, propose a plan and list the files to touch before writing code.
- Follow the API paths, table names and error shape in `docs/00_TEAM_PLAYBOOK.md`. If a change to them is needed, say so explicitly.
- Every server query on user data must filter by the signed-in user's id (`req.user._id`).
- Carbon: `kg_co2e = quantity × kg_co2e_per_unit`; units must match; store kg with 2 decimals.
- ML claims must be compared against the last-week baseline (MAE, RMSE, R², time-based split).
- Never read, print or commit `.env` values or keys. `ref/` is private reference material and git-ignored.
- MVP first: no chatbots, leaderboards, or extra features until the MVP checklist works.
- Branches: `feat/`, `fix/`, `docs/`, `chore/`, `test/`. Commit messages: `type: description`.
- Pages: each person adds their signed-in pages to their own file in `client/src/pageRoutes/` (never edit someone else's).

## "Do my next task"
Teammates are beginners and Claude does the whole task for them (code, docs, git). **Keep every message to them 1–2 short lines**; they will not read long replies. When someone says **"do my next task"** (or "fix the review comments on my pull request"), follow `docs/tasks/HOW_CLAUDE_RUNS_A_TASK.md`, using their list `docs/tasks/<NAME>_TASKS.md`. One task = one branch = one pull request, in list order.

## Git rules for Claude (the team are git beginners, so YOU run git for them, carefully)
Full explanation for humans: `docs/05_GITHUB_WORKFLOW.md`. Task files: `docs/tasks/`.
1. **Their own GitHub account, every time.** Before any commit, ask the person for THEIR GitHub username and the email on THEIR GitHub account. Run `git config user.name` / `git config user.email` and fix them if they differ (`git config --global ...`). Run `gh auth status` and make sure it shows THEIR username; if not, have them run `gh auth login` themselves. Never commit as someone else.
2. **No Claude attribution.** Never add `Co-Authored-By: Claude …` to commit messages, and never add "Generated with Claude Code" (or any Claude/AI footer) to pull request text. Commits must show only the student as author.
3. **Never touch `main` directly.** Always `git checkout main && git pull`, then `git checkout -b <type>/<short-name>`. Never commit to, push to, or merge into `main`. Never force-push (`--force`), never `git reset --hard`, never rewrite history.
4. **Never merge pull requests.** The person opens it; a teammate reviews it; a human merges it.
5. **Only touch the files the task names.** Frontend files live in `client/`; nothing goes in the repo's top folder. Never commit `node_modules/`, `dist/`, `.env` or anything in `ref/`. Stage files by name (`git add path/to/file`), never `git add .` or `git add -A`.
6. **Check before committing:** `cd client && npm install && npm run build && npm run lint` must pass, and the person must look at their pages in `npm run dev`.
7. **Open the pull request with `gh pr create`**, base `main`, filled-in description (What / How to test / Checklist), and `--reviewer itsAnika` (Anika's own PRs: `--reviewer alfishahriar`).
8. **Stop and ask the person** on anything unexpected: a merge conflict, a failing build you can't fix within the task's files, a wrong git identity, files changed that the task didn't mention. Never "fix" it by deleting their work.
9. **Never use or suggest GitHub's "Add files via upload" button.**
10. After finishing, explain each file to the person in simple words, so they can defend it in the viva.
