import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { corsAllowlist } from './middleware/cors.js'
import { errorHandler, notFoundHandler, requireAppHeader } from './middleware/errors.js'
import activitiesRouter from './routes/activities.js'
import authRouter from './routes/auth.js'
import goalsRouter from './routes/goals.js'
import { insightsRouter, notificationsRouter } from './routes/insights.js'
import { dashboardRouter, factorsRouter } from './routes/misc.js'
import { recommendationsRouter, reportsRouter, simulationsRouter } from './routes/planner.js'
import profileRouter from './routes/profile.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)

  app.use(helmet())
  app.use(express.json({ limit: '50kb' }))
  app.use(cookieParser())
  app.use('/api', corsAllowlist) // Task 07: only CLIENT_ORIGIN gets CORS headers

  const api = express.Router()
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  api.use(requireAppHeader)
  api.get('/health', (_req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }))
  // Database not connected (e.g. Atlas credentials rejected): answer immediately with a clear error code.
  api.use((req, res, next) => {
    if (mongoose.connection.readyState !== 1) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE' } })
    next()
  })
  api.use('/auth', authRouter)
  api.use('/profile', profileRouter)
  api.use('/activities', activitiesRouter)
  api.use('/factors', factorsRouter)
  api.use('/dashboard', dashboardRouter)
  api.use('/goals', goalsRouter)
  api.use('/insights', insightsRouter)
  api.use('/notifications', notificationsRouter)
  api.use('/simulations', simulationsRouter)
  api.use('/recommendations', recommendationsRouter)
  api.use('/reports', reportsRouter)
  api.use(notFoundHandler)
  app.use('/api', api)

  // Production: serve the built frontend (client/dist) from the same origin.
  const here = path.dirname(fileURLToPath(import.meta.url))
  const dist = path.resolve(here, '../../client/dist')
  if (fs.existsSync(dist)) {
    app.use(
      helmet.contentSecurityPolicy({
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:'],
        },
      }),
    )
    app.use(express.static(dist, { index: false, maxAge: '1h' }))
    app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')))
  }

  app.use(errorHandler)
  return app
}
