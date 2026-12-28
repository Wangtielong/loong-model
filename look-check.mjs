import {displayItem} from './inventory.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runBoard} from './check.mjs'
import {orderedLayout} from './ordered-layout.js'

const records=['catalog','units/catalog'].flatMap(k=>JSON.parse(readFileSync(k+'.json'))).filter(displayItem)
const items=records.map(({id,dimensions:d,modules,...m})=>({...m,id,w:d.width+(modules? (modules.filter(m=>!m.stack).length-1)*.05:0),d:d.depth,h:d.height}))
const {home,placements}=orderedLayout(items)
const points=[],counts=new Map()
let minGap=Infinity,complete=0,centers=0
const az=home.azimuth*Math.PI/180,el=home.elevation*Math.PI/180
const cs=Math.cos(az),sn=Math.sin(az),ce=Math.cos(el),se=Math.sin(el)
const spread=1.03,ppm=Math.min(1376/home.width,884/home.height)
for(const m of items){
 const {x,z,angle}=placements.get(m.id)
 counts.set(angle,(counts.get(angle)||0)+1)
 assert.equal(Math.abs(angle%90),0)
 const [w,d]=angle%180?[m.d,m.w]:[m.w,m.d]
 for(const p of points){
   const dx=Math.abs(x-p.x)-(w+p.w)/2,dz=Math.abs(z-p.z)-(d+p.d)/2
   assert(dx>=0||dz>=0,m.id+' collides with '+p.id)
   minGap=Math.min(minGap,Math.hypot(Math.max(0,dx),Math.max(0,dz)))
 }
 points.push({id:m.id,x,z,w,d})
 const u=Math.abs((cs*x+sn*z-home.x)*spread)*ppm,v=Math.abs((se*(cs*z-sn*x)-home.y)*spread-ce*m.h/2)*ppm
 if(u<688&&v<442)centers++
 if(u+(cs*w+sn*d)*ppm/2<688&&v+(se*(sn*w+cs*d)+ce*m.h)*ppm/2<442-68)complete++
}
assert.equal(counts.size,4)
console.log({minGap,counts,centers,complete})
await runBoard(async({p,inventory,map,ready,click,pic,download,json})=>{
 const main=p.locator('#map')
 // Exclude the floating controls and their shadow only for pixel comparisons.
 const screen=()=>p.screenshot({style:'#looks{visibility:hidden!important}',clip:{x:100,y:112,width:1176,height:666}})
 const swap=async id=>{await click(id);await map();await inventory()}
 const control=async id=>p.locator('#'+id).getAttribute('aria-pressed')
 const sample=readFileSync('models/sofa-double.glb')
 await pic('board')
 const initial=await screen()
 // Pick the cushion on the 3D canvas. Derive its on-screen location from the same metre-based plan.
 const d=placements.get('sofa-double')
 const x=688+(cs*d.x+sn*d.z-home.x)*spread*ppm
 const y=442+((se*(cs*d.z-sn*d.x)-home.y)*spread-ce*.455)*ppm
 await p.mouse.click(x,y);await ready()
 assert.equal((await json()).id,'sofa-double')
 assert(sample.equals(await download('glb')))
 await pic('test-double')
 await click('close');await map()
 assert((await screen()).equals(initial),'Returning from the 360 view changed the camera')
 await click('settings')
 await swap('reference')
 assert.equal(await control('reference'),'true')
 await pic('original')
 const original=await screen()
 assert(!initial.equals(original))
 await swap('reference')
 assert(initial.equals(await screen()),'Comparison did not restore view')
 await swap('galleryLight')
 const ambient=await screen()
 assert(!initial.equals(ambient))
 await swap('galleryFloor')
 await pic('layout-only')
 const turned=await screen()
 assert(!turned.equals(ambient)&&!turned.equals(original))
 await swap('galleryFloor');await swap('galleryLight');await swap('ordered')
 await p.locator('#spread').focus();await p.keyboard.press('Home')
 await map();await p.locator('#spread').blur();await pic('light-only')
 assert(!(await screen()).equals(original))
 await swap('ordered')
 const tight=await screen()
 await p.locator('#spread').focus();await p.keyboard.press('End');await map();await pic('wide')
 assert(!(await screen()).equals(tight))
 await swap('reference');await swap('reference')
 assert.equal(await p.inputValue('#spread'),'25')
 await p.locator('#spread').focus();await p.keyboard.press('Home')
 for(let i=0;i<3;i++)await p.keyboard.press('ArrowRight')
 await map()
 assert(initial.equals(await screen()),'Geometry or view drifted after spacing changes')
 for(const [label,name] of [['客厅','living'],['全景','all'],['高定柜','custom']]){
    await p.locator('#cats button').filter({hasText:label}).click()
    await map();await inventory();await pic(name)
 }
 await p.locator('#cats button').first().click();await map()
 for(const width of [1024,728,620,390,320]){
   await p.setViewportSize({width,height:width>500?665:820})
   await map()
   const ok=await p.evaluate(()=>{
     const rects=Array.from(document.querySelectorAll('header>.group:not([hidden]),footer>.group,#cats'),m=>m.getBoundingClientRect())
     return rects.every((r,i)=>r.left>=-1&&r.right<=innerWidth+1&&rects.slice(0,i).every(s=>r.left>=s.right||r.right<=s.left||r.top>=s.bottom||r.bottom<=s.top))
   })
   await pic('width-'+width)
   assert(ok,'Controls overlap at width '+width)
 }
})
