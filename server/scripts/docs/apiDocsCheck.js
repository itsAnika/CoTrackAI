/*
 * Task 08: checks that docs/API.md lists every endpoint, and only real ones.
 *
 *   node server/scripts/docs/apiDocsCheck.js            (from the repo's top folder)
 *   node server/scripts/docs/apiDocsCheck.js --doc other.md   (check another file, used to test this script)
 *
 * It reads the code, not a running server, so it needs no .env and no database:
 *   - server/src/app.js: which router is mounted at which path (api.use('/auth', authRouter)) and api.get('/health')
 *   - server/src/routes/*.js: every router.get/post/put/patch/delete('/path')
 *   - ml-service/main.py: every @app.get/post("/path")
 * Then it compares them with the "All endpoints at a glance" table of docs/API.md and checks that every endpoint
 * also has its own "### N. `METHOD path`" section with an example. Exit code 1 when something is missing.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const repoDir = path.resolve(serverDir, '..')
const docArg = process.argv.indexOf('--doc')
const docFile = docArg > 0 ? path.resolve(process.argv[docArg + 1]) : path.join(repoDir, 'docs', 'API.md')

const read = (file) => fs.readFileSync(file, 'utf8')
const key = (method, p) => `${method.toUpperCase()} ${p}`

/* 1. Endpoints in the code */
const app = read(path.join(serverDir, 'src', 'app.js'))

// import { a, b } from './routes/x.js'  or  import a from './routes/x.js'  →  router name → file
const routerFile = {}
for (const m of app.matchAll(/import\s+(\{[^}]*\}|\w+)\s+from\s+'\.\/routes\/([\w-]+\.js)'/g)) {
  const names = m[1].startsWith('{') ? m[1].slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean) : [m[1]]
  for (const n of names) routerFile[n] = m[2]
}

const code = new Map() // "GET /api/x" → where it was found
for (const m of app.matchAll(/api\.(get|post|put|patch|delete)\(\s*'([^']+)'/g)) code.set(key(m[1], `/api${m[2]}`), 'app.js')

for (const m of app.matchAll(/api\.use\(\s*'([^']+)'\s*,\s*(\w+)\s*\)/g)) {
  const [, mount, router] = m
  const file = routerFile[router]
  if (!file) throw new Error(`app.js mounts ${router} at ${mount}, but its import was not found`)
  const src = read(path.join(serverDir, 'src', 'routes', file))
  // A file with one default router calls it "router"; a file with several uses their exported names.
  const owner = src.includes(`export const ${router}`) ? router : 'router'
  const re = new RegExp(`\\b${owner}\\.(get|post|put|patch|delete)\\(\\s*'([^']+)'`, 'g')
  let found = 0
  for (const r of src.matchAll(re)) {
    const full = `/api${mount}${r[2] === '/' ? '' : r[2]}`
    code.set(key(r[1], full), `routes/${file}`)
    found++
  }
  if (!found) throw new Error(`no routes found for ${router} in routes/${file}`)
}

const mlFile = path.join(repoDir, 'ml-service', 'main.py')
const ml = new Map()
for (const m of read(mlFile).matchAll(/@app\.(get|post|put|patch|delete)\(\s*"([^"]+)"/g)) ml.set(key(m[1], m[2]), 'ml-service/main.py')

/* 2. Endpoints in docs/API.md */
const doc = read(docFile)
const table = new Set()
const tableMl = new Set()
for (const line of doc.split('\n')) {
  const m = line.match(/^\|\s*\d+\s*\|\s*`(GET|POST|PUT|PATCH|DELETE) ([^`]+)`(\s*\(ML service\))?/)
  if (m) (m[3] ? tableMl : table).add(key(m[1], m[2]))
}
const sections = new Set()
for (const m of doc.matchAll(/^###\s+\d+\.\s+`(GET|POST|PUT|PATCH|DELETE) ([^`?]+)/gm)) sections.add(key(m[1], m[2]))

/* 3. Compare */
const problems = []
const compare = (codeMap, docSet, label) => {
  for (const [k, where] of codeMap) if (!docSet.has(k)) problems.push(`missing from the ${label} table: ${k} (${where})`)
  for (const k of docSet) if (!codeMap.has(k)) problems.push(`in the ${label} table but not in the code: ${k}`)
}
compare(code, table, 'API server')
compare(ml, tableMl, 'ML service')
for (const k of [...code.keys(), ...ml.keys()]) if (!sections.has(k)) problems.push(`no "### N. \`${k}\`" section with an example: ${k}`)

console.log(`code: ${code.size} API server + ${ml.size} ML service endpoints | ${path.relative(repoDir, docFile)}: ${table.size} + ${tableMl.size} in the table, ${sections.size} sections`)
if (problems.length) {
  for (const p of problems) console.log(`  ✗ ${p}`)
  process.exit(1)
}
console.log('  ✓ every endpoint is documented, and every documented endpoint exists')
