/*
 * What-If simulator page (Rajani, Task 06).
 * Pick one of your own logged activities and a different choice → POST /api/simulations →
 * Before vs After and the saving. The simulator is NON-DESTRUCTIVE: the server only reads the
 * activity and saves the result in simulation_runs; the activity and its emissions stay as they were.
 * Works the same with the mock (VITE_USE_MOCK not 'false') and with the real API.
 */
import { useState } from 'react'
import { api, localToday } from '../../api/client'
import { AppPage, useAppData } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import { usePreview } from '../../components/app/preview'
import { btn, inputCls } from '../../components/app/styles'
import { Bar, BtnLink, Card, CardHead, CardSub, CardTitle, Chip, Field, Notice, PageHead, SegGroup, Svg } from '../../components/app/ui'
import { useAuth } from '../../context/AuthContext'
import { activityTitle, MEALS, TRANSPORT_MODES } from '../../lib/activity'
import { dayShort, num } from '../../lib/format'
import { errorText, useApi } from '../../lib/useApi'

// The choices you can switch to, per category (electricity has only one grid factor, so it has no alternative).
const CHOICES = { transport: TRANSPORT_MODES, food: MEALS }

export default function WhatIfPage() {
  const { app, pv, lang } = usePreview()
  const w = pv.whatif
  const kg = app.units.kg
  const { sessionEnded } = useAuth()
  const { version } = useAppData()
  // Your latest 50 activities; only transport and food can be compared with another choice.
  const list = useApi('/activities', { query: { limit: 50, today: localToday() } }, version)
  const activities = (list.data?.items ?? []).filter((a) => CHOICES[a.category])

  const [activityId, setActivityId] = useState('')
  const [altType, setAltType] = useState('')
  const [result, setResult] = useState(null) // the simulation the server sent back
  const [running, setRunning] = useState(false)
  const [error, setError] = useState(null)

  // The selected activity (the first one until you pick another).
  const activity = activities.find((a) => a.id === activityId) ?? activities[0] ?? null
  const options = activity ? CHOICES[activity.category].filter((o) => o.value !== activity.type).map((o) => ({ value: o.value, label: app.types[o.value], icon: o.icon })) : []
  const alt = options.some((o) => o.value === altType) ? altType : ''

  function pickActivity(id) {
    setActivityId(id)
    setAltType('')
    setResult(null)
    setError(null)
  }

  async function simulate(e) {
    e.preventDefault()
    if (!activity || !alt) return
    setRunning(true)
    setError(null)
    try {
      const { simulation } = await api('/simulations', { method: 'POST', body: { activityId: activity.id, altType: alt } })
      setResult(simulation)
    } catch (err) {
      if (err.status === 401) sessionEnded()
      setError(err)
    } finally {
      setRunning(false)
    }
  }

  function reset() {
    setActivityId('')
    setAltType('')
    setResult(null)
    setError(null)
  }

  // Bar lengths: the bigger of the two is 100%.
  const biggest = result ? Math.max(result.beforeKg, result.afterKg, 0.01) : 1
  const worse = result && result.savingKg < 0

  return (
    <AppPage art="app-whatif" artTitle={w.artTitle} artText={w.artText}>
      <PageHead title={w.title} lead={w.lead} />

      {/* Loading and error states for your activity list */}
      {list.loading && !list.data && <p role="status" className="m-0 text-[13.5px] text-muted">{app.common.loading}</p>}
      {list.error && <Notice kind="error">{errorText(list.error, app)}</Notice>}

      {/* Empty state: nothing that can be compared yet */}
      {list.data && activities.length === 0 ? (
        <Card>
          <CardHead>
            <div>
              <CardTitle>{w.emptyTitle}</CardTitle>
              <CardSub>{w.emptyText}</CardSub>
            </div>
          </CardHead>
          <BtnLink to={APP_ROUTES.transport} size="sm">
            <Svg name="plus" size={18} />
            {app.common.logActivity}
          </BtnLink>
        </Card>
      ) : (
        activity && (
          <Card as="form" onSubmit={simulate}>
            <CardTitle className="mb-[6px]">{w.changes}</CardTitle>
            <p className="m-0 mb-4 text-[13.5px] text-muted">{w.changesSub}</p>
            <div className="flex flex-col gap-5">
              <Field id="wActivity" label={w.pickActivity}>
                <select id="wActivity" className={inputCls} value={activity.id} onChange={(e) => pickActivity(e.target.value)}>
                  {activities.map((a) => (
                    <option key={a.id} value={a.id}>
                      {dayShort(a.date, lang)} · {activityTitle(a, app, lang)} · {num(a.emissionKg, lang, 2)} {kg}
                    </option>
                  ))}
                </select>
              </Field>
              <SegGroup
                legend={activity.category === 'transport' ? w.pickMode : w.pickMeal}
                name="alt"
                options={options}
                value={alt}
                onChange={(v) => { setAltType(v); setResult(null); setError(null) }}
              />
            </div>
            {error && <div className="mt-3"><Notice kind="error">{errorText(error, app)}</Notice></div>}
            <div className="mt-4 flex flex-wrap justify-end gap-[10px]">
              <button type="submit" className={btn()} disabled={!alt || running}>{running ? w.running : w.simulate}</button>
            </div>
          </Card>
        )
      )}

      {result && (
        <Card>
          <CardHead>
            <CardTitle>{w.comparison}</CardTitle>
            <Chip tone="lav">{w.sameAmount(num(result.amount, lang, 2), result.unit === 'km' ? app.units.km : app.units.meals)}</Chip>
          </CardHead>
          {[
            [w.before(app.types[result.fromType]), result.beforeKg, 'bg-track'],
            [w.after(app.types[result.altType]), result.afterKg, worse ? 'bg-coral-700' : 'bg-sage-400'],
          ].map(([label, value, color]) => (
            <div key={label} className="mb-[14px]">
              <div className="flex justify-between gap-3 text-[14px]">
                <span>{label}</span>
                <strong className="whitespace-nowrap tabular-nums">{num(value, lang, 2)} {kg}</strong>
              </div>
              <Bar pct={(value / biggest) * 100} color={color} track="bg-canvas" height="h-4" className="mt-[6px]" />
            </div>
          ))}
          <div className={`mt-[6px] flex flex-wrap items-center gap-[14px] rounded-2xl px-4 py-[14px] ${worse ? 'bg-coral-50' : 'bg-sage-50'}`}>
            <div>
              <CardSub>{worse ? w.wouldAdd : w.avoid}</CardSub>
              <div className={`font-display text-[24px] font-extrabold tabular-nums ${worse ? 'text-coral-700' : 'text-forest-deep'}`}>
                {worse ? '+' : '−'}{num(Math.abs(result.savingKg), lang, 2)} {kg}
                {result.savingPct !== null && <small className="ml-1 text-[14px]">({num(Math.abs(result.savingPct), lang, 1)}%)</small>}
              </div>
            </div>
            {/* Non-destructive: nothing about the logged activity changes. */}
            <p className="m-0 ml-auto max-w-[260px] text-[13px] text-ink-2">{w.unchanged}</p>
          </div>
        </Card>
      )}

      <div className="flex flex-wrap justify-end gap-[10px]">
        <button type="button" className={btn('ghost')} onClick={reset}>{w.reset}</button>
        <BtnLink to={APP_ROUTES.recommendations}>{w.toActions}</BtnLink>
      </div>
    </AppPage>
  )
}
