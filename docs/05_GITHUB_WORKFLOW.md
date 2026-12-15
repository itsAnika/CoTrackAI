# 🧭 How we use GitHub (the simple version)

> **For:** all four of us. You don't need to understand git deeply. **Claude Code runs git for you**, and this page explains what it's doing and why.
> **Time to read:** 10 minutes.

---

## 1. The five words you need

| Word | Think of it as… | In our project |
|---|---|---|
| **`main`** | The **final, shared copy** of the project. Like the version of a group report that you hand in. | What the examiners see. Nobody edits it directly. |
| **Branch** | **Your own photocopy** of `main` to work on. Mess it up as much as you like; `main` is safe. | `feat/rajani-pages`, `fix/login-error` … |
| **Commit** | A **save point** with a label ("added Forecast page"). It's stamped with **your name**, and that's what counts as your contribution. | Claude makes it for you, under your GitHub account. |
| **Pull request (PR)** | A **request to add your photocopy's changes into `main`**: "please check my work and add it". | Claude opens it; a teammate reviews it. |
| **Review** | A teammate **looks at your PR**, tries it, and clicks **Approve** or **Request changes**. | Usually Anika, but everyone reviews sometimes. |

```
main ──●────────────●──────────────●──►      (the shared, handed-in copy)
        \          / ← merge after review
         ●──●──●──●     feat/rajani-pages   (your branch: your save points)
```

---

## 2. What went wrong (nobody's fault; GitHub is confusing)

| What happened | Why it was a problem |
|---|---|
| Files were added with GitHub's **"Add files via upload"** button | Uploading skips git, so files landed in the **wrong folders** (an `Alfi/` folder, and 28 files in the top folder instead of `client/`). The app can't see them there. |
| A pull request was **merged by the same person who made it** | Nobody checked it, so the wrong-folder files went straight into `main`. |
| Commit messages said only "Add files via upload" | Nobody can tell what changed, and the examiner can't either. |
| A whole **MongoDB** backend was uploaded into an `Alfi/` folder | It now lives properly in `server/` (Alfi's Task 00), and the team kept MongoDB. The `Alfi/` folder is gone. |

**Good news:** Asma already fixed her part properly in PR #4. 👏 Everything else gets fixed by the tasks below.

### What's in place now so it can't happen again
- **`main` is protected.** GitHub now *refuses* direct changes. Every change needs a PR plus **1 approval** from someone else, including Anika.
- **Automatic build check.** Every PR is built by GitHub automatically. A **red ❌** means it's broken and can't be merged; a **green ✅** means it builds.
- **Claude follows written git rules** (in `CLAUDE.md`), so it won't push to `main`, merge, or put files in the wrong place.

---

## 3. The one rule

> ### You never touch `main`. Claude makes a branch, a commit and a pull request, under **your** GitHub account.

That's it. No uploading, no merging your own PR, no editing on the GitHub website.

---

## 4. How to do a task (every time)

### First time only: setup (≈15 min)
1. Install **Git** (<https://git-scm.com/download/win>), **Node.js LTS** (<https://nodejs.org>) and **VS Code** with the **Claude Code** extension.
2. Install the **GitHub command-line tool**: open PowerShell and run `winget install GitHub.cli`.
3. Log in **as yourself**: run `gh auth login`, then choose GitHub.com → HTTPS → Login with a web browser. Use **your own** GitHub account, not anyone else's.
4. Have ready: **your GitHub username** and the **email on your GitHub account** (GitHub → Settings → Emails). Claude will ask for them, so your commits count for **you**.

### Every task
Your tasks are listed in order in `docs/tasks/YOURNAME_TASKS.md`. **Wait until Anika says go**, then:
1. Open VS Code with your project folder (or an empty folder the first time; Claude downloads the project for you).
2. Open the **Claude Code** panel.
3. Type:
   > **Do my next task. My name is ____, my GitHub username is ____ and my GitHub email is ____.**

   The **very first time** (no project on your laptop yet), type this instead:
   > **Download https://github.com/itsAnika/CoTrackAI into this folder, then do my next task following docs/tasks/HOW_CLAUDE_RUNS_A_TASK.md. My name is ____, my GitHub username is ____ and my GitHub email is ____.**
4. Claude finds your next task by itself (it checks which of your pull requests are already merged), does all the work, and will:
   - ✅ check your GitHub login and name,
   - ✅ get the latest `main` and make your branch,
   - ✅ add your files,
   - ✅ build and test, then **ask you to look at your pages** in the browser,
   - ✅ commit (as you, with **no** Claude name in it), push, and open the PR,
   - ✅ explain your code to you and ask you 3 viva questions.
5. Send the PR link to the team chat: *"PR ready for review 🙏"*.
6. If the reviewer asks for changes, tell Claude: **"Fix the review comments on my pull request."**

### If something looks wrong
- Claude says **"conflict"** or anything scary → **stop**, screenshot it, post it in the team chat. Don't let anyone force anything.
- **Red ❌** on your PR → tell Claude: *"The build check failed on my PR, please look and fix it."*
- Stuck for 30 minutes → ask in the chat. Asking early is good teamwork.

---

## 5. How to review someone's PR (reviewer checklist)

Open the PR on GitHub, then go through this list:

- [ ] **Files changed** tab: only the files their task lists. Everything inside `client/` (or `docs/`). **Nothing** in the top folder, no `node_modules`, no `.env`, no `Alfi/`-style extra folders.
- [ ] **Checks** tab: green ✅.
- [ ] **Branch name** is `feat/…`, `fix/…` and so on, and the **description** says what and how to test.
- [ ] **Author** is them (their avatar), and there's **no** "Co-Authored-By: Claude" line.
- [ ] **Try it**, from the project folder:
  ```bash
  gh pr checkout <PR number>
  cd client
  npm install
  npm run dev
  ```
  Then open <http://localhost:5173>, sign in with any email, and click their pages. Afterwards run `git checkout main` to go back.
- [ ] Or ask your own Claude: *"Review pull request #N against docs/05_GITHUB_WORKFLOW.md section 5. Don't change anything."*

Then, at the top right of the **Files changed** tab, click **Review changes**:
- **Approve** → then **Squash and merge** → **Delete branch**.
- **Request changes** → write one kind, specific comment.

**Comment templates (copy-paste):**
- ✅ *"Looks great! Pages work, files are in the right place. Approving 🎉"*
- 🔧 *"Nice work! One thing: `ForecastPage.jsx` is in the top folder. It needs to be in `client/src/pages/app/`. Can you ask Claude to move it?"*
- ❓ *"What does this line do? I want to make sure I understand it before the viva."*

---

## 6. Who reviews whom

| PR from | Reviewer |
|---|---|
| Alfi, Asma, Rajani | Anika |
| Anika | anyone else (GitHub won't let her approve her own) |

Swap reviewers sometimes so everyone learns to read code.
