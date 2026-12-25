import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { buildInsights, buildNotifications } from '../services/insights.js'
import { asyncHandler } from '../utils/http.js'
import { clientToday } from '../utils/validate.js'

/* Task 06. Both answers are worked out only from the signed-in user's own data. */

export const insightsRouter = Router()
insightsRouter.use(requireAuth)

/* GET /api/insights?today=YYYY-MM-DD — forecast, spikes, top 3 contributors and ranked recommendations. */
insightsRouter.get('/', asyncHandler(async (req, res) => {
  res.json(await buildInsights(req.user._id, clientToday(req.query.today)))
}))

export const notificationsRouter = Router()
notificationsRouter.use(requireAuth)

/* GET /api/notifications?today=YYYY-MM-DD — alerts built on the fly from spikes, the monthly goal and the top tip. */
notificationsRouter.get('/', asyncHandler(async (req, res) => {
  res.json(await buildNotifications(req.user._id, clientToday(req.query.today)))
}))
