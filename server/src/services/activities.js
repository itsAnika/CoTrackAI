import mongoose from 'mongoose'
import { Activity, TYPES, UNITS } from '../models/Activity.js'
import { EmissionRecord } from '../models/EmissionRecord.js'
import { badRequest, notFound } from '../utils/http.js'
import { clientToday, isoDay, num, oneOf } from '../utils/validate.js'
import { activityAmount, calculateEmission, round } from './calculation.js'
import { getActiveFactor } from './factors.js'
import { recomputeMonths } from './summary.js'

const MIN_DATE = new Date('2000-01-01T00:00:00.000Z')

/* Validate and normalise an activity payload from the client. */
export function parseActivityInput(body, today) {
  const category = oneOf(body?.category, 'category', Object.keys(TYPES))
  const type = category === 'electricity' ? 'grid' : oneOf(body?.type, 'type', TYPES[category])
  const date = isoDay(body?.date, 'date')
  if (date > clientToday(today)) throw badRequest('VALIDATION', { field: 'date', rule: 'future' })
  if (date < MIN_DATE) throw badRequest('VALIDATION', { field: 'date', rule: 'min' })

  const out = { category, type, date, unit: UNITS[category], trips: 1, electricity: {} }

  if (category === 'transport') {
    out.quantity = num(body.quantity, 'quantity', { min: 0.1, max: 10000 })
    out.trips = num(body.trips ?? 1, 'trips', { min: 1, max: 20, integer: true })
  } else if (category === 'food') {
    out.quantity = num(body.quantity, 'quantity', { min: 1, max: 10, integer: true })
  } else {
    const e = body.electricity || {}
    const inputMode = oneOf(e.inputMode ?? 'kwh', 'inputMode', ['kwh', 'bill'])
    out.electricity.inputMode = inputMode
    if (inputMode === 'bill') {
      const billAmount = num(e.billAmount, 'billAmount', { min: 1, max: 10000000 })
      const ratePerKwh = num(e.ratePerKwh, 'ratePerKwh', { min: 0.1, max: 1000 })
      out.electricity.billAmount = billAmount
      out.electricity.ratePerKwh = ratePerKwh
      out.quantity = round(billAmount / ratePerKwh, 2)
    } else {
      out.quantity = num(body.quantity, 'quantity', { min: 1, max: 100000 })
    }
    out.electricity.acHours = num(e.acHours, 'acHours', { min: 0, max: 24, required: false })
    out.electricity.fanHours = num(e.fanHours, 'fanHours', { min: 0, max: 24, required: false })
  }
  return out
}

export function toPublicActivity(a) {
  return {
    id: a._id.toString(),
    category: a.category,
    type: a.type,
    date: a.date.toISOString().slice(0, 10),
    quantity: a.quantity,
    unit: a.unit,
    trips: a.trips || 1,
    electricity: a.category === 'electricity' ? {
      inputMode: a.electricity?.inputMode ?? 'kwh',
      billAmount: a.electricity?.billAmount ?? null,
      ratePerKwh: a.electricity?.ratePerKwh ?? null,
      acHours: a.electricity?.acHours ?? null,
      fanHours: a.electricity?.fanHours ?? null,
    } : undefined,
    emissionKg: a.emissionKg,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  }
}

async function writeRecord(activity, calc) {
  await EmissionRecord.findOneAndUpdate(
    { activityId: activity._id },
    {
      $set: {
        userId: activity.userId,
        category: activity.category,
        type: activity.type,
        date: activity.date,
        activityAmount: calc.amount,
        kgCO2e: calc.kgCO2e,
        factor: { key: calc.factor.key, value: calc.factor.value, unit: calc.factor.unit, version: calc.factor.version },
        calculatedAt: new Date(),
      },
    },
    { upsert: true },
  )
}

export async function createActivity(userId, input) {
  const calc = await calculateEmission(input)
  const activity = await Activity.create({
    ...input,
    userId,
    emissionKg: calc.kgCO2e,
    emissionFactorId: calc.factor._id,
  })
  await writeRecord(activity, calc)
  await recomputeMonths(userId, [activity.date])
  return activity
}

export async function findOwnActivity(userId, id) {
  if (!mongoose.isValidObjectId(id)) throw notFound('ACTIVITY_NOT_FOUND')
  const activity = await Activity.findOne({ _id: id, userId })
  if (!activity) throw notFound('ACTIVITY_NOT_FOUND')
  return activity
}

export async function updateActivity(userId, id, input) {
  const activity = await findOwnActivity(userId, id)
  if (input.category !== activity.category) throw badRequest('VALIDATION', { field: 'category', rule: 'immutable' })
  const previousDate = activity.date
  const calc = await calculateEmission(input)
  activity.set({ ...input, emissionKg: calc.kgCO2e, emissionFactorId: calc.factor._id })
  await activity.save()
  await writeRecord(activity, calc) // recalculated emission replaces the old record
  await recomputeMonths(userId, [previousDate, activity.date])
  return activity
}

export async function deleteActivity(userId, id) {
  const activity = await findOwnActivity(userId, id)
  await EmissionRecord.deleteOne({ activityId: activity._id })
  await activity.deleteOne()
  await recomputeMonths(userId, [activity.date])
}

/* "Restore demo data" (Profile): replace the user's records with an 8-week sample dataset. */
export async function restoreDemoData(userId, today) {
  const end = clientToday(today)
  const existing = await Activity.find({ userId }, { date: 1 })
  await EmissionRecord.deleteMany({ userId })
  await Activity.deleteMany({ userId })

  const day = (offset) => new Date(end.getTime() - offset * 86400000)
  const iso = (d) => d.toISOString().slice(0, 10)
  const plans = []
  const meals = ['chicken', 'fish', 'veg', 'beef', 'fish', 'veg', 'chicken']
  for (let i = 55; i >= 0; i--) {
    const d = day(i)
    const dow = d.getUTCDay()
    if (dow >= 0 && dow <= 4) plans.push({ category: 'transport', type: 'bus', date: iso(d), quantity: 12, trips: 2 })
    if (dow === 3) plans.push({ category: 'transport', type: 'car', date: iso(d), quantity: 20, trips: 1 })
    if (dow === 2) plans.push({ category: 'transport', type: 'metro', date: iso(d), quantity: 10, trips: 2 })
    if (dow === 4) plans.push({ category: 'transport', type: 'cng', date: iso(d), quantity: 8, trips: 1 })
    if (dow === 0) {
      const kwh = i < 7 ? 66 : 44 + ((i * 7) % 7)
      plans.push({ category: 'electricity', date: iso(d), quantity: kwh, electricity: { inputMode: 'kwh', acHours: i < 7 ? 5 : 2, fanHours: 8 } })
    }
    plans.push({ category: 'food', type: meals[i % meals.length], date: iso(d), quantity: 1 })
    if (i % 3 === 0) plans.push({ category: 'food', type: 'veg', date: iso(d), quantity: 1 })
  }

  /*
   * #59: saving 147 activities one by one took ~106 s on Render → Atlas. Now each factor is looked up once,
   * and all activities, then all their emission records, are saved in two insertMany calls (same values).
   */
  const factorCache = {}
  const factorFor = async (category, type) => {
    const key = `${category}.${type}`
    if (!(key in factorCache)) factorCache[key] = await getActiveFactor(category, type)
    if (!factorCache[key]) throw badRequest('FACTOR_MISSING', { category, type })
    return factorCache[key]
  }

  const rows = []
  for (const p of plans) {
    const input = parseActivityInput(p, iso(end))
    const factor = await factorFor(input.category, input.type)
    const amount = activityAmount(input)
    rows.push({ input, factor, amount: round(amount, 4), kgCO2e: round(amount * factor.value, 4) })
  }

  const activities = await Activity.insertMany(
    rows.map((r) => ({ ...r.input, userId, emissionKg: r.kgCO2e, emissionFactorId: r.factor._id })),
  )
  await EmissionRecord.insertMany(
    activities.map((a, i) => ({
      userId,
      activityId: a._id,
      category: a.category,
      type: a.type,
      date: a.date,
      activityAmount: rows[i].amount,
      kgCO2e: rows[i].kgCO2e,
      factor: { key: rows[i].factor.key, value: rows[i].factor.value, unit: rows[i].factor.unit, version: rows[i].factor.version },
      calculatedAt: new Date(),
    })),
  )
  await recomputeMonths(userId, [...existing.map((a) => a.date), ...plans.map((p) => new Date(p.date + 'T00:00:00Z'))])
  return plans.length
}
