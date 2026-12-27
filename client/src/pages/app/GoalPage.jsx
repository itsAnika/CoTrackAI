/*
 * Monthly goal page (Asma, Task 03).
 * Reads this month's goal from GET /api/goals/current and saves it with PUT /api/goals/current.
 * Also reads GET /api/dashboard for last month's total (the baseline for a % goal)
 * and this month's kg per category (shown under "Progress this month").
 */
import { useState } from 'react'
import { api, localToday } from '../../api/client'
import { AppPage, useAppData } from '../../components/app/AppLayout'
import { rangeCls } from '../../components/app/preview'
import { btn, cx } from '../../components/app/styles'
import {
  Bar, Card, CardHead, CardSub, CardTitle, Chip, Field, IconTile, Input, Li, LiTitle, Notice, PageHead, Tabs,
} from '../../components/app/ui'
import { useAuth } from '../../context/AuthContext'
import { usePreferences } from '../../context/PreferencesContext'
import { num } from '../../lib/format'
import { errorText, useApi } from '../../lib/useApi'

const CATEGORIES = [['transport', 'bus'], ['electricity', 'bolt'], ['food', 'bowl']]

export default function GoalPage() {
  const { t, lang } = usePreferences()
  const app = t.app
  const g = app.goal
  const { sessionEnded } = useAuth()
  const { version, refresh } = useAppData()

  // Both requests send the user's local day, so "this month" is the user's month.
  const today = localToday()
  const goalRes = useApi('/goals/current', { query: { today } }, version)
  const dashRes = useApi('/dashboard', { query: { today } }, version)

  // What the user is typing. null = not touched yet, so we show the saved goal's values.
  const [draft, setDraft] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const [kgError, setKgError] = useState(false) // true = the kg limit is empty, too small or too big

  const goal = goalRes.data?.goal ?? null
  const dash = dashRes.data
  const lastMonthKg = dash?.lastMonth?.hasData ? dash.lastMonth.totalKg : 0
  const canUsePercent = lastMonthKg > 0 // a % cut needs last month's total to cut from

  // Start values for the form: the saved goal, or a 15% cut (or a kg limit when there is no last month).
  const saved = goal
    ? { goalType: goal.goalType, pct: goal.goalType === 'percent' ? goal.goalValue : 15, kg: goal.goalType === 'kg_cap' ? String(goal.goalValue) : '' }
    : { goalType: canUsePercent ? 'percent' : 'kg_cap', pct: 15, kg: '' }
  const form = draft ?? saved
  const change = (k, v) => { setDraft({ ...form, [k]: v }); setMessage(null); setKgError(false) }

  // The target the form would set, shown before saving.
  const previewTarget = form.goalType === 'percent' ? lastMonthKg * (1 - form.pct / 100) : Number(form.kg) || 0

  async function save() {
    // A kg limit must be a number from 1 to 1,000,000 (the same range the form shows). Stop here if it isn't.
    const kgValue = Number(form.kg)
    if (form.goalType === 'kg_cap' && (form.kg === '' || !(kgValue >= 1) || kgValue > 1000000)) {
      setKgError(true)
      setMessage({ kind: 'error', text: app.errors.VALIDATION })
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      await api('/goals/current', {
        method: 'PUT',
        query: { today },
        body: { goalType: form.goalType, goalValue: form.goalType === 'percent' ? form.pct : form.kg, today },
      })
      setDraft(null)
      setMessage({ kind: 'ok', text: g.saved })
      refresh() // re-reads this page and the sidebar's "this month vs goal"
    } catch (err) {
      if (err.status === 401) sessionEnded()
      const noBaseline = err.details?.rule === 'noBaseline'
      if (err.details?.field === 'goalValue') setKgError(true)
      setMessage({ kind: 'error', text: noBaseline ? g.noBaseline : errorText(err, app) })
    } finally {
      setBusy(false)
    }
  }

  const kg = app.units.kg
  const loadError = goalRes.error || dashRes.error
  const firstLoad = !goalRes.data || !dashRes.data // nothing to show yet

  return (
    <AppPage art="app-goal" artTitle={g.artTitle} artText={g.artText}>
      <PageHead title={g.title} lead={g.lead} />

      {/* Error state: the server or database could not be reached */}
      {loadError && <Card><Notice kind="error">{errorText(loadError, app)}</Notice></Card>}

      {/* Loading state */}
      {firstLoad && !loadError && <Card><CardSub>{app.common.loading}</CardSub></Card>}

      {!firstLoad && (
        <>
          <Card>
            <CardHead>
              <CardTitle>{g.yourGoal}</CardTitle>
              {goal && <Chip tone="sage">{g.active}</Chip>}
            </CardHead>

            <div className="mb-4">
              <Tabs
                label={g.goalType}
                value={form.goalType}
                onChange={(v) => change('goalType', v)}
                items={[{ value: 'percent', label: g.typePercent }, { value: 'kg_cap', label: g.typeKg }]}
              />
            </div>

            {form.goalType === 'percent' && !canUsePercent && <Notice kind="error">{g.noBaseline}</Notice>}

            {form.goalType === 'percent' && canUsePercent && (
              <div className="flex flex-col gap-[6px]">
                <div className="flex justify-between">
                  <label htmlFor="gPct" className="text-[13.5px] font-semibold text-ink-2">{g.reduceBy}</label>
                  <strong className="tabular-nums">{num(form.pct, lang)}%</strong>
                </div>
                <input id="gPct" type="range" min="5" max="50" step="1" value={form.pct} onChange={(e) => change('pct', +e.target.value)} className={rangeCls} />
                <span className="text-[12.5px] text-muted">{g.hint}</span>
              </div>
            )}

            {form.goalType === 'kg_cap' && (
              <Field id="gKg" label={g.kgLimit} hint={g.kgHint}>
                <Input num id="gKg" type="number" min="1" max="1000000" step="1" value={form.kg} onChange={(e) => change('kg', e.target.value)}
                  aria-invalid={kgError ? 'true' : undefined} aria-describedby={kgError ? 'gKgErr' : undefined} />
                {kgError && <span id="gKgErr" className="text-[12.5px] text-danger">{g.kgRange}</span>}
              </Field>
            )}

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                [g.lastMonth, canUsePercent ? `${num(lastMonthKg, lang, 0)} ${kg}` : g.noLastMonth, false],
                [g.target, `${num(previewTarget, lang, 0)} ${kg}`, true],
                [g.toCut, canUsePercent ? `${num(Math.max(0, lastMonthKg - previewTarget), lang, 0)} ${kg}` : '—', false],
              ].map(([label, value, hi]) => (
                <div key={label} className={cx('flex flex-col items-start gap-[2px] rounded-2xl px-[14px] py-3', hi ? 'bg-sage-50' : 'bg-canvas')}>
                  <span className="text-[13px] text-muted">{label}</span>
                  <strong className="font-display text-[20px] tabular-nums">{value}</strong>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-[10px]">
              <Notice kind={message?.kind}>{message?.text}</Notice>
              <button
                type="button"
                className={btn('primary')}
                onClick={save}
                disabled={busy || (form.goalType === 'percent' && !canUsePercent)}
              >
                {busy ? app.common.saving : goal ? g.updateGoal : g.saveGoal}
              </button>
            </div>
          </Card>

          <Card>
            <CardHead>
              <CardTitle>{g.progress}</CardTitle>
              {goal && (goal.status === 'above' ? <Chip tone="coral">{g.above}</Chip> : <Chip tone="sage">{g.onTrack}</Chip>)}
            </CardHead>

            {/* Empty state: no goal saved for this month */}
            {!goal && <CardSub as="p" className="m-0">{g.noGoal}</CardSub>}

            {goal && (
              <>
                <Bar
                  pct={goal.percentUsed ?? 100}
                  color={goal.status === 'above' ? 'bg-danger' : 'bg-sage-400'}
                  height="h-4"
                  className=""
                />
                <CardSub as="p" className="m-0 mt-[10px]">{g.usedOf(num(goal.usedKg, lang, 0), num(goal.targetKg, lang, 0))}</CardSub>
              </>
            )}

            {/* This month's kg per category (from the dashboard) */}
            {dash.thisMonth.totalKg > 0 ? (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {CATEGORIES.map(([c, icon]) => (
                  <Li key={c}>
                    <IconTile tone={c} icon={icon} />
                    <div>
                      <LiTitle>{app.categories[c]}</LiTitle>
                      <div className="text-[13px] text-muted tabular-nums">{num(dash.thisMonth.byCategory[c], lang, 1)} {kg}</div>
                    </div>
                  </Li>
                ))}
              </div>
            ) : (
              <CardSub as="p" className="m-0 mt-[10px]">{g.noData}</CardSub>
            )}
          </Card>
        </>
      )}
    </AppPage>
  )
}
