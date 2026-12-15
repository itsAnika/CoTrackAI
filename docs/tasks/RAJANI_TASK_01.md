# 🤖 Task for Claude Code: Rajani's first pull request

> **Rajani: you only need to do this:** open VS Code → open the Claude Code panel → type:
>
> **Do the task in docs/tasks/RAJANI_TASK_01.md from the CoTrackAI repo (https://github.com/itsAnika/CoTrackAI). My GitHub username is ____ and my GitHub email is ____.**
>
> Fill in the blanks with **your own** GitHub username and the email on **your** GitHub account (GitHub → Settings → Emails). Claude does the rest and will stop to ask you things. Human explanation: `docs/05_GITHUB_WORKFLOW.md`.

---

## Instructions for Claude (read all of this before starting)

You are helping **Rajani**, a beginner university student, make a pull request on the team repo `itsAnika/CoTrackAI`. They don't know git. **You run every command for them**, explain briefly what each step does in plain words, and stop to ask whenever this file says so or anything is unexpected.

**Goal:** add Rajani's 4 AI pages (Forecast, Anomalies, Recommendations, What-If simulator) to `client/` and connect them in her route file.
**Branch name:** `feat/rajani-ai-pages`

### Hard rules (also in the repo's CLAUDE.md, "Git rules for Claude")
1. Commit **only as Rajani**: their own GitHub username and email (Step 0). Never as anyone else.
2. **No Claude attribution:** no `Co-Authored-By: Claude` line in the commit, and no "Generated with Claude Code" (or any Claude/AI footer) in the pull request. Write the commit and PR text exactly as given below.
3. Never commit to, push to, or merge into `main`. Never force-push, never `git reset --hard`, never merge the PR.
4. Touch **only** the files listed in this task. Stage files by name, never `git add .` / `git add -A`.
5. If anything unexpected happens (a conflict, extra changed files, a failing build you can't fix inside these files, a wrong account), **stop and ask Rajani**. Don't improvise.

---

## Step 0: Check Rajani's tools and GitHub account
1. Check the tools exist: `git --version`, `node -v` (needs v20.19+ or v22+), `gh --version`.
   - No `gh`? Ask Rajani to run `winget install GitHub.cli` in PowerShell, then restart VS Code.
2. **Their GitHub account.** Use the username and email Rajani typed in the request. If they didn't give them, **ask now**: "What is your GitHub username, and the email on your GitHub account?"
3. Run `git config --global user.name` and `git config --global user.email`. If they don't match what Rajani gave you, set them:
   `git config --global user.name "<their GitHub username>"` and `git config --global user.email "<their GitHub email>"`.
4. Run `gh auth status`. It must say *Logged in to github.com account **<their username>***.
   - Not logged in, or logged in as someone else (for example `itsAnika`)? Ask Rajani to run `gh auth login` **themselves** (GitHub.com → HTTPS → "Login with a web browser") with **their own** account. Check again afterwards.
5. Tell Rajani: "✅ Your commits will be saved under your GitHub account <username>, so they count as your contribution."

## Step 1: Get the latest project and make your branch
1. Find the project. If Rajani already has a `CoTrackAI` folder, `cd` into it. If not, ask where to put it (e.g. Documents) and run `git clone https://github.com/itsAnika/CoTrackAI.git`, then `cd CoTrackAI`.
2. Run `git status`. If there are uncommitted changes or you're on another branch, **stop and ask Rajani** before doing anything. Never delete their work. If they agree, save it with `git stash push -u -m "before-task-01"`.
3. `git checkout main` then `git pull`.
4. Check that `client/src/pageRoutes/rajani.jsx` exists. If it doesn't, `main` isn't ready yet: **stop** and tell Rajani to ask Anika to merge the "team foundation" pull request first.
5. `git checkout -b feat/rajani-ai-pages`

## About these pages (tell Rajani this)
This is Rajani's first pull request. The 4 pages are starter versions: they show the final design with **sample numbers** and a small "preview" banner, because the forecast model and the insights API aren't built yet. In Weeks 4–6 Rajani connects them to the real data, so she needs to understand them well. That's why Step 5 matters.

## The files this task touches (nothing else)
| Action | File |
|---|---|
| create | `client/src/pages/app/ForecastPage.jsx` |
| create | `client/src/pages/app/AnomaliesPage.jsx` |
| create | `client/src/pages/app/RecommendationsPage.jsx` |
| create | `client/src/pages/app/WhatIfPage.jsx` |
| replace | `client/src/pageRoutes/rajani.jsx` |

## Step 2: Do the work
If any of the 4 page files **already** exists, stop and ask. Otherwise create each file with **exactly** the content below (use your file-writing tool; don't retype by hand).

**Create `client/src/pages/app/ForecastPage.jsx`** with exactly this content:
```jsx
/*
 * Forecast page (Rajani).
 * UI-only preview with sample figures (moved unchanged from the old PreviewPages.jsx).
 */
import { getArt } from '../../assets/illustrations'
import { AppPage } from '../../components/app/AppLayout'
import { PreviewNotice, usePreview } from '../../components/app/preview'
import {
  Bar, Card, CardHead, CardSub, CardTitle, Chip, IconTile, Legend, Li, LiEnd, LiSub, LiTitle, List, PageHead, Stat,
} from '../../components/app/ui'
import { InlineSvg } from '../../components/ui'

export default function ForecastPage() {
  const { app, pv, L, lang, theme } = usePreview()
  const f = pv.forecast
  const drivers = [['electricity', 'bolt', 'bg-cat-electricity', 100, 47], ['food', 'bowl', 'bg-cat-food', 69.87, 33], ['transport', 'bus', 'bg-cat-transport', 44.47, 21]]
  return (
    <AppPage art="app-forecast" artTitle={f.artTitle} artText={f.artText}>
      <PageHead title={f.title} lead={f.lead} />
      <PreviewNotice />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat tone="lav" icon="trend" label={f.nextMonth} value={L(341)} unit={app.units.kg} delta={f.trendingUp} deltaTone="lav" />
        <Stat icon="dashboard" label={f.baseline} value={L(305)} unit={app.units.kg} delta={f.simple} />
        <Stat icon="clock" label={f.nextWeek} value={L(77)} unit={app.units.kg} delta={f.predicted} />
      </div>
      <Card>
        <CardHead>
          <div>
            <CardTitle>{f.actualVs}</CardTitle>
            <CardSub>{f.actualVsSub}</CardSub>
          </div>
          <Legend items={[{ label: f.actual, color: 'bg-forest' }, { label: f.forecast, color: 'bg-lav-500' }]} />
        </CardHead>
        <InlineSvg svg={getArt('chart-forecast', theme, lang)} />
      </Card>
      <Card>
        <CardHead>
          <div>
            <CardTitle>{f.why}</CardTitle>
            <CardSub>{f.whySub}</CardSub>
          </div>
          <Chip tone="lav">{f.explained}</Chip>
        </CardHead>
        <List>
          {drivers.map(([c, icon, color, w, share], i) => (
            <Li key={c}>
              <IconTile tone={c} icon={icon} />
              <div className="flex-1">
                <LiTitle>{f.drivers[i]}</LiTitle>
                <Bar pct={w} color={color} className="mt-[6px]" />
              </div>
              <LiEnd>
                <strong className="tabular-nums">{L(share)}%</strong>
                <LiSub>{f.share}</LiSub>
              </LiEnd>
            </Li>
          ))}
        </List>
      </Card>
      <p className="m-0 text-[13.5px] text-muted">{f.note}</p>
    </AppPage>
  )
}
```

**Create `client/src/pages/app/AnomaliesPage.jsx`** with exactly this content:
```jsx
/*
 * Anomalies page (Rajani).
 * UI-only preview with sample figures (moved unchanged from the old PreviewPages.jsx).
 */
import { getArt } from '../../assets/illustrations'
import { AppPage } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import { CAT_LEGEND, PreviewNotice, usePreview } from '../../components/app/preview'
import {
  Alert, AlertText, BtnLink, Card, CardHead, CardSub, CardTitle, Chip, Legend, LiSub, LiTitle, PageHead,
} from '../../components/app/ui'
import { InlineSvg } from '../../components/ui'
import { localize } from '../../lib/format'

export default function AnomaliesPage() {
  const { app, pv, lang, theme } = usePreview()
  const a = pv.anomalies
  return (
    <AppPage art="app-anomalies" artTitle={a.artTitle} artText={a.artText}>
      <PageHead title={a.title} lead={a.lead} />
      <PreviewNotice />
      <Alert tone="coral" icon="alert">
        <div className="flex flex-wrap justify-between gap-[10px]">
          <h3 className="m-0 mb-1 font-display text-[15.5px] leading-[1.2] tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">{a.alertTitle}</h3>
          <Chip tone="coral">{lang === 'bn' ? '+৪০%' : '+40%'}</Chip>
        </div>
        <AlertText>{a.alertText}</AlertText>
        <div className="mt-3 flex flex-wrap gap-2">
          <BtnLink to={APP_ROUTES.recommendations} size="sm">{a.seeActions}</BtnLink>
          <BtnLink to={APP_ROUTES.history} variant="ghostSurface" size="sm">{a.viewRecords}</BtnLink>
        </div>
      </Alert>
      <Card>
        <CardHead>
          <div>
            <CardTitle>{a.last6}</CardTitle>
            <CardSub>{a.last6Sub}</CardSub>
          </div>
          <Legend items={CAT_LEGEND(app)} />
        </CardHead>
        <InlineSvg svg={getArt('chart-anomalies', theme, lang)} />
      </Card>
      <Card>
        <CardTitle className="mb-3">{a.how}</CardTitle>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {a.steps.map(([title, text], i) => (
            <div key={title} className="flex flex-col items-start gap-[6px] rounded-2xl bg-canvas px-[14px] py-3">
              <Chip tone="sky">{localize(i + 1, lang)}</Chip>
              <LiTitle>{title}</LiTitle>
              <LiSub>{text}</LiSub>
            </div>
          ))}
        </div>
      </Card>
    </AppPage>
  )
}
```

**Create `client/src/pages/app/RecommendationsPage.jsx`** with exactly this content:
```jsx
/*
 * Recommendations page (Rajani).
 * UI-only preview with sample figures (moved unchanged from the old PreviewPages.jsx).
 */
import { useState } from 'react'
import { AppPage } from '../../components/app/AppLayout'
import { PreviewNotice, Rank, useInactive, usePreview } from '../../components/app/preview'
import { Card, CardHead, CardSub, CardTitle, IconTile, List, PageHead, Stat } from '../../components/app/ui'

export default function RecommendationsPage() {
  const { app, pv, L } = usePreview()
  const r = pv.recs
  const tiles = [['transport', 'bus'], ['food', 'bowl'], ['electricity', 'bolt'], ['electricity', 'bolt'], ['electricity', 'bolt'], ['food', 'bowl'], ['transport', 'bus']]
  const [done, setDone] = useState([])
  const inactive = useInactive()
  return (
    <AppPage art="app-recommendations" artTitle={r.artTitle} artText={r.artText}>
      <PageHead title={r.title} lead={r.lead} />
      <PreviewNotice />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat tone="sage" icon="leaf" label={r.saved} value={L(0)} unit={app.units.kg} />
        <Stat icon="list" label={r.open} value={L(7)} />
        <Stat icon="check" label={r.completed} value={L(0)} />
      </div>
      <Card>
        <CardHead>
          <div>
            <CardTitle>{r.ranked}</CardTitle>
            <CardSub>{r.rankedSub}</CardSub>
          </div>
        </CardHead>
        {inactive.note && <div className="mb-3">{inactive.note}</div>}
        <List>
          {r.items.map(([title, sub, kg], i) => (
            <div key={title} className="flex items-center gap-4 rounded-[18px] border border-line bg-surface p-4 transition-all duration-300">
              <Rank n={L(i + 1)} />
              <IconTile tone={tiles[i][0]} icon={tiles[i][1]} />
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{title}</div>
                <CardSub>{sub}</CardSub>
              </div>
              <div className="text-right">
                <div className="font-display font-extrabold text-forest-deep tabular-nums">{kg}</div>
                <CardSub>{r.perMonth}</CardSub>
              </div>
              <label className="ml-2 flex cursor-pointer items-center gap-[10px] text-[14px]">
                <input
                  type="checkbox"
                  className="size-5 accent-forest"
                  checked={done.includes(i)}
                  onChange={() => { setDone((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i])); inactive.onClick() }}
                />
                <span className="sr-only">{r.mark}</span>
              </label>
            </div>
          ))}
        </List>
      </Card>
    </AppPage>
  )
}
```

**Create `client/src/pages/app/WhatIfPage.jsx`** with exactly this content:
```jsx
/*
 * What-If simulator page (Rajani).
 * UI-only preview with sample figures (moved unchanged from the old PreviewPages.jsx).
 */
import { useState } from 'react'
import { AppPage } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import { PreviewNotice, rangeCls, usePreview } from '../../components/app/preview'
import { btn } from '../../components/app/styles'
import { Bar, BtnLink, Card, CardHead, CardSub, CardTitle, Chip, PageHead } from '../../components/app/ui'

export default function WhatIfPage() {
  const { app, pv, L } = usePreview()
  const w = pv.whatif
  const init = { car: 40, ac: 2, beef: 1 }
  const [v, setV] = useState(init)
  const fields = [
    ['car', w.car, 0, 100, (x) => w.pct(L(x))],
    ['ac', w.ac, 0, 8, (x) => w.hours(L(x))],
    ['beef', w.beef, 0, 4, (x) => w.perWeek(L(x))],
  ]
  return (
    <AppPage art="app-whatif" artTitle={w.artTitle} artText={w.artText}>
      <PageHead title={w.title} lead={w.lead} />
      <PreviewNotice />
      <Card>
        <CardTitle className="mb-[6px]">{w.changes}</CardTitle>
        <p className="m-0 mb-4 text-[13.5px] text-muted">{w.changesSub}</p>
        <div className="flex flex-col gap-5">
          {fields.map(([k, label, min, max, fmt]) => (
            <div key={k} className="flex flex-col gap-[6px]">
              <div className="flex justify-between gap-3">
                <label htmlFor={`w-${k}`} className="text-[13.5px] font-semibold text-ink-2">{label}</label>
                <strong className="tabular-nums">{fmt(v[k])}</strong>
              </div>
              <input id={`w-${k}`} type="range" min={min} max={max} value={v[k]} onChange={(e) => setV((s) => ({ ...s, [k]: +e.target.value }))} className={rangeCls} />
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <CardHead>
          <CardTitle>{w.comparison}</CardTitle>
          <Chip tone="lav">{w.nextMonth}</Chip>
        </CardHead>
        {[[w.current, 341, 100, 'bg-track'], [w.withChanges, 262, 76.65, 'bg-sage-400']].map(([label, kg, pct, color]) => (
          <div key={label} className="mb-[14px]">
            <div className="flex justify-between text-[14px]">
              <span>{label}</span>
              <strong className="tabular-nums">{L(kg)} {app.units.kg}</strong>
            </div>
            <Bar pct={pct} color={color} track="bg-canvas" height="h-4" className="mt-[6px]" />
          </div>
        ))}
        <div className="mt-[6px] flex items-center gap-[14px] rounded-2xl bg-sage-50 px-4 py-[14px]">
          <div>
            <CardSub>{w.avoid}</CardSub>
            <div className="font-display text-[24px] font-extrabold text-forest-deep tabular-nums">
              −{L(80)} {app.units.kg} <small className="text-[14px]">({L(23)}%)</small>
            </div>
          </div>
          <div className="ml-auto flex flex-col gap-1 text-[13px] text-ink-2">
            {w.split.map((s) => <span key={s}>{s}</span>)}
          </div>
        </div>
      </Card>
      <div className="flex flex-wrap justify-end gap-[10px]">
        <button type="button" className={btn('ghost')} onClick={() => setV(init)}>{w.reset}</button>
        <BtnLink to={APP_ROUTES.recommendations}>{w.toActions}</BtnLink>
      </div>
    </AppPage>
  )
}
```

Then **replace `client/src/pageRoutes/rajani.jsx`** with this (it makes the sidebar links open her pages):

**Create `client/src/pageRoutes/rajani.jsx`** with exactly this content:
```jsx
/*
 * Rajani's pages: Forecast, Anomalies, Recommendations, What-If simulator.
 * Add one { path, element } line per page. Only Rajani edits this file.
 */
import { APP_ROUTES } from '../components/app/appRoutes'
import AnomaliesPage from '../pages/app/AnomaliesPage'
import ForecastPage from '../pages/app/ForecastPage'
import RecommendationsPage from '../pages/app/RecommendationsPage'
import WhatIfPage from '../pages/app/WhatIfPage'

const rajaniRoutes = [
  { path: APP_ROUTES.forecast, element: <ForecastPage /> },
  { path: APP_ROUTES.anomalies, element: <AnomaliesPage /> },
  { path: APP_ROUTES.recommendations, element: <RecommendationsPage /> },
  { path: APP_ROUTES.whatif, element: <WhatIfPage /> },
]

export default rajaniRoutes
```

## Step 3: Check that it works
1. `cd client`, then `npm install`, `npm run build` (must say *built*), and `npm run lint` (no errors).
   - If the build fails, fix it **only** inside this task's files. If you can't, stop and ask.
2. Run `git status` from the repo root. It must show **only** the files this task lists. Anything else? Stop and ask.
3. Start the app with `npm run dev` (in the background) and ask Rajani to open **http://localhost:5173**, click **Sign in**, use any email and password, and check:
   - [ ] Sidebar → **Forecast**: chart and the forecast numbers show.
   - [ ] **Anomalies**: the spike list shows.
   - [ ] **Recommendations**: the ranked tips show; marking one as done works.
   - [ ] **What-If simulator**: change a choice and the Before/After numbers update.
   - [ ] Switch **EN/বাংলা** and dark mode once on each page.
4. Ask Rajani: "Do all your pages look right?" Continue only after they say yes. Then stop the dev server.

## Step 4: Commit, push and open the pull request
Run these from the repo root, **exactly** like this (no Claude co-author line):
```bash
git add client/src/pages/app/ForecastPage.jsx client/src/pages/app/AnomaliesPage.jsx client/src/pages/app/RecommendationsPage.jsx client/src/pages/app/WhatIfPage.jsx client/src/pageRoutes/rajani.jsx
git status            # show Rajani: only this task's files, all "new file" / "renamed" / "deleted" / "modified" as expected
git commit -m "feat: add Rajani's forecast, anomalies, recommendations and what-if pages" -m "Four AI pages with sample data (preview banner), connected in pageRoutes/rajani.jsx."
git push -u origin feat/rajani-ai-pages
```
Then open the PR (no Claude footer in the text):
```bash
gh pr create --base main --title "feat: Rajani's AI pages (Forecast, Anomalies, Recommendations, What-If)" --reviewer itsAnika --body "$(cat <<'BODY'
## What
Adds Rajani's 4 AI pages with sample data (they show a preview banner until the ML/insights API exists) and connects them in `pageRoutes/rajani.jsx`.

## Files
- new: `ForecastPage.jsx`, `AnomaliesPage.jsx`, `RecommendationsPage.jsx`, `WhatIfPage.jsx` in `client/src/pages/app/`
- changed: `client/src/pageRoutes/rajani.jsx`

## How to test
1. `gh pr checkout <this PR number>`, then `cd client && npm install && npm run dev`
2. Open http://localhost:5173, Sign in with any email and password
3. Open Forecast, Anomalies, Recommendations and What-If from the sidebar
4. What-If: change a choice, the Before/After numbers update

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
Show Rajani the PR link and tell them: "Send this link in the team chat: *PR ready for review 🙏*. Don't merge it yourself; Anika reviews and merges."

Afterwards check the PR's **Checks** with `gh pr checks`. If the build check is red ❌, read the log (`gh run view --log-failed`), fix it inside this task's files, commit with `fix: ...`, and push again. Same rules.

## Step 5: Explain it to Rajani (important for the viva!)
Open each page and explain it in simple words: which parts are layout, where the sample numbers come from (`usePreview` and the text in `client/src/i18n/preview.js`), and which numbers will later come from the API. Explain `rajani.jsx` (a list of address → page).
Then ask Rajani these questions **one at a time**, wait for their answer, and give kind feedback:
1. "Why do these pages say 'preview'?" (they show sample numbers until the forecast model and insights API are built in Weeks 4–6)
2. "How will we know the forecast is any good?" (compare it with a simple baseline, 'next week = last week', using MAE/RMSE/R²; it must beat the baseline)
3. "Why does the What-If page not change your saved activities?" (it only calculates Before vs After; it's non-destructive)

## Step 6: Finish
- Tell Rajani what happened, in 3 lines (branch → commit → pull request).
- If they had stashed work in Step 1, remind them it's saved (`git stash list`) and ask before restoring it.
- Remind them: "If Anika asks for changes on the PR, just tell me: **fix the review comments on my pull request**."

---

### If something goes wrong (for Claude)
| Problem | What to do |
|---|---|
| `git pull` or anything says **CONFLICT** | Stop. Run `git status`, show Rajani, and ask them to message Anika. Don't resolve it by deleting anything. |
| Push says **permission denied / 403** | Rajani isn't a collaborator yet, or `gh` is logged in as the wrong account. Check `gh auth status`. If it's right, ask them to accept the invite email from GitHub (or ask Anika to invite them). |
| Push says **protected branch** | You're on `main`: never push there. `git checkout -b feat/rajani-ai-pages` and continue on the branch. |
| The file to move or create already exists, or looks different | Stop and ask. Someone may have changed `main`. |
