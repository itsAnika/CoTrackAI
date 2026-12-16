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
