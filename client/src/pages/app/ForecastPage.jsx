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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:gap-5">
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
