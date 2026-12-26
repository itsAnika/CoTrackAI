/*
 * Loads the 3 spike test users from docs/testing/insight_scenarios.md (Asma, Task 05),
 * then reads their notifications and insights and prints whether each scenario passed.
 *
 * Run (with the server running):   node docs/testing/load_insight_users.mjs
 * Another server:                  node docs/testing/load_insight_users.mjs https://your-server/api
 *
 * It only uses the public API, like the app does (no database password needed).
 * If a test user already exists, it logs in and deletes that user's old activities first.
 * The passwords below are dummy values for test accounts only.
 */
const BASE = process.argv[2] || 'http://localhost:5000/api'
const PASSWORD = 'Test-only-123'
const DAY = 86400000

/* The user's "today" as YYYY-MM-DD, and the day `offset` days before it. */
const today = new Date().toLocaleDateString('en-CA') // en-CA formats as YYYY-MM-DD
const daysAgo = (offset) => new Date(Date.parse(`${today}T00:00:00Z`) - offset * DAY).toISOString().slice(0, 10)

/* ---------- the 3 scenarios (8 weeks = days 55 … 0; the latest week = days 6 … 0) ---------- */

// Weekly electricity kWh for weeks 7 … 1 (oldest first): small ups and downs, like real life.
const NORMAL_KWH = [38, 42, 40, 41, 39, 40, 42]
// Bus km per trip for weeks 7 … 1, two trips a day.
const BUS_KM = [10, 11, 10, 9, 10, 11, 10]

/* Activities for one user. latestKwh / latestFood change only the latest week (week 0). */
function plan({ latestKwh, latestBeefEveryDay, beefOncePerWeek }) {
  const list = []
  for (let offset = 55; offset >= 0; offset--) {
    const week = Math.floor(offset / 7) // 0 = latest week
    const date = daysAgo(offset)
    const busKm = week === 0 ? 10 : BUS_KM[7 - week]
    list.push({ category: 'transport', type: 'bus', date, quantity: busKm, trips: 2 })
    list.push({ category: 'transport', type: 'rickshaw', date, quantity: 2, trips: 1 })

    // Food: one meal a day. Beef only where the scenario says so; otherwise vegetables/lentils.
    let meal = 'veg'
    if (week === 0 && latestBeefEveryDay) meal = 'beef'
    else if (week > 0 && beefOncePerWeek && offset % 7 === 4) meal = 'beef'
    list.push({ category: 'food', type: meal, date, quantity: 1 })

    // Electricity: one meter reading a week (on days 2, 9, 16 …).
    if (offset % 7 === 2) {
      const kwh = week === 0 ? latestKwh : NORMAL_KWH[7 - week]
      list.push({ category: 'electricity', date, quantity: kwh, electricity: { inputMode: 'kwh' } })
    }
  }
  return list
}

const SCENARIOS = [
  {
    name: 'Steady Sadia', email: 'steady.user@example.com',
    activities: plan({ latestKwh: 40 }),
    expect: { spikes: [], notifications: [] },
  },
  {
    name: 'Electric Emon', email: 'electricity.spike@example.com',
    activities: plan({ latestKwh: 90 }), // a heatwave week: AC all day
    expect: { spikes: ['electricity'], notifications: ['anomaly:electricity'] },
  },
  {
    name: 'Foodie Farhan', email: 'food.spike@example.com',
    activities: plan({ latestKwh: 40, beefOncePerWeek: true, latestBeefEveryDay: true }), // an Eid week
    expect: { spikes: ['food'], notifications: ['anomaly:food', 'tip'] },
  },
]

/* ---------- small API helper (keeps the login cookie, like a browser) ---------- */

let cookie = ''
async function api(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'coTrack', // the API's CSRF guard
      ...(body && { 'Content-Type': 'application/json' }),
      ...(cookie && { Cookie: cookie }),
    },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error(`Cannot reach ${BASE}. Is the server running? (cd server, then npm run dev)`)
  })
  const setCookie = res.headers.getSetCookie?.().find((c) => c.startsWith('cotrack_session='))
  if (setCookie) cookie = setCookie.split(';')[0]
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${data?.error?.code ?? ''}`)
  return data
}

async function signIn(s) {
  cookie = ''
  try {
    await api('POST', '/auth/register', { name: s.name, email: s.email, password: PASSWORD })
  } catch (err) {
    if (!String(err.message).includes('EMAIL_TAKEN')) throw err
    await api('POST', '/auth/login', { email: s.email, password: PASSWORD })
    // Remove the old activities so every run starts clean.
    for (;;) {
      const { items } = await api('GET', '/activities?limit=200')
      if (!items.length) break
      for (const a of items) await api('DELETE', `/activities/${a.id}`)
    }
  }
}

/* ---------- run ---------- */

const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())
let allPassed = true
console.log(`Server: ${BASE}   today: ${today}\n`)

for (const s of SCENARIOS) {
  await signIn(s)
  for (const a of s.activities) await api('POST', '/activities', { ...a, today })

  const ins = await api('GET', `/insights?today=${today}`)
  const { notifications } = await api('GET', `/notifications?today=${today}`)
  const spikes = ins.anomalies.map((a) => a.category)
  // "anomaly:electricity" for spikes, otherwise just the type ("goal", "tip")
  const kinds = notifications.map((n) => (n.type === 'anomaly' ? `anomaly:${n.category}` : n.type))
  const pass = same(spikes, s.expect.spikes) && same(kinds, s.expect.notifications)
  allPassed &&= pass

  console.log(`${pass ? 'PASS' : 'FAIL'}  ${s.name} <${s.email}>  (${s.activities.length} activities, ${ins.weeksOfData} weeks)`)
  console.log(`      spikes:        ${spikes.join(', ') || 'none'}   (expected: ${s.expect.spikes.join(', ') || 'none'})`)
  console.log(`      notifications: ${kinds.join(', ') || 'none'}   (expected: ${s.expect.notifications.join(', ') || 'none'})`)
  for (const a of ins.anomalies) {
    console.log(`      ${a.category}: observed ${a.observedKg} kg, usual ${a.expectedKg} kg, std ${a.stdKg}, threshold ${a.thresholdKg} kg`)
    console.log(`      "${a.explanation}"`)
  }
  for (const n of notifications) console.log(`      → ${n.title}: ${n.text}`)
  const last = ins.weekly.at(-1)
  if (last) console.log(`      latest week kg: transport ${last.transport}, electricity ${last.electricity}, food ${last.food}`)
  console.log('')
}

console.log(allPassed ? 'All 3 scenarios passed.' : 'Some scenarios FAILED: see above.')
console.log(`Sign in on the site with any of the emails above and the password "${PASSWORD}" to see their pages.`)
process.exitCode = allPassed ? 0 : 1
