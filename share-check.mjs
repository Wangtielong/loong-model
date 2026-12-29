import assert from 'node:assert/strict'
import {runBoard} from './check.mjs'
import {parseSharePng} from './lookup.mjs'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

await runBoard(async({p,click,ready,map,open,json,download,cabinet,pic,dir})=>{
 const share=async (label,ref,button='shareItem')=>{
   // Check what the offline canvas actually draws, independently of PNG metadata.
   await p.evaluate(()=>{
     const proto=CanvasRenderingContext2D.prototype
     const {fillText,fill}=proto
     const labels=[]
     let marks=0
     proto.fillText=function(value,...args){
       if(this.canvas.width===1440 && this.canvas.height===1560)labels.push(value)
       return fillText.call(this,value,...args)
     }
     proto.fill=function(...args){
       if(this.canvas.width===1440 && this.canvas.height===1560 && args[0] instanceof Path2D)marks++
       return fill.apply(this,args)
     }
     window.readSharePrint=()=>{
       Object.assign(proto,{fillText,fill})
       delete window.readSharePrint
       return {labels,marks}
     }
   })
   await click(button)
   await p.locator('#shareDialog[open] #poster:not([hidden])').waitFor({timeout:18000})
   await p.locator('#poster').evaluate(i=>i.decode())
   const {labels,marks}=await p.evaluate(()=>window.readSharePrint())
   assert.deepEqual(labels.slice(-2),['将这张图片发给你的 Agent','Wangtielong/loong-model'])
   assert.doesNotMatch(labels.join(' '),/github|https?:|www\.|\.[a-z]{2,}\b/i)
   assert.equal(marks,1,'Missing or duplicated repository icon')
   const bounds=await p.locator('#shareDialog').boundingBox()
   assert(bounds.x>=0 && bounds.width<=p.viewportSize().width)
   await pic('share-'+label)
   const b=await download('saveImage')
   assert.equal(b.readUInt32BE(16),1440)
   const item=parseSharePng(b)
   writeFileSync(dir+'/'+label+'.png',b)
   await p.keyboard.press('Escape')
   assert.equal(await p.locator('#shareDialog').isVisible(),false)
   if(button==='shareBoard')assert.equal(item.error,'NO_METADATA')
   else{
     assert.equal(item.ref,ref,JSON.stringify(item))
     assert.equal(item.metadata.id,(await json()).id)
   }
   return item.metadata
 }
 await pic('board')
 await share('library',null,'shareBoard')
 const clip=[]
 await p.exposeFunction('toClipboard',v=>clip.push(v))
 await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:s=>window.toClipboard(s)}}))
 await p.fill('#query','loong-model:sofa')
 await p.press('#query','Enter')
 assert.equal(await p.isVisible('#empty'),true)
 await p.fill('#query','loong-model:sofa-double')
 await p.press('#query','Enter')
 await ready()
 await pic('sofa')
 await click('copyId');await p.locator('#toast').waitFor({state:'hidden'})
 assert.equal(clip[0],'loong-model:sofa-double')
 await share('double',clip[0])
 await ready()
 await click('close');await map()
 await p.fill('#query','loong-model:bed-1500')
 await p.press('#query','Enter');await ready()
 assert.equal((await json()).id,'bed-1500')
 await cabinet('两侧');await ready()
 const set=await share('bed','loong-model:bed-1500')
 assert.equal(set.id,'bed-1500-both')
 assert.equal(set.pieces.length,3)
 await click('close');await map()
 await p.fill('#query','')
 await open('storage-wardrobe')
 const width=p.locator('#cab input[type=number]').first()
 await width.fill('2400');await width.press('Tab');await ready()
 const wardrobe=await share('wardrobe','loong-model:storage-wardrobe')
 assert.equal(wardrobe.config.width,2400)
 await cabinet('整组加入');await cabinet('查看组合');await ready()
 const group=await share('combo',null)
 assert.equal(group.modules.length,5)
 await click('copyId');await p.locator('#toast').waitFor({state:'hidden'})
 assert.deepEqual(JSON.parse(clip.at(-1)).modules,group.modules)
 await click('close');await map()
 const base=pathToFileURL(process.cwd()+'/index.html').href
 await p.goto(base+'#model=design-gallery')
 await p.waitForFunction(()=>document.getElementById('modelId').textContent==='loong-model:design-gallery')
 await ready()
 await p.locator('#opening').fill('70');await ready()
 await pic('gallery')
 await share('opened','loong-model:design-gallery')
 await ready()
 assert.equal(await p.inputValue('#opening'),'70')
 await p.setViewportSize({width:390,height:844})
 await p.goto(base+'#model=bed-2000')
 await p.waitForFunction(()=>document.getElementById('modelId').textContent==='loong-model:bed-2000')
 await ready();await pic('mobile-bed')
 await share('mobile','loong-model:bed-2000')
 await click('close');await map();await pic('phone')
})
