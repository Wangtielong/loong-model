import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const dir=fileURLToPath(new URL('.',import.meta.url))
const src=buildSync({absWorkingDir:dir,platform:'node',bundle:true,format:'esm',write:false,stdin:{contents:"export * from './atelier.js'; export {Box3,Vector3} from 'three'",resolveDir:dir}}).outputFiles[0].contents
const {units,doorUnits,fronts,createUnit,Box3,Vector3}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
let count=0,maxTriangles=0,errors=[]
for(const u of [...units,...doorUnits])for(const front of Object.keys(fronts))for(const scales of [[1,1,1],[.8,.82,.85],[1.35,1.18,1.25]]){
 const [w,h,d]=['width','height','depth'].map((k,i)=>Math.round(u[k]*scales[i]))
 try{
 const m=createUnit(u.id,w,h,d,{front})
 const box=new Box3().setFromObject(m,true),dims=box.getSize(new Vector3()).multiplyScalar(1000)
 const delta=dims.distanceTo(new Vector3(w,h,d))
 if(delta>.25)throw Error('dimension error '+delta)
 let faces=0
 m.traverse(o=>{if(!o.isMesh)return;let g=o.geometry;assert(g.attributes.position.array.every(Number.isFinite));faces+=(g.index?.count??g.attributes.position.count)/3})
 maxTriangles=Math.max(maxTriangles,faces)
 count++
 }catch(e){errors.push([u.id,front,w,h,d,e.message])}
}
console.log({count,maxTriangles,errors:errors.length});if(errors.length){console.log(errors.slice(0,6));process.exitCode=1}
