/*
 * Recommendations page (Rajani, Tasks 05 + 06).
 * Ranked tips from GET /api/insights: lower-emission swaps for what you logged in the last 30 days,
 * with saving = quantity × (old factor − new factor), biggest saving first.
 * Task 06: ticking a tip calls PATCH /api/recommendations/:id { status: "completed" }; the tip leaves the list,
 * the rest are ranked again and the "Saved by completed actions" total goes up.
 * Works the same with the mock (VITE_USE_MOCK not 'false') and with the real API.
 */
import { useState } from 'react'
import { api, localToday } from '../../api/client'
import { AppPage, useAppData } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import { Rank, usePreview } from '../../components/app/preview'
import { BtnLink, Card, CardHead, CardSub, CardTitle, IconTile, List, Notice, PageHead, Stat, Svg } from '../../components/app/ui'
import { useAuth } from '../../context/AuthContext'
import { activityIcon, CATEGORY_TONE } from '../../lib/activity'
import { num } from '../../lib/format'
import { errorText, useApi } from '../../lib/useApi'

export default function RecommendationsPage() {
  const { app, pv, lang } = usePreview()
  const r = pv.recs
  const kg = app.units.kg
  // `version` changes when an activity is saved, so the tips are worked out again.
  const { version, refresh } = useAppData()
  const { sessionEnded } = useAuth()
  const { data, error, loading } = useApi('/insights', { query: { today: localToday() } }, version)
  // After "mark as done" we show the server's re-ranked list straight away, until /insights is fetched again.
  const [after, setAfter] = useState(null) // { base, recommendations, stats }
  const [busyId, setBusyId] = useState(null) // the tip being saved
  const [message, setMessage] = useState(null) // { kind: 'ok' | 'error', text }

  const fresh = after && after.base === data
  const tips = fresh ? after.recommendations : data?.recommendations ?? []
  const stats = fresh ? after.stats : data?.recommendationStats

  async function markDone(t) {
    setBusyId(t.id)
    setMessage(null)
    try {
      const res = await api(`/recommendations/${encodeURIComponent(t.id)}`, { method: 'PATCH', body: { status: 'completed' } })
      setAfter({ base: data, recommendations: res.recommendations, stats: res.stats })
      setMessage({ kind: 'ok', text: r.markedDone(tipTitle(t, r), num(t.estSavingKg, lang, 1)) })
      refresh() // the sidebar, dashboard and notifications use the tips too
    } catch (err) {
      if (err.status === 401) sessionEnded()
      if (err.status === 404) {
        // The tip no longer exists (e.g. it changed after new activities): show the current list.
        setMessage({ kind: 'error', text: r.gone })
        refresh()
      } else {
        setMessage({ kind: 'error', text: errorText(err, app) })
      }
    } finally {
      setBusyId(null)
    }
  }

  return (
    <AppPage art="app-recommendations" artTitle={r.artTitle} artText={r.artText}>
      <PageHead title={r.title} lead={r.lead} />

      {/* Loading and error states */}
      {loading && !data && <p role="status" className="m-0 text-[13.5px] text-muted">{app.common.loading}</p>}
      {error && <Notice kind="error">{errorText(error, app)}</Notice>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:gap-5">
        <Stat tone="sage" icon="leaf" label={r.saved} value={stats ? num(stats.savedKg, lang, 1) : '—'} unit={stats ? kg : undefined} />
        <Stat icon="list" label={r.open} value={stats ? num(stats.open, lang, 0) : '—'} />
        <Stat icon="check" label={r.completed} value={stats ? num(stats.completed, lang, 0) : '—'} />
      </div>

      <Card>
        <CardHead>
          <div>
            <CardTitle>{r.ranked}</CardTitle>
            <CardSub>{r.rankedSub}</CardSub>
          </div>
        </CardHead>

        {/* Empty state: nothing logged that has a lower-emission swap. */}
        {data && tips.length === 0 && (
          <div className="flex flex-col items-start gap-3">
            <div>
              <div className="font-semibold">{stats?.completed > 0 ? r.allDoneTitle : r.emptyTitle}</div>
              <CardSub>{stats?.completed > 0 ? r.allDoneText : r.emptyText}</CardSub>
            </div>
            <BtnLink to={APP_ROUTES.transport} size="sm">
              <Svg name="plus" size={18} />
              {app.common.logActivity}
            </BtnLink>
          </div>
        )}

        {message && <div className="mb-3"><Notice kind={message.kind}>{message.text}</Notice></div>}
        <List>
          {tips.map((t) => (
            <div key={t.id} className="flex items-center gap-4 rounded-[18px] border border-line bg-surface p-4 transition-all duration-300">
              <Rank n={num(t.rank, lang, 0)} />
              <IconTile tone={CATEGORY_TONE[t.category]} icon={activityIcon({ category: t.category, type: t.toActivity })} />
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{tipTitle(t, r)}</div>
                <CardSub>{tipDetail(t, r, lang)}</CardSub>
                {/* The calculation behind the saving, e.g. "48 km × (0.153 − 0.015161) = 6.62 kg" (full factors, so it checks out with a calculator) */}
                <CardSub className="mt-1 tabular-nums">
                  {r.formula(num(t.quantity, lang, 2), t.unit === 'km' ? app.units.km : app.units.meals, num(t.oldFactor, lang, 6), num(t.newFactor, lang, 6), num(t.estSavingKg, lang, 2))}
                </CardSub>
              </div>
              <div className="text-right">
                <div className="whitespace-nowrap font-display font-extrabold text-forest-deep tabular-nums">−{num(t.estSavingKg, lang, 1)} {kg}</div>
                <CardSub>{r.perMonth}</CardSub>
              </div>
              <label className="ml-2 flex cursor-pointer items-center gap-[10px] text-[14px]">
                <input
                  type="checkbox"
                  className="size-5 accent-forest"
                  checked={busyId === t.id}
                  disabled={busyId !== null}
                  onChange={() => markDone(t)}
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

/* Tip text in the current language, built from the tip's fields (the API's sentences are English only). */
function tipTitle(t, r) {
  return t.category === 'transport' ? r.tipTransport(r.names[t.fromActivity], r.names[t.toActivity]) : r.tipFood(r.names[t.fromActivity], r.names[t.toActivity])
}
function tipDetail(t, r, lang) {
  const q = num(t.quantity, lang, 1)
  const saving = num(t.estSavingKg, lang, 1)
  return t.category === 'transport'
    ? r.tipTransportDetail(q, r.names[t.fromActivity], r.names[t.toActivity], saving)
    : r.tipFoodDetail(q, r.names[t.fromActivity], r.names[t.toActivity], saving)
}
