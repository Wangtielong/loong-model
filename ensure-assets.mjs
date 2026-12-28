// Generate only on a fresh source checkout. Refuse to overwrite a partial model set.
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
const cwd = fileURLToPath(new URL('.', import.meta.url))
const snapshot = JSON.parse(readFileSync(new URL('models.lock.json', import.meta.url)))
const generated = Object.keys(snapshot.files).filter(f =>
  f.endsWith('.glb') && !/^models\/(sofa-|sectional-|sculptural\.|bed-\d)/.test(f))
const have = generated.filter(f => existsSync(new URL(f, import.meta.url)))
if (!have.length) {
  for (const args of [['build.mjs','models'],['export-units.mjs']])
    execFileSync(process.execPath, args, {cwd, stdio:'inherit'})
} else if (have.length !== generated.length) {
  throw Error('Incomplete GLB set. Back up local edits before running npm run assets.')
}
