/*
 * Round 2 — DRY RUN (read-only): v1 self-check + projected v2 recalculation.
 *
 *   node scripts/round2/dryRun.js [--out <folder>]
 *
 * 1. Self-check: recomputes every stored result with the CURRENT (v1) factors using the app's own
 *    activityAmount() and round() from src/services/calculation.js, and compares it with what is stored in
 *    activities.emissionKg, emission_records and carbon_summaries. Any difference is reported.
 * 2. Projection: recomputes every activity with the proposed v2 factors (src/data/factorsV2.js) IN MEMORY,
 *    and projects the monthly summaries the same way services/summary.js builds them.
 * 3. Proves nothing changed: content hashes of the four collections are taken at the start and at the end.
 *
 * Safety
 *   - Only reads (find, countDocuments, listCollections). There is no write call anywhere in this file.
 *   - Users are shown as "user #1, #2 …" — no e-mails, names or ids are printed.
 *   - The JSON report (for later exact verification of the migration) is written outside the project:
 *     default D:\All Software\coTrackAI-backups\dryrun-<timestamp>.json
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import mongoose from 'mongoose'
import { connectDb, safeDbError } from '../../src/config/db.js'
import { activityAmount, round } from '../../src/services/calculation.js'
import { monthKey } from '../../src/services/summary.js'
import { EXPECTED_V2_VALUES, FACTORS_V2 } from '../../src/data/factorsV2.js'
import { BACKUP_COLLECTIONS, DEFAULT_BACKUP_ROOT, targetLabel } from './backup.js'

const { EJSON } = mongoose.mongo.BSON
const CATS = ['transport', 'electricity', 'food']
const id = (x) => (x == null ? null : String(x))
const sameDay = (a, b) => a instanceof Date && b instanceof Date && a.getTime() === b.getTime()

export async function contentHashes(db) {
  const out = {}
  for (const name of BACKUP_COLLECTIONS) {
    const docs = await db.collection(name).find({}).sort({ _id: 1 }).toArray()
    out[name] = { count: docs.length, sha256: crypto.createHash('sha256').update(EJSON.stringify(docs, { relaxed: false })).digest('hex') }
  }
  return out
}

/* Same arithmetic as services/summary.js recomputeMonth (per user + month). */
export function buildSummaries(rows, kgField) {
  const map = new Map()
  for (const r of rows) {
    const k = `${r.userId}|${monthKey(r.date)}`
    if (!map.has(k)) map.set(k, { userId: r.userId, periodKey: monthKey(r.date), sums: { transport: 0, electricity: 0, food: 0 }, count: 0 })
    const s = map.get(k)
    s.sums[r.category] += r[kgField]
    s.count += 1
  }
  for (const s of map.values()) {
    s.byCategory = Object.fromEntries(CATS.map((c) => [c, round(s.sums[c], 4)]))
    s.totalKg = round(s.byCategory.transport + s.byCategory.electricity + s.byCategory.food, 4)
    delete s.sums
  }
  return map
}

export function validateV2Dataset(existingFactors) {
  const problems = []
  const keys = FACTORS_V2.map((f) => f.key)
  if (new Set(keys).size !== keys.length) problems.push('v2 dataset has duplicate keys')
  for (const [k, v] of Object.entries(EXPECTED_V2_VALUES)) {
    const f = FACTORS_V2.find((x) => x.key === k)
    if (!f) problems.push(`v2 dataset is missing ${k}`)
    else if (f.value !== v) problems.push(`v2 value for ${k} is ${f.value}, expected ${v}`)
  }
  for (const f of FACTORS_V2) {
    for (const field of ['key', 'category', 'activity', 'unit', 'country', 'year', 'source', 'scope', 'status', 'gasBasis', 'unitBasis', 'methodology', 'version']) {
      if (f[field] == null || f[field] === '') problems.push(`${f.key}: missing ${field}`)
    }
    if (!(typeof f.value === 'number' && f.value >= 0)) problems.push(`${f.key}: invalid value`)
    if (f.status !== 'verified' && !/PROVISIONAL|UNSOURCED/.test(f.source)) problems.push(`${f.key}: ${f.status} factor is not labelled in its source text`)
    if (f.gasBasis === 'CO2' && !/CH4\/N2O excluded/.test(f.source)) problems.push(`${f.key}: CO2-only factor does not say CH4/N2O are excluded`)
    if (existingFactors.some((e) => e.key === f.key && e.version === f.version)) problems.push(`${f.key}: a ${f.version} factor already exists in the database`)
  }
  for (const e of existingFactors.filter((x) => x.version === 'v1-draft')) {
    if (!FACTORS_V2.some((f) => f.key === e.key)) problems.push(`v1-draft factor ${e.key} has no v2 replacement`)
  }
  return problems
}

export async function runDryRun() {
  const conn = await connectDb()
  const db = conn.db
  const before = await contentHashes(db)

  const [factors, activities, records, summaries] = await Promise.all([
    db.collection('emission_factors').find({}).toArray(),
    db.collection('activities').find({}).sort({ date: 1, createdAt: 1 }).toArray(),
    db.collection('emission_records').find({}).toArray(),
    db.collection('carbon_summaries').find({}).toArray(),
  ])

  const factorById = new Map(factors.map((f) => [id(f._id), f]))
  const active = new Map()
  for (const f of [...factors].filter((x) => x.isActive).sort((a, b) => (b.updatedAt?.getTime() || 0) - (a.updatedAt?.getTime() || 0))) {
    const k = `${f.category}.${f.activity}`
    if (!active.has(k)) active.set(k, f)
  }
  const v2ByKey = new Map(FACTORS_V2.map((f) => [f.key, f]))
  const recordByActivity = new Map(records.map((r) => [id(r.activityId), r]))
  const activityIds = new Set(activities.map((a) => id(a._id)))

  // Mask users in order of their first activity.
  const userMask = new Map()
  for (const a of activities) if (!userMask.has(id(a.userId))) userMask.set(id(a.userId), `user #${userMask.size + 1}`)
  for (const s of summaries) if (!userMask.has(id(s.userId))) userMask.set(id(s.userId), `user #${userMask.size + 1}`)
  const mask = (u) => userMask.get(id(u)) || 'unknown user'

  const selfCheck = { checked: 0, ok: 0, issues: [] }
  const errors = []
  const rows = []

  for (const a of activities) {
    const key = `${a.category}.${a.type}`
    const where = `${mask(a.userId)} · ${a.date.toISOString().slice(0, 10)} · ${key}`
    const amount = activityAmount(a)
    const used = factorById.get(id(a.emissionFactorId))
    const rec = recordByActivity.get(id(a._id))
    const issues = []
    selfCheck.checked += 1

    if (!used) issues.push('the factor this activity was calculated with is not in emission_factors')
    const expectedKg = used ? round(amount * used.value, 4) : null
    if (used && a.emissionKg !== expectedKg) issues.push(`activities.emissionKg ${a.emissionKg} ≠ recomputed ${expectedKg}`)
    if (used && active.get(key) && id(active.get(key)._id) !== id(used._id)) issues.push('calculated with a factor that is no longer the active one')
    if (!rec) issues.push('no emission_records document for this activity')
    else {
      if (id(rec.userId) !== id(a.userId)) issues.push('emission record belongs to a different user')
      if (rec.category !== a.category || rec.type !== a.type) issues.push('emission record category/type differs from the activity')
      if (!sameDay(rec.date, a.date)) issues.push('emission record date differs from the activity')
      if (rec.activityAmount !== round(amount, 4)) issues.push(`record activityAmount ${rec.activityAmount} ≠ recomputed ${round(amount, 4)}`)
      if (expectedKg != null && rec.kgCO2e !== expectedKg) issues.push(`record kgCO2e ${rec.kgCO2e} ≠ recomputed ${expectedKg}`)
      if (used && (rec.factor?.key !== used.key || rec.factor?.value !== used.value || rec.factor?.version !== used.version)) issues.push('record factor snapshot differs from the factor document')
    }
    if (issues.length) selfCheck.issues.push({ where, issues })
    else selfCheck.ok += 1

    const f2 = v2ByKey.get(key)
    if (!f2) { errors.push(`${where}: no v2 factor for ${key} (would fail with FACTOR_MISSING)`); continue }
    const oldKg = rec ? rec.kgCO2e : a.emissionKg
    const newKg = round(amount * f2.value, 4)
    rows.push({
      activityId: id(a._id), user: mask(a.userId), userId: a.userId, category: a.category, type: a.type, key, date: a.date,
      amount: round(amount, 4), oldFactor: used?.value ?? null, newFactor: f2.value, oldKg, newKg, kgCO2e: oldKg,
    })
  }
  for (const r of records) {
    if (!activityIds.has(id(r.activityId))) errors.push(`${mask(r.userId)}: emission record without an activity (orphan)`)
  }

  // Summaries: stored vs recomputed from current records; then projected with v2.
  const storedMap = new Map(summaries.filter((s) => s.period === 'month').map((s) => [`${s.userId}|${s.periodKey}`, s]))
  const currentMap = buildSummaries(records.map((r) => ({ userId: r.userId, date: r.date, category: r.category, kgCO2e: r.kgCO2e })), 'kgCO2e')
  const summaryCheck = { checked: 0, ok: 0, issues: [] }
  for (const [k, s] of currentMap) {
    summaryCheck.checked += 1
    const st = storedMap.get(k)
    const where = `${mask(s.userId)} · ${s.periodKey}`
    if (!st) { summaryCheck.issues.push({ where, issues: ['no carbon_summaries document for this month'] }); continue }
    const diffs = []
    if (st.totalKg !== s.totalKg) diffs.push(`totalKg ${st.totalKg} ≠ ${s.totalKg}`)
    for (const c of CATS) if ((st.byCategory?.[c] ?? 0) !== s.byCategory[c]) diffs.push(`${c} ${st.byCategory?.[c]} ≠ ${s.byCategory[c]}`)
    if (st.activityCount !== s.count) diffs.push(`activityCount ${st.activityCount} ≠ ${s.count}`)
    if (diffs.length) summaryCheck.issues.push({ where, issues: diffs })
    else summaryCheck.ok += 1
  }
  for (const [k, st] of storedMap) if (!currentMap.has(k)) summaryCheck.issues.push({ where: `${mask(st.userId)} · ${st.periodKey}`, issues: ['summary exists but the month has no emission records'] })

  const projected = buildSummaries(rows.map((r) => ({ ...r, kgCO2e: r.newKg })), 'kgCO2e')

  // Aggregations for the comparison report.
  const agg = (keyFn) => {
    const m = new Map()
    for (const r of rows) {
      const k = keyFn(r)
      if (!m.has(k)) m.set(k, { key: k, records: 0, changed: 0, oldKg: 0, newKg: 0 })
      const x = m.get(k)
      x.records += 1
      if (r.oldKg !== r.newKg) x.changed += 1
      x.oldKg += r.oldKg
      x.newKg += r.newKg
    }
    return [...m.values()].map((x) => ({ ...x, oldKg: round(x.oldKg, 4), newKg: round(x.newKg, 4), deltaKg: round(x.newKg - x.oldKg, 4) })).sort((a, b) => a.key.localeCompare(b.key))
  }

  const after = await contentHashes(db)
  const unchanged = BACKUP_COLLECTIONS.every((n) => before[n].sha256 === after[n].sha256)

  return {
    generatedAt: new Date().toISOString(),
    database: db.databaseName,
    target: targetLabel(conn),
    counts: { factors: factors.length, activeFactors: factors.filter((f) => f.isActive).length, activities: activities.length, emissionRecords: records.length, carbonSummaries: summaries.length, users: userMask.size },
    v2DatasetProblems: validateV2Dataset(factors),
    selfCheck,
    summaryCheck,
    errors,
    totals: agg(() => 'all'),
    byCategory: agg((r) => r.category),
    byFactor: agg((r) => r.key),
    byMonth: agg((r) => monthKey(r.date)),
    byUser: agg((r) => r.user),
    factorChanges: FACTORS_V2.map((f) => ({ key: f.key, v1: active.get(f.key)?.value ?? null, v2: f.value, status: f.status, scope: f.scope, gasBasis: f.gasBasis })),
    projectedSummaries: [...projected.values()].map((s) => ({ user: mask(s.userId), periodKey: s.periodKey, totalKg: s.totalKg, byCategory: s.byCategory, activityCount: s.count })),
    perActivity: rows.map(({ userId, kgCO2e, ...r }) => ({ ...r, date: r.date.toISOString().slice(0, 10) })),
    databaseUnchanged: unchanged,
    hashesBefore: before,
    hashesAfter: after,
  }
}

function printReport(r) {
  const n = (x) => (x == null ? '—' : String(x))
  const pct = (o, nw) => (o === 0 ? (nw === 0 ? '0%' : 'n/a') : `${(((nw - o) / o) * 100).toFixed(1)}%`)
  const table = (title, list) => {
    console.log(`\n${title}`)
    console.log('  ' + 'group'.padEnd(20) + 'records'.padStart(8) + 'changed'.padStart(9) + 'old kg'.padStart(12) + 'new kg'.padStart(12) + 'change'.padStart(12) + '%'.padStart(9))
    for (const x of list) console.log('  ' + x.key.padEnd(20) + String(x.records).padStart(8) + String(x.changed).padStart(9) + x.oldKg.toFixed(4).padStart(12) + x.newKg.toFixed(4).padStart(12) + x.deltaKg.toFixed(4).padStart(12) + pct(x.oldKg, x.newKg).padStart(9))
  }
  console.log(`DRY RUN (read-only) — "${r.database}" on ${r.target}`)
  console.log(`Counts: ${JSON.stringify(r.counts)}`)
  console.log(`\nv2 dataset validation: ${r.v2DatasetProblems.length ? 'PROBLEMS' : 'OK'}`)
  for (const p of r.v2DatasetProblems) console.log('  - ' + p)
  console.log(`\nSelf-check (v1 reproduces stored results): ${r.selfCheck.ok}/${r.selfCheck.checked} activities exact`)
  for (const i of r.selfCheck.issues) console.log(`  - ${i.where}: ${i.issues.join('; ')}`)
  console.log(`Summary check (stored monthly summaries vs records): ${r.summaryCheck.ok}/${r.summaryCheck.checked} months exact`)
  for (const i of r.summaryCheck.issues) console.log(`  - ${i.where}: ${i.issues.join('; ')}`)
  console.log(`\nErrors: ${r.errors.length}`)
  for (const e of r.errors) console.log('  - ' + e)
  console.log('\nFactor changes (v1 active → v2)')
  for (const f of r.factorChanges) console.log(`  ${f.key.padEnd(20)} ${n(f.v1).padStart(8)} → ${String(f.v2).padEnd(9)} ${f.status.padEnd(12)} ${f.scope.padEnd(15)} ${f.gasBasis}`)
  table('Totals', r.totals)
  table('By category', r.byCategory)
  table('By factor', r.byFactor)
  table('By month', r.byMonth)
  table('By user (masked)', r.byUser)
  console.log('\nProjected monthly summaries after migration')
  for (const s of r.projectedSummaries) console.log(`  ${s.user.padEnd(9)} ${s.periodKey}  total ${s.totalKg.toFixed(4)}  transport ${s.byCategory.transport.toFixed(4)}  electricity ${s.byCategory.electricity.toFixed(4)}  food ${s.byCategory.food.toFixed(4)}  (${s.activityCount} activities)`)
  console.log(`\nDatabase unchanged by the dry run: ${r.databaseUnchanged ? 'YES (content hashes identical before and after)' : 'NO — investigate'}`)
}

if (process.argv[1] && import.meta.url.toLowerCase() === pathToFileURL(path.resolve(process.argv[1])).href.toLowerCase()) {
  const i = process.argv.indexOf('--out')
  const outRoot = i > -1 ? process.argv[i + 1] : DEFAULT_BACKUP_ROOT
  try {
    const report = await runDryRun()
    printReport(report)
    fs.mkdirSync(outRoot, { recursive: true })
    const file = path.join(outRoot, `dryrun-${report.generatedAt.replace(/[:.]/g, '-')}.json`)
    fs.writeFileSync(file, JSON.stringify(report, null, 2), { flag: 'wx' })
    console.log(`Report saved: ${file}`)
    const clean = !report.v2DatasetProblems.length && !report.selfCheck.issues.length && !report.summaryCheck.issues.length && !report.errors.length && report.databaseUnchanged
    console.log(clean ? 'DRY RUN CLEAN' : 'DRY RUN FOUND ISSUES (see above)')
  } catch (err) {
    console.error('dry run failed —', safeDbError(err))
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}
