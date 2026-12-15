/*
 * Monthly report page (Asma).
 * UI-only preview with sample figures (moved unchanged from the old PreviewPages.jsx).
 */
import { getArt } from '../../assets/illustrations'
import { AppPage } from '../../components/app/AppLayout'
import { Donut } from '../../components/app/charts'
import { CAT_LEGEND, PreviewNotice, useInactive, usePreview } from '../../components/app/preview'
import { btn, cx } from '../../components/app/styles'
import { CardSub, Legend, List, PageHead, Stat, Svg } from '../../components/app/ui'
import { BrandMark, BrandName, InlineSvg } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'

export default function ReportPage() {
  const { app, pv, L, lang, theme } = usePreview()
  const r = pv.report
  const { user } = useAuth()
  const inactive = useInactive()
  const kg = app.units.kg
  const rows = [['transport', 'bg-cat-transport', 62], ['electricity', 'bg-cat-electricity', 139], ['food', 'bg-cat-food', 97]]
  return (
    <AppPage art="app-report" artTitle={r.artTitle} artText={r.artText}>
      <PageHead
        title={r.title}
        lead={r.lead}
        action={
          <button type="button" className={btn('primary')} onClick={inactive.onClick}>
            <Svg name="download" size={18} />
            {r.download}
          </button>
        }
      />
      {inactive.note}
      <PreviewNotice />
      <article className="rounded-[20px] bg-surface p-7 shadow-card">
        <div className="mb-[18px] flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
          <span translate="no" className="inline-flex items-center gap-[10px] font-brand text-[19px] font-extrabold tracking-[-0.02em] text-ink">
            <BrandMark />
            <BrandName />
          </span>
          <div className="text-right">
            <div className="font-display font-bold">{r.heading}</div>
            <CardSub>{r.period(user?.name || '')}</CardSub>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-[14px] sm:grid-cols-4">
          <Stat flat tone="sage" label={r.total} value={L(297)} unit={kg} />
          <Stat flat border label={r.target} value={L(226)} unit={kg} />
          <Stat flat tone="lav" label={r.forecast} value={L(341)} unit={kg} />
          <Stat flat tone="cream" label={r.anomalies} value={L(1)} />
        </div>
        <div className="mt-5 grid grid-cols-1 gap-4">
          <div>
            <h3 className="m-0 mb-[10px] font-display text-[15px] leading-[1.2] tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">{r.breakdown}</h3>
            <div className="grid grid-cols-[130px_1fr] items-center gap-[14px]">
              <Donut values={{ transport: 62, electricity: 139, food: 97 }} total={297} ariaLabel={app.dashboard.breakdownAria} centerLabel={app.units.kgCo2e} />
              <List>
                {rows.map(([c, color, v]) => (
                  <div key={c} className="flex justify-between text-[14px]">
                    <span><i className={cx('mr-2 inline-block size-[10px] rounded-[3px]', color)} />{app.categories[c]}</span>
                    <strong className="tabular-nums">{L(v)} {kg}</strong>
                  </div>
                ))}
              </List>
            </div>
          </div>
          <div>
            <h3 className="m-0 mb-[10px] font-display text-[15px] leading-[1.2] tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">{r.anomalies}</h3>
            <p className="m-0 mb-2 text-[14px]">{r.anomalyLine}</p>
            <h3 className="mt-4 mb-[10px] font-display text-[15px] leading-[1.2] tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">{r.topRecs}</h3>
            {r.recs.map(([line, save]) => (
              <p key={line} className="m-0 mb-[6px] text-[14px]">{line} <span className="text-forest-deep">{save}</span></p>
            ))}
          </div>
        </div>
        <div className="mt-5">
          <h3 className="m-0 mb-[10px] font-display text-[15px] leading-[1.2] tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">{r.weekly}</h3>
          <InlineSvg svg={getArt('chart-report', theme, lang)} />
          <Legend items={CAT_LEGEND(app)} />
        </div>
        <p className="m-0 mt-4 border-t border-line pt-3 text-[13.5px] text-muted">{r.footer}</p>
      </article>
    </AppPage>
  )
}
