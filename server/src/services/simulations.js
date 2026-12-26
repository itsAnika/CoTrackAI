import { TYPES } from '../models/Activity.js'
import { SimulationRun } from '../models/SimulationRun.js'
import { badRequest } from '../utils/http.js'
import { oneOf, str } from '../utils/validate.js'
import { findOwnActivity } from './activities.js'
import { activityAmount, round } from './calculation.js'
import { getActiveFactor } from './factors.js'

/*
 * POST /api/simulations — What-If simulator (Task 08).
 * body = { activityId, altType }  (the playbook's activity_id / alt_subtype are accepted too)
 * Works out before / after / saving for one of the user's own activities and saves the run.
 * It only READS the activity: the activity and its emission record stay exactly as they were.
 */
export async function runSimulation(userId, body) {
  const activityId = str(body?.activityId ?? body?.activity_id, 'activityId', { max: 50 })
  const activity = await findOwnActivity(userId, activityId) // 404 if it isn't this user's activity

  const altType = oneOf(body?.altType ?? body?.alt_subtype, 'altType', TYPES[activity.category])
  if (altType === activity.type) throw badRequest('VALIDATION', { field: 'altType', rule: 'same' })

  const alt = await getActiveFactor(activity.category, altType)
  if (!alt) throw badRequest('FACTOR_MISSING', { category: activity.category, type: altType })
  // Units must match (km with km, meal with meal), otherwise the comparison makes no sense.
  if (alt.unit !== activity.unit) throw badRequest('VALIDATION', { field: 'altType', rule: 'unit' })

  const amount = activityAmount(activity) // km × trips, or meals
  const beforeKg = round(activity.emissionKg, 2)
  const afterKg = round(amount * alt.value, 2)
  const savingKg = round(beforeKg - afterKg, 2)

  const run = await SimulationRun.create({
    user: userId,
    activityId: activity._id,
    category: activity.category,
    fromType: activity.type,
    altType,
    amount: round(amount, 2),
    unit: activity.unit,
    beforeKg,
    afterKg,
    savingKg,
  })
  return toPublicSimulation(run)
}

function toPublicSimulation(run) {
  return {
    id: run._id.toString(),
    activityId: run.activityId.toString(),
    category: run.category,
    fromType: run.fromType,
    altType: run.altType,
    amount: run.amount,
    unit: run.unit,
    beforeKg: run.beforeKg,
    afterKg: run.afterKg,
    savingKg: run.savingKg,
    savingPct: run.beforeKg > 0 ? round((run.savingKg / run.beforeKg) * 100, 1) : null,
    createdAt: run.createdAt.toISOString(),
  }
}
