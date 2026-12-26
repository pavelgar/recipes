// Run from the repository root. Read the base inventory, so removing an entire
// development ledger or regenerating it cannot erase evidence of a lost case.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseLedger } from '../src/testing/ledger.ts'

const git = (...args: Array<string>) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
const base = git(
  'rev-parse',
  '--verify',
  '--end-of-options',
  (process.argv[2] ?? 'HEAD') + '^{commit}',
).trim()
const paths = git('ls-tree', '-r', '--name-only', '-z', base, '--', 'src/core')
  .split('\0')
  .filter((path) =>
    /^src\/core\/[^/]+\/__ledger__\/(?!held-out-)[\w-]+\.txt$/.test(path),
  )

let checked = 0
let lost = 0
let changed = 0
for (const path of paths) {
  const prior = parseLedger(path, git('show', base + ':' + path))
  if (existsSync(path) && realpathSync(path) !== resolve(path)) {
    throw new Error('Expected a regular development ledger at ' + path)
  }
  const current = parseLedger(
    path,
    existsSync(path) ? readFileSync(path, 'utf8') : '',
  )
  for (const [key, entry] of prior) {
    if (entry.status !== '✓') continue
    checked++
    const next = current.get(key)
    if (
      !next ||
      next.status === '?' ||
      next.status === '!' ||
      (next.status === '✗' &&
        JSON.stringify(next.want) !== JSON.stringify(entry.reading))
    ) {
      console.error(
        path + ': lost accepted case at base line ' + (entry.line + 1),
      )
      lost++
    } else if (
      next.status !== '✓' ||
      JSON.stringify(next.reading) !== JSON.stringify(entry.reading)
    ) {
      console.warn(
        path +
          ': review changed judgment or reading at line ' +
          (next.line + 1),
      )
      changed++
    }
  }
}
if (!checked)
  throw new Error('No accepted development examples found at ' + base)
console.log({ base, checked, lost, changed })
if (lost) process.exitCode = 1
