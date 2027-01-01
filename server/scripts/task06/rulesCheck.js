/*
 * Task 06 — tests of the insight rules, with no database and no server:
 *   - weekly totals (rolling 7-day weeks ending today)
 *   - the spike rule (mean + 2 × std, at least 4 previous weeks) and its one-sentence explanation
 *   - recommendations (saving = quantity × (old − new factor), ranked by saving)
 *   - the ML client's fallback to the baseline (not configured, timeout, error, bad answer)
 *
 *   node scripts/task06/rulesCheck.js        (run in server/; it needs server/.env only because the
 *                                             config module reads it — nothing connects to the database)
 * Exit code 0 = every check passed.
 */
process.env.MONGODB_URI ||= 'mongodb://127.0.0.1:1/unused'
process.env.JWT_SECRET ||= 'x'.repeat(40)

const { weeklyTotals, detectSpikes, recommendationCandidates, spikeExplanation, spikeThreshold, SPIKE_MIN_HISTORY } = await import('../../src/services/insights.js')
const { forecastNextWeek, toMlPayload } = await import('../../src/services/mlClient.js')
const { EMISSION_FACTORS } = await import('../../src/data/emissionFactors.js')

let passed = 0
let failed = 0
function check(ok, text) {
  if (ok) passed += 1
  else failed += 1
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${text}`)
}
const near = (a, b, eps = 0.01) => Math.abs(a - b) <= eps
const today = new Date('2026-12-24T00:00:00Z')
const week = (category, kgByWeek) => kgByWeek.map((kg, w) => ({ week: w, category, kg })) // w = weeks before today

/* ---------- weekly totals ---------- */
console.log('— weekly totals')
const rows = [...week('transport', [30, 10, 0, 12]), ...week('electricity', [20, 20, 20, 20]), { week: 200, category: 'food', kg: 5 }]
const weeks = weeklyTotals(rows, today)
check(weeks.length === 4, 'from the first week with data to today (4 weeks; data older than 104 weeks ignored)')
check(weeks[3].weekEnd === '2026-12-24' && weeks[3].weekStart === '2026-12-18', 'latest week = the 7 days ending today')
check(weeks[0].weekStart === '2026-11-27' && weeks[0].weekEnd === '2026-12-03', 'oldest week first, exactly 7 days apart')
check(weeks[1].transport === 0 && weeks[1].totalKg === 20, 'a week with nothing logged counts as 0 kg')
check(weeklyTotals([], today).length === 0, 'no data → no weeks')

/* ---------- spike rule ---------- */
console.log('— spike rule')
const mk = (values) => values.map((t, i) => ({ weekStart: `w${i}`, weekEnd: `e${i}`, transport: t, electricity: 20, food: 10 }))
// previous weeks 10, 12, 8, 10 → mean 10, std √2 ≈ 1.414 → threshold ≈ 12.83
let s = detectSpikes(mk([10, 12, 8, 10, 13]))
check(s.length === 1 && s[0].category === 'transport', '13 kg > mean 10 + 2 × 1.414 → transport spike')
check(near(s[0].expectedKg, 10) && near(s[0].stdKg, 1.41) && near(s[0].thresholdKg, 12.83), 'expected 10, std 1.41, threshold 12.83')
check(s[0].changePct === 30 && s[0].weeksOfHistory === 4, '+30% vs the usual week, 4 weeks of history')
check(detectSpikes(mk([10, 12, 8, 10, 12.8])).length === 0, '12.8 kg is below the threshold → no spike')
check(detectSpikes(mk([10, 10, 10, 10, 10])).length === 0, 'a steady user (same every week) → no spike')
check(detectSpikes(mk([10, 12, 8, 40])).length === 0, `fewer than ${SPIKE_MIN_HISTORY} previous weeks → no spike, however big`)
s = detectSpikes(mk([0, 0, 0, 0, 5]))
check(s.length === 1 && s[0].changePct === null, 'something after 4 empty weeks is a spike (no % change)')
check(detectSpikes(mk([10, 12, 8, 10, 0])).length === 0, 'a drop is never a spike')
s = detectSpikes(mk([10, 12, 8, 10, 30]), { transport: 'car' })
check(s[0].explanation === 'Transport was 30.0 kg CO2e this week vs your usual 10.0 kg (3.0× your weekly average), mostly from car trips.', 'explanation is one sentence with the numbers and the main activity')
check(!/[.!?]\s+\S/.test(s[0].explanation), 'explanation has no second sentence')
check(spikeExplanation('electricity', 50, 0, 6, 'grid') === 'Electricity was 50.0 kg CO2e this week, after none in your previous 6 weeks.', 'explanation without a usual week')
const both = detectSpikes([...mk([10, 10, 10, 10]), { weekStart: 'x', weekEnd: 'y', transport: 13, electricity: 80, food: 10 }])
check(both.length === 2 && both[0].category === 'electricity', 'several spikes: the biggest jump above its threshold first')

// The bar is the highest of mean + 2 × std, 1.2 × mean and mean + 1 kg, so steady weeks need a real rise.
console.log('— spike rule: 20% and 1 kg minimum')
const e20 = (values) => detectSpikes(mk(values)).filter((x) => x.category === 'transport')
check(near(spikeThreshold(10, 0), 12) && near(spikeThreshold(2, 0), 3) && near(spikeThreshold(10, 3), 16) && near(spikeThreshold(0, 0), 1), 'threshold = max(mean + 2 × std, 1.2 × mean, mean + 1 kg)')
check(e20([10, 10, 10, 10, 10.5]).length === 0, 'steady 10 kg weeks, then +5% → no spike')
check(e20([10, 10, 10, 10, 11]).length === 0, 'steady 10 kg weeks, then +10% → no spike')
check(e20([10, 10, 10, 10, 12]).length === 0, 'steady 10 kg weeks, then exactly +20% (12 kg) → no spike (must be above the bar)')
s = e20([10, 10, 10, 10, 12.5])
check(s.length === 1 && near(s[0].thresholdKg, 12), 'steady 10 kg weeks, then 12.5 kg → spike, and thresholdKg is the real bar (12)')
check(e20([10, 10, 10, 10, 15]).length === 1, 'steady 10 kg weeks, then +50% → spike')
check(e20([2, 2, 2, 2, 2.5]).length === 0, 'small category: steady 2 kg, then +25% but only +0.5 kg → no spike')
check(e20([2, 2, 2, 2, 3.5]).length === 1, 'small category: steady 2 kg, then 3.5 kg (+1.5 kg) → spike')
check(e20([0, 0, 0, 0, 0.5]).length === 0, '4 empty weeks, then 0.5 kg → no spike (under 1 kg)')
check(e20([0, 0, 0, 0, 5]).length === 1, '4 empty weeks, then 5 kg → still a spike')
s = e20([10, 12, 8, 10, 13])
check(s.length === 1 && near(s[0].thresholdKg, 12.83), 'noisy weeks: mean + 2 × std (12.83) is the bar when it is the highest')
const emon = detectSpikes([23.56, 26.04, 24.8, 25.42, 24.18, 24.8, 26.04, 55.8].map((e, i) => ({ weekStart: `w${i}`, weekEnd: `e${i}`, transport: 2, electricity: e, food: 4 })))
check(emon.length === 1 && emon[0].category === 'electricity', 'heatwave week (about 25 kg a week, then 55.8 kg electricity) → electricity spike')
const eid = detectSpikes([11.64, 11.64, 11.64, 11.64, 11.64, 11.64, 11.64, 59.07].map((f, i) => ({ weekStart: `w${i}`, weekEnd: `e${i}`, transport: 2, electricity: 25, food: f })))
check(eid.length === 1 && eid[0].category === 'food', 'Eid week (11.64 kg a week, then 59.07 kg food) → food spike')

/* ---------- recommendations ---------- */
console.log('— recommendations')
const factors = {}
for (const f of EMISSION_FACTORS) factors[f.key] = { value: f.value, unit: f.unit }
const usage = [
  { category: 'transport', type: 'car', quantity: 200 },
  { category: 'transport', type: 'bus', quantity: 300 },
  { category: 'food', type: 'beef', quantity: 4 },
  { category: 'food', type: 'chicken', quantity: 28 },
  { category: 'electricity', type: 'grid', quantity: 150 },
  { category: 'food', type: 'veg', quantity: 10 },
]
const tips = recommendationCandidates(usage, factors)
const car = tips.find((t) => t.fromActivity === 'car')
const expCar = 200 * (factors['transport.car'].value - factors['transport.bus'].value)
check(car?.toActivity === 'bus' && near(car.estSavingKg, expCar), `car → bus, saving = 200 × (${factors['transport.car'].value} − ${factors['transport.bus'].value}) = ${expCar.toFixed(2)} kg`)
const chicken = tips.find((t) => t.fromActivity === 'chicken')
check(chicken?.toActivity === 'veg' && near(chicken.estSavingKg, 28 * (factors['food.chicken'].value - factors['food.veg'].value)), 'chicken → vegetable meals, saving = 28 × (old − new)')
const beef = tips.find((t) => t.fromActivity === 'beef')
check(beef?.toActivity === 'veg' && near(beef.estSavingKg, 4 * (factors['food.beef'].value - factors['food.veg'].value)), 'beef → its biggest saving (vegetable meals)')
check(tips.every((t, i) => i === 0 || tips[i - 1].estSavingKg >= t.estSavingKg), 'ranked by saving, biggest first')
check(tips.length === 3, 'one tip per activity; bus, vegetable meals and grid electricity have no lower-factor alternative')
check(tips.every((t) => t.newFactor < t.oldFactor && t.estSavingKg > 0), 'every tip uses a lower factor and saves something')
check(car.title === 'Take the bus instead of a car' && /200\.0 km by car/.test(car.detail), 'tip title and detail are readable')
check(recommendationCandidates([], factors).length === 0, 'no activities → no tips')

/* ---------- ML client fallback ---------- */
console.log('— ML client')
const w5 = [10, 11, 12, 13, 14].map((t, i) => ({ weekStart: new Date(Date.UTC(2026, 10, 2 + 7 * i)).toISOString().slice(0, 10), transport: t, electricity: 20, food: 10 }))
const payload = toMlPayload(w5)
check(payload.weeks.length === 5 && payload.weeks[0].week_start === '2026-11-02' && payload.weeks[4].transport_kg === 14, 'request body: weeks oldest first, in the ML service format')
let f = await forecastNextWeek(w5, { url: '' })
check(f.fallback && f.reason === 'ML_NOT_CONFIGURED' && f.predictedKg === 44 && f.baselineKg === 44, 'no ML_SERVICE_URL → baseline (last week = 44 kg) with the fallback flag')
f = await forecastNextWeek(w5, { url: 'http://ml.test', timeoutMs: 100, fetchImpl: (_u, o) => new Promise((_r, reject) => {
  const asleep = setTimeout(() => {}, 5000) // a sleeping service: never answers (keeps the process alive like a real socket)
  o.signal.addEventListener('abort', () => { clearTimeout(asleep); reject(o.signal.reason) })
}) })
check(f.fallback && f.reason === 'ML_TIMEOUT' && f.predictedKg === 44, 'service asleep (no answer within the timeout) → baseline + flag')
f = await forecastNextWeek(w5, { url: 'http://ml.test', fetchImpl: async () => new Response('{}', { status: 503 }) })
check(f.fallback && f.reason === 'ML_ERROR', 'service error (HTTP 503) → baseline + flag')
f = await forecastNextWeek(w5, { url: 'http://ml.test', fetchImpl: async () => { throw new TypeError('fetch failed') } })
check(f.fallback && f.reason === 'ML_ERROR', 'service unreachable → baseline + flag')
f = await forecastNextWeek(w5, { url: 'http://ml.test', fetchImpl: async () => Response.json({ predicted_kg: 'x' }) })
check(f.fallback && f.reason === 'ML_ERROR', 'unexpected answer → baseline + flag')
let sent = null
f = await forecastNextWeek(w5, { url: 'http://ml.test', fetchImpl: async (u, o) => { sent = { u, body: JSON.parse(o.body) }; return Response.json({ predicted_kg: 47.123, baseline_kg: 44, model_version: 'rf-test' }) } })
check(!f.fallback && f.predictedKg === 47.12 && f.modelVersion === 'rf-test', 'service answers → its forecast, no flag')
check(sent?.u === 'http://ml.test/forecast' && sent.body.weeks.length === 5, 'calls ML_SERVICE_URL/forecast with the weekly totals')

console.log(`\n${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
