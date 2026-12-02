/**
 * Fails unless the database this process resolves has every migration in
 * the release applied and in effect.
 *
 * WHY
 *
 * A deploy used to say nothing about its migrations. In the Stacks 0.75.755
 * bump (2026-12-01) one app's box printed "Nothing to migrate" without naming
 * the new file, another printed no migrate output at all, and the only proof
 * the tables existed was a signup working afterwards. statushq once shipped
 * six deploys in a row whose migrate step had failed, all green. A schema
 * that is behind the code is a 500 waiting for its first request.
 *
 * WHAT IT CHECKS
 *
 * `buddy migrate:status --json` compares the migration files, the ledger and
 * the live schema. This reads that audit and fails on:
 *
 *   - pending   a file in the release that the database has not applied
 *   - stranded  applied to the schema but missing from the ledger
 *   - partial   some of a migration's effects present, some missing
 *   - reverted  recorded as applied, but its effects are gone
 *   - an audit that could not run, or a dialect it cannot audit
 *   - the wrong corpus: a postgres database audited against the flat
 *     sqlite files when database/migrations/postgres exists
 *
 * NOT ON `migrate:status`'s OWN EXIT CODE. That exits 1 on any ledger row
 * whose file is gone, and five of the six HQ production ledgers carry such
 * rows from migrations renamed long ago, so gating on it would refuse every
 * deploy. Those rows are printed here, and never fail.
 *
 * WHERE IT RUNS
 *
 * In the box's preStart after `buddy migrate`, where the app migrates there:
 * ts-cloud runs preStart before it switches the release live, so a failure
 * here keeps the previous release serving. And from CI after the deploy,
 * over SSH, because preStart output never reaches the CI log: that copy is
 * the one that says in the run what the database holds.
 *
 * Read-only. It never runs a migration or repairs the ledger.
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const cli = join(process.cwd(), 'node_modules/@stacksjs/buddy/dist/cli.js')

const proc = Bun.spawn(['bun', cli, 'migrate:status', '--json'], {
  stdout: 'pipe',
  stderr: 'pipe',
})
const [out, err] = await Promise.all([
  new Response(proc.stdout).text(),
  new Response(proc.stderr).text(),
])
await proc.exited

function fail(message: string): never {
  console.error(`migrations: FAILED - ${message}`)
  process.exit(1)
}

interface Entry { file: string, status: string }
interface Audit {
  supported: boolean
  dialect: string
  dir: string
  entries: Entry[]
  orphans: { migration: string }[]
  gated: unknown[]
}

// The env loader and the logger can print before the JSON, so start at the
// first line that opens the object rather than at byte zero.
const lines = out.split('\n')
const open = lines.findIndex(line => line === '{')
let audit: Audit
try {
  if (open === -1)
    throw new Error('no JSON in its output')
  audit = JSON.parse(lines.slice(open).join('\n'))
}
catch (e) {
  const tail = (err || out).trim().split('\n').slice(-8).join('\n')
  fail(`\`buddy migrate:status --json\` did not produce an audit (${(e as Error).message}, exit ${proc.exitCode}):\n${tail}`)
}

if (!audit.supported)
  fail(`the "${audit.dialect}" dialect cannot be audited, so nothing here proves the schema is current`)

const corpus = join(process.cwd(), 'database/migrations', audit.dialect)
if (existsSync(corpus) && audit.dir !== corpus)
  fail(`a ${audit.dialect} database was audited against ${audit.dir}, not ${corpus}`)

const files = (status: string) => audit.entries.filter(e => e.status === status).map(e => e.file).sort()
const applied = files('applied')
const unverifiable = files('unverifiable')
const pending = files('pending')
const broken = [
  ...files('stranded').map(f => `${f} (stranded: in the schema, not in the ledger)`),
  ...files('partial').map(f => `${f} (partial: some effects missing)`),
  ...files('reverted').map(f => `${f} (reverted: recorded, but its effects are gone)`),
]
const newest = [...applied, ...unverifiable].sort().at(-1) ?? 'none'

console.log(`migrations: ${audit.dialect}, ${audit.dir.replace(`${process.cwd()}/`, '')}`)
console.log(`  ${applied.length + unverifiable.length} applied, ${pending.length} pending, ${broken.length} broken; newest applied: ${newest}`)
if (audit.gated.length)
  console.log(`  ${audit.gated.length} skipped because their feature is disabled`)
if (audit.orphans.length) {
  const names = audit.orphans.map(o => o.migration)
  console.log(`  ${names.length} ledger row(s) with no file on disk, from renamed or removed migrations (not a failure): ${names.slice(0, 3).join(', ')}${names.length > 3 ? `, +${names.length - 3} more` : ''}`)
}

if (pending.length || broken.length) {
  for (const f of pending) console.error(`  pending: ${f}`)
  for (const f of broken) console.error(`  broken:  ${f}`)
  fail(`${pending.length} pending and ${broken.length} broken migration(s); the schema does not match this release`)
}
