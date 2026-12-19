/*
 * Round 2 — BACKUP (read-only on the database).
 *
 *   node scripts/round2/backup.js [--out <folder>]
 *
 * Exports the four collections that Round 2 could touch, with exact types (ObjectId, Date, numbers) as
 * canonical Extended JSON, plus each collection's indexes and options, into a NEW timestamped folder:
 *   default: D:\All Software\coTrackAI-backups\<timestamp>\
 * Writes manifest.json with document counts and SHA-256 checksums, then re-reads every file to verify it.
 *
 * Safety
 *   - Only reads from the database (find, listIndexes, listCollections, buildInfo). It never writes to it.
 *   - The users collection is NOT exported (password hashes stay in Atlas; Round 2 never touches users).
 *   - Never prints the connection string, user data, e-mails or document contents — only counts and paths.
 *   - Refuses to write into a folder that already exists.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import mongoose from 'mongoose'
import { connectDb, safeDbError } from '../../src/config/db.js'

export const BACKUP_COLLECTIONS = ['emission_factors', 'emission_records', 'carbon_summaries', 'activities']
export const DEFAULT_BACKUP_ROOT = 'D:\\All Software\\coTrackAI-backups'

const { EJSON } = mongoose.mongo.BSON
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex')
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-')

export function targetLabel(conn) {
  const hosts = (conn.getClient().options?.hosts || []).map((h) => String(h.host || h))
  const local = hosts.length > 0 && hosts.every((h) => /^(localhost|127\.0\.0\.1|\[?::1\]?)$/.test(h))
  return local ? 'LOCAL test database' : 'MongoDB Atlas (from backend/.env)'
}

export async function runBackup({ outRoot = DEFAULT_BACKUP_ROOT } = {}) {
  const conn = await connectDb()
  const db = conn.db
  const info = await db.admin().command({ buildInfo: 1 })
  const existing = new Map((await db.listCollections().toArray()).map((c) => [c.name, c]))
  const missing = BACKUP_COLLECTIONS.filter((n) => !existing.has(n))
  if (missing.length) throw new Error(`Collection(s) ${missing.join(', ')} do not exist — aborting (no files written, nothing changed in the database).`)

  const outDir = path.join(outRoot, stamp())
  if (fs.existsSync(outDir)) throw new Error(`Refusing to overwrite existing folder: ${outDir}`)
  fs.mkdirSync(outDir, { recursive: true })
  const manifest = {
    purpose: 'coTrack AI Round 2 backup (before emission factor v2 migration)',
    createdAt: new Date().toISOString(),
    database: db.databaseName,
    target: targetLabel(conn),
    serverVersion: info.version,
    format: 'Canonical Extended JSON array, one file per collection',
    collections: {},
  }

  for (const name of BACKUP_COLLECTIONS) {
    const docs = await db.collection(name).find({}).sort({ _id: 1 }).toArray()
    const text = EJSON.stringify(docs, { relaxed: false })
    const file = `${name}.ejson`
    fs.writeFileSync(path.join(outDir, file), text, { flag: 'wx' })
    manifest.collections[name] = {
      file,
      count: docs.length,
      bytes: Buffer.byteLength(text),
      sha256: sha256(text),
      indexes: await db.collection(name).indexes(),
      options: existing.get(name).options || {},
    }
  }
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), { flag: 'wx' })

  // Verify: re-read each file, check checksum, parse it and compare the count with the live collection.
  const checks = []
  for (const name of BACKUP_COLLECTIONS) {
    const m = manifest.collections[name]
    const text = fs.readFileSync(path.join(outDir, m.file), 'utf8')
    const parsed = EJSON.parse(text, { relaxed: false })
    const live = await db.collection(name).countDocuments({})
    checks.push({
      collection: name,
      count: m.count,
      checksumOk: sha256(text) === m.sha256,
      parsedOk: Array.isArray(parsed) && parsed.length === m.count,
      liveCountNow: live,
      unchangedSinceExport: live === m.count,
    })
  }
  return { outDir, manifest, checks }
}

if (process.argv[1] && import.meta.url.toLowerCase() === pathToFileURL(path.resolve(process.argv[1])).href.toLowerCase()) {
  const i = process.argv.indexOf('--out')
  const outRoot = i > -1 ? process.argv[i + 1] : DEFAULT_BACKUP_ROOT
  try {
    const { outDir, manifest, checks } = await runBackup({ outRoot })
    console.log(`Backup of "${manifest.database}" on ${manifest.target} (MongoDB ${manifest.serverVersion})`)
    console.log(`Folder: ${outDir}`)
    for (const c of checks) {
      console.log(`  ${c.collection.padEnd(18)} ${String(c.count).padStart(6)} docs  checksum ${c.checksumOk ? 'OK' : 'FAIL'}  parse ${c.parsedOk ? 'OK' : 'FAIL'}  live count now ${c.liveCountNow}${c.unchangedSinceExport ? '' : '  (CHANGED during backup — run again)'}`)
    }
    const ok = checks.every((c) => c.checksumOk && c.parsedOk && c.unchangedSinceExport)
    console.log(ok ? 'BACKUP VERIFIED' : 'BACKUP NOT VERIFIED')
    if (!ok) process.exitCode = 1
  } catch (err) {
    console.error('backup failed —', safeDbError(err))
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}
