// Lossless byte transposition makes repeated normals and sequential indices
// compressible without changing any GLB precision or requiring a decoder library.
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
// The offline HTML and the compact Skill use exactly the same data stream.
export const modelSlot='/*__LOONG_MODEL_PACK__*/'
export function fillViewer(template,records,read=readFileSync){
 if(template.split(modelSlot).length!==2)throw Error('Invalid loong-model viewer template')
 return template.replace(modelSlot,()=>pack(records,read).replace(/<\/script/gi,'<\\/script'))
}
export function pack(records,read=readFileSync){
 let start=0
 const table={},blocks=[]
 for(const {id,file} of records){
   const b=read(file),end=20+b.readUInt32LE(12)
   const gltf=JSON.parse(b.subarray(20,end))
   const data=Buffer.from(b),ranges=[]
   for(const v of gltf.bufferViews){
     const p=end+8+(v.byteOffset||0),n=v.byteLength
     const stride=v.target===34963?2:(v.byteStride||12)
     if(n%stride)continue
     let k=p
     for(let j=0;j<stride;j++){
       let prev=0
       for(let i=p+j;i<p+n;i+=stride){
          data[k++]=stride===2?b[i]-prev:b[i]
          prev=b[i]
       }
     }
     ranges.push([p,n,stride])
   }
   table[id]=[start,b.length,ranges]
   blocks.push(data);start+=b.length
 }
 const zip=gzipSync(Buffer.concat(blocks),{level:7}).toString('base64')
 return `const ranges=${JSON.stringify(table)},bytes=Uint8Array.from(atob("${zip}"),c=>c.charCodeAt(0))
const unpacked=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())
function extractGLB(id){
 const [start,len,runs]=ranges[id],out=unpacked.slice(start,start+len)
 for(const [p,n,stride] of runs){
   let k=start+p
   for(let j=0;j<stride;j++){
     let prev=0
     for(let i=p+j;i<p+n;i+=stride){
       prev=out[i]=stride===2?(unpacked[k++]+prev)&255:unpacked[k++]
     }
   }
 }
 return out.buffer
}`
}
