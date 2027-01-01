import mongoose from 'mongoose'
import { Anomaly } from '../models/Anomaly.js'
import { EmissionRecord } from '../models/EmissionRecord.js'
import { Forecast } from '../models/Forecast.js'
import { MonthlyGoal } from '../models/MonthlyGoal.js'
import { Recommendation } from '../models/Recommendation.js'
import { badRequest } from '../utils/http.js'
import { round } from './calculation.js'
import { goalSummary } from './goals.js'
import { monthKey } from './summary.js'
import { SPIKE_MIN_EXTRA_KG, SPIKE_MIN_RATIO } from './insights.js'

const CATS = ['transport', 'electricity', 'food']
const DAY = 86400000
const iso = (d) => d.toISOString().slice(0, 10)

/*
 * Saved spikes that are above today's spike bar (the same rule as spikeThreshold in insights.js):
 * observedKg > max(expectedKg + 2 × stdKg, SPIKE_MIN_RATIO × expectedKg, expectedKg + SPIKE_MIN_EXTRA_KG).
 * Spikes saved under the older, looser rule stay in the database unchanged; the report just doesn't list them.
 * The saved numbers are rounded to 2 decimals, so the bar is lowered by ROUNDING_KG to keep every spike
 * that was above it before rounding.
 */
const ROUNDING_KG = 0.02
const SHOWN_SPIKES = {
  $expr: {
    $gt: [{ $add: ['$observedKg', ROUNDING_KG] }, { $max: [
      { $add: ['$expectedKg', { $multiply: ['$stdKg', 2] }] },
      { $multiply: ['$expectedKg', SPIKE_MIN_RATIO] },
      { $add: ['$expectedKg', SPIKE_MIN_EXTRA_KG] },
    ] }],
  },
}

/* "YYYY-MM" from the query (default: today's month). Must be a real month, not in the future. */
export function parseReportMonth(value, today) {
  const current = monthKey(today)
  if (value === undefined || value === null || value === '') return current
  if (typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) throw badRequest('VALIDATION', { field: 'month', rule: 'month' })
  if (value > current) throw badRequest('VALIDATION', { field: 'month', rule: 'future' })
  if (value < '2000-01') throw badRequest('VALIDATION', { field: 'month', rule: 'min' })
  return value
}

/* Totals per category for one user between two days (start inclusive, end exclusive). */
async function categoryTotals(uid, start, end) {
  const rows = await EmissionRecord.aggregate([
    { $match: { userId: uid, date: { $gte: start, $lt: end } } },
    { $group: { _id: '$category', kg: { $sum: '$kgCO2e' }, count: { $sum: 1 } } },
  ])
  const byCategory = { transport: 0, electricity: 0, food: 0 }
  let count = 0
  for (const r of rows) {
    byCategory[r._id] = round(r.kg, 2)
    count += r.count
  }
  const totalKg = round(rows.reduce((s, r) => s + r.kg, 0), 2)
  return { totalKg, byCategory, count }
}

/*
 * GET /api/reports/monthly?month=YYYY-MM — everything the printable Monthly report needs (Task 08).
 * Every query below is filtered by the signed-in user.
 */
export async function buildMonthlyReport(userId, month, today) {
  const uid = new mongoose.Types.ObjectId(userId)
  const [y, m] = month.split('-').map(Number)
  const start = new Date(Date.UTC(y, m - 1, 1))
  const end = new Date(Date.UTC(y, m, 1)) // first day of the next month
  const prevStart = new Date(Date.UTC(y, m - 2, 1))
  const isCurrentMonth = month === monthKey(today)

  const [totals, previous, dayRows, typeRows, goalDoc, anomalyDocs, forecastDoc, openRecs, completedRecs] = await Promise.all([
    categoryTotals(uid, start, end),
    categoryTotals(uid, prevStart, start),
    // kg per day and category, for the weekly trend
    EmissionRecord.aggregate([
      { $match: { userId: uid, date: { $gte: start, $lt: end } } },
      { $group: { _id: { day: { $dayOfMonth: '$date' }, category: '$category' }, kg: { $sum: '$kgCO2e' } } },
    ]),
    // kg per activity type, for the top contributors
    EmissionRecord.aggregate([
      { $match: { userId: uid, date: { $gte: start, $lt: end } } },
      { $group: { _id: { category: '$category', type: '$type' }, kg: { $sum: '$kgCO2e' } } },
    ]),
    MonthlyGoal.findOne({ user: uid, month }),
    Anomaly.find({ user: uid, weekEnd: { $gte: iso(start), $lt: iso(end) }, ...SHOWN_SPIKES }).sort({ weekStart: -1 }).limit(10),
    // The forecast only makes sense for the month we are in now.
    isCurrentMonth ? Forecast.findOne({ user: uid }).sort({ targetWeekStart: -1 }) : null,
    Recommendation.find({ user: uid, status: 'open' }).sort({ rank: 1, estSavingKg: -1 }).limit(3),
    Recommendation.find({ user: uid, status: 'completed', completedAt: { $gte: start, $lt: end } }),
  ])

  // Weekly trend: days 1–7, 8–14, 15–21, 22–28, 29–end of the month.
  const daysInMonth = Math.round((end - start) / DAY)
  const weekly = []
  for (let first = 1; first <= daysInMonth; first += 7) {
    const last = Math.min(first + 6, daysInMonth)
    weekly.push({ from: iso(new Date(Date.UTC(y, m - 1, first))), to: iso(new Date(Date.UTC(y, m - 1, last))), transport: 0, electricity: 0, food: 0, totalKg: 0 })
  }
  for (const r of dayRows) {
    const w = weekly[Math.floor((r._id.day - 1) / 7)]
    w[r._id.category] += r.kg
  }
  for (const w of weekly) {
    for (const c of CATS) w[c] = round(w[c], 2)
    w.totalKg = round(w.transport + w.electricity + w.food, 2)
  }

  const topContributors = typeRows
    .filter((r) => r.kg > 0)
    .sort((a, b) => b.kg - a.kg)
    .slice(0, 3)
    .map((r) => ({
      category: r._id.category,
      activity: r._id.type,
      kg: round(r.kg, 2),
      percent: totals.totalKg > 0 ? round((r.kg / totals.totalKg) * 100, 1) : 0,
    }))

  const topCategory = totals.totalKg > 0 ? CATS.reduce((a, b) => (totals.byCategory[b] > totals.byCategory[a] ? b : a)) : null

  return {
    month,
    generatedAt: new Date().toISOString(),
    isCurrentMonth,
    hasData: totals.count > 0,
    activityCount: totals.count,
    totalKg: totals.totalKg,
    byCategory: totals.byCategory,
    topCategory,
    previousMonth: {
      month: monthKey(prevStart),
      totalKg: previous.totalKg,
      hasData: previous.count > 0,
      changePct: previous.totalKg > 0 ? round(((totals.totalKg - previous.totalKg) / previous.totalKg) * 100, 1) : null,
    },
    goal: goalSummary(goalDoc, totals.totalKg),
    weekly,
    topContributors,
    anomalies: anomalyDocs.map((a) => ({
      id: a._id.toString(), category: a.category, weekStart: a.weekStart, weekEnd: a.weekEnd,
      observedKg: a.observedKg, expectedKg: a.expectedKg, explanation: a.explanation,
    })),
    forecast: forecastDoc
      ? {
          targetWeekStart: forecastDoc.targetWeekStart,
          predictedKg: forecastDoc.predictedKg,
          baselineKg: forecastDoc.baselineKg,
          source: forecastDoc.fallback ? 'fallback' : forecastDoc.modelVersion === 'baseline-last-week' ? 'baseline' : 'model',
        }
      : null,
    recommendations: openRecs.map((r) => ({
      id: r._id.toString(), rank: r.rank, title: r.title, detail: r.detail, category: r.category, estSavingKg: r.estSavingKg,
    })),
    completedThisMonth: {
      count: completedRecs.length,
      savedKg: round(completedRecs.reduce((s, r) => s + r.estSavingKg, 0), 2),
    },
  }
}
