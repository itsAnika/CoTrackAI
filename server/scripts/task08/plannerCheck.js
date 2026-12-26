/*
 * Task 08 — real API test of the What-If simulator, "mark as done" and the monthly report, with TWO accounts.
 *
 *   1. Start the server (npm run dev) with your own server/.env pointing at MongoDB Atlas.
 *   2. node scripts/task08/plannerCheck.js [--base http://localhost:5000]
 *
 * It creates 2 NEW test accounts task08.<time>.a@example.com / .b@example.com (random passwords, not printed or saved).
 * Account A logs a 10 km car trip × 2 and 4 beef meals today. Expected values are worked out by hand below.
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
const pad = (n) => String(n).padStart(2, '0')
const now = new Date()
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
const month = today.slice(0, 7)

/* One signed-in browser: keeps its own session cookie. */
function client() {
  let cookie = ''
  return async function call(method, path, body) {
    const headers = { 'Content-Type': 'application/json', 'X-Requested-With': 'coTrack' }
    if (cookie) headers.cookie = cookie
    const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined })
    const set = res.headers.get('set-cookie')
    if (set) cookie = set.split(';')[0]
    return { status: res.status, json: await res.json().catch(() => null) }
  }
}

const stamp = Date.now()
const newUser = (x) => ({ name: `Task08 Tester ${x.toUpperCase()}`, email: `task08.${stamp}.${x}@example.com`, password: crypto.randomBytes(18).toString('base64url') })

/*
 * Hand calculations (factors from server/src/data/emissionFactors.js):
 *   car 10 km × 2 trips = 20 km × 0.153    = 3.06 kg
 *   by bus             = 20 km × 0.015161 = 0.30322 → 0.30 kg, saving 3.06 − 0.30 = 2.76 kg
 *   beef 4 meals       = 4 × 8.4384       = 33.7536 → 33.75 kg
 *   as veg             = 4 × 0.5337       = 2.1348  → 2.13 kg, saving 31.62 kg
 *   month total        = 3.06 + 33.7536   = 36.81 kg
 */
async function main() {
  const a = client()
  const b = client()
  const anon = client()
  const A = newUser('a')
  const B = newUser('b')
  check((await a('POST', '/auth/register', A)).status === 201, 'A registers')
  check((await b('POST', '/auth/register', B)).status === 201, 'B registers')

  const car = (await a('POST', '/activities', { category: 'transport', type: 'car', date: today, quantity: 10, trips: 2, today })).json.activity
  const beef = (await a('POST', '/activities', { category: 'food', type: 'beef', date: today, quantity: 4, today })).json.activity
  const elec = (await a('POST', '/activities', { category: 'electricity', date: today, quantity: 50, today })).json.activity
  check(car?.emissionKg === 3.06, `car activity = 3.06 kg (got ${car?.emissionKg})`)

  // ---- What-If simulator ----
  let r = await a('POST', '/simulations', { activityId: car.id, altType: 'bus' })
  const sim = r.json?.simulation
  check(r.status === 201, 'simulation answers 201')
  check(sim?.beforeKg === 3.06 && sim?.afterKg === 0.3 && sim?.savingKg === 2.76, `car→bus: 3.06 → 0.30, saving 2.76 (got ${sim?.beforeKg} → ${sim?.afterKg}, ${sim?.savingKg})`)
  r = await a('POST', '/simulations', { activity_id: beef.id, alt_subtype: 'veg' })
  check(r.json?.simulation?.afterKg === 2.13 && r.json?.simulation?.savingKg === 31.62, `beef→veg (playbook field names): 2.13, saving 31.62 (got ${r.json?.simulation?.afterKg}, ${r.json?.simulation?.savingKg})`)
  r = await a('POST', '/simulations', { activityId: car.id, altType: 'walk' })
  check(r.json?.simulation?.afterKg === 0 && r.json?.simulation?.savingKg === 3.06, 'car→walk: after 0, saving 3.06')

  const carAfter = (await a('GET', `/activities/${car.id}`)).json.activity
  check(carAfter.type === 'car' && carAfter.emissionKg === 3.06 && carAfter.quantity === 10 && carAfter.trips === 2, 'the car activity is unchanged after simulating')

  check((await a('POST', '/simulations', { activityId: car.id, altType: 'car' })).json?.error?.details?.rule === 'same', 'same type → 400')
  check((await a('POST', '/simulations', { activityId: car.id, altType: 'beef' })).status === 400, 'food type for a transport activity → 400')
  check((await a('POST', '/simulations', { activityId: elec.id, altType: 'grid' })).status === 400, 'electricity has no alternative → 400')
  check((await a('POST', '/simulations', { activityId: 'nope', altType: 'bus' })).status === 404, 'bad activity id → 404')
  check((await b('POST', '/simulations', { activityId: car.id, altType: 'bus' })).status === 404, "B cannot simulate A's activity → 404")
  check((await anon('POST', '/simulations', { activityId: car.id, altType: 'bus' })).status === 401, 'signed out → 401')

  // ---- Mark as done ----
  const ins = (await a('GET', `/insights?today=${today}`)).json
  const tips = ins.recommendations
  check(tips.length === 2 && tips[0].key === 'food.beef>food.veg' && tips[0].estSavingKg === 31.62 && tips[1].estSavingKg === 2.76, `2 tips ranked beef→veg (31.62) then car→bus (2.76)`)
  check((await b('PATCH', `/recommendations/${tips[0].id}`, { status: 'completed' })).status === 404, "B cannot complete A's tip → 404")
  check((await a('PATCH', `/recommendations/${tips[0].id}`, { status: 'open' })).status === 400, 'status other than "completed" → 400')
  r = await a('PATCH', `/recommendations/${tips[0].id}`, { status: 'completed' })
  check(r.status === 200 && r.json.recommendation.status === 'completed' && r.json.recommendation.rank === null, 'beef tip marked completed')
  check(r.json.recommendations.length === 1 && r.json.recommendations[0].key === 'transport.car>transport.bus' && r.json.recommendations[0].rank === 1, 'car tip re-ranked to #1')
  check(r.json.stats.completed === 1 && r.json.stats.savedKg === 31.62, `total saved = 31.62 (got ${r.json.stats.savedKg})`)
  r = await a('PATCH', `/recommendations/${tips[0].id}`, { status: 'completed' })
  check(r.status === 200 && r.json.stats.savedKg === 31.62, 'marking again changes nothing')
  const ins2 = (await a('GET', `/insights?today=${today}`)).json
  check(ins2.recommendations.length === 1 && ins2.recommendationStats.savedKg === 31.62, 'insights keeps the tip completed')

  // ---- Monthly report ----
  r = await a('GET', `/reports/monthly?month=${month}&today=${today}`)
  const rep = r.json?.report
  check(r.status === 200 && rep.hasData && rep.activityCount === 3, 'report: 3 activities this month')
  check(rep.byCategory.transport === 3.06 && rep.byCategory.food === 33.75 && rep.byCategory.electricity === 31, `report by category 3.06 / 31 / 33.75 (got ${JSON.stringify(rep.byCategory)})`)
  check(rep.totalKg === 67.81, `report total 67.81 (got ${rep.totalKg})`)
  check(rep.topContributors[0]?.activity === 'beef' && rep.completedThisMonth.savedKg === 31.62, 'top contributor beef; 31.62 kg saved this month')
  check(rep.weekly.reduce((s, w) => s + w.totalKg, 0).toFixed(2) === '67.81', 'weekly trend adds up to the total')
  check(rep.recommendations.length === 1, 'report lists the open tip')
  const repB = (await b('GET', `/reports/monthly?today=${today}`)).json?.report
  check(repB && !repB.hasData && repB.totalKg === 0 && repB.completedThisMonth.count === 0, "B's report has none of A's data")
  check((await a('GET', `/reports/monthly?month=2999-01&today=${today}`)).status === 400, 'future month → 400')
  check((await a('GET', `/reports/monthly?month=2026-13&today=${today}`)).status === 400, 'month 13 → 400')
  check((await anon('GET', '/reports/monthly')).status === 401, 'signed out → 401')

  console.log(`\n${passed} passed, ${failed} failed`)
  process.exit(failed ? 1 : 0)
}

main().catch((err) => { console.error(err); process.exit(1) })
