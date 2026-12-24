import mongoose from 'mongoose'
import { Activity } from '../models/Activity.js'
import { CarbonSummary } from '../models/CarbonSummary.js'
import { EmissionRecord } from '../models/EmissionRecord.js'
import { round } from './calculation.js'
import { monthKey } from './summary.js'
import { toPublicActivity } from './activities.js'
import { getCurrentGoal } from './goals.js'
import { buildInsights, insightsPreview } from './insights.js'

const DAY = 86400000
const CATS = ['transport', 'electricity', 'food']
const emptyCats = () => ({ transport: 0, electricity: 0, food: 0 })

/* kg CO2e per category over the `days` days ending on `today` (inclusive). */
export async function lastNDaysByCategory(userId, today, days = 30, category = null) {
  const uid = new mongoose.Types.ObjectId(userId)
  const match = { userId: uid, date: { $gte: new Date(today.getTime() - (days - 1) * DAY), $lte: today } }
  if (category) match.category = category
  const rows = await EmissionRecord.aggregate([{ $match: match }, { $group: { _id: '$category', kg: { $sum: '$kgCO2e' } } }])
  const out = emptyCats()
  rows.forEach((r) => { out[r._id] = round(r.kg, 4) })
  return out
}

export async function buildDashboard(userId, today) {
  const uid = new mongoose.Types.ObjectId(userId)
  const thisKey = monthKey(today)
  const lastMonthDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1))
  const lastKey = monthKey(lastMonthDate)

  const [summaries, activityCount, recent, weeklyRows, goal] = await Promise.all([
    CarbonSummary.find({ userId: uid, period: 'month', periodKey: { $in: [thisKey, lastKey] } }),
    Activity.countDocuments({ userId: uid }),
    Activity.find({ userId: uid }).sort({ date: -1, createdAt: -1 }).limit(5),
    // 8 weekly buckets; the last one ends today
    EmissionRecord.aggregate([
      { $match: { userId: uid, date: { $gte: new Date(today.getTime() - 55 * DAY), $lte: today } } },
      {
        $group: {
          _id: { week: { $floor: { $divide: [{ $subtract: [today, '$date'] }, 7 * DAY] } }, category: '$category' },
          kg: { $sum: '$kgCO2e' },
        },
      },
    ]),
    getCurrentGoal(userId, today, null),
  ])

  const thisMonth = summaries.find((s) => s.periodKey === thisKey)
  const lastMonth = summaries.find((s) => s.periodKey === lastKey)
  const byCategory = emptyCats()
  if (thisMonth) for (const c of CATS) byCategory[c] = round(thisMonth.byCategory?.[c] || 0, 4)
  const total = thisMonth?.totalKg || 0
  const top = total > 0 ? CATS.reduce((a, b) => (byCategory[b] > byCategory[a] ? b : a)) : null

  const weeks = Array.from({ length: 8 }, (_, i) => {
    const weeksAgo = 7 - i
    const end = new Date(today.getTime() - weeksAgo * 7 * DAY)
    return { end: end.toISOString().slice(0, 10), ...emptyCats() }
  })
  for (const r of weeklyRows) {
    const idx = 7 - r._id.week
    if (idx >= 0 && idx < 8) weeks[idx][r._id.category] = round(r.kg, 4)
  }

  return {
    today: today.toISOString().slice(0, 10),
    hasActivity: activityCount > 0,
    activityCount,
    thisMonth: { key: thisKey, totalKg: round(total, 4), byCategory },
    lastMonth: { key: lastKey, totalKg: round(lastMonth?.totalKg || 0, 4), hasData: !!lastMonth },
    topCategory: top ? { category: top, share: total ? byCategory[top] / total : 0 } : null,
    weekly: weeks,
    recent: recent.map(toPublicActivity),
    // Task 04: this month's goal (target, used, % used) or null.
    goal,
    // Task 06: next week's forecast and a short AI insights preview (null when there is no data or they fail).
    ...(await dashboardInsights(userId, today)),
  }
}

/* Task 06: the forecast and insights preview for the dashboard. If they fail, the dashboard still answers. */
async function dashboardInsights(userId, today) {
  try {
    const insights = await buildInsights(userId, today)
    return { forecast: insights.forecast, insights: insightsPreview(insights) }
  } catch (err) {
    console.error('[insights] dashboard preview failed:', err.message)
    return { forecast: null, insights: null }
  }
}
