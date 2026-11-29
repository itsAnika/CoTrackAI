/*
 * Frontend-only mock API: lets us run and view the client before the backend exists.
 * Turned ON by default. To call the real Express API instead, put VITE_USE_MOCK=false in client/.env.
 *
 * - Sign in with ANY email + password → a demo user with sample data.
 * - Create account → a brand-new user with no activities (shows the empty states).
 * - The "session" lives in sessionStorage, so it survives a page refresh but not closing the tab.
 * All numbers below are made-up sample values for the UI, not real emission factors.
 */
const SESSION_KEY = 'cotrack.mockSession'
const DAY = 24 * 60 * 60 * 1000

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms)) // so loading states are visible
const isoDay = (d) => d.toISOString().slice(0, 10)

function readSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY))
  } catch {
    return null
  }
}

function startSession(user, isNew) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ user, isNew }))
  return { user }
}

/* Same response shape as the old backend's GET /api/dashboard. */
function dashboardData(isNew) {
  const today = new Date()
  const zero = { transport: 0, electricity: 0, food: 0 }
  const sample = [
    [18, 32, 14], [22, 30, 16], [15, 35, 12], [26, 33, 18],
    [20, 38, 15], [24, 36, 17], [19, 40, 14], [21, 37, 16],
  ]
  const weekly = sample.map(([transport, electricity, food], i) => ({
    end: isoDay(new Date(today.getTime() - (7 - i) * 7 * DAY)),
    ...(isNew ? zero : { transport, electricity, food }),
  }))

  if (isNew) {
    return {
      today: isoDay(today), hasActivity: false, activityCount: 0,
      thisMonth: { totalKg: 0, byCategory: zero },
      lastMonth: { totalKg: 0, hasData: false },
      topCategory: null, weekly, recent: [], goal: null, forecast: null,
    }
  }

  const byCategory = { transport: 84.5, electricity: 151.2, food: 63.8 }
  const totalKg = byCategory.transport + byCategory.electricity + byCategory.food
  const daysAgo = (n) => isoDay(new Date(today.getTime() - n * DAY))
  return {
    today: isoDay(today),
    hasActivity: true,
    activityCount: 42,
    thisMonth: { totalKg, byCategory },
    lastMonth: { totalKg: 322.4, hasData: true },
    topCategory: { category: 'electricity', share: byCategory.electricity / totalKg },
    weekly,
    recent: [
      { id: 'm1', category: 'transport', type: 'bus', quantity: 12, trips: 2, date: daysAgo(0), emissionKg: 2.4 },
      { id: 'm2', category: 'food', type: 'chicken', quantity: 2, date: daysAgo(1), emissionKg: 3.1 },
      { id: 'm3', category: 'electricity', type: 'grid', quantity: 66, date: daysAgo(2), emissionKg: 38.9 },
      { id: 'm4', category: 'transport', type: 'cng', quantity: 8, trips: 1, date: daysAgo(3), emissionKg: 1.7 },
      { id: 'm5', category: 'food', type: 'beef', quantity: 1, date: daysAgo(4), emissionKg: 7.2 },
    ],
    goal: null,
    forecast: null,
  }
}

/* Answers a request the way the real API would, or throws { status, code } like ApiError. */
export async function mockApi(path, { method = 'GET', body } = {}) {
  await wait()
  const session = readSession()
  const fail = (status, code) => Object.assign(new Error(code), { status, code })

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

  if (!session) throw fail(401, 'UNAUTHORIZED')
  if (path === '/auth/me') return { user: session.user }
  if (path === '/dashboard') return dashboardData(session.isNew)

  // Endpoints for pages that aren't built yet.
  throw fail(503, 'SERVER_UNREACHABLE')
}
