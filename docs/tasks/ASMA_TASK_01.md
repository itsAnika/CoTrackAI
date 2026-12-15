# 🤖 Task for Claude Code: Asma's first pull request

> **Asma: you only need to do this:** open VS Code → open the Claude Code panel → type:
>
> **Do the task in docs/tasks/ASMA_TASK_01.md from the CoTrackAI repo (https://github.com/itsAnika/CoTrackAI). My GitHub username is ____ and my GitHub email is ____.**
>
> Fill in the blanks with **your own** GitHub username and the email on **your** GitHub account (GitHub → Settings → Emails). Claude does the rest and will stop to ask you things. Human explanation: `docs/05_GITHUB_WORKFLOW.md`.

---

## Instructions for Claude (read all of this before starting)

You are helping **Asma**, a beginner university student, make a pull request on the team repo `itsAnika/CoTrackAI`. They don't know git. **You run every command for them**, explain briefly what each step does in plain words, and stop to ask whenever this file says so or anything is unexpected.

**Goal:** add Asma's 3 remaining pages (Monthly goal, Monthly report, Notifications) to `client/` and connect all 5 of her pages in her route file.
**Branch name:** `feat/asma-plan-pages`

### Hard rules (also in the repo's CLAUDE.md, "Git rules for Claude")
1. Commit **only as Asma**: their own GitHub username and email (Step 0). Never as anyone else.
2. **No Claude attribution:** no `Co-Authored-By: Claude` line in the commit, and no "Generated with Claude Code" (or any Claude/AI footer) in the pull request. Write the commit and PR text exactly as given below.
3. Never commit to, push to, or merge into `main`. Never force-push, never `git reset --hard`, never merge the PR.
4. Touch **only** the files listed in this task. Stage files by name, never `git add .` / `git add -A`.
5. If anything unexpected happens (a conflict, extra changed files, a failing build you can't fix inside these files, a wrong account), **stop and ask Asma**. Don't improvise.

---

## Step 0: Check Asma's tools and GitHub account
1. Check the tools exist: `git --version`, `node -v` (needs v20.19+ or v22+), `gh --version`.
   - No `gh`? Ask Asma to run `winget install GitHub.cli` in PowerShell, then restart VS Code.
2. **Their GitHub account.** Use the username and email Asma typed in the request. If they didn't give them, **ask now**: "What is your GitHub username, and the email on your GitHub account?"
3. Run `git config --global user.name` and `git config --global user.email`. If they don't match what Asma gave you, set them:
   `git config --global user.name "<their GitHub username>"` and `git config --global user.email "<their GitHub email>"`.
4. Run `gh auth status`. It must say *Logged in to github.com account **<their username>***.
   - Not logged in, or logged in as someone else (for example `itsAnika`)? Ask Asma to run `gh auth login` **themselves** (GitHub.com → HTTPS → "Login with a web browser") with **their own** account. Check again afterwards.
5. Tell Asma: "✅ Your commits will be saved under your GitHub account <username>, so they count as your contribution."

## Step 1: Get the latest project and make your branch
1. Find the project. If Asma already has a `CoTrackAI` folder, `cd` into it. If not, ask where to put it (e.g. Documents) and run `git clone https://github.com/itsAnika/CoTrackAI.git`, then `cd CoTrackAI`.
2. Run `git status`. If there are uncommitted changes or you're on another branch, **stop and ask Asma** before doing anything. Never delete their work. If they agree, save it with `git stash push -u -m "before-task-01"`.
3. `git checkout main` then `git pull`.
4. Check that `client/src/pageRoutes/asma.jsx` exists. If it doesn't, `main` isn't ready yet: **stop** and tell Asma to ask Anika to merge the "team foundation" pull request first.
5. `git checkout -b feat/asma-plan-pages`

## About these pages (tell Asma this)
Asma's **Profile** and **Emission factors** pages are already in `client/` from her earlier pull request, great work. 🎉 This task adds her other 3 pages. They are starter versions with **sample numbers** and a "preview" banner until the backend exists. Notifications is a new page: a list of alerts (spikes, goal progress, tips, report ready) that link to the right page.

## The files this task touches (nothing else)
| Action | File |
|---|---|
| create | `client/src/pages/app/GoalPage.jsx` |
| create | `client/src/pages/app/ReportPage.jsx` |
| create | `client/src/pages/app/NotificationsPage.jsx` |
| replace | `client/src/pageRoutes/asma.jsx` (keeps Profile and Factors, adds the 3 new ones) |

## Step 2: Do the work
If any of the 3 page files **already** exists, stop and ask. Otherwise create each file with **exactly** the content below (use your file-writing tool; don't retype by hand).

**Create `client/src/pages/app/GoalPage.jsx`** with exactly this content:
```jsx
/*
 * Monthly goal page (Asma).
 * UI-only preview with sample figures (moved unchanged from the old PreviewPages.jsx).
 */
import { useState } from 'react'
import { AppPage } from '../../components/app/AppLayout'
import { PreviewNotice, rangeCls, useInactive, usePreview } from '../../components/app/preview'
import { btn, cx } from '../../components/app/styles'
import { Bar, Card, CardHead, CardSub, CardTitle, Chip, IconTile, Li, LiTitle, PageHead } from '../../components/app/ui'

export default function GoalPage() {
  const { app, L } = usePreview()
  const g = app.goal
  const [pct, setPct] = useState(15)
  const inactive = useInactive()
  const target = Math.round(265 * (1 - pct / 100))
  return (
    <AppPage art="app-goal" artTitle={g.artTitle} artText={g.artText}>
      <PageHead title={g.title} lead={g.lead} />
      <PreviewNotice />
      <Card>
        <CardHead>
          <CardTitle>{g.yourGoal}</CardTitle>
          <Chip tone="sage">{g.active}</Chip>
        </CardHead>
        <div className="flex flex-col gap-[6px]">
          <div className="flex justify-between">
            <label htmlFor="gPct" className="text-[13.5px] font-semibold text-ink-2">{g.reduceBy}</label>
            <strong className="tabular-nums">{L(pct)}%</strong>
          </div>
          <input id="gPct" type="range" min="5" max="50" step="1" value={pct} onChange={(e) => setPct(+e.target.value)} className={rangeCls} />
          <span className="text-[12.5px] text-muted">{g.hint}</span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[[g.lastMonth, 265, false], [g.target, target, true], [g.toCut, 265 - target, false]].map(([label, v, hi]) => (
            <div key={label} className={cx('flex flex-col items-start gap-[2px] rounded-2xl px-[14px] py-3', hi ? 'bg-sage-50' : 'bg-canvas')}>
              <span className="text-[13px] text-muted">{label}</span>
              <strong className="font-display text-[20px] tabular-nums">{L(v)} {app.units.kg}</strong>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-[10px]">
          <button type="button" className={btn('primary')} onClick={inactive.onClick}>{g.saveGoal}</button>
        </div>
        {inactive.note && <div className="mt-2 text-right">{inactive.note}</div>}
      </Card>
      <Card>
        <CardHead>
          <CardTitle>{g.progress}</CardTitle>
          <Chip tone="coral">{g.above}</Chip>
        </CardHead>
        <Bar pct={100} height="h-4" className="" />
        <CardSub as="p" className="m-0 mt-[10px]">{g.usedOf}</CardSub>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[['transport', 'bus', 62], ['electricity', 'bolt', 139], ['food', 'bowl', 97]].map(([c, icon, v]) => (
            <Li key={c}>
              <IconTile tone={c} icon={icon} />
              <div>
                <LiTitle>{app.categories[c]}</LiTitle>
                <div className="text-[13px] text-muted tabular-nums">{L(v)} {app.units.kg} <span className="text-danger">▲</span></div>
              </div>
            </Li>
          ))}
        </div>
      </Card>
    </AppPage>
  )
}
```

**Create `client/src/pages/app/ReportPage.jsx`** with exactly this content:
```jsx
/*
 * Monthly report page (Asma).
 * UI-only preview with sample figures (moved unchanged from the old PreviewPages.jsx).
 */
import { getArt } from '../../assets/illustrations'
import { AppPage } from '../../components/app/AppLayout'
import { Donut } from '../../components/app/charts'
import { CAT_LEGEND, PreviewNotice, useInactive, usePreview } from '../../components/app/preview'
import { btn, cx } from '../../components/app/styles'
import { CardSub, Legend, List, PageHead, Stat, Svg } from '../../components/app/ui'
import { BrandMark, BrandName, InlineSvg } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'

export default function ReportPage() {
  const { app, pv, L, lang, theme } = usePreview()
  const r = pv.report
  const { user } = useAuth()
  const inactive = useInactive()
  const kg = app.units.kg
  const rows = [['transport', 'bg-cat-transport', 62], ['electricity', 'bg-cat-electricity', 139], ['food', 'bg-cat-food', 97]]
  return (
    <AppPage art="app-report" artTitle={r.artTitle} artText={r.artText}>
      <PageHead
        title={r.title}
        lead={r.lead}
        action={
          <button type="button" className={btn('primary')} onClick={inactive.onClick}>
            <Svg name="download" size={18} />
            {r.download}
          </button>
        }
      />
      {inactive.note}
      <PreviewNotice />
      <article className="rounded-[20px] bg-surface p-7 shadow-card">
        <div className="mb-[18px] flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
          <span translate="no" className="inline-flex items-center gap-[10px] font-brand text-[19px] font-extrabold tracking-[-0.02em] text-ink">
            <BrandMark />
            <BrandName />
          </span>
          <div className="text-right">
            <div className="font-display font-bold">{r.heading}</div>
            <CardSub>{r.period(user?.name || '')}</CardSub>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-[14px] sm:grid-cols-4">
          <Stat flat tone="sage" label={r.total} value={L(297)} unit={kg} />
          <Stat flat border label={r.target} value={L(226)} unit={kg} />
          <Stat flat tone="lav" label={r.forecast} value={L(341)} unit={kg} />
          <Stat flat tone="cream" label={r.anomalies} value={L(1)} />
        </div>
        <div className="mt-5 grid grid-cols-1 gap-4">
          <div>
            <h3 className="m-0 mb-[10px] font-display text-[15px] leading-[1.2] tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">{r.breakdown}</h3>
            <div className="grid grid-cols-[130px_1fr] items-center gap-[14px]">
              <Donut values={{ transport: 62, electricity: 139, food: 97 }} total={297} ariaLabel={app.dashboard.breakdownAria} centerLabel={app.units.kgCo2e} />
              <List>
                {rows.map(([c, color, v]) => (
                  <div key={c} className="flex justify-between text-[14px]">
                    <span><i className={cx('mr-2 inline-block size-[10px] rounded-[3px]', color)} />{app.categories[c]}</span>
                    <strong className="tabular-nums">{L(v)} {kg}</strong>
                  </div>
                ))}
              </List>
            </div>
          </div>
          <div>
            <h3 className="m-0 mb-[10px] font-display text-[15px] leading-[1.2] tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">{r.anomalies}</h3>
            <p className="m-0 mb-2 text-[14px]">{r.anomalyLine}</p>
            <h3 className="mt-4 mb-[10px] font-display text-[15px] leading-[1.2] tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">{r.topRecs}</h3>
            {r.recs.map(([line, save]) => (
              <p key={line} className="m-0 mb-[6px] text-[14px]">{line} <span className="text-forest-deep">{save}</span></p>
            ))}
          </div>
        </div>
        <div className="mt-5">
          <h3 className="m-0 mb-[10px] font-display text-[15px] leading-[1.2] tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">{r.weekly}</h3>
          <InlineSvg svg={getArt('chart-report', theme, lang)} />
          <Legend items={CAT_LEGEND(app)} />
        </div>
        <p className="m-0 mt-4 border-t border-line pt-3 text-[13.5px] text-muted">{r.footer}</p>
      </article>
    </AppPage>
  )
}
```

**Create `client/src/pages/app/NotificationsPage.jsx`** with exactly this content:
```jsx
/*
 * Notifications page (Asma). UI-only preview with sample items, in the same style as the other
 * preview pages. Later it will read GET /api/notifications (built on the fly from new anomalies,
 * goal progress and the top recommendation; see docs/00_TEAM_PLAYBOOK.md §5).
 */
import { useState } from 'react'
import { AppPage } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import { PreviewNotice, usePreview } from '../../components/app/preview'
import { btn } from '../../components/app/styles'
import { BtnLink, Card, CardHead, CardSub, CardTitle, Chip, IconTile, Li, LiEnd, LiSub, LiTitle, List, PageHead } from '../../components/app/ui'

/* What each notification type looks like and where "Open" goes. */
const KIND = {
  anomaly: { tone: 'coral', icon: 'alert', to: APP_ROUTES.anomalies },
  goal: { tone: 'creamSoft', icon: 'target', to: APP_ROUTES.goal },
  tip: { tone: 'transport', icon: 'list', to: APP_ROUTES.recommendations },
  report: { tone: 'lav', icon: 'file', to: APP_ROUTES.report },
}

export default function NotificationsPage() {
  const { pv, L } = usePreview()
  const n = pv.notifications
  // Sample state: the first two items start unread.
  const [read, setRead] = useState([2, 3])
  const unread = n.items.length - read.length

  return (
    <AppPage art="app-anomalies" artTitle={n.artTitle} artText={n.artText}>
      <PageHead
        title={n.title}
        lead={n.lead}
        action={
          <button type="button" className={btn('ghost')} disabled={unread === 0} onClick={() => setRead(n.items.map((_, i) => i))}>
            {n.markAll}
          </button>
        }
      />
      <PreviewNotice />
      <Card>
        <CardHead>
          <CardTitle>{n.title}</CardTitle>
          {unread > 0 && <Chip tone="coral">{L(unread)} {n.unread}</Chip>}
        </CardHead>
        <List>
          {n.items.map(([kind, title, text, when], i) => {
            const k = KIND[kind]
            const isUnread = !read.includes(i)
            return (
              <Li key={title} surface={!isUnread}>
                <IconTile tone={k.tone} icon={k.icon} />
                <div className="min-w-0 flex-1">
                  <LiTitle>
                    {isUnread && <span className="mr-2 inline-block size-2 rounded-full bg-danger align-middle" aria-hidden="true" />}
                    {title}
                  </LiTitle>
                  <LiSub>{text}</LiSub>
                  <CardSub>{when}</CardSub>
                </div>
                <LiEnd>
                  <BtnLink to={k.to} variant="ghostSurface" size="sm">{n.open}</BtnLink>
                </LiEnd>
              </Li>
            )
          })}
        </List>
      </Card>
    </AppPage>
  )
}
```

Then **replace `client/src/pageRoutes/asma.jsx`** with this:

**Create `client/src/pageRoutes/asma.jsx`** with exactly this content:
```jsx
/*
 * Asma's pages: Profile, Emission factors, Monthly goal, Notifications, Monthly report.
 * Add one { path, element } line per page. Only Asma edits this file.
 */
import { APP_ROUTES } from '../components/app/appRoutes'
import FactorsPage from '../pages/app/FactorsPage'
import GoalPage from '../pages/app/GoalPage'
import NotificationsPage from '../pages/app/NotificationsPage'
import ProfilePage from '../pages/app/ProfilePage'
import ReportPage from '../pages/app/ReportPage'

const asmaRoutes = [
  { path: APP_ROUTES.profile, element: <ProfilePage /> },
  { path: APP_ROUTES.factors, element: <FactorsPage /> },
  { path: APP_ROUTES.goal, element: <GoalPage /> },
  { path: APP_ROUTES.notifications, element: <NotificationsPage /> },
  { path: APP_ROUTES.report, element: <ReportPage /> },
]

export default asmaRoutes
```

## Step 3: Check that it works
1. `cd client`, then `npm install`, `npm run build` (must say *built*), and `npm run lint` (no errors).
   - If the build fails, fix it **only** inside this task's files. If you can't, stop and ask.
2. Run `git status` from the repo root. It must show **only** the files this task lists. Anything else? Stop and ask.
3. Start the app with `npm run dev` (in the background) and ask Asma to open **http://localhost:5173**, click **Sign in**, use any email and password, and check:
   - [ ] Sidebar → **Monthly goal**: the goal and progress show.
   - [ ] **Monthly report**: the report summary and charts show.
   - [ ] **Notifications**: the alert list shows; each **Open** button goes to the right page.
   - [ ] **Profile** and **Emission factors** still work (save the profile once).
   - [ ] Switch **EN/বাংলা** and dark mode once on each page.
4. Ask Asma: "Do all your pages look right?" Continue only after they say yes. Then stop the dev server.

## Step 4: Commit, push and open the pull request
Run these from the repo root, **exactly** like this (no Claude co-author line):
```bash
git add client/src/pages/app/GoalPage.jsx client/src/pages/app/ReportPage.jsx client/src/pages/app/NotificationsPage.jsx client/src/pageRoutes/asma.jsx
git status            # show Asma: only this task's files, all "new file" / "renamed" / "deleted" / "modified" as expected
git commit -m "feat: add Asma's goal, report and notifications pages" -m "Monthly goal, Monthly report and Notifications pages with sample data (preview banner), connected in pageRoutes/asma.jsx with Profile and Factors."
git push -u origin feat/asma-plan-pages
```
Then open the PR (no Claude footer in the text):
```bash
gh pr create --base main --title "feat: Asma's Monthly goal, Monthly report and Notifications pages" --reviewer itsAnika --body "$(cat <<'BODY'
## What
Adds Asma's Monthly goal, Monthly report and Notifications pages with sample data (preview banner) and connects them in `pageRoutes/asma.jsx` next to Profile and Emission factors.

## Files
- new: `GoalPage.jsx`, `ReportPage.jsx`, `NotificationsPage.jsx` in `client/src/pages/app/`
- changed: `client/src/pageRoutes/asma.jsx`

## How to test
1. `gh pr checkout <this PR number>`, then `cd client && npm install && npm run dev`
2. Open http://localhost:5173, Sign in with any email and password
3. Open Monthly goal, Monthly report and Notifications from the sidebar
4. Notifications: each Open button goes to the right page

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
Show Asma the PR link and tell them: "Send this link in the team chat: *PR ready for review 🙏*. Don't merge it yourself; Anika reviews and merges."

Afterwards check the PR's **Checks** with `gh pr checks`. If the build check is red ❌, read the log (`gh run view --log-failed`), fix it inside this task's files, commit with `fix: ...`, and push again. Same rules.

## Step 5: Explain it to Asma (important for the viva!)
Open each page and explain it in simple words: what each section shows, where the sample numbers come from (`usePreview` and `client/src/i18n/preview.js`), and which parts will later come from the API. Explain `asma.jsx` (a list of address → page) and why each person has their own route file (no merge conflicts).
Then ask Asma these questions **one at a time**, wait for their answer, and give kind feedback:
1. "How does the monthly report become a PDF without any PDF library?" (the page is styled for printing; the browser's Print → Save as PDF makes the file)
2. "What are the two ways a user can set a monthly goal?" (a % reduction from last month, or a kg CO₂e cap)
3. "Where do the notifications come from right now, and later?" (now sample data in `i18n/preview.js`; later `GET /api/notifications`, built from spikes, goal progress and the top tip)

## Step 6: Finish
- Tell Asma what happened, in 3 lines (branch → commit → pull request).
- If they had stashed work in Step 1, remind them it's saved (`git stash list`) and ask before restoring it.
- Remind them: "If Anika asks for changes on the PR, just tell me: **fix the review comments on my pull request**."

---

### If something goes wrong (for Claude)
| Problem | What to do |
|---|---|
| `git pull` or anything says **CONFLICT** | Stop. Run `git status`, show Asma, and ask them to message Anika. Don't resolve it by deleting anything. |
| Push says **permission denied / 403** | Asma isn't a collaborator yet, or `gh` is logged in as the wrong account. Check `gh auth status`. If it's right, ask them to accept the invite email from GitHub (or ask Anika to invite them). |
| Push says **protected branch** | You're on `main`: never push there. `git checkout -b feat/asma-plan-pages` and continue on the branch. |
| The file to move or create already exists, or looks different | Stop and ask. Someone may have changed `main`. |
