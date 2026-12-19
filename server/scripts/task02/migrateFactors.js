/*
 * Task 02 — switch a database to the reconciled factor library AND recalculate the saved results that use the
 * older factor version. On Atlas this is one factor: metro v2 (UNSOURCED 0.02) → v2.1 (estimate 0.1003).
 * (On a database without saved results, `npm run seed:factors` is enough.)
 *
 *   1. node scripts/round2/backup.js                                        (read-only backup)
 *   2. node scripts/task02/migrateFactors.js plan [--out <folder>]          (read-only dry run → JSON report)
 *   3. node scripts/task02/migrateFactors.js apply --backup <dir> --plan <file> [--confirm-atlas]
 *   4. node scripts/task02/migrateFactors.js verify --plan <file>           (read-only checks)
 *   If step 4 fails: node scripts/task02/migrateFactors.js rollback --plan <file> [--confirm-atlas]
 *                    node scripts/round2/verify.js matches-backup --backup <dir>
 *
 * APPLY works in ONE MongoDB transaction (all or nothing):
 *   - inserts the new factor version (active) and marks the older active version inactive (kept, not deleted);
 *   - recalculates every activity of that factor with the app's own activityAmount()/round(), same activityId
 *     and userId; the previous values are kept (activities.task02Previous, emission_records.calcHistory[]);
 *   - rebuilds the monthly summaries of the affected users and months (previous values kept).
 * It refuses unless the database is byte-identical to the backup, the plan was made on that same state and is
 * clean, and a fresh plan gives exactly the same numbers. ROLLBACK restores every previous value exactly and
 * refuses if anything changed after the migration.
 * Safety: never touches users; refuses a non-local database without --confirm-atlas; prints no secrets, e-mails
 * or user ids (users appear as #1, #2 …).
 */
import fs from 'node:fs'
import path from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { pathToFileURL } from 'node:url'
import mongoose from 'mongoose'
import { connectDb, safeDbError } from '../../src/config/db.js'
import { EMISSION_FACTORS } from '../../src/data/emissionFactors.js'
import { activityAmount, round } from '../../src/services/calculation.js'
import { BACKUP_COLLECTIONS, DEFAULT_BACKUP_ROOT, targetLabel } from '../round2/backup.js'
import { buildSummaries, contentHashes } from '../round2/dryRun.js'
import { assertTarget } from '../round2/migrate.js'

export const MIGRATION = 'task02-factors'
const MAX_ACTIVITIES = 5000 // keeps the single transaction small
const str = (x) => (x == null ? null : String(x))
const monthOf = (d) => d.toISOString().slice(0, 7)
const datasetDoc = (f) => ({ ...f, estimate: f.status !== 'verified' })

/* What would change, computed from the current database. Reads only. */
export async function computePlan(db) {
  const F = db.collection('emission_factors')
  const factors = await F.find({}).toArray()
  const problems = []
  const changes = []
  for (const f of EMISSION_FACTORS) {
    const target = factors.find((x) => x.key === f.key && x.version === f.version)
    const older = factors.filter((x) => x.key === f.key && x.version !== f.version && x.isActive)
    if (target?.isActive && !older.length) continue
    if (target) problems.push(`${f.key}: version ${f.version} already exists but is not the only active one`)
    if (older.length > 1) problems.push(`${f.key}: more than one older version is active`)
    changes.push({ key: f.key, from: older.map((o) => ({ version: o.version, value: o.value })), to: { version: f.version, value: f.value } })
  }

  const changed = new Map(changes.map((c) => [c.key, c]))
  const activities = (await db.collection('activities').find({}).sort({ _id: 1 }).toArray())
    .filter((a) => changed.has(`${a.category}.${a.type}`))
  if (activities.length > MAX_ACTIVITIES) problems.push(`more than ${MAX_ACTIVITIES} activities to recalculate`)
  const recordsByActivity = new Map((await db.collection('emission_records').find({ activityId: { $in: activities.map((a) => a._id) } }).toArray()).map((r) => [str(r.activityId), r]))

  // Users are shown as #1, #2 … in the report (never their ids).
  const userIds = [...new Set(activities.map((a) => str(a.userId)))].sort()
  const mask = (u) => `#${userIds.indexOf(str(u)) + 1}`

  const perActivity = []
  const newKgById = new Map()
  for (const a of activities) {
    const key = `${a.category}.${a.type}`
    const c = changed.get(key)
    const rec = recordsByActivity.get(str(a._id))
    const amount = activityAmount(a)
    const newKg = round(amount * c.to.value, 4)
    if (!rec) { problems.push(`activity ${a._id}: emission record missing`); continue }
    if (str(rec.userId) !== str(a.userId)) problems.push(`activity ${a._id}: record belongs to another user`)
    if (rec.factor?.key !== key || !c.from.some((v) => v.version === rec.factor?.version)) problems.push(`activity ${a._id}: record uses ${rec.factor?.key} ${rec.factor?.version}, not the active older version`)
    if (rec.kgCO2e !== a.emissionKg || rec.kgCO2e !== round(amount * rec.factor.value, 4) || rec.activityAmount !== round(amount, 4)) problems.push(`activity ${a._id}: stored result does not match its factor`)
    newKgById.set(str(a._id), newKg)
    perActivity.push({ activityId: str(a._id), key, user: mask(a.userId), month: monthOf(rec.date), amount: round(amount, 4), oldKg: rec.kgCO2e, newKg })
  }

  // Monthly summaries of the affected users and months: rebuilt from ALL their records, with the new results.
  const months = [...new Set(perActivity.map((p) => `${userIds[Number(p.user.slice(1)) - 1]}|${p.month}`))].sort()
  const perMonth = []
  for (const um of months) {
    const [userId, month] = um.split('|')
    const start = new Date(`${month}-01T00:00:00.000Z`)
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1))
    const recs = await db.collection('emission_records').find({ userId: new mongoose.Types.ObjectId(userId), date: { $gte: start, $lt: end } }).toArray()
    const oldS = buildSummaries(recs, 'kgCO2e').get(um)
    const newS = buildSummaries(recs.map((r) => ({ ...r, kgCO2e: newKgById.get(str(r.activityId)) ?? r.kgCO2e })), 'kgCO2e').get(um)
    const stored = await db.collection('carbon_summaries').findOne({ userId: new mongoose.Types.ObjectId(userId), period: 'month', periodKey: month })
    if (!stored || stored.totalKg !== oldS.totalKg || !isDeepStrictEqual({ ...stored.byCategory }, oldS.byCategory) || stored.activityCount !== oldS.count) {
      problems.push(`summary ${mask(userId)} ${month}: stored summary does not match its records`)
    }
    perMonth.push({ user: mask(userId), month, activities: newS.count, oldTotalKg: oldS.totalKg, newTotalKg: newS.totalKg, oldByCategory: oldS.byCategory, newByCategory: newS.byCategory })
  }
  return { changes, perActivity, perMonth, problems }
}

export async function runPlan({ outRoot = DEFAULT_BACKUP_ROOT } = {}) {
  const conn = await connectDb()
  const db = conn.db
  const hashesBefore = await contentHashes(db)
  const plan = await computePlan(db)
  const hashesAfter = await contentHashes(db)
  const report = {
    migration: MIGRATION,
    createdAt: new Date().toISOString(),
    target: targetLabel(conn),
    hashesBefore,
    hashesAfter,
    databaseUnchanged: isDeepStrictEqual(hashesBefore, hashesAfter),
    ...plan,
    totals: {
      activities: plan.perActivity.length,
      changedResults: plan.perActivity.filter((p) => p.oldKg !== p.newKg).length,
      oldKg: round(plan.perActivity.reduce((s, p) => s + p.oldKg, 0), 4),
      newKg: round(plan.perActivity.reduce((s, p) => s + p.newKg, 0), 4),
    },
  }
  fs.mkdirSync(outRoot, { recursive: true })
  const file = path.join(outRoot, `task02-plan-${report.createdAt.replace(/[:.]/g, '-')}.json`)
  fs.writeFileSync(file, JSON.stringify(report, null, 2))
  return { file, report }
}

export async function applyMigration({ backupDir, planFile, confirmAtlas = false }) {
  const conn = await connectDb()
  const db = conn.db
  const target = assertTarget(conn, confirmAtlas)
  const manifest = JSON.parse(fs.readFileSync(path.join(backupDir, 'manifest.json'), 'utf8'))
  const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'))

  const now0 = await contentHashes(db)
  for (const n of BACKUP_COLLECTIONS) {
    if (now0[n].sha256 !== manifest.collections[n].sha256) throw new Error(`${n} changed since the backup — make a new backup and plan. Nothing was written.`)
    if (plan.hashesAfter?.[n]?.sha256 !== manifest.collections[n].sha256) throw new Error(`The plan was not made on this backup's state (${n}). Nothing was written.`)
  }
  if (plan.migration !== MIGRATION || plan.problems.length || !plan.databaseUnchanged) throw new Error('The plan is not clean. Nothing was written.')
  if (!plan.changes.length) throw new Error('The plan has nothing to change. Nothing was written.')
  const F = db.collection('emission_factors')
  const A = db.collection('activities')
  const R = db.collection('emission_records')
  const S = db.collection('carbon_summaries')
  if ((await F.countDocuments({ 'migration.name': MIGRATION })) || (await A.countDocuments({ task02Previous: { $exists: true } })) || (await S.countDocuments({ task02Previous: { $exists: true } }))) {
    throw new Error('Task 02 migration markers already present. Nothing was written.')
  }
  const live = await computePlan(db)
  for (const part of ['changes', 'perActivity', 'perMonth', 'problems']) {
    if (!isDeepStrictEqual(live[part], plan[part])) throw new Error(`A fresh plan differs from the plan file (${part}). Nothing was written.`)
  }

  const predicted = new Map(plan.perActivity.map((p) => [p.activityId, p]))
  const now = new Date()
  const stats = { target, factorsInserted: 0, factorsDeactivated: 0, activities: 0, records: 0, summaries: 0, changed: 0 }
  const session = conn.getClient().startSession()
  try {
    await session.withTransaction(async () => {
      Object.assign(stats, { factorsInserted: 0, factorsDeactivated: 0, activities: 0, records: 0, summaries: 0, changed: 0 })
      const newFactor = new Map()
      for (const c of plan.changes) {
        const f = EMISSION_FACTORS.find((x) => x.key === c.key)
        const doc = { ...datasetDoc(f), isActive: true, migration: { name: MIGRATION, appliedAt: now }, createdAt: now, updatedAt: now }
        const ins = await F.insertOne(doc, { session })
        newFactor.set(c.key, { ...doc, _id: ins.insertedId })
        stats.factorsInserted += 1
        for (const old of await F.find({ key: c.key, version: { $ne: f.version }, isActive: true }, { session }).toArray()) {
          await F.updateOne(
            { _id: old._id },
            {
              $set: {
                isActive: false, supersededBy: f.version, deactivatedAt: now, updatedAt: now,
                task02Previous: { isActive: old.isActive, updatedAt: old.updatedAt, supersededBy: old.supersededBy ?? null, deactivatedAt: old.deactivatedAt ?? null, hadSupersededBy: 'supersededBy' in old, hadDeactivatedAt: 'deactivatedAt' in old, migration: MIGRATION },
              },
            },
            { session },
          )
          stats.factorsDeactivated += 1
        }
      }

      for (const a of await A.find({ _id: { $in: plan.perActivity.map((p) => new mongoose.Types.ObjectId(p.activityId)) } }, { session }).toArray()) {
        const f2 = newFactor.get(`${a.category}.${a.type}`)
        const p = predicted.get(str(a._id))
        const amount = activityAmount(a)
        const newKg = round(amount * f2.value, 4)
        if (!p || p.newKg !== newKg || p.amount !== round(amount, 4)) throw new Error('A recalculated value differs from the plan — aborting.')
        const ua = await A.updateOne(
          { _id: a._id, userId: a.userId },
          { $set: { emissionKg: newKg, emissionFactorId: f2._id, updatedAt: now, task02Previous: { emissionKg: a.emissionKg, emissionFactorId: a.emissionFactorId, updatedAt: a.updatedAt, migration: MIGRATION } } },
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
            $push: { calcHistory: { activityAmount: rec.activityAmount, kgCO2e: rec.kgCO2e, factor: rec.factor, calculatedAt: rec.calculatedAt, updatedAt: rec.updatedAt, replacedAt: now, migration: MIGRATION, hadHistory: Array.isArray(rec.calcHistory) } },
          },
          { session },
        )
        stats.records += 1
      }
      if (stats.activities !== plan.perActivity.length) throw new Error('Activity count differs from the plan — aborting.')

      for (const m of plan.perMonth) {
        const userId = (await A.findOne({ _id: new mongoose.Types.ObjectId(plan.perActivity.find((p) => p.user === m.user).activityId) }, { session })).userId
        const s = await S.findOne({ userId, period: 'month', periodKey: m.month }, { session })
        if (!s) throw new Error('Monthly summary missing — aborting.')
        await S.updateOne(
          { _id: s._id, userId },
          { $set: { totalKg: m.newTotalKg, byCategory: m.newByCategory, activityCount: m.activities, updatedAt: now, task02Previous: { totalKg: s.totalKg, byCategory: s.byCategory, activityCount: s.activityCount, updatedAt: s.updatedAt, migration: MIGRATION } } },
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

/* Read-only checks after APPLY. Returns [{ ok, check }]. */
export async function verifyMigration({ planFile }) {
  const conn = await connectDb()
  const db = conn.db
  const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'))
  const out = []
  const check = (ok, text) => out.push({ ok: Boolean(ok), check: text })
  const before = plan.hashesBefore
  const now = await contentHashes(db)
  check(now.emission_factors.count === before.emission_factors.count + plan.changes.length, `emission_factors: ${before.emission_factors.count} + ${plan.changes.length} new version(s), none deleted`)
  for (const n of ['activities', 'emission_records', 'carbon_summaries']) check(now[n].count === before[n].count, `${n}: count unchanged (${before[n].count})`)

  const factors = await db.collection('emission_factors').find({}).toArray()
  for (const f of EMISSION_FACTORS) {
    const active = factors.filter((x) => x.key === f.key && x.isActive)
    check(active.length === 1 && active[0].version === f.version && active[0].value === f.value, `${f.key}: exactly one active factor, ${f.version} = ${f.value}`)
  }
  for (const c of plan.changes) {
    const old = factors.filter((x) => x.key === c.key && x.version !== c.to.version && c.from.some((v) => v.version === x.version))
    check(old.length === c.from.length && old.every((x) => !x.isActive && x.supersededBy === c.to.version && x.value === c.from.find((v) => v.version === x.version).value), `${c.key}: older version kept, inactive, value unchanged`)
  }

  let okAct = 0
  for (const p of plan.perActivity) {
    const a = await db.collection('activities').findOne({ _id: new mongoose.Types.ObjectId(p.activityId) })
    const r = await db.collection('emission_records').findOne({ activityId: a?._id })
    const last = r?.calcHistory?.at(-1)
    if (a && r && a.emissionKg === p.newKg && r.kgCO2e === p.newKg && str(r.userId) === str(a.userId) && r.factor.version === plan.changes.find((c) => c.key === p.key).to.version && last?.migration === MIGRATION && last.kgCO2e === p.oldKg) okAct += 1
  }
  check(okAct === plan.perActivity.length, `recalculated activities and records as planned, previous result kept: ${okAct}/${plan.perActivity.length}`)

  // Every activity in the database: stored result = amount × its active factor, and equal to its record.
  const active = new Map(factors.filter((x) => x.isActive).map((x) => [x.key, x]))
  const recs = new Map((await db.collection('emission_records').find({}).toArray()).map((r) => [str(r.activityId), r]))
  let bad = 0
  const all = await db.collection('activities').find({}).toArray()
  for (const a of all) {
    const r = recs.get(str(a._id))
    const f = active.get(`${a.category}.${a.type}`)
    if (!r || !f || r.kgCO2e !== a.emissionKg || a.emissionKg !== round(activityAmount(a) * f.value, 4) || r.factor.version !== f.version) bad += 1
  }
  check(bad === 0, `all ${all.length} activities: result = amount × active factor, equal to its emission record`)

  const proj = buildSummaries([...recs.values()], 'kgCO2e')
  const sums = await db.collection('carbon_summaries').find({}).toArray()
  const sumOk = sums.length === proj.size && sums.every((s) => {
    const p = proj.get(`${s.userId}|${s.periodKey}`)
    return p && p.totalKg === s.totalKg && p.count === s.activityCount && isDeepStrictEqual({ ...s.byCategory }, p.byCategory)
  })
  check(sumOk, `all ${sums.length} monthly summaries equal the sum of their records`)
  return out
}

export async function rollbackMigration({ planFile, confirmAtlas = false }) {
  const conn = await connectDb()
  const db = conn.db
  const target = assertTarget(conn, confirmAtlas)
  const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'))
  const F = db.collection('emission_factors')
  const A = db.collection('activities')
  const R = db.collection('emission_records')
  const S = db.collection('carbon_summaries')

  const inserted = await F.find({ 'migration.name': MIGRATION }).toArray()
  if (!inserted.length) throw new Error('No Task 02 migration found. Nothing was written.')
  const appliedAt = inserted[0].migration.appliedAt.getTime()
  const same = (d) => d instanceof Date && d.getTime() === appliedAt
  // Refuse if anything was changed after the migration (then restoring the backup is the way back).
  const touched = {
    factors: await F.find({ 'task02Previous.migration': MIGRATION }).toArray(),
    activities: await A.find({ 'task02Previous.migration': MIGRATION }).toArray(),
    records: await R.find({ 'calcHistory.migration': MIGRATION }).toArray(),
    summaries: await S.find({ 'task02Previous.migration': MIGRATION }).toArray(),
  }
  const now = await contentHashes(db)
  const changedAfter = [...inserted, ...touched.factors, ...touched.activities, ...touched.records, ...touched.summaries].some((d) => !same(d.updatedAt))
    || touched.records.some((r) => r.calcHistory.at(-1)?.migration !== MIGRATION)
    || ['activities', 'emission_records', 'carbon_summaries'].some((n) => now[n].count !== plan.hashesBefore[n].count)
  if (changedAfter) throw new Error('Data changed after the migration — rollback refused. Restore the backup instead (needs approval).')

  const stats = { target, factorsDeleted: 0, factorsRestored: 0, activities: 0, records: 0, summaries: 0 }
  const session = conn.getClient().startSession()
  try {
    await session.withTransaction(async () => {
      Object.assign(stats, { factorsDeleted: 0, factorsRestored: 0, activities: 0, records: 0, summaries: 0 })
      for (const f of touched.factors) {
        const p = f.task02Previous
        const unset = { task02Previous: '' }
        const set = { isActive: p.isActive, updatedAt: p.updatedAt }
        if (p.hadSupersededBy) set.supersededBy = p.supersededBy; else unset.supersededBy = ''
        if (p.hadDeactivatedAt) set.deactivatedAt = p.deactivatedAt; else unset.deactivatedAt = ''
        await F.updateOne({ _id: f._id }, { $set: set, $unset: unset }, { session })
        stats.factorsRestored += 1
      }
      for (const a of touched.activities) {
        const p = a.task02Previous
        await A.updateOne({ _id: a._id, userId: a.userId }, { $set: { emissionKg: p.emissionKg, emissionFactorId: p.emissionFactorId, updatedAt: p.updatedAt }, $unset: { task02Previous: '' } }, { session })
        stats.activities += 1
      }
      for (const r of touched.records) {
        const h = r.calcHistory.at(-1)
        const update = { $set: { activityAmount: h.activityAmount, kgCO2e: h.kgCO2e, factor: h.factor, calculatedAt: h.calculatedAt, updatedAt: h.updatedAt } }
        if (h.hadHistory) update.$pop = { calcHistory: 1 }
        else update.$unset = { calcHistory: '' }
        await R.updateOne({ _id: r._id, userId: r.userId }, update, { session })
        stats.records += 1
      }
      for (const s of touched.summaries) {
        const p = s.task02Previous
        await S.updateOne({ _id: s._id, userId: s.userId }, { $set: { totalKg: p.totalKg, byCategory: p.byCategory, activityCount: p.activityCount, updatedAt: p.updatedAt }, $unset: { task02Previous: '' } }, { session })
        stats.summaries += 1
      }
      const del = await F.deleteMany({ 'migration.name': MIGRATION }, { session })
      stats.factorsDeleted = del.deletedCount
    }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } })
  } finally {
    await session.endSession()
  }
  return stats
}

function printPlan(file, r) {
  console.log(`Task 02 plan (read-only) — ${r.target}`)
  console.log(`database unchanged by the plan: ${r.databaseUnchanged ? 'yes' : 'NO'}`)
  if (!r.changes.length) console.log('nothing to change: every factor already uses its final version')
  for (const c of r.changes) console.log(`factor ${c.key}: ${c.from.map((v) => `${v.version} = ${v.value}`).join(', ') || '(none active)'} → ${c.to.version} = ${c.to.value}`)
  console.log(`activities to recalculate: ${r.totals.activities} (${r.totals.changedResults} results change), total ${r.totals.oldKg} → ${r.totals.newKg} kg`)
  for (const m of r.perMonth) console.log(`  user ${m.user} ${m.month}: total ${m.oldTotalKg} → ${m.newTotalKg} kg (transport ${m.oldByCategory.transport} → ${m.newByCategory.transport})`)
  console.log(`problems: ${r.problems.length}`)
  for (const p of r.problems) console.log('  PROBLEM:', p)
  console.log(`report: ${file}`)
}

if (process.argv[1] && import.meta.url.toLowerCase() === pathToFileURL(path.resolve(process.argv[1])).href.toLowerCase()) {
  const arg = (name) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : undefined }
  const mode = process.argv[2]
  const confirmAtlas = process.argv.includes('--confirm-atlas')
  try {
    if (mode === 'plan') {
      const { file, report } = await runPlan({ outRoot: arg('--out') || DEFAULT_BACKUP_ROOT })
      printPlan(file, report)
      if (report.problems.length || !report.databaseUnchanged) process.exitCode = 1
    } else if (mode === 'apply') {
      if (!arg('--backup') || !arg('--plan')) throw new Error('apply needs --backup <folder> and --plan <file>')
      console.log('applied:', await applyMigration({ backupDir: arg('--backup'), planFile: arg('--plan'), confirmAtlas }))
    } else if (mode === 'verify') {
      if (!arg('--plan')) throw new Error('verify needs --plan <file>')
      const res = await verifyMigration({ planFile: arg('--plan') })
      for (const r of res) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.check}`)
      const failed = res.filter((r) => !r.ok).length
      console.log(failed ? `${failed} check(s) FAILED` : `all ${res.length} checks passed`)
      if (failed) process.exitCode = 1
    } else if (mode === 'rollback') {
      if (!arg('--plan')) throw new Error('rollback needs --plan <file>')
      console.log('rolled back:', await rollbackMigration({ planFile: arg('--plan'), confirmAtlas }))
    } else {
      console.log('Usage: node scripts/task02/migrateFactors.js plan|apply|verify|rollback … (see the top of this file)')
      process.exitCode = 1
    }
  } catch (err) {
    console.error('Task 02 migration:', err.message?.startsWith('Refusing') || err.message?.includes('Nothing was written') || err.message?.includes('refused') ? err.message : safeDbError(err))
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}
