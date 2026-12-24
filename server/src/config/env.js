/*
 * Environment configuration.
 * Secrets come only from server/.env (never committed, never sent to the frontend).
 */
import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(here, '../../.env'), quiet: true })

function required(name) {
  const value = process.env[name]
  if (!value || !value.trim()) {
    // Name the missing variable, never print any value.
    throw new Error(`Missing required environment variable ${name} (set it in server/.env)`)
  }
  return value.trim()
}

const nodeEnv = process.env.NODE_ENV || 'development'

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: required('MONGODB_URI'),
  dbName: process.env.MONGODB_DB_NAME || 'coTrackAI',
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Allowed browser origin for CORS-free dev proxy / production frontend
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  // Task 06: the ML forecast service (ml-service/). Empty = no ML service, the forecast uses the baseline.
  mlServiceUrl: (process.env.ML_SERVICE_URL || '').trim().replace(/\/+$/, ''),
  // How long to wait for the ML service before falling back to the baseline (a sleeping Render service is slow to wake).
  mlTimeoutMs: Number(process.env.ML_TIMEOUT_MS) || 8000,
}

if (env.jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters long')
}
