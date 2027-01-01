/*
 * Anomalies page (Rajani, Task 05).
 * Shows this week's spikes from GET /api/insights, each with a plain explanation, and the last 6 weeks.
 * Spike rule (server/src/services/insights.js): a category's latest week is above
 * the highest of the user's mean + 2 × standard deviation, 1.2 × mean and mean + 1 kg of at least 4 earlier weeks.
 * Works the same with the mock (VITE_USE_MOCK not 'false') and with the real API.
 */
import { localToday } from '../../api/client'
import { AppPage, useAppData } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import { WeeklyBars } from '../../components/app/charts'
import { CAT_LEGEND, usePreview } from '../../components/app/preview'
import {
  Alert, AlertText, BtnLink, Card, CardHead, CardSub, CardTitle, Chip, Legend, LiSub, LiTitle, Notice, PageHead, Svg,
} from '../../components/app/ui'
import { dayShort, localize, num } from '../../lib/format'
import { errorText, useApi } from '../../lib/useApi'

export default function AnomaliesPage() {
  const { app, pv, lang } = usePreview()
  const a = pv.anomalies
  // `version` changes when an activity is saved, so the spikes are checked again.
  const { version } = useAppData()
  const { data, error, loading } = useApi('/insights', { query: { today: localToday() } }, version)

  const spikes = data?.anomalies ?? []
  // The chart component expects { end, transport, electricity, food } per week.
  const weeks = (data?.weekly ?? []).slice(-6).map((w) => ({ end: w.weekEnd, transport: w.transport, electricity: w.electricity, food: w.food }))

  return (
    <AppPage art="app-anomalies" artTitle={a.artTitle} artText={a.artText}>
      <PageHead title={a.title} lead={a.lead} />

      {/* Loading and error states */}
      {loading && !data && <p role="status" className="m-0 text-[13.5px] text-muted">{app.common.loading}</p>}
      {error && <Notice kind="error">{errorText(error, app)}</Notice>}

      {/* One coral alert per spike, biggest first (the API already sorts them). */}
      {spikes.map((s) => (
        <Alert key={s.id} tone="coral" icon="alert">
          <div className="flex flex-wrap justify-between gap-[10px]">
            <h3 className="m-0 mb-1 font-display text-[15.5px] leading-[1.2] tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">
              {a.spikeTitle(app.categories[s.category])}
            </h3>
            <Chip tone="coral">{s.changePct === null ? a.newChip : `+${num(s.changePct, lang, 0)}%`}</Chip>
          </div>
          <AlertText>{spikeText(s, a, app, lang)}</AlertText>
          <LiSub className="mt-1">{a.weekRange(dayShort(s.weekStart, lang), dayShort(s.weekEnd, lang))} · {a.threshold(num(s.thresholdKg, lang, 1))}</LiSub>
          <div className="mt-3 flex flex-wrap gap-2">
            <BtnLink to={APP_ROUTES.recommendations} size="sm">{a.seeActions}</BtnLink>
            <BtnLink to={APP_ROUTES.history} variant="ghostSurface" size="sm">{a.viewRecords}</BtnLink>
          </div>
        </Alert>
      ))}

      {/* No spikes: say why (nothing logged, too few weeks, or everything normal). */}
      {data && spikes.length === 0 && (
        <Card>
          <CardHead>
            <div>
              <CardTitle>{data.weeksOfData === 0 ? a.emptyTitle : data.enoughData.anomalies ? a.calmTitle : a.fewTitle}</CardTitle>
              <CardSub>
                {data.weeksOfData === 0 ? a.emptyText : data.enoughData.anomalies ? a.calmText : a.fewText(num(data.weeksOfData, lang, 0), data.weeksOfData)}
              </CardSub>
            </div>
            <Chip tone="sage">{a.noSpikes}</Chip>
          </CardHead>
          {data.weeksOfData === 0 && (
            <BtnLink to={APP_ROUTES.transport} size="sm">
              <Svg name="plus" size={18} />
              {app.common.logActivity}
            </BtnLink>
          )}
        </Card>
      )}

      {weeks.length > 0 && (
        <Card>
          <CardHead>
            <div>
              <CardTitle>{a.last6}</CardTitle>
              <CardSub>{a.last6Sub}</CardSub>
            </div>
            <Legend items={CAT_LEGEND(app)} />
          </CardHead>
          <WeeklyBars weeks={weeks} ariaLabel={a.chartAria} />
        </Card>
      )}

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

/* The explanation in the current language, built from the spike's numbers (the API's sentence is English only). */
function spikeText(s, a, app, lang) {
  // The biggest activity this week (not for electricity, which has only one type).
  const source = s.mainActivity && s.category !== 'electricity' && app.types[s.mainActivity] ? a.mostlyFrom(app.types[s.mainActivity]) : ''
  if (s.expectedKg > 0) {
    return a.spikeText(num(s.observedKg, lang, 1), num(s.expectedKg, lang, 1), num(s.weeksOfHistory, lang, 0)) + source
  }
  return a.spikeNew(num(s.observedKg, lang, 1), num(s.weeksOfHistory, lang, 0)) + source
}
