import { EmissionFactor } from '../models/EmissionFactor.js'

/*
 * Starter factor dataset — the values shown in the design's "Emission factor library" (dataset v1 draft).
 * The design marks them as demo values: replace them with source-referenced Bangladesh factors before release.
 * Units are kg CO2e per km / kWh / meal.
 */
export const DEFAULT_FACTORS = [
  { key: 'transport.walk', category: 'transport', activity: 'walk', value: 0, unit: 'km' },
  { key: 'transport.cycle', category: 'transport', activity: 'cycle', value: 0, unit: 'km' },
  { key: 'transport.rickshaw', category: 'transport', activity: 'rickshaw', value: 0, unit: 'km' },
  { key: 'transport.cng', category: 'transport', activity: 'cng', value: 0.08, unit: 'km' },
  { key: 'transport.bus', category: 'transport', activity: 'bus', value: 0.03, unit: 'km' },
  { key: 'transport.metro', category: 'transport', activity: 'metro', value: 0.02, unit: 'km' },
  { key: 'transport.motorbike', category: 'transport', activity: 'motorbike', value: 0.09, unit: 'km' },
  { key: 'transport.car', category: 'transport', activity: 'car', value: 0.18, unit: 'km' },
  { key: 'electricity.grid', category: 'electricity', activity: 'grid', value: 0.67, unit: 'kWh' },
  { key: 'food.beef', category: 'food', activity: 'beef', value: 5.5, unit: 'meal' },
  { key: 'food.chicken', category: 'food', activity: 'chicken', value: 1.4, unit: 'meal' },
  { key: 'food.fish', category: 'food', activity: 'fish', value: 1.1, unit: 'meal' },
  { key: 'food.veg', category: 'food', activity: 'veg', value: 0.5, unit: 'meal' },
].map((f) => ({ country: 'Bangladesh', year: 2026, source: null, version: 'v1-draft', isActive: true, ...f }))

/* Insert any missing default factors (never overwrites factors that already exist). */
export async function ensureFactorLibrary() {
  let inserted = 0
  for (const f of DEFAULT_FACTORS) {
    const res = await EmissionFactor.updateOne(
      { key: f.key, version: f.version },
      { $setOnInsert: f },
      { upsert: true },
    )
    inserted += res.upsertedCount || 0
  }
  return inserted
}

/* Active factor for a category/activity (latest updated if several versions are active). */
export async function getActiveFactor(category, activity) {
  return EmissionFactor.findOne({ category, activity, isActive: true }).sort({ updatedAt: -1 })
}

export async function listActiveFactors() {
  return EmissionFactor.find({ isActive: true }).sort({ category: 1, value: 1, activity: 1 })
}
