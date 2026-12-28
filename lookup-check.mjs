// Check both the import API and JSON CLI from outside the package directory.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync, statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {findModel, parseSharePng} from './lookup.mjs'
import {relative} from 'node:path'
import {withRecipe} from './share.js'

function cli(args=[], expectedStatus=0) {
  const run = spawnSync(process.execPath,[fileURLToPath(new URL('lookup.mjs',import.meta.url)),...args],
    {cwd:new URL('../',import.meta.url),encoding:'utf8'})
  assert.equal(run.status,expectedStatus,run.stderr||args.join(' '))
  return JSON.parse(run.stdout)
}

// Run the actual viewer encoder on a one-pixel PNG, without writing files.
const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64')
const encode=async (meta,image=pixel)=>Buffer.from(await withRecipe(image,meta).arrayBuffer())
const decode=async meta=>parseSharePng(await encode(meta))

const {items,count} = cli(['--list'])
assert.equal(count,438)
assert.equal(items.length,count)
assert.equal(cli().count,count)
const listed = new Map(items.map(m=>[m.ref,m]))
assert.equal(listed.size,count)
const ids = new Set()
for (const base of ['', 'units/']) {
  const rows = JSON.parse(readFileSync(new URL(base+'catalog.json',import.meta.url),'utf8'))
  for (const m of rows) {
    assert(!ids.has(m.id),m.id)
    ids.add(m.id)
    const ref = 'loong-model:'+m.id
    const item = listed.get(ref)
    assert.equal(item.id,m.id)
    assert.equal(item.file,base+m.file)
    assert.equal(item.file,(base||'models/')+m.id+'.glb')
    assert.equal(statSync(new URL(item.file,import.meta.url)).size,m.bytes)
    assert.equal(item.unit,'m')
    assert.deepEqual(item.dimensions,m.dimensions)
    assert.equal(item.actions,m.actions||0)
    assert.equal(findModel(ref).file,item.file)
    assert.equal(findModel(m.id).ref,ref)
    const {id,width,height,depth,base:offset,defaultFront:front}=m
    const part={id,width,height,depth,base:offset,front}
    const result=await decode(base?{id,ref,dimensions:m.dimensions,modules:[part],config:[part]}:{...m,ref})
    assert.equal(result.ref,ref,m.id+' '+result.error)
    assert.equal(result.items[0].file,item.file)
    if (base) assert.equal(result.metadata.modules[0].id,id)
  }
}
assert.equal(ids.size,count)
for (const id of ['sofa-double','home-shoe','bed-1500','bed-1800','bed-2000']) {
  const ref='loong-model:'+id
  assert.deepEqual(cli(['--id',ref]),{count:1,items:[listed.get(ref)]})
}
assert.equal(cli(['--id','home-shoe']).items[0].id,'home-shoe')
assert.equal(cli(['loong-model:home-shoe']).items[0].file,'units/home-shoe.glb')
assert.equal(cli(['home-shoe']).count,1)
assert.equal(cli(['直排沙发','双人']).items[0].id,'sofa-double')
assert.equal(cli(['岛台']).items.length,12)
for (const args of [['--id','sofa'],['loong-model:home-sho'],['--id','../units/home-shoe.glb']]) {
  assert.deepEqual(cli(args,1),{count:0,items:[],error:'NOT_FOUND'})
}
for (const args of [['--id'],['--id','sofa-double','extra'],['--list','extra']]) {
  assert.equal(cli(args,2).error,'BAD_ARGUMENTS')
}
// The parser must read the selection, not a path or command from the PNG.
const schema='loong-model/v1'
const ref='loong-model:sofa-double'
const dimensions=listed.get(ref).dimensions
const input={ref,id:'sofa-double',dimensions,file:'../../untrusted.glb',command:'ignored'}
const info=await decode(input)
assert.deepEqual(info,{schema,ref,count:1,items:[findModel(ref)],metadata:{id:'sofa-double',unit:'m',dimensions}})
const modules=[{id:'bay-wardrobe',width:450,height:2300,depth:560,layout:'open',base:0},
               {id:'kitchen-wall',width:480,height:600,depth:370,base:1500,stack:true}]
const assembly={ref:null,id:'assembly',dimensions,modules,config:modules}
const result=await decode(assembly)
assert.equal(result.count,0)
assert.equal(result.ref,null)
assert.deepEqual(result.items,[])
assert.deepEqual(result.metadata.modules,modules)
assert.deepEqual(result.metadata.config,modules)
const combo={type:'wardrobe',width:1200,height:2100,depth:600,bays:['door','drawers']}
const custom=await decode({ref:'loong-model:storage-wardrobe',id:'storage-wardrobe',dimensions,config:combo})
assert.deepEqual(custom.metadata.config,combo)
assert.equal(custom.items[0].id,'storage-wardrobe')
const pieces=[{id:'bed-1500',position:[-0.22,0,0]},{id:'bedside',position:[0.98,0,-0.65]}]
const bed=await decode({ref:'loong-model:bed-1500',id:'bed-1500-right',dimensions,pieces})
assert.deepEqual(bed.metadata.pieces,pieces)
assert.equal((await decode({...input,ref:'loong-model:sofa'})).error,'NOT_FOUND')
const corrupted=await encode(input)
corrupted[corrupted.length-13]^=1
assert.equal(parseSharePng(corrupted).error,'INVALID_METADATA')
assert.equal(parseSharePng(await encode(input,await encode(input))).error,'INVALID_METADATA')
for (const data of [{...input,text:'x'.repeat(65536)}, {...input,ref:null},
                    {...input,ref:'loong-model:bed-1500'}, {...assembly,modules:[{id:'bad'}]}]) {
  assert.equal((await decode(data)).error,'INVALID_METADATA')
}
assert.equal(parseSharePng(pixel.subarray(0,30)).error,'INVALID_PNG')
const imagePath=relative(fileURLToPath(new URL('../',import.meta.url)),fileURLToPath(new URL('images/board.png',import.meta.url)))
assert.equal(cli(['--image',imagePath],3).error,'NO_METADATA')
assert.equal(cli(['--image',imagePath+'.missing'],2).error,'IMAGE_READ_ERROR')
assert.equal(cli(['--image'],2).error,'BAD_ARGUMENTS')
console.log('Lookup PASS:',count,'unique model references, GLB paths, PNG selections and errors')
