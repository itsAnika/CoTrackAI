/*
 * Round 2 — MIGRATION to emission factor dataset v2, and its exact ROLLBACK.
 *
 *   node scripts/round2/migrate.js apply    --backup <backupFolder> --dry-run <dryrun.json> [--confirm-atlas]
 *   node scripts/round2/migrate.js rollback --backup <backupFolder>                       [--confirm-atlas]
 *
 * APPLY (one MongoDB transaction: everything is written, or nothing is)
 *   1. Inserts the 13 v2 factors from src/data/factorsV2.js (isActive: true, with full metadata).
 *   2. Deactivates the v1-draft factors (isActive: false). They are NOT deleted; their values are not changed.
 *   3. Recalculates every activity with the app's own activityAmount()/round() and the v2 factor, keeping the
 *      same activityId and userId; updates activities.emissionKg and the emission record. The previous result
 *      is kept on each document (activities.round2Previous, emission_records.calcHistory[]).
 *   4. Rebuilds every monthly summary with the same arithmetic as services/summary.js (previous kept).
 *
 * ROLLBACK (one transaction) restores every previous value, removes the fields the migration added and
 * deletes ONLY the 13 factors this migration inserted (version "v2" + migration marker). v1-draft documents
 * end up exactly as they were. It refuses if anything changed after the migration (then the backup is the way back).
 *
 * Safety
 *   - Refuses a non-local database unless --confirm-atlas is given (to be used only after written approval).
 *   - APPLY refuses unless the database is byte-identical to the backup AND the dry-run report was made on that
 *     same state and was clean, and unless every recalculated value equals the dry-run prediction.
 *   - Never touches users or any other collection. Prints counts only — no secrets, e-mails or ids.
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import mongoose from 'mongoose'
import { connectDb, safeDbError } from '../../src/config/db.js'
import { activityAmount, round } from '../../src/services/calculation.js'
import { FACTORS_V2 } from '../../src/data/factorsV2.js'
import { BACKUP_COLLECTIONS, targetLabel } from './backup.js'
import { buildSummaries, contentHashes } from './dryRun.js'

export const MIGRATION = 'round2-factors-v2'
const MAX_ACTIVITIES = 5000 // keep the single transaction small; larger datasets need a batched plan
const str = (x) => (x == null ? null : String(x))

export function assertTarget(conn, confirmAtlas) {
  const label = targetLabel(conn)
  if (!label.startsWith('LOCAL') && !confirmAtlas) {
    throw new Error('Refusing: the target is not a local database. Writing to Atlas needs --confirm-atlas, used only after written approval.')
  }
  return label
}

function loadManifest(backupDir) {
  return JSON.parse(fs.readFileSync(path.join(backupDir, 'manifest.json'), 'utf8'))
}

export async function applyMigration({ backupDir, dryRunFile, confirmAtlas = false }) {
  const conn = await connectDb()
  const db = conn.db
  const target = assertTarget(conn, confirmAtlas)
  const manifest = loadManifest(backupDir)
  const dry = JSON.parse(fs.readFileSync(dryRunFile, 'utf8'))

  // Preconditions — the database must be exactly the state that was backed up and dry-run.
  const now0 = await contentHashes(db)
  for (const n of BACKUP_COLLECTIONS) {
    if (now0[n].sha256 !== manifest.collections[n].sha256) throw new Error(`${n} changed since the backup — make a new backup and dry run first. Nothing was written.`)
    if (dry.hashesAfter?.[n]?.sha256 !== manifest.collections[n].sha256) throw new Error(`The dry-run report was not made on this backup's state (${n}). Nothing was written.`)
  }
  if (dry.v2DatasetProblems.length || dry.selfCheck.issues.length || dry.summaryCheck.issues.length || dry.errors.length || !dry.databaseUnchanged) {
    throw new Error('The dry-run report is not clean. Nothing was written.')
  }
  const F = db.collection('emission_factors')
  const A = db.collection('activities')
  const R = db.collection('emission_records')
  const S = db.collection('carbon_summaries')
  if (await F.countDocuments({ version: { $ne: 'v1-draft' } })) throw new Error('Factors other than v1-draft already exist (migration already applied?). Nothing was written.')
  if ((await A.countDocuments({ round2Previous: { $exists: true } })) || (await R.countDocuments({ calcHistory: { $exists: true } })) || (await S.countDocuments({ round2Previous: { $exists: true } }))) {
    throw new Error('Migration markers already present. Nothing was written.')
  }
  const activities = await A.find({}).sort({ _id: 1 }).toArray()
  if (activities.length > MAX_ACTIVITIES) throw new Error(`More than ${MAX_ACTIVITIES} activities — a batched migration plan is needed. Nothing was written.`)
  const predicted = new Map(dry.perActivity.map((r) => [r.activityId, r]))
  if (predicted.size !== activities.length) throw new Error('Activity count differs from the dry run. Nothing was written.')

  const now = new Date()
  const session = conn.getClient().startSession()
  const stats = { target, factorsInserted: 0, v1Deactivated: 0, activities: 0, records: 0, summaries: 0, changed: 0 }
  try {
    await session.withTransaction(async () => {
      Object.assign(stats, { factorsInserted: 0, v1Deactivated: 0, activities: 0, records: 0, summaries: 0, changed: 0 })
      // 1 + 2. Factors.
      const v2Docs = FACTORS_V2.map((f) => ({ ...f, isActive: true, migration: { name: MIGRATION, appliedAt: now }, createdAt: now, updatedAt: now }))
      const ins = await F.insertMany(v2Docs, { session })
      stats.factorsInserted = ins.insertedCount
      const v2ByKey = new Map(v2Docs.map((d, i) => [d.key, { ...d, _id: ins.insertedIds[i] }]))
      for (const f of await F.find({ version: 'v1-draft' }, { session }).toArray()) {
        await F.updateOne(
          { _id: f._id },
          { $set: { isActive: false, supersededBy: 'v2', deactivatedAt: now, updatedAt: now, round2Previous: { isActive: f.isActive, updatedAt: f.updatedAt, migration: MIGRATION } } },
          { session },
        )
        stats.v1Deactivated += 1
      }

      // 3. Activities + emission records (same activityId and userId; previous result kept).
      const newRows = []
      for (const a of activities) {
        const key = `${a.category}.${a.type}`
        const f2 = v2ByKey.get(key)
        if (!f2) throw new Error(`No v2 factor for ${key}`)
        const amount = activityAmount(a)
        const newKg = round(amount * f2.value, 4)
        const p = predicted.get(str(a._id))
        if (!p || p.newKg !== newKg || p.amount !== round(amount, 4)) throw new Error('A recalculated value differs from the dry-run prediction — aborting.')
        const ua = await A.updateOne(
          { _id: a._id, userId: a.userId },
          { $set: { emissionKg: newKg, emissionFactorId: f2._id, updatedAt: now, round2Previous: { emissionKg: a.emissionKg, emissionFactorId: a.emissionFactorId, updatedAt: a.updatedAt, migration: MIGRATION } } },
          { session },
        )
        if (ua.matchedCount !== 1) throw new Error('Activity not matched by id + user — aborting.')
        stats.activities += 1
        if (a.emissionKg !== newKg) stats.changed += 1

        const rec = await R.findOne({ activityId: a._id }, { session })
        if (!rec || str(rec.userId) !== str(a.userId)) throw new Error('Emission record missing or owned by another user — aborting.')
        await R.updateOne(
          { _id: rec._id, userId: a.userId, activityId: a._id },
          {
            $set: { activityAmount: round(amount, 4), kgCO2e: newKg, factor: { key: f2.key, value: f2.value, unit: f2.unit, version: f2.version }, calculatedAt: now, updatedAt: now },
            $push: { calcHistory: { activityAmount: rec.activityAmount, kgCO2e: rec.kgCO2e, factor: rec.factor, calculatedAt: rec.calculatedAt, updatedAt: rec.updatedAt, replacedAt: now, migration: MIGRATION } },
          },
          { session },
        )
        stats.records += 1
        newRows.push({ userId: rec.userId, date: rec.date, category: rec.category, kgCO2e: newKg })
      }

      // 4. Monthly summaries (same arithmetic as services/summary.js).
      const proj = buildSummaries(newRows, 'kgCO2e')
      const summaries = await S.find({}, { session }).toArray()
      if (summaries.length !== proj.size || summaries.some((s) => s.period !== 'month')) throw new Error('Monthly summaries do not match the records — aborting.')
      for (const s of summaries) {
        const p = proj.get(`${s.userId}|${s.periodKey}`)
        if (!p) throw new Error('Summary without records — aborting.')
        await S.updateOne(
          { _id: s._id, userId: s.userId },
          { $set: { totalKg: p.totalKg, byCategory: p.byCategory, activityCount: p.count, updatedAt: now, round2Previous: { totalKg: s.totalKg, byCategory: s.byCategory, activityCount: s.activityCount, updatedAt: s.updatedAt, migration: MIGRATION } } },
          { session },
        )
        stats.summaries += 1
      }
    }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } })
  } finally {
    await session.endSession()
  }
  return { ...stats, appliedAt: now.toISOString() }
}

export async function rollbackMigration({ backupDir, confirmAtlas = false }) {
  const conn = await connectDb()
  const db = conn.db
  const target = assertTarget(conn, confirmAtlas)
  const F = db.collection('emission_factors')
  const A = db.collection('activities')
  const R = db.collection('emission_records')
  const S = db.collection('carbon_summaries')

  const inserted = await F.find({ version: 'v2', 'migration.name': MIGRATION }).toArray()
  if (inserted.length !== FACTORS_V2.length) throw new Error('This migration is not (fully) applied — nothing to roll back. Nothing was changed.')
  const appliedAt = inserted[0].migration.appliedAt.getTime()

  // Refuse if anything happened after the migration (an exact rollback would discard it).
  const problems = []
  if (await F.countDocuments({ $nor: [{ version: 'v1-draft' }, { version: 'v2', 'migration.name': MIGRATION }] })) problems.push('other factors were added')
  if (inserted.some((f) => f.updatedAt.getTime() !== appliedAt)) problems.push('a v2 factor was edited')
  const acts = await A.find({}).toArray()
  if (acts.some((a) => !a.round2Previous)) problems.push('activities were added after the migration')
  if (acts.some((a) => a.round2Previous && a.updatedAt.getTime() !== appliedAt)) problems.push('activities were edited after the migration')
  const recs = await R.find({}).toArray()
  if (recs.some((r) => !Array.isArray(r.calcHistory) || r.calcHistory.length !== 1 || r.updatedAt.getTime() !== appliedAt)) problems.push('emission records changed after the migration')
  if (recs.length !== acts.length) problems.push('activities were deleted after the migration')
  const sums = await S.find({}).toArray()
  if (sums.some((s) => !s.round2Previous || s.updatedAt.getTime() !== appliedAt)) problems.push('monthly summaries changed after the migration')
  if (problems.length) throw new Error(`Refusing exact rollback: ${[...new Set(problems)].join('; ')}. Restoring from the backup needs a separate decision. Nothing was changed.`)

  const session = conn.getClient().startSession()
  const stats = { target, activities: 0, records: 0, summaries: 0, v1Restored: 0, v2Removed: 0 }
  try {
    await session.withTransaction(async () => {
      Object.assign(stats, { activities: 0, records: 0, summaries: 0, v1Restored: 0, v2Removed: 0 })
      for (const a of acts) {
        const p = a.round2Previous
        await A.updateOne({ _id: a._id, userId: a.userId }, { $set: { emissionKg: p.emissionKg, emissionFactorId: p.emissionFactorId, updatedAt: p.updatedAt }, $unset: { round2Previous: '' } }, { session })
        stats.activities += 1
      }
      for (const r of recs) {
        const p = r.calcHistory[0]
        await R.updateOne({ _id: r._id, userId: r.userId }, { $set: { activityAmount: p.activityAmount, kgCO2e: p.kgCO2e, factor: p.factor, calculatedAt: p.calculatedAt, updatedAt: p.updatedAt }, $unset: { calcHistory: '' } }, { session })
        stats.records += 1
      }
      for (const s of sums) {
        const p = s.round2Previous
        await S.updateOne({ _id: s._id, userId: s.userId }, { $set: { totalKg: p.totalKg, byCategory: p.byCategory, activityCount: p.activityCount, updatedAt: p.updatedAt }, $unset: { round2Previous: '' } }, { session })
        stats.summaries += 1
      }
      for (const f of await F.find({ version: 'v1-draft' }, { session }).toArray()) {
        if (!f.round2Previous) throw new Error('A v1-draft factor has no saved previous state — aborting.')
        await F.updateOne({ _id: f._id }, { $set: { isActive: f.round2Previous.isActive, updatedAt: f.round2Previous.updatedAt }, $unset: { supersededBy: '', deactivatedAt: '', round2Previous: '' } }, { session })
        stats.v1Restored += 1
      }
      const del = await F.deleteMany({ version: 'v2', 'migration.name': MIGRATION }, { session })
      stats.v2Removed = del.deletedCount
    }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } })
  } finally {
    await session.endSession()
  }

  // Exactness check against the backup (when the backup describes the pre-migration state).
  let matchesBackup = null
  if (backupDir) {
    const manifest = loadManifest(backupDir)
    const now = await contentHashes(db)
    matchesBackup = BACKUP_COLLECTIONS.every((n) => now[n].sha256 === manifest.collections[n].sha256)
  }
  return { ...stats, matchesBackup }
}

if (process.argv[1] && import.meta.url.toLowerCase() === pathToFileURL(path.resolve(process.argv[1])).href.toLowerCase()) {
  const arg = (name) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : undefined }
  const mode = process.argv[2]
  const confirmAtlas = process.argv.includes('--confirm-atlas')
  try {
    if (mode === 'apply') {
      if (!arg('--backup') || !arg('--dry-run')) throw new Error('Usage: migrate.js apply --backup <folder> --dry-run <file> [--confirm-atlas]')
      const s = await applyMigration({ backupDir: arg('--backup'), dryRunFile: arg('--dry-run'), confirmAtlas })
      console.log(`MIGRATION APPLIED on ${s.target}: ${s.factorsInserted} v2 factors inserted, ${s.v1Deactivated} v1-draft deactivated, ${s.activities} activities / ${s.records} records recalculated (${s.changed} changed), ${s.summaries} monthly summaries rebuilt.`)
    } else if (mode === 'rollback') {
      const s = await rollbackMigration({ backupDir: arg('--backup'), confirmAtlas })
      console.log(`ROLLBACK DONE on ${s.target}: ${s.activities} activities, ${s.records} records, ${s.summaries} summaries restored; ${s.v1Restored} v1-draft restored; ${s.v2Removed} v2 factors removed.`)
      if (s.matchesBackup !== null) console.log(s.matchesBackup ? 'Database is byte-identical to the backup.' : 'WARNING: database differs from the backup.')
    } else {
      throw new Error('Usage: migrate.js apply|rollback …')
    }
  } catch (err) {
    console.error('migrate failed —', safeDbError(err))
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}
