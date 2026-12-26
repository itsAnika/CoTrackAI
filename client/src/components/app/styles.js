/* Shared class helpers for the app UI (design tokens via Tailwind). */
export const cx = (...c) => c.filter(Boolean).join(' ')

const btnBase =
  'inline-flex items-center justify-center gap-2 rounded-full border font-display font-semibold whitespace-nowrap cursor-pointer no-underline transition-[background,transform,box-shadow] duration-200 disabled:cursor-not-allowed disabled:opacity-60'
const btnSize = { md: 'min-h-11 px-5 text-[14.5px]', sm: 'min-h-9 px-[14px] text-[13.5px]' }
const btnVariant = {
  primary: 'border-transparent bg-forest text-on-primary hover:bg-forest-deep',
  soft: 'border-sage-100 bg-sage-50 text-forest-deep hover:bg-sage-100',
  ghost: 'border-line bg-transparent text-ink-2',
  ghostSurface: 'border-line bg-surface text-ink-2',
}
export const btn = (variant = 'primary', size = 'md', extra = '') => cx(btnBase, btnSize[size], btnVariant[variant], extra)

export const CATEGORY_CHIP = { transport: 'sage', electricity: 'sky', food: 'cream' }
export const CAT_BG = { transport: 'bg-cat-transport', electricity: 'bg-cat-electricity', food: 'bg-cat-food' }
/* Legend swatches for the weekly chart: colour + pattern (stripes / dots), so colour isn't the only signal (#51). */
export const CAT_SWATCH = { transport: 'bg-cat-transport', electricity: 'bg-cat-electricity pat-stripes', food: 'bg-cat-food pat-dots' }

export const inputCls =
  'min-h-[46px] w-full rounded-xl border border-line bg-canvas px-[14px] text-inherit transition-[border-color,box-shadow] duration-200 placeholder:text-[#757575] aria-[invalid=true]:border-danger'
