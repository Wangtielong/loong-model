// Verify the actual GLBs as loaded by Three.js, including pivot conversion from
// millimetres and local coordinates in stacked, reflected and nested parts.
import {readFileSync} from 'node:fs'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
const dir=fileURLToPath(new URL('.',import.meta.url));process.chdir(dir)
const src=buildSync({absWorkingDir:dir,
 platform:'node',bundle:true,format:'esm',write:false,
 stdin:{resolveDir:dir,contents:`
 export {units,assemble} from './units.js'
 export {joints,mechanisms} from './kinematics.js'
 export {Box3,Vector3} from 'three'
 export {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
 export {make as islands} from './collection-islands.js'
 export {make as classics} from './collection-classics.js'
 export {make as residence} from './collection-residence.js'
 export {make as studio} from './collection-studio.js'
 export {make as living} from './living.js'
 export {make as bedroom} from './bedroom.js'
 export {make as wet} from './wet.js'
 export {make as decor} from './decor.js'
 export {make as blinds} from './blinds.js'
 export {court} from './court.js'
 `}}).outputFiles[0].contents
const api=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const {assemble,mechanisms,Box3,Vector3,GLTFLoader}=api
const catalogue=path=>JSON.parse(readFileSync(path+'catalog.json')).map(m=>({...m,file:path+m.file,unitModel:!!path}))
const records=[...catalogue(''),...catalogue('units/')]
const loader=new GLTFLoader(),box=o=>new Box3().setFromObject(o,true)
async function original(m){
 const {id,family:f,variant:v}=m
 let obj
 if(m.unitModel)obj=assemble([{id,base:0}])
 else if(m.modules)obj=assemble(m.modules)
 else if(m.collection)obj=api[m.collection](id)
 else if(id.startsWith('court-'))obj=await api.court(id,Uint8Array.from(gunzipSync(readFileSync('source/'+id+'.glb.gz'))).buffer)
 else if(f>=49)obj=api.blinds(id)
 else obj=api[f<=14||f===22||f===23?'living':f<28?'bedroom':f<41?'wet':'decor'](f,v)
 const b=box(obj),offset=b.getCenter(new Vector3())
 offset.y=b.min.y
 obj.position.sub(offset)
 obj.updateMatrixWorld(true)
 return obj
}
const stats={files:records.length,animated:0,units:0,actions:0,joints:0,poses:0,requires:0,kinds:{}}
const invalid=[],staticUnits=[]
for(const m of records){
 try{
 const {scene}=await loader.parseAsync(Uint8Array.from(readFileSync(m.file)).buffer,'')
 const controls=mechanisms(scene)
 assert.equal(controls.length,m.actions||0,'declared motion count')
 if(!controls.length){if(m.unitModel)staticUnits.push(m.id);continue}
 const obj=await original(m),ref=mechanisms(obj)
 assert.equal(controls.length,ref.length,'lost controls after export')
 stats.animated++;stats.units+=+m.unitModel;stats.actions+=controls.length
 const rest=box(scene)
 for(const [i,c] of controls.entries()){
   const other=ref[i]
   assert.equal(c.label,other.label)
   assert.equal(c.parts.length,other.parts.length)
   stats.kinds[c.kind]=(stats.kinds[c.kind]||0)+1
   stats.joints+=c.parts.length
   for(const p of c.parts)assert.equal(p.initial,c.initial,'conflicting linked state '+c.label)
   if(c.requires.length){
     stats.requires++
     c.set(1)
     for(const r of c.requires)assert.equal(r.value,1)
     c.requires[0].set(0);assert.equal(c.value,0)
     for(const ctl of controls)ctl.seek(ctl.initial)
   }
 }
 for(const t of [0,.27,.53,.81,1,null]){
   for(const list of [controls,ref])for(const c of list)c.seek(t??c.initial)
   scene.updateMatrixWorld(true);obj.updateMatrixWorld(true)
   for(let i=0;i<controls.length;i++){
     const c=controls[i]
     for(let j=0;j<c.parts.length;j++){
       const node=c.parts[j].node
       const a=box(node),b=box(ref[i].parts[j].node)
       const diff=a.min.distanceTo(b.min)+a.max.distanceTo(b.max)
       assert(diff<.0001,c.label+' pose '+t+' delta '+diff)
       assert(node.matrixWorld.elements.every(Number.isFinite)&&!a.isEmpty(),'invalid '+c.label)
       if(t==null)assert(node.position.length()<.000001&&Math.abs(node.quaternion.w-1)<.000001,'invalid rest '+c.label)
       stats.poses++
     }
   }
 }
 const after=box(scene)
 assert(after.min.distanceTo(rest.min)+after.max.distanceTo(rest.max)<.00001,'return to rest')
 }catch(e){invalid.push(m.id+' '+e.message.slice(0,235))}
}
const duplicated=assemble([{id:'design-gallery'},{id:'design-gallery',stack:true}])
const same=mechanisms(duplicated)
const inner=same.find(a=>a.requires.length)
assert(inner)
inner.set(1)
assert(same.filter(a=>a.bay===1).every(a=>a.value===a.initial),'duplicate must remain independent')
console.log(stats)
console.log('Fixed units',staticUnits.join(' '))
if(invalid.length){console.log(invalid);process.exitCode=1}
else console.log('Motion round-trip PASS')
