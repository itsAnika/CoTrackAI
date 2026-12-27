/*
 * Monthly report page (Asma, Task 06).
 * Reads GET /api/reports/monthly?month=YYYY-MM (Anika's Task 08) for the month picked above the report.
 * "Download PDF" opens the browser's print window (window.print()); the user chooses "Save as PDF".
 * Everything that is not the report (sidebar, top bar, buttons, illustration) has Tailwind's print:hidden,
 * so the PDF holds only the report, sized for one A4 page.
 */
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { localToday } from '../../api/client'
import { AppPage } from '../../components/app/AppLayout'
import { Donut, WeeklyBars } from '../../components/app/charts'
import { CAT_LEGEND, usePreview } from '../../components/app/preview'
import { btn, cx, inputCls } from '../../components/app/styles'
import { Card, CardSub, Legend, List, Notice, PageHead, Stat, Svg } from '../../components/app/ui'
import { BrandMark, BrandName } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { usePreferences } from '../../context/PreferencesContext'
import { dayLong, monthLong, num } from '../../lib/format'
import { errorText, useApi } from '../../lib/useApi'

const CATS = [['transport', 'bg-cat-transport'], ['electricity', 'bg-cat-electricity'], ['food', 'bg-cat-food']]

/* Small heading used inside the report. */
function H3({ children, className = '' }) {
  return (
    <h3 className={cx('m-0 mb-[10px] font-display text-[15px] leading-[1.2] tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal', className)}>
      {children}
    </h3>
  )
}

export default function ReportPage() {
  const { app, pv, lang } = usePreview()
  const { theme, setTheme } = usePreferences()
  const r = pv.report
  const kg = app.units.kg
  const { user } = useAuth()

  const today = localToday()
  const currentMonth = today.slice(0, 7) // "YYYY-MM"
  const [month, setMonth] = useState(currentMonth)
  const [monthError, setMonthError] = useState(false) // true = the typed month is before 2000 or in the future

  // Only ask the server for months it accepts; otherwise keep the report and explain the range.
  function pickMonth(value) {
    if (!value) return
    const ok = value >= '2000-01' && value <= currentMonth
    setMonthError(!ok)
    if (ok) setMonth(value)
  }
  const { data, error, loading } = useApi('/reports/monthly', { query: { month, today } })
  const report = data?.report
  const showing = report && report.month === month // hide the old month while the new one loads

  /* Print in Day colours (Night mode would print light text on white paper), then switch back. */
  function downloadPdf() {
    const wasDark = theme === 'dark'
    if (wasDark) flushSync(() => setTheme('light')) // flushSync: apply the colours before the print window opens
    window.print() // waits until the print window is closed
    if (wasDark) setTheme('dark')
  }

  const nameOf = (activity) => app.factorActivity[activity] || app.types[activity] || activity
  const monthName = monthLong(month, lang)

  return (
    <AppPage art="app-report" artTitle={r.artTitle} artText={r.artText}>
      <div className="print:hidden">
        <PageHead
          title={r.title}
          lead={r.lead}
          action={
            <button type="button" className={btn('primary')} onClick={downloadPdf} disabled={!showing || !report.hasData}>
              <Svg name="download" size={18} />
              {r.download}
            </button>
          }
        />
      </div>

      {/* Month picker: any month up to this one */}
      <Card className="print:hidden">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-[6px]">
            <label htmlFor="rMonth" className="text-[13.5px] font-semibold text-ink-2">{r.month}</label>
            <input
              id="rMonth"
              type="month"
              className={inputCls}
              value={month}
              max={currentMonth}
              min="2000-01"
              onChange={(e) => pickMonth(e.target.value)}
              onFocus={() => setMonthError(false)} // trying again hides the old message
              aria-invalid={monthError ? 'true' : undefined}
              aria-describedby={monthError ? 'rMonthErr' : undefined}
            />
            {monthError && <span id="rMonthErr" className="text-[12.5px] text-danger">{r.monthRange}</span>}
          </div>
          <CardSub>{r.printHint}</CardSub>
        </div>
      </Card>

      {/* Error state */}
      {error && <Card className="print:hidden"><Notice kind="error">{errorText(error, app)}</Notice></Card>}

      {/* Loading state */}
      {!showing && loading && !error && <Card><CardSub>{app.common.loading}</CardSub></Card>}

      {/* Empty state: nothing logged in that month */}
      {showing && !report.hasData && (
        <Card>
          <div className="font-display text-[17px] font-bold">{r.emptyTitle}</div>
          <CardSub as="p" className="m-0 mt-1">{r.emptyText}</CardSub>
        </Card>
      )}

      {showing && report.hasData && (
        <article className="rounded-[20px] bg-surface p-7 shadow-card [print-color-adjust:exact] print:rounded-none print:p-0 print:shadow-none">
          {/* [print-color-adjust:exact] keeps the coloured squares and card backgrounds in the PDF */}
          {/* Header */}
          <div className="mb-[18px] flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
            <span translate="no" className="inline-flex items-center gap-[10px] font-brand text-[19px] font-extrabold tracking-[-0.02em] text-ink">
              <BrandMark />
              <BrandName />
            </span>
            <div className="text-right">
              <div className="font-display font-bold">{r.heading}</div>
              <CardSub>{r.period(monthName, user?.name || '')}</CardSub>
            </div>
          </div>

          {/* The 4 numbers */}
          <div className="grid grid-cols-2 gap-[14px] sm:grid-cols-4 print:grid-cols-4">
            <Stat
              flat tone="sage" label={r.total} value={num(report.totalKg, lang, 0)} unit={kg}
              delta={report.previousMonth.changePct === null
                ? r.noLastMonth
                : r.vsLast(report.previousMonth.changePct > 0 ? '+' : '', num(report.previousMonth.changePct, lang, 1))}
              deltaTone={report.previousMonth.changePct > 0 ? 'up' : 'down'}
            />
            {report.goal ? (
              <Stat
                flat border label={r.target} value={num(report.goal.targetKg, lang, 0)} unit={kg}
                delta={report.goal.percentUsed === null ? undefined : r.goalUsed(num(Math.round(report.goal.percentUsed), lang, 0))}
                deltaTone={report.goal.status === 'above' ? 'up' : 'down'}
              />
            ) : (
              <Stat flat border label={r.target} valueText={r.noGoal} />
            )}
            {report.forecast ? (
              <Stat flat tone="lav" label={r.forecast} value={num(report.forecast.predictedKg, lang, 0)} unit={kg} />
            ) : (
              <Stat flat tone="lav" label={r.forecast} valueText="—" delta={report.isCurrentMonth ? undefined : r.forecastOnlyNow} />
            )}
            <Stat flat tone="cream" label={r.anomalies} value={num(report.anomalies.length, lang, 0)} />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 2xl:grid-cols-2 print:grid-cols-2">
            {/* Category breakdown */}
            <div className="break-inside-avoid">
              <H3>{r.breakdown}</H3>
              <div className="grid grid-cols-[110px_1fr] items-center gap-[14px]">
                <Donut values={report.byCategory} total={report.totalKg} ariaLabel={app.dashboard.breakdownAria} centerLabel={app.units.kgCo2e} />
                <List>
                  {CATS.map(([c, color]) => (
                    <div key={c} className="flex justify-between text-[14px]">
                      <span><i className={cx('mr-2 inline-block size-[10px] rounded-[3px]', color)} />{app.categories[c]}</span>
                      <strong className="whitespace-nowrap tabular-nums">{num(report.byCategory[c], lang, 1)} {kg}</strong>
                    </div>
                  ))}
                </List>
              </div>
            </div>

            {/* Top 3 activities */}
            <div className="break-inside-avoid">
              <H3>{r.contributors}</H3>
              {report.topContributors.map((t, i) => (
                <p key={`${t.category}.${t.activity}`} className="m-0 mb-[6px] flex justify-between gap-3 text-[14px]">
                  <span>{num(i + 1, lang, 0)}. {nameOf(t.activity)} <span className="text-muted">({app.categories[t.category]})</span></span>
                  <strong className="whitespace-nowrap tabular-nums">{num(t.kg, lang, 1)} {kg} · {num(t.percent, lang, 0)}%</strong>
                </p>
              ))}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 2xl:grid-cols-2 print:grid-cols-2">
            {/* Spikes in this month */}
            <div className="break-inside-avoid">
              <H3>{r.anomalies}</H3>
              {report.anomalies.length === 0 && <p className="m-0 text-[14px] text-muted">{r.noAnomalies}</p>}
              {report.anomalies.map((a) => (
                <p key={a.id} className="m-0 mb-2 text-[14px]">• {a.explanation}</p>
              ))}
            </div>

            {/* Top 3 open recommendations */}
            <div className="break-inside-avoid">
              <H3>{r.topRecs}</H3>
              {report.recommendations.length === 0 && <p className="m-0 text-[14px] text-muted">{r.noRecs}</p>}
              {report.recommendations.map((t, i) => (
                <p key={t.id} className="m-0 mb-[6px] text-[14px]">
                  {num(i + 1, lang, 0)}. {t.title} <span className="whitespace-nowrap text-forest-deep">(−{num(t.estSavingKg, lang, 1)} {kg})</span>
                </p>
              ))}
              {report.completedThisMonth.count > 0 && (
                <p className="m-0 mt-2 text-[13.5px] text-forest-deep">
                  {r.completed(num(report.completedThisMonth.count, lang, 0), num(report.completedThisMonth.savedKg, lang, 1))}
                </p>
              )}
            </div>
          </div>

          {/* Weekly trend: days 1–7, 8–14, … of the month (labels show each block's last day) */}
          <div className="mt-5 break-inside-avoid">
            <H3>{r.weekly}</H3>
            <div className="mx-auto max-w-[560px]">
              <WeeklyBars weeks={report.weekly.map((w) => ({ ...w, end: w.to }))} ariaLabel={r.weeklyAria} />
            </div>
            <Legend items={CAT_LEGEND(app)} />
          </div>

          <p className="m-0 mt-4 border-t border-line pt-3 text-[13.5px] text-muted">
            {r.footer(monthName, dayLong(report.generatedAt.slice(0, 10), lang))}
          </p>
        </article>
      )}
    </AppPage>
  )
}
