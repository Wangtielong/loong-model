import assert from 'node:assert/strict'
import {runBoard} from './check.mjs'

await runBoard(async({p,click,ready,map,inventory,pic,open,json})=>{
 await pic('board')

 // Check real picking on the overview without assuming a specific cell or camera crop.
 const bounds=await p.locator('#map').boundingBox()
 const center={x:bounds.x+bounds.width/2,y:bounds.y+bounds.height/2}
 const dialog=p.locator('#detail')
 const offsets=[0,-.08,.08,-.16,.16]
 pick:for(const dy of offsets)for(const dx of offsets){
  const x=center.x+dx*bounds.width,y=center.y+dy*bounds.height
  if(!await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='map',[x,y]))continue
  await p.mouse.click(x,y)
  if(await dialog.isVisible())break pick
 }
 assert(await dialog.isVisible(),'No model could be picked from the center of the overview')
 await ready()
 await pic('clicked')
 await click('close')
 await map()

 // Exclude the controls from the comparison. A label should move the camera,
 // and all assets should still be present after each move.
 const scene=()=>p.screenshot({clip:{x:center.x-250,y:center.y-150,width:500,height:300}})
 let previous=await scene()
 await click('more')
 await map()
 assert(!(await scene()).equals(previous),'Zoom did not change the overview')
 await click('less')
 await map()
 await click('pct')
 await map()
 const names={'经典桌椅':'classic','岛台':'islands','中定柜':'mid','基础柜':'basic','茶酒空间':'tea','咖啡与餐具':'ritual','亲子':'children','影音琴房':'music','露台':'outdoor','健身':'gym','灯具':'lamps','全景':'all','客厅':'living','餐厅':'dining','卧室':'beds','书房玄关':'entry','卫浴':'bath','厨房':'appliances','地毯':'textiles','门型':'doors','窗帘':'blinds','陈设':'lights','高定柜':'custom','柜体单元':'units'}
 const buttons=p.locator('#cats button')
 const count=await buttons.count()
 assert(count>1,'Missing camera controls')
 for(let i=0;i<count;i++){
  const button=buttons.nth(i)
  const text=(await button.innerText()).trim()||'首页'
  const key=Object.keys(names).find(k=>text.includes(k))
  const label=names[key]||'zone-'+i
  console.log(i,text)
  await button.click()
  await map()
  await inventory()
  const frame=await scene()
  if(i>0)assert(!frame.equals(previous),'Camera did not move for '+text)
  previous=frame
  await pic(label)
 }
 await p.fill('#query','洗衣池')
 await map()
 await click('labels')
 await open('utility-sink')
 assert.equal((await json()).id,'utility-sink')
 await pic('wash')
})
