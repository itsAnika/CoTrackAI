import { useMemo, useState } from 'react'
import { AppPage } from '../../components/app/AppLayout'
import {
  Alert, AlertText, Card, CardHead, Chip, Notice, PageHead, TableWrap, Td, Th,
} from '../../components/app/ui'
import { CATEGORY_CHIP, inputCls } from '../../components/app/styles'
import { usePreferences } from '../../context/PreferencesContext'
import { localize, num } from '../../lib/format'
import { errorText, useApi } from '../../lib/useApi'

export default function FactorsPage() {
  const { t, lang } = usePreferences()
  const app = t.app
  const f = app.factors
  const { data, error } = useApi('/factors')
  const [q, setQ] = useState('')

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return (data?.factors ?? []).filter((r) => {
      if (!term) return true
      const name = app.factorActivity[r.activity] || app.types[r.activity] || r.activity
      return `${r.category} ${app.categories[r.category]} ${name} ${r.activity}`.toLowerCase().includes(term)
    })
  }, [data, q, app])

  return (
    <AppPage art="app-factors" artTitle={f.artTitle} artText={f.artText}>
      <PageHead title={f.title} lead={f.lead} />
      <Alert tone="cream" icon="book" title={f.demoTitle}>
        <AlertText>{f.demoText}</AlertText>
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
            {data && rows.length === 0 && (
              <tr><Td className="text-muted">{f.noMatch}</Td><Td /><Td /><Td /><Td /><Td /><Td /></tr>
            )}
            {rows.map((r) => (
              <tr key={r.id}>
                <Td><Chip tone={CATEGORY_CHIP[r.category]}>{app.categories[r.category]}</Chip></Td>
                <Td>{app.factorActivity[r.activity] || app.types[r.activity] || r.activity}</Td>
                <Td right num><strong>{num(r.value, lang, 4)}</strong></Td>
                <Td>{app.common.perUnit[r.unit]}</Td>
                <Td>{r.country === 'Bangladesh' ? f.bangladesh : r.country}</Td>
                <Td num>{localize(r.year, lang)}</Td>
                <Td>{r.source ? r.source : <Chip tone="cream">{f.sourceToAdd}</Chip>}</Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Card>
    </AppPage>
  )
}
