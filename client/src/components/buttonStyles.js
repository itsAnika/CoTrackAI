/* Button styles from the design reference (shared by links and <button>s). */
const btnBase =
  'inline-flex items-center justify-center gap-2 rounded-full border font-display font-semibold whitespace-nowrap cursor-pointer no-underline transition-[background,transform,box-shadow] duration-200'

const btnSizes = {
  md: 'min-h-11 px-5 text-[14.5px]',
  lg: 'min-h-[52px] px-7 text-[15.5px]',
}

const btnVariants = {
  primary: 'border-transparent bg-forest text-on-primary hover:bg-forest-deep',
  soft: 'bg-sage-50 border-sage-100 text-forest-deep hover:bg-sage-100',
  ghost: 'bg-transparent border-line text-ink-2',
  // the CTA band's white button keeps the same colours in both themes (per design)
  light: 'border-transparent bg-white text-[#2c5240]',
  outlineLight: 'border-white/35 text-white',
}

export function buttonClass({ variant = 'primary', size = 'md', className = '' } = {}) {
  return `${btnBase} ${btnSizes[size]} ${btnVariants[variant]} ${className}`
}
