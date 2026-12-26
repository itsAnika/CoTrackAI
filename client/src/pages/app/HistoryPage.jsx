import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api, localToday } from '../../api/client'
import { AppPage, useAppData } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import {
  BtnLink, Card, CardHead, CardSub, Chip, IconBtn, Notice, PageHead, Svg, TableWrap, Tabs, Td, Th,
} from '../../components/app/ui'
import { btn, CATEGORY_CHIP } from '../../components/app/styles'
import { useAuth } from '../../context/AuthContext'
import { usePreferences } from '../../context/PreferencesContext'
import { activityAmount } from '../../lib/activity'
import { dayLong, monthLong, num } from '../../lib/format'
import { errorText, useApi } from '../../lib/useApi'

const PAGE = 40
const UNIT_KEY = { transport: 'km', electricity: 'kWh', food: 'meals' }

export default function HistoryPage() {
  const { t, lang } = usePreferences()
  const app = t.app
  const h = app.history
  const { version, refresh } = useAppData()
  const { sessionEnded } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [filter, setFilter] = useState('all')
  const [view, setView] = useState('daily')
  const [limit, setLimit] = useState(PAGE)
  const [notice, setNotice] = useState(location.state?.notice === 'updated' ? { kind: 'ok', text: app.common.updated } : null)
  const [busyId, setBusyId] = useState(null)

  const category = filter === 'all' ? undefined : filter
  const daily = useApi('/activities', { query: { category, limit, today: localToday() } }, version)
  const monthly = useApi('/activities/monthly', { query: { category } }, version)

  async function remove(a) {
    if (!window.confirm(h.confirmDelete)) return
    setBusyId(a.id)
    try {
      await api(`/activities/${a.id}`, { method: 'DELETE' })
      setNotice({ kind: 'ok', text: h.deleted })
      refresh()
    } catch (err) {
      if (err.status === 401) sessionEnded()
      setNotice({ kind: 'error', text: errorText(err, app) })
    } finally {
      setBusyId(null)
    }
  }

  const filters = [
    { value: 'all', label: h.all },
    { value: 'transport', label: app.categories.transport },
    { value: 'electricity', label: app.categories.electricity },
    { value: 'food', label: app.categories.food },
  ]
  const items = daily.data?.items ?? []
  const total = daily.data?.total ?? 0

  return (
    <AppPage art="app-history" artTitle={h.artTitle} artText={h.artText}>
      <PageHead
        title={app.titles.history}
        lead={h.lead}
        action={
          <BtnLink to={APP_ROUTES.transport}>
            <Svg name="plus" size={18} />
            {app.common.logActivity}
          </BtnLink>
        }
      />
      <Card>
        <CardHead>
          <Tabs items={filters} value={filter} onChange={(v) => { setFilter(v); setLimit(PAGE) }} />
          <Tabs items={[{ value: 'daily', label: h.daily }, { value: 'monthly', label: h.monthly }]} value={view} onChange={setView} />
        </CardHead>

        {notice && <div className="mb-3"><Notice kind={notice.kind}>{notice.text}</Notice></div>}
        {(view === 'daily' ? daily : monthly).loading && !(view === 'daily' ? daily : monthly).data && (
          <div className="mb-3"><p role="status" className="m-0 text-[13.5px] text-muted">{app.common.loading}</p></div>
        )}
        {(daily.error || monthly.error) && <div className="mb-3"><Notice kind="error">{errorText(daily.error || monthly.error, app)}</Notice></div>}

        {view === 'daily' ? (
          <TableWrap>
            <thead>
              <tr>
                <Th>{h.cols.date}</Th>
                <Th>{h.cols.category}</Th>
                <Th>{h.cols.detail}</Th>
                <Th right>{h.cols.amount}</Th>
                <Th right>{h.cols.kg}</Th>
                <Th right><span className="relative"><span className="sr-only">{h.cols.actions}</span></span></Th>
              </tr>
            </thead>
            <tbody>
              {daily.data && items.length === 0 && (
                <tr><Td className="text-muted">{h.empty}</Td><Td /><Td /><Td /><Td /><Td /></tr>
              )}
              {items.map((a) => {
                const amt = activityAmount(a, app, lang)
                return (
                  <tr key={a.id}>
                    <Td>{dayLong(a.date, lang)}</Td>
                    <Td><Chip tone={CATEGORY_CHIP[a.category]}>{app.categories[a.category]}</Chip></Td>
                    <Td>{app.types[a.type]}</Td>
                    <Td right num>
                      <span>{amt.value}</span> <span className="text-muted">{amt.unit}</span>
                    </Td>
                    <Td right num><strong>{num(a.emissionKg, lang, 2)}</strong></Td>
                    <Td right>
                      <span className="inline-flex gap-[6px]">
                        <IconBtn icon="pencil" label={h.edit} onClick={() => navigate(`${APP_ROUTES[a.category]}?edit=${a.id}`)} />
                        <IconBtn icon="trash" label={h.del} disabled={busyId === a.id} onClick={() => remove(a)} />
                      </span>
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </TableWrap>
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>{h.month}</Th>
                <Th>{h.cols.category}</Th>
                <Th>{h.cols.detail}</Th>
                <Th right>{h.cols.amount}</Th>
                <Th right>{h.cols.kg}</Th>
              </tr>
            </thead>
            <tbody>
              {monthly.data?.items.length === 0 && (
                <tr><Td className="text-muted">{h.empty}</Td><Td /><Td /><Td /><Td /></tr>
              )}
              {monthly.data?.items.map((r) => (
                <tr key={`${r.month}-${r.category}`}>
                  <Td>{monthLong(r.month, lang)}</Td>
                  <Td><Chip tone={CATEGORY_CHIP[r.category]}>{app.categories[r.category]}</Chip></Td>
                  <Td>{h.entries(num(r.count, lang, 0))}</Td>
                  <Td right num>
                    <span>{num(r.amount, lang, r.category === 'food' ? 0 : 1)}</span> <span className="text-muted">{app.units[UNIT_KEY[r.category]]}</span>
                  </Td>
                  <Td right num><strong>{num(r.kg, lang, 2)}</strong></Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}

        {view === 'daily' && total > 0 && (
          <div className="mt-[10px] flex flex-wrap items-center justify-between gap-3">
            <CardSub as="p" className="m-0">{h.showing(num(items.length, lang, 0), num(total, lang, 0))}</CardSub>
            {items.length < total && (
              <button type="button" className={btn('ghost', 'sm')} onClick={() => setLimit((l) => l + PAGE)}>
                {h.showMore}
              </button>
            )}
          </div>
        )}
      </Card>
    </AppPage>
  )
}
