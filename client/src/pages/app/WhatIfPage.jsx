/*
 * What-If simulator page (Rajani).
 * UI-only preview with sample figures (moved unchanged from the old PreviewPages.jsx).
 */
import { useState } from 'react'
import { AppPage } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import { PreviewNotice, rangeCls, usePreview } from '../../components/app/preview'
import { btn } from '../../components/app/styles'
import { Bar, BtnLink, Card, CardHead, CardSub, CardTitle, Chip, PageHead } from '../../components/app/ui'

export default function WhatIfPage() {
  const { app, pv, L } = usePreview()
  const w = pv.whatif
  const init = { car: 40, ac: 2, beef: 1 }
  const [v, setV] = useState(init)
  const fields = [
    ['car', w.car, 0, 100, (x) => w.pct(L(x))],
    ['ac', w.ac, 0, 8, (x) => w.hours(L(x))],
    ['beef', w.beef, 0, 4, (x) => w.perWeek(L(x))],
  ]
  return (
    <AppPage art="app-whatif" artTitle={w.artTitle} artText={w.artText}>
      <PageHead title={w.title} lead={w.lead} />
      <PreviewNotice />
      <Card>
        <CardTitle className="mb-[6px]">{w.changes}</CardTitle>
        <p className="m-0 mb-4 text-[13.5px] text-muted">{w.changesSub}</p>
        <div className="flex flex-col gap-5">
          {fields.map(([k, label, min, max, fmt]) => (
            <div key={k} className="flex flex-col gap-[6px]">
              <div className="flex justify-between gap-3">
                <label htmlFor={`w-${k}`} className="text-[13.5px] font-semibold text-ink-2">{label}</label>
                <strong className="tabular-nums">{fmt(v[k])}</strong>
              </div>
              <input id={`w-${k}`} type="range" min={min} max={max} value={v[k]} onChange={(e) => setV((s) => ({ ...s, [k]: +e.target.value }))} className={rangeCls} />
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <CardHead>
          <CardTitle>{w.comparison}</CardTitle>
          <Chip tone="lav">{w.nextMonth}</Chip>
        </CardHead>
        {[[w.current, 341, 100, 'bg-track'], [w.withChanges, 262, 76.65, 'bg-sage-400']].map(([label, kg, pct, color]) => (
          <div key={label} className="mb-[14px]">
            <div className="flex justify-between text-[14px]">
              <span>{label}</span>
              <strong className="tabular-nums">{L(kg)} {app.units.kg}</strong>
            </div>
            <Bar pct={pct} color={color} track="bg-canvas" height="h-4" className="mt-[6px]" />
          </div>
        ))}
        <div className="mt-[6px] flex items-center gap-[14px] rounded-2xl bg-sage-50 px-4 py-[14px]">
          <div>
            <CardSub>{w.avoid}</CardSub>
            <div className="font-display text-[24px] font-extrabold text-forest-deep tabular-nums">
              −{L(80)} {app.units.kg} <small className="text-[14px]">({L(23)}%)</small>
            </div>
          </div>
          <div className="ml-auto flex flex-col gap-1 text-[13px] text-ink-2">
            {w.split.map((s) => <span key={s}>{s}</span>)}
          </div>
        </div>
      </Card>
      <div className="flex flex-wrap justify-end gap-[10px]">
        <button type="button" className={btn('ghost')} onClick={() => setV(init)}>{w.reset}</button>
        <BtnLink to={APP_ROUTES.recommendations}>{w.toActions}</BtnLink>
      </div>
    </AppPage>
  )
}
