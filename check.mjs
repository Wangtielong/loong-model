import {displayItem} from './inventory.js'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'

const req=createRequire(import.meta.url)
const catalog=[...req('./catalog.json'),...req('./units/catalog.json')].filter(displayItem)
const ids=catalog.map(m=>m.id).sort()
const index=new URL('index.html',import.meta.url).href

// Run each suite in its own offline profile so tests never change the user's review data.
export async function runBoard(test){
 const dir=mkdtempSync(tmpdir()+'/boardcheck-')
 console.log(dir)
 const {chromium}=req('playwright-core')
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 try{
  const p=await browser.newPage({viewport:{width:1376,height:884},offline:true,acceptDownloads:true})
  p.setDefaultTimeout(60000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,300))})
  p.on('console',m=>{
   if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,500))
   if(m.type()==='error'&&/Shader Error|WebGL.*INVALID_|context lost/i.test(m.text()))errors.push(m.text().slice(0,300))
  })
  const pic=async name=>{await p.screenshot({path:dir+'/'+name+'.png'});console.log(name)}
  const click=id=>p.locator('#'+id).click()
  const ready=()=>p.locator('#view[data-ready="1"]').waitFor()
  const map=async()=>{
   await p.locator('#map[data-ready="1"]').waitFor()
   // Let a camera transition finish before reading the map or saving a screenshot.
   await p.waitForTimeout(900)
   await p.locator('#map[data-ready="1"]').waitFor()
  }
  const inventory=async()=>{
   const actual=await p.locator('.tag').evaluateAll(tags=>tags.map(t=>t.dataset.id).sort())
   assert.deepEqual(actual,ids,'The full catalog must stay on one board')
  }
  const open=async id=>{
   // Offscreen labels need not be visible or intercept pointer events on the board.
   await p.locator('.tag[data-id="'+id+'"]').evaluate(tag=>tag.click())
   await ready()
   assert((await p.locator('#dims').textContent()).trim().length>0,id+' dimensions')
  }
  const download=async key=>{
   const [file]=await Promise.all([p.waitForEvent('download'),click(key)])
   return readFileSync(await file.path())
  }
  const json=async(key='json')=>JSON.parse(await download(key))
  const cabinet=name=>p.locator('#cab').getByRole('button',{name,exact:true}).click()
  await p.goto(index)
  await map()
  await inventory()
  await test({p,click,ready,map,inventory,pic,open,download,json,cabinet})
  assert.deepEqual(errors,[])
  console.log('PASS')
 }finally{await browser.close()}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await runBoard(async({p,click,ready,map,inventory,pic,open,download,json,cabinet})=>{
 await pic('board')
 if(process.argv.includes('quick'))return

 await click('labels')
 await open('sofa-double')
 assert.equal((await json()).id,'sofa-double')
 await pic('sofa')
 const {x,y,width,height}=await p.locator('#view').boundingBox()
 await p.mouse.move(x+width*.4,y+height*.5)
 await p.mouse.down()
 await p.mouse.move(x+width*.6,y+height*.4,{steps:4})
 await p.mouse.up()
 await ready()
 await pic('spin')
 await click('ok')
 await p.keyboard.press('ArrowRight')
 await ready()
 await pic('next')
 const second=(await json()).id
 assert.notEqual(second,'sofa-double')
 await p.fill('#note','test')
 await click('fix')
 await click('close')
 await map()

 await p.locator('#cats button').filter({hasText:'柜体单元'}).click()
 await map()
 await inventory()
 await pic('units')
 const pair=['home-long','home-double']
 for(const id of pair){
  await open(id)
  if(id===pair[0])await pic('unit')
  await cabinet('加入组合')
  await click('close')
  await map()
 }
 await click('combo')
 await ready()
 await pic('combo')
 await cabinet('2')
 await cabinet('叠在前一件上方')
 const stacked=await json()
 assert.deepEqual(stacked.config.map(part=>part.id),pair)
 assert.equal(stacked.config[1].stack,true)
 const heightM=stacked.config.reduce((sum,part)=>sum+part.height,0)/1000
 assert(Math.abs(stacked.dimensions.height-heightM)<1e-4)
 await cabinet('取消叠放')
 const glb=await download('glb')
 assert.equal(glb.toString('ascii',0,4),'glTF')
 const adjacent=await json()
 assert.equal(adjacent.config.length,2)
 assert(adjacent.dimensions.width>stacked.dimensions.width)
 await click('close')
 await map()

 await p.fill('#query','衣柜')
 await map()
 await open('storage-wardrobe')
 await pic('wardrobe')
 await p.locator('#cab input[type=number]').first().fill('2000')
 await p.keyboard.press('Tab')
 await ready()
 await pic('narrow')
 assert.equal((await json()).config.width,2000)
 await click('close')
 await p.reload()
 await map()
 await inventory()
 const report=await json('export')
 assert.deepEqual(report.items.map(m=>m.id).sort(),ids)
 assert.equal(report.items.find(m=>m.id===second)?.note,'test')
 assert.equal(report.items.filter(m=>m.status!=='未看').length,2)
 assert.equal(report.edits['storage-wardrobe'].width,2000)
 assert.deepEqual(report.combo.map(m=>m.id),pair)
 await p.setViewportSize({width:390,height:844})
 await map()
 await pic('mobile')
 await open('sofa-double')
 await pic('mobile-one')
 assert.equal(await p.locator('#ok').getAttribute('aria-pressed'),'true')
})
