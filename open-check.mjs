// No browser is launched. Test both catalogues, URL escaping, and the CLI.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {launchPlan} from './open.mjs'

const file = fileURLToPath(new URL('离线 看板 %23 & 100%25/index.html', import.meta.url))
const resolvePage = () => file
for (const [os, executable] of [['darwin','open'], ['linux','xdg-open'], ['win32','rundll32.exe']]) {
  const plan = await launchPlan([], os, resolvePage)
  assert.equal(plan.command[0], executable)
  assert.equal(plan.dryRun, false)
  assert.equal(fileURLToPath(plan.url), file)
  assert.equal(new URL(plan.url).hash, '')
}
const rows = ['catalog.json','units/catalog.json'].flatMap(f =>
  JSON.parse(readFileSync(new URL(f,import.meta.url), 'utf8')))
for (const {id} of rows) {
  const model = await launchPlan(['loong-model:' + id], 'darwin', resolvePage)
  const raw = await launchPlan([id, '--dry-run'], 'linux', resolvePage)
  assert.equal(raw.dryRun, true)
  assert.equal(model.url, raw.url)
  assert.equal(fileURLToPath(model.url), file)
  assert.equal(new URL(model.url).hash, '#model=' + id)
}
const wide = await launchPlan(['loong-model：SOFA-DOUBLE'], 'darwin', resolvePage)
assert.equal(new URL(wide.url).hash, '#model=sofa-double')
for (const bad of ['', 'loong-model:', 'missing', '../index.html', 'sofa-double#x', 'sofa-double;echo x']) {
  await assert.rejects(launchPlan([bad], 'linux', () => assert.fail('unvalidated id')), /找不到/)
}
await assert.rejects(launchPlan(['sofa-double','sofa-four']), /用法/)
const launcher = fileURLToPath(new URL('open.mjs', import.meta.url))
const actual = execFileSync(process.execPath, [launcher, '--dry-run', 'loong-model:design-gallery'], {
  cwd:fileURLToPath(new URL('units/', import.meta.url)), encoding:'utf8'
}).trim()
const url = new URL(actual)
assert.equal(url.protocol, 'file:')
assert.equal(url.hash, '#model=design-gallery')
console.log('PASS: offline launcher and', rows.length, 'model URLs')
