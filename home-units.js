import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {articulate} from './kinematics.js'
import {drawerBody} from './geometry.js'

// Width, height, depth and mounting height in millimetres.
const specs=[
  ['long','长衣挂放柜','衣帽',750,2360,580],
  ['double','上下双挂柜','衣帽',1000,2360,580],
  ['trouser','搁板与抽拉裤架','衣帽',1000,2360,580],
  ['tray','饰品托盘与玻璃抽屉','衣帽',750,2360,580],
  ['hinged','平开双门衣柜','衣帽',1000,2360,600],
  ['sliding','双轨移门衣柜','衣帽',1500,2360,660],
  ['corner','转角衣橱','衣帽',2105,2360,2130],
  ['shoerack','搁板与斜鞋架','衣帽',500,2360,350],
  ['baskets','多层抽拉网篮柜','衣帽',500,2360,580],
  ['post','立柱挂衣架','衣帽',850,2400,510],
  ['track','壁轨搁板与网篮','衣帽',800,2000,400,160],
  ['top','双门顶柜','衣帽',800,400,570,1800],
  ['chest','四斗抽屉柜','衣帽',800,1000,480],
  ['media','影音设备柜','客餐厅',1800,460,420],
  ['sideboard','双门三抽餐边柜','客餐厅',1500,850,420],
  ['showcase','玻璃门展示高柜','客餐厅',600,1920,420],
  ['hutch','餐具柜与备餐台','客餐厅',1200,2100,420],
  ['bookcase','开放书柜','客餐厅',800,2020,280],
  ['fold','书柜与折叠桌（展开）','客餐厅',800,1060,1124],
  ['grid','四格柜与抽屉插件','客餐厅',770,770,390],
  ['wall','开放与封闭壁格','客餐厅',700,350,350,1320],
  ['upper','横向双门吊柜','客餐厅',1200,380,420,1520],
  ['bench','移门储物换鞋凳','玄关',1000,520,370],
  ['flip','四格翻门鞋柜','玄关',960,900,180],
  ['shoe','斜层板开放鞋柜','玄关',800,1020,350],
  ['thin','壁挂薄鞋柜','玄关',520,390,180,240],
  ['growth','儿童挂衣抽屉柜','儿童',600,1810,570],
  ['small','儿童低位收纳柜','儿童',600,640,420],
  ['toys','分层玩具盒架','儿童',990,520,440],
  ['box','移动玩具箱坐凳','儿童',900,480,520],
  ['rolling','带轮桌下抽屉柜','办公',420,610,580],
  ['file','单门带抽文件高柜','办公',450,1720,470],
  ['glass','玻璃滑门资料柜','办公',1200,1400,470],
  ['archive','双轨移门档案柜','办公',1600,1200,450]
]
export const units=specs.map(([key,name,category,width,height,depth,base=0])=>
  ({id:'home-'+key,name,category,width,height,depth,base}))

// Cabinet dimensions are mm. Parts remain separate, with the finished faces
// meeting the requested envelope. A wall unit is lifted by the layout, not here.
export function createUnit(id,width,height,depth){
  const spec=units.find(entry=>entry.id===id)
  if(!spec)throw new RangeError('Unknown cabinet unit: '+id)
  const W=Number(width??spec.width),H=Number(height??spec.height),D=Number(depth??spec.depth)
  if(![W,H,D].every(n=>Number.isFinite(n)&&n>0))throw new RangeError('Cabinet dimensions must be positive')
  const key=id.slice(5)
  const root=new T.Group()
  root.name=spec.name
  root.userData={id,width:W,height:H,depth:D}
  const white=new T.MeshStandardMaterial({name:'Plaster',color:0xf0efeb,roughness:.89})
  const glass=new T.MeshStandardMaterial({name:'Glass',color:0xe6edee,transparent:true,opacity:.22,roughness:.16,depthWrite:false})
  const geometry=new Map()
  function place(name,g,x,y,z,material=white){
    const mesh=new T.Mesh(g,material)
    mesh.name=name
    mesh.position.set((x-W/2)/1000,y/1000,(z-D/2)/1000)
    mesh.castShadow=mesh.receiveShadow=!material.transparent
    root.add(mesh)
    return mesh
  }
  function slab(name,x0,x1,y0,y1,z0,z1,r=1.25,mat=white){
    const dims=[x1-x0,y1-y0,z1-z0]
    if(dims.some(x=>x<=0))throw new RangeError('Invalid part '+id+' / '+name)
    const radius=Math.min(r,...dims.map(d=>d*.45))
    const hash=[...dims,radius].map(x=>x.toFixed(5)).join(':')
    if(!geometry.has(hash)){
      const g=new RoundedBoxGeometry(...dims.map(x=>x/1000),1,radius/1000)
      g.clearGroups();g.deleteAttribute('uv')
      geometry.set(hash,g)
    }
    return place(name,geometry.get(hash),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,mat)
  }
  function rod(name,axis,x,y,z,len,r){
    const hash='bar'+[len,r].join(':')
    if(!geometry.has(hash)){
      const g=new T.CylinderGeometry(r/1000,r/1000,len/1000,16)
      g.clearGroups();g.deleteAttribute('uv')
      geometry.set(hash,g)
    }
    const m=place(name,geometry.get(hash),x,y,z)
    if(axis==='x')m.rotation.z=-Math.PI/2
    if(axis==='z')m.rotation.x=Math.PI/2
    return m
  }
  const t=Math.min(18,W*.047,H*.039,D*.093),back=t*.5
  const left=t,right=W-t,top=H-t,gap=Math.min(3,t*.22)
  const thick=Math.min(18,D*.10)
  let bottom,front
  function frame(reserve=0,toe=0,support='inset',extent=D){
    front=extent-reserve;bottom=toe+t
    if(toe>0 && support==='inset')slab('Recessed base',W*.05,W*.95,0,toe,extent*.055,extent*.82,2)
    if(toe>0 && support==='legs'){
      const r=Math.min(14,W*.022,D*.056)
      for(const x of [W*.07,W*.93])for(const z of [D*.12,D*.84])rod('Foot','y',x,toe/2,z,toe,r)
    }
    slab('Base',0,W,toe,bottom,0,extent)
    slab('Cap',0,W,top,H,0,extent)
    slab('Left gable',0,t,bottom,top,0,front)
    slab('Right gable',right,W,bottom,top,0,front)
    slab('Back',left,right,bottom,top,0,back)
  }
  function shelf(y,x0=left,x1=right,z=front-gap,material=white,size=t){
    slab('Shelf',x0,x1,y-size/2,y+size/2,back,z,1.2,material)
  }
  function shelves(n,lo=bottom,hi=top,x0=left,x1=right,z=front-gap,mat=white){
    for(let i=1;i<=n;i++)shelf(lo+(hi-lo)*i/(n+1),x0,x1,z,mat,mat===glass?t*.40:t)
  }
  function divider(x,y0=bottom,y1=top){
    slab('Partition',x-t/2,x+t/2,y0,y1,back,front)
  }
  const pivot=(x,y,z)=>[(x-W/2)/1000,y/1000,(z-D/2)/1000]
  const mark=()=>root.children.length
  const move=(from,spec)=>articulate(root.children.slice(from),spec)
  const pull=(from,label,depth,kind='pull')=>move(from,{kind,label,delta:[0,0,depth*.00085]})
  function panel(x0,x1,y0,y1,kind='Door',z=D,glazed=false){
    const start=mark()
    if(glazed)glassPanel(x0,x1,y0,y1,z)
    else slab(kind,x0+gap/2,x1-gap/2,y0+gap/2,y1-gap/2,z-thick,z)
    if(kind==='Door'){
      const side=x0+x1>W
      const label=glazed?'玻璃柜门':x0+x1===W?'柜门':side?'右柜门':'左柜门'
      move(start,{kind:'hinge',label,pivot:pivot(side?x1-gap/2:x0+gap/2,0,z),axis:'y',angle:side?90:-90})
    }else{
      const inset=Math.min(t+gap,(x1-x0)*.16),rear=back+t
      const y=y0+Math.min(t,(y1-y0)*.15)
      drawerBody(slab,x0+inset,x1-inset,y,y0+(y1-y0)*.77,rear,z-thick)
      pull(start,glazed?'玻璃抽屉':'抽屉',z-thick-rear,'drawer')
    }
  }
  function drawers(n,x0,x1,lo,hi,z=D){
    for(let i=0;i<n;i++)panel(x0,x1,lo+(hi-lo)*i/n,lo+(hi-lo)*(i+1)/n,'Drawer',z)
  }
  function glassPanel(x0,x1,y0,y1,z=D){
    const a=x0+gap/2,b=x1-gap/2,c=y0+gap/2,d=y1-gap/2
    const s=Math.min(34,(b-a)*.115,(d-c)*.19)
    for(const x of [a,b-s])slab('Stile',x,x+s,c,d,z-thick,z)
    for(const y of [c,d-s])slab('Rail',a+s,b-s,y,y+s,z-thick,z)
    slab('Glazing',a+s,b-s,c+s,d-s,z-thick*.63,z-thick*.37,.5,glass)
  }
  function paired(lo,hi,glazed=false){
    for(let i=0;i<2;i++)panel(W*i/2,W*(i+1)/2,lo,hi,'Door',D,glazed)
  }
  function hanger(y,x0=left,x1=right,z=D*.53){
    const r=Math.min(12,t*.72,H*.018)
    rod('Clothes rail','x',(x0+x1)/2,y,z,x1-x0,r)
    for(const x of [x0+r*.4,x1-r*.4])rod('Rail socket','x',x,y,z,r*.8,r*1.46)
  }
  function slider(glazed=false){
    const track=Math.min(t*.45,H*.025)
    for(const y of [bottom,top-track])slab('Slide track',0,W,y,y+track,front,D)
    for(let i=0;i<2;i++){
      const start=mark()
      const a=i===0?0:W*.49,b=i===0?W*.51:W,z=i===0?D-thick-gap:D
      if(glazed)glassPanel(a,b,bottom+track,top-track,z)
      else {
        const r=Math.min(t*.84,(b-a)*.06)
        const x=i===0?a+gap/2:b-gap/2-r
        const y0=bottom+track+gap/2,y1=top-track-gap/2
        // Recessed full-height grip along the outer edge of each sliding door.
        slab('Sliding panel',i===0?x+r+gap:a+gap/2,i===0?b-gap/2:x-gap,y0,y1,z-thick,z)
        slab('Pull',x,x+r,y0,y1,z-thick,z)
        slab('Grip recess',i===0?x+r:x-gap,i===0?x+r+gap:x,y0,y1,z-thick,z-thick*.7)
      }
      move(start,{kind:'slide',label:i?'右移门':'左移门',delta:[(i?-1:1)*W*.000465,0,0]})
    }
  }
  function quadWheels(height,x0=0,x1=W){
    const r=Math.min(height*.39,D*.087,(x1-x0)*.06)
    for(const x of [x0+(x1-x0)*.1,x1-(x1-x0)*.1])for(const z of [D*.14,D*.86]){
      rod('Caster','x',x,r,z,r*1.15,r)
      rod('Swivel','y',x,(r*1.92+height)/2,z,height-r*1.92,r*.52)
    }
  }
  function basket(x0,x1,lo,hi,z0,z1,wire){
    const start=mark()
    const h=hi-lo,w=x1-x0,d=z1-z0
    const a=Math.min(6,h*.09,d*.035,w*.043)
    slab('Basket base',x0,x1,lo,lo+a,z0,z1)
    for(const x of [x0,x1-a])slab('Basket side',x,x+a,lo+a,hi-a,z0,z1)
    for(const z of [z0,z1-a]){
      if(wire) {
        const count=Math.max(6,Math.min(16,Math.round(w/46)))
        for(let j=1;j<count;j++){
          const x=x0+j*w/count
          slab('Basket wire',x-a*.37,x+a*.37,lo+a,hi-a,z,z+a,.8)
        }
        slab('Basket rail',x0+a,x1-a,lo+h*.42,lo+h*.42+a,z,z+a)
      } else slab('Box face',x0+a,x1-a,lo+a,hi-a,z,z+a)
      slab('Box rim',x0-a,x1+a,hi-a,hi,z-a,z+a*2)
    }
    for(const x of [x0-a,x1-a*2])slab('Box lip',x,x+a*3,hi-a,hi,z0+a*2,z1-a*2)
    if(key!=='box')pull(start,wire?'网篮':'玩具盒',z1-z0)
  }
  const reserve=thick+gap,sliding=2*reserve
  const toe=Math.min(68,H*.115)
  const step=(q)=>bottom+(top-bottom)*q
  switch(key){
    case 'long':
      frame(0,toe)
      shelf(step(.835))
      hanger(step(.788))
      shelf(step(.115))
      break
    case 'double':
      frame(0,toe)
      shelf(step(.865));hanger(step(.822))
      shelf(step(.443));hanger(step(.4))
      break
    case 'trouser':{
      frame(0,toe)
      shelf(step(.86));hanger(step(.817))
      shelf(step(.426));shelf(step(.106))
      const y=step(.385),n=Math.min(14,Math.max(4,Math.round(W/110)))
      for(const x of [left,right-t])slab('Drawer runner',x,x+t,y-t,y+t,back,D-gap)
      const start=mark()
      slab('Rack spine',2*t,W-2*t,y-t*.8,y+t*.8,back+t,back+t*2)
      for(let i=0;i<n;i++){
        const x=2*t+(W-4*t)*(i+.5)/n
        rod('Trouser arm','z',x,y,(back+t*2+D*.935)/2,D*.935-back-t*2,Math.min(7,t*.4))
      }
      pull(start,'裤架',D-back-t*2)
      break
    }
    case 'tray':{
      frame(0,toe)
      shelves(2,step(.485))
      shelf(step(.485),left,right,front-gap,glass,t*.48)
      const y=step(.36),ry=step(.411),ty=Math.min(t*.48,(ry-y)*.18)
      for(let i=0;i<3;i++)panel(left,right,step(i*.12),step((i+1)*.12),'Drawer',D,true)
      const start=mark()
      slab('Accessory tray',left,right,y,y+ty,back,D-gap)
      for(let j=0;j<=4;j++){
        const x=left+ty/2+j*(right-left-ty)/4
        slab('Tray divider',x-ty/2,x+ty/2,y+ty,ry,back,D-gap)
      }
      for(const z of [D*.31,D*.62,D-gap-ty])slab('Tray rail',left+ty,right-ty,y+ty,ry,z,z+ty)
      pull(start,'饰品托盘',D-gap-back)
      break
    }
    case 'hinged':
      frame(reserve,toe);paired(bottom,top);shelf(step(.82));hanger(step(.77));break
    case 'sliding':
      frame(sliding,toe);divider(W/2);slider()
      hanger(step(.8),left,W/2-t/2);shelves(4,bottom,top,W/2+t/2,right);break
    case 'corner':{
      // The return opens toward +X. Shelves in the otherwise blind corner
      // extend past the bend, leaving their inside edges accessible.
      const turn=Math.min(580,W*.37,D*.37)
      const x=turn+(W-turn)*.46,z=turn+(D-turn)*.48
      const recess=turn*.1
      frame(0,toe,'corner',turn)
      slab('Plinth',recess,W-recess,0,toe,recess,turn-recess)
      slab('Return plinth',recess,turn-recess,0,toe,turn-recess,D-recess)
      slab('Return base',0,turn,toe,bottom,turn,D)
      slab('Return cap',0,turn,top,H,turn,D)
      slab('Return back',0,back,bottom,top,turn,D-t)
      slab('Return end',0,turn,bottom,top,D-t,D)
      slab('Corner divider',turn-t,turn,bottom,top,back,turn)
      divider(x)
      slab('Return divider',back,turn,bottom,top,z-t/2,z+t/2)
      for(let j=1;j<=4;j++){
        const y=step(j/5)
        slab('Corner shelf',left,turn-t,y-t/2,y+t/2,back,z-t/2)
      }
      shelf(step(.84),turn,x-t/2,turn-gap)
      hanger(step(.79),turn,x-t/2,turn*.5)
      for(const y of [.31,.49,.68,.84])shelf(step(y),x+t/2,right,turn-gap)
      drawers(3,x+t/2,right,bottom,step(.31)-t/2,turn)
      for(const q of [.42,.84]){
        const y=step(q)
        slab('Return shelf',back,turn-gap,y-t/2,y+t/2,z+t/2,D-t)
        rod('Return rail','z',turn*.52,step(q-.05),(z+t/2+D-t)/2,D-t-z-t/2,12)
      }
      break
    }
    case 'baskets':{
      frame(0,toe)
      shelf(step(.49))
      shelves(2,step(.49),top)
      for(let j=0;j<4;j++){
        const q=.016+j*.117
        const lo=step(q),hi=step(q+.094)
        for(const x of [left,right-t])slab('Runner',x,x+t,hi-t,hi,back,D-gap)
        basket(left+t*1.4,right-t*1.4,lo,hi,back+t,D-t*.5,true)
      }
      break
    }
    case 'post':{
      const r=Math.min(W*.035,D*.04,16)
      for(const x of [r,W-r]){
        rod('Tension pole','y',x,H/2,D*.46,H,r*.63)
        for(const y of [r*.5,H-r*.5])rod('Pole foot','y',x,y,D*.46,r,r)
      }
      for(const q of [.055,.182,.853]){
        const y=H*q
        slab('Shelf',2*r,W-2*r,y,y+t,0,D)
        for(const x of [t,W-t*2])slab('Support',x,x+t,y-t,y,D*.12,D*.86)
      }
      hanger(H*.805,r,W-r,D*.46)
      break
    }
    case 'track':
      for(const x of [0,W-t])slab('Wall standard',x,x+t,0,H,0,t)
      for(const q of [.46,.622,.794,.967]){
        const y=H*q
        slab('Shelf',0,W,y-t,y,t,D)
        for(const x of [0,W-t])slab('Bracket',x,x+t,y-t*1.8,y-t,t,D*.89)
      }
      for(const lo of [.032,.239]){
        for(const x of [0,W-t])slab('Runner',x,x+t,H*(lo+.164)-t,H*(lo+.164),t,D)
        basket(t*1.5,W-t*1.5,H*lo,H*(lo+.183),t*1.5,D-t*.5,true)
      }
      break
    case 'top':frame(reserve);paired(bottom,top);break
    case 'chest':frame(reserve,toe);drawers(4,0,W,bottom,top);break
    case 'media':
    case 'sideboard':{
      const credenza=key==='sideboard',leg=credenza?H*.143:toe
      frame(reserve,leg,credenza?'legs':'inset')
      for(const x of [W/3,W*2/3])divider(x)
      panel(0,W/3,bottom,top);panel(W*2/3,W,bottom,top)
      if(credenza)drawers(3,W/3,W*2/3,bottom,top)
      else {
        shelf(step(.525),W/3+t*.5,W*2/3-t*.5,D-gap)
        panel(W/3,W*2/3,bottom,step(.525)-t*.5,'Media drawer')
      }
      break
    }
    case 'showcase':
      frame(reserve,toe)
      shelf(step(.253));shelves(3,step(.253),top,left,right,front-gap,glass,t*.4)
      panel(0,W,bottom,step(.253));panel(0,W,step(.253),top,'Door',D,true)
      break
    case 'hutch':{
      frame(reserve,toe)
      const a=step(.38),b=step(.638)
      shelf(a,left,right,D);shelf(b,left,right,D)
      paired(bottom,a-t/2);paired(b+t/2,top,true)
      shelves(2,b+t/2);break
    }
    case 'bookcase':
      frame(0,toe)
      shelves(Math.min(11,Math.max(1,Math.round((top-bottom)/335)-1)))
      break
    case 'fold':{
      // Depth measures the entire opened footprint, including the work surface.
      const caseD=Math.min(325,D*.36)
      const desk=Math.min(743,H*.81),board=t*1.25
      frame(0,toe,'inset',caseD)
      shelves(1,bottom,desk-board)
      slab('Desk fixed shelf',left,right,desk-board,desk,back,caseD)
      const legZ=D-Math.min(56,(D-caseD)*.1),wheel=Math.min(21,W*.035)
      const legWidth=Math.min(27,W*.045)
      // Equal arm lengths keep both wheels on the floor at every angle.
      // The second leaf counter-rotates about the top seam as the first folds.
      const rootZ=caseD+t+gap,footZ=legZ-legWidth/2,hinge=(rootZ+footZ)/2
      const hingeJoint=(from,y,z,angle)=>move(from,{kind:'fold',label:'折叠桌',link:'desk',initial:1,pivot:pivot(0,y,z),axis:'x',angle})
      const inner=mark()
      slab('Desk inner leaf',left,right,desk-board,desk,caseD,hinge-gap/2,2)
      for(const x of [W*.105,W*.895]){
        rod('Folding hinge','x',x,desk-board-5,hinge,legWidth*1.4,5)
        slab('Slide rail',x-legWidth/2,x+legWidth/2,desk-board-t,desk-board,rootZ,hinge-legWidth)
      }
      const outer=mark()
      slab('Desk outer leaf',left,right,desk-board,desk,hinge+gap/2,D,2)
      const legs=mark()
      for(const x of [W*.105,W*.895]){
        rod('Wheel','x',x,wheel,legZ,wheel*.84,wheel)
        slab('Folding leg',x-legWidth/2,x+legWidth/2,wheel*2,desk-board,legZ-legWidth/2,legZ+legWidth/2,3)
      }
      slab('Folding crossbar',W*.105+legWidth/2,W*.895-legWidth/2,desk-board-legWidth*1.5,desk-board,legZ-legWidth/2,legZ+legWidth/2,2)
      hingeJoint(legs,desk-board,footZ,-90)
      hingeJoint(outer,desk,hinge,180)
      hingeJoint(inner,desk-board,rootZ,-90)
      break
    }
    case 'grid':{
      frame()
      divider(W/2)
      const y=H/2
      for(const x of [left,W/2+t/2])shelf(y,x,x+W/2-1.5*t,D)
      drawers(2,left,W/2-t/2,bottom,y-t/2)
      break
    }
    case 'wall':
      frame();divider(W/2)
      panel(W/2+t*.5,right,bottom,top)
      break
    case 'upper':
      frame(reserve);paired(bottom,top);divider(W/2);break
    case 'bench':
      frame(sliding,toe);slider();shelf(step(.5))
      break
    case 'flip':
    case 'thin':{
      const single=key==='thin',n=single?1:2
      frame(reserve,single?0:Math.min(107,H*.124),'legs')
      if(!single){divider(W/2);shelf(step(.5),left,W/2-t*.5);shelf(step(.5),W/2+t*.5,right)}
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){
        const a=i*W/n+gap/2,b=(i+1)*W/n-gap/2,c=step(j/n)+gap/2,d=step((j+1)/n)-gap/2
        const notch=Math.min((d-c)*.085,23)
        const cut=(b-a)*.26
        const start=mark()
        slab('Tip-out front',a,b,c,d-notch,D-thick,D,2)
        for(const x of [a,b-cut])slab('Grip shoulder',x,x+cut,d-notch,d,D-thick,D,2)
        slab('Inset finger pull',a+cut,b-cut,d-notch,d,D-thick,D-thick*.63)
        slab('Shoe pocket',a+t,b-t,c+t*.5,c+t*.88,back+t,D-thick)
        const rise=Math.min((d-c)*.48,D*.66)
        slab('Pocket back',a+t,b-t,c+t*.88,c+rise,back+t,back+1.4*t)
        for(const x of [a+t,b-t*1.4])slab('Pocket side',x,x+.4*t,c+t*.88,c+rise,back+1.4*t,D-thick)
        move(start,{kind:'fold',label:'翻斗',pivot:pivot(0,c,D),axis:'x',angle:37})
      }
      break
    }
    case 'shoerack':
    case 'shoe':{
      frame(0,toe)
      const limit=key==='shoerack'?step(.61):top
      if(key==='shoerack'){shelf(limit);shelves(2,limit,top)}
      const n=Math.min(10,Math.max(1,Math.round((limit-bottom)/193)-1))
      for(let i=1;i<=n;i++){
        const y=bottom+(limit-bottom)*i/(n+1)
        const angle=Math.min(.21,Math.atan((limit-bottom)/(n+1)*.61/D))
        const len=D*.83,mid=D*.52,th=t*.65
        const m=slab('Inclined shelf',left,right,y-th/2,y+th/2,mid-len/2,mid+len/2)
        m.rotation.x=angle
        const fy=y-len/2*Math.sin(angle),fz=mid+len/2*Math.cos(angle)
        rod('Shoe stop','x',W/2,fy+th*.86,fz-th*.4,right-left,th*.49)
      }
      break
    }
    case 'growth':
      frame(reserve,toe)
      drawers(3,0,W,bottom,step(.34));shelf(step(.34))
      hanger(step(.806));shelf(step(.862));paired(step(.862)+t*.5,top);break
    case 'small':
      frame(reserve,toe);drawers(2,0,W,bottom,step(.627)-t/2)
      shelf(step(.627),left,right,D);break
    case 'toys':{
      frame()
      divider(W/3);divider(2*W/3)
      for(let i=0;i<3;i++)for(let j=0;j<2;j++){
        const a=i*W/3+t,b=(i+1)*W/3-t
        const y=step(j*.5+.042),cap=step((j+1)*.5-.077)
        for(const x of [a,b-t*.48])slab('Bin runner',x,x+t*.48,cap-t,cap-t*.4,back,D-4)
        basket(a+t*.46,b-t*.46,y,cap,back+t,D-t*.5,false)
      }
      break
    }
    case 'box':{
      slab('Seat',0,W,top,H,0,D,3)
      for(const x of [0,W-t])slab('Side',x,x+t,0,top,0,D)
      slab('Rear rail',left,right,top-H*.18,top,0,t)
      const h=Math.min(H*.109,49)
      const start=mark()
      quadWheels(h,left,right)
      basket(left+t,right-t,h,H*.85,t*1.5,D-t,false)
      move(start,{kind:'pull',label:'带轮玩具箱',delta:[0,0,D*.00102]})
      break
    }
    case 'rolling':{
      const h=Math.min(H*.109,58)
      frame(reserve,h,'wheels')
      quadWheels(h)
      drawers(2,0,W,bottom,step(.627));drawers(2,0,W,step(.627),top)
      break
    }
    case 'file':{
      frame(reserve,H*.084,'legs')
      panel(0,W,bottom,step(.623));panel(0,W,step(.623),step(.762)-t/2,'File drawer')
      shelf(step(.762),left,right,D)
      break
    }
    case 'glass':
    case 'archive':
      frame(sliding,toe);slider(key==='glass')
      shelves(Math.min(7,Math.max(1,Math.round((top-bottom)/340)-1)))
      break
  }
  root.updateMatrixWorld(true)
  return root
}
