/*
 * AI Insights hub (Anika). UI-only preview for now: it reproduces the design board with sample
 * figures and says clearly that the feature is not active yet. It links to the Forecast,
 * Anomalies and Recommendations pages (Rajani). Moved here unchanged from the old PreviewPages.jsx.
 */
import { Link } from 'react-router-dom'
import { AppPage } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import {
  Alert, AlertText, Bar, BtnLink, Card, CardHead, CardTitle, Chip, IconTile, Li, LiSub, LiTitle, List, PageHead, Svg,
} from '../../components/app/ui'
import { usePreferences } from '../../context/PreferencesContext'
import { previewTranslations } from '../../i18n/preview'
import { localize } from '../../lib/format'

function usePreview() {
  const { t, lang, theme } = usePreferences()
  return { app: t.app, pv: previewTranslations[lang], lang, theme, L: (s) => localize(s, lang) }
}

function PreviewNotice() {
  const { app } = usePreview()
  return (
    <Alert tone="cream" icon="book" title={app.common.previewTitle}>
      <AlertText>{app.common.previewText}</AlertText>
    </Alert>
  )
}


function Rank({ n }) {
  return <span className="grid h-[34px] flex-[0_0_34px] place-items-center rounded-[11px] bg-cream font-display font-extrabold text-cream-700">{n}</span>
}

export default function InsightsPage() {
  const { app, pv, L } = usePreview()
  const s = pv.insights
  const top = [['electricity', 'bg-cat-electricity', 100, 139], ['food', 'bg-cat-food', 69.87, 97], ['transport', 'bg-cat-transport', 44.47, 62]]
  const acts = [['transport', 'bus'], ['food', 'bowl'], ['electricity', 'bolt']]
  return (
    <AppPage art="app-insights" artTitle={s.artTitle} artText={s.artText}>
      <PageHead title={s.title} lead={s.lead} />
      <PreviewNotice />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[['lav', s.forecast, 'trend', `${L(341)} ${app.units.kg}`, s.trendingUp, APP_ROUTES.forecast], ['coral', s.alerts, 'alert', L(1), s.alertLine, APP_ROUTES.anomalies]].map(([tone, title, icon, value, line, to]) => (
          <Card key={title} tone={tone}>
            <CardHead>
              <CardTitle>{title}</CardTitle>
              <Svg name={icon} className="text-ink-2" />
            </CardHead>
            <div className="font-display text-[32px] font-extrabold tabular-nums">{value}</div>
            <p className="m-0 text-[13.5px] text-muted">{line}</p>
            <BtnLink to={to} variant="ghostSurface" size="sm" className="mt-[14px]">{s.details}</BtnLink>
          </Card>
        ))}
      </div>
      <Card>
        <CardHead>
          <CardTitle>{s.top}</CardTitle>
          <Chip tone="lav">{s.explained}</Chip>
        </CardHead>
        <List>
          {top.map(([c, color, w, kg], i) => (
            <Li key={c}>
              <Rank n={L(i + 1)} />
              <div className="flex-1">
                <LiTitle>{app.categories[c]}</LiTitle>
                <Bar pct={w} color={color} className="mt-[6px]" />
              </div>
              <strong className="tabular-nums">{L(kg)} {app.units.kg}</strong>
            </Li>
          ))}
        </List>
      </Card>
      <Card tone="sage">
        <CardHead>
          <CardTitle>{s.best}</CardTitle>
          <Link to={APP_ROUTES.recommendations} className="text-[13.5px] text-forest underline">{s.viewAll}</Link>
        </CardHead>
        <List>
          {s.actions.map(([title, sub], i) => (
            <Li key={title} surface>
              <IconTile tone={acts[i][0]} icon={acts[i][1]} />
              <div>
                <LiTitle>{title}</LiTitle>
                <LiSub>{sub}</LiSub>
              </div>
            </Li>
          ))}
        </List>
      </Card>
    </AppPage>
  )
}
