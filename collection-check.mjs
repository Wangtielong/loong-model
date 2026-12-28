import {runBoard} from './check.mjs'
import {pack} from './pack.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {orderedLayout} from './ordered-layout.js'
import {displayItem} from './inventory.js'

const records=['','units/'].flatMap(path=>JSON.parse(readFileSync(path+'catalog.json')).map(m=>({...m,file:path+m.file})))
assert.equal(new Set(records.map(m=>m.id)).size,records.length)
const unpack=await new (async()=>{}).constructor(pack(records)+'\nreturn extractGLB')()
for(const asset of records){
  assert.equal(asset.system,undefined,asset.id)
  const file=readFileSync(asset.file)
  assert(file.equals(Buffer.from(unpack(asset.id))),asset.id)
  assert.equal(file.length,asset.bytes)
}
const full=records.filter(displayItem)
for (const straight of [true,false]){
 const measures=full.map(m=>({...m,w:m.dimensions.width+(m.modules?(m.modules.filter(u=>!u.stack).length-1)*.05:0),h:m.dimensions.height,d:m.dimensions.depth}))
 const plan=orderedLayout(measures,straight)
 const prior=[]
 for (const m of measures){
   const {x,z,angle}=plan.placements.get(m.id)
   const [w,d]=angle%180?[m.d,m.w]:[m.w,m.d]
   for(const o of prior)assert(Math.abs(x-o.x)>=(w+o.w)/2||Math.abs(z-o.z)>=(d+o.d)/2,m.id+' overlaps '+o.id)
   prior.push({x,z,w,d,id:m.id})
 }
}
console.log('Binary round-trips',records.length,'placements',full.length,'both plans')
await runBoard(async({p,click,ready,map,inventory,pic,open,download,json,cabinet})=>{
 const close=async()=>{await click('close');await map()}
 const goto=async name=>{
   await click('zonesToggle');await p.locator('#cats').getByRole('button',{name,exact:true}).click();await map()
 }
 assert.equal(await p.locator('header select,aside textarea').count(),0)
 for(const id of ['isle-span','form-loop','design-tea','home-hinged']){
   const query=records.find(m=>m.id===id).name
   await p.fill('#query',query);await map()
   assert(await p.locator('#empty').isHidden())
   await p.locator('#query').press('Enter');await ready()
   const record=await json()
   assert.equal(record.id,id)
   assert.equal(record.system,undefined)
   if(!record.modules)assert((await download('glb')).equals(readFileSync('models/'+id+'.glb')))
   await pic(id);await close()
 }
 await goto('中定柜');await pic('medium')
 await open('hobby-pet');await pic('pet')
 await p.locator('#cab input[type=number]').first().fill('2210')
 await p.keyboard.press('Tab');await ready()
 assert.equal((await json()).modules[0].width,2210)
 await cabinet('加入组合');await close()
 await goto('基础柜');await pic('ordinary')
 await open('hobby-seed')
 await cabinet('加入组合');await cabinet('查看组合');await ready()
 assert.deepEqual((await json()).modules.map(m=>m.id),['hobby-pet','hobby-seed'])
 await close();await goto('高定柜');await open('hobby-cha')
 assert.equal(await p.locator('#cab').getByText('加入组合',{exact:true}).count(),0)
 await pic('cha');await close()
 for(const id of ['ritual-tower','life-grand','life-spring','isle-halo','form-canopy','line-arcade']){
  await open(id);await pic(id);assert.equal((await json()).id,id);await close()
 }
 await p.setViewportSize({width:375,height:812});await map();await click('zonesToggle');await pic('mobile-menu')
 await p.locator('#cats').getByRole('button',{name:'岛台',exact:true}).click();await map();await inventory()
 await pic('mobile-islands')
})
