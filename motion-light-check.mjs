// Render actual frames in the isolated offline regression profile. Read the
// framebuffer in the same animation frame as the draw so preserveDrawingBuffer
// can remain off. No test-only hooks in the exported app.
import {runBoard} from './check.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'

await runBoard(async({p,open,ready,map,pic})=>{
 const measure=async()=>{
   await open('design-gallery')
   await ready()
   return p.evaluate(async()=>{
     const canvas=document.getElementById('view'),gl=canvas.getContext('webgl2')
     const range=document.getElementById('opening')
     const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
     const read=()=>{
       const px=new Uint8Array(w*h*4)
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px)
       return px
     }
     const a=(pct)=>new Promise(done=>{
       range.value=pct
       range.dispatchEvent(new Event('input'))
       requestAnimationFrame(()=>done(read()))
     })
     const difference=(prev,next,x0,y0,x1,y1)=>{
       let count=0,max=0,total=0
       for(let j=Math.floor(h*y0);j<h*y1;j++)for(let i=Math.floor(w*x0);i<w*x1;i++){
         const k=(i+j*w)*4
         const diff=Math.max(...[0,1,2].map(c=>Math.abs(prev[k+c]-next[k+c])))
         count+=Number(diff>1);max=Math.max(max,diff);total+=diff
       }
       return {count,max,total}
     }
     const original=await a(0)
     let last=original,region=0,peak=0,changed=0
     for(const x of [8,16,24,32,40,48,56,64,72,80,88,96,100,83,55,30,12,0]){
       const next=await a(x)
       // Opposite, stationary door, cabinet side and top edges. Ignore the
       // floor and the moving panel, whose contact shadow should move.
       const patch=difference(last,next,.63,.34,.89,.87)
       region=Math.max(region,patch.count)
       peak=Math.max(peak,patch.max)
       changed=Math.max(changed,difference(last,next,.05,.08,.59,.92).count)
       last=next
     }
     const returned=difference(original,last,0,0,1,1)
     return {region,peak,changed,returned}
   })
 }
 if(process.env.BASELINE){
   await p.goto(pathToFileURL(process.env.BASELINE).href);await map()
   console.log('Previous',await measure())
   await p.goto(new URL('index.html',import.meta.url).href);await map()
 }
 const result=await measure()
 console.log('Current',result)
 assert(result.changed>150,'door did not move')
 assert(result.region<5,'stationary cabinet pixels changed')
 assert(result.returned.max<=1,'closed pose did not reproduce the same shadows')
 await ready();await pic('closed')
 const slider=p.locator('#opening')
 await slider.fill('53');await ready();await pic('opening')
 const first=await p.locator('#view').screenshot()
 await p.waitForTimeout(520)
 const last=await p.locator('#view').screenshot()
 assert(first.equals(last),'shading changed after settling')
})
