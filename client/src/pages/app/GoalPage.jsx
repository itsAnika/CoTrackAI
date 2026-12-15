/*
 * Monthly goal page (Asma).
 * UI-only preview with sample figures (moved unchanged from the old PreviewPages.jsx).
 */
import { useState } from 'react'
import { AppPage } from '../../components/app/AppLayout'
import { PreviewNotice, rangeCls, useInactive, usePreview } from '../../components/app/preview'
import { btn, cx } from '../../components/app/styles'
import { Bar, Card, CardHead, CardSub, CardTitle, Chip, IconTile, Li, LiTitle, PageHead } from '../../components/app/ui'

export default function GoalPage() {
  const { app, L } = usePreview()
  const g = app.goal
  const [pct, setPct] = useState(15)
  const inactive = useInactive()
  const target = Math.round(265 * (1 - pct / 100))
  return (
    <AppPage art="app-goal" artTitle={g.artTitle} artText={g.artText}>
      <PageHead title={g.title} lead={g.lead} />
      <PreviewNotice />
      <Card>
        <CardHead>
          <CardTitle>{g.yourGoal}</CardTitle>
          <Chip tone="sage">{g.active}</Chip>
        </CardHead>
        <div className="flex flex-col gap-[6px]">
          <div className="flex justify-between">
            <label htmlFor="gPct" className="text-[13.5px] font-semibold text-ink-2">{g.reduceBy}</label>
            <strong className="tabular-nums">{L(pct)}%</strong>
          </div>
          <input id="gPct" type="range" min="5" max="50" step="1" value={pct} onChange={(e) => setPct(+e.target.value)} className={rangeCls} />
          <span className="text-[12.5px] text-muted">{g.hint}</span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[[g.lastMonth, 265, false], [g.target, target, true], [g.toCut, 265 - target, false]].map(([label, v, hi]) => (
            <div key={label} className={cx('flex flex-col items-start gap-[2px] rounded-2xl px-[14px] py-3', hi ? 'bg-sage-50' : 'bg-canvas')}>
              <span className="text-[13px] text-muted">{label}</span>
              <strong className="font-display text-[20px] tabular-nums">{L(v)} {app.units.kg}</strong>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-[10px]">
          <button type="button" className={btn('primary')} onClick={inactive.onClick}>{g.saveGoal}</button>
        </div>
        {inactive.note && <div className="mt-2 text-right">{inactive.note}</div>}
      </Card>
      <Card>
        <CardHead>
          <CardTitle>{g.progress}</CardTitle>
          <Chip tone="coral">{g.above}</Chip>
        </CardHead>
        <Bar pct={100} height="h-4" className="" />
        <CardSub as="p" className="m-0 mt-[10px]">{g.usedOf}</CardSub>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[['transport', 'bus', 62], ['electricity', 'bolt', 139], ['food', 'bowl', 97]].map(([c, icon, v]) => (
            <Li key={c}>
              <IconTile tone={c} icon={icon} />
              <div>
                <LiTitle>{app.categories[c]}</LiTitle>
                <div className="text-[13px] text-muted tabular-nums">{L(v)} {app.units.kg} <span className="text-danger">▲</span></div>
              </div>
            </Li>
          ))}
        </div>
      </Card>
    </AppPage>
  )
}
