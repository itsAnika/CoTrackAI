/*
 * Round 2 — VERIFY (read-only).
 *
 *   node scripts/round2/verify.js after-migration --backup <backupFolder> --dry-run <dryrun.json>
 *   node scripts/round2/verify.js matches-backup  --backup <backupFolder>
 *
 * after-migration  Compares every document with the backup and the dry-run prediction:
 *                  counts, v1-draft kept (values unchanged, inactive), 13 v2 factors exactly as in factorsV2.js,
 *                  one active factor per activity (v2), every activity / record recalculated exactly as predicted
 *                  with the same activityId + userId, previous values kept, summaries consistent and as projected,
 *                  and nothing else in any document changed.
 * matches-backup   Database content is byte-identical to the backup (used after a rollback).
 *
 * Only reads. Prints check results and counts — no secrets, e-mails or ids.
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import mongoose from 'mongoose'
import { connectDb, safeDbError } from '../../src/config/db.js'
import { round } from '../../src/services/calculation.js'
import { FACTORS_V2 } from '../../src/data/factorsV2.js'
import { BACKUP_COLLECTIONS, targetLabel } from './backup.js'
import { buildSummaries, contentHashes } from './dryRun.js'
import { MIGRATION } from './migrate.js'

const { EJSON } = mongoose.mongo.BSON
const str = (x) => (x == null ? null : String(x))
const canon = (x) => EJSON.stringify(x, { relaxed: false })
const without = (doc, fields) => { const c = { ...doc }; for (const f of fields) delete c[f]; return c }
const same = (a, b) => canon(a) === canon(b)

function loadBackup(backupDir) {
  const manifest = JSON.parse(fs.readFileSync(path.join(backupDir, 'manifest.json'), 'utf8'))
  const docs = {}
  for (const [name, m] of Object.entries(manifest.collections)) {
    // relaxed parse → plain JS numbers, the same representation the driver returns when reading.
    docs[name] = new Map(EJSON.parse(fs.readFileSync(path.join(backupDir, m.file), 'utf8'), { relaxed: true }).map((d) => [str(d._id), d]))
  }
  return { manifest, docs }
}

export async function verifyAfterMigration({ backupDir, dryRunFile }) {
  const conn = await connectDb()
  const db = conn.db
  const { docs: bk } = loadBackup(backupDir)
  const dry = JSON.parse(fs.readFileSync(dryRunFile, 'utf8'))
  const checks = []
  const check = (ok, text) => checks.push({ ok: !!ok, text })

  const [factors, acts, recs, sums] = await Promise.all(['emission_factors', 'activities', 'emission_records', 'carbon_summaries'].map((n) => db.collection(n).find({}).toArray()))

  // Counts
  check(acts.length === bk.activities.size, `activities count unchanged (${acts.length})`)
  check(recs.length === bk.emission_records.size, `emission_records count unchanged (${recs.length})`)
  check(sums.length === bk.carbon_summaries.size, `carbon_summaries count unchanged (${sums.length})`)
  check(factors.length === bk.emission_factors.size + FACTORS_V2.length, `emission_factors = ${bk.emission_factors.size} kept + ${FACTORS_V2.length} v2 (${factors.length})`)

  // v1-draft kept, inactive, otherwise unchanged
  const v1Changed = []
  for (const [k, old] of bk.emission_factors) {
    const cur = factors.find((f) => str(f._id) === k)
    if (!cur) { v1Changed.push('missing'); continue }
    const extra = ['isActive', 'updatedAt', 'supersededBy', 'deactivatedAt', 'round2Previous']
    if (!same(without(cur, extra), without(old, ['isActive', 'updatedAt']))) v1Changed.push(old.key + ' changed')
    if (cur.isActive !== false || cur.supersededBy !== 'v2') v1Changed.push(old.key + ' not deactivated')
    if (cur.round2Previous?.isActive !== old.isActive || cur.round2Previous?.updatedAt?.getTime() !== old.updatedAt?.getTime()) v1Changed.push(old.key + ' previous state not saved')
  }
  check(v1Changed.length === 0, `all ${bk.emission_factors.size} v1-draft factors kept with unchanged values, deactivated, previous state saved${v1Changed.length ? ' — ' + v1Changed.join(', ') : ''}`)

  // v2 exactly as defined
  const v2 = factors.filter((f) => f.version === 'v2')
  const v2Bad = FACTORS_V2.filter((def) => {
    const cur = v2.find((f) => f.key === def.key)
    return !cur || !same(without(cur, ['_id', 'isActive', 'migration', 'createdAt', 'updatedAt']), def) || cur.isActive !== true || cur.migration?.name !== MIGRATION
  })
  check(v2.length === FACTORS_V2.length && v2Bad.length === 0, `13 v2 factors present, active, identical to factorsV2.js (values + metadata)${v2Bad.length ? ' — bad: ' + v2Bad.map((f) => f.key).join(', ') : ''}`)
  const provisional = v2.filter((f) => f.status === 'provisional').map((f) => f.activity).sort().join(',')
  const unsourced = v2.filter((f) => f.status === 'unsourced').map((f) => f.activity).join(',')
  check(provisional === 'beef,chicken,fish,veg' && unsourced === 'metro', `labels kept: provisional = ${provisional}; unsourced = ${unsourced}`)

  // Exactly one active factor per key (what getActiveFactor() will return), and it is v2
  const activeByKey = new Map()
  for (const f of factors.filter((x) => x.isActive)) activeByKey.set(f.key, [...(activeByKey.get(f.key) || []), f])
  check([...activeByKey.values()].every((l) => l.length === 1 && l[0].version === 'v2') && activeByKey.size === FACTORS_V2.length, 'exactly one active factor per activity type, all v2')

  // Activities and records
  const pred = new Map(dry.perActivity.map((r) => [r.activityId, r]))
  const v2ById = new Map(v2.map((f) => [str(f._id), f]))
  const actIssues = []
  for (const [k, old] of bk.activities) {
    const cur = acts.find((a) => str(a._id) === k)
    const p = pred.get(k)
    if (!cur || !p) { actIssues.push('missing activity'); continue }
    if (!same(without(cur, ['emissionKg', 'emissionFactorId', 'updatedAt', 'round2Previous']), without(old, ['emissionKg', 'emissionFactorId', 'updatedAt']))) actIssues.push('other activity fields changed')
    if (cur.emissionKg !== p.newKg) actIssues.push('activity emissionKg ≠ prediction')
    if (v2ById.get(str(cur.emissionFactorId))?.key !== `${cur.category}.${cur.type}`) actIssues.push('activity not linked to its v2 factor')
    if (cur.round2Previous?.emissionKg !== old.emissionKg || str(cur.round2Previous?.emissionFactorId) !== str(old.emissionFactorId)) actIssues.push('activity previous result not saved')
    const oldRec = [...bk.emission_records.values()].find((r) => str(r.activityId) === k)
    const rec = recs.find((r) => str(r.activityId) === k)
    if (!rec || !oldRec) { actIssues.push('missing record'); continue }
    if (str(rec.userId) !== str(cur.userId) || str(rec.userId) !== str(old.userId)) actIssues.push('record user changed')
    if (!same(without(rec, ['activityAmount', 'kgCO2e', 'factor', 'calculatedAt', 'updatedAt', 'calcHistory']), without(oldRec, ['activityAmount', 'kgCO2e', 'factor', 'calculatedAt', 'updatedAt']))) actIssues.push('other record fields changed')
    if (rec.kgCO2e !== p.newKg || rec.activityAmount !== p.amount || rec.activityAmount !== oldRec.activityAmount) actIssues.push('record values ≠ prediction')
    const f2 = v2ById.get(str(cur.emissionFactorId))
    if (!f2 || !same(rec.factor, { key: f2.key, value: f2.value, unit: f2.unit, version: 'v2' })) actIssues.push('record factor snapshot wrong')
    const h = rec.calcHistory
    if (!Array.isArray(h) || h.length !== 1 || h[0].kgCO2e !== oldRec.kgCO2e || !same(h[0].factor, oldRec.factor) || h[0].activityAmount !== oldRec.activityAmount) actIssues.push('record history wrong')
  }
  check(actIssues.length === 0, `all ${bk.activities.size} activities + records recalculated exactly as predicted, same user, other fields untouched, previous values kept${actIssues.length ? ' — ' + [...new Set(actIssues)].join('; ') : ''}`)

  // Summaries: consistent with records and equal to the dry-run projection
  const fromRecs = buildSummaries(recs.map((r) => ({ userId: r.userId, date: r.date, category: r.category, kgCO2e: r.kgCO2e })), 'kgCO2e')
  const sumIssues = []
  for (const s of sums) {
    const p = fromRecs.get(`${s.userId}|${s.periodKey}`)
    const old = bk.carbon_summaries.get(str(s._id))
    if (!p || !old) { sumIssues.push('unexpected summary'); continue }
    if (s.totalKg !== p.totalKg || !same(s.byCategory, p.byCategory) || s.activityCount !== p.count) sumIssues.push('summary ≠ records')
    if (!same(without(s, ['totalKg', 'byCategory', 'activityCount', 'updatedAt', 'round2Previous']), without(old, ['totalKg', 'byCategory', 'activityCount', 'updatedAt']))) sumIssues.push('other summary fields changed')
    if (s.round2Previous?.totalKg !== old.totalKg || !same(s.round2Previous?.byCategory, old.byCategory)) sumIssues.push('summary previous not saved')
  }
  const projTotal = round(dry.projectedSummaries.reduce((t, x) => t + x.totalKg, 0), 4)
  const curTotal = round(sums.reduce((t, x) => t + x.totalKg, 0), 4)
  check(sumIssues.length === 0 && fromRecs.size === sums.length, `all ${sums.length} monthly summaries match their records${sumIssues.length ? ' — ' + [...new Set(sumIssues)].join('; ') : ''}`)
  check(projTotal === curTotal, `monthly totals equal the dry-run projection (${curTotal} kg)`)

  return { target: targetLabel(conn), checks, ok: checks.every((c) => c.ok) }
}

export async function verifyMatchesBackup({ backupDir }) {
  const conn = await connectDb()
  const manifest = JSON.parse(fs.readFileSync(path.join(backupDir, 'manifest.json'), 'utf8'))
  const now = await contentHashes(conn.db)
  const checks = BACKUP_COLLECTIONS.map((n) => ({
    ok: now[n].sha256 === manifest.collections[n].sha256 && now[n].count === manifest.collections[n].count,
    text: `${n}: ${now[n].count} docs, byte-identical to backup`,
  }))
  return { target: targetLabel(conn), checks, ok: checks.every((c) => c.ok) }
}

if (process.argv[1] && import.meta.url.toLowerCase() === pathToFileURL(path.resolve(process.argv[1])).href.toLowerCase()) {
  const arg = (name) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : undefined }
  const mode = process.argv[2]
  try {
    let r
    if (mode === 'after-migration') r = await verifyAfterMigration({ backupDir: arg('--backup'), dryRunFile: arg('--dry-run') })
    else if (mode === 'matches-backup') r = await verifyMatchesBackup({ backupDir: arg('--backup') })
    else throw new Error('Usage: verify.js after-migration|matches-backup --backup <folder> [--dry-run <file>]')
    console.log(`VERIFY (${mode}) on ${r.target}`)
    for (const c of r.checks) console.log(`  ${c.ok ? 'PASS' : 'FAIL'}  ${c.text}`)
    console.log(r.ok ? 'VERIFIED' : 'NOT VERIFIED')
    if (!r.ok) process.exitCode = 1
  } catch (err) {
    console.error('verify failed —', safeDbError(err))
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}
