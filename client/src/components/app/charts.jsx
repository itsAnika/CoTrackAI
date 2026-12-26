/*
 * Live charts drawn with the same geometry as the design's SVG charts.
 */
import { usePreferences } from '../../context/PreferencesContext'
import { dayAxis, localize, num } from '../../lib/format'

const CATS = ['transport', 'electricity', 'food']
const CAT_FILL = { transport: '#5B9A78', electricity: '#6FAFD8', food: '#E2B14F' }
const AXIS_TEXT = { fontFamily: '"Inter", "Hind Siliguri", system-ui, sans-serif', fontSize: 11, fill: 'var(--color-muted)' }

/* Stacked weekly bars: viewBox 0 -12 560 238, plot 34–560 × 0–200, 8 weeks. */
export function WeeklyBars({ weeks, ariaLabel }) {
  const { lang, t } = usePreferences()
  const totals = weeks.map((w) => CATS.reduce((s, c) => s + w[c], 0))
  const maxTotal = Math.max(...totals, 0)
  const top = maxTotal > 0 ? Math.max(3, Math.ceil((maxTotal * 1.1) / 3) * 3) : 3
  const scale = 200 / top
  const slot = 526 / weeks.length
  const barW = slot * 0.56
  const ticks = [0, 1, 2, 3].map((i) => (top * i) / 3)

  return (
    <svg viewBox="0 -12 560 238" role="img" aria-label={ariaLabel} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {/* Colour is not the only signal (#51): electricity bars are striped, food bars dotted, like the legend. */}
      <defs>
        <pattern id="pat-electricity" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="2" height="6" fill="white" opacity="0.6" />
        </pattern>
        <pattern id="pat-food" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.3" fill="white" opacity="0.75" />
        </pattern>
      </defs>
      {ticks.map((v) => {
        const y = 200 - v * scale
        return (
          <g key={v}>
            <line x1="34" x2="560" y1={y} y2={y} style={{ stroke: 'var(--color-line)' }} strokeDasharray="3 4" />
            <text x="0" y={y + 4} style={AXIS_TEXT}>
              {localize(Math.round(v), lang)}
            </text>
          </g>
        )
      })}
      {weeks.map((w, i) => {
        const x = 34 + i * slot + (slot - barW) / 2
        let cursor = 200
        return (
          <g key={w.end}>
            {CATS.map((c) => {
              const h = w[c] * scale
              if (h <= 0) return null
              const y = cursor - h
              cursor -= h
              const height = Math.max(h - 2, 0.5)
              return (
                <g key={`${w.end}-${c}-${w[c]}`}>
                  {/* Hover tooltip: category and kg for this part of the bar */}
                  <title>{`${t.app.categories[c]}: ${num(w[c], lang, 1)} kg`}</title>
                  <rect x={x} y={y} width={barW} height={height} rx="5" fill={CAT_FILL[c]} opacity="0.82">
                    <animate attributeName="height" from="0" to={height} dur=".7s" fill="freeze" />
                    <animate attributeName="y" from="200" to={y} dur=".7s" fill="freeze" />
                  </rect>
                  {c !== 'transport' && (
                    <rect x={x} y={y} width={barW} height={height} rx="5" fill={`url(#pat-${c})`}>
                      <animate attributeName="height" from="0" to={height} dur=".7s" fill="freeze" />
                      <animate attributeName="y" from="200" to={y} dur=".7s" fill="freeze" />
                    </rect>
                  )}
                </g>
              )
            })}
            <text x={x + barW / 2} y="218" textAnchor="middle" style={AXIS_TEXT}>
              {dayAxis(w.end, lang)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/* Donut: r=58 ring at (80,80), 22px stroke, segments clockwise from the top. */
export function Donut({ values, total, ariaLabel, centerLabel }) {
  const { lang } = usePreferences()
  const sum = CATS.reduce((s, c) => s + values[c], 0)
  const r = 58
  const gap = 0.02
  const pt = (a) => [80 + r * Math.sin(a), 80 - r * Math.cos(a)]
  let start = 0
  const arcs = []
  if (sum > 0) {
    for (const c of CATS) {
      const sweep = (values[c] / sum) * Math.PI * 2
      if (sweep <= 0) continue
      const end = start + sweep
      const a0 = start
      const a1 = Math.max(start + 0.0001, end - gap)
      const [x0, y0] = pt(a0)
      const [x1, y1] = pt(sweep >= Math.PI * 2 - 1e-6 ? a0 + Math.PI * 2 - gap : a1)
      const large = a1 - a0 > Math.PI ? 1 : 0
      arcs.push(<path key={c} d={`M${x0} ${y0} A58 58 0 ${large} 1 ${x1} ${y1}`} stroke={CAT_FILL[c]} strokeWidth="22" fill="none" />)
      start = end
    }
  }
  return (
    <svg viewBox="0 0 160 160" role="img" aria-label={ariaLabel} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {sum === 0 && <circle cx="80" cy="80" r="58" stroke="var(--color-sage-50)" strokeWidth="22" fill="none" />}
      {arcs}
      <text x="80" y="76" textAnchor="middle" style={{ ...AXIS_TEXT }}>
        {centerLabel}
      </text>
      <text x="80" y="98" textAnchor="middle" style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 22, fill: 'var(--color-ink)', fontWeight: 800 }}>
        {num(total, lang, 0)}
      </text>
    </svg>
  )
}
