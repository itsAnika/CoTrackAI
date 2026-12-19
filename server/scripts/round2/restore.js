/*
 * Round 2 — RESTORE a backup made by backup.js into a LOCAL test database (for verifying backups).
 *
 *   RESTORE_TARGET_URI=mongodb://127.0.0.1:<port>/ node scripts/round2/restore.js <backupFolder> [--db <name>]
 *
 * Safety
 *   - LOCAL ONLY: refuses any target that is not localhost / 127.0.0.1 / ::1, and never reads backend/.env.
 *     (Restoring into Atlas is a separate rollback step that needs its own approval.)
 *   - Verifies every file's SHA-256 against manifest.json before touching the target.
 *   - Refuses to write into a collection that already has documents (never overwrites or deletes).
 *   - After restoring, re-exports each collection and checks it is byte-identical to the backup file.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import mongoose from 'mongoose'

const { MongoClient, BSON } = mongoose.mongo
const { EJSON } = BSON
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex')

export function assertLocalUri(uri) {
  if (!uri) throw new Error('Set RESTORE_TARGET_URI to a LOCAL MongoDB (e.g. mongodb://127.0.0.1:27017/).')
  if (!/^mongodb:\/\//.test(uri)) throw new Error('Refusing: restore target must be a local mongodb:// URI (mongodb+srv is never local).')
  const hostPart = uri.replace(/^mongodb:\/\//, '').replace(/^[^@/]*@/, '').split(/[/?]/)[0]
  const hosts = hostPart.split(',').map((h) => h.replace(/:\d+$/, ''))
  if (!hosts.every((h) => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(h))) throw new Error('Refusing: restore target is not a local database.')
}

export async function restoreBackup(folder, { uri = process.env.RESTORE_TARGET_URI, dbName = 'coTrackAI' } = {}) {
  assertLocalUri(uri)
  const manifest = JSON.parse(fs.readFileSync(path.join(folder, 'manifest.json'), 'utf8'))

  // 1. Verify all files before touching the target.
  const files = {}
  for (const [name, m] of Object.entries(manifest.collections)) {
    const text = fs.readFileSync(path.join(folder, m.file), 'utf8')
    if (sha256(text) !== m.sha256) throw new Error(`Checksum mismatch for ${m.file} — backup is damaged; nothing restored.`)
    files[name] = text
  }

  const client = await MongoClient.connect(uri)
  const results = []
  try {
    const db = client.db(dbName)
    const existing = new Set((await db.listCollections().toArray()).map((c) => c.name))
    for (const name of Object.keys(manifest.collections)) {
      if (existing.has(name) && (await db.collection(name).countDocuments({})) > 0) {
        throw new Error(`Refusing: target collection ${dbName}.${name} is not empty.`)
      }
    }
    // 2. Restore: collection options, indexes, documents (exact types and _ids).
    for (const [name, m] of Object.entries(manifest.collections)) {
      if (!existing.has(name)) await db.createCollection(name, m.options || {})
      const indexes = (m.indexes || []).filter((ix) => ix.name !== '_id_')
      for (const ix of indexes) {
        const { key, name: ixName, v, ns, ...opts } = ix
        await db.collection(name).createIndex(key, { name: ixName, ...opts })
      }
      const docs = EJSON.parse(files[name], { relaxed: false })
      if (docs.length) await db.collection(name).insertMany(docs, { ordered: true })
    }
    // 3. Verify: re-export each collection the same way backup.js does and compare byte-for-byte.
    for (const [name, m] of Object.entries(manifest.collections)) {
      const docs = await db.collection(name).find({}).sort({ _id: 1 }).toArray()
      const text = EJSON.stringify(docs, { relaxed: false })
      const ixNames = (await db.collection(name).indexes()).map((i) => i.name).sort()
      const wantIx = (m.indexes || []).map((i) => i.name).sort()
      results.push({
        collection: name,
        count: docs.length,
        countOk: docs.length === m.count,
        identical: sha256(text) === m.sha256,
        indexesOk: JSON.stringify(ixNames) === JSON.stringify(wantIx),
      })
    }
  } finally {
    await client.close()
  }
  return results
}

if (process.argv[1] && import.meta.url.toLowerCase() === pathToFileURL(path.resolve(process.argv[1])).href.toLowerCase()) {
  const folder = process.argv[2]
  const i = process.argv.indexOf('--db')
  const dbName = i > -1 ? process.argv[i + 1] : 'coTrackAI'
  try {
    if (!folder) throw new Error('Usage: node scripts/round2/restore.js <backupFolder> [--db <name>]')
    const results = await restoreBackup(folder, { dbName })
    for (const r of results) console.log(`  ${r.collection.padEnd(18)} ${String(r.count).padStart(6)} docs  count ${r.countOk ? 'OK' : 'FAIL'}  identical ${r.identical ? 'OK' : 'FAIL'}  indexes ${r.indexesOk ? 'OK' : 'FAIL'}`)
    const ok = results.every((r) => r.countOk && r.identical && r.indexesOk)
    console.log(ok ? 'RESTORE VERIFIED' : 'RESTORE NOT VERIFIED')
    if (!ok) process.exitCode = 1
  } catch (err) {
    console.error('restore failed —', err.message)
    process.exitCode = 1
  }
}
