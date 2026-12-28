// Compare the distributed models against the release snapshot. Never regenerate them here.
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const read = file => readFileSync(new URL(file, import.meta.url))
const hash = file => createHash('sha256').update(read(file)).digest('hex')
const lock = JSON.parse(read('models.lock.json'))
const ids = new Set()
let actions=0, moving=0
for (const [prefix,dir] of [['','models/'],['units/','units/']]) {
  const index = prefix+'catalog.json'
  assert.equal(hash(index),lock.files[index],index)
  const rows = JSON.parse(read(index))
  const present = readdirSync(new URL(dir,import.meta.url)).filter(n=>n.endsWith('.glb')).map(n=>dir+n)
  assert.deepEqual(present.sort(),rows.map(m=>prefix+m.file).sort())
  for (const m of rows) {
    assert(!ids.has(m.id),m.id)
    ids.add(m.id)
    const path = prefix+m.file
    assert.equal(hash(path), lock.files[path],path)
    actions+=m.actions||0
    if(m.actions) moving++
  }
}
assert.equal(Object.keys(lock.files).length,ids.size+2)
assert.deepEqual([ids.size,moving,actions],[lock.count,lock.moving,lock.actions])
console.log('loong-model GLB snapshot',lock.version,ids.size,'GLB,',moving,'interactive,',actions,'controls. SHA-256 OK.')
