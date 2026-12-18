import { badRequest } from './http.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function str(value, field, { min = 0, max = 500, required = true } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw badRequest('VALIDATION', { field, rule: 'required' })
    return null
  }
  if (typeof value !== 'string') throw badRequest('VALIDATION', { field, rule: 'type' })
  const v = value.trim()
  if (v.length < min) throw badRequest('VALIDATION', { field, rule: 'min', min })
  if (v.length > max) throw badRequest('VALIDATION', { field, rule: 'max', max })
  return v
}

export function email(value, field = 'email') {
  const v = str(value, field, { max: 254 })
  if (!EMAIL_RE.test(v)) throw badRequest('VALIDATION', { field, rule: 'email' })
  return v.toLowerCase()
}

export function num(value, field, { min = -Infinity, max = Infinity, required = true, integer = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw badRequest('VALIDATION', { field, rule: 'required' })
    return null
  }
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) throw badRequest('VALIDATION', { field, rule: 'number' })
  if (integer && !Number.isInteger(n)) throw badRequest('VALIDATION', { field, rule: 'integer' })
  if (n < min) throw badRequest('VALIDATION', { field, rule: 'min', min })
  if (n > max) throw badRequest('VALIDATION', { field, rule: 'max', max })
  return n
}

export function oneOf(value, field, allowed, { required = true } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw badRequest('VALIDATION', { field, rule: 'required' })
    return null
  }
  if (!allowed.includes(value)) throw badRequest('VALIDATION', { field, rule: 'oneOf' })
  return value
}

/* "YYYY-MM-DD" → Date at UTC midnight. Rejects impossible dates. */
export function isoDay(value, field) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) throw badRequest('VALIDATION', { field, rule: 'date' })
  const d = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) {
    throw badRequest('VALIDATION', { field, rule: 'date' })
  }
  return d
}

/* Client "today" (user's local calendar day). Falls back to server UTC day; must be within ±1 day of server time. */
export function clientToday(value) {
  const serverDay = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z')
  if (!value) return serverDay
  const d = isoDay(value, 'today')
  const diffDays = Math.abs(d - serverDay) / 86400000
  return diffDays <= 1 ? d : serverDay
}

/* Monthly goal (PUT /api/goals/current): percent 1–100, or a kg cap above 0. */
export function goalInput(body) {
  const goalType = oneOf(body?.goalType, 'goalType', ['percent', 'kg_cap'])
  const goalValue = goalType === 'percent'
    ? num(body?.goalValue, 'goalValue', { min: 1, max: 100 })
    : num(body?.goalValue, 'goalValue', { min: 0, max: 1000000 })
  if (goalType === 'kg_cap' && !(goalValue > 0)) throw badRequest('VALIDATION', { field: 'goalValue', rule: 'min', min: 0 })
  return { goalType, goalValue: round2(goalValue) }
}

const round2 = (n) => Math.round(n * 100) / 100
