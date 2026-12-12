import { badRequest } from '../utils/http.js'
import { getActiveFactor } from './factors.js'

/*
 * Carbon emission calculation engine.
 *   Transport:   distance per trip (km) × trips × factor (kg CO2e/km) for the mode
 *   Electricity: kWh (entered, or bill ÷ rate) × Bangladesh grid factor (kg CO2e/kWh)
 *   Food:        number of meals × factor (kg CO2e/meal) for the meal category
 */
export const round = (n, d = 4) => Math.round(n * 10 ** d) / 10 ** d

export function activityAmount(activity) {
  if (activity.category === 'transport') return activity.quantity * (activity.trips || 1)
  return activity.quantity
}

export async function calculateEmission(activity) {
  const factor = await getActiveFactor(activity.category, activity.type)
  if (!factor) throw badRequest('FACTOR_MISSING', { category: activity.category, type: activity.type })
  const amount = activityAmount(activity)
  return {
    amount: round(amount, 4),
    kgCO2e: round(amount * factor.value, 4),
    factor,
  }
}
