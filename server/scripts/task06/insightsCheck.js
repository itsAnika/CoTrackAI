/*
 * Task 06 — real API test of GET /api/insights, GET /api/notifications and the dashboard's forecast + insights preview.
 *
 *   1. Start the server (npm run dev). Optional: start ml-service/ and set ML_SERVICE_URL in server/.env.
 *   2. node scripts/task06/insightsCheck.js [--base http://localhost:5000] [--ml http://localhost:8000]
 *      --ml: the same ML service the server uses, to check the forecast against it directly.
 *
 * It talks to the API exactly like the frontend does (cookie session + X-Requested-With: coTrack header).
 * It creates 2 NEW test accounts, task06.<time>.spike@example.com and task06.<time>.steady@example.com
 * (example.com never receives mail), with random passwords that are not printed or saved:
 *   - "spike":  7 weeks of steady bus trips, electricity and chicken meals, then a 200 km car trip today
 *               (a deliberate transport spike), plus a monthly goal it has exceeded;
 *   - "steady": the same amounts every week (bus, vegetable meals, electricity) — must get no spike and no tip.
 * It never touches any other account. The test accounts and their data stay in the database.
 * Exit code 0 = every check passed.
 */
import crypto from 'node:crypto'

const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : dflt }
const BASE = `${arg('--base', 'http://localhost:5000').replace(/\/$/, '')}/api`
const ML = arg('--ml', '')?.replace(/\/$/, '')

let passed = 0
let failed = 0
function check(ok, text) {
  if (ok) passed += 1
  else failed += 1
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${text}`)
}
const DAY = 86400000
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d
const near = (a, b, eps = 0.011) => typeof a === 'number' && Math.abs(a - b) <= eps
const pad = (n) => String(n).padStart(2, '0')
const now = new Date()
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` // the user's local day, like the frontend sends
const T = new Date(`${today}T00:00:00Z`)
const dayIso = (daysAgo) => new Date(T.getTime() - daysAgo * DAY).toISOString().slice(0, 10)
const q = `?today=${today}`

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
const newUser = (x) => ({ name: `Task06 ${x}`, email: `task06.${stamp}.${x}@example.com`, password: crypto.randomBytes(18).toString('base64url') })

/* Activities the test logs, and the same numbers worked out here by hand. */
function planSpike() {
  const plan = []
  const busKm = [50, 55, 45, 52, 48, 50] // 6 previous weeks: slightly different, like a real person
  busKm.forEach((km, i) => {
    const d = dayIso(7 * (i + 1) + 2) // a day inside the week that is (i + 1) weeks before the latest
    plan.push({ category: 'transport', type: 'bus', date: d, quantity: km, trips: 1 })
    plan.push({ category: 'electricity', date: d, quantity: 30, electricity: { inputMode: 'kwh' } })
    plan.push({ category: 'food', type: 'chicken', date: d, quantity: 7 })
  })
  // latest week (the 7 days ending today): the usual week + a 200 km car trip today
  plan.push({ category: 'transport', type: 'bus', date: dayIso(1), quantity: 50, trips: 1 })
  plan.push({ category: 'electricity', date: dayIso(1), quantity: 30, electricity: { inputMode: 'kwh' } })
  plan.push({ category: 'food', type: 'chicken', date: dayIso(1), quantity: 7 })
  plan.push({ category: 'transport', type: 'car', date: today, quantity: 200, trips: 1 })
  return plan
}
function planSteady() {
  const plan = []
  for (let w = 6; w >= 0; w -= 1) {
    const d = w === 0 ? today : dayIso(7 * w + 2)
    plan.push({ category: 'transport', type: 'bus', date: d, quantity: 40, trips: 1 })
    plan.push({ category: 'electricity', date: d, quantity: 25, electricity: { inputMode: 'kwh' } })
    plan.push({ category: 'food', type: 'veg', date: d, quantity: 5 })
  }
  return plan
}

const typeOf = (p) => (p.category === 'electricity' ? 'grid' : p.type)
const kgOf = (p, F) => p.quantity * (p.trips || 1) * F[typeOf(p)]
/* Weekly totals by category, oldest first (rolling 7-day weeks ending today). */
function weeksOf(plan, F) {
  const weeksAgo = (d) => Math.floor((T - new Date(`${d}T00:00:00Z`)) / (7 * DAY))
  const n = Math.max(...plan.map((p) => weeksAgo(p.date))) + 1
  const w = Array.from({ length: n }, (_, i) => ({ weekStart: dayIso((n - 1 - i) * 7 + 6), transport: 0, electricity: 0, food: 0 }))
  for (const p of plan) w[n - 1 - weeksAgo(p.date)][p.category] += kgOf(p, F)
  return w
}
const meanStd = (vals) => {
  const m = vals.reduce((s, v) => s + v, 0) / vals.length
  return [m, Math.sqrt(vals.reduce((s, v) => s + (v - m) ** 2, 0) / vals.length)]
}

async function logAll(call, plan, label) {
  let ok = 0
  for (const p of plan) if ((await call('POST', '/activities', { ...p, today })).status === 201) ok += 1
  check(ok === plan.length, `${label}: ${ok}/${plan.length} activities saved over ${weeksOf(plan, { bus: 1, car: 1, grid: 1, chicken: 1, veg: 1 }).length} weeks`)
}

async function main() {
  const a = client()
  const b = client()
  const anon = client()

  const health = await anon('GET', '/health')
  check(health.status === 200 && health.json?.db === 'connected', 'GET /api/health — server up, database connected')
  if (health.json?.db !== 'connected') return

  // ── Protection ──────────────────────────────────────────────────────────────────
  check((await anon('GET', `/insights${q}`)).status === 401, 'not signed in → GET /api/insights is refused (401)')
  check((await anon('GET', `/notifications${q}`)).status === 401, 'not signed in → GET /api/notifications is refused (401)')

  const A = newUser('spike')
  const B = newUser('steady')
  check((await a('POST', '/auth/register', A)).status === 201, 'account "spike" registered')
  check((await b('POST', '/auth/register', B)).status === 201, 'account "steady" registered')
  // The X-Requested-With (CSRF) guard is only for requests that change data; reading still needs the session cookie.
  check((await anon('GET', `/notifications${q}`, null, { appHeader: false })).status === 401, 'no session (and no app header) → GET /api/notifications is refused (401)')

  // ── A new account: empty answers, no crash ──────────────────────────────────────
  let r = await a('GET', `/insights${q}`)
  let ins = r.json
  check(r.status === 200 && ins?.weeksOfData === 0 && ins.forecast === null && ins.anomalies.length === 0 && ins.recommendations.length === 0, 'new account: insights has no forecast, no spikes, no tips (200)')
  check(ins?.enoughData?.forecast === false && ins.enoughData.anomalies === false && ins.topContributors?.items.length === 0, 'new account: enoughData false, no contributors')
  r = await a('GET', `/notifications${q}`)
  check(r.status === 200 && r.json?.count === 0 && r.json.notifications.length === 0, 'new account: no notifications')
  r = await a('GET', `/dashboard${q}`)
  check(r.status === 200 && r.json?.forecast === null && r.json.insights?.anomalyCount === 0 && r.json.insights.topTip === null, 'new account: dashboard forecast null, empty insights preview')

  // ── Data ────────────────────────────────────────────────────────────────────────
  const F = Object.fromEntries((await a('GET', '/factors')).json.factors.map((f) => [f.activity, f.value]))
  const spikePlan = planSpike()
  const steadyPlan = planSteady()
  await logAll(a, spikePlan, 'spike')
  await logAll(b, steadyPlan, 'steady')

  // ── Spike user: insights ────────────────────────────────────────────────────────
  const weeks = weeksOf(spikePlan, F)
  const [mean, std] = meanStd(weeks.slice(0, -1).map((w) => w.transport))
  const latest = weeks[weeks.length - 1]
  r = await a('GET', `/insights${q}`)
  ins = r.json
  check(r.status === 200 && ins?.weeksOfData === weeks.length && ins.enoughData.forecast && ins.enoughData.anomalies, `spike: ${ins?.weeksOfData} weeks of data, enough for forecast and spike check`)
  const lastWeek = ins?.weekly?.at(-1)
  check(lastWeek?.weekEnd === today && near(lastWeek.transport, latest.transport, 0.001) && near(lastWeek.totalKg, latest.transport + latest.electricity + latest.food, 0.001), `spike: latest week ${lastWeek?.weekStart}…${lastWeek?.weekEnd} totals match the hand calculation`)

  const spike = ins?.anomalies?.[0]
  check(ins?.anomalies?.length === 1 && spike.category === 'transport', 'spike: exactly one alert — transport (electricity and food are steady)')
  // The bar is the highest of mean + 2 × std, 1.2 × mean and mean + 1 kg (spikeThreshold in insights.js).
  const bar = Math.max(mean + 2 * std, mean * 1.2, mean + 1)
  check(near(spike?.observedKg, latest.transport) && near(spike.expectedKg, mean) && near(spike.stdKg, std) && near(spike.thresholdKg, bar) && spike.observedKg > spike.thresholdKg,
    `spike: observed ${spike?.observedKg} kg > max(mean ${round(mean)} + 2 × std ${round(std)}, 1.2 × mean, mean + 1 kg) = ${round(bar)} kg (matches hand calculation)`)
  check(spike?.weeksOfHistory === weeks.length - 1 && spike.weekEnd === today && spike.mainActivity === 'car', 'spike: 6 weeks of history, in the week ending today, mostly car')
  check(typeof spike?.explanation === 'string' && spike.explanation.includes(`${round(latest.transport, 1).toFixed(1)} kg`) && spike.explanation.includes('car trips') && !/[.!?]\s+\S/.test(spike.explanation),
    `spike: one-sentence explanation — "${spike?.explanation}"`)

  // top 3 contributors this month
  const monthStart = `${today.slice(0, 7)}-01`
  const inMonth = spikePlan.filter((p) => p.date >= monthStart)
  const byType = {}
  for (const p of inMonth) byType[typeOf(p)] = (byType[typeOf(p)] || 0) + kgOf(p, F)
  const monthTotal = Object.values(byType).reduce((s, v) => s + v, 0)
  const expTop = Object.entries(byType).sort((x, y) => y[1] - x[1]).slice(0, 3)
  const top = ins?.topContributors
  check(near(top?.totalKg, monthTotal) && top.items.length === Math.min(3, expTop.length) && top.items.every((it, i) => it.activity === expTop[i][0] && near(it.kg, expTop[i][1]) && near(it.percent, (expTop[i][1] / monthTotal) * 100, 0.06)),
    `top contributors this month: ${top?.items.map((it) => `${it.activity} ${it.percent}%`).join(', ')}`)

  // recommendations (last 30 days)
  const last30 = spikePlan.filter((p) => p.date >= dayIso(29))
  const amount = (t) => last30.filter((p) => typeOf(p) === t).reduce((s, p) => s + p.quantity * (p.trips || 1), 0)
  const exp = [
    { from: 'car', to: 'bus', saving: amount('car') * (F.car - F.bus) },
    { from: 'chicken', to: 'veg', saving: amount('chicken') * (F.chicken - F.veg) },
  ].sort((x, y) => y.saving - x.saving)
  const recs = ins?.recommendations || []
  check(recs.length === 2 && recs.every((t, i) => t.fromActivity === exp[i].from && t.toActivity === exp[i].to && near(t.estSavingKg, exp[i].saving) && t.rank === i + 1),
    `tips ranked by saving: ${recs.map((t) => `#${t.rank} ${t.fromActivity}→${t.toActivity} ${t.estSavingKg} kg`).join(', ')}`)
  check(recs.every((t) => t.newFactor < t.oldFactor && near(t.estSavingKg, t.quantity * (t.oldFactor - t.newFactor)) && t.status === 'open' && t.id && t.title && t.detail), 'every tip: saving = quantity × (old − new factor), open, with title and detail')
  check(ins?.recommendationStats?.open === 2 && ins.recommendationStats.completed === 0, 'tip stats: 2 open, 0 completed')

  // forecast
  const fc = ins?.forecast
  const baseline = round(latest.transport + latest.electricity + latest.food)
  check(fc?.weeksUsed === weeks.length && fc.targetWeekStart === dayIso(-1) && fc.targetWeekEnd === dayIso(-7) && near(fc.baselineKg, baseline), `forecast: next week ${fc?.targetWeekStart}…${fc?.targetWeekEnd}, baseline ${fc?.baselineKg} kg = last week's total`)
  if (fc?.fallback) {
    check(fc.source === 'fallback' && fc.predictedKg === fc.baselineKg && ['ML_NOT_CONFIGURED', 'ML_TIMEOUT', 'ML_ERROR'].includes(fc.reason), `forecast: ML service unavailable (${fc.reason}) → baseline with the fallback flag`)
  } else {
    check(fc?.source === 'model' && /^rf-/.test(fc.modelVersion) && fc.predictedKg > 0, `forecast: from the ML model ${fc?.modelVersion}: ${fc?.predictedKg} kg`)
    if (ML) {
      const body = { weeks: weeks.map((w) => ({ week_start: w.weekStart, transport_kg: round(w.transport, 4), electricity_kg: round(w.electricity, 4), food_kg: round(w.food, 4) })) }
      const direct = await (await fetch(`${ML}/forecast`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json()
      check(near(direct.predicted_kg, fc.predictedKg) && direct.model_version === fc.modelVersion, `forecast equals the ML service's own answer for the same weeks (${direct.predicted_kg} kg)`)
    }
  }

  // asking again reuses the saved results (no duplicates)
  const again = (await a('GET', `/insights${q}`)).json
  check(again?.forecast?.id === fc?.id && again.forecast.updatedAt === fc.updatedAt && (fc.fallback || again.forecast.predictedKg === fc.predictedKg), 'asking again reuses the saved forecast (same document, not recomputed)')
  check(again?.anomalies?.[0]?.id === spike?.id && again.recommendations.map((t) => t.id).join() === recs.map((t) => t.id).join(), 'asking again keeps the same spike and tip documents (no duplicates)')

  // dashboard
  const dash = (await a('GET', `/dashboard${q}`)).json
  check(JSON.stringify(dash?.forecast) === JSON.stringify(again?.forecast), 'dashboard.forecast = the insights forecast')
  check(dash?.insights?.anomalyCount === 1 && dash.insights.latestAnomaly?.id === spike?.id && dash.insights.topTip?.id === recs[0]?.id && dash.insights.topContributor?.activity === expTop[0][0] && dash.insights.weeksOfData === weeks.length,
    'dashboard.insights preview: 1 spike, newest spike, #1 tip, top contributor')
  check(dash?.goal === null && typeof dash?.thisMonth?.totalKg === 'number' && dash.weekly.length === 8, 'dashboard: earlier fields unchanged (goal, thisMonth, 8-week trend)')

  // ── Spike user: notifications ───────────────────────────────────────────────────
  let n = (await a('GET', `/notifications${q}`)).json
  check(n?.count === 2 && n.notifications[0].type === 'anomaly' && n.notifications[0].category === 'transport' && n.notifications[0].text === spike?.explanation && n.notifications[0].anomalyId === spike?.id,
    'notifications: the transport spike alert, with its explanation')
  check(n?.notifications[1]?.type === 'tip' && n.notifications[1].recommendationId === recs[0]?.id && n.notifications[1].title === `Top tip: ${recs[0]?.title}`, `notifications: the #1 tip — "${n?.notifications[1]?.title}"`)
  const used = (await a('PUT', `/goals/current${q}`, { goalType: 'kg_cap', goalValue: 100000 })).json?.goal?.usedKg
  await a('PUT', `/goals/current${q}`, { goalType: 'kg_cap', goalValue: round(used / 2) || 1 })
  n = (await a('GET', `/notifications${q}`)).json
  const goalN = n?.notifications?.find((x) => x.type === 'goal')
  check(n?.count === 3 && goalN?.level === 'exceeded' && goalN.title === 'Monthly goal exceeded' && n.notifications.map((x) => x.type).join() === 'anomaly,goal,tip', `goal exceeded → "${goalN?.title}": ${goalN?.text}`)
  await a('PUT', `/goals/current${q}`, { goalType: 'kg_cap', goalValue: round(used / 0.85, 2) })
  n = (await a('GET', `/notifications${q}`)).json
  const warnN = n?.notifications?.find((x) => x.type === 'goal')
  check(warnN?.level === 'warning' && warnN.percentUsed >= 80 && warnN.percentUsed <= 100, `goal at ${warnN?.percentUsed}% → "${warnN?.title}"`)
  await a('PUT', `/goals/current${q}`, { goalType: 'kg_cap', goalValue: round(used * 2, 2) })
  n = (await a('GET', `/notifications${q}`)).json
  check(!n?.notifications?.some((x) => x.type === 'goal'), 'goal at 50% → no goal notification')

  // ── Steady user: no spike, no tip, no notifications ─────────────────────────────
  const sIns = (await b('GET', `/insights${q}`)).json
  check(sIns?.weeksOfData === 7 && sIns.anomalies.length === 0, 'steady: 7 weeks of data and no spike')
  check(sIns?.recommendations?.length === 0, 'steady: no tips (bus, vegetable meals and grid electricity have no lower-factor alternative)')
  check(sIns?.forecast && near(sIns.forecast.baselineKg, round(weeksOf(steadyPlan, F).at(-1).transport + weeksOf(steadyPlan, F).at(-1).electricity + weeksOf(steadyPlan, F).at(-1).food)), 'steady: forecast baseline = its own last week')
  n = (await b('GET', `/notifications${q}`)).json
  check(n?.count === 0, 'steady: no notifications')

  // ── Isolation ───────────────────────────────────────────────────────────────────
  check(!sIns?.topContributors?.items.some((it) => it.activity === 'car' || it.activity === 'chicken') && sIns.forecast?.id !== again?.forecast?.id, "steady never sees the spike account's data (no car, no chicken, own forecast)")
  const aAgain = (await a('GET', `/insights${q}`)).json
  check(!aAgain?.topContributors?.items.some((it) => it.activity === 'veg') && aAgain.weekly.at(-1).transport === lastWeek?.transport, "spike never sees the steady account's data")

  // ── Deleting the car trip removes the spike and its tip ─────────────────────────
  const list = (await a('GET', '/activities?limit=100')).json?.items || (await a('GET', '/activities')).json?.activities || []
  const carAct = list.find((x) => x.type === 'car')
  check(carAct && (await b('DELETE', `/activities/${carAct.id}`)).status === 404, "steady cannot delete the spike account's activity (404)")
  check(carAct && (await a('DELETE', `/activities/${carAct.id}`)).status === 200, 'spike: car trip deleted')
  const after = (await a('GET', `/insights${q}`)).json
  check(after?.anomalies?.length === 0 && !after.recommendations.some((t) => t.fromActivity === 'car') && after.recommendations[0]?.fromActivity === 'chicken' && after.recommendations[0].rank === 1, 'after deleting it: no spike, the car tip is gone, chicken tip is now #1')
  check(after?.forecast?.id === fc?.id && after.forecast.inputHash === undefined && near(after.forecast.baselineKg, round(baseline - 200 * F.car)), 'after deleting it: the forecast is recomputed from the new weekly totals')
  n = (await a('GET', `/notifications${q}`)).json
  check(!n?.notifications?.some((x) => x.type === 'anomaly') && n.notifications.some((x) => x.type === 'tip'), 'after deleting it: no spike notification any more')
}

try {
  await main()
} catch (err) {
  failed += 1
  console.log('FAIL  unexpected error:', err.message)
}
console.log(`\n${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
