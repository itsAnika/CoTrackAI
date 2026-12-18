import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { getCurrentGoal, setCurrentGoal } from '../services/goals.js'
import { asyncHandler } from '../utils/http.js'
import { clientToday, goalInput } from '../utils/validate.js'

const router = Router()
router.use(requireAuth)

/* GET /api/goals/current?today=YYYY-MM-DD — this month's goal with progress, or { goal: null }. */
router.get('/current', asyncHandler(async (req, res) => {
  res.json({ goal: await getCurrentGoal(req.user._id, clientToday(req.query.today)) })
}))

/* PUT /api/goals/current — { goalType: "percent" | "kg_cap", goalValue } sets (or replaces) this month's goal. */
router.put('/current', asyncHandler(async (req, res) => {
  const input = goalInput(req.body)
  const today = clientToday(req.query.today ?? req.body?.today)
  res.json({ goal: await setCurrentGoal(req.user._id, today, input) })
}))

export default router
