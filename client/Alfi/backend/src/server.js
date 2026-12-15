import mongoose from 'mongoose'
import { createApp } from './app.js'
import { connectDb, safeDbError } from './config/db.js'
import { env } from './config/env.js'
import { ensureFactorLibrary } from './services/factors.js'

const REQUIRED_COLLECTIONS = [
  'users', 'activities', 'monthly_goals', 'emission_factors', 'emission_records',
  'carbon_summaries', 'forecasts', 'anomalies', 'recommendations', 'simulation_runs',
]
const RETRY_MS = 15000

/* Plain-language hint for the most common Atlas connection failures (never prints the URI). */
function explain(err) {
  const msg = `${err?.codeName || ''} ${err?.message || ''}`
  if (/bad auth|authentication failed|AuthenticationFailed/i.test(msg)) {
    return 'Atlas rejected the username/password in MONGODB_URI (backend/.env). Use the Database Access user and URL-encode special characters in the password.'
  }
  if (/whitelist|IP address|ServerSelection/i.test(msg)) {
    return 'Could not reach the Atlas cluster. Check Atlas → Network Access allows this computer\'s IP, and that the cluster host in MONGODB_URI is correct.'
  }
  if (/ENOTFOUND|querySrv/i.test(msg)) return 'The cluster host in MONGODB_URI could not be resolved — check it is copied correctly.'
  return 'Check MONGODB_URI in backend/.env.'
}

async function onConnected() {
  const db = mongoose.connection.db
  const existing = new Set((await db.listCollections().toArray()).map((c) => c.name))
  const missing = REQUIRED_COLLECTIONS.filter((c) => !existing.has(c))
  console.log(`[db] connected to "${db.databaseName}" — ${REQUIRED_COLLECTIONS.length - missing.length}/10 collections found`)
  if (missing.length) console.warn('[db] missing collections (create them in Atlas):', missing.join(', '))

  // Ensure indexes this phase relies on (unique email, one emission record per activity, …).
  // createIndexes only adds missing indexes — it never drops indexes you created yourself.
  await Promise.all(Object.values(mongoose.models).map((m) => m.createIndexes().catch((e) => console.warn(`[db] index ${m.modelName}:`, e.message))))
  const added = await ensureFactorLibrary()
  if (added) console.log(`[db] emission_factors: added ${added} default factor(s)`)
}

async function connectWithRetry() {
  try {
    await connectDb()
    await onConnected()
  } catch (err) {
    console.error(`[db] connection failed — ${safeDbError(err)}`)
    console.error(`[db] ${explain(err)} Retrying in ${RETRY_MS / 1000}s… (API answers 503 DB_UNAVAILABLE meanwhile)`)
    await mongoose.disconnect().catch(() => {})
    setTimeout(connectWithRetry, RETRY_MS)
  }
}

// Start the HTTP server first so the app always gets a clear JSON answer, then connect to MongoDB.
createApp().listen(env.port, () => console.log(`[api] listening on http://localhost:${env.port}`))
connectWithRetry()
