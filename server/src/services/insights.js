/*
 * AI insights (Task 06): forecast, spikes (anomalies), top contributors and ranked recommendations,
 * plus the notifications built from them. Everything is worked out from the user's own emission_records.
 *
 * Weeks: rolling 7-day weeks that end today, the same buckets as the dashboard's weekly chart.
 * The latest week is the 7 days ending today; the history goes back to the user's first entry (max 104 weeks).
 * Weeks with nothing logged count as 0 kg.
 *
 * The pure rule functions (weeklyTotals, detectSpikes, recommendationCandidates) are exported for the tests
 * in scripts/task06/rulesCheck.js.
 */
import crypto from 'node:crypto'
import mongoose from 'mongoose'
import { Anomaly } from '../models/Anomaly.js'
import { EmissionRecord } from '../models/EmissionRecord.js'
import { Forecast } from '../models/Forecast.js'
import { Recommendation } from '../models/Recommendation.js'
import { round } from './calculation.js'
import { listActiveFactors } from './factors.js'
import { getCurrentGoal } from './goals.js'
import { ML_MAX_WEEKS, forecastNextWeek, toMlPayload } from './mlClient.js'

const DAY = 86400000
const CATS = ['transport', 'electricity', 'food']
const iso = (d) => d.toISOString().slice(0, 10)
const kg1 = (n) => (Math.round(n * 10) / 10).toFixed(1)

/* ---------- spike rule ---------- */

export const SPIKE_MIN_HISTORY = 4 // previous weeks needed before a spike can be called
export const SPIKE_MIN_RATIO = 1.2 // a spike must also be more than 20% above the usual week (ordinary weeks vary by about ±10%)
export const SPIKE_MIN_EXTRA_KG = 1 // … and more than 1 kg above it (about one 6.5 km car trip)

/* The bar a week must be above: the highest of mean + 2 × std, SPIKE_MIN_RATIO × mean and mean + SPIKE_MIN_EXTRA_KG. */
export function spikeThreshold(mean, std) {
  return Math.max(mean + 2 * std, mean * SPIKE_MIN_RATIO, mean + SPIKE_MIN_EXTRA_KG)
}
const CAT_NAME = { transport: 'Transport', electricity: 'Electricity', food: 'Food' }
const ACTIVITY_PHRASE = {
  walk: 'walking', cycle: 'cycling', rickshaw: 'rickshaw trips', cng: 'CNG auto-rickshaw trips', bus: 'bus trips',
  metro: 'metro trips', motorbike: 'motorbike trips', car: 'car trips',
  beef: 'beef meals', chicken: 'chicken meals', fish: 'fish meals', veg: 'vegetable meals',
}

/*
 * rows = [{ week, category, kg }] where week = whole weeks before today (0 = the 7 days ending today).
 * Returns the weeks oldest first: [{ weekStart, weekEnd, transport, electricity, food, totalKg }],
 * from the user's first week with data up to the latest week (empty when there is no data).
 */
export function weeklyTotals(rows, today, maxWeeks = ML_MAX_WEEKS) {
  const used = rows.filter((r) => r.week >= 0 && r.week < maxWeeks && r.kg > 0)
  if (!used.length) return []
  const n = Math.max(...used.map((r) => r.week)) + 1
  const weeks = Array.from({ length: n }, (_, i) => {
    const end = new Date(today.getTime() - (n - 1 - i) * 7 * DAY)
    return { weekStart: iso(new Date(end.getTime() - 6 * DAY)), weekEnd: iso(end), transport: 0, electricity: 0, food: 0, totalKg: 0 }
  })
  for (const r of used) weeks[n - 1 - r.week][r.category] += r.kg
  for (const w of weeks) {
    for (const c of CATS) w[c] = round(w[c], 4)
    w.totalKg = round(w.transport + w.electricity + w.food, 4)
  }
  return weeks
}

/*
 * The spike rule: for each category, the latest week is a spike when it is above the highest of
 * mean + 2 × standard deviation, 1.2 × mean and mean + 1 kg of the user's previous weeks (spikeThreshold),
 * with at least SPIKE_MIN_HISTORY previous weeks. The 20% and 1 kg parts stop very steady weeks (tiny standard
 * deviation) from turning a small, ordinary rise into a "spike".
 * Standard deviation = population standard deviation of the previous weeks.
 * mainActivity = { transport: "car", … } (biggest activity of the latest week, optional).
 */
export function detectSpikes(weeks, mainActivity = {}) {
  if (weeks.length < SPIKE_MIN_HISTORY + 1) return []
  const latest = weeks[weeks.length - 1]
  const history = weeks.slice(0, -1)
  const spikes = []
  for (const category of CATS) {
    const values = history.map((w) => w[category])
    const mean = values.reduce((s, v) => s + v, 0) / values.length
    const std = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length)
    const threshold = spikeThreshold(mean, std)
    const observed = latest[category]
    if (!(observed > 0) || observed <= threshold + 1e-9) continue
    spikes.push({
      category,
      weekStart: latest.weekStart,
      weekEnd: latest.weekEnd,
      observedKg: round(observed, 2),
      expectedKg: round(mean, 2),
      stdKg: round(std, 2),
      thresholdKg: round(threshold, 2),
      changePct: mean > 0 ? Math.round(((observed - mean) / mean) * 100) : null,
      weeksOfHistory: history.length,
      mainActivity: mainActivity[category] ?? null,
      explanation: spikeExplanation(category, observed, mean, history.length, mainActivity[category]),
    })
  }
  return spikes.sort((a, b) => b.observedKg - b.thresholdKg - (a.observedKg - a.thresholdKg))
}

/* One sentence, e.g. "Transport was 38.0 kg CO2e this week vs your usual 15.0 kg (2.5× your weekly average), mostly from car trips." */
export function spikeExplanation(category, observed, mean, weeksOfHistory, activity) {
  const from = activity && category !== 'electricity' && ACTIVITY_PHRASE[activity] ? `, mostly from ${ACTIVITY_PHRASE[activity]}` : ''
  if (mean > 0) {
    const ratio = (Math.round((observed / mean) * 10) / 10).toFixed(1)
    return `${CAT_NAME[category]} was ${kg1(observed)} kg CO2e this week vs your usual ${kg1(mean)} kg (${ratio}× your weekly average)${from}.`
  }
  return `${CAT_NAME[category]} was ${kg1(observed)} kg CO2e this week, after none in your previous ${weeksOfHistory} weeks${from}.`
}

/* ---------- recommendations ---------- */

/*
 * Lower-emission alternatives we suggest, from → to (factor keys). Only alternatives whose active factor
 * is actually lower are used. Same unit on both sides (km or meal), so saving = quantity × (old − new).
 * Electricity has a single grid factor, so the dataset has no lower-factor alternative for it.
 */
export const ALTERNATIVES = {
  'transport.car': ['transport.bus', 'transport.metro'],
  'transport.cng': ['transport.bus', 'transport.metro'],
  'transport.motorbike': ['transport.bus'],
  'food.beef': ['food.chicken', 'food.fish', 'food.veg'],
  'food.fish': ['food.chicken', 'food.veg'],
  'food.chicken': ['food.veg'],
}
const FROM_NAME = { car: 'a car', cng: 'a CNG auto-rickshaw', motorbike: 'a motorbike' }
const BY_NAME = { car: 'car', cng: 'CNG auto-rickshaw', motorbike: 'motorbike', bus: 'bus', metro: 'metro rail' }
const TO_NAME = { bus: 'the bus', metro: 'the metro rail' }
const MEAL_NAME = { beef: 'beef', chicken: 'chicken', fish: 'fish', veg: 'vegetable or lentil' }

function tipText(category, from, to, quantity, saving) {
  if (category === 'transport') {
    return {
      title: `Take ${TO_NAME[to]} instead of ${FROM_NAME[from]}`,
      detail: `You travelled ${kg1(quantity)} km by ${BY_NAME[from]} in the last 30 days; by ${BY_NAME[to]} that would emit about ${kg1(saving)} kg CO2e less.`,
    }
  }
  return {
    title: `Swap ${MEAL_NAME[from]} meals for ${MEAL_NAME[to]} meals`,
    detail: `You had ${kg1(quantity)} ${MEAL_NAME[from]} meals in the last 30 days; ${MEAL_NAME[to]} meals instead would save about ${kg1(saving)} kg CO2e.`,
  }
}

/*
 * usage = [{ category, type, quantity }] (the user's amounts in the last 30 days: km incl. trips, or meals)
 * factors = { "transport.car": { value, unit }, … } (active emission factors)
 * Returns one tip per activity the user does (its biggest saving), ranked by saving, biggest first.
 * saving = quantity × (old factor − new factor)
 */
export function recommendationCandidates(usage, factors) {
  const tips = []
  for (const u of usage) {
    const fromKey = `${u.category}.${u.type}`
    const old = factors[fromKey]
    if (!old || !(u.quantity > 0) || !ALTERNATIVES[fromKey]) continue
    let best = null
    for (const toKey of ALTERNATIVES[fromKey]) {
      const alt = factors[toKey]
      if (!alt || alt.unit !== old.unit || !(alt.value < old.value)) continue
      const saving = u.quantity * (old.value - alt.value)
      if (!best || saving > best.saving) best = { toKey, alt, saving }
    }
    if (!best || round(best.saving, 2) <= 0) continue
    const to = best.toKey.split('.')[1]
    const quantity = round(u.quantity, 2)
    const estSavingKg = round(best.saving, 2)
    tips.push({
      key: `${fromKey}>${best.toKey}`,
      category: u.category,
      fromActivity: u.type,
      toActivity: to,
      quantity,
      unit: old.unit,
      oldFactor: old.value,
      newFactor: best.alt.value,
      estSavingKg,
      ...tipText(u.category, u.type, to, quantity, estSavingKg),
    })
  }
  return tips.sort((a, b) => b.estSavingKg - a.estSavingKg || a.key.localeCompare(b.key))
}

/* ---------- database reads ---------- */

async function weeklyRows(uid, today) {
  const rows = await EmissionRecord.aggregate([
    { $match: { userId: uid, date: { $gte: new Date(today.getTime() - (ML_MAX_WEEKS * 7 - 1) * DAY), $lte: today } } },
    {
      $group: {
        _id: { week: { $floor: { $divide: [{ $subtract: [today, '$date'] }, 7 * DAY] } }, category: '$category' },
        kg: { $sum: '$kgCO2e' },
      },
    },
  ])
  return rows.map((r) => ({ week: r._id.week, category: r._id.category, kg: r.kg }))
}

/* Sum of kg (and amount) per category + activity type between two days (inclusive). */
async function byActivity(uid, from, to) {
  const rows = await EmissionRecord.aggregate([
    { $match: { userId: uid, date: { $gte: from, $lte: to } } },
    { $group: { _id: { category: '$category', type: '$type' }, kg: { $sum: '$kgCO2e' }, amount: { $sum: '$activityAmount' } } },
  ])
  return rows.map((r) => ({ category: r._id.category, type: r._id.type, kg: r.kg, quantity: r.amount }))
}

/* Top 3 activities by kg CO2e this calendar month, with their % of the month's total. */
function topContributors(monthRows, today) {
  const totalKg = monthRows.reduce((s, r) => s + r.kg, 0)
  const items = monthRows
    .filter((r) => r.kg > 0)
    .sort((a, b) => b.kg - a.kg)
    .slice(0, 3)
    .map((r) => ({ category: r.category, activity: r.type, kg: round(r.kg, 2), percent: round((r.kg / totalKg) * 100, 1) }))
  return { month: iso(today).slice(0, 7), totalKg: round(totalKg, 2), items }
}

/* ---------- saving results (forecasts, anomalies, recommendations collections) ---------- */

const isDuplicate = (err) => err?.code === 11000

async function saveForecast(uid, weeks, today) {
  const targetStart = new Date(today.getTime() + DAY)
  const targetWeekStart = iso(targetStart)
  const payload = toMlPayload(weeks)
  const inputHash = crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 32)

  let doc = await Forecast.findOne({ user: uid, targetWeekStart })
  // Reuse the saved forecast when the weekly totals haven't changed. A fallback is retried after a minute.
  const fresh = doc && doc.inputHash === inputHash && (!doc.fallback || Date.now() - doc.updatedAt.getTime() < 60000)
  if (!fresh) {
    const result = await forecastNextWeek(weeks)
    const set = { ...result, weeksUsed: payload.weeks.length, inputHash }
    try {
      doc = await Forecast.findOneAndUpdate({ user: uid, targetWeekStart }, { $set: set }, { upsert: true, returnDocument: 'after', runValidators: true })
    } catch (err) {
      if (!isDuplicate(err)) throw err
      doc = await Forecast.findOne({ user: uid, targetWeekStart }) // saved by a request running at the same time
    }
  }
  return {
    id: doc._id.toString(),
    targetWeekStart,
    targetWeekEnd: iso(new Date(targetStart.getTime() + 6 * DAY)),
    predictedKg: doc.predictedKg,
    baselineKg: doc.baselineKg,
    modelVersion: doc.modelVersion,
    // model = the random forest; baseline = fewer than 4 weeks (the service itself used last week); fallback = service unavailable
    source: doc.fallback ? 'fallback' : doc.modelVersion === 'baseline-last-week' ? 'baseline' : 'model',
    fallback: doc.fallback,
    reason: doc.reason,
    weeksUsed: doc.weeksUsed,
    updatedAt: doc.updatedAt.toISOString(),
  }
}

/* One anomaly document per spike: updated while the same spike is still inside the latest week, otherwise a new one. */
async function saveAnomalies(uid, spikes) {
  const out = []
  for (const s of spikes) {
    const since = iso(new Date(new Date(`${s.weekStart}T00:00:00Z`).getTime() - 6 * DAY))
    const fields = {
      weekStart: s.weekStart, weekEnd: s.weekEnd, observedKg: s.observedKg, expectedKg: s.expectedKg, stdKg: s.stdKg,
      thresholdKg: s.thresholdKg, weeksOfHistory: s.weeksOfHistory, mainActivity: s.mainActivity, explanation: s.explanation,
    }
    let doc = await Anomaly.findOneAndUpdate(
      { user: uid, category: s.category, weekStart: { $gte: since } },
      { $set: fields },
      { sort: { weekStart: -1 }, returnDocument: 'after', runValidators: true },
    )
    if (!doc) doc = await Anomaly.create({ user: uid, category: s.category, ...fields })
    out.push({ id: doc._id.toString(), ...s, detectedAt: doc.createdAt.toISOString() })
  }
  return out
}

/* Bring the user's recommendations in line with the current tips. Completed tips keep their status. */
async function saveRecommendations(uid, tips) {
  for (const t of tips) {
    try {
      await Recommendation.updateOne(
        { user: uid, key: t.key },
        { $set: { ...t }, $setOnInsert: { status: 'open', completedAt: null } },
        { upsert: true, runValidators: true },
      )
    } catch (err) {
      if (!isDuplicate(err)) throw err
    }
  }
  // Open tips that no longer apply (the user stopped that activity) are removed; completed ones stay.
  await Recommendation.deleteMany({ user: uid, status: 'open', key: { $nin: tips.map((t) => t.key) } })

  const all = await Recommendation.find({ user: uid })
  const open = all.filter((r) => r.status === 'open').sort((a, b) => b.estSavingKg - a.estSavingKg || a.key.localeCompare(b.key))
  const completed = all.filter((r) => r.status === 'completed')
  const ops = [
    ...open.map((r, i) => ({ updateOne: { filter: { _id: r._id, user: uid }, update: { $set: { rank: i + 1 } } } })),
    ...completed.filter((r) => r.rank !== null).map((r) => ({ updateOne: { filter: { _id: r._id, user: uid }, update: { $set: { rank: null } } } })),
  ]
  if (ops.length) await Recommendation.bulkWrite(ops)

  return {
    recommendations: open.map((r, i) => ({
      id: r._id.toString(), rank: i + 1, key: r.key, title: r.title, detail: r.detail, category: r.category,
      fromActivity: r.fromActivity, toActivity: r.toActivity, quantity: r.quantity, unit: r.unit,
      oldFactor: r.oldFactor, newFactor: r.newFactor, estSavingKg: r.estSavingKg, status: r.status,
    })),
    stats: {
      open: open.length,
      completed: completed.length,
      savedKg: round(completed.reduce((s, r) => s + r.estSavingKg, 0), 2),
    },
  }
}

/* ---------- the API answers ---------- */

/* GET /api/insights — forecast, spikes, top contributors and ranked recommendations in one response. */
export async function buildInsights(userId, today) {
  const uid = new mongoose.Types.ObjectId(userId)
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))
  const [rows, latestWeek, month, last30, factorDocs] = await Promise.all([
    weeklyRows(uid, today),
    byActivity(uid, new Date(today.getTime() - 6 * DAY), today),
    byActivity(uid, monthStart, today),
    byActivity(uid, new Date(today.getTime() - 29 * DAY), today),
    listActiveFactors(),
  ])

  const weeks = weeklyTotals(rows, today)
  const mainActivity = {}
  for (const r of [...latestWeek].sort((a, b) => b.kg - a.kg)) mainActivity[r.category] ??= r.type
  const spikes = detectSpikes(weeks, mainActivity)

  const factors = {}
  for (const f of factorDocs) factors[f.key] ??= { value: f.value, unit: f.unit }
  const tips = recommendationCandidates(last30, factors)

  const [forecast, anomalies, recs] = await Promise.all([
    weeks.length ? saveForecast(uid, weeks, today) : null,
    saveAnomalies(uid, spikes),
    saveRecommendations(uid, tips),
  ])

  return {
    today: iso(today),
    weeksOfData: weeks.length,
    // The model needs 4 weeks; the spike rule needs 4 previous weeks (5 in all).
    enoughData: { forecast: weeks.length >= 4, anomalies: weeks.length >= SPIKE_MIN_HISTORY + 1 },
    forecast,
    anomalies,
    topContributors: topContributors(month, today),
    recommendations: recs.recommendations,
    recommendationStats: recs.stats,
    weekly: weeks.slice(-8),
  }
}

/* The short version for GET /api/dashboard. */
export function insightsPreview(insights) {
  return {
    weeksOfData: insights.weeksOfData,
    anomalyCount: insights.anomalies.length,
    latestAnomaly: insights.anomalies[0] ?? null,
    topContributor: insights.topContributors.items[0] ?? null,
    topTip: insights.recommendations[0] ?? null,
    recommendationStats: insights.recommendationStats, // Task 10: "Saved so far" on the dashboard
  }
}

/*
 * GET /api/notifications — built on the fly (no extra collection) from:
 *   spikes in the latest week, the monthly goal at ≥ 80% or exceeded, and the #1 recommendation.
 */
export async function buildNotifications(userId, today) {
  const [insights, goal] = await Promise.all([buildInsights(userId, today), getCurrentGoal(userId, today)])
  const items = []
  for (const a of insights.anomalies) {
    items.push({
      id: `anomaly:${a.category}:${a.weekStart}`,
      type: 'anomaly',
      category: a.category,
      title: `${CAT_NAME[a.category]} spike this week`,
      text: a.explanation,
      date: a.weekEnd,
      anomalyId: a.id,
    })
  }
  if (goal) {
    const exceeded = goal.status === 'above'
    if (exceeded || goal.percentUsed >= 80) {
      const pct = goal.percentUsed === null ? '' : ` (${Math.round(goal.percentUsed)}%)`
      items.push({
        id: `goal:${goal.month}:${exceeded ? 'exceeded' : '80'}`,
        type: 'goal',
        level: exceeded ? 'exceeded' : 'warning',
        title: exceeded ? 'Monthly goal exceeded' : "You've used 80% of your monthly goal",
        text: `You've used ${kg1(goal.usedKg)} kg of your ${kg1(goal.targetKg)} kg target this month${pct}.`,
        date: iso(today),
        percentUsed: goal.percentUsed,
      })
    }
  }
  const tip = insights.recommendations[0]
  if (tip) {
    items.push({
      id: `tip:${tip.key}`,
      type: 'tip',
      category: tip.category,
      title: `Top tip: ${tip.title}`,
      text: tip.detail,
      date: iso(today),
      recommendationId: tip.id,
      estSavingKg: tip.estSavingKg,
    })
  }
  return { notifications: items, count: items.length }
}
