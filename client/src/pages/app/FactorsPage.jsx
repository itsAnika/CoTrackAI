/*
 * Emission factors page (Asma, Task 03).
 * Shows the factor library from GET /api/factors (the reconciled Bangladesh dataset from Task 02).
 * Rows with estimate: true get an "Estimate" badge. Loading, error and empty states are handled.
 */
import { useMemo, useState } from 'react'
import { AppPage } from '../../components/app/AppLayout'
import {
  Alert, AlertText, Card, CardHead, Chip, Notice, PageHead, TableWrap, Td, Th,
} from '../../components/app/ui'
import { CATEGORY_CHIP, inputCls } from '../../components/app/styles'
import { usePreferences } from '../../context/PreferencesContext'
import { localize, num } from '../../lib/format'
import { errorText, useApi } from '../../lib/useApi'

const COLUMNS = 7 // number of table columns (used by the one-cell message rows)

export default function FactorsPage() {
  const { t, lang } = usePreferences()
  const app = t.app
  const f = app.factors
  const { data, error, loading } = useApi('/factors')
  const [q, setQ] = useState('')

  const nameOf = (r) => app.factorActivity[r.activity] || app.types[r.activity] || r.activity

  const all = useMemo(() => data?.factors ?? [], [data])
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return all
    return all.filter((r) => {
      const name = app.factorActivity[r.activity] || app.types[r.activity] || r.activity
      return `${r.category} ${app.categories[r.category]} ${name} ${r.activity}`.toLowerCase().includes(term)
    })
  }, [all, q, app])

  // One full-width message row inside the table (loading / empty / no match).
  const messageRow = (text) => (
    <tr><td colSpan={COLUMNS} className="border-t border-line px-[14px] py-3 text-muted">{text}</td></tr>
  )

  return (
    <AppPage art="app-factors" artTitle={f.artTitle} artText={f.artText}>
      <PageHead title={f.title} lead={f.lead} />
      <Alert tone="cream" icon="book" title={f.aboutTitle}>
        <AlertText>{f.aboutText}</AlertText>
      </Alert>
      <Card>
        <CardHead>
          <div className="flex min-w-[220px] flex-1 flex-col gap-[6px]">
            <label htmlFor="fq" className="sr-only">{f.search}</label>
            <input id="fq" className={inputCls} placeholder={f.search} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Chip tone="sky">{f.dataset}</Chip>
        </CardHead>
        {error && <div className="mb-3"><Notice kind="error">{errorText(error, app)}</Notice></div>}
        <TableWrap>
          <thead>
            <tr>
              <Th>{f.cols.category}</Th>
              <Th>{f.cols.activity}</Th>
              <Th right>{f.cols.value}</Th>
              <Th>{f.cols.unit}</Th>
              <Th>{f.cols.country}</Th>
              <Th>{f.cols.year}</Th>
              <Th>{f.cols.source}</Th>
            </tr>
          </thead>
          <tbody>
            {!data && loading && messageRow(app.common.loading)}
            {data && all.length === 0 && messageRow(f.empty)}
            {all.length > 0 && rows.length === 0 && messageRow(f.noMatch)}
            {rows.map((r) => (
              <tr key={r.id}>
                <Td><Chip tone={CATEGORY_CHIP[r.category]}>{app.categories[r.category]}</Chip></Td>
                <Td>
                  <div className="flex items-center gap-2">
                    {nameOf(r)}
                    {/* Provisional values (no verified Bangladesh figure yet) */}
                    {r.estimate && <span title={f.estimateHint}><Chip tone="coral">{f.estimate}</Chip></span>}
                  </div>
                </Td>
                <Td right num><strong>{num(r.value, lang, 4)}</strong></Td>
                <Td>{app.common.perUnit[r.unit]}</Td>
                <Td>{r.country === 'Bangladesh' ? f.bangladesh : r.country}</Td>
                <Td num>{localize(r.year, lang)}</Td>
                <Td>
                  {r.source ? (
                    // Long source text wraps inside a fixed width; the link opens the original document.
                    <div className="w-[320px] whitespace-normal text-[13px] text-ink-2">
                      {r.source}
                      {r.sourceUrl && (
                        <>
                          {' '}
                          <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-forest underline">{f.openSource}</a>
                        </>
                      )}
                    </div>
                  ) : (
                    <Chip tone="cream">{f.sourceToAdd}</Chip>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Card>
    </AppPage>
  )
}
