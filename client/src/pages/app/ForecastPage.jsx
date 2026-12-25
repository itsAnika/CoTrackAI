/*
 * Forecast page (Rajani, Task 04).
 * Shows next week's forecast and the simple baseline (= last week's total) from GET /api/insights.
 * Works the same with the mock (VITE_USE_MOCK not 'false') and with the real API.
 */
import { localToday } from '../../api/client'
import { AppPage, useAppData } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import { CAT_LEGEND, usePreview } from '../../components/app/preview'
import { CAT_BG } from '../../components/app/styles'
import {
  Alert, AlertText, Bar, BtnLink, Card, CardHead, CardSub, CardTitle, IconTile, Legend, Li, LiEnd, LiSub, LiTitle, List, Notice, PageHead, Stat, Svg,
} from '../../components/app/ui'
import { CATEGORY_TONE } from '../../lib/activity'
import { dayAxis, dayShort, num } from '../../lib/format'
import { errorText, useApi } from '../../lib/useApi'

const CATS = ['transport', 'electricity', 'food']
const CAT_ICON = { transport: 'bus', electricity: 'bolt', food: 'bowl' }
const AXIS_TEXT = { fontFamily: '"Inter", "Hind Siliguri", system-ui, sans-serif', fontSize: 11, fill: 'var(--color-muted)' }

export default function ForecastPage() {
  const { app, pv, lang } = usePreview()
  const f = pv.forecast
  const kg = app.units.kg
  // `version` changes when an activity is saved, so the forecast is fetched again.
  const { version } = useAppData()
  const { data, error, loading } = useApi('/insights', { query: { today: localToday() } }, version)

  const forecast = data?.forecast ?? null // null when the user has logged nothing yet
  const weekly = data?.weekly ?? []

  // The note under "Next week": who made the number.
  let madeBy = f.predicted
  if (forecast?.source === 'model') madeBy = f.byModel
  else if (forecast) madeBy = f.bySimple

  // Difference between the forecast and the baseline, in kg and %.
  const diffKg = forecast ? forecast.predictedKg - forecast.baselineKg : 0
  const diffPct = forecast && forecast.baselineKg > 0 ? Math.round((diffKg / forecast.baselineKg) * 100) : null
  let diffText = f.diffSub
  let diffTone = 'muted'
  if (forecast && diffPct !== null && diffPct !== 0) {
    diffText = diffPct > 0 ? f.higher(num(diffPct, lang, 0)) : f.lower(num(-diffPct, lang, 0))
    diffTone = diffPct > 0 ? 'up' : 'down'
  }

  return (
    <AppPage art="app-forecast" artTitle={f.artTitle} artText={f.artText}>
      <PageHead title={f.title} lead={f.lead} />

      {/* Loading and error states */}
      {loading && !data && <p role="status" className="m-0 text-[13.5px] text-muted">{app.common.loading}</p>}
      {error && <Notice kind="error">{errorText(error, app)}</Notice>}

      {/* The ML service was asleep or failed, so the server sent last week's total instead. */}
      {forecast?.fallback && (
        <Alert tone="cream" icon="clock" title={f.fallbackTitle}>
          <AlertText>{f.fallbackText}</AlertText>
        </Alert>
      )}

      {/* New user: 1–3 weeks logged. The model needs 4 weeks, so the forecast is last week's total for now. */}
      {data && forecast && !data.enoughData.forecast && (
        <Alert tone="cream" icon="leaf" title={f.fewTitle}>
          <AlertText>{f.fewText(num(data.weeksOfData, lang, 0), data.weeksOfData)}</AlertText>
        </Alert>
      )}

      {/* Empty state: nothing logged yet, so there is nothing to forecast. */}
      {data && !forecast ? (
        <Card>
          <CardHead>
            <div>
              <CardTitle>{f.emptyTitle}</CardTitle>
              <CardSub>{f.emptyText}</CardSub>
            </div>
          </CardHead>
          <BtnLink to={APP_ROUTES.transport} size="sm">
            <Svg name="plus" size={18} />
            {app.common.logActivity}
          </BtnLink>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:gap-5">
            <Stat
              tone="lav"
              icon="trend"
              label={forecast ? f.nextWeekDates(dayShort(forecast.targetWeekStart, lang), dayShort(forecast.targetWeekEnd, lang)) : f.nextWeek}
              value={forecast ? num(forecast.predictedKg, lang, 1) : '—'}
              unit={forecast ? kg : undefined}
              delta={madeBy}
              deltaTone="lav"
            />
            <Stat icon="dashboard" label={f.baseline} value={forecast ? num(forecast.baselineKg, lang, 1) : '—'} unit={forecast ? kg : undefined} delta={f.simple} />
            <Stat
              icon="sliders"
              label={f.diff}
              value={forecast ? `${diffKg > 0 ? '+' : ''}${num(diffKg, lang, 1)}` : '—'}
              unit={forecast ? kg : undefined}
              delta={diffText}
              deltaTone={diffTone}
            />
          </div>

          <Card>
            <CardHead>
              <div>
                <CardTitle>{f.actualVs}</CardTitle>
                <CardSub>{f.actualVsSub}</CardSub>
              </div>
              <Legend items={[{ label: f.actual, color: 'bg-forest' }, { label: f.forecast, color: 'bg-lav-500' }, { label: f.baselineLine, color: 'bg-muted' }]} />
            </CardHead>
            {forecast && weekly.length > 0 && <ForecastChart weeks={weekly} forecast={forecast} ariaLabel={f.chartAria} />}
          </Card>

          <Card>
            <CardHead>
              <div>
                <CardTitle>{f.why}</CardTitle>
                <CardSub>{f.whySub}</CardSub>
              </div>
              <Legend items={CAT_LEGEND(app)} />
            </CardHead>
            <CategoryShares weeks={weekly} />
          </Card>
        </>
      )}

      {/* What MAE means, with the real numbers from docs/ml/model_results.md. */}
      <Card tone="sky">
        <CardHead>
          <CardTitle>{f.maeTitle}</CardTitle>
        </CardHead>
        <p className="m-0 text-[14px] text-ink-2">{f.maeText(num(1.325, lang, 2), num(1.328, lang, 2))}</p>
      </Card>
    </AppPage>
  )
}

/* Share of each category in the weeks shown (sum of the weeks), biggest first. */
function CategoryShares({ weeks }) {
  const { app, lang } = usePreview()
  const totals = CATS.map((c) => ({ c, kg: weeks.reduce((s, w) => s + w[c], 0) }))
  const all = totals.reduce((s, t) => s + t.kg, 0)
  if (!(all > 0)) return <LiSub>{app.common.noEntries}</LiSub>
  const biggest = Math.max(...totals.map((t) => t.kg))
  return (
    <List>
      {totals.sort((a, b) => b.kg - a.kg).map(({ c, kg }) => (
        <Li key={c}>
          <IconTile tone={CATEGORY_TONE[c]} icon={CAT_ICON[c]} />
          <div className="flex-1">
            <LiTitle>{app.categories[c]}</LiTitle>
            {/* The longest bar is the biggest category. */}
            <Bar pct={(kg / biggest) * 100} color={CAT_BG[c]} className="mt-[6px]" />
          </div>
          <LiEnd>
            <strong className="tabular-nums">{num(Math.round((kg / all) * 100), lang, 0)}%</strong>
            <LiSub>{num(kg, lang, 1)} {app.units.kg}</LiSub>
          </LiEnd>
        </Li>
      ))}
    </List>
  )
}

/*
 * Line chart: the actual weekly totals (solid green), next week's forecast (dashed purple, the last point)
 * and the baseline (dashed grey line = last week's total). viewBox 0 -12 560 238, plot area x 34–548, y 0–200.
 */
function ForecastChart({ weeks, forecast, ariaLabel }) {
  const { lang } = usePreview()
  const points = [...weeks.map((w) => ({ end: w.weekEnd, kg: w.totalKg })), { end: forecast.targetWeekEnd, kg: forecast.predictedKg }]
  const maxKg = Math.max(...points.map((p) => p.kg), forecast.baselineKg, 0)
  // A round top for the y-axis, so the ticks are whole numbers.
  const top = maxKg > 0 ? Math.max(3, Math.ceil((maxKg * 1.1) / 3) * 3) : 3
  const y = (v) => 200 - (v / top) * 200
  const step = points.length > 1 ? 514 / (points.length - 1) : 0
  const x = (i) => 34 + (points.length > 1 ? i * step : 257)
  const actual = points.slice(0, -1)
  const last = actual.length - 1
  const ticks = [0, 1, 2, 3].map((i) => (top * i) / 3)

  return (
    <svg viewBox="0 -12 560 238" role="img" aria-label={ariaLabel} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1="34" x2="560" y1={y(v)} y2={y(v)} style={{ stroke: 'var(--color-line)' }} strokeDasharray="3 4" />
          <text x="0" y={y(v) + 4} style={AXIS_TEXT}>{num(Math.round(v), lang, 0)}</text>
        </g>
      ))}
      {/* Baseline */}
      <line x1="34" x2="548" y1={y(forecast.baselineKg)} y2={y(forecast.baselineKg)} style={{ stroke: 'var(--color-muted)' }} strokeWidth="1.5" strokeDasharray="6 5" />
      {/* Actual weeks */}
      <polyline points={actual.map((p, i) => `${x(i)},${y(p.kg)}`).join(' ')} fill="none" style={{ stroke: 'var(--color-forest)' }} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      {/* Forecast: dashed line from the last actual week to next week */}
      <line x1={x(last)} y1={y(actual[last].kg)} x2={x(last + 1)} y2={y(forecast.predictedKg)} style={{ stroke: 'var(--color-lav-500)' }} strokeWidth="3" strokeDasharray="7 6" strokeLinecap="round" />
      {actual.map((p, i) => (
        <circle key={p.end} cx={x(i)} cy={y(p.kg)} r="4" style={{ fill: 'var(--color-forest)' }} />
      ))}
      <circle cx={x(last + 1)} cy={y(forecast.predictedKg)} r="6" style={{ fill: 'var(--color-lav-500)' }} />
      {points.map((p, i) => (
        <text key={`label-${p.end}`} x={x(i)} y="218" textAnchor="middle" style={AXIS_TEXT}>{dayAxis(p.end, lang)}</text>
      ))}
    </svg>
  )
}
