import { Link } from 'react-router-dom'
import { localToday } from '../../api/client'
import { AppPage, useAppData } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import { Donut, WeeklyBars } from '../../components/app/charts'
import {
  Bar, BtnLink, Card, CardHead, CardSub, CardTitle, Chip, IconTile, Legend, Li, LiEnd, LiSub, LiTitle, List, Notice, PageHead, Stat, Svg,
} from '../../components/app/ui'
import { CAT_BG, CAT_SWATCH } from '../../components/app/styles'
import { usePreferences } from '../../context/PreferencesContext'
import { activityIcon, activityTitle, CATEGORY_TONE } from '../../lib/activity'
import { dayShort, localize, num } from '../../lib/format'
import { errorText, useApi } from '../../lib/useApi'

const CATS = ['transport', 'electricity', 'food']

/* Whole kg with thousands separators, so big totals stay readable: 12428 → "12,428". */
const kgWhole = (v, lang) => localize(Math.round(v || 0).toLocaleString('en-US'), lang)

/* Very large percentages are shown as "999%+" so the card keeps its size. */
const pctText = (p, lang) => (p > 999 ? `${localize(999, lang)}%+` : `${num(Math.round(p), lang, 0)}%`)

export default function DashboardPage() {
  const { t, lang } = usePreferences()
  const app = t.app
  const d = app.dashboard
  const { version } = useAppData()
  const { data, error, loading } = useApi('/dashboard', { query: { today: localToday() } }, version)
  // While loading, cards show "—" with no text; "No goal set yet" etc. only once the data has arrived (#47).
  const waiting = !data

  const legend = CATS.map((c) => ({ label: app.categories[c], color: CAT_SWATCH[c] }))
  const kg = app.units.kg
  const goal = data?.goal ?? null
  const saved = data?.insights?.recommendationStats ?? null // { completed, savedKg }
  const ins = data?.insights ?? null // AI insights preview for the card at the bottom

  let monthDelta = { text: waiting ? ' ' : d.noLastMonth, tone: 'muted' }
  if (data?.lastMonth.hasData && data.lastMonth.totalKg > 0) {
    const pct = Math.round(((data.thisMonth.totalKg - data.lastMonth.totalKg) / data.lastMonth.totalKg) * 100)
    monthDelta = pct >= 0
      ? { text: d.vsLast('▲', num(Math.abs(pct), lang, 0)), tone: 'up' }
      : { text: d.vsLast('▼', num(Math.abs(pct), lang, 0)), tone: 'down' }
  }

  return (
    <AppPage art="app-dashboard" artTitle={d.artTitle} artText={d.artText}>
      <PageHead
        title={app.titles.dashboard}
        lead={d.lead}
        action={
          <BtnLink to={APP_ROUTES.transport}>
            <Svg name="plus" size={18} />
            {app.common.logActivity}
          </BtnLink>
        }
      />
      {loading && !data && <p role="status" className="m-0 text-[13.5px] text-muted">{app.common.loading}</p>}
      {error && <Notice kind="error">{errorText(error, app)}</Notice>}

      {/* 2 × 2 cards, and 4 in a row only when the content area itself is wide (≥ 1024 px),
          so labels like "Top emission category" never get squeezed. */}
      <div className="@container">
      <div className="grid grid-cols-2 gap-5 @5xl:grid-cols-4">
        <Stat icon="leaf" label={d.thisMonth} value={data ? kgWhole(data.thisMonth.totalKg, lang) : '—'} unit={data ? kg : undefined} delta={data ? monthDelta.text : ' '} deltaTone={monthDelta.tone} />
        {goal ? (
          <Stat icon="target" label={d.target} value={kgWhole(goal.targetKg, lang)} unit={kg} delta={goal.reductionPct > 0 ? d.targetBelow(num(Math.round(goal.reductionPct), lang, 0)) : ' '} />
        ) : (
          <Stat icon="target" label={d.target} value="—" delta={waiting ? ' ' : d.noGoal} />
        )}
        {data?.forecast ? (
          <Stat tone="lav" icon="trend" label={d.forecast} value={kgWhole(data.forecast.predictedKg, lang)} unit={kg} delta={d.forecastBase(kgWhole(data.forecast.baselineKg, lang))} deltaTone="lav" />
        ) : (
          <Stat tone="lav" icon="trend" label={d.forecast} value="—" delta={waiting ? ' ' : d.noForecast} deltaTone="lav" />
        )}
        <Stat
          tone="cream"
          icon="bolt"
          label={d.top}
          valueText={data?.topCategory ? app.categories[data.topCategory.category] : '—'}
          delta={data?.topCategory ? d.ofMonth(num(Math.round(data.topCategory.share * 100), lang, 0)) : waiting ? ' ' : d.noTop}
        />
        {/* Task 10: kg saved by tips marked as done (Recommendations page). Full width under the 4 cards. */}
        <Link to={APP_ROUTES.recommendations} className="col-span-2 text-ink no-underline @5xl:col-span-4">
          <Stat
            tone="sage"
            icon="leaf"
            label={d.saved}
            value={waiting ? '—' : num(saved?.savedKg ?? 0, lang, 1)}
            unit={waiting ? undefined : kg}
            delta={waiting ? ' ' : saved?.completed ? d.savedFrom(num(saved.completed, lang, 0), saved.completed) : d.savedNone}
            deltaTone="down"
          />
        </Link>
      </div>
      </div>

      {data && !data.hasActivity ? (
        <Card>
          <CardHead>
            <div>
              <CardTitle>{d.emptyTitle}</CardTitle>
              <CardSub>{d.emptyText}</CardSub>
            </div>
          </CardHead>
          <div className="grid grid-cols-1 gap-[10px] sm:grid-cols-3">
            {CATS.map((c) => (
              <Link key={c} to={APP_ROUTES[c]} className="text-ink no-underline">
                <Li>
                  <IconTile tone={CATEGORY_TONE[c]} icon={{ transport: 'bus', electricity: 'bolt', food: 'bowl' }[c]} />
                  <LiTitle>{app.categories[c]}</LiTitle>
                  <LiEnd><Svg name="arrow" size={18} className="text-muted" /></LiEnd>
                </Li>
              </Link>
            ))}
          </div>
        </Card>
      ) : (
        <Card>
          <CardHead>
            <div>
              <CardTitle>{d.weekly}</CardTitle>
              <CardSub>{d.weeklySub}</CardSub>
            </div>
            <Legend items={legend} />
          </CardHead>
          <div>{data && <WeeklyBars weeks={data.weekly} ariaLabel={d.weeklyAria} />}</div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Card>
          <CardHead>
            <CardTitle>{d.breakdown}</CardTitle>
          </CardHead>
          {/* Donut and list sit side by side, and wrap onto two rows when the card is narrow. */}
          <div className="flex flex-wrap items-center gap-5">
            <div className="w-[140px] shrink-0">
              <Donut values={data?.thisMonth.byCategory ?? { transport: 0, electricity: 0, food: 0 }} total={data?.thisMonth.totalKg ?? 0} ariaLabel={d.breakdownAria} centerLabel={app.units.kgCo2e} />
            </div>
            <List className="min-w-[180px] flex-1">
              {CATS.map((c) => {
                const v = data?.thisMonth.byCategory[c] ?? 0
                const total = data?.thisMonth.totalKg || 0
                return (
                  <div key={c}>
                    <div className="flex justify-between gap-3 text-[13.5px]">
                      <span className="min-w-0 truncate">{app.categories[c]}</span>
                      <strong className="whitespace-nowrap tabular-nums">{kgWhole(v, lang)} {kg}</strong>
                    </div>
                    <Bar pct={total ? (v / total) * 100 : 0} color={CAT_BG[c]} />
                  </div>
                )
              })}
            </List>
          </div>
        </Card>

        {goal ? (
          <Card>
            <CardHead>
              <CardTitle>{d.targetCmp}</CardTitle>
              {goal.status === 'above' && <Chip tone="coral">{d.aboveTarget}</Chip>}
            </CardHead>
            <div className="font-display text-[28px] font-extrabold tabular-nums">
              {goal.percentUsed === null ? '—' : pctText(goal.percentUsed, lang)}
            </div>
            <CardSub className="mb-[10px]">{d.usedOf(kgWhole(goal.usedKg, lang), kgWhole(goal.targetKg, lang))}</CardSub>
            {/* The bar turns coral when this month is above the target. */}
            <Bar pct={goal.percentUsed ?? 100} color={goal.status === 'above' ? 'bg-coral-700' : undefined} height="h-[10px]" className="" />
            <BtnLink to={APP_ROUTES.goal} variant="soft" size="sm" className="mt-4">
              {d.editGoal}
            </BtnLink>
          </Card>
        ) : (
          <Card>
            <CardHead>
              <CardTitle>{d.targetCmp}</CardTitle>
              <Chip tone="sage">{d.noTarget}</Chip>
            </CardHead>
            <div className="font-display text-[28px] font-extrabold tabular-nums">—</div>
            <CardSub className="mb-[10px]">{d.usedNoTarget(kgWhole(data?.thisMonth.totalKg ?? 0, lang))}</CardSub>
            <Bar pct={0} height="h-[10px]" className="" />
            <BtnLink to={APP_ROUTES.goal} variant="soft" size="sm" className="mt-4">
              {d.setGoal}
            </BtnLink>
          </Card>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Card>
          <CardHead>
            <CardTitle>{d.recent}</CardTitle>
            <Link to={APP_ROUTES.history} className="text-[13.5px] text-forest underline">
              {app.common.viewAll}
            </Link>
          </CardHead>
          <List>
            {data?.recent.length === 0 && <Li><LiSub>{app.common.noEntries}</LiSub></Li>}
            {data?.recent.map((a) => (
              <Li key={a.id}>
                <IconTile tone={CATEGORY_TONE[a.category]} icon={activityIcon(a)} />
                <div className="min-w-0">
                  <LiTitle>{activityTitle(a, app, lang)}</LiTitle>
                  <LiSub>{dayShort(a.date, lang)}</LiSub>
                </div>
                <LiEnd>
                  <strong className="whitespace-nowrap tabular-nums">{num(a.emissionKg, lang, 1)} {kg}</strong>
                </LiEnd>
              </Li>
            ))}
          </List>
        </Card>

        <Card tone="sky">
          <CardHead>
            <CardTitle>{d.insights}</CardTitle>
            <Chip tone="lav">{d.ai}</Chip>
          </CardHead>
          {/* Real AI insights preview from GET /api/dashboard (newest spike, top source, best tip) */}
          <List>
            {!ins || ins.weeksOfData === 0 ? (
              <Li surface>
                <IconTile tone="lav" icon="trend" />
                <div className="min-w-0">
                  <LiTitle>{waiting ? app.common.loading : d.insightsSoonT}</LiTitle>
                  {!waiting && <LiSub>{d.insightsSoonS}</LiSub>}
                </div>
              </Li>
            ) : (
              <>
                <Li surface>
                  <IconTile tone={ins.latestAnomaly ? 'coral' : 'forest'} icon="alert" />
                  <div className="min-w-0">
                    <LiTitle>{ins.latestAnomaly ? d.insSpike : d.insNoSpike}</LiTitle>
                    <LiSub>{ins.latestAnomaly ? ins.latestAnomaly.explanation : d.insNoSpikeS}</LiSub>
                  </div>
                </Li>
                {ins.topContributor && (
                  <Li surface>
                    <IconTile tone={ins.topContributor.category} icon={activityIcon({ category: ins.topContributor.category, type: ins.topContributor.activity })} />
                    <div className="min-w-0">
                      <LiTitle>{d.insTop(app.types[ins.topContributor.activity] ?? ins.topContributor.activity)}</LiTitle>
                      <LiSub>{d.insTopS(num(ins.topContributor.kg, lang, 1), num(ins.topContributor.percent, lang, 0))}</LiSub>
                    </div>
                  </Li>
                )}
                {ins.topTip && (
                  <Li surface>
                    <IconTile tone="lav" icon="leaf" />
                    <div className="min-w-0">
                      <LiTitle>{d.insTip}: {ins.topTip.title}</LiTitle>
                      <LiSub>{d.insTipS(num(ins.topTip.estSavingKg, lang, 1))}</LiSub>
                    </div>
                  </Li>
                )}
              </>
            )}
          </List>
          <BtnLink to={APP_ROUTES.insights} variant="ghostSurface" size="sm" className="mt-[14px]">
            {d.openInsights}
            <Svg name="arrow" size={18} />
          </BtnLink>
        </Card>
      </div>
    </AppPage>
  )
}
