/*
 * npm run seed:factors — load the reconciled Bangladesh factor library (src/data/emissionFactors.js).
 *   - Inserts factors that are missing (a new database gets all 13, active).
 *   - Switches a factor to its newer version when no saved emission result uses the older one.
 *     Older versions are kept, marked inactive. Nothing is deleted.
 *   - If saved results use an older version, it stops for that factor: those results must be recalculated
 *     with scripts/task02/migrateFactors.js (backup and dry run first).
 */
import mongoose from 'mongoose'
import { connectDb, safeDbError } from '../src/config/db.js'
import { EmissionFactor } from '../src/models/EmissionFactor.js'
import { syncFactorLibrary } from '../src/services/factors.js'

try {
  await connectDb()
  const r = await syncFactorLibrary({ switchVersions: true })
  console.log(`emission_factors: ${r.inserted} factor(s) added, ${r.switched.length} switched to a newer version`)
  if (r.blocked.length) {
    console.warn(`NOT switched (saved results use the older version): ${r.blocked.join(', ')}`)
    console.warn('Recalculate them with scripts/task02/migrateFactors.js — see docs/emission_factors_bd.md.')
    process.exitCode = 1
  }
  const active = await EmissionFactor.find({ isActive: true }, { key: 1, version: 1 }).lean()
  const byVersion = {}
  for (const f of active) byVersion[f.version] = (byVersion[f.version] || 0) + 1
  console.log(`active factors: ${active.length} (${Object.entries(byVersion).map(([v, n]) => `${n} × ${v}`).join(', ')})`)
} catch (err) {
  console.error('seed failed —', safeDbError(err))
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
