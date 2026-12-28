import assert from 'node:assert/strict'
import {runBoard} from './check.mjs'

await runBoard(async({p,click,ready,map,inventory,pic,open,json,cabinet})=>{
 await p.locator('#cats button').filter({hasText:'高定柜'}).click()
 await map()
 await inventory()
 await pic('custom')
 await click('labels')
 for(const [i,name] of [[0,'pier'],[1,'gallery'],[2,'portal'],[3,'center'],[4,'book'],[5,'low'],[8,'bar'],[10,'buffet']]){
  const id='design-'+name
  await open(id)
  await pic('design-'+i)
  const initial=await json()
  assert.equal(initial.config[0].id,id)
  if(name==='pier'){
   await cabinet('竖向格栅')
   await ready()
   assert.equal((await json()).config[0].front,'reed')
   await pic('front')
   await click('front')
   await ready()
   await pic('straight')
   await cabinet('原设计')
   assert.equal((await json()).config[0].front,initial.config[0].front)
  }
  await click('close')
  await map()
 }
 await inventory()
})
