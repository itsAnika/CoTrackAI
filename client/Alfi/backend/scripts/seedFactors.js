/* Insert the starter emission factor library into emission_factors (skips factors that already exist). */
import mongoose from 'mongoose'
import { connectDb, safeDbError } from '../src/config/db.js'
import { ensureFactorLibrary } from '../src/services/factors.js'

try {
  await connectDb()
  const added = await ensureFactorLibrary()
  console.log(`emission_factors: ${added} factor(s) added`)
} catch (err) {
  console.error('seed failed —', safeDbError(err))
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
