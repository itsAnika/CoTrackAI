/*
 * Task 02 — keep the three copies of the emission factor dataset identical. No database needed.
 *
 *   node scripts/task02/factorData.js --check   checks the dataset and that both copies match it (exit 1 if not)
 *   node scripts/task02/factorData.js --write   regenerates both copies from the dataset
 *
 * The one source of truth: server/src/data/emissionFactors.js
 * Copy 1: docs/data/emission_factors_bd.json   (team research file; also read by ml-service/data/make_synthetic_data.py)
 * Copy 2: client/src/api/mock.js, between "// factors:start" and "// factors:end" (the fake API)
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { EMISSION_FACTORS, EXPECTED_VALUES } from '../../src/data/emissionFactors.js'

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const JSON_FILE = path.join(repo, 'docs/data/emission_factors_bd.json')
const MOCK_FILE = path.join(repo, 'client/src/api/mock.js')

// The order of the team's research table (docs/emission_factors_bd.md).
const ORDER = ['walk', 'cycle', 'rickshaw', 'metro', 'bus', 'cng', 'motorbike', 'car', 'grid', 'veg', 'fish', 'chicken', 'beef']
const ordered = [...EMISSION_FACTORS].sort((a, b) => ORDER.indexOf(a.activity) - ORDER.indexOf(b.activity))
const estimate = (f) => f.status !== 'verified'

/* docs/data/emission_factors_bd.json — keeps the original column names, adds the source metadata. */
export function jsonRows() {
  return ordered.map((f) => ({
    category: f.category,
    subtype: f.activity,
    kg_co2e_per_unit: f.value, // the number the app multiplies by (see gas_basis: some factors are CO2 only)
    unit: f.unit,
    source: f.sourceUrl,
    year: f.publicationYear,
    estimate: estimate(f),
    status: f.status,
    version: f.version,
    data_origin: f.country,
    geographic_scope: f.scope,
    gas_basis: f.gasBasis,
    unit_basis: f.unitBasis,
    source_citation: f.source,
    data_year: f.dataYear,
    methodology: f.methodology,
    assumptions: f.assumptions,
  }))
}

/* The same fields GET /api/factors returns (id is the factor key, because the mock has no database ids). */
export function mockRows() {
  return ordered.map((f) => ({
    id: f.key, key: f.key, category: f.category, activity: f.activity, value: f.value, unit: f.unit,
    country: f.country, year: f.year, source: f.source, version: f.version,
    estimate: estimate(f), status: f.status, gasBasis: f.gasBasis, sourceUrl: f.sourceUrl,
  }))
}

const jsonText = () => `${JSON.stringify(jsonRows(), null, 2)}\n`
const mockBlock = () => `// factors:start\nconst FACTORS = [\n${mockRows().map((r) => `  ${JSON.stringify(r)},`).join('\n')}\n]\n// factors:end`
const MOCK_RE = /\/\/ factors:start\r?\n[\s\S]*?\/\/ factors:end/

/* Rules every factor must follow. Returns a list of problems (empty = OK). */
export function validateDataset() {
  const problems = []
  const keys = EMISSION_FACTORS.map((f) => f.key)
  if (keys.length !== 13 || new Set(keys).size !== 13) problems.push('the dataset must have 13 different factors')
  for (const [k, v] of Object.entries(EXPECTED_VALUES)) {
    const f = EMISSION_FACTORS.find((x) => x.key === k)
    if (!f) problems.push(`missing ${k}`)
    else if (f.value !== v) problems.push(`${k} is ${f.value}, expected ${v}`)
  }
  for (const f of EMISSION_FACTORS) {
    for (const field of ['key', 'category', 'activity', 'unit', 'country', 'year', 'source', 'scope', 'status', 'gasBasis', 'unitBasis', 'methodology', 'version']) {
      if (f[field] == null || f[field] === '') problems.push(`${f.key}: missing ${field}`)
    }
    if (!['verified', 'provisional', 'unsourced'].includes(f.status)) problems.push(`${f.key}: unknown status ${f.status}`)
    if (f.status === 'provisional' && !/PROVISIONAL/.test(f.source)) problems.push(`${f.key}: provisional factor is not labelled PROVISIONAL in its source text`)
    if (f.status === 'unsourced' && !/UNSOURCED/.test(f.source)) problems.push(`${f.key}: unsourced factor is not labelled UNSOURCED in its source text`)
    if (f.gasBasis === 'CO2' && !/CH4\/N2O excluded/.test(f.source)) problems.push(`${f.key}: CO2-only factor does not say CH4/N2O are excluded`)
    if (f.status !== 'verified' && !(f.assumptions?.length)) problems.push(`${f.key}: a non-verified factor must list its assumptions`)
  }
  return problems
}

function check() {
  const problems = validateDataset()
  if (fs.readFileSync(JSON_FILE, 'utf8').replace(/\r\n/g, '\n') !== jsonText()) problems.push('docs/data/emission_factors_bd.json differs from the dataset (run --write)')
  const mock = fs.readFileSync(MOCK_FILE, 'utf8').replace(/\r\n/g, '\n').match(MOCK_RE)
  if (!mock) problems.push('client/src/api/mock.js has no "// factors:start … // factors:end" block')
  else if (mock[0] !== mockBlock()) problems.push('client/src/api/mock.js factors differ from the dataset (run --write)')
  return problems
}

function write() {
  const problems = validateDataset()
  if (problems.length) return problems // never write an invalid dataset
  fs.writeFileSync(JSON_FILE, jsonText())
  const text = fs.readFileSync(MOCK_FILE, 'utf8')
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  if (!MOCK_RE.test(text)) return ['client/src/api/mock.js has no "// factors:start … // factors:end" block']
  fs.writeFileSync(MOCK_FILE, text.replace(MOCK_RE, mockBlock().replace(/\n/g, eol)))
  return []
}

const mode = process.argv[2]
if (mode !== '--check' && mode !== '--write') {
  console.log('Usage: node scripts/task02/factorData.js --check | --write')
  process.exitCode = 1
} else {
  const problems = mode === '--write' ? write() : check()
  for (const p of problems) console.log('PROBLEM:', p)
  if (problems.length) process.exitCode = 1
  else {
    const n = (s) => EMISSION_FACTORS.filter((f) => f.status === s).length
    console.log(`${mode === '--write' ? 'written' : 'OK'}: 13 factors — ${n('verified')} verified, ${n('provisional')} provisional, ${n('unsourced')} unsourced`)
  }
}
