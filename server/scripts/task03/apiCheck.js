/*
 * Task 03 — real API test of every endpoint marked "Works" in server/README.md, with TWO accounts.
 *
 *   1. Start the server (npm run dev) with your own server/.env pointing at MongoDB Atlas.
 *   2. node scripts/task03/apiCheck.js [--base http://localhost:5000]
 *
 * It talks to the API exactly like the frontend does (cookie session + X-Requested-With: coTrack header).
 * It creates 2 NEW test accounts named task03.<time>.a@example.com and task03.<time>.b@example.com
 * (example.com never receives mail) with random passwords that are not printed or saved.
 * It never touches any other account. The test accounts and their activities stay in the database.
 * Exit code 0 = every check passed.
 */
import crypto from 'node:crypto'

const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : dflt }
const BASE = `${arg('--base', 'http://localhost:5000').replace(/\/$/, '')}/api`

let passed = 0
let failed = 0
function check(ok, text) {
  if (ok) passed += 1
  else failed += 1
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${text}`)
}
const round = (n, d = 4) => Math.round(n * 10 ** d) / 10 ** d
const pad = (n) => String(n).padStart(2, '0')
const d = new Date()
const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` // the user's local day, like the frontend sends

/* One signed-in browser: keeps its own session cookie. */
function client() {
  let cookie = ''
  return async function call(method, path, body, { appHeader = true } = {}) {
    const headers = { 'Content-Type': 'application/json' }
    if (appHeader) headers['X-Requested-With'] = 'coTrack'
    if (cookie) headers.cookie = cookie
    const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined })
    const set = res.headers.get('set-cookie')
    if (set) cookie = set.split(';')[0]
    return { status: res.status, json: await res.json().catch(() => null) }
  }
}

const stamp = Date.now()
const A = { name: 'Task03 Tester A', email: `task03.${stamp}.a@example.com`, password: crypto.randomBytes(18).toString('base64url') }
const B = { name: 'Task03 Tester B', email: `task03.${stamp}.b@example.com`, password: crypto.randomBytes(18).toString('base64url') }

async function main() {
  const a = client()
  const b = client()
  const anon = client()

  // ── Server and database ─────────────────────────────────────────────────────────
  const health = await anon('GET', '/health')
  check(health.status === 200 && health.json?.db === 'connected', 'GET /api/health — server up, database connected')
  if (health.json?.db !== 'connected') return

  // ── Protection ──────────────────────────────────────────────────────────────────
  check((await anon('GET', '/activities')).status === 401, 'not signed in → GET /api/activities is refused (401)')
  check((await anon('GET', '/dashboard')).status === 401, 'not signed in → GET /api/dashboard is refused (401)')
  check((await anon('POST', '/auth/register', A, { appHeader: false })).status === 403, 'POST without the X-Requested-With header is refused (403, CSRF guard)')

  // ── Register, session, logout, login ───────────────────────────────────────────
  const reg = await a('POST', '/auth/register', A)
  check(reg.status === 201 && reg.json?.user?.email === A.email && !('passwordHash' in (reg.json?.user || {})), 'POST /api/auth/register — account created, no password hash in the response')
  check((await anon('POST', '/auth/register', A)).status === 409, 'registering the same email again is refused (409)')
  const me1 = await a('GET', '/auth/me')
  check(me1.status === 200 && me1.json?.user?.id === reg.json?.user?.id, 'GET /api/auth/me — session restored from the cookie (what a page reload does)')
  check((await a('POST', '/auth/logout')).status === 200, 'POST /api/auth/logout')
  check((await a('GET', '/auth/me')).status === 401, '…after logout the session is gone (401)')
  check((await a('POST', '/auth/login', { email: A.email, password: `${A.password}x` })).status === 401, 'POST /api/auth/login with a wrong password is refused (401)')
  const login = await a('POST', '/auth/login', { email: A.email, password: A.password })
  check(login.status === 200 && login.json?.user?.id === reg.json?.user?.id, 'POST /api/auth/login — signed in again')
  check((await a('GET', '/auth/me')).status === 200, '…and the session works after login')

  // ── Profile ────────────────────────────────────────────────────────────────────
  const prof0 = await a('GET', '/profile')
  check(prof0.status === 200 && prof0.json?.user?.name === A.name, 'GET /api/profile')
  const newProfile = { name: 'Task03 Tester A2', email: A.email, division: 'dhaka', householdSize: 4, transportModes: ['bus', 'metro'] }
  const put = await a('PUT', '/profile', newProfile)
  check(put.status === 200 && put.json?.user?.profile?.division === 'dhaka', 'PUT /api/profile — profile saved')
  const prof1 = await a('GET', '/profile')
  const p = prof1.json?.user
  check(p?.name === 'Task03 Tester A2' && p.profile.householdSize === 4 && p.profile.transportModes.join() === 'bus,metro', '…and read back from the database unchanged')
  check((await a('PUT', '/profile', { ...newProfile, division: 'nowhere' })).status === 400, 'invalid profile value is refused (400)')

  // ── Emission factors ───────────────────────────────────────────────────────────
  const fac = await a('GET', '/factors')
  const F = Object.fromEntries((fac.json?.factors || []).map((f) => [f.activity, f.value]))
  check(fac.status === 200 && fac.json.factors.length === 13, 'GET /api/factors — 13 active factors')

  // ── Activities: add (transport, electricity kWh and bill, food) ───────────────
  const add = (body) => a('POST', '/activities', { date: today, today, ...body })
  const bus = await add({ category: 'transport', type: 'bus', quantity: 12, trips: 2 })
  check(bus.status === 201 && bus.json.activity.emissionKg === round(24 * F.bus), `Transport: bus 12 km × 2 trips = ${bus.json?.activity?.emissionKg} kg (24 × ${F.bus})`)
  const kwh = await add({ category: 'electricity', quantity: 150, electricity: { inputMode: 'kwh' } })
  check(kwh.status === 201 && kwh.json.activity.emissionKg === round(150 * F.grid), `Electricity: 150 kWh = ${kwh.json?.activity?.emissionKg} kg`)
  const bill = await add({ category: 'electricity', electricity: { inputMode: 'bill', billAmount: 1200, ratePerKwh: 8 } })
  check(bill.status === 201 && bill.json.activity.quantity === 150 && bill.json.activity.emissionKg === round(150 * F.grid), `Electricity: bill 1200 ÷ rate 8 = 150 kWh = ${bill.json?.activity?.emissionKg} kg`)
  const food = await add({ category: 'food', type: 'chicken', quantity: 2 })
  check(food.status === 201 && food.json.activity.emissionKg === round(2 * F.chicken), `Food: 2 chicken meals = ${food.json?.activity?.emissionKg} kg`)
  check((await add({ category: 'transport', type: 'bus', quantity: -5 })).status === 400, 'a negative distance is refused (400)')
  check((await add({ category: 'transport', type: 'plane', quantity: 5 })).status === 400, 'an unknown transport mode is refused (400)')

  // ── Activities: list, one, edit, delete ────────────────────────────────────────
  const list = await a('GET', `/activities?category=transport&today=${today}`)
  check(list.status === 200 && list.json.items.some((x) => x.id === bus.json.activity.id) && typeof list.json.last30Kg === 'number', 'GET /api/activities?category=transport — list with the 30-day total')
  const one = await a('GET', `/activities/${bus.json.activity.id}`)
  check(one.status === 200 && one.json.activity.id === bus.json.activity.id, 'GET /api/activities/:id')
  const edit = await a('PUT', `/activities/${bus.json.activity.id}`, { category: 'transport', type: 'bus', date: today, today, quantity: 20, trips: 2 })
  check(edit.status === 200 && edit.json.activity.emissionKg === round(40 * F.bus), `PUT /api/activities/:id — edited to 20 km × 2, kg recalculated (${edit.json?.activity?.emissionKg})`)
  check((await a('DELETE', `/activities/${food.json.activity.id}`)).status === 200, 'DELETE /api/activities/:id')
  check((await a('GET', `/activities/${food.json.activity.id}`)).status === 404, '…the deleted activity is gone (404)')

  // ── History (daily list and monthly) and Dashboard ─────────────────────────────
  const expected = round(40 * F.bus + 150 * F.grid + 150 * F.grid)
  const all = await a('GET', `/activities?today=${today}`)
  check(all.status === 200 && all.json.total === 3, `History daily list: 3 activities (${all.json?.total})`)
  const monthly = await a('GET', '/activities/monthly')
  const thisMonth = today.slice(0, 7)
  const monthKg = round((monthly.json?.items || []).filter((x) => x.month === thisMonth).reduce((s, x) => s + x.kg, 0))
  check(monthly.status === 200 && monthKg === expected, `History monthly: this month = ${monthKg} kg (expected ${expected})`)
  const dash = await a('GET', `/dashboard?today=${today}`)
  check(dash.status === 200 && dash.json.thisMonth.totalKg === expected && dash.json.activityCount === 3 && dash.json.hasActivity, `GET /api/dashboard — this month ${dash.json?.thisMonth?.totalKg} kg, 3 activities`)
  check(dash.json?.recent?.length === 3 && dash.json.weekly?.length === 8, 'Dashboard: recent activity and 8-week trend present')

  // ── Second account: sees and changes only its own data ─────────────────────────
  check((await b('POST', '/auth/register', B)).status === 201, 'second account registered')
  const bList = await b('GET', `/activities?today=${today}`)
  check(bList.status === 200 && bList.json.total === 0, 'second account: its activity list is empty (does not see A\'s)')
  check((await b('GET', `/activities/${bus.json.activity.id}`)).status === 404, 'second account: cannot read A\'s activity (404)')
  check((await b('PUT', `/activities/${bus.json.activity.id}`, { category: 'transport', type: 'bus', date: today, today, quantity: 1 })).status === 404, 'second account: cannot edit A\'s activity (404)')
  check((await b('DELETE', `/activities/${bus.json.activity.id}`)).status === 404, 'second account: cannot delete A\'s activity (404)')
  const bDash = await b('GET', `/dashboard?today=${today}`)
  check(bDash.status === 200 && bDash.json.activityCount === 0 && bDash.json.thisMonth.totalKg === 0, 'second account: its Dashboard is empty')
  check((await b('GET', '/profile')).json?.user?.email === B.email, 'second account: its own profile')

  // ── Demo data (second account only) ────────────────────────────────────────────
  const demo = await b('POST', '/activities/demo', { today })
  check(demo.status === 200 && demo.json.count > 0, `POST /api/activities/demo — ${demo.json?.count} sample activities for the second account`)
  const bDash2 = await b('GET', `/dashboard?today=${today}`)
  check(bDash2.json?.hasActivity && bDash2.json.activityCount > 0, 'second account: Dashboard shows the demo data')
  const aAfter = await a('GET', `/activities?today=${today}`)
  const aBus = await a('GET', `/activities/${bus.json.activity.id}`)
  check(aAfter.json?.total === 3 && aBus.json?.activity?.emissionKg === round(40 * F.bus), 'first account: data unchanged by the second account')
}

try {
  await main()
} catch (err) {
  failed += 1
  console.log('FAIL  the test stopped:', err.message)
}
console.log(`\n${passed} passed, ${failed} failed — test accounts: task03.${stamp}.a@example.com, task03.${stamp}.b@example.com`)
process.exitCode = failed ? 1 : 0
