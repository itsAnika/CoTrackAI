/*
 * Task 02 — text-only correction of the v2 car factor's source note (approved by Alfi, 19 Dec 2026).
 * The India GHG Program paper applies an 8% uplift to cars (10% only to two-wheelers); the value 0.153 is correct.
 *
 *   node scripts/task02/fixCarNote.js [--confirm-atlas]
 *
 * Changes ONE field (source) on ONE document (transport.car, version v2). The value is never touched.
 * Refuses unless the document still has exactly the old text and value 0.153. The old text is kept in
 * task02TextFix.previousSource, so the change can be undone by hand.
 */
import mongoose from 'mongoose'
import { connectDb, safeDbError } from '../../src/config/db.js'
import { FACTORS_V2 } from '../../src/data/factorsV2.js'
import { EMISSION_FACTORS } from '../../src/data/emissionFactors.js'
import { assertTarget } from '../round2/migrate.js'

const OLD = FACTORS_V2.find((f) => f.key === 'transport.car').source
const NEW = EMISSION_FACTORS.find((f) => f.key === 'transport.car').source

try {
  const conn = await connectDb()
  const target = assertTarget(conn, process.argv.includes('--confirm-atlas'))
  const F = conn.db.collection('emission_factors')
  const doc = await F.findOne({ key: 'transport.car', version: 'v2' })
  if (!doc) throw new Error('Refusing: no v2 car factor found. Nothing was written.')
  if (doc.source === NEW) {
    console.log(`${target}: already corrected — nothing to do`)
  } else {
    if (doc.source !== OLD || doc.value !== 0.153) throw new Error('Refusing: the car document is not in the expected state. Nothing was written.')
    const r = await F.updateOne(
      { _id: doc._id, source: OLD, value: 0.153 },
      { $set: { source: NEW, task02TextFix: { previousSource: OLD, correctedAt: new Date(), note: 'Uplift for cars is 8% in the source (value unchanged).' } } },
    )
    if (r.modifiedCount !== 1) throw new Error('Refusing: the update did not match exactly one document.')
    const after = await F.findOne({ _id: doc._id })
    console.log(`${target}: car note corrected — value still ${after.value}, version ${after.version}, active ${after.isActive}`)
  }
} catch (err) {
  console.error('fixCarNote:', err.message?.startsWith('Refusing') ? err.message : safeDbError(err))
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
