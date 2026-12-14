/*
 * Original SVG illustrations and demo charts from the design reference.
 * Variants: `name.svg` (day), `name-night.svg` (night) and, for charts containing text,
 * `name-bn.svg` / `name-bn-night.svg` (Bangla labels).
 */
const files = import.meta.glob('./*.svg', { query: '?raw', import: 'default', eager: true })

export function getArt(name, theme, lang = 'en') {
  const night = theme === 'dark'
  const candidates = [
    lang === 'bn' && night && `./${name}-bn-night.svg`,
    lang === 'bn' && `./${name}-bn.svg`,
    night && `./${name}-night.svg`,
    `./${name}.svg`,
  ].filter(Boolean)
  for (const c of candidates) if (files[c]) return files[c]
  return ''
}
