// Rebuild the freestanding and wall-hung cabinet modules, then round-trip
// each GLB through the same Three.js loader used by the preview.
import {buildSync} from 'esbuild';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const dir=dirname(fileURLToPath(import.meta.url));
const destination=resolve(dir,'units');
const bundle=buildSync({
  absWorkingDir:dir,
  bundle:true,write:false,platform:'node',format:'esm',
  stdin:{resolveDir:dir,contents:`
    export * as T from 'three'
    export {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
    export {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
    export {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
    export {assemble,units} from './units.js'
    export {bakeParts} from './motion-bake.js'
    export {mechanisms} from './kinematics.js'
    export {units as home} from './home-units.js'
  `}
});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const {T,GLTFExporter,GLTFLoader,mergeGeometries,mergeVertices,assemble,units,home}=api;
globalThis.FileReader??=class{
  readAsArrayBuffer(blob){blob.arrayBuffer().then(b=>{this.result=b;this.onloadend?.();});}
};
const bounds=group=>new T.Box3().setFromObject(group,true);
const close=(actual,want,label)=>assert(Math.abs(actual-want)<.00001,label+': got '+actual+' expected '+want);
const exporter=new GLTFExporter(),loader=new GLTFLoader();
const round=n=>Number(n.toFixed(6));
const catalogue=[],payloads=[];
const axes=['width','height','depth'];

// Check that the public API gives the expected pick index and elevation, also
// when assembled units are from different collections and different depths.
const full=assemble(units);
assert.equal(full.children.length,units.length);
let cursor=-units.reduce((sum,u)=>sum+u.width,0)/2000;
const rear=bounds(full).min.z;
for(const [bay,part] of full.children.entries()){
  const item=units[bay],b=bounds(part);
  close(b.min.z,rear,item.id+' back alignment');
  close(b.min.y,(item.base??0)/1000,item.id+' mounting height');
  close((b.min.x+b.max.x)/2,cursor+item.width/2000,item.id+' bay centre');
  cursor+=item.width/1000;
  part.traverse(obj=>{if(obj.isMesh)assert.equal(obj.userData.bay,bay);});
}

function bake(input,id){
  const {out:root,batches}=api.bakeParts(input)
  root.name=id
  for(const {parent,material,geometries} of batches){
    const g=mergeVertices(mergeGeometries(geometries),.000002);
    const {position,normal}=g.attributes,idx=g.index.array;
    assert(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite),id+' non-finite geometry');
    const out=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
    for(let i=0;i<idx.length;i+=3){
      a.fromBufferAttribute(position,idx[i]);
      b.fromBufferAttribute(position,idx[i+1]).sub(a);
      c.fromBufferAttribute(position,idx[i+2]).sub(a);
      if(b.cross(c).lengthSq()>1e-24)out.push(idx[i],idx[i+1],idx[i+2]);
    }
    assert(out.length>0,id+' empty material group');
    g.setIndex(out);
    const obj=new T.Mesh(g,material);
    obj.userData.bay=0;
    parent.add(obj);
  }
  return root;
}

for(const item of units){
  const {id,width,height,depth,name,category,base=0}=item;
  assert(typeof id==='string'&&/^[A-Za-z0-9_-]+$/.test(id),'Invalid asset ID '+id);
  assert(name&&category,id+' missing identity');
  // The authored asset rests at y=0. Mounting height is metadata in millimetres.
  const input=assemble([{id,width,height,depth,base:0}]);
  const model=bake(input,id);
  const binary=await exporter.parseAsync(model,{binary:true});
  const data=Buffer.from(binary);
  assert.equal(data.toString('ascii',0,4),'glTF');
  assert.equal(data.readUInt32LE(4),2);
  assert.equal(data.readUInt32LE(8),data.length);
  const imported=(await loader.parseAsync(binary,'')).scene;
  const b=bounds(imported),before=bounds(input),size=b.getSize(new T.Vector3());
  close(b.min.y,0,id+' origin Y');
  close(b.min.x+b.max.x,0,id+' origin X');
  close(b.min.z+b.max.z,0,id+' origin Z');
  close(b.min.distanceTo(before.min)+b.max.distanceTo(before.max),0,id+' round-trip bounds');
  let triangles=0;
  imported.traverse(m=>{
    if(!m.isMesh)return;
    const {position,normal}=m.geometry.attributes;
    assert.equal(position.count,normal.count,id+' normal count');
    assert(m.geometry.index.array.every(i=>i<position.count),id+' index range');
    const n=new T.Vector3();
    for(let i=0;i<normal.count;i++)assert(Math.abs(n.fromBufferAttribute(normal,i).length()-1)<.001,id+' invalid normal');
    triangles+=m.geometry.index.count/3;
  });
  assert(Number.isInteger(triangles)&&triangles>0,id+' invalid triangles');
  const file=id+'.glb';
  const xyz=size.toArray().map(round);
  const nominal=[width,height,depth];
  const dimensions=Object.fromEntries(axes.map((a,i)=>[a,xyz[i]]));
  const actions=api.mechanisms(imported).length;
  assert.equal(actions,api.mechanisms(input).length,id+" motion groups");
  const record={id,actions,name,category,file,width,height,depth,base,parameterUnit:'mm',unit:'m',dimensions,
    baseHeight:base/1000,front:'+Z',up:'+Y',anchor:'floor-center',
    scalePolicy:'regenerate',allowedScaleAxes:[],collision:{type:'box',size:xyz,center:[0,xyz[1]/2,0]},
    tier:item.tier,collection:item.collection,defaultFront:item.front,bespoke:item.bespoke,doorSample:item.doorSample,source:item.special?'../collection-special.js':item.collection==='cabinets'?'../collection-cabinets.js':item.bespoke||item.doorSample?'../atelier.js':home.includes(item)?'../home-units.js':'../service-units.js',triangles,bytes:data.length};
  const mismatch=axes.filter((a,i)=>Math.abs(xyz[i]*1000-nominal[i])>.5);
  if(mismatch.length)console.warn(id,'nominal mm',nominal.join(' × '),'geometry mm',xyz.map(n=>round(n*1000)).join(' × '));
  catalogue.push(record);
  payloads.push({file,data});
}
assert(catalogue.length>0,'No units exported');
fs.mkdirSync(destination,{recursive:true});
for(const {file,data} of payloads)fs.writeFileSync(resolve(destination,file),data);
fs.writeFileSync(resolve(destination,'catalog.json'),JSON.stringify(catalogue,null,2)+'\n');
console.log(JSON.stringify({units:catalogue.length,triangles:catalogue.reduce((s,r)=>s+r.triangles,0),bytes:catalogue.reduce((s,r)=>s+r.bytes,0)}));
