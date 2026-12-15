/*
 * MongoDB connection doctor:  npm run check:db
 * Checks how MONGODB_URI in backend/.env is written and then tries to connect.
 * It prints only yes/no findings and error types — never the URI, user name or password.
 */
import dotenv from 'dotenv'
import fs from 'node:fs'
import mongoose from 'mongoose'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const envPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env')
const ok = (b) => (b ? 'OK  ' : 'FIX ')
const findings = []
const report = (good, text) => { findings.push(good); console.log(`${ok(good)} ${text}`) }

console.log('coTrack AI — MongoDB connection check (no secrets are printed)\n')

if (!fs.existsSync(envPath)) {
  report(false, 'backend/.env exists')
  process.exit(1)
}
report(true, 'backend/.env exists')

const raw = fs.readFileSync(envPath, 'utf8')
report(!raw.startsWith('﻿'), 'file has no BOM at the start (save as UTF-8 without BOM)')
const lines = raw.split(/\r?\n/).filter((l) => /^\s*MONGODB_URI\s*=/.test(l))
report(lines.length === 1, `MONGODB_URI is defined exactly once (found ${lines.length})`)
if (process.env.MONGODB_URI) report(false, 'no MONGODB_URI is set in the Windows/terminal environment (it would override backend/.env)')

const rawValue = (lines[0] || '').replace(/^\s*MONGODB_URI\s*=\s*/, '')
const parsed = dotenv.parse(raw).MONGODB_URI || ''
const quoted = /^["'].*["']\s*$/.test(rawValue)
report(!rawValue.includes('#') || quoted, 'no unquoted "#" (dotenv treats "#" as a comment and cuts the value) — wrap the value in double quotes if your password has "#"')
report(parsed.length > 0, 'value is not empty after parsing')
report(!/\s/.test(parsed), 'no spaces inside the connection string')
report(!/[<>]/.test(parsed), 'no <placeholder> brackets left (replace <db_password> etc. with real values)')
report(/^mongodb(\+srv)?:\/\//.test(parsed), 'starts with mongodb+srv:// or mongodb://')

const m = parsed.match(/^mongodb(?:\+srv)?:\/\/([^@/]*)@([^/?]+)/)
report(!!m, 'has the form mongodb+srv://USER:PASSWORD@HOST/…')
if (m) {
  const creds = m[1]
  const extraAt = (parsed.match(/@/g) || []).length > 1
  report(!extraAt, 'only one "@" (an "@" inside the password must be written as %40)')
  const [user = '', ...rest] = creds.split(':')
  const pass = rest.join(':')
  report(user.length > 0, 'user name present')
  report(pass.length > 0, 'password present')
  report(rest.length <= 1, 'no unencoded ":" in the password (write it as %3A)')
  report(!/[/?#[\]]/.test(pass), 'no unencoded / ? # [ ] in the password (encode them: %2F %3F %23 %5B %5D)')
  report(!/%(?![0-9A-Fa-f]{2})/.test(pass), 'every "%" in the password is part of a valid %XX code (a literal % is %25)')
}

console.log('\nConnecting to Atlas (database: coTrackAI)…')
try {
  await mongoose.connect(parsed, { dbName: 'coTrackAI', serverSelectionTimeoutMS: 15000 })
  const cols = (await mongoose.connection.db.listCollections().toArray()).map((c) => c.name)
  report(true, `connected to "${mongoose.connection.db.databaseName}" — ${cols.length} collection(s)`)
  await mongoose.disconnect()
  console.log('\nAll good — start the API with: npm run dev')
} catch (err) {
  const msg = `${err.codeName || ''} ${err.message || ''}`
  report(false, `connection failed: ${err.codeName || err.name}`)
  if (/bad auth|authentication failed/i.test(msg)) {
    console.log(`
Atlas received the connection but rejected the USER NAME or PASSWORD:
  • Use the user from Atlas → Security → Database Access (not your Atlas website login).
  • Make sure that user belongs to the same Atlas project as this cluster.
  • Easiest fix: Database Access → Edit user → Edit Password → set a new password using
    only letters and numbers → Update User, wait ~1 minute, paste it into backend/.env.`)
  } else if (/whitelist|ServerSelection|timed out/i.test(msg)) {
    console.log('\nCould not reach the cluster: check Atlas → Network Access allows your current IP.')
  } else if (/ENOTFOUND|querySrv/i.test(msg)) {
    console.log('\nThe cluster host could not be found: copy the connection string again from Atlas → Connect → Drivers.')
  }
  process.exitCode = 1
}
