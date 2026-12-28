// Exercise the same pure assembly API as the board and the offline exporter.
// Measure geometry in world space, with no dependence on cached mesh bounds.
import {readFileSync} from 'node:fs'
import {buildSync} from 'esbuild'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const dir=fileURLToPath(new URL('.',import.meta.url))
const src=buildSync({
 absWorkingDir:dir,
 platform:'node',bundle:true,format:'esm',write:false,
 stdin:{resolveDir:dir,contents:`
  export {units,assemble} from './units.js'
  export {bayUnits,columns,suite} from './modules.js'
  export {defaults,cabinetTypes,layout} from './options.js'
  export {fronts} from './atelier.js'
  export {Box3,Vector3} from 'three'
 `}
}).outputFiles[0].contents
const {units,assemble,bayUnits,columns,suite,defaults,cabinetTypes,layout,fronts,Box3,Vector3}=
 await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))

const stats={assemblies:0,parts:0,doorStyles:0,recipes:0}
const mm=obj=>new Box3().setFromObject(obj,true)
const dims=box=>box.getSize(new Vector3()).multiplyScalar(1000)
const epsilon=.01 // mm, allows Float32 geometry rounding
function close(actual,expected,label){
 assert(Math.abs(actual-expected)<epsilon,label+' measured '+actual+' mm, expected '+expected+' mm')
}

function check(parts,gap=0){
 const before=structuredClone(parts)
 const group=assemble(parts,gap)
 assert.deepEqual(parts,before,'The preview must not change its input recipe')
 assert.equal(group.children.length,parts.length)
 const boxes=group.children.map(mm)
 const back=-Math.max(...parts.map(p=>p.depth))/2
 const slots=[]
 for(const [i,p] of parts.entries()){
   if(!i||!p.stack)slots.push({width:0,box:new Box3()})
   const slot=slots.at(-1)
   slot.width=Math.max(slot.width,p.width)
   slot.box.union(boxes[i])
 }
 let width=0
 for(const [i,slot] of slots.entries()){
   if(i)close((slot.box.min.x-slots[i-1].box.max.x)*1000,gap,'slot gap')
   width+=slot.width+(i?gap:0)
 }
 for(const [i,p] of parts.entries()){
   const node=group.children[i],b=boxes[i],d=dims(b)
   assert.equal(node.userData.unitId,p.id)
   node.traverse(o=>{if(o.isMesh)assert.equal(o.userData.bay,i,p.id+' picking')})
   close(d.x,p.width,p.id+' width')
   close(d.y,p.height,p.id+' height')
   close(d.z,p.depth,p.id+' depth')
   close(b.min.z*1000,back,p.id+' rear alignment')
   const base=p.base||0
   if(i&&p.stack){
     close(b.min.y*1000,Math.max(base,boxes[i-1].max.y*1000),p.id+' stack')
     close((b.min.x+b.max.x)*500,(boxes[i-1].min.x+boxes[i-1].max.x)*500,p.id+' centre')
   }else{
     close(b.min.y*1000,base,p.id+' base')
   }
   for(let j=0;j<i;j++){
     const overlap=dims(b.clone().intersect(boxes[j]))
     assert(Math.min(...overlap.toArray())<epsilon,p.id+' intersects '+parts[j].id)
   }
 }
 const box=mm(group)
 close(dims(box).x,width,'assembly width')
 close((box.min.x+box.max.x)*500,0,'assembly centre')
 stats.assemblies++;stats.parts+=parts.length
 return group
}

const recipes=new Map()
function recipe(id,parts){
 check(parts)
 check(parts,50)
 check(parts,140)
 recipes.set(id,parts)
}
for(const type of Object.keys(cabinetTypes)){
 const config=defaults(type)
 recipe(type==='bookcase'?type:'storage-'+type,columns(config))
 for(const [width,height,depth] of [[1200,400,300],[2237,1173,442],[4200,2800,700]]){
   const bays=layout(type,width)
   const parts=columns({type,width,height,depth,bays})
   assert.equal(parts.reduce((n,p)=>n+p.width,0),width)
   assert(parts.every((p,i)=>Number.isInteger(p.width)&&p.layout===bays[i]))
   assert(Math.max(...parts.map(p=>p.width))-Math.min(...parts.map(p=>p.width))<=1)
   check(parts)
 }
}
for(const width of [1800,2400,3000]){
 const parts=suite(35,width)
 assert.equal(parts.length,width/300-1)
 assert.equal(parts.filter(p=>p.stack).length,width/600-1)
 recipe('kitchen-'+width,parts)
}
for(const width of [800,1200,1600]){
 const parts=suite(31,width)
 assert.equal(parts.length,width===1600?2:1)
 recipe('basin-cabinet-'+width,parts)
}
// Ensure metadata shipped with prebuilt models agrees with the editor.
for(const m of JSON.parse(readFileSync(resolve(dir,'catalog.json')))){
 const parts=recipes.get(m.id)
 if(!parts)continue
 assert.deepEqual(m.modules,parts,m.id+' stale modules')
 const size=dims(mm(check(parts)))
 for(const [i,axis] of ['width','height','depth'].entries())close(size.getComponent(i),m.dimensions[axis]*1000,m.id+' catalogue '+axis)
 stats.recipes++
}
assert.equal(stats.recipes,recipes.size)

// Different fronts must yield distinct geometry, both as separate samples and
// when applied to a plain cabinet using the in-place finish switcher.
const doors=units.filter(u=>u.doorSample)
assert.deepEqual(doors.map(u=>u.front).sort(),Object.keys(fronts).sort())
const signatures=new Set()
function signature(group){
 const rows=[]
 group.traverse(m=>{
   if(!m.isMesh)return
   const b=mm(m)
   rows.push([m.geometry.attributes.position.count,m.material.opacity,...[...b.min,...b.max].map(n=>Math.round(n*10000))])
 })
 return JSON.stringify(rows)
}
for(const door of doors){
 const actual=signature(check([door]))
 const changed=signature(check([{...doors[0],front:door.front}]))
 assert.equal(actual,changed,door.id+' front replacement')
 signatures.add(actual)
}
stats.doorStyles=signatures.size
assert.equal(stats.doorStyles,doors.length,'Duplicated front geometry')

// Independently sized cabinet units, including elevated and stacked parts.
const basic=[...units.filter(u=>!u.bespoke),...bayUnits.filter(u=>!u.basin)]
for(const [w,h,d] of [[1,1,1],[.8,.82,.85],[1.35,1.18,1.25]]){
 const parts=basic.map(p=>({...p,width:Math.round(p.width*w),height:Math.round(p.height*h),depth:Math.round(p.depth*d)}))
 for(let i=0;i<parts.length;i+=8)check(parts.slice(i,i+8))
}
for(const width of [600,979,1200]){
 const basin={...bayUnits.find(u=>u.basin),width}
 const mix=[doors[1],basin,{...doors[0],stack:true},basic[0]]
 check(mix);check(mix,140)
}
console.log(stats)
