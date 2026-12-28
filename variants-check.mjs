import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runBoard} from './check.mjs'

await runBoard(async({p,click,ready,map,inventory,pic,open,download,json,cabinet})=>{
 const go=async name=>{
   await p.locator('#cats').getByRole('button',{name,exact:true}).click()
   await map()
 }
 const close=async()=>{await click('close');await map()}
 const option=async name=>{await cabinet(name);await ready()}
 const glb=async()=>{
   const raw=await download('glb')
   assert.equal(raw.toString('ascii',0,4),'glTF')
   return JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)))
 }
 const near=(a,b)=>assert(Math.abs(a-b)<.0001,a+' vs '+b)
 assert.equal(await p.locator('.tag[data-id^="bed-1"],.tag[data-id^="bed-2"],.tag[data-id^="wide-"],.tag[data-id^="single-"]').count(),1)
 await go('卧室');await pic('beds')
 await open('bed-1800')
 assert.equal((await json()).id,'bed-1800')
 await pic('bed')
 await p.locator('#variants').getByRole('button',{name:'1.5 米'}).click();await ready()
 assert((await download('glb')).equals(readFileSync('models/bed-1500.glb')))
 for(const [side,name] of [['left','左侧'],['right','右侧'],['both','两侧']]){
   await option(name)
   const item=await json(),both=side==='both'
   assert.equal(item.id,'bed-1500-'+side)
   assert.equal(item.pieces.length,both?3:2)
   near(item.dimensions.width,1.621+.614*(both?2:1))
   if(!both)assert.equal(Math.sign(item.pieces[1].position[0]),side==='left'?-1:1)
   const doc=await glb()
   assert.equal(doc.nodes.filter(n=>n.name?.startsWith('Nightstand ')).length,both?2:1)
 }
 await pic('bed-pair')
 await close();await p.reload();await map();await inventory();await open('bed-1800')
 assert.equal((await json()).id,'bed-1500-both')
 await option('不配');await close()
 await go('门型');await pic('doors')
 await open('door-fold');await pic('fold')
 assert.equal((await json()).modules[0].front,'fold')
 await option('玻璃细框');assert.equal((await json()).id,'door-vitrine')
 await cabinet('加入组合');await close()
 await open('storage-wardrobe');await option('分开展示');await option('2');await option('抽屉')
 const exploded=await json()
 assert.equal(exploded.modules.length,6)
 assert.equal(exploded.modules[1].layout,'drawers')
 near(exploded.dimensions.width,3)
 const assembly=await glb()
 const origins=assembly.nodes.filter(n=>n.name==='bay-wardrobe').map(n=>n.translation?.[0]??n.matrix[12])
 assert.equal(origins.length,6)
 near(origins[5]-origins[0],2.5)
 await pic('separate')
 await option('合拢');assert.deepEqual(await json(),exploded)
 await cabinet('加入所选单元')
 await cabinet('查看组合');await ready()
 const combo=await json()
 assert.deepEqual(combo.modules.map(m=>m.id),['door-vitrine','bay-wardrobe'])
 assert.equal(combo.modules[0].front,'vitrine')
 assert.equal(combo.modules[1].layout,'drawers')
 await pic('mix')
 await close();await open('design-pier')
 assert.equal(await p.getByText('加入组合',{exact:true}).count(),0)
 await close()
 await open('kitchen-2400');await option('分开展示')
 const kitchen=await json()
 assert.equal(kitchen.modules.length,7)
 near(kitchen.dimensions.width,2.4)
 await pic('kitchen')
 await cabinet('整组加入');await cabinet('查看组合');await ready()
 assert.equal((await json()).modules.length,9)
 await close()
 await open('basin-cabinet-800')
 assert.equal(await p.locator('#cab input[type=number]').count(),2)
 await close();await go('窗帘');await pic('blinds')
 for(const id of ['blind-roller','blind-roman','blind-sheer']){
   await open(id);await pic(id)
   assert.equal((await json()).id,id)
   assert((await download('glb')).equals(readFileSync('models/'+id+'.glb')))
   await close()
 }
})
