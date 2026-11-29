/* Shared building blocks matching the design reference. */
import { Link } from 'react-router-dom'
import { usePreferences } from '../context/PreferencesContext'
import { buttonClass } from './buttonStyles'

export function Container({ as: Tag = 'div', className = '', children, ...rest }) {
  return (
    <Tag className={`mx-auto max-w-[1200px] px-4 sm:px-6 ${className}`} {...rest}>
      {children}
    </Tag>
  )
}

/* Internal paths use client-side routing; in-page anchors (#how) stay plain links. */
export function SmartLink({ href, children, ...rest }) {
  if (href.startsWith('/')) {
    return (
      <Link to={href} {...rest}>
        {children}
      </Link>
    )
  }
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  )
}

export function Button({ href = '#', variant, size, className, children }) {
  return (
    <SmartLink href={href} className={buttonClass({ variant, size, className })}>
      {children}
    </SmartLink>
  )
}

export function Eyebrow({ children }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-sage-100 bg-sage-50 px-[14px] py-[6px] text-[13px] font-semibold text-forest-deep">
      <i className="inline-block size-2 rounded-full bg-sage-400" />
      {children}
    </span>
  )
}

export function SectionHead({ eyebrow, title, lead }) {
  return (
    <div className="mx-auto mb-12 max-w-[660px] text-center">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-[14px] mb-3 font-display text-[length:clamp(28px,3.2vw,40px)] leading-[1.2] font-extrabold tracking-[-0.02em] text-ink bn:leading-[1.35]">
        {title}
      </h2>
      <p className="m-0 text-[17px] text-ink-2">{lead}</p>
    </div>
  )
}

export function BrandMark() {
  return (
    <span className="grid size-[34px] place-items-center rounded-[11px] border border-sage-100 bg-sage-50">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M11 20A7 7 0 0 1 4 13c0-6 7-10 16-10 0 9-4 16-9 17z" fill="#5B9A78" />
        <path d="M4 21c4-6 8-9 12-11" stroke="#2C5240" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </svg>
    </span>
  )
}

export function BrandName() {
  return (
    <span>
      coTrack <b className="font-extrabold text-forest">AI</b>
    </span>
  )
}

/* Header-size brand link (landing header and auth pages). */
export function BrandLink() {
  return (
    <Link
      to="/"
      translate="no"
      aria-label="coTrack AI"
      className="inline-flex items-center gap-[10px] font-brand text-[19px] font-extrabold tracking-[-0.02em] text-ink no-underline"
    >
      <BrandMark />
      <BrandName />
    </Link>
  )
}

/* Renders one of the original design SVG illustrations verbatim (keeps its animations). */
export function InlineSvg({ svg, className = '' }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: svg }} />
}

/* Stroke icon wrapper used throughout the design (24×24, 1.8 stroke). */
export function Icon({ size = 20, className = '', children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={{ width: size, height: size }}
    >
      {children}
    </svg>
  )
}

/* Moon in day mode, sun in night mode — as in the design's day/night boards. */
export function ThemeToggle() {
  const { theme, toggleTheme, t } = usePreferences()
  const label = theme === 'dark' ? t.header.toDay : t.header.toNight
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="inline-grid size-10 flex-none cursor-pointer place-items-center rounded-full border border-line bg-surface text-ink-2 hover:bg-sage-50"
    >
      <Icon size={18}>
        {theme === 'dark' ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        )}
      </Icon>
    </button>
  )
}

const langOptions = [
  { code: 'en', label: 'English' },
  { code: 'bn', label: 'বাংলা' },
]

export function LanguageSwitch() {
  const { lang, setLang, t } = usePreferences()
  return (
    <div role="group" aria-label={t.header.language} className="inline-flex rounded-full border border-line bg-surface p-[3px]">
      {langOptions.map((opt) => {
        const active = lang === opt.code
        return (
          <button
            key={opt.code}
            type="button"
            lang={opt.code}
            aria-pressed={active}
            onClick={() => setLang(opt.code)}
            className={`inline-flex min-h-[34px] cursor-pointer items-center rounded-full px-3 text-[13px] font-semibold ${
              active ? 'bg-[#3b6b52] text-white' : 'text-[#5e6f66]'
            }`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
