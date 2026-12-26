/*
 * AI Insights hub (Anika, Task 09).
 * One summary of GET /api/insights: next week's forecast, the newest spike, the top 3 contributors
 * this month and the top 3 tips. Each card links to Rajani's detail page.
 * Works the same with the mock (VITE_USE_MOCK not 'false') and with the real API.
 */
import { Link } from 'react-router-dom'
import { localToday } from '../../api/client'
import { AppPage, useAppData } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import { Rank, usePreview } from '../../components/app/preview'
import { CAT_BG } from '../../components/app/styles'
import {
  Alert, AlertText, Bar, BtnLink, Card, CardHead, CardSub, CardTitle, Chip, IconTile, Li, LiSub, LiTitle, List, Notice, PageHead, Svg,
} from '../../components/app/ui'
import { num } from '../../lib/format'
import { errorText, useApi } from '../../lib/useApi'

const TIP_ICON = { transport: 'bus', electricity: 'bolt', food: 'bowl' }

export default function InsightsPage() {
  const { app, pv, lang } = usePreview()
  const s = pv.insights
  const kg = app.units.kg
  // `version` changes when an activity is saved, so the insights are fetched again.
  const { version } = useAppData()
  const { data, error, loading } = useApi('/insights', { query: { today: localToday() } }, version)

  const forecast = data?.forecast ?? null
  const spike = data?.anomalies?.[0] ?? null // newest / biggest spike
  const top = data?.topContributors?.items ?? []
  const tips = (data?.recommendations ?? []).slice(0, 3)
  const isEmpty = data && data.weeksOfData === 0

  return (
    <AppPage art="app-insights" artTitle={s.artTitle} artText={s.artText}>
      <PageHead title={s.title} lead={s.lead} />

      {/* Loading and error states */}
      {loading && !data && <p role="status" className="m-0 text-[13.5px] text-muted">{app.common.loading}</p>}
      {error && <Notice kind="error">{errorText(error, app)}</Notice>}

      {/* Empty state: nothing logged yet */}
      {isEmpty && (
        <Card>
          <CardHead>
            <div>
              <CardTitle>{s.emptyTitle}</CardTitle>
              <CardSub>{s.emptyText}</CardSub>
            </div>
          </CardHead>
          <BtnLink to={APP_ROUTES.transport} size="sm">
            <Svg name="plus" size={18} />
            {app.common.logActivity}
          </BtnLink>
        </Card>
      )}

      {/* 1–3 weeks of data: the model needs 4 weeks and the spike rule needs 5 */}
      {data && !isEmpty && !data.enoughData.forecast && (
        <Alert tone="cream" icon="leaf" title={s.fewTitle}>
          <AlertText>{s.fewText(num(data.weeksOfData, lang, 0), data.weeksOfData)}</AlertText>
        </Alert>
      )}

      {data && !isEmpty && (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Forecast card */}
            <Card tone="lav">
              <CardHead>
                <CardTitle>{s.forecast}</CardTitle>
                <Svg name="trend" className="text-ink-2" />
              </CardHead>
              <div className="font-display text-[32px] font-extrabold tabular-nums">
                {num(forecast?.predictedKg ?? 0, lang, 1)} {kg}
              </div>
              <p className="m-0 text-[13.5px] text-muted">
                {forecast?.source === 'model' ? pv.forecast.byModel : pv.forecast.bySimple}
                {' · '}
                {s.baselineLine(num(forecast?.baselineKg ?? 0, lang, 1))}
              </p>
              <BtnLink to={APP_ROUTES.forecast} variant="ghostSurface" size="sm" className="mt-[14px]">{s.details}</BtnLink>
            </Card>

            {/* Newest spike card */}
            <Card tone={spike ? 'coral' : 'sage'}>
              <CardHead>
                <CardTitle>{s.alerts}</CardTitle>
                <Svg name="alert" className="text-ink-2" />
              </CardHead>
              <div className="font-display text-[32px] font-extrabold tabular-nums">
                {num(data.anomalies.length, lang, 0)}
              </div>
              <p className="m-0 text-[13.5px] text-muted">
                {spike ? spike.explanation : data.enoughData.anomalies ? s.noSpikeText : s.spikeWait}
              </p>
              <BtnLink to={APP_ROUTES.anomalies} variant="ghostSurface" size="sm" className="mt-[14px]">{s.details}</BtnLink>
            </Card>
          </div>

          {/* Top 3 contributors this month */}
          <Card>
            <CardHead>
              <CardTitle>{s.top}</CardTitle>
              <Chip tone="lav">{s.explained}</Chip>
            </CardHead>
            {top.length === 0 ? (
              <p className="m-0 text-[13.5px] text-muted">{s.noTop}</p>
            ) : (
              <List>
                {top.map((item, i) => (
                  <Li key={`${item.category}.${item.activity}`}>
                    <Rank n={num(i + 1, lang, 0)} />
                    <div className="min-w-0 flex-1">
                      {/* Electricity has one type ("Electricity use"), so the category name would only repeat it */}
                      <LiTitle>
                        {app.types[item.activity] ?? item.activity}
                        {item.category !== 'electricity' && ` · ${app.categories[item.category]}`}
                      </LiTitle>
                      <LiSub>{s.ofTotal(num(item.percent, lang, 1))}</LiSub>
                      <Bar pct={item.percent} color={CAT_BG[item.category]} className="mt-[6px]" />
                    </div>
                    <strong className="whitespace-nowrap tabular-nums">{num(item.kg, lang, 1)} {kg}</strong>
                  </Li>
                ))}
              </List>
            )}
          </Card>

          {/* Top 3 tips */}
          <Card tone="sage">
            <CardHead>
              <CardTitle>{s.best}</CardTitle>
              <Link to={APP_ROUTES.recommendations} className="text-[13.5px] text-forest underline">{s.viewAll}</Link>
            </CardHead>
            {tips.length === 0 ? (
              <p className="m-0 text-[13.5px] text-muted">{s.noTips}</p>
            ) : (
              <List>
                {tips.map((tip) => (
                  <Li key={tip.id} surface>
                    <IconTile tone={tip.category} icon={TIP_ICON[tip.category]} />
                    <div className="min-w-0">
                      <LiTitle>{tip.title}</LiTitle>
                      <LiSub>{s.saves(num(tip.estSavingKg, lang, 1))}</LiSub>
                    </div>
                  </Li>
                ))}
              </List>
            )}
          </Card>
        </>
      )}
    </AppPage>
  )
}
