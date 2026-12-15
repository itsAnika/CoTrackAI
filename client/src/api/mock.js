/*
 * Frontend-only mock API: lets us run and view the client before the backend exists.
 * Turned ON by default. To call the real Express API instead, put VITE_USE_MOCK=false in client/.env.
 *
 * - Sign in with ANY email + password → a demo user with ~2 months of sample activities.
 * - Create account → a brand-new user with no activities (shows the empty states).
 * - Everything (activities, profile) lives in sessionStorage: it survives a page refresh,
 *   and is wiped when you sign out or close the tab.
 * Factor values are the old prototype's placeholder numbers, NOT researched Bangladesh factors.
 */
const SESSION_KEY = 'cotrack.mockSession'
const DAY = 24 * 60 * 60 * 1000
const CATS = ['transport', 'electricity', 'food']

const FACTORS = [
  ['transport', 'walk', 0, 'km'], ['transport', 'cycle', 0, 'km'], ['transport', 'rickshaw', 0, 'km'],
  ['transport', 'metro', 0.02, 'km'], ['transport', 'bus', 0.03, 'km'], ['transport', 'cng', 0.08, 'km'],
  ['transport', 'motorbike', 0.09, 'km'], ['transport', 'car', 0.18, 'km'],
  ['electricity', 'grid', 0.67, 'kWh'],
  ['food', 'veg', 0.5, 'meal'], ['food', 'fish', 1.1, 'meal'], ['food', 'chicken', 1.4, 'meal'], ['food', 'beef', 5.5, 'meal'],
].map(([category, activity, value, unit]) => ({
  id: `${category}.${activity}`, category, activity, value, unit, country: 'Bangladesh', year: 2026, source: null,
}))

/* ---------- small helpers ---------- */
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms)) // so loading states are visible
const round = (n, d = 4) => Math.round(n * 10 ** d) / 10 ** d
const pad = (n) => String(n).padStart(2, '0')
const localDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const parseDay = (s) => new Date(`${s}T00:00:00`)
const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / DAY)
const fail = (status, code, details) => Object.assign(new Error(code), { status, code, details })

const factorFor = (category, type) => FACTORS.find((f) => f.category === category && f.activity === (category === 'electricity' ? 'grid' : type))

/* The calculation: kg CO₂e = quantity × factor (× trips for transport). */
function emissionOf(a) {
  const f = factorFor(a.category, a.type)
  return round(a.quantity * (a.category === 'transport' ? a.trips || 1 : 1) * (f?.value ?? 0))
}

/* ---------- session (the fake "database") ---------- */
function load() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY))
  } catch {
    return null
  }
}
const save = (db) => sessionStorage.setItem(SESSION_KEY, JSON.stringify(db))

function makeActivity(db, fields) {
  const a = { ...fields, id: `a${db.nextId++}`, createdAt: new Date().toISOString() }
  if (a.category !== 'transport') delete a.trips
  a.unit = { transport: 'km', electricity: 'kWh', food: 'meal' }[a.category]
  a.emissionKg = emissionOf(a)
  return a
}

/* About two months of realistic-looking sample entries ending today. */
function demoActivities(db) {
  const today = new Date()
  const list = []
  const modes = ['bus', 'cng', 'rickshaw', 'car', 'metro', 'bus', 'motorbike']
  const meals = ['chicken', 'fish', 'veg', 'beef', 'chicken', 'fish']
  for (let i = 59; i >= 0; i--) {
    const date = localDay(new Date(today.getTime() - i * DAY))
    if (i % 2 === 0) list.push(makeActivity(db, { category: 'transport', type: modes[i % modes.length], quantity: 6 + (i % 5) * 3, trips: 2, date }))
    if (i % 3 === 0) list.push(makeActivity(db, { category: 'food', type: meals[i % meals.length], quantity: 1 + (i % 2), date }))
    if (i % 7 === 0) {
      list.push(makeActivity(db, {
        category: 'electricity', type: 'grid', quantity: 40 + (i % 4) * 6, date,
        electricity: { inputMode: 'kwh', billAmount: null, ratePerKwh: null, acHours: 3, fanHours: 8 },
      }))
    }
  }
  return list
}

function startSession(user, isNew) {
  const db = { user: { ...user, profile: { division: null, householdSize: null, transportModes: [] } }, nextId: 1, activities: [] }
  if (!isNew) db.activities = demoActivities(db)
  save(db)
  return { user: db.user }
}

/* ---------- read models (same shapes as the old backend) ---------- */
const newestFirst = (a, b) => (b.date === a.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date))

function lastDaysKg(list, today, days) {
  return round(list.filter((a) => { const d = daysBetween(a.date, today); return d >= 0 && d < days }).reduce((s, a) => s + a.emissionKg, 0))
}

function monthTotals(list, key) {
  const byCategory = { transport: 0, electricity: 0, food: 0 }
  const rows = list.filter((a) => a.date.startsWith(key))
  rows.forEach((a) => { byCategory[a.category] += a.emissionKg })
  CATS.forEach((c) => { byCategory[c] = round(byCategory[c]) })
  return { key, totalKg: round(rows.reduce((s, a) => s + a.emissionKg, 0)), byCategory, hasData: rows.length > 0 }
}

function dashboard(db, today) {
  const list = db.activities
  const t = parseDay(today)
  const thisKey = today.slice(0, 7)
  const lastKey = localDay(new Date(t.getFullYear(), t.getMonth() - 1, 1)).slice(0, 7)
  const thisMonth = monthTotals(list, thisKey)
  const lastMonth = monthTotals(list, lastKey)
  const top = thisMonth.totalKg > 0 ? CATS.reduce((a, b) => (thisMonth.byCategory[b] > thisMonth.byCategory[a] ? b : a)) : null

  // 8 weekly buckets; the last one ends today
  const weekly = Array.from({ length: 8 }, (_, i) => ({ end: localDay(new Date(t.getTime() - (7 - i) * 7 * DAY)), transport: 0, electricity: 0, food: 0 }))
  list.forEach((a) => {
    const idx = 7 - Math.floor(daysBetween(a.date, today) / 7)
    if (idx >= 0 && idx < 8) weekly[idx][a.category] = round(weekly[idx][a.category] + a.emissionKg)
  })

  return {
    today, hasActivity: list.length > 0, activityCount: list.length,
    thisMonth: { key: thisKey, totalKg: thisMonth.totalKg, byCategory: thisMonth.byCategory },
    lastMonth: { key: lastKey, totalKg: lastMonth.totalKg, hasData: lastMonth.hasData },
    topCategory: top ? { category: top, share: thisMonth.byCategory[top] / thisMonth.totalKg } : null,
    weekly,
    recent: [...list].sort(newestFirst).slice(0, 5),
    goal: null, forecast: null,
  }
}

function monthly(list) {
  const groups = {}
  list.forEach((a) => {
    const key = `${a.date.slice(0, 7)}|${a.category}`
    const g = (groups[key] ||= { month: a.date.slice(0, 7), category: a.category, kg: 0, amount: 0, count: 0 })
    g.kg = round(g.kg + a.emissionKg)
    g.amount = round(g.amount + a.quantity * (a.trips || 1), 2)
    g.count += 1
  })
  return Object.values(groups).sort((a, b) => b.month.localeCompare(a.month) || a.category.localeCompare(b.category))
}

/* ---------- writing activities (with the same checks the API makes) ---------- */
function validActivity(body, today) {
  const category = body?.category
  if (!CATS.includes(category)) throw fail(400, 'VALIDATION', { field: 'category' })
  if (!body.date) throw fail(400, 'VALIDATION', { field: 'date' })
  if (body.date > (body.today || today)) throw fail(400, 'VALIDATION', { field: 'date', rule: 'future' })

  let quantity = Number(body.quantity)
  let electricity
  if (category === 'electricity') {
    const e = body.electricity || {}
    if (e.inputMode === 'bill') {
      const bill = Number(e.billAmount)
      const rate = Number(e.ratePerKwh)
      if (!(bill > 0)) throw fail(400, 'VALIDATION', { field: 'billAmount' })
      if (!(rate > 0)) throw fail(400, 'VALIDATION', { field: 'ratePerKwh' })
      quantity = round(bill / rate, 2)
    }
    const opt = (v) => (v === null || v === undefined || v === '' ? null : Number(v))
    electricity = { inputMode: e.inputMode || 'kwh', billAmount: opt(e.billAmount), ratePerKwh: opt(e.ratePerKwh), acHours: opt(e.acHours), fanHours: opt(e.fanHours) }
  } else if (!factorFor(category, body.type)) {
    throw fail(400, 'VALIDATION', { field: 'type' })
  }
  if (!(quantity > 0)) throw fail(400, 'VALIDATION', { field: 'quantity' })

  const trips = category === 'transport' ? Number(body.trips) || 1 : undefined
  if (category === 'transport' && (trips < 1 || trips > 20)) throw fail(400, 'VALIDATION', { field: 'trips' })

  return { category, type: category === 'electricity' ? 'grid' : body.type, date: body.date, quantity, trips, ...(electricity && { electricity }) }
}

/* ---------- the router ---------- */
export async function mockApi(path, { method = 'GET', body, query = {} } = {}) {
  await wait()
  const today = query.today || body?.today || localDay(new Date())

  if (path === '/auth/login' && method === 'POST') {
    return startSession({ id: 'demo', name: 'Demo User', email: body?.email }, false)
  }
  if (path === '/auth/register' && method === 'POST') {
    return startSession({ id: 'new', name: body?.name, email: body?.email }, true)
  }
  if (path === '/auth/logout' && method === 'POST') {
    sessionStorage.removeItem(SESSION_KEY)
    return { ok: true }
  }

  const db = load()
  if (!db) throw fail(401, 'UNAUTHORIZED')

  if (path === '/auth/me') return { user: db.user }
  if (path === '/dashboard') return dashboard(db, today)
  if (path === '/factors') return { factors: FACTORS }

  if (path === '/profile') {
    if (method === 'PUT') {
      if (!body?.name || body.name.trim().length < 2) throw fail(400, 'VALIDATION', { field: 'name' })
      const hh = body.householdSize === null || body.householdSize === '' ? null : Number(body.householdSize)
      if (hh !== null && !(hh >= 1 && hh <= 20)) throw fail(400, 'VALIDATION', { field: 'householdSize' })
      db.user = {
        ...db.user, name: body.name.trim(), email: body.email,
        profile: { division: body.division || null, householdSize: hh, transportModes: body.transportModes || [] },
      }
      save(db)
    }
    return { user: db.user }
  }

  if (path === '/activities' && method === 'GET') {
    const list = db.activities.filter((a) => !query.category || a.category === query.category).sort(newestFirst)
    return { items: list.slice(0, Number(query.limit) || 40), total: list.length, last30Kg: lastDaysKg(list, today, 30) }
  }
  if (path === '/activities' && method === 'POST') {
    const a = makeActivity(db, validActivity(body, today))
    db.activities.push(a)
    save(db)
    return { activity: a }
  }
  if (path === '/activities/monthly') {
    return { items: monthly(db.activities.filter((a) => !query.category || a.category === query.category)) }
  }
  if (path === '/activities/demo' && method === 'POST') {
    db.activities = demoActivities(db)
    save(db)
    return { count: db.activities.length }
  }

  const match = path.match(/^\/activities\/([^/]+)$/)
  if (match) {
    const i = db.activities.findIndex((a) => a.id === match[1])
    if (i === -1) throw fail(404, 'NOT_FOUND')
    if (method === 'GET') return { activity: db.activities[i] }
    if (method === 'DELETE') {
      db.activities.splice(i, 1)
      save(db)
      return { ok: true }
    }
    if (method === 'PUT') {
      const old = db.activities[i]
      const updated = { ...old, ...validActivity({ ...body, category: old.category }, today), updatedAt: new Date().toISOString() }
      updated.emissionKg = emissionOf(updated)
      db.activities[i] = updated
      save(db)
      return { activity: updated }
    }
  }

  // Endpoints for features that aren't built yet (forecast, goal, report …).
  throw fail(503, 'SERVER_UNREACHABLE')
}
