# 🤖 Task for Claude Code: Alfi's first pull request

> **Alfi: you only need to do this:** open VS Code → open the Claude Code panel → type:
>
> **Do the task in docs/tasks/ALFI_TASK_01.md from the CoTrackAI repo (https://github.com/itsAnika/CoTrackAI). My GitHub username is ____ and my GitHub email is ____.**
>
> Fill in the blanks with **your own** GitHub username and the email on **your** GitHub account (GitHub → Settings → Emails). Claude does the rest and will stop to ask you things. Human explanation: `docs/05_GITHUB_WORKFLOW.md`.

---

## Instructions for Claude (read all of this before starting)

You are helping **Alfi**, a beginner university student, make a pull request on the team repo `itsAnika/CoTrackAI`. They don't know git. **You run every command for them**, explain briefly what each step does in plain words, and stop to ask whenever this file says so or anything is unexpected.

**Goal:** move Alfi's 4 pages (Transport, Electricity, Food, Activity History) from the `Alfi/` folder into `client/`, connect them in his route file, and delete the `Alfi/` folder.
**Branch name:** `feat/alfi-activity-pages`

### Hard rules (also in the repo's CLAUDE.md, "Git rules for Claude")
1. Commit **only as Alfi**: their own GitHub username and email (Step 0). Never as anyone else.
2. **No Claude attribution:** no `Co-Authored-By: Claude` line in the commit, and no "Generated with Claude Code" (or any Claude/AI footer) in the pull request. Write the commit and PR text exactly as given below.
3. Never commit to, push to, or merge into `main`. Never force-push, never `git reset --hard`, never merge the PR.
4. Touch **only** the files listed in this task. Stage files by name, never `git add .` / `git add -A`.
5. If anything unexpected happens (a conflict, extra changed files, a failing build you can't fix inside these files, a wrong account), **stop and ask Alfi**. Don't improvise.

---

## Step 0: Check Alfi's tools and GitHub account
1. Check the tools exist: `git --version`, `node -v` (needs v20.19+ or v22+), `gh --version`.
   - No `gh`? Ask Alfi to run `winget install GitHub.cli` in PowerShell, then restart VS Code.
2. **Their GitHub account.** Use the username and email Alfi typed in the request. If they didn't give them, **ask now**: "What is your GitHub username, and the email on your GitHub account?"
3. Run `git config --global user.name` and `git config --global user.email`. If they don't match what Alfi gave you, set them:
   `git config --global user.name "<their GitHub username>"` and `git config --global user.email "<their GitHub email>"`.
4. Run `gh auth status`. It must say *Logged in to github.com account **<their username>***.
   - Not logged in, or logged in as someone else (for example `itsAnika`)? Ask Alfi to run `gh auth login` **themselves** (GitHub.com → HTTPS → "Login with a web browser") with **their own** account. Check again afterwards.
5. Tell Alfi: "✅ Your commits will be saved under your GitHub account <username>, so they count as your contribution."

## Step 1: Get the latest project and make your branch
1. Find the project. If Alfi already has a `CoTrackAI` folder, `cd` into it. If not, ask where to put it (e.g. Documents) and run `git clone https://github.com/itsAnika/CoTrackAI.git`, then `cd CoTrackAI`.
2. Run `git status`. If there are uncommitted changes or you're on another branch, **stop and ask Alfi** before doing anything. Never delete their work. If they agree, save it with `git stash push -u -m "before-task-01"`.
3. `git checkout main` then `git pull`.
4. Check that `client/src/pageRoutes/alfi.jsx` exists. If it doesn't, `main` isn't ready yet: **stop** and tell Alfi to ask Anika to merge the "team foundation" pull request first.
5. `git checkout -b feat/alfi-activity-pages`

## Why this task exists (tell Alfi this in 2 sentences)
Alfi's first upload used GitHub's "Add files via upload" button, so his pages landed in a separate `Alfi/` folder that the app never runs. This task moves them to where the app lives (`client/`) and removes the old copy, using real git so his name stays on the history.

About the backend inside `Alfi/backend/`: the team decided to use **Supabase**, not MongoDB, so that code is removed from the repo. **It is not lost:** it stays in git history and in Alfi's own copy on his laptop, so he can reuse ideas when he builds the Supabase backend in `server/` (a later task).

## The files this task touches (nothing else)
| Action | File |
|---|---|
| move | `Alfi/frontend/src/pages/app/ActivityEntryPage.jsx` → `client/src/pages/app/ActivityEntryPage.jsx` |
| move | `Alfi/frontend/src/pages/app/HistoryPage.jsx` → `client/src/pages/app/HistoryPage.jsx` |
| replace | `client/src/pageRoutes/alfi.jsx` |
| delete | everything else in `Alfi/` |

## Step 2: Do the work
1. Check both page files exist: `ls Alfi/frontend/src/pages/app/`. If they're missing, or `client/src/pages/app/ActivityEntryPage.jsx` **already** exists, stop and ask.
2. Move them with git (keeps Alfi's history):
   ```bash
   git mv Alfi/frontend/src/pages/app/ActivityEntryPage.jsx client/src/pages/app/ActivityEntryPage.jsx
   git mv Alfi/frontend/src/pages/app/HistoryPage.jsx client/src/pages/app/HistoryPage.jsx
   ```
3. Delete the rest of the old folder: `git rm -r -q Alfi`. Before running it, tell Alfi: "This removes the old uploaded copy from the repo. Your own laptop copy and git history keep it."
   - If there is a `.env` file inside `Alfi/` on his laptop, it's not in git; leave it alone and remind him to keep it private.
4. Replace the route file (this is what makes the sidebar links open his pages):

**Create `client/src/pageRoutes/alfi.jsx`** with exactly this content:
```jsx
/*
 * Alfi's pages: Transport, Electricity, Food, Activity history.
 * Add one { path, element } line per page. Only Alfi edits this file.
 */
import { useSearchParams } from 'react-router-dom'
import { APP_ROUTES } from '../components/app/appRoutes'
import ActivityEntryPage from '../pages/app/ActivityEntryPage'
import HistoryPage from '../pages/app/HistoryPage'

/* The entry form starts fresh (new state) when switching between a new entry and editing a record. */
// oxlint-disable-next-line react/only-export-components -- tiny helper used only by this route list
function EntryRoute({ category }) {
  const [params] = useSearchParams()
  return <ActivityEntryPage key={`${category}:${params.get('edit') || 'new'}`} category={category} />
}

const alfiRoutes = [
  { path: APP_ROUTES.transport, element: <EntryRoute category="transport" /> },
  { path: APP_ROUTES.electricity, element: <EntryRoute category="electricity" /> },
  { path: APP_ROUTES.food, element: <EntryRoute category="food" /> },
  { path: APP_ROUTES.history, element: <HistoryPage /> },
]

export default alfiRoutes
```
   `EntryRoute` reuses one page component for 3 categories. The `key` makes React start the form fresh when you switch between "new entry" and "edit an old entry".

## Step 3: Check that it works
1. `cd client`, then `npm install`, `npm run build` (must say *built*), and `npm run lint` (no errors).
   - If the build fails, fix it **only** inside this task's files. If you can't, stop and ask.
2. Run `git status` from the repo root. It must show **only** the files this task lists. Anything else? Stop and ask.
3. Start the app with `npm run dev` (in the background) and ask Alfi to open **http://localhost:5173**, click **Sign in**, use any email and password, and check:
   - [ ] **Transport**: add a bus trip (e.g. 12 km). It saves and shows the kg CO₂e.
   - [ ] **Electricity**: add kWh, then try the bill-amount option.
   - [ ] **Food**: add a meal.
   - [ ] **Activity history**: the new entries are there; **edit** one and **delete** one.
   - [ ] The **Dashboard** numbers change after adding an entry.
   - [ ] Switch **EN/বাংলা** and dark mode once on a page.
4. Ask Alfi: "Do all your pages look right?" Continue only after they say yes. Then stop the dev server.

## Step 4: Commit, push and open the pull request
Run these from the repo root, **exactly** like this (no Claude co-author line):
```bash
git add client/src/pageRoutes/alfi.jsx   # the moves and the deletion are already staged by git mv / git rm
git status            # show Alfi: only this task's files, all "new file" / "renamed" / "deleted" / "modified" as expected
git commit -m "feat: move Alfi's activity pages into client and remove Alfi folder" -m "Transport, Electricity, Food and Activity History now live in client/ and are connected in pageRoutes/alfi.jsx. The old uploaded Alfi/ folder (including the MongoDB backend; the team uses Supabase) is removed."
git push -u origin feat/alfi-activity-pages
```
Then open the PR (no Claude footer in the text):
```bash
gh pr create --base main --title "feat: Alfi's activity pages in client (Transport, Electricity, Food, History)" --reviewer itsAnika --body "$(cat <<'BODY'
## What
Moves Alfi's 4 pages from the uploaded `Alfi/` folder into `client/`, connects them in `pageRoutes/alfi.jsx`, and removes `Alfi/` (the MongoDB backend is not used; the team uses Supabase).

## Files
- moved: `client/src/pages/app/ActivityEntryPage.jsx`, `client/src/pages/app/HistoryPage.jsx`
- changed: `client/src/pageRoutes/alfi.jsx`
- deleted: `Alfi/`

## How to test
1. `gh pr checkout <this PR number>`, then `cd client && npm install && npm run dev`
2. Open http://localhost:5173, Sign in with any email and password
3. Transport / Electricity / Food: add an entry each
4. Activity history: entries appear, edit and delete work

## Checklist
- [x] Branch made from the latest `main`
- [x] `npm run build` and `npm run lint` pass
- [x] Only the files listed above changed, all inside `client/`
- [x] No `.env`, keys or passwords in the diff
- [x] I looked at my pages in `npm run dev`
- [x] I can explain every file in this PR
BODY
)"
```
Show Alfi the PR link and tell them: "Send this link in the team chat: *PR ready for review 🙏*. Don't merge it yourself; Anika reviews and merges."

Afterwards check the PR's **Checks** with `gh pr checks`. If the build check is red ❌, read the log (`gh run view --log-failed`), fix it inside this task's files, commit with `fix: ...`, and push again. Same rules.

## Step 5: Explain it to Alfi (important for the viva!)
Open each file and explain it in simple words: what `ActivityEntryPage` shows for each category and how it saves (`api('/activities', …)`), how `HistoryPage` loads, edits and deletes entries, and what `alfi.jsx` does. Mention that the app currently talks to a fake backend (`client/src/api/mock.js`) and will talk to his real Express + Supabase server later.
Then ask Alfi these questions **one at a time**, wait for their answer, and give kind feedback:
1. "Where does the kg CO₂e number come from when you save a bus trip?" (quantity × emission factor for that mode; today the fake mock API computes it, later the Express server will)
2. "Why is there one ActivityEntryPage for three categories instead of three pages?" (same form logic, the `category` prop changes the fields; less code to maintain)
3. "What does `git mv` do that deleting and re-adding the file wouldn't?" (git records it as a move, so the file's history stays connected)

## Step 6: Finish
- Tell Alfi what happened, in 3 lines (branch → commit → pull request).
- If they had stashed work in Step 1, remind them it's saved (`git stash list`) and ask before restoring it.
- Remind them: "If Anika asks for changes on the PR, just tell me: **fix the review comments on my pull request**."

---

### If something goes wrong (for Claude)
| Problem | What to do |
|---|---|
| `git pull` or anything says **CONFLICT** | Stop. Run `git status`, show Alfi, and ask them to message Anika. Don't resolve it by deleting anything. |
| Push says **permission denied / 403** | Alfi isn't a collaborator yet, or `gh` is logged in as the wrong account. Check `gh auth status`. If it's right, ask them to accept the invite email from GitHub (or ask Anika to invite them). |
| Push says **protected branch** | You're on `main`: never push there. `git checkout -b feat/alfi-activity-pages` and continue on the branch. |
| The file to move or create already exists, or looks different | Stop and ask. Someone may have changed `main`. |
