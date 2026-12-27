import { useEffect, useState } from 'react'
import { api, localToday } from '../../api/client'
import { AppPage, useAppData } from '../../components/app/AppLayout'
import {
  Card, CardHead, CardTitle, Field, FormActions, FormGrid, IconTile, Input, Li, LiEnd, LiSub, LiTitle, Notice, PageHead, SegGroup,
} from '../../components/app/ui'
import { btn, cx, inputCls } from '../../components/app/styles'
import { useAuth } from '../../context/AuthContext'
import { usePreferences } from '../../context/PreferencesContext'
import { TRANSPORT_MODES } from '../../lib/activity'
import { errorText } from '../../lib/useApi'

const DIVISIONS = ['dhaka', 'chattogram', 'rajshahi', 'khulna', 'barishal', 'sylhet', 'rangpur', 'mymensingh']

/* Two-option pill switch with the design's fixed colours (same look as the language switch). */
function PillSwitch({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full border border-line bg-surface p-[3px]">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            lang={o.lang}
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cx('inline-flex min-h-[34px] cursor-pointer items-center rounded-full px-3 text-[13px] font-semibold', active ? 'bg-[#3b6b52] text-white' : 'text-ink-2')}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

const toForm = (u) => ({
  name: u?.name || '',
  email: u?.email || '',
  division: u?.profile?.division || '',
  householdSize: u?.profile?.householdSize ? String(u.profile.householdSize) : '',
  transportModes: u?.profile?.transportModes || [],
})

export default function ProfilePage() {
  const { t, lang, setLang, theme, setTheme } = usePreferences()
  const app = t.app
  const p = app.profile
  const { user, setUser, sessionEnded } = useAuth()
  const { refresh } = useAppData()

  const [form, setForm] = useState(() => toForm(user))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const [invalid, setInvalid] = useState(null)
  const [fieldRule, setFieldRule] = useState(null) // which rule the server said was broken, e.g. "required"
  const [restoreMsg, setRestoreMsg] = useState(null)
  const [restoring, setRestoring] = useState(false)
  const [loading, setLoading] = useState(true) // true until GET /api/profile answers
  const [loadError, setLoadError] = useState(null)

  // Always show the latest saved profile from MongoDB
  useEffect(() => {
    api('/profile')
      .then((d) => { setUser(d.user); setForm(toForm(d.user)) })
      .catch((e) => {
        if (e.status === 401) sessionEnded()
        else setLoadError(e) // server or database not reachable: say so above the form
      })
      .finally(() => setLoading(false))
  }, [setUser, sessionEnded])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    setInvalid(null)
    setFieldRule(null)
    try {
      const d = await api('/profile', {
        method: 'PUT',
        body: {
          name: form.name,
          email: form.email,
          division: form.division || null,
          householdSize: form.householdSize || null,
          transportModes: form.transportModes,
        },
      })
      setUser(d.user)
      setForm(toForm(d.user))
      setMessage({ kind: 'ok', text: p.saved })
    } catch (err) {
      if (err.status === 401) sessionEnded()
      setInvalid(err.code === 'EMAIL_TAKEN' ? 'email' : err.details?.field || null)
      setFieldRule(err.details?.rule || null)
      setMessage({ kind: 'error', text: errorText(err, app) })
    } finally {
      setBusy(false)
    }
  }

  async function restore() {
    if (!window.confirm(p.confirmRestore)) return
    setRestoring(true)
    setRestoreMsg(null)
    try {
      const d = await api('/activities/demo', { method: 'POST', body: { today: localToday() } })
      refresh()
      setRestoreMsg({ kind: 'ok', text: p.restored(d.count) })
    } catch (err) {
      if (err.status === 401) sessionEnded()
      setRestoreMsg({ kind: 'error', text: errorText(err, app) })
    } finally {
      setRestoring(false)
    }
  }

  const inv = (f) => (invalid === f ? 'true' : undefined)

  // The short message under the field the server rejected (so the error is said in words, not only by a red border).
  function fieldText(f) {
    if (invalid !== f || !message) return null
    if (f === 'name') return fieldRule === 'required' ? p.nameRequired : p.nameLength(2, 80)
    if (f === 'email') return message.text === app.errors.EMAIL_TAKEN ? null : p.emailInvalid // "already exists" is shown below the form
    if (f === 'householdSize') return p.householdRange
    return null
  }
  const fieldMsg = (f, id) => fieldText(f) && <span id={`${id}Err`} className="text-[12.5px] text-danger">{fieldText(f)}</span>
  const describe = (f, id) => (fieldText(f) ? { 'aria-describedby': `${id}Err` } : {})

  return (
    <AppPage art="app-profile" artTitle={p.artTitle} artText={p.artText}>
      <PageHead title={p.title} lead={p.lead} />

      <Card as="form" noValidate onSubmit={save}>
        <CardHead>
          <CardTitle>{p.about}</CardTitle>
          {loading && <span className="text-[13px] text-muted">{app.common.loading}</span>}
        </CardHead>
        {loadError && <div className="mb-3"><Notice kind="error">{errorText(loadError, app)}</Notice></div>}
        <FormGrid>
          <Field id="pName" label={p.fullName}>
            <Input id="pName" value={form.name} required autoComplete="name" onChange={set('name')} aria-invalid={inv('name')} {...describe('name', 'pName')} />
            {fieldMsg('name', 'pName')}
          </Field>
          <Field id="pEmail" label={p.email}>
            <Input id="pEmail" type="email" value={form.email} required autoComplete="email" onChange={set('email')} aria-invalid={inv('email')} {...describe('email', 'pEmail')} />
            {fieldMsg('email', 'pEmail')}
          </Field>
          <Field id="pDiv" label={p.division}>
            <select id="pDiv" className={inputCls} value={form.division} onChange={set('division')} aria-invalid={inv('division')}>
              <option value="">{p.selectDivision}</option>
              {DIVISIONS.map((d) => (
                <option key={d} value={d}>{p.divisions[d]}</option>
              ))}
            </select>
          </Field>
          <Field id="pHh" label={p.household} hint={p.householdHint}>
            <Input num id="pHh" type="number" min="1" max="20" value={form.householdSize} onChange={set('householdSize')} aria-invalid={inv('householdSize')} {...describe('householdSize', 'pHh')} />
            {fieldMsg('householdSize', 'pHh')}
          </Field>
        </FormGrid>
        <SegGroup
          className="mt-[18px]"
          legend={p.modes}
          type="checkbox"
          name="modes"
          options={TRANSPORT_MODES.map((o) => ({ ...o, label: app.types[o.value] }))}
          value={form.transportModes}
          onChange={set('transportModes')}
        />
        <div className="mt-[14px]"><Notice kind={message?.kind}>{message?.text}</Notice></div>
        <FormActions className="mt-[18px]">
          <button type="submit" disabled={busy || loading} className={btn('primary')}>
            {busy ? app.common.saving : p.saveProfile}
          </button>
        </FormActions>
      </Card>

      <Card>
        <CardHead>
          <CardTitle>{p.prefs}</CardTitle>
        </CardHead>
        <Li>
          <IconTile tone="electricity" icon="globe" />
          <div>
            <LiTitle>{p.language}</LiTitle>
            <LiSub>{p.languageHint}</LiSub>
          </div>
          <LiEnd>
            <PillSwitch label={p.language} value={lang} onChange={setLang} options={[{ value: 'en', label: 'English', lang: 'en' }, { value: 'bn', label: 'বাংলা', lang: 'bn' }]} />
          </LiEnd>
        </Li>
        <Li className="mt-[10px]">
          <IconTile tone="lav" icon="sun" />
          <div>
            <LiTitle>{p.appearance}</LiTitle>
            <LiSub>{p.appearanceHint}</LiSub>
          </div>
          <LiEnd>
            <PillSwitch label={p.appearance} value={theme} onChange={setTheme} options={[{ value: 'light', label: p.day }, { value: 'dark', label: p.night }]} />
          </LiEnd>
        </Li>
        <Li className="mt-[10px]">
          <IconTile tone="creamSoft" icon="trash" />
          <div>
            <LiTitle>{p.restore}</LiTitle>
            <LiSub>{p.restoreHint}</LiSub>
          </div>
          <LiEnd>
            <button type="button" disabled={restoring} onClick={restore} className={btn('ghost', 'sm')}>
              {restoring ? app.common.saving : p.reset}
            </button>
          </LiEnd>
        </Li>
        {restoreMsg && <div className="mt-[10px]"><Notice kind={restoreMsg.kind}>{restoreMsg.text}</Notice></div>}
      </Card>
    </AppPage>
  )
}
