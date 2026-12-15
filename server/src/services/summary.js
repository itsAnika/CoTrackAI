import mongoose from 'mongoose'
import { CarbonSummary } from '../models/CarbonSummary.js'
import { EmissionRecord } from '../models/EmissionRecord.js'
import { round } from './calculation.js'

export const monthKey = (date) => date.toISOString().slice(0, 7)
const monthStart = (key) => new Date(`${key}-01T00:00:00.000Z`)
const nextMonthStart = (key) => {
  const d = monthStart(key)
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))
}

/* Recompute one user's monthly summary (carbon_summaries) from their emission records. */
export async function recomputeMonth(userId, key) {
  const uid = new mongoose.Types.ObjectId(userId)
  const rows = await EmissionRecord.aggregate([
    { $match: { userId: uid, date: { $gte: monthStart(key), $lt: nextMonthStart(key) } } },
    { $group: { _id: '$category', kg: { $sum: '$kgCO2e' }, count: { $sum: 1 } } },
  ])
  const byCategory = { transport: 0, electricity: 0, food: 0 }
  let count = 0
  for (const r of rows) {
    byCategory[r._id] = round(r.kg, 4)
    count += r.count
  }
  const totalKg = round(byCategory.transport + byCategory.electricity + byCategory.food, 4)
  if (count === 0) {
    await CarbonSummary.deleteOne({ userId: uid, period: 'month', periodKey: key })
    return null
  }
  return CarbonSummary.findOneAndUpdate(
    { userId: uid, period: 'month', periodKey: key },
    { $set: { periodStart: monthStart(key), totalKg, byCategory, activityCount: count } },
    { upsert: true, returnDocument: 'after' },
  )
}

export async function recomputeMonths(userId, dates) {
  const keys = [...new Set(dates.filter(Boolean).map(monthKey))]
  for (const key of keys) await recomputeMonth(userId, key)
}
