import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { api, localToday } from '../../api/client'
import { getArt } from '../../assets/illustrations'
import { useAuth } from '../../context/AuthContext'
import { usePreferences } from '../../context/PreferencesContext'
import { installClickSound } from '../../lib/clickSound'
import { num } from '../../lib/format'
import { BrandMark, BrandName, InlineSvg, LanguageSwitch, ThemeToggle } from '../ui'
import { APP_ROUTES } from './appRoutes'
import {
  Bar, Svg,
} from './ui'
import { cx } from './styles'

/* ---------- shared app data (refreshed after any activity change) ---------- */
const AppDataContext = createContext(null)

// eslint-disable-next-line react-refresh/only-export-components
export function useAppData() {
  return useContext(AppDataContext)
}

const NAV = [
  { group: 'overview', items: [['dashboard', 'dashboard'], ['insights', 'bulb']] },
  { group: 'track', items: [['transport', 'bus'], ['electricity', 'bolt'], ['food', 'bowl'], ['history', 'clock']] },
  { group: 'ai', items: [['forecast', 'trend'], ['anomalies', 'alert'], ['recommendations', 'list'], ['whatif', 'sliders']] },
  { group: 'plan', items: [['goal', 'target'], ['report', 'file'], ['factors', 'book'], ['notifications', 'bell'], ['profile', 'user']] },
]

const navLinkCls = ({ isActive }) =>
  cx(
    'flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-[14.5px] no-underline max-md:flex-none',
    isActive ? 'bg-sage-50 font-semibold text-forest-deep' : 'font-medium text-ink-2 hover:bg-nav-hover',
  )

function Sidebar({ monthTotal, goal, miniState, onSignOut }) {
  const { t, lang } = usePreferences()
  const n = t.app.nav
  const signOutBtn = (extra = '') => (
    <button
      type="button"
      onClick={onSignOut}
      className={cx('flex min-h-[42px] cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-3 text-[14.5px] font-medium text-ink-2 hover:bg-nav-hover', extra)}
    >
      <Svg name="signout" size={19} className="flex-[0_0_19px] text-muted" />
      <span>{n.signOut}</span>
    </button>
  )
  return (
    <aside
      aria-label={n.mainNav}
      className="flex max-w-[260px] flex-[1_1_240px] flex-col gap-[6px] border-r border-line bg-side px-[14px] py-5 max-md:max-w-none max-md:flex-row max-md:overflow-x-auto max-md:px-3 max-md:py-[10px] print:hidden"
    >
      <Link
        to={APP_ROUTES.dashboard}
        translate="no"
        aria-label="coTrack AI"
        className="inline-flex items-center gap-[10px] px-[10px] pt-[6px] pb-[18px] font-brand text-[19px] font-extrabold tracking-[-0.02em] text-ink no-underline max-md:hidden"
      >
        <BrandMark />
        <BrandName />
      </Link>
      {NAV.map((g) => (
        <div key={g.group} className="contents">
          <div className="px-3 pt-[14px] pb-[6px] text-[11.5px] font-bold tracking-[0.08em] text-muted uppercase max-md:hidden bn:text-[12.5px] bn:tracking-normal">
            {n[g.group]}
          </div>
          {g.items.map(([key, icon]) => (
            <NavLink key={key} to={APP_ROUTES[key]} className={navLinkCls}>
              {({ isActive }) => (
                <>
                  <Svg name={icon} size={19} className={cx('flex-[0_0_19px]', isActive ? 'text-forest' : 'text-muted')} />
                  <span>{n[key]}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      ))}
      {/* Mobile: the footer is hidden by the design, so keep Sign out reachable in the nav row */}
      {signOutBtn('flex-none md:hidden')}
      <div className="mt-auto px-2 pt-[14px] max-md:hidden">
        <div className="rounded-2xl bg-cream p-[14px] text-[13px]">
          <div className="flex justify-between gap-2">
            <strong>{n.goalMini}</strong>
            {/* #60: show the real % like the Dashboard (no 100 cap); very large values become "999%+" */}
            <span className="tabular-nums">
              {goal ? ((goal.percentUsed ?? 100) > 999 ? `${num(999, lang, 0)}%+` : `${num(Math.round(goal.percentUsed ?? 100), lang, 0)}%`) : '—'}
            </span>
          </div>
          {/* The bar itself stops at full width, and turns coral above the target (same as the Dashboard) */}
          <Bar pct={goal ? goal.percentUsed ?? 100 : 0} color={goal?.status === 'above' ? 'bg-coral-700' : undefined} height="h-[10px]" className="mt-2" />
          <div className="mt-[6px] text-muted">
            {/* #48: never show "0 kg" while loading or after a failed request */}
            {miniState === 'loading' && '—'}
            {miniState === 'error' && n.goalMiniError}
            {miniState === 'ready' && (goal ? n.goalMiniOf(num(goal.usedKg, lang, 0), num(goal.targetKg, lang, 0)) : n.goalMiniNone(num(monthTotal, lang, 0)))}
          </div>
        </div>
        {signOutBtn('mt-2 w-full')}
      </div>
    </aside>
  )
}

function Topbar({ title, user }) {
  const { t } = usePreferences()
  const initial = (user?.name || '?').trim().charAt(0).toLocaleUpperCase()
  return (
    <header className="sticky top-0 z-40 flex h-[68px] print:hidden items-center gap-[14px] border-b border-line bg-header px-8 max-md:px-4">
      <span className="text-[13.5px] text-muted max-sm:hidden">
        {t.app.nav.app} <strong className="text-ink">{title}</strong>
      </span>
      <div className="ml-auto flex items-center gap-[10px]">
        <ThemeToggle />
        <LanguageSwitch />
        <span
          aria-label={user?.name}
          title={user?.name}
          className="grid size-[38px] place-items-center rounded-full bg-lav-50 font-display font-bold text-lav-500"
        >
          {initial}
        </span>
      </div>
    </header>
  )
}

/* Page content + illustration panel (the design's ".page" grid). */
export function AppPage({ art, artTitle, artText, children }) {
  const { theme, t } = usePreferences()
  return (
    <main
      id="main"
      className="grid grid-cols-1 items-start gap-7 px-4 pt-5 pb-10 md:px-8 md:pt-7 md:pb-12 lg:grid-cols-[minmax(0,1fr)_minmax(320px,38%)] print:block print:p-0"
    >
      <div className="flex flex-col gap-4 md:gap-5 *:animate-fade-up">{children}</div>
      <figure
        aria-label={t.app.illustration}
        className="relative m-0 aspect-[4/3] animate-art-in print:hidden overflow-hidden rounded-[28px] bg-sky-50 shadow-lift max-lg:order-first sm:aspect-[16/8] lg:aspect-[4/5]"
      >
        <InlineSvg svg={getArt(art, theme)} className="h-full" />
        <figcaption className="absolute right-4 bottom-4 left-4 flex items-start gap-[10px] rounded-2xl bg-surface px-4 py-3 text-[13.5px] text-ink-2 shadow-card">
          <span className="mt-[6px] h-[10px] flex-[0_0_10px] animate-pulse-dot rounded-full bg-sage-400" />
          <span>
            <strong className="block font-display text-[14px] text-ink">{artTitle}</strong>
            {artText}
          </span>
        </figcaption>
      </figure>
    </main>
  )
}

export default function AppLayout() {
  const { user, logout } = useAuth()
  const { t } = usePreferences()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [version, setVersion] = useState(0)
  const [monthTotal, setMonthTotal] = useState(0)
  const [goal, setGoal] = useState(null)
  const [miniState, setMiniState] = useState('loading') // the sidebar box: 'loading' | 'ready' | 'error'

  const pageKey = Object.keys(APP_ROUTES).find((k) => APP_ROUTES[k] === pathname) || 'dashboard'
  const title = t.app.titles[pageKey]

  useEffect(() => {
    document.title = `${title} · coTrack AI`
  }, [title])

  useEffect(() => {
    let active = true
    api('/dashboard', { query: { today: localToday() } })
      .then((d) => { if (active) { setMonthTotal(d.thisMonth.totalKg); setGoal(d.goal ?? null); setMiniState('ready') } })
      .catch(() => { if (active) setMiniState('error') })
    return () => { active = false }
  }, [version])

  useEffect(() => installClickSound(), [])

  const refresh = useCallback(() => setVersion((v) => v + 1), [])
  const data = useMemo(() => ({ version, refresh }), [version, refresh])

  async function signOut() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <AppDataContext.Provider value={data}>
      <div className="flex min-h-0 flex-wrap items-stretch">
        <Sidebar monthTotal={monthTotal} goal={goal} miniState={miniState} onSignOut={signOut} />
        <div className="flex min-w-0 flex-[999_1_560px] flex-col">
          <Topbar title={title} user={user} />
          <Outlet />
        </div>
      </div>
    </AppDataContext.Provider>
  )
}
