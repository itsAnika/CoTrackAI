import mongoose from 'mongoose'
import { env } from './env.js'

/* Connect to MongoDB Atlas (database: coTrackAI). Credentials are never logged. */
export async function connectDb() {
  mongoose.set('strictQuery', true)
  // Use the existing collections only — never let Mongoose create new ones implicitly.
  mongoose.set('autoCreate', false)
  await mongoose.connect(env.mongoUri, {
    dbName: env.dbName,
    serverSelectionTimeoutMS: 15000,
  })
  return mongoose.connection
}

export function safeDbError(err) {
  // Strip any connection string from error messages before logging.
  return `${err.name}: ${(err.message || '').replace(/mongodb(\+srv)?:\/\/\S+/g, '<redacted-uri>')}`
}
