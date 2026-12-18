/*
 * Task 04 — real API test of the monthly goal (GET/PUT /api/goals/current and dashboard.goal), with TWO accounts.
 *
 *   1. Start the server (npm run dev) with your own server/.env pointing at MongoDB Atlas.
 *   2. node scripts/task04/goalCheck.js [--base http://localhost:5000]
 *
 * It talks to the API exactly like the frontend does (cookie session + X-Requested-With: coTrack header).
 * It creates 2 NEW test accounts named task04.<time>.a@example.com and task04.<time>.b@example.com
 * (example.com never receives mail) with random passwords that are not printed or saved.
 * Account A gets 3 activities (one last month, two this month) and a goal; account B gets a goal.
 * It never touches any other account. The test accounts and their data stay in the database.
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
const now = new Date()
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` // the user's local day, like the frontend sends
const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1)
const lastMonthDay = `${prev.getFullYear()}-${pad(prev.getMonth() + 1)}-01`
const month = today.slice(0, 7)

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
const newUser = (x) => ({ name: `Task04 Tester ${x.toUpperCase()}`, email: `task04.${stamp}.${x}@example.com`, password: crypto.randomBytes(18).toString('base64url') })
const A = newUser('a')
const B = newUser('b')
const GOAL = `/goals/current?today=${today}`
const DASH = `/dashboard?today=${today}`
const isErr = (r, status, field) => r.status === status && r.json?.error?.code === 'VALIDATION' && (!field || r.json.error.details?.field === field)

async function main() {
  const a = client()
  const b = client()
  const anon = client()

  const health = await anon('GET', '/health')
  check(health.status === 200 && health.json?.db === 'connected', 'GET /api/health — server up, database connected')
  if (health.json?.db !== 'connected') return

  // ── Protection ──────────────────────────────────────────────────────────────────
  check((await anon('GET', GOAL)).status === 401, 'not signed in → GET /api/goals/current is refused (401)')
  check((await anon('PUT', GOAL, { goalType: 'kg_cap', goalValue: 10 })).status === 401, 'not signed in → PUT /api/goals/current is refused (401)')

  check((await a('POST', '/auth/register', A)).status === 201, 'account A registered')
  check((await a('PUT', GOAL, { goalType: 'kg_cap', goalValue: 10 }, { appHeader: false })).status === 403, 'PUT without the X-Requested-With header is refused (403, CSRF guard)')

  // ── No goal yet ─────────────────────────────────────────────────────────────────
  let r = await a('GET', GOAL)
  check(r.status === 200 && r.json?.goal === null, 'GET /api/goals/current — new account has no goal ({ goal: null })')
  r = await a('GET', DASH)
  check(r.status === 200 && r.json?.goal === null, 'Dashboard: goal is null before a goal is set')

  // ── Validation ──────────────────────────────────────────────────────────────────
  check(isErr(await a('PUT', GOAL, { goalType: 'weekly', goalValue: 10 }), 400, 'goalType'), 'unknown goalType is refused (400)')
  check(isErr(await a('PUT', GOAL, { goalType: 'percent' }), 400, 'goalValue'), 'missing goalValue is refused (400)')
  check(isErr(await a('PUT', GOAL, { goalType: 'percent', goalValue: 0 }), 400, 'goalValue'), 'percent 0 is refused (must be 1–100)')
  check(isErr(await a('PUT', GOAL, { goalType: 'percent', goalValue: 101 }), 400, 'goalValue'), 'percent 101 is refused (must be 1–100)')
  check(isErr(await a('PUT', GOAL, { goalType: 'percent', goalValue: 'abc' }), 400, 'goalValue'), 'a non-number goalValue is refused (400)')
  check(isErr(await a('PUT', GOAL, { goalType: 'kg_cap', goalValue: 0 }), 400, 'goalValue'), 'kg cap 0 is refused (must be > 0)')
  check(isErr(await a('PUT', GOAL, { goalType: 'kg_cap', goalValue: -5 }), 400, 'goalValue'), 'negative kg cap is refused (400)')
  r = await a('PUT', GOAL, { goalType: 'percent', goalValue: 20 })
  check(isErr(r, 400, 'goalType') && r.json.error.details?.rule === 'noBaseline', 'percent goal without a last-month total is refused (400, rule noBaseline)')
  check((await a('GET', GOAL)).json?.goal === null, '…and nothing was saved by the refused requests')

  // ── Data: last month (the baseline) and this month ──────────────────────────────
  const F = Object.fromEntries((await a('GET', '/factors')).json.factors.map((f) => [f.activity, f.value]))
  const elec = (date, kwh) => ({ category: 'electricity', date, quantity: kwh, today, electricity: { inputMode: 'kwh' } })
  check((await a('POST', '/activities', elec(lastMonthDay, 100))).status === 201, `account A: last month ${lastMonthDay}, 100 kWh`)
  check((await a('POST', '/activities', elec(today, 50))).status === 201, `account A: this month ${today}, 50 kWh`)
  const baseline = round(100 * F.grid)
  let used = round(50 * F.grid)

  // ── Percent goal ────────────────────────────────────────────────────────────────
  r = await a('PUT', GOAL, { goalType: 'percent', goalValue: 20 })
  const target20 = round(baseline * 0.8)
  let g = r.json?.goal
  check(r.status === 200 && g?.month === month && g.goalType === 'percent' && g.goalValue === 20, `PUT percent 20 → saved for ${month}`)
  check(g?.baselineKg === baseline && g.targetKg === target20 && g.usedKg === used, `…baseline ${g?.baselineKg} kg (last month), target ${g?.targetKg} kg (expected ${target20}), used ${g?.usedKg} kg`)
  check(g?.percentUsed === round((used / target20) * 100, 1) && g.reductionPct === 20 && g.status === 'on_track', `…${g?.percentUsed}% used, 20% below last month, on track`)
  const got = (await a('GET', GOAL)).json?.goal
  check(JSON.stringify(got) === JSON.stringify(g), 'GET /api/goals/current returns the same goal')
  const dash = (await a('GET', DASH)).json
  check(JSON.stringify(dash?.goal) === JSON.stringify(g) && dash.thisMonth.totalKg === used, 'Dashboard: goal filled in (target, used, % used) and matches the goal endpoint')

  // ── Replace with a kg cap (still one goal for the month) ─────────────────────────
  r = await a('PUT', GOAL, { goalType: 'kg_cap', goalValue: 25 })
  g = r.json?.goal
  check(r.status === 200 && g?.goalType === 'kg_cap' && g.targetKg === 25 && g.baselineKg === baseline, 'PUT kg cap 25 → replaces the month\'s goal (target 25 kg, same baseline)')
  check(g?.percentUsed === round((used / 25) * 100, 1) && g.status === 'above', `…used ${used} of 25 kg = ${g?.percentUsed}% → status "above"`)
  check(g?.reductionPct === round(((baseline - 25) / baseline) * 100, 1), `…${g?.reductionPct}% below last month`)

  // ── Progress follows the activities ─────────────────────────────────────────────
  const meal = await a('POST', '/activities', { category: 'food', type: 'chicken', date: today, quantity: 2, today })
  check(meal.status === 201, 'account A: 2 chicken meals today')
  used = round(used + 2 * F.chicken)
  g = (await a('GET', DASH)).json?.goal
  check(g?.usedKg === used && g.percentUsed === round((used / 25) * 100, 1), `Dashboard goal progress updates with new activities (used ${g?.usedKg} kg, ${g?.percentUsed}%)`)
  await a('DELETE', `/activities/${meal.json.activity.id}`)
  used = round(50 * F.grid)
  check((await a('GET', GOAL)).json?.goal?.usedKg === used, '…and goes back down after deleting it')

  // ── Second account ──────────────────────────────────────────────────────────────
  check((await b('POST', '/auth/register', B)).status === 201, 'account B registered')
  check((await b('GET', GOAL)).json?.goal === null, 'account B: no goal (does not see A\'s goal)')
  check((await b('GET', DASH)).json?.goal === null, 'account B: Dashboard goal is null')
  r = await b('PUT', GOAL, { goalType: 'kg_cap', goalValue: 100 })
  check(r.status === 200 && r.json?.goal?.targetKg === 100 && r.json.goal.usedKg === 0 && r.json.goal.baselineKg === 0, 'account B: own kg cap 100 saved (used 0, no baseline)')
  g = (await a('GET', GOAL)).json?.goal
  check(g?.goalType === 'kg_cap' && g.targetKg === 25 && g.usedKg === used, 'account A: goal unchanged by account B')

  // ── Session ─────────────────────────────────────────────────────────────────────
  await a('POST', '/auth/logout')
  check((await a('GET', GOAL)).status === 401, 'after logout the goal endpoint is refused (401)')
  check((await a('POST', '/auth/login', { email: A.email, password: A.password })).status === 200, 'account A signs in again')
  check((await a('GET', GOAL)).json?.goal?.targetKg === 25, '…and the saved goal is still there')
}

main()
  .catch((err) => { failed += 1; console.log('FAIL  crashed:', err.message) })
  .finally(() => {
    console.log(`\n${passed} passed, ${failed} failed — test accounts: ${A.email}, ${B.email}`)
    process.exit(failed ? 1 : 0)
  })
