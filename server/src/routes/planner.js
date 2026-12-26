import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { completeRecommendation } from '../services/recommendations.js'
import { buildMonthlyReport, parseReportMonth } from '../services/reports.js'
import { runSimulation } from '../services/simulations.js'
import { asyncHandler } from '../utils/http.js'
import { clientToday } from '../utils/validate.js'

/* Task 08: What-If simulator, "mark as done" and the monthly report. All signed-in only, own data only. */

export const simulationsRouter = Router()
simulationsRouter.use(requireAuth)

/* POST /api/simulations — { activityId, altType } → { simulation: { beforeKg, afterKg, savingKg, … } }. Never changes the activity. */
simulationsRouter.post('/', asyncHandler(async (req, res) => {
  res.status(201).json({ simulation: await runSimulation(req.user._id, req.body) })
}))

export const recommendationsRouter = Router()
recommendationsRouter.use(requireAuth)

/* PATCH /api/recommendations/:id — { status: "completed" } → the tip, the re-ranked open tips and the total saved. */
recommendationsRouter.patch('/:id', asyncHandler(async (req, res) => {
  res.json(await completeRecommendation(req.user._id, req.params.id, req.body))
}))

export const reportsRouter = Router()
reportsRouter.use(requireAuth)

/* GET /api/reports/monthly?month=YYYY-MM&today=YYYY-MM-DD — all data for the printable report. */
reportsRouter.get('/monthly', asyncHandler(async (req, res) => {
  const today = clientToday(req.query.today)
  res.json({ report: await buildMonthlyReport(req.user._id, parseReportMonth(req.query.month, today), today) })
}))
