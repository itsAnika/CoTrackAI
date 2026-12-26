/*
 * App UI building blocks. Each maps 1:1 to a recurring element of the design boards
 * (card, stat, chip, list row, field, segmented tiles, tabs, table, alert, …).
 */
import { Link } from 'react-router-dom'
import { ICONS } from './icons'
import { btn, cx, inputCls } from './styles'


export function Svg({ name, size = 20, className = '', style }) {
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
      style={{ width: size, height: size, ...style }}
      dangerouslySetInnerHTML={{ __html: ICONS[name] || '' }}
    />
  )
}

/* ---------- page head ---------- */
export function PageHead({ title, lead, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="m-0 font-display text-[30px] leading-[1.2] font-extrabold tracking-[-0.02em] text-ink bn:text-[27px] bn:leading-[1.35]">
          {title}
        </h1>
        <p className="m-0 mt-[6px] max-w-[620px] text-ink-2">{lead}</p>
      </div>
      {action}
    </div>
  )
}

/* ---------- buttons ---------- */

export function BtnLink({ to, variant, size, className, children }) {
  return (
    <Link to={to} className={btn(variant, size, className)}>
      {children}
    </Link>
  )
}

/* ---------- cards ---------- */
const cardTone = {
  surface: 'bg-surface',
  sky: 'bg-sky-50',
  lav: 'bg-lav-50',
  coral: 'bg-coral-50',
  sage: 'bg-sage-50',
}
export function Card({ as: Tag = 'div', tone = 'surface', className = '', children, ...rest }) {
  return (
    <Tag className={cx('rounded-[20px] p-[22px] shadow-card', cardTone[tone], className)} {...rest}>
      {children}
    </Tag>
  )
}

export function CardHead({ children, className = '' }) {
  return <div className={cx('mb-[14px] flex flex-wrap items-center justify-between gap-3', className)}>{children}</div>
}

export function CardTitle({ children, className = '' }) {
  return (
    <h2 className={cx('m-0 font-display text-[17px] leading-[1.2] font-bold tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal', className)}>
      {children}
    </h2>
  )
}

export function CardSub({ as: Tag = 'div', children, className = '' }) {
  return <Tag className={cx('text-[13.5px] text-muted', className)}>{children}</Tag>
}

/* ---------- stats ---------- */
const statTone = { surface: 'bg-surface', lav: 'bg-lav-50', cream: 'bg-cream', sage: 'bg-sage-50' }
export function Stat({ tone = 'surface', icon, label, value, unit, valueText, delta, deltaTone = 'muted', flat = false, border = false }) {
  const deltaCls = { muted: tone === 'lav' ? 'text-ink-2' : 'text-muted', up: 'text-danger', down: 'text-forest', lav: 'text-lav-700' }[deltaTone]
  return (
    <div className={cx('rounded-[20px] p-[18px]', flat ? 'shadow-none' : 'shadow-card', border && 'border border-line', statTone[tone])}>
      {/* On lavender cards the grey label is too faint (#49), so it uses the darker ink-2. */}
      <div className={cx('flex items-center gap-2 text-[13px]', tone === 'lav' ? 'text-ink-2' : 'text-muted')}>
        {icon && <Svg name={icon} size={16} className="flex-[0_0_16px]" />}
        {label}
      </div>
      {valueText !== undefined ? (
        <div className="mt-[6px] font-display text-[21px] font-extrabold">{valueText}</div>
      ) : (
        <div className="mt-[6px] font-display text-[26px] font-extrabold tabular-nums">
          {value}
          {unit && <small className="ml-1 text-[13px] font-semibold text-muted">{unit}</small>}
        </div>
      )}
      {delta && <div className={cx('mt-1 text-[12.5px]', deltaCls)}>{delta}</div>}
    </div>
  )
}

/* ---------- chips ---------- */
const chipTone = {
  sage: 'bg-sage-50 text-forest-deep',
  coral: 'bg-coral-50 text-coral-700',
  lav: 'bg-lav-50 text-lav-700',
  sky: 'bg-sky-50 text-sky-700',
  cream: 'bg-cream-200 text-cream-700',
}
export function Chip({ tone = 'sage', children }) {
  return (
    <span className={cx('inline-flex items-center gap-[6px] rounded-full px-[10px] py-[3px] text-[12.5px] font-semibold', chipTone[tone])}>
      {children}
    </span>
  )
}

/* ---------- list rows ---------- */
const icTone = {
  transport: 'bg-sage-50 text-forest-deep',
  electricity: 'bg-sky-50 text-sky-700',
  food: 'bg-cream-200 text-cream-700',
  coral: 'bg-coral-50 text-danger',
  lav: 'bg-lav-50 text-lav-500',
  forest: 'bg-sage-50 text-forest',
  creamSoft: 'bg-cream text-cream-700',
  surfaceCream: 'bg-surface text-cream-700',
  surfaceCoral: 'bg-surface text-danger',
}
export function IconTile({ tone, icon }) {
  return (
    <span className={cx('grid h-10 flex-[0_0_40px] place-items-center rounded-xl', icTone[tone])}>
      <Svg name={icon} size={20} />
    </span>
  )
}

export function List({ children, className = '' }) {
  return <div className={cx('flex flex-col gap-[10px]', className)}>{children}</div>
}

export function Li({ surface = false, className = '', children }) {
  return (
    <div className={cx('flex items-center gap-[14px] rounded-2xl px-[14px] py-3', surface ? 'bg-surface' : 'bg-canvas', className)}>
      {children}
    </div>
  )
}
export const LiTitle = ({ children }) => <div className="text-[14.5px] font-semibold">{children}</div>
export const LiSub = ({ children, className = '' }) => <div className={cx('text-[13px] text-muted', className)}>{children}</div>
export const LiEnd = ({ children }) => <div className="ml-auto text-right">{children}</div>

/* ---------- bars & legend ---------- */
export function Bar({ pct, color = 'bg-sage-400', track = 'bg-sage-50', height = 'h-[7px]', className = 'mt-1' }) {
  return (
    <div className={cx('overflow-hidden rounded-full', height, track, className)}>
      <i
        className={cx('block h-full rounded-full transition-[width] duration-[800ms] ease-[cubic-bezier(0.2,0.7,0.2,1)]', color)}
        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
      />
    </div>
  )
}

export function Legend({ items }) {
  return (
    <div className="flex flex-wrap gap-[14px] text-[12.5px] text-muted">
      {items.map((it) => (
        <span key={it.label}>
          <i className={cx('mr-[6px] inline-block size-[10px] rounded-[3px] align-[-1px]', it.color)} />
          {it.label}
        </span>
      ))}
    </div>
  )
}

/* ---------- forms ---------- */

export function Field({ id, label, hint, className = '', children }) {
  return (
    <div className={cx('flex flex-col gap-[6px]', className)}>
      <label htmlFor={id} className="text-[13.5px] font-semibold text-ink-2">
        {label}
      </label>
      {children}
      {hint && <span className="text-[12.5px] text-muted">{hint}</span>}
    </div>
  )
}

export function Input({ num = false, className = '', ...props }) {
  return <input className={cx(inputCls, num && 'tabular-nums', className)} {...props} />
}

export const FormGrid = ({ children }) => <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>

/* Selectable icon tiles (radio or checkbox) — the design's ".seg" control. */
export function SegGroup({ legend, legendAsField = false, type = 'radio', name, options, value, onChange, className = '' }) {
  const isChecked = (v) => (type === 'checkbox' ? value.includes(v) : value === v)
  const toggle = (v) => {
    if (type === 'checkbox') onChange(isChecked(v) ? value.filter((x) => x !== v) : [...value, v])
    else onChange(v)
  }
  return (
    <fieldset className={cx('m-0 border-0 p-0', className)}>
      <legend
        className={cx(
          'mb-2 px-[2px] text-[13.5px] font-semibold text-ink-2',
          legendAsField && 'flex flex-col gap-[6px]',
        )}
      >
        {legend}
      </legend>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(96px,1fr))] gap-2">
        {options.map((o) => (
          <label key={o.value} className="relative cursor-pointer">
            <input
              type={type}
              name={name}
              value={o.value}
              checked={isChecked(o.value)}
              onChange={() => toggle(o.value)}
              className="peer absolute inset-0 opacity-0"
            />
            <span className="flex flex-col items-center gap-[6px] rounded-[14px] border border-line bg-canvas px-2 py-3 text-center text-[13px] font-semibold transition-all duration-200 peer-checked:border-seg-on peer-checked:bg-sage-50 peer-checked:text-forest-deep peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">
              <Svg name={o.icon} size={24} className="text-forest" />
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/* Pill tabs — the design's ".tabs" control. */
export function Tabs({ items, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex gap-[2px] rounded-full border border-line bg-canvas p-[3px]">
      {items.map((it) => {
        const active = it.value === value
        return (
          <button
            key={it.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(it.value)}
            className={cx(
              'min-h-[34px] cursor-pointer rounded-full border-0 px-[14px] text-[13px] font-semibold',
              active ? 'bg-surface text-ink shadow-[0_1px_3px_rgba(0,0,0,0.08)]' : 'bg-transparent text-muted',
            )}
          >
            {it.label}
          </button>
        )
      })}
    </div>
  )
}

export function FormActions({ className = 'mt-[6px]', children }) {
  return <div className={cx('flex flex-wrap justify-end gap-[10px]', className)}>{children}</div>
}

/* Live calculation result — the design's ".result" box. */
export function ResultBox({ label, value, note }) {
  return (
    <div aria-live="polite" className="flex items-center gap-[14px] rounded-2xl bg-sage-50 px-4 py-[14px]">
      <span className="grid size-11 place-items-center rounded-[14px] bg-surface text-forest">
        <Svg name="leaf" />
      </span>
      <div>
        <CardSub>{label}</CardSub>
        <div className="font-display text-[24px] font-extrabold text-forest-deep tabular-nums">{value}</div>
      </div>
      <div className="ml-auto max-w-[200px] text-[12.5px] text-muted">{note}</div>
    </div>
  )
}

/* ---------- table ---------- */
export function TableWrap({ children }) {
  return (
    <div className="overflow-x-auto rounded-[14px] border border-line">
      <table className="w-full border-collapse bg-surface text-[14px]">{children}</table>
    </div>
  )
}
export const Th = ({ right, children }) => (
  <th className={cx('bg-canvas px-[14px] py-[10px] text-[12.5px] font-semibold whitespace-nowrap text-muted', right ? 'text-right' : 'text-left')}>
    {children}
  </th>
)
export const Td = ({ right, num, children, className = '' }) => (
  <td className={cx('border-t border-line px-[14px] py-3 align-middle whitespace-nowrap', right && 'text-right', num && 'tabular-nums', className)}>
    {children}
  </td>
)
export function IconBtn({ icon, label, onClick, disabled }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="inline-grid size-9 cursor-pointer place-items-center rounded-[10px] border border-line bg-surface text-muted disabled:opacity-50"
    >
      <Svg name={icon} size={16} />
    </button>
  )
}

/* ---------- alerts ---------- */
export function Alert({ tone = 'cream', icon = 'book', title, children }) {
  const tones = {
    cream: ['bg-cream', 'surfaceCream'],
    coral: ['bg-coral-50', 'surfaceCoral'],
  }[tone]
  return (
    <div className={cx('flex items-start gap-[14px] rounded-[20px] p-[18px]', tones[0])}>
      <IconTile tone={tones[1]} icon={icon} />
      <div className="flex-1">
        {title && (
          <h3 className="m-0 mb-1 font-display text-[15.5px] leading-[1.2] tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">
            {title}
          </h3>
        )}
        {children}
      </div>
    </div>
  )
}
export const AlertText = ({ children }) => <p className="m-0 text-[14px] text-ink-2">{children}</p>

/* Status line under forms (saved / error). */
export function Notice({ kind = 'ok', children }) {
  if (!children) return null
  return (
    <p role={kind === 'error' ? 'alert' : 'status'} className={cx('m-0 text-[13.5px]', kind === 'error' ? 'text-danger' : 'text-forest')}>
      {children}
    </p>
  )
}
