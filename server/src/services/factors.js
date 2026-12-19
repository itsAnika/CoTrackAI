import { EMISSION_FACTORS } from '../data/emissionFactors.js'
import { EmissionFactor } from '../models/EmissionFactor.js'
import { EmissionRecord } from '../models/EmissionRecord.js'

/*
 * The emission factor library: the reconciled Bangladesh dataset in src/data/emissionFactors.js (Task 02).
 * Units are kg per km / kWh / meal. Sources, status and assumptions: docs/emission_factors_bd.md.
 */

/* A factor is an estimate unless its value was verified in its source (old v1-draft factors have no status → estimate). */
export const isEstimate = (f) => f.estimate ?? f.status !== 'verified'

export const DEFAULT_FACTORS = EMISSION_FACTORS.map((f) => ({ ...f, estimate: isEstimate(f), isActive: true }))

/*
 * Bring emission_factors in line with DEFAULT_FACTORS. Never deletes or edits a factor's value.
 *   - A factor that has no active version yet (new database) is inserted and active.
 *   - A factor whose OLDER version is active is "pending". It is only switched when switchVersions is true
 *     (npm run seed:factors) AND no saved emission result uses the older version. Otherwise it is "blocked":
 *     existing results must be recalculated with scripts/task02/migrateFactors.js (backup + dry run first).
 *   - Switching = insert the new version (if missing), make it active, and mark the older versions inactive
 *     (isActive: false, supersededBy, deactivatedAt). Old versions stay in the database as history.
 */
export async function syncFactorLibrary({ switchVersions = false } = {}) {
  const result = { inserted: 0, switched: [], pending: [], blocked: [] }
  for (const f of DEFAULT_FACTORS) {
    const target = await EmissionFactor.findOne({ key: f.key, version: f.version })
    const older = await EmissionFactor.find({ key: f.key, version: { $ne: f.version }, isActive: true })
    if (target?.isActive && !older.length) continue // already up to date

    if (!target && !older.length) {
      // Nothing active for this factor yet: insert it ($setOnInsert never overwrites an existing document).
      const res = await EmissionFactor.updateOne({ key: f.key, version: f.version }, { $setOnInsert: f }, { upsert: true })
      result.inserted += res.upsertedCount || 0
      continue
    }

    if (!switchVersions) {
      result.pending.push(f.key)
      continue
    }
    const used = await EmissionRecord.countDocuments({ 'factor.key': f.key, 'factor.version': { $ne: f.version } })
    if (used) {
      result.blocked.push(f.key)
      continue
    }
    const res = await EmissionFactor.updateOne({ key: f.key, version: f.version }, { $setOnInsert: f }, { upsert: true })
    result.inserted += res.upsertedCount || 0
    await EmissionFactor.updateOne({ key: f.key, version: f.version }, { $set: { isActive: true } })
    await EmissionFactor.updateMany(
      { key: f.key, version: { $ne: f.version }, isActive: true },
      { $set: { isActive: false, supersededBy: f.version, deactivatedAt: new Date() } },
    )
    result.switched.push(f.key)
  }
  return result
}

/* Called when the server connects: insert missing factors only, and warn about factors that need an update. */
export async function ensureFactorLibrary() {
  const { inserted, pending } = await syncFactorLibrary()
  if (pending.length) {
    console.warn(`[db] emission_factors: newer version available for ${pending.join(', ')} — run "npm run seed:factors"`)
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
