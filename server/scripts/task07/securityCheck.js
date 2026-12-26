/*
 * Task 07 — security pass + two-account test against a running server.
 *
 *   1. Start the server (npm run dev). For the cookie check in production mode, start it with NODE_ENV=production.
 *   2. node scripts/task07/securityCheck.js [--base http://localhost:5000] [--production] [--skip-rate-limit]
 *                                           [--origin <the server's CLIENT_ORIGIN, default http://localhost:5173>]
 *
 * It creates NEW test accounts task07.<time>.a / .b @example.com (random passwords, never printed or saved) and
 * touches nothing else. Their data stays in the database. Run it LAST against a server: the rate-limit check uses up
 * the login limit of this computer's address for 15 minutes (use --skip-rate-limit to leave it out).
 *
 * Checks: response headers and CORS, no stack traces in errors, the CSRF header, every endpoint refuses a request
 * without a session, the session cookie flags, input validation and the Task 07 upper limits, account B can never
 * read or change account A's data through any endpoint (and the other way round), and the login rate limit.
 * Exit code 0 = every check passed.
 */
import crypto from 'node:crypto'

const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : dflt }
const ROOT = arg('--base', 'http://localhost:5000').replace(/\/$/, '')
const BASE = `${ROOT}/api`
const PRODUCTION = process.argv.includes('--production')
const SKIP_RATE = process.argv.includes('--skip-rate-limit')
// The server's CLIENT_ORIGIN (default http://localhost:5173; the Vercel URL on Render)
const ALLOWED_ORIGIN = arg('--origin', 'http://localhost:5173')

let passed = 0
let failed = 0
function check(ok, text, info) {
  if (ok) passed += 1
  else failed += 1
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${text}${!ok && info !== undefined ? `  — ${typeof info === 'string' ? info : JSON.stringify(info)}` : ''}`)
}
const pad = (n) => String(n).padStart(2, '0')
const now = new Date()
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
const month = today.slice(0, 7)

/* A response body must never leak internals. */
const LEAK = /\bat [\w.<>]+ \(|node_modules|[A-Za-z]:\\|\/src\/|stack|Mongo(Server)?Error|ValidationError|CastError|mongodb(\+srv)?:\/\//
const leaks = (text) => LEAK.test(text)

/* One browser: keeps its own session cookie. */
function client() {
  let cookie = ''
  const call = async (method, path, body, { headers: extra = {}, raw } = {}) => {
    const headers = { 'Content-Type': 'application/json', 'X-Requested-With': 'coTrack', ...extra }
    if (cookie) headers.cookie = cookie
    const res = await fetch(BASE + path, { method, headers, body: raw ?? (body && method !== 'GET' ? JSON.stringify(body) : undefined) })
    const setCookie = res.headers.get('set-cookie')
    if (setCookie) cookie = setCookie.split(';')[0]
    const text = await res.text()
    let json = null
    try { json = JSON.parse(text) } catch { /* not JSON */ }
    return { status: res.status, json, text, headers: res.headers, setCookie }
  }
  return call
}

const stamp = Date.now()
const newUser = (x) => ({ name: `Task07 Tester ${x.toUpperCase()}`, email: `task07.${stamp}.${x}@example.com`, password: crypto.randomBytes(18).toString('base64url') })
const ids = (list) => (list || []).map((x) => x.id)

async function main() {
  const a = client()
  const b = client()
  const anon = client()
  const A = newUser('a')
  const B = newUser('b')

  /* ---------- 1. headers, CORS, errors without stack traces ---------- */
  const health = await anon('GET', '/health')
  check(health.status === 200 && health.json?.db === 'connected', 'health: server up, database connected', health.json)
  check(!health.headers.get('x-powered-by'), 'no X-Powered-By header')
  check(health.headers.get('x-content-type-options') === 'nosniff' && !!health.headers.get('strict-transport-security'), 'helmet headers set (nosniff, HSTS)')
  check(health.headers.get('cache-control') === 'no-store', 'API answers are not cached (Cache-Control: no-store)')

  // CORS: only CLIENT_ORIGIN (the frontend's own address) gets Access-Control-Allow-* headers.
  const mine = await fetch(BASE + '/health', { headers: { Origin: ALLOWED_ORIGIN } })
  check(mine.headers.get('access-control-allow-origin') === ALLOWED_ORIGIN && mine.headers.get('access-control-allow-credentials') === 'true', `CORS: the frontend origin ${ALLOWED_ORIGIN} is allowed (with credentials)`)
  check((mine.headers.get('vary') || '').toLowerCase().includes('origin'), 'CORS: answers vary by Origin (no cached cross-origin answer)')
  const preflight = (origin) => fetch(BASE + '/activities', { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'x-requested-with,content-type' } })
  const preMine = await preflight(ALLOWED_ORIGIN)
  check(preMine.status === 204 && (preMine.headers.get('access-control-allow-headers') || '').includes('X-Requested-With'), 'CORS: a preflight from the frontend origin is approved')
  for (const origin of ['https://evil.example', `${ALLOWED_ORIGIN}.evil.example`, 'http://localhost:5174', 'null']) {
    const r = await fetch(BASE + '/health', { headers: { Origin: origin } })
    check(!r.headers.get('access-control-allow-origin') && !r.headers.get('access-control-allow-credentials'), `CORS: no Access-Control-Allow-Origin for Origin ${origin}`)
  }
  const pre = await preflight('https://evil.example')
  check(!pre.headers.get('access-control-allow-origin') && !pre.headers.get('access-control-allow-headers'), 'CORS: a cross-site preflight is not approved', pre.status)
  const evilPost = await fetch(BASE + '/auth/logout', { method: 'POST', headers: { Origin: 'https://evil.example', 'Content-Type': 'text/plain' }, body: 'x' })
  check(evilPost.status === 403, 'a cross-site form-style POST (no custom header) is refused (403)')

  const errorCases = [
    ['malformed JSON', await anon('POST', '/auth/login', null, { raw: '{"email": ' }), 400, 'INVALID_JSON'],
    ['body over 50 kb', await anon('POST', '/auth/login', null, { raw: JSON.stringify({ email: 'x'.repeat(60000) }) }), 413, 'PAYLOAD_TOO_LARGE'],
    ['unknown API path', await anon('GET', '/no-such-thing'), 404, 'NOT_FOUND'],
    ['login with an object as email (NoSQL operator)', await anon('POST', '/auth/login', { email: { $gt: '' }, password: { $gt: '' } }), 400, 'VALIDATION'],
  ]
  for (const [name, r, status, code] of errorCases) {
    check(r.status === status && r.json?.error?.code === code && !leaks(r.text), `error without internals: ${name} → ${status} ${code}`, { status: r.status, body: r.text.slice(0, 200) })
  }

  /* ---------- 2. CSRF header + every endpoint needs a session ---------- */
  const noHeader = await fetch(BASE + '/auth/logout', { method: 'POST' })
  check(noHeader.status === 403, 'CSRF: a POST without the X-Requested-With header is refused (403)')
  const fakeId = '64b7f0c2a1b2c3d4e5f60718'
  const protectedCalls = [
    ['GET', '/auth/me'], ['GET', '/profile'], ['PUT', '/profile'],
    ['GET', '/activities'], ['POST', '/activities'], ['GET', '/activities/monthly'], ['POST', '/activities/demo'],
    ['GET', `/activities/${fakeId}`], ['PUT', `/activities/${fakeId}`], ['DELETE', `/activities/${fakeId}`],
    ['GET', '/factors'], ['GET', '/dashboard'], ['GET', '/goals/current'], ['PUT', '/goals/current'],
    ['GET', '/insights'], ['GET', '/notifications'], ['POST', '/simulations'], ['PATCH', `/recommendations/${fakeId}`],
    ['GET', '/reports/monthly'],
  ]
  const open = []
  for (const [m, p] of protectedCalls) {
    const r = await anon(m, p, {})
    if (r.status !== 401 || leaks(r.text)) open.push(`${m} ${p} → ${r.status}`)
  }
  check(open.length === 0, `all ${protectedCalls.length} data endpoints answer 401 without a session`, open)
  const forged = await anon('GET', '/auth/me', null, { headers: { cookie: 'cotrack_session=eyJhbGciOiJub25lIn0.eyJzdWIiOiI2NGI3ZjBjMmExYjJjM2Q0ZTVmNjA3MTgifQ.' } })
  check(forged.status === 401, 'a forged unsigned session token (alg "none") is refused')

  /* ---------- 3. register + cookie flags ---------- */
  const regA = await a('POST', '/auth/register', A)
  check(regA.status === 201, 'A registers')
  const flags = (regA.setCookie || '').toLowerCase()
  check(flags.includes('httponly') && flags.includes('samesite=lax') && flags.includes('path=/'), 'session cookie is HttpOnly, SameSite=Lax', regA.setCookie?.replace(/=[^;]+/, '=<token>'))
  check(PRODUCTION ? flags.includes('secure') : !flags.includes('secure'), PRODUCTION ? 'production: session cookie is Secure' : 'development: cookie is not Secure (http://localhost), Secure only with NODE_ENV=production')
  check(!regA.text.includes('passwordHash') && !regA.text.includes(A.password), 'the password and its hash are never sent back')
  check((await b('POST', '/auth/register', B)).status === 201, 'B registers')

  /* ---------- 4. validation + Task 07 upper limits (account A) ---------- */
  const post = (body) => a('POST', '/activities', { today, date: today, ...body })
  const bad = async (name, body, field, rule, extra = {}) => {
    const r = await post(body)
    const d = r.json?.error?.details || {}
    const ok = r.status === 400 && r.json?.error?.code === 'VALIDATION' && d.field === field && d.rule === rule && Object.entries(extra).every(([k, v]) => d[k] === v)
    check(ok, `refused: ${name} → ${field}/${rule}${extra.max !== undefined ? ` max ${extra.max}` : ''}`, r.json)
  }
  await bad('transport 1001 km in one trip', { category: 'transport', type: 'car', quantity: 1001, trips: 1 }, 'quantity', 'max', { max: 1000 })
  await bad('transport 600 km × 2 trips (1200 km in a day)', { category: 'transport', type: 'bus', quantity: 600, trips: 2 }, 'trips', 'max', { max: 1 })
  await bad('transport 21 trips', { category: 'transport', type: 'bus', quantity: 1, trips: 21 }, 'trips', 'max', { max: 20 })
  await bad('electricity 3001 kWh', { category: 'electricity', quantity: 3001, electricity: { inputMode: 'kwh' } }, 'quantity', 'max', { max: 3000 })
  await bad('electricity bill ৳100,001', { category: 'electricity', electricity: { inputMode: 'bill', billAmount: 100001, ratePerKwh: 10 } }, 'billAmount', 'max', { max: 100000 })
  await bad('electricity rate ৳51/kWh', { category: 'electricity', electricity: { inputMode: 'bill', billAmount: 1000, ratePerKwh: 51 } }, 'ratePerKwh', 'max', { max: 50 })
  await bad('electricity bill ৳60,000 at ৳10 (6000 kWh)', { category: 'electricity', electricity: { inputMode: 'bill', billAmount: 60000, ratePerKwh: 10 } }, 'billAmount', 'max', { max: 30000 })
  await bad('food 11 meals', { category: 'food', type: 'beef', quantity: 11 }, 'quantity', 'max', { max: 10 })
  await bad('AC 25 hours a day', { category: 'electricity', quantity: 10, electricity: { inputMode: 'kwh', acHours: 25 } }, 'acHours', 'max', { max: 24 })
  await bad('a date in the future', { category: 'food', type: 'veg', quantity: 1, date: '2999-01-01' }, 'date', 'future')
  await bad('an unknown transport type', { category: 'transport', type: 'rocket', quantity: 1 }, 'type', 'oneOf')
  await bad('a quantity that is not a number', { category: 'food', type: 'veg', quantity: 'lots' }, 'quantity', 'number')
  await bad('a quantity given as an object', { category: 'food', type: 'veg', quantity: { $gt: 0 } }, 'quantity', 'number')
  const badQuery = await a('GET', '/activities?limit=abc')
  check(badQuery.status === 400 && badQuery.json?.error?.details?.field === 'limit', 'refused: ?limit=abc')
  const badMonth = await a('GET', '/reports/monthly?month=2026-13')
  check(badMonth.status === 400 && badMonth.json?.error?.details?.field === 'month', 'refused: report ?month=2026-13')
  const badGoal = await a('PUT', '/goals/current', { goalType: 'kg_cap', goalValue: -5 })
  check(badGoal.status === 400, 'refused: a negative goal')
  const badProfile = await a('PUT', '/profile', { name: 'A', email: A.email })
  check(badProfile.status === 400 && badProfile.json?.error?.details?.field === 'name', 'refused: a 1-letter name')

  // per-period totals: electricity per month, food and transport per day (A's own entries only)
  const yesterdayD = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - 1))
  const day2 = now.getDate() > 1 ? yesterdayD.toISOString().slice(0, 10) : today // same calendar month
  const e1 = await post({ category: 'electricity', quantity: 2000, electricity: { inputMode: 'kwh' } })
  check(e1.status === 201, 'electricity 2000 kWh accepted')
  await bad('a second 1001 kWh in the same month (3001 kWh)', { category: 'electricity', quantity: 1001, date: day2, electricity: { inputMode: 'kwh' } }, 'quantity', 'total', { max: 3000, period: 'month', used: 2000 })
  await bad('the same by bill (৳10,010 at ৳10)', { category: 'electricity', date: day2, electricity: { inputMode: 'bill', billAmount: 10010, ratePerKwh: 10 } }, 'billAmount', 'total', { max: 3000 })
  const e2 = await post({ category: 'electricity', quantity: 1000, date: day2, electricity: { inputMode: 'kwh' } })
  check(e2.status === 201, 'exactly 3000 kWh in the month is accepted')
  const editUp = await a('PUT', `/activities/${e1.json?.activity?.id}`, { category: 'electricity', date: today, today, quantity: 2001, electricity: { inputMode: 'kwh' } })
  check(editUp.status === 400 && editUp.json?.error?.details?.rule === 'total', 'editing it to 2001 kWh (3001 in the month) is refused')
  const editSame = await a('PUT', `/activities/${e1.json?.activity?.id}`, { category: 'electricity', date: today, today, quantity: 1999, electricity: { inputMode: 'kwh' } })
  check(editSame.status === 200, 'editing an entry counts its new amount, not old + new (1999 kWh accepted)')
  for (let i = 0; i < 3; i += 1) await post({ category: 'food', type: 'veg', quantity: 10 })
  await bad('a 31st meal on the same day', { category: 'food', type: 'veg', quantity: 1 }, 'quantity', 'total', { max: 30, period: 'day', used: 30 })
  const t1 = await post({ category: 'transport', type: 'car', quantity: 300, trips: 2 })
  check(t1.status === 201, 'transport 600 km in a day accepted')
  await bad('another 401 km the same day', { category: 'transport', type: 'bus', quantity: 401, trips: 1 }, 'quantity', 'total', { max: 1000, period: 'day', used: 600 })
  const okOtherDay = await post({ category: 'transport', type: 'bus', quantity: 401, trips: 1, date: day2 })
  check(okOtherDay.status === 201 || day2 === today, 'the day limit is per day: 401 km on another day is accepted')

  /* ---------- 5. two accounts: B must never see or change A's data ---------- */
  // A's data: activities (above) + a car trip + a goal + tips + a simulation
  const car = await post({ category: 'transport', type: 'car', quantity: 20, trips: 1, date: day2 })
  check(car.status === 201, 'A logs a car trip')
  const carId = car.json?.activity?.id
  const goalA = await a('PUT', '/goals/current', { goalType: 'kg_cap', goalValue: 500, today })
  check(goalA.status === 200, 'A sets a monthly goal')
  const insA = await a('GET', `/insights?today=${today}`)
  const recA = insA.json?.recommendations?.[0]
  check(insA.status === 200 && !!recA, 'A gets insights with at least one tip', insA.json?.recommendations?.length)
  const simA = await a('POST', '/simulations', { activityId: carId, altType: 'bus' })
  check(simA.status === 201, 'A runs a What-If simulation')
  const aBefore = {
    list: (await a('GET', '/activities?limit=200')).json,
    car: (await a('GET', `/activities/${carId}`)).json?.activity,
    dash: (await a('GET', `/dashboard?today=${today}`)).json,
    report: (await a('GET', `/reports/monthly?month=${month}&today=${today}`)).json?.report,
  }
  const aIds = ids(aBefore.list?.items)

  // B reads
  const bList = await b('GET', '/activities?limit=200')
  check(bList.status === 200 && bList.json.total === 0 && !ids(bList.json.items).some((id) => aIds.includes(id)), 'B lists activities: none of A\'s')
  for (const id of [carId, e1.json?.activity?.id]) {
    check((await b('GET', `/activities/${id}`)).status === 404, `B cannot read A's activity ${id.slice(-6)} (404)`)
  }
  const bMonthly = await b('GET', '/activities/monthly')
  check(bMonthly.status === 200 && bMonthly.json.items.length === 0, 'B monthly history: empty')
  const bDash = await b('GET', `/dashboard?today=${today}`)
  check(bDash.status === 200 && bDash.json.thisMonth.totalKg === 0 && bDash.json.recent.length === 0 && !bDash.json.goal, 'B dashboard: 0 kg, no recent entries, no goal')
  check((await b('GET', `/goals/current?today=${today}`)).json?.goal === null, 'B has no goal (A\'s goal is not shared)')
  const bIns = await b('GET', `/insights?today=${today}`)
  check(bIns.status === 200 && bIns.json.recommendations.length === 0 && !ids(bIns.json.recommendations).includes(recA?.id), 'B insights: none of A\'s tips')
  const bNotes = await b('GET', `/notifications?today=${today}`)
  check(bNotes.status === 200 && !JSON.stringify(bNotes.json).includes(recA?.id ?? '#'), 'B notifications: nothing of A\'s')
  const bRep = await b('GET', `/reports/monthly?month=${month}&today=${today}`)
  check(bRep.status === 200 && bRep.json.report.totalKg === 0 && bRep.json.report.recommendations.length === 0 && !bRep.json.report.goal, 'B monthly report: 0 kg, no tips, no goal')
  const bProfile = await b('GET', '/profile')
  check(bProfile.json?.user?.email === B.email && !bProfile.text.includes(A.email), 'B profile shows only B')

  // B writes
  check((await b('PUT', `/activities/${carId}`, { category: 'transport', type: 'bus', quantity: 1, trips: 1, date: day2, today })).status === 404, 'B cannot edit A\'s activity (404)')
  check((await b('DELETE', `/activities/${carId}`)).status === 404, 'B cannot delete A\'s activity (404)')
  check((await b('POST', '/simulations', { activityId: carId, altType: 'bus' })).status === 404, 'B cannot simulate on A\'s activity (404)')
  check((await b('PATCH', `/recommendations/${recA?.id}`, { status: 'completed' })).status === 404, 'B cannot mark A\'s tip as done (404)')
  check((await b('PUT', '/profile', { name: 'Thief', email: A.email })).status === 409, 'B cannot take A\'s email address (409)')
  check((await b('PUT', '/goals/current', { goalType: 'kg_cap', goalValue: 1, today })).status === 200, 'B sets B\'s own goal')
  const demo = await b('POST', '/activities/demo', { today })
  check(demo.status >= 200 && demo.status < 300, 'B restores demo data for B', demo.status)
  const bDemo = await b('GET', '/activities?limit=1')
  check(bDemo.json?.total > 0, 'B now has B\'s own demo activities', bDemo.json?.total)
  // the user field in a body is ignored: the owner is always the signed-in user
  const smuggle = await b('POST', '/activities', { category: 'food', type: 'veg', quantity: 1, date: today, today, userId: regA.json?.user?.id, user: regA.json?.user?.id })
  check(smuggle.status === 201, 'B posts an activity with A\'s user id in the body')

  // A is unchanged
  const aAfter = {
    list: (await a('GET', '/activities?limit=200')).json,
    car: (await a('GET', `/activities/${carId}`)).json?.activity,
    dash: (await a('GET', `/dashboard?today=${today}`)).json,
    report: (await a('GET', `/reports/monthly?month=${month}&today=${today}`)).json?.report,
    goal: (await a('GET', `/goals/current?today=${today}`)).json?.goal,
    ins: (await a('GET', `/insights?today=${today}`)).json,
  }
  check(JSON.stringify(aAfter.list) === JSON.stringify(aBefore.list), 'A\'s activity list is exactly as before (B\'s smuggled entry is not in it)')
  check(JSON.stringify(aAfter.car) === JSON.stringify(aBefore.car), 'A\'s car trip is unchanged')
  check(aAfter.dash?.thisMonth?.totalKg === aBefore.dash?.thisMonth?.totalKg, 'A\'s month total is unchanged')
  check(aAfter.report?.totalKg === aBefore.report?.totalKg, 'A\'s report total is unchanged')
  check(aAfter.goal?.goalValue === 500, 'A\'s goal is still 500 kg (B\'s goal did not touch it)')
  check(aAfter.ins?.recommendations?.some((r) => r.id === recA?.id && r.status === 'open'), 'A\'s tip is still open')

  // the other way round: A cannot reach B's data
  const bItem = (await b('GET', '/activities?limit=1')).json?.items?.[0]
  check(!!bItem && (await a('GET', `/activities/${bItem.id}`)).status === 404, 'A cannot read B\'s activity (404)')
  check(!!bItem && (await a('DELETE', `/activities/${bItem.id}`)).status === 404, 'A cannot delete B\'s activity (404)')
  check((await b('GET', `/activities/${bItem?.id}`)).status === 200, 'B\'s activity is still there')
  const bRecs = (await b('GET', `/insights?today=${today}`)).json?.recommendations || []
  if (bRecs[0]) check((await a('PATCH', `/recommendations/${bRecs[0].id}`, { status: 'completed' })).status === 404, 'A cannot mark B\'s tip as done (404)')

  // own tip: works for the owner
  const done = await a('PATCH', `/recommendations/${recA?.id}`, { status: 'completed' })
  check(done.status === 200 && done.json?.recommendation?.status === 'completed', 'A can mark A\'s own tip as done')

  /* ---------- 6. logout ends the session ---------- */
  check((await a('POST', '/auth/logout')).status === 200 && (await a('GET', '/auth/me')).status === 401, 'after logout the session is gone (401)')

  /* ---------- 7. login rate limit (run last) ---------- */
  if (!SKIP_RATE) {
    const c = client()
    let tries = 0
    let limited = null
    while (tries < 40) {
      tries += 1
      const r = await c('POST', '/auth/login', { email: B.email, password: 'wrong-password' })
      if (r.status === 429) { limited = r; break }
    }
    check(!!limited && tries <= 31 && limited.json?.error?.code === 'TOO_MANY_ATTEMPTS', `login is rate-limited (429 TOO_MANY_ATTEMPTS after ${tries} attempts; limit 30 per 15 min, shared with register)`)
    const right = await client()('POST', '/auth/login', { email: B.email, password: B.password })
    check(right.status === 429, 'while limited, even the right password is refused (no guessing around the limit)')
    check(!!limited?.headers.get('ratelimit') || !!limited?.headers.get('ratelimit-policy'), 'rate-limit headers tell the client when to retry')
  }

  console.log(`\n${passed} passed, ${failed} failed. Test accounts: ${A.email}, ${B.email} (kept).`)
  process.exit(failed ? 1 : 0)
}

main().catch((err) => {
  console.error('securityCheck crashed:', err.message)
  process.exit(2)
})
