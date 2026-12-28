// Read-only QA for this library's static uncompressed glTF 2.0 profile.
// Validates decoded binary samples, independently of the exporter's declared bounds.
// Usage: node verify.mjs (zero dependencies). --strict treats warnings as errors.
import fs from 'node:fs';
import {isDeepStrictEqual as equal} from 'node:util';
import {titles,slugs,options} from './list.js';

const read=p=>fs.readFileSync(new URL(p,import.meta.url));
const json=p=>JSON.parse(read(p));
const catalog=json('catalog.json');
for(const {id,name} of json('collections.json')){slugs.push(id);titles.push(name)}
const axes=['width','height','depth'];
const files=(dir,suffix)=>fs.readdirSync(new URL(dir,import.meta.url)).filter(n=>n.endsWith(suffix)).sort();
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const validInt=n=>Number.isSafeInteger(n)&&n>=0;
const same=(a,b,e=.00001)=>a?.length===b.length&&b.every((n,k)=>Math.abs(a[k]-n)<=e);
const errors=[],warnings=[];
let triangles=0,vertices=0,bytes=0,degenerate=0,maxFaces=0;
const expected=[];
for(let i=0;i<slugs.length;i++){
  const family=i+1,slug=slugs[i];
  for(const v of options[family]??[null]){
    const tag=typeof v==='number'?Math.round(v*1000):v;
    const id=slug+(tag&&tag!==slug?'-'+tag:'');
    expected.push({id,family,variant:v});
  }
}
const ids=expected.map(x=>x.id).sort();
function compareSets(label,actual,expected){
  const missing=expected.filter(x=>!actual.includes(x));
  const extra=actual.filter(x=>!expected.includes(x));
  if(missing.length||extra.length||actual.length!==new Set(actual).size)
    errors.push(label+': missing ['+missing+'], extra ['+extra+'], duplicates '+(actual.length-new Set(actual).size));
}
compareSets('catalog',catalog.map(m=>m.id),ids);
compareSets('models',files('models/','.glb'),ids.map(id=>id+'.glb'));
compareSets('metadata',files('metadata/','.json'),ids.map(id=>id+'.json'));
if(new Set(catalog.map(m=>m.family)).size!==new Set(expected.map(m=>m.family)).size)errors.push('Missing model families');

function parseGLB(buffer){
  const uint=offset=>buffer.readUInt32LE(offset);
  check(uint(0)===0x46546c67&&uint(4)===2&&uint(8)===buffer.length,'Invalid GLB header, version or length');
  let offset=12;
  function chunk(type){
    const length=uint(offset);
    check(length>0&&!(length%4)&&uint(offset+4)===type&&offset+8+length<=buffer.length,'Malformed GLB chunk at '+offset);
    offset+=8+length;
    return buffer.subarray(offset-length,offset);
  }
  const g=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(chunk(0x4e4f534a)));
  const bin=chunk(0x004e4942);
  check(offset===buffer.length&&g.asset?.version==='2.0','Unexpected chunks or glTF asset.version');
  check(!g.extensionsRequired?.length&&!g.animations?.length&&!g.skins?.length&&!g.images?.length,'Expected self-contained static meshes');
  const len=g.buffers?.[0]?.byteLength;
  check(g.buffers?.length===1&&!g.buffers[0].uri&&validInt(len)&&len<=bin.length&&bin.length-len<=3,'Invalid embedded buffer');
  const arrays=g.accessors.map((a,i)=>{
    const v=g.bufferViews[a.bufferView],columns={SCALAR:1,VEC3:3}[a.type];
    const width={5121:1,5123:2,5125:4,5126:4}[a.componentType];
    const label='accessor '+i;
    check(columns&&width&&validInt(a.count)&&a.count>0&&!a.normalized&&!a.sparse&&v?.buffer===0,label+' invalid format');
    const vo=v.byteOffset??0,ao=a.byteOffset??0,step=v.byteStride??width*columns;
    check(validInt(vo)&&validInt(ao)&&validInt(v.byteLength)&&vo+v.byteLength<=len&&vo%4===0&&ao%width===0,label+' invalid buffer view or alignment');
    check(!v.byteStride||(validInt(step)&&step%4===0&&step<=252),label+' invalid byteStride');
    check(step>=width*columns&&ao+(a.count-1)*step+width*columns<=v.byteLength,label+' outside buffer view');
    const out=new Float64Array(a.count*columns),min=Array(columns).fill(Infinity),max=Array(columns).fill(-Infinity);
    for(let k=0;k<a.count;k++)for(let j=0;j<columns;j++){
      const p=vo+ao+k*step+j*width;
      const value=a.componentType===5126?bin.readFloatLE(p):bin.readUIntLE(p,width);
      if(!Number.isFinite(value))throw Error(label+' non-finite value');
      out[columns*k+j]=value;
      if(value<min[j])min[j]=value;
      if(value>max[j])max[j]=value;
    }
    if(a.min)check(same(a.min,min,1e-6),label+' min differs from binary');
    if(a.max)check(same(a.max,max,1e-6),label+' max differs from binary');
    return {...a,out,columns,min,max,target:v.target};
  });
  const meshes=[],seen=new Set();
  function visit(index){
    const n=g.nodes[index];
    check(n&&!seen.has(index),'Invalid node, cycle or duplicate parent');
    seen.add(index);
    // All exported asset transforms are baked into positions and normals.
    check((!n.matrix||same(n.matrix,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]))&&
      (!n.translation||same(n.translation,[0,0,0]))&&(!n.scale||same(n.scale,[1,1,1]))&&
      (!n.rotation||same(n.rotation,[0,0,0,1])),'Non-identity scene transform');
    if(n.mesh!=null){
      const mesh=g.meshes[n.mesh];
      check(mesh?.primitives?.length,'Missing mesh');
      meshes.push(...mesh.primitives);
    }
    (n.children??[]).forEach(visit);
  }
  g.scenes[g.scene??0].nodes.forEach(visit);
  check(meshes.length&&seen.size===g.nodes.length,'No active mesh or unreachable node');
  return {g,arrays,meshes};
}

function verify(m){
  const entry=expected.find(v=>v.id===m.id);
  check(entry&&m.family===entry.family&&m.variant===entry.variant&&m.name===titles[m.family-1],'Unknown ID / family / variant / name');
  check(m.file==='models/'+m.id+'.glb','Incorrect model path');
  const meta=json('metadata/'+m.id+'.json');
  check(equal(meta,{...m,file:'../'+m.file}),'Metadata differs from catalog');
  check(m.unit==='m'&&m.up==='+Y'&&m.front==='+Z'&&m.anchor==='floor-center','Unit, axis or anchor convention');
  check(['fixed','regenerate'].includes(m.scalePolicy)&&equal(m.allowedScaleAxes,[]),'Unexpected scaling policy');
  check(m.cadMapping?.includes(slugs[m.family-1]),'Missing CAD mapping');
  const dims=axes.map(k=>m.dimensions[k]);
  check(dims.every(x=>Number.isFinite(x)&&x>0),'Invalid dimensions');
  const c=m.collision,boxes=c?.type==='box'?[c]:c?.type==='compound-box'?c.boxes:null;
  check(boxes?.length&&boxes.every(b=>b.size?.length===3&&b.center?.length===3&&b.size.every(v=>Number.isFinite(v)&&v>0)&&b.center.every(Number.isFinite)),'Invalid collision shape');
  if(c.type==='box')check(same(c.size,dims)&&same(c.center,[0,dims[1]/2,0]),'Collision box mismatch');
  const data=read(m.file);
  check(data.length===m.bytes,'Byte count mismatch');
  const {g,arrays,meshes}=parseGLB(data);
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  let faces=0,count=0,bad=0,badNormals=0,miss=0;
  for(const mesh of meshes){
    const p=arrays[mesh.attributes.POSITION],n=arrays[mesh.attributes.NORMAL],idx=arrays[mesh.indices];
    check((mesh.mode??4)===4&&g.materials[mesh.material],'Expected triangles and assigned material');
    check(p?.columns===3&&p.componentType===5126&&g.accessors[mesh.attributes.POSITION].min&&g.accessors[mesh.attributes.POSITION].max,'Missing POSITION bounds');
    check(n?.columns===3&&n.componentType===5126&&p.count===n.count,'Missing or malformed normals');
    check(idx?.columns===1&&idx.componentType!==5126&&idx.count%3===0&&idx.max[0]<p.count,'Broken triangle indices');
    check((!idx.target||idx.target===34963)&&(!p.target||p.target===34962)&&(!n.target||n.target===34962),'Wrong buffer view target');
    const pos=p.out,index=idx.out;
    for(let k=0;k<3;k++){
      lo[k]=Math.min(lo[k],p.min[k]);
      hi[k]=Math.max(hi[k],p.max[k]);
    }
    for(let i=0;i<pos.length;i+=3){
      if(Math.abs(Math.hypot(n.out[i],n.out[i+1],n.out[i+2])-1)>.0005)badNormals++;
      if(c.type==='compound-box'){
        let d=Infinity;
        for(const b of boxes){
          const e=Math.max(...b.center.map((x,j)=>Math.abs(pos[i+j]-x)-b.size[j]/2));
          d=Math.min(d,e);
        }
        miss=Math.max(miss,d);
      }
    }
    for(let i=0;i<index.length;i+=3){
      const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
      const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2];
      const u=pos[c]-pos[a],v=pos[c+1]-pos[a+1],w=pos[c+2]-pos[a+2];
      if(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)<1e-12)bad++;
    }
    faces+=idx.count/3;count+=p.count;
  }
  check(same(hi.map((x,i)=>x-lo[i]),dims),'Bounds do not match dimensions');
  check(same([(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2],[0,0,0]),'Model is not centered on its support plane');
  check(faces===m.triangles&&faces>0,'Triangle count mismatch');
  check(!badNormals,badNormals+' invalid vertex normals');
  if(miss>.001)warnings.push(m.id+': collision envelope misses by '+(miss*1000).toFixed(2)+' mm');
  if(bad)warnings.push(m.id+': '+bad+' zero-area triangles');
  if(faces>50000)warnings.push(m.id+': '+faces+' triangles exceeds 50k');
  if(data.length>1.5e6)warnings.push(m.id+': file exceeds 1.5 MB');
  triangles+=faces;vertices+=count;degenerate+=bad;bytes+=data.length;maxFaces=Math.max(maxFaces,faces);
}

for(const item of catalog){
  try{verify(item)}catch(error){errors.push(item.id+': '+error.message)}
}
for(const entry of warnings)console.warn('WARN',entry);
for(const entry of errors)console.error('ERROR',entry);
console.log(JSON.stringify({families:new Set(catalog.map(m=>m.family)).size,assets:catalog.length,vertices,triangles,maxFaces,degenerate,bytes,warnings:warnings.length,errors:errors.length}));
if(errors.length||(warnings.length&&process.argv.includes('--strict')))process.exitCode=1;
