import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { buildDashboard } from '../services/dashboard.js'
import { isEstimate, listActiveFactors } from '../services/factors.js'
import { asyncHandler } from '../utils/http.js'
import { clientToday } from '../utils/validate.js'

export const factorsRouter = Router()
factorsRouter.use(requireAuth)

/* GET /api/factors — the emission factor library used by the calculation engine. */
factorsRouter.get('/', asyncHandler(async (_req, res) => {
  const factors = await listActiveFactors()
  res.json({
    factors: factors.map((f) => ({
      id: f._id.toString(),
      key: f.key,
      category: f.category,
      activity: f.activity,
      value: f.value,
      unit: f.unit,
      country: f.country,
      year: f.year,
      source: f.source,
      version: f.version,
      // Task 02 (added fields; the ones above are unchanged):
      estimate: isEstimate(f), // true = provisional/unsourced, not a verified source value
      status: f.status ?? null, // verified | provisional | unsourced
      gasBasis: f.gasBasis ?? null, // CO2 (CH4/N2O excluded) | CO2e
      sourceUrl: f.sourceUrl ?? null,
    })),
  })
}))

export const dashboardRouter = Router()
dashboardRouter.use(requireAuth)

/* GET /api/dashboard?today=YYYY-MM-DD — totals, breakdown, weekly trend, recent activity. */
dashboardRouter.get('/', asyncHandler(async (req, res) => {
  res.json(await buildDashboard(req.user._id, clientToday(req.query.today)))
}))
