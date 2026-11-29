/* Presentation helpers for activities (labels, icons, amounts) in English and Bangla. */
import { num } from './format'

export const TRANSPORT_MODES = [
  { value: 'walk', icon: 'walk' },
  { value: 'rickshaw', icon: 'rickshaw' },
  { value: 'cng', icon: 'cng' },
  { value: 'bus', icon: 'bus' },
  { value: 'metro', icon: 'metro' },
  { value: 'motorbike', icon: 'motorbike' },
  { value: 'car', icon: 'car' },
]
export const MEALS = [
  { value: 'beef', icon: 'beef' },
  { value: 'chicken', icon: 'chicken' },
  { value: 'fish', icon: 'fish' },
  { value: 'veg', icon: 'sprout' },
]

const ICON = Object.fromEntries([...TRANSPORT_MODES, ...MEALS].map((o) => [o.value, o.icon]))
export const activityIcon = (a) => (a.category === 'electricity' ? 'bolt' : ICON[a.type] || 'leaf')
export const CATEGORY_TONE = { transport: 'transport', electricity: 'electricity', food: 'food' }

/* "Bus · 24 km", "Fish · 1 meal(s)", "Electricity use · 66 kWh" */
export function activityTitle(a, app, lang) {
  const label = app.types[a.type]
  if (a.category === 'transport') return `${label} · ${num(a.quantity * (a.trips || 1), lang, 2)} ${app.units.km}`
  if (a.category === 'food') return `${label} · ${num(a.quantity, lang, 0)} ${app.units.meal}`
  return `${label} · ${num(a.quantity, lang, 2)} ${app.units.kWh}`
}

/* History "Amount" column: value + muted unit ("12" + "km × 2"). */
export function activityAmount(a, app, lang) {
  if (a.category === 'transport') {
    return { value: num(a.quantity, lang, 2), unit: a.trips > 1 ? app.units.trips(num(a.trips, lang, 0)) : app.units.km }
  }
  if (a.category === 'food') return { value: num(a.quantity, lang, 0), unit: app.units.meals }
  return { value: num(a.quantity, lang, 2), unit: app.units.kWh }
}

/* Same formula as the API's calculation engine (for the live estimate before saving). */
export function estimate(category, { quantity, trips, factor }) {
  const q = Number(quantity)
  if (!factor || !Number.isFinite(q) || q < 0) return 0
  if (category === 'transport') return q * (Number(trips) || 1) * factor.value
  return q * factor.value
}
