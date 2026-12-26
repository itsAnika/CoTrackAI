import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, localToday } from '../../api/client'
import { AppPage, useAppData } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import {
  Card, CardHead, CardSub, CardTitle, Chip, Field, FormActions, FormGrid, IconTile, Input, Li, LiEnd, LiSub, LiTitle, List, Notice, PageHead, ResultBox, SegGroup, Svg, Tabs,
} from '../../components/app/ui'
import { btn, CATEGORY_CHIP } from '../../components/app/styles'
import { useAuth } from '../../context/AuthContext'
import { usePreferences } from '../../context/PreferencesContext'
import { activityIcon, activityTitle, CATEGORY_TONE, estimate, MEALS, TRANSPORT_MODES } from '../../lib/activity'
import { dayShort, num } from '../../lib/format'
import { errorText, useApi } from '../../lib/useApi'

/* Form defaults = the values shown in the design boards. */
const defaults = (category) => {
  const date = localToday()
  if (category === 'transport') return { type: 'bus', date, quantity: '12', trips: '2' }
  if (category === 'food') return { type: 'chicken', date, quantity: '1' }
  return { inputMode: 'kwh', date, quantity: '45', billAmount: '', ratePerKwh: '', acHours: '3', fanHours: '8' }
}

const fromActivity = (a) => {
  if (a.category === 'transport') return { type: a.type, date: a.date, quantity: String(a.quantity), trips: String(a.trips || 1) }
  if (a.category === 'food') return { type: a.type, date: a.date, quantity: String(a.quantity) }
  const e = a.electricity || {}
  const s = (v) => (v === null || v === undefined ? '' : String(v))
  return {
    inputMode: e.inputMode || 'kwh', date: a.date, quantity: String(a.quantity),
    billAmount: s(e.billAmount), ratePerKwh: s(e.ratePerKwh), acHours: s(e.acHours), fanHours: s(e.fanHours),
  }
}

const toPayload = (category, f) => {
  if (category === 'electricity') {
    return {
      category, date: f.date, quantity: f.inputMode === 'kwh' ? f.quantity : undefined,
      electricity: { inputMode: f.inputMode, billAmount: f.billAmount || null, ratePerKwh: f.ratePerKwh || null, acHours: f.acHours || null, fanHours: f.fanHours || null },
      today: localToday(),
    }
  }
  return { category, type: f.type, date: f.date, quantity: f.quantity, trips: f.trips, today: localToday() }
}

let factorCache = null

/* Short text for the field the server rejected (#45), so the error is not shown by colour alone. */
function fieldErrorText(details, app, lang) {
  const f = app.fieldErrors
  switch (details?.rule) {
    case 'required': return f.required
    case 'number': return f.number
    case 'integer': return f.integer
    case 'future': return app.errors.future
    case 'min': return details.min === undefined ? f.date : f.min(num(details.min, lang, 2))
    case 'max': return details.max === undefined ? f.invalid : f.max(num(details.max, lang, 2))
    case 'date': return f.date
    case 'total': return f.total(num(details.max, lang, 2), app.units[details.unit] ?? details.unit, details.period)
    default: return f.invalid
  }
}

function FieldError({ id, children }) {
  if (!children) return null
  return <span id={id} className="text-[12.5px] text-danger">{children}</span>
}

export default function ActivityEntryPage({ category }) {
  const { t, lang } = usePreferences()
  const app = t.app
  const page = app[category]
  const { sessionEnded } = useAuth()
  const { version, refresh } = useAppData()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const editId = params.get('edit')

  const [form, setForm] = useState(() => defaults(category))
  const [factors, setFactors] = useState(factorCache)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null) // { kind, text }
  const [invalid, setInvalid] = useState(null) // server validation details: { field, rule, min?, max? }
  const [factorsError, setFactorsError] = useState(null)

  const recent = useApi('/activities', { query: { category, limit: 5, today: localToday() } }, version)

  useEffect(() => {
    if (factorCache) return
    let active = true
    api('/factors')
      .then((d) => { factorCache = d.factors; if (active) setFactors(d.factors) })
      .catch((e) => { if (!active) return; if (e.status === 401) sessionEnded(); setFactorsError(e) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Edit mode: load the entry into the form (the route remounts this page per edit id)
  useEffect(() => {
    if (!editId) return
    api(`/activities/${editId}`)
      .then((d) => d.activity.category === category ? setForm(fromActivity(d.activity)) : navigate(APP_ROUTES[d.activity.category] + `?edit=${editId}`, { replace: true }))
      .catch((e) => { if (e.status === 401) sessionEnded(); setMessage({ kind: 'error', text: errorText(e, app) }) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, category])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))

  const factor = useMemo(() => {
    const activity = category === 'electricity' ? 'grid' : form.type
    return factors?.find((f) => f.category === category && f.activity === activity) || null
  }, [factors, category, form.type])

  const kwh = category === 'electricity' && form.inputMode === 'bill'
    ? (Number(form.billAmount) > 0 && Number(form.ratePerKwh) > 0 ? Number(form.billAmount) / Number(form.ratePerKwh) : 0)
    : form.quantity
  const kg = estimate(category, { quantity: kwh, trips: form.trips, factor })

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    setInvalid(null)
    try {
      const body = toPayload(category, form)
      if (editId) {
        await api(`/activities/${editId}`, { method: 'PUT', body })
        refresh()
        navigate(APP_ROUTES.history, { state: { notice: 'updated' } })
        return
      }
      await api('/activities', { method: 'POST', body })
      refresh()
      setForm((f) => ({ ...defaults(category), ...(category !== 'electricity' && { type: f.type }) }))
      setMessage({ kind: 'ok', text: app.common.saved })
    } catch (err) {
      if (err.status === 401) sessionEnded()
      setInvalid(err.details?.field ? err.details : null)
      setMessage({ kind: 'error', text: errorText(err, app) })
    } finally {
      setBusy(false)
    }
  }

  function clear() {
    if (editId) navigate(APP_ROUTES.history)
    else { setForm(defaults(category)); setMessage(null); setInvalid(null) }
  }

  const errId = (id) => `${id}-error`
  const invalidProps = (field, id) => (invalid?.field === field ? { 'aria-invalid': 'true', 'aria-describedby': errId(id) } : {})
  const fieldError = (field, id) => <FieldError id={errId(id)}>{invalid?.field === field ? fieldErrorText(invalid, app, lang) : null}</FieldError>
  const today = localToday()
  const options = (list) => list.map((o) => ({ ...o, label: app.types[o.value] }))

  return (
    <AppPage art={`app-${category}`} artTitle={page.artTitle} artText={page.artText}>
      <PageHead title={app.titles[category]} lead={page.lead} />

      <Card as="form" noValidate onSubmit={submit} onReset={(e) => { e.preventDefault(); clear() }}>
        <CardHead>
          <CardTitle>{editId ? app.common.editEntry : app.common.newEntry}</CardTitle>
          <Chip tone={CATEGORY_CHIP[category]}>{app.categories[category]}</Chip>
        </CardHead>
        <div className="flex flex-col gap-4">
          {category === 'transport' && (
            <SegGroup legend={page.mode} name="sub" options={options(TRANSPORT_MODES)} value={form.type} onChange={set('type')} />
          )}
          {category === 'food' && (
            <SegGroup legend={page.category} name="sub" options={options(MEALS)} value={form.type} onChange={set('type')} />
          )}
          {category === 'electricity' && (
            <div>
              <Tabs
                value={form.inputMode}
                onChange={set('inputMode')}
                items={[{ value: 'kwh', label: page.meter }, { value: 'bill', label: page.bill }]}
              />
            </div>
          )}

          <FormGrid>
            <Field id="lDate" label={app.common.date}>
              <Input type="date" id="lDate" value={form.date} max={today} required onChange={set('date')} {...invalidProps('date', 'lDate')} />
              {fieldError('date', 'lDate')}
            </Field>
            {category === 'transport' && (
              <>
                <Field id="lQty" label={page.distance}>
                  <Input num type="number" id="lQty" min="0.1" step="0.1" required value={form.quantity} onChange={set('quantity')} {...invalidProps('quantity', 'lQty')} />
                  {fieldError('quantity', 'lQty')}
                </Field>
                <Field id="lTrips" label={page.trips}>
                  <Input num type="number" id="lTrips" min="1" max="20" required value={form.trips} onChange={set('trips')} {...invalidProps('trips', 'lTrips')} />
                  {fieldError('trips', 'lTrips')}
                </Field>
              </>
            )}
            {category === 'food' && (
              <Field id="lQty" label={page.meals}>
                <Input num type="number" id="lQty" min="1" max="10" required value={form.quantity} onChange={set('quantity')} {...invalidProps('quantity', 'lQty')} />
                {fieldError('quantity', 'lQty')}
              </Field>
            )}
            {category === 'electricity' && (
              <>
                {form.inputMode === 'kwh' ? (
                  <Field id="lQty" label={page.units} hint={page.unitsHint}>
                    <Input num type="number" id="lQty" min="1" step="1" required value={form.quantity} onChange={set('quantity')} {...invalidProps('quantity', 'lQty')} />
                    {fieldError('quantity', 'lQty')}
                  </Field>
                ) : (
                  <>
                    <Field id="lBill" label={page.billAmount}>
                      <Input num type="number" id="lBill" min="1" placeholder="1200" value={form.billAmount} onChange={set('billAmount')} {...invalidProps('billAmount', 'lBill')} />
                      {fieldError('billAmount', 'lBill')}
                    </Field>
                    <Field id="lRate" label={page.rate}>
                      <Input num type="number" id="lRate" min="0.1" step="0.01" placeholder={page.ratePh} value={form.ratePerKwh} onChange={set('ratePerKwh')} {...invalidProps('ratePerKwh', 'lRate')} />
                      {fieldError('ratePerKwh', 'lRate')}
                    </Field>
                  </>
                )}
                <Field id="lAc" label={page.ac}>
                  <Input num type="number" id="lAc" min="0" max="24" value={form.acHours} onChange={set('acHours')} {...invalidProps('acHours', 'lAc')} />
                  {fieldError('acHours', 'lAc')}
                </Field>
                <Field id="lFan" label={page.fan}>
                  <Input num type="number" id="lFan" min="0" max="24" value={form.fanHours} onChange={set('fanHours')} {...invalidProps('fanHours', 'lFan')} />
                  {fieldError('fanHours', 'lFan')}
                </Field>
              </>
            )}
          </FormGrid>

          <ResultBox
            label={app.common.estimated}
            value={`${num(kg, lang, 2)} ${app.units.kg}`}
            note={factor ? app.common.factor(num(factor.value, lang, 3), app.common.perUnit[factor.unit]) : ''}
          />

          {!factors && !factorsError && <p role="status" className="m-0 text-[13.5px] text-muted">{app.common.loading}</p>}
          {factorsError && <Notice kind="error">{errorText(factorsError, app)}</Notice>}
          <Notice kind={message?.kind}>{message?.text}</Notice>

          <FormActions>
            <button type="reset" className={btn('ghost')}>
              {editId ? app.common.cancel : app.common.clear}
            </button>
            <button type="submit" disabled={busy} className={btn('primary')}>
              <Svg name={editId ? 'check' : 'plus'} size={18} />
              {busy ? app.common.saving : editId ? app.common.saveChanges : app.common.save}
            </button>
          </FormActions>
        </div>
      </Card>

      <Card>
        <CardHead>
          <div>
            <CardTitle>{app.common.recentEntries}</CardTitle>
            {recent.data && <CardSub>{app.common.last30(num(recent.data.last30Kg ?? 0, lang, 0))}</CardSub>}
          </div>
          <Link to={APP_ROUTES.history} className="text-[13.5px] text-forest underline">
            {app.common.viewAll}
          </Link>
        </CardHead>
        {recent.loading && !recent.data && <p role="status" className="m-0 text-[13.5px] text-muted">{app.common.loading}</p>}
        {recent.error && <Notice kind="error">{errorText(recent.error, app)}</Notice>}
        <List>
          {recent.data?.items.length === 0 && (
            <Li><LiSub>{app.common.noEntries}</LiSub></Li>
          )}
          {recent.data?.items.map((a) => (
            <Li key={a.id}>
              <IconTile tone={CATEGORY_TONE[a.category]} icon={activityIcon(a)} />
              <div>
                <LiTitle>{activityTitle(a, app, lang)}</LiTitle>
                <LiSub>{dayShort(a.date, lang)}</LiSub>
              </div>
              <LiEnd>
                <strong className="tabular-nums">{num(a.emissionKg, lang, 1)} {app.units.kg}</strong>
              </LiEnd>
            </Li>
          ))}
        </List>
      </Card>
    </AppPage>
  )
}
