import { Router } from 'express'
import mongoose from 'mongoose'
import { requireAuth } from '../middleware/auth.js'
import { Activity, CATEGORIES } from '../models/Activity.js'
import { EmissionRecord } from '../models/EmissionRecord.js'
import {
  createActivity,
  deleteActivity,
  findOwnActivity,
  parseActivityInput,
  restoreDemoData,
  toPublicActivity,
  updateActivity,
} from '../services/activities.js'
import { round } from '../services/calculation.js'
import { lastNDaysByCategory } from '../services/dashboard.js'
import { asyncHandler } from '../utils/http.js'
import { clientToday, num, oneOf } from '../utils/validate.js'

const router = Router()
router.use(requireAuth)

/* GET /api/activities?category=&limit=&offset=&today= — newest first, plus the category's last-30-day total. */
router.get('/', asyncHandler(async (req, res) => {
  const category = oneOf(req.query.category, 'category', CATEGORIES, { required: false })
  const limit = num(req.query.limit ?? 40, 'limit', { min: 1, max: 200, integer: true })
  const offset = num(req.query.offset ?? 0, 'offset', { min: 0, max: 100000, integer: true })
  const filter = { userId: req.user._id, ...(category && { category }) }
  const [items, total, last30] = await Promise.all([
    Activity.find(filter).sort({ date: -1, createdAt: -1 }).skip(offset).limit(limit),
    Activity.countDocuments(filter),
    lastNDaysByCategory(req.user._id, clientToday(req.query.today), 30, category),
  ])
  res.json({
    items: items.map(toPublicActivity),
    total,
    last30Kg: category ? last30[category] : round(last30.transport + last30.electricity + last30.food, 4),
  })
}))

/* GET /api/activities/monthly?category= — month-by-month totals for the history "Monthly" view. */
router.get('/monthly', asyncHandler(async (req, res) => {
  const category = oneOf(req.query.category, 'category', CATEGORIES, { required: false })
  const match = { userId: new mongoose.Types.ObjectId(req.user._id), ...(category && { category }) }
  const rows = await EmissionRecord.aggregate([
    { $match: match },
    {
      $group: {
        _id: { month: { $dateToString: { format: '%Y-%m', date: '$date' } }, category: '$category' },
        kg: { $sum: '$kgCO2e' },
        amount: { $sum: '$activityAmount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.month': -1, '_id.category': 1 } },
    { $limit: 120 },
  ])
  res.json({
    items: rows.map((r) => ({ month: r._id.month, category: r._id.category, kg: round(r.kg, 4), amount: round(r.amount, 2), count: r.count })),
  })
}))

/* POST /api/activities/demo — "Restore demo data" (replaces this user's records). */
router.post('/demo', asyncHandler(async (req, res) => {
  const count = await restoreDemoData(req.user._id, req.body?.today)
  res.json({ ok: true, count })
}))

router.get('/:id', asyncHandler(async (req, res) => {
  res.json({ activity: toPublicActivity(await findOwnActivity(req.user._id, req.params.id)) })
}))

/* POST /api/activities — add an activity; emission is calculated automatically. */
router.post('/', asyncHandler(async (req, res) => {
  const input = parseActivityInput(req.body, req.body?.today)
  const activity = await createActivity(req.user._id, input)
  res.status(201).json({ activity: toPublicActivity(activity) })
}))

/* PUT /api/activities/:id — edit; emission is recalculated. */
router.put('/:id', asyncHandler(async (req, res) => {
  const input = parseActivityInput(req.body, req.body?.today)
  const activity = await updateActivity(req.user._id, req.params.id, input)
  res.json({ activity: toPublicActivity(activity) })
}))

router.delete('/:id', asyncHandler(async (req, res) => {
  await deleteActivity(req.user._id, req.params.id)
  res.json({ ok: true })
}))

export default router
