/*
 * Client for the ML forecast service (ml-service/, Task 05): POST ML_SERVICE_URL/forecast.
 *
 * It never throws. If the service is not configured, asleep (timeout) or answers with an error,
 * it returns the BASELINE instead — last week's total — with fallback: true and a reason,
 * so the dashboard and insights keep working.
 */
import { env } from '../config/env.js'
import { round } from './calculation.js'

/* What the ML service accepts: 1–104 weeks, oldest first, exactly 7 days apart. */
export const ML_MAX_WEEKS = 104

const totalOf = (w) => w.transport + w.electricity + w.food

/* Weekly totals (as built by services/insights.js) → the ML service's request body. */
export function toMlPayload(weeks) {
  return {
    weeks: weeks.slice(-ML_MAX_WEEKS).map((w) => ({
      week_start: w.weekStart,
      transport_kg: round(w.transport, 4),
      electricity_kg: round(w.electricity, 4),
      food_kg: round(w.food, 4),
    })),
  }
}

function fallback(baselineKg, reason) {
  return { predictedKg: baselineKg, baselineKg, modelVersion: 'fallback-last-week', fallback: true, reason }
}

/*
 * Forecast the week after the last entry of `weeks` (at least one week, oldest first).
 * Returns { predictedKg, baselineKg, modelVersion, fallback, reason }.
 * Options are for tests: another url, timeout or fetch function.
 */
export async function forecastNextWeek(weeks, { url = env.mlServiceUrl, timeoutMs = env.mlTimeoutMs, fetchImpl = fetch } = {}) {
  const baselineKg = round(totalOf(weeks[weeks.length - 1]), 2)
  if (!url) return fallback(baselineKg, 'ML_NOT_CONFIGURED')

  try {
    const res = await fetchImpl(`${url}/forecast`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(toMlPayload(weeks)),
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!res.ok) {
      console.warn(`[ml] forecast service answered HTTP ${res.status}; using the baseline`)
      return fallback(baselineKg, 'ML_ERROR')
    }
    const data = await res.json()
    const ok = Number.isFinite(data?.predicted_kg) && data.predicted_kg >= 0 && Number.isFinite(data?.baseline_kg) && typeof data?.model_version === 'string'
    if (!ok) {
      console.warn('[ml] forecast service sent an unexpected answer; using the baseline')
      return fallback(baselineKg, 'ML_ERROR')
    }
    return {
      predictedKg: round(data.predicted_kg, 2),
      baselineKg: round(data.baseline_kg, 2),
      modelVersion: data.model_version,
      fallback: false,
      reason: null,
    }
  } catch (err) {
    const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError'
    console.warn(`[ml] forecast service ${timedOut ? `did not answer within ${timeoutMs} ms` : 'is unreachable'}; using the baseline`)
    return fallback(baselineKg, timedOut ? 'ML_TIMEOUT' : 'ML_ERROR')
  }
}
