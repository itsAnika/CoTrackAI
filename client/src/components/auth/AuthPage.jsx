import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getArt } from '../../assets/illustrations'
import { USE_MOCK } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { usePreferences } from '../../context/PreferencesContext'
import { APP_ROUTES } from '../app/appRoutes'
import { SETUP_START } from '../app/OnboardingBanner'
import { ROUTES } from '../../routes'
import { buttonClass } from '../buttonStyles'
import { BrandLink, Button, InlineSvg, LanguageSwitch, ThemeToggle } from '../ui'

/*
 * Sign-in / Create-account screen, built from the design's Auth board.
 * mode = 'login' | 'register'. The two tabs switch between /login and /register.
 * /login and /register render separate page components, so the form starts fresh on each.
 * Submits to the API (MongoDB-backed register/login); on success the user goes straight to the Dashboard.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function Field({ id, label, hint, ...inputProps }) {
  return (
    <div className="flex flex-col gap-[6px]">
      <label htmlFor={id} className="text-[13.5px] font-semibold text-ink-2">
        {label}
      </label>
      <input
        id={id}
        className="min-h-[46px] w-full rounded-xl border border-line bg-canvas px-[14px] text-inherit transition-[border-color,box-shadow] duration-200 placeholder:text-[#757575]"
        {...inputProps}
      />
      {hint && <span className="text-[12.5px] text-muted">{hint}</span>}
    </div>
  )
}

export default function AuthPage({ mode }) {
  const { t, theme } = usePreferences()
  const a = t.auth
  const navigate = useNavigate()
  const isRegister = mode === 'register'

  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [message, setMessage] = useState(null) // { key } local validation | { code } API error
  const [busy, setBusy] = useState(false)
  const { login, register } = useAuth()

  useEffect(() => {
    document.title = isRegister ? t.meta.registerTitle : t.meta.loginTitle
  }, [isRegister, t])


  const update = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    if (busy) return
    if (isRegister && values.name.trim().length < 2) return setMessage({ key: 'errName' })
    if (!EMAIL_RE.test(values.email.trim())) return setMessage({ key: 'errEmail' })
    if (values.password.length === 0) return setMessage({ key: 'errPassword' })
    setBusy(true)
    setMessage(null)
    try {
      // A brand-new account starts the first-time setup (Profile → Goal → Dashboard); sign-in goes straight to the Dashboard.
      if (isRegister) {
        await register(values.name.trim(), values.email.trim(), values.password)
        navigate(SETUP_START, { replace: true })
      } else {
        await login(values.email.trim(), values.password)
        navigate(APP_ROUTES.dashboard, { replace: true })
      }
    } catch (err) {
      setMessage({ code: err.code })
      setBusy(false)
    }
  }

  const messageText = message?.key ? a[message.key] : message?.code ? t.app.errors[message.code] || t.app.errors.SERVER_ERROR : ''

  const tabs = [
    { key: 'login', label: a.tabSignIn, to: ROUTES.login },
    { key: 'register', label: a.tabSignUp, to: ROUTES.register },
  ]

  return (
    <div className="grid min-h-0 grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Left: brand, controls, form */}
      <div className="flex flex-col p-5 md:px-12 md:py-8">
        <div className="flex items-center justify-between gap-3">
          <BrandLink />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitch />
          </div>
        </div>

        <form noValidate onSubmit={handleSubmit} className="my-auto w-full max-w-[420px] py-10 *:animate-fade-up">
          <div role="tablist" className="inline-flex gap-[2px] rounded-full border border-line bg-canvas p-[3px]">
            {tabs.map((tab) => {
              const active = tab.key === mode
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => !active && navigate(tab.to)}
                  className={`min-h-[34px] cursor-pointer rounded-full border-0 px-[14px] text-[13px] font-semibold ${
                    active ? 'bg-surface text-ink shadow-[0_1px_3px_rgba(0,0,0,0.08)]' : 'bg-transparent text-muted'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <h1 className="mt-[18px] mb-2 font-display text-[32px] leading-[1.2] font-extrabold tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">
            {isRegister ? a.registerTitle : a.loginTitle}
          </h1>
          <p className="m-0 mb-6 text-ink-2">{isRegister ? a.registerLead : a.loginLead}</p>

          <div className="flex flex-col gap-[14px]">
            {isRegister && (
              <Field
                id="aName"
                label={a.name}
                type="text"
                required
                autoComplete="name"
                placeholder={a.namePlaceholder}
                value={values.name}
                onChange={update('name')}
              />
            )}
            <Field
              id="aEmail"
              label={a.email}
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={values.email}
              onChange={update('email')}
            />
            <Field
              id="aPass"
              label={a.password}
              type="password"
              required
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              placeholder={a.passwordPlaceholder}
              hint={isRegister ? null : a.forgot}
              value={values.password}
              onChange={update('password')}
            />

            <p role="alert" className="m-0 min-h-[1em] text-danger">
              {messageText}
            </p>

            <button type="submit" disabled={busy} aria-busy={busy} className={buttonClass({ size: 'lg', className: 'w-full disabled:cursor-wait disabled:opacity-70' })}>
              {busy ? t.app.common.loading : isRegister ? a.createAccount : a.signIn}
            </button>
            <div className="my-[6px] flex items-center gap-3 text-[13px] text-muted">{a.or}</div>
            {/* Sample data: open the demo. Real server: the demo needs an account, so offer the other form instead. */}
            {USE_MOCK ? (
              <Button href={ROUTES.dashboard} variant="soft" size="lg" className="w-full">
                {a.demo}
              </Button>
            ) : (
              <Button href={isRegister ? ROUTES.login : ROUTES.register} variant="soft" size="lg" className="w-full">
                {isRegister ? a.tabSignIn : a.tabSignUp}
              </Button>
            )}
          </div>

          <p className="m-0 mt-[18px] text-[13px] text-muted">{a.security}</p>
        </form>
      </div>

      {/* Right: illustration panel */}
      <div className="max-md:order-first max-md:px-3 max-md:pt-3 max-md:pb-0 md:p-5">
        <figure
          aria-label={a.artLabel}
          className="relative m-0 aspect-[4/3] h-[820px] animate-art-in sm:aspect-[16/8] md:aspect-auto overflow-hidden rounded-[28px] bg-sky-50 shadow-lift max-md:h-[220px]"
        >
          <InlineSvg svg={getArt('auth-art', theme)} className="h-full" />
          <figcaption className="absolute right-4 bottom-4 left-4 flex items-start gap-[10px] rounded-2xl bg-surface px-4 py-3 text-[13.5px] text-ink-2 shadow-card">
            <span className="mt-[6px] h-[10px] flex-[0_0_10px] animate-pulse-dot rounded-full bg-sage-400" />
            <span>
              <strong className="block font-display text-[14px] text-ink">{a.captionTitle}</strong>
              {a.captionText}
            </span>
          </figcaption>
        </figure>
      </div>
    </div>
  )
}
