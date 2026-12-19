import mongoose from 'mongoose'
import { CarbonSummary } from '../models/CarbonSummary.js'
import { MonthlyGoal } from '../models/MonthlyGoal.js'
import { badRequest } from '../utils/http.js'
import { round } from './calculation.js'
import { monthKey } from './summary.js'

const prevMonthKey = (today) => monthKey(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1)))

/* A month's total kg CO2e for one user, from carbon_summaries (0 when nothing was logged). */
async function monthTotalKg(userId, key) {
  const s = await CarbonSummary.findOne({ userId: new mongoose.Types.ObjectId(userId), period: 'month', periodKey: key })
  return round(s?.totalKg || 0, 4)
}

/*
 * The goal as the API returns it (GET/PUT /api/goals/current and dashboard.goal), or null if there is none.
 * targetKg     the kg CO2e limit for the month
 * usedKg       kg CO2e logged so far this month
 * percentUsed  usedKg as a % of targetKg (null when the target is 0 kg and something was logged)
 * reductionPct how far the target is below last month (null without a last-month total)
 */
export function goalSummary(goal, usedKg) {
  if (!goal) return null
  const baselineKg = round(goal.baselineKg || 0, 4)
  const targetKg = goal.goalType === 'percent' ? round(baselineKg * (1 - goal.goalValue / 100), 4) : round(goal.goalValue, 4)
  const used = round(usedKg || 0, 4)
  let percentUsed = 0
  if (targetKg > 0) percentUsed = round((used / targetKg) * 100, 1)
  else if (used > 0) percentUsed = null
  return {
    month: goal.month,
    goalType: goal.goalType,
    goalValue: goal.goalValue,
    baselineKg,
    targetKg,
    usedKg: used,
    percentUsed,
    reductionPct: baselineKg > 0 ? round(((baselineKg - targetKg) / baselineKg) * 100, 1) : null,
    status: used > targetKg ? 'above' : 'on_track',
    updatedAt: goal.updatedAt ? new Date(goal.updatedAt).toISOString() : null,
  }
}

/* This month's goal for the signed-in user. Pass usedKg when the caller already has the month total. */
export async function getCurrentGoal(userId, today, usedKg) {
  const key = monthKey(today)
  const goal = await MonthlyGoal.findOne({ user: new mongoose.Types.ObjectId(userId), month: key })
  if (!goal) return null
  return goalSummary(goal, usedKg ?? (await monthTotalKg(userId, key)))
}

/* Create or replace this month's goal (one per user per month). input = { goalType, goalValue } (already validated). */
export async function setCurrentGoal(userId, today, input) {
  const uid = new mongoose.Types.ObjectId(userId)
  const key = monthKey(today)
  const baselineKg = await monthTotalKg(userId, prevMonthKey(today))
  // A % goal is measured against last month; without a last-month total there is nothing to cut from.
  if (input.goalType === 'percent' && !(baselineKg > 0)) {
    throw badRequest('VALIDATION', { field: 'goalType', rule: 'noBaseline' })
  }
  const goal = await MonthlyGoal.findOneAndUpdate(
    { user: uid, month: key },
    { $set: { goalType: input.goalType, goalValue: input.goalValue, baselineKg } },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
  )
  return goalSummary(goal, await monthTotalKg(userId, key))
}
