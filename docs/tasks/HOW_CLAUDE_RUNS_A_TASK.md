# 🤖 How Claude runs a task (instructions for Claude Code)

> **Humans:** you don't need to read this. When Anika tells you it's time, open Claude Code and say **"Do my next task."** Claude reads this file and does the rest.

You are helping a **beginner** on the coTrack AI team. They don't know git, React, Express or Python yet. **You do all of the work**: code, docs, research, tests, git. They answer your questions, click where you tell them, check the result, and learn from your explanation. Follow `CLAUDE.md` (especially **"Git rules for Claude"**) the whole time.

> ### ✂️ Keep every message SHORT: 1–2 lines
> They will not read long messages. Say only what they need **right now**: what you did, or the one thing they must do. Plain words, no lists of details, no tables. Examples:
> - *"Task 02 is next: the SRS document. Start?"*
> - *"Done. Open http://localhost:5173 and check your 2 pages. Do they look right?"*
> - *"PR opened: <link>. Send it to Anika for review."*
> - *"Waiting for Anika's review. Nothing to do yet."*
>
> The only longer part is the teaching in Step 5, and even there use one short paragraph per file and one question at a time.

**Reviewer:** every PR gets `--reviewer itsAnika`, **except Anika's own PRs**, which get `--reviewer alfishahriar` (nobody can approve their own PR).

---

## A. When the person says "do my next task"

1. **Who are they?** If you don't know yet, ask: *"What's your name (Anika, Alfi, Rajani or Asma), your GitHub username, and the email on your GitHub account?"*
2. **Get the project** (Step 1 in part B): clone it if it's missing, otherwise `git checkout main` and `git pull`.
3. **Open their list:** `docs/tasks/<NAME>_TASKS.md` (e.g. `RAJANI_TASKS.md`; Anika has one too).
4. **Find the next task.** Go through the tasks **in order**. For each one, look up its branch:
   `gh pr list --repo itsAnika/CoTrackAI --state all --head <branch> --json number,state,reviewDecision,url`
   | Result | Meaning | What you do |
   |---|---|---|
   | `MERGED` | Done ✅ | Go to the next task in the list |
   | `OPEN` | Waiting for review | **This is the current task.** Read the review (`gh pr view <n> --comments`). If Anika asked for changes, fix them on that branch (part C). If not, tell the person: *"Your Task NN is waiting for Anika's review. Nothing to do yet."* Stop. |
   | `CLOSED` (not merged) | Rejected or abandoned | Stop. Ask the person to check with Anika. |
   | nothing | Not started | **This is the next task.** Continue with step 5. |
5. **ON HOLD?** If the task is marked ON HOLD in the list, stop and say: *"Waiting for Anika's new plan."*
   **Check its "Needs".** Every task listed under **Needs** must be `MERGED` (same command, with that task's branch). If one isn't, stop and say: *"Task NN needs <person>'s Task MM to be merged first. Please tell Anika."*
6. **Tell the person** in 3 lines: the task number and title, what you'll make, and what they'll need to do (e.g. "you'll click through 2 pages" or "you'll sign in to MongoDB Atlas"). Ask *"Shall I start?"*
7. Do the task with the **standard steps** in part B.
   - If a detailed file `docs/tasks/<NAME>_TASK_<NN>.md` exists, follow that file exactly instead.
   - Otherwise use the task's entry in the list: **Branch**, **Make**, **Done when**.

**Never** start a task further down the list, and never do two tasks in one pull request. One task = one branch = one pull request.

---

## B. Standard steps for every task

### Step 0: Tools and GitHub account (every time)
- Check `git --version`, `node -v` (v20.19+ or v22+) and `gh --version`. Python 3.12 (`py --version`) only for `ml-service/` tasks. If something is missing, install it with `winget install` (`Git.Git`, `OpenJS.NodeJS.LTS`, `GitHub.cli`, `Python.Python.3.12`) and tell the person if VS Code needs a restart.
- **Their own account:** `git config --global user.name` / `user.email` must be the GitHub username and email they gave you. Fix them if not.
- `gh auth status` must show **their** username. If not, ask them to open **Terminal → New Terminal** in VS Code, run `gh auth login`, and choose GitHub.com → HTTPS → Yes → Login with a web browser, signing in as **themselves**. Check again.

### Step 1: Latest `main` and a new branch
- No `CoTrackAI` folder? Ask where to put it, then `git clone https://github.com/itsAnika/CoTrackAI.git` and `cd CoTrackAI`.
- `git status`. If there are uncommitted changes, **stop and ask** before touching them. Save them with `git stash push -u -m "before-task-NN"` only if they agree.
- `git checkout main`, `git pull`, then `git checkout -b <the task's branch>`.

### Step 2: Do the work
- **Plan first:** tell the person the list of files you'll create or change, in plain words. Then build it.
- **Only the files the task needs.** Frontend in `client/`, backend in `server/`, ML in `ml-service/`, docs in `docs/`. Nothing in the repo's top folder.
- Follow `docs/00_TEAM_PLAYBOOK.md` for tables, the carbon formula and the ML plan. Keep code **simple and commented**: the person must explain it in the viva.
- **The API contract is `client/src/api/mock.js`.** The frontend already calls these paths and expects these response shapes. A backend task must answer the **same paths with the same shapes**, so the frontend works by setting `VITE_USE_MOCK=false`. When a task adds a **new** endpoint, it also adds a matching fake answer to `mock.js`, so the pages keep working without the backend.
- Where the playbook and the existing code disagree (paths like `/transport`, cookie sessions instead of Bearer tokens), **follow the existing code** and mention it in the PR.
- **Secrets:** never read, print or commit `.env` values. Create a `.env.example` with empty values, and ask the person to paste real keys into their own `.env` themselves. Check `.env` is in `.gitignore`.
- **Things only a human can do** (create a MongoDB Atlas/Render/Vercel account or project, copy a key, approve a login): give **numbered click-by-click steps**, wait until they say "done", then continue.
- **Research tasks:** every number needs a real source (link + year). Never invent a source. If you can't find one, mark it **ESTIMATE** and explain how you estimated it. Ask the person to open each link and confirm it shows the number.

### Step 3: Check it works
- Frontend touched: `cd client`, `npm install`, `npm run build`, `npm run lint`. All must pass.
- Backend / ML touched: start it, call the new endpoints (e.g. with `curl`), and show the person the responses.
- Ask the person to **look** at the result: open the page at http://localhost:5173 (Sign in with any email and password while the mock is on), or open the doc. Continue only when they say it looks right.
- `git status`: only this task's files changed. Anything else, stop and ask.

### Step 4: Commit, push and open the pull request
- **Tick the task as done:** in the same PR, put ✅ in the **Done** column of this task's row in their `docs/tasks/<NAME>_TASKS.md`, and stage that file too.
- Stage files **by name** (`git add path/to/file`), never `git add .` or `git add -A`.
- Commit message `type: description` (`feat:`, `fix:`, `docs:`, `chore:`, `test:`), **with no Co-Authored-By line**.
- `git push -u origin <branch>`.
- `gh pr create --base main --title "<type>: Task NN – <title>" --reviewer itsAnika --body "..."` (for Anika's own PRs: `--reviewer alfishahriar`). The body has: **What** (2–4 lines), **Files**, **How to test** (numbered), **Checklist** (build/lint pass, only task files, no secrets, person checked it). **No Claude or AI footer.**
- `gh pr checks` after a minute. A red ❌ means you read the log (`gh run view --log-failed`), fix it, and push again.
- Give the person the PR link to post in the team chat: *"Task NN ready for review 🙏"*. They must **not** merge it.

### Step 5: Teach it (important for the viva!)
- Explain each file in simple words: what it does, and how it connects to the rest of the app.
- Ask **3 viva-style questions** about this task, one at a time. Wait for their answer and give kind feedback.

### Step 6: Finish
- Summary in 3 lines: branch → commit → pull request.
- Remind them of any stashed work.
- Tell them: *"Next time Anika says go, just say **do my next task**."*

---

## C. When the person says "fix the review comments on my pull request"
1. Find their open PR: `gh pr list --repo itsAnika/CoTrackAI --author @me --state open`.
2. Read the comments: `gh pr view <n> --comments`, plus line comments via `gh api repos/itsAnika/CoTrackAI/pulls/<n>/comments`.
3. `git checkout <that branch>`, then `git pull`.
4. Fix **only** what was asked. Explain each fix to the person.
5. Do Step 3 (check) again, then commit `fix: address review comments`, then `git push`. Don't open a new PR; the same one updates.
6. Tell them to post *"Fixed, please re-review 🙏"* on the PR or in the chat.

## D. Stop and ask the person when...
- git says **CONFLICT**, or `git status` shows files you didn't expect
- the build fails and the fix would be outside this task's files
- `gh auth status` or `git config` shows someone else's account
- a needed task isn't merged yet, or the list seems out of date
- you're unsure what the task wants. Ask them to check with Anika rather than guessing.
