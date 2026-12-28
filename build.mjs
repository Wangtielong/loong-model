import {gunzipSync} from 'node:zlib'
import {buildSync} from 'esbuild'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {titles,categories,options,names,slugs} from './list.js'
import {defaults} from './options.js'
import {modelSlot,fillViewer} from './pack.mjs'
const dir=fileURLToPath(new URL('.',import.meta.url));process.chdir(dir)
const read=f=>fs.readFileSync(f,'utf8'),save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2))
const bundle={absWorkingDir:dir,bundle:true,write:false}
if(process.argv[2]==='app'){
 const js=buildSync({...bundle,entryPoints:['app.js'],minify:true,format:'iife',legalComments:'inline',target:'es2020'}).outputFiles[0].text
 const catalog=JSON.parse(read('catalog.json'))
 const storage=JSON.parse(read('units/catalog.json')).map(m=>({...m,file:'units/'+m.file}))
 const src='/*'+read('THREE-LICENSE.txt')+'*/\nconst catalog='+JSON.stringify(catalog)+';\n'+modelSlot+';\n'+js
 const template=read('template.html').replace('<!--app-->',()=>'<script type="module">'+src.replace(/<\/script/gi,'<\\/script')+'</script>')
 fs.mkdirSync('dist',{recursive:true})
 fs.writeFileSync('dist/viewer.tpl',template)
 fs.writeFileSync('index.html',fillViewer(template,[...catalog,...storage]))
 console.log(catalog.length,fs.statSync('index.html').size)
 process.exit()
}
const partial=process.argv.includes('partial')
const update=process.argv.includes('--update')
const prior=update?JSON.parse(read('catalog.json')):[]
const series=(process.env.BUILD_SERIES||'residence,classics,islands,studio').split(',').filter(Boolean)
const makers=['bedroom','blinds',...partial?[]:['living','wet','decor']]
const lib=buildSync({...bundle,platform:'node',format:'esm',stdin:{resolveDir:dir,contents:`
export * as T from 'three'
${series.map(m=>"export * as "+m+" from './collection-"+m+".js'").join('\n')}
export {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
export {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export {assemble} from './units.js'
export {bakeParts} from './motion-bake.js'
export {court} from './court.js'
export {mechanisms} from './kinematics.js'
export {columns,suite} from './modules.js'
${makers.map(m=>"export {make as "+m+"} from './"+m+".js'").join('\n')}`}})
fs.writeFileSync('.compile.mjs',lib.outputFiles[0].contents)
const api=await import('./.compile.mjs');fs.unlinkSync('.compile.mjs')
const {T,GLTFExporter,mergeGeometries,mergeVertices,assemble,columns,suite}=api
globalThis.FileReader??=class{readAsArrayBuffer(blob){blob.arrayBuffer().then(b=>{this.result=b;this.onloadend?.()})}}
const extra=new Map()
const allItems=series.flatMap(s=>api[s].items.map(item=>({...item,collection:s})))
for(const item of allItems){
 if(slugs.includes(item.id)||!item.name)throw Error('Invalid new item '+item.id)
 extra.set(item.id,item)
 slugs.push(item.id);titles.push(item.name)
}
const sofas=JSON.parse(read('source/sofas.json'))
const records=[]
for(let i=1;i<=titles.length;i++){
 if(partial && (i>3&&i<15||i===22||i===23||i>=28))continue
 const slug=slugs[i-1]
 const vars=options[i]||[null]
 for(let [idx,v] of vars.entries()){
  const cabinet=i===24||i===27,tag=typeof v==='number'?Math.round(v*1000):v
  const key=slug+(v&&v!==slug?'-'+tag:''),file='models/'+key+'.glb'
  const spec=extra.get(key)
  if(update&&!spec&&![1,2,24,27,31,35,49,50,51].includes(i)){
    const m=prior.find(t=>t.id===key)
    if(!m)throw Error('Missing '+key)
    records.push(m);continue
  }
  const caption=names[v]||(v?v+' 米':'')
  let group,source,sofa
  if(i<=3){sofa=sofas.find(s=>s.id===key);if(sofa?.file!==file)throw Error('Missing sofa '+key);source=file}
  else if(i===15)source=file
  else {
   group=key.startsWith('court-')?await api.court(key,Uint8Array.from(gunzipSync(fs.readFileSync('source/'+key+'.glb.gz'))).buffer):spec?api[spec.collection].make(key):cabinet?assemble(columns(defaults(v))):[31,35].includes(i)?assemble(suite(i,Math.round(v*1000))):i>=49?api.blinds(slug):api[i<=14||i===22||i===23?'living':i<28?'bedroom':i<41?'wet':'decor'](i,v)
   group.updateMatrixWorld(true)
   const box=new T.Box3().setFromObject(group,true)
   if(box.isEmpty())throw Error(key)
   const center=box.getCenter(new T.Vector3())
   const {out:merged,batches}=api.bakeParts(group,new T.Vector3(center.x,box.min.y,center.z),true)
   merged.name=key
   const palette=new Map()
   for(const {parent,material,geometries:geos} of batches){
    const batch=material.transparent?'glass':'white'
    const geo=mergeVertices(mergeGeometries(geos),.000002)
    const idx=geo.index.array,pos=geo.attributes.position,clean=[]
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
    for(let j=0;j<idx.length;j+=3){
      a.fromBufferAttribute(pos,idx[j]);b.fromBufferAttribute(pos,idx[j+1]);c.fromBufferAttribute(pos,idx[j+2])
      if(b.sub(a).cross(c.sub(a)).lengthSq()>1e-24)clean.push(idx[j],idx[j+1],idx[j+2])
    }
    if(clean.length!==idx.length)geo.setIndex(clean)
    const mat=new T.MeshStandardMaterial({color:0xf0efeb,roughness:batch==='glass'?.16:.88,transparent:batch==='glass',opacity:batch==='glass'?.24:1,side:T.DoubleSide})
    mat.name=batch==='glass'?'Glass':'Plaster'
    for(const a of Object.values(geo.attributes))if(!a.array.every(Number.isFinite))throw Error(key+' invalid geometry')
    if(!palette.has(batch))palette.set(batch,mat)
    parent.add(new T.Mesh(geo,palette.get(batch)))
   }
   fs.writeFileSync(file,Buffer.from(await new GLTFExporter().parseAsync(merged,{binary:true})))
  }
  if(source&&source!==file)fs.copyFileSync(source,file)
  const data=fs.readFileSync(file),g=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
  const primitives=g.meshes.flatMap(m=>m.primitives),pos=primitives.map(p=>g.accessors[p.attributes.POSITION])
  const [width,height,depth]=[0,1,2].map(k=>+((Math.max(...pos.map(p=>p.max[k]))-Math.min(...pos.map(p=>p.min[k]))).toFixed(5)))
  const triangles=primitives.reduce((a,p)=>a+g.accessors[p.indices??p.attributes.POSITION].count/3,0)
  const category=categories[[8,14,21,27,34,40,titles.length].findIndex(k=>i<=k)]
  const m={id:key,family:i,name:titles[i-1],category,label:caption,variant:v,file,unit:'m',dimensions:{width,depth,height},front:'+Z',up:'+Y',anchor:'floor-center',scalePolicy:cabinet?'regenerate':'fixed',allowedScaleAxes:[],cadMapping:[slug,titles[i-1]],collision:sofa?.collision||{type:'box',center:[0,height/2,0],size:[width,height,depth]},triangles,bytes:data.length}
  if(key.startsWith('court-'))m.category=i===54?'餐厅':'卧室'
  if(group)m.actions=api.mechanisms(group).length
  if(spec){
    const {category,collection,tier,placement}=spec
    Object.assign(m,{category,collection,tier,placement})
    m.cadMapping.push(category)
  }
  if(cabinet)m.config=defaults(v)
  if(cabinet||[31,35].includes(i)){
    m.modules=cabinet?columns(m.config):suite(i,Math.round(v*1000))
    m.scalePolicy='regenerate'
  }
  if(i===15)m.mattress=[v,2]
  if(sofa)Object.assign(m,{seatCount:sofa.seatCount,sideViewedFromFront:sofa.sideViewedFromFront})
  if([30,31,33,39,42,44,49,50,51].includes(i))m.placement=i===42?'ceiling':'wall'
  if([32,36,37,43,46,47].includes(i))m.placement='countertop'
  if(i===33)m.baseHeight=.44
  if(i===36||i===37)m.countertopOffset=i===36?-.203:-.044
  if([30,31].includes(i))m.baseHeight=i===30?.11:.30
  records.push(m);save('metadata/'+key+'.json',{...m,file:'../'+file})
  console.log(i,key,width,height,depth,triangles,data.length)
 }
}
save('collections.json',allItems.map(({id,name})=>({id,name})))
save('catalog.json',records)
