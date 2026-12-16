/*
 * Recommendations page (Rajani).
 * UI-only preview with sample figures (moved unchanged from the old PreviewPages.jsx).
 */
import { useState } from 'react'
import { AppPage } from '../../components/app/AppLayout'
import { PreviewNotice, Rank, useInactive, usePreview } from '../../components/app/preview'
import { Card, CardHead, CardSub, CardTitle, IconTile, List, PageHead, Stat } from '../../components/app/ui'

export default function RecommendationsPage() {
  const { app, pv, L } = usePreview()
  const r = pv.recs
  const tiles = [['transport', 'bus'], ['food', 'bowl'], ['electricity', 'bolt'], ['electricity', 'bolt'], ['electricity', 'bolt'], ['food', 'bowl'], ['transport', 'bus']]
  const [done, setDone] = useState([])
  const inactive = useInactive()
  return (
    <AppPage art="app-recommendations" artTitle={r.artTitle} artText={r.artText}>
      <PageHead title={r.title} lead={r.lead} />
      <PreviewNotice />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:gap-5">
        <Stat tone="sage" icon="leaf" label={r.saved} value={L(0)} unit={app.units.kg} />
        <Stat icon="list" label={r.open} value={L(7)} />
        <Stat icon="check" label={r.completed} value={L(0)} />
      </div>
      <Card>
        <CardHead>
          <div>
            <CardTitle>{r.ranked}</CardTitle>
            <CardSub>{r.rankedSub}</CardSub>
          </div>
        </CardHead>
        {inactive.note && <div className="mb-3">{inactive.note}</div>}
        <List>
          {r.items.map(([title, sub, kg], i) => (
            <div key={title} className="flex items-center gap-4 rounded-[18px] border border-line bg-surface p-4 transition-all duration-300">
              <Rank n={L(i + 1)} />
              <IconTile tone={tiles[i][0]} icon={tiles[i][1]} />
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{title}</div>
                <CardSub>{sub}</CardSub>
              </div>
              <div className="text-right">
                <div className="font-display font-extrabold text-forest-deep tabular-nums">{kg}</div>
                <CardSub>{r.perMonth}</CardSub>
              </div>
              <label className="ml-2 flex cursor-pointer items-center gap-[10px] text-[14px]">
                <input
                  type="checkbox"
                  className="size-5 accent-forest"
                  checked={done.includes(i)}
                  onChange={() => { setDone((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i])); inactive.onClick() }}
                />
                <span className="sr-only">{r.mark}</span>
              </label>
            </div>
          ))}
        </List>
      </Card>
    </AppPage>
  )
}
