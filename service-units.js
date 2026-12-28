// Width, height, depth and installation datum in mm. +Z faces the room.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {articulate} from './kinematics.js'
import {drawerBody} from './geometry.js'

const kitchen = [
  ['base','双门地柜',800,800,600,80],
  ['drawers','三抽地柜',600,800,600,80],
  ['pullout','窄拉篮地柜',300,800,600,80],
  ['sink','水槽地柜',800,800,600,80],
  ['recycling','水槽下双桶分类柜',600,800,600,80],
  ['worktop','拉出工作台地柜',600,800,600,80],
  ['baskets','内抽与网篮地柜',600,800,600,80],
  ['hob','灶台开孔柜',800,800,600,80],
  ['oven','烤箱地柜',600,800,600,80],
  ['corner','转角转篮地柜',880,800,880,80],
  ['blind','盲角抽拉地柜',1280,800,600,80],
  ['wall','双门吊柜',800,800,370,1450],
  ['lift','双层上翻玻璃吊柜',600,800,370,1450],
  ['corner-wall','斜角吊柜',680,800,680,1450],
  ['vent','通风顶柜',600,400,600,1850],
  ['pantry','食品储藏高柜',600,2200,600,80],
  ['appliances','蒸烤双机高柜',600,2200,600,80],
  ['fridge','冰箱预留高柜',700,2200,650,80],
  ['frame','开放吊架',600,750,300,1450],
  ['shutter','卷帘小家电柜',600,600,420,880]
]
const bath = [
  ['vanity','一体盆双抽柜',800,690,490,160],
  ['doors','一体盆双门柜',600,690,490,160],
  ['washstand','开放式洗脸池架',800,650,430,200],
  ['mirror','双门镜柜',800,950,150,1080],
  ['linen','毛巾收纳高柜',400,1950,350,150]
]
const utility = [
  ['bridge','洗衣机台下空位',680,910,635,0],
  ['tower','洗烘叠放高柜',700,2200,680,0],
  ['washer','洗衣机上方柜',650,1900,300,0],
  ['hamper','双篮分拣柜',800,900,600,0],
  ['sink','洗衣池底柜',600,900,635,0],
  ['drying','晾衣杆吊架',800,750,300,1450],
  ['outdoor','阳台通风工具柜',800,1610,350,0],
  ['rack','车库重型置物架',850,1900,550,0],
  ['store','搁架抽屉组合',890,1790,500,0]
]
function list(prefix,category,rows){
  return rows.map(([key,name,width,height,depth,base])=>
    ({id:prefix+'-'+key,name,category,width,height,depth,base}))
}
export const units=[...list('kitchen','厨房',kitchen),...list('bath','卫浴',bath),...list('utility','家政',utility)]

export function createUnit(id,width,height,depth){
  const ref=units.find(item=>item.id===id)
  if(!ref)throw new RangeError('Unknown service module '+id)
  const W=width??ref.width,H=height??ref.height,D=depth??ref.depth
  if(![W,H,D].every(n=>Number.isFinite(n)&&n>=80))throw new RangeError('Dimensions must be in mm')
  const group=new T.Group()
  group.name=ref.name
  group.userData={unit:id,width:W,height:H,depth:D}
  const stock=new Map()
  const mat=(color,roughness=.88)=>new T.MeshStandardMaterial({color,roughness})
  const paint=mat(0xefeeeb),rim=mat(0xe5e6e4,.47),ceramic=mat(0xf5f4ef,.43)
  const glass=mat(0xd6dcdf,.24)
  glass.transparent=true;glass.opacity=.38;glass.depthWrite=false
  const mirror=mat(0xdce0e1,.23)
  const t=Math.min(18,W*.065,H*.042,D*.106), gap=Math.min(3,t*.4), f=D-t-2
  const post=Math.min(23,W*.047,D*.077,H*.052)
  function add(name,geom,material,x,y,z){
    const m=new T.Mesh(geom,material)
    m.position.set((x-W/2)*.001,y*.001,(z-D/2)*.001)
    m.name=name;m.castShadow=!material.transparent;m.receiveShadow=true
    group.add(m)
    return m
  }
  function slab(name,x0,x1,y0,y1,z0,z1,finish=paint,r=1.5){
    const size=[x1-x0,y1-y0,z1-z0]
    if(size.some(s=>s<=0))throw new RangeError(id+' invalid '+name+' '+size.join())
    const key=[...size.map(a=>a.toFixed(6)),r].join(':')
    if(!stock.has(key)){
      const g=new RoundedBoxGeometry(...size.map(s=>s*.001),1,.001*Math.min(r,.44*Math.min(...size)))
      g.deleteAttribute('uv');g.clearGroups();stock.set(key,g)
    }
    return add(name,stock.get(key),finish,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2)
  }
  function rod(x,y,z,r,len,axis='y',finish=rim){
    const g=new T.CylinderGeometry(r/1000,r/1000,len/1000,24)
    g.deleteAttribute('uv');g.clearGroups()
    const m=add('Rail',g,finish,x,y,z)
    if(axis==='x')m.rotation.z=Math.PI/2
    if(axis==='z')m.rotation.x=Math.PI/2
    return m
  }
  function frame(bottom=0,top=H,{back=true,floor=true,lid=true,rear=0}={}){
    for(const x of [0,W-t])slab('Side',x,x+t,bottom,top,rear,f)
    if(floor)slab('Floor',t,W-t,bottom,bottom+t,rear,f)
    if(lid)slab('Cap',t,W-t,top-t,top,rear,f)
    if(back)slab('Back',t,W-t,bottom+(floor?t:0),top-(lid?t:0),rear,rear+t/2)
  }
  const start=()=>group.children.length
  const pivot=(x,y,z)=>[(x-W/2)/1000,y/1000,(z-D/2)/1000]
  const move=(from,spec)=>articulate(group.children.slice(from),spec)
  const pull=(from,label,travel=D*.8,kind='pull')=>move(from,{kind,label,delta:[0,0,travel*.001]})
  function drawer(y0,y1,x0=0,x1=W,z=D,finish=paint,label='抽屉'){
    const mark=start()
    slab('Drawer',x0+gap/2,x1-gap/2,y0+gap/2,y1-gap/2,z-t,z,finish)
    const pad=Math.min(t+gap,(x1-x0)*.18)
    // The upper vanity drawer is shallow enough to clear the underside of the basin.
    const high=id==='bath-vanity'?Math.min(H-Math.min(169,H*.3)-gap,y1):y1
    const lo=y0+Math.min(t+gap,(high-y0)*.2),hi=high-Math.min(t+gap,(high-y0)*.21)
    drawerBody((...p)=>slab(...p,finish),x0+pad,x1-pad,lo,hi,t*1.5,z-t)
    pull(mark,label,(z-t*2.5)*.88,'drawer')
  }
  function face(y0,y1,x0=0,x1=W,name='Door',finish=paint){
    const panel=slab(name,x0+gap/2,x1-gap/2,y0+gap/2,y1-gap/2,D-t,D,finish)
    if(name==='Door'||name==='Mirror'){
      const right=x0+x1>W
      const label=(x1-x0===W?'':right?'右':'左')+(name==='Mirror'?'镜门':'柜门')
      articulate(panel,{kind:'hinge',label,axis:'y',angle:right?90:-90,pivot:pivot(right?x1-gap/2:x0+gap/2,0,D)})
    }
  }
  function pair(y0,y1){
    face(y0,y1,0,W/2);face(y0,y1,W/2,W)
  }
  function ventPanel(y){
    const lo=t+(W-2*t)*.12, hi=W-lo
    const p0=D*.13,p1=D*.245
    slab('Vented shelf',t,W-t,y,y+t,0,p0)
    slab('Vented shelf',t,W-t,y,y+t,p1,f)
    for(const x of [t,hi])slab('Shelf end',x,x+lo-t,y,y+t,p0,p1)
    const count=Math.max(3,Math.round((hi-lo)/42))
    for(let j=1;j<count;j++){
      const x=lo+(hi-lo)*j/count
      slab('Vent fin',x-t*.25,x+t*.25,y,y+t,p0,p1)
    }
  }
  function shelf(y,deep=false){
    slab('Shelf',t,W-t,y-t/2,y+t/2,t/2,deep?D:f-3)
  }
  function drawerStack(y0,y1,ratios){
    let y=y0
    for(const share of ratios){
      const next=y+(y1-y0)*share
      drawer(y,next)
      y=next
    }
  }
  function ribs(y0,y1,n,x0=0,x1=W,z=D){
    const pitch=(y1-y0)/n
    for(let j=0;j<n;j++){
      slab('Louvre',x0,x1,y0+j*pitch,y0+(j+.72)*pitch,z-t*.58,z,rim)
    }
  }
  function legs(h){
    for(const x of [W*.1,W*.9])for(const z of [D*.12,D*.88])
      rod(x,h/2,z,Math.min(t,W*.04,D*.04),h)
  }
  function posts(end=H){
    for(const x of [0,W-post])for(const z of [0,D-post])
      slab('Post',x,x+post,0,end,z,z+post,rim)
  }
  function tray(y){
    slab('Shelf',post,W-post,y,y+t,0,D)
    for(const x of [0,W-post])slab('End rail',x,x+post,y,y+t,post,D-post)
  }
  function shutter(){
    // Individual rigid slats turn up and over a pair of radiused tracks, then
    // descend behind the usable bay. The grip never crosses the head rail.
    const n=Math.max(10,Math.round(H/24)),pitch=H/n
    const front=D-.72*t,back=t*1.35,ceiling=H-t*1.6-gap
    const r=Math.min(D*.115,H*.083),entry=ceiling-r,arc=Math.PI*r/2
    const leave=entry+arc,returnAt=leave+front-back-2*r,end=returnAt+arc
    const travel=entry-pitch,initial=(H*.35-t*.5)/travel
    const shape=s=>{
      if(s<=entry)return [s,front,0]
      if(s>=end)return [entry-(s-end),back,-180]
      if(s>leave&&s<returnAt)return [ceiling,front-r-(s-leave),-90]
      const turn=s<=leave,theta=turn?(s-entry)/r:Math.PI/2+(s-returnAt)/r
      return [entry+r*Math.sin(theta),(turn?front-r:back+r)+r*Math.cos(theta),-theta*180/Math.PI]
    }
    for(const x of [0,W-t])slab('Channel',x,x+t,0,H,f,D,rim)
    slab('Head rail',t,W-t,entry,H,D-t*.3,D)
    const turns=[]
    for(const start of [entry,returnAt])for(let j=0;j<=6;j++)turns.push(start+arc*j/6)
    for(let i=0;i<n;i++){
      const s=pitch*(i+.5),[y,z,a]=shape(s+initial*travel)
      const mark=start(),h=pitch*.42
      const slat=slab('Shutter slat',t+gap,W-t-gap,y-h,y+h,z-t*.22,z+t*.22,rim)
      slat.rotation.x=a*Math.PI/180
      if(!i)slab('Grip',t+gap,W-t-gap,y-h,y+h,z+t*.22,D)
      const times=[0,initial,1,...turns.map(d=>(d-s)/travel).filter(v=>v>0&&v<1&&Math.abs(v-initial)>1e-9)].sort((a,b)=>a-b)
      const path=times.map(t=>{
        const [yy,zz,aa]=shape(s+t*travel)
        return {t,delta:[0,(yy-y)*.001,(zz-z)*.001],angle:aa-a}
      })
      move(mark,{kind:'shutter',label:'卷帘',link:'shutter',pivot:pivot(0,y,z),axis:'x',initial,path})
    }
  }
  // Piecewise rounded-rectangle rings smoothly turn a horizontal rim into
  // a recessed bowl. Both the inner wall and underside are modelled.
  function basin(drop){
    const sector=8,n=sector*4,p=[],ix=[]
    const wx=W*.82,dz=D*.66,cz=D*.56,rad=Math.min(wx,dz)*.19
    const sections=[
      [wx*.65,dz*.71,H-drop,rad*.73,cz],[wx*.77,dz*.79,H-drop,rad*.83,cz],
      [wx*.91,dz*.91,H-drop*.82,rad*.96,cz],[wx*1.02,dz*1.02,H-t*1.22,rad,cz],
      [wx*1.05,dz*1.05,H-t,rad,cz],[W-5,D-5,H-t,6,D/2],
      [W,D,H-t+2,5,D/2],[W,D,H-2,5,D/2],[W-4,D-4,H,5,D/2],
      [wx*1.04,dz*1.04,H,rad,cz],[wx,dz,H,rad,cz],[wx*.98,dz*.98,H-5,rad,cz],
      [wx*.89,dz*.88,H-drop*.74,rad*.91,cz],[wx*.78,dz*.78,H-drop*.88,rad*.82,cz],
      [wx*.66,dz*.67,H-drop*.90,rad*.7,cz],[wx*.58,dz*.57,H-drop*.90,rad*.61,cz]]
    for(const [w,d,y,r,z] of sections)for(let i=0;i<n;i++){
      const q=Math.floor(i/sector),a=(q+i%sector/(sector-1))*Math.PI/2
      p.push(.001*((q===0||q===3?1:-1)*(w/2-r)+r*Math.cos(a)),.001*y,.001*(z-D/2+(q<2?1:-1)*(d/2-r)+r*Math.sin(a)))
    }
    const end=n*(sections.length-1)
    for(let offset=0;offset<end;offset+=n)for(let j=0;j<n;j++){
      const a=offset+j,b=offset+(j+1)%n
      ix.push(a,a+n,b+n,a,b+n,b)
    }
    for(const [off,y] of [[0,H-drop],[end,H-drop*.90]]){
      const k=p.length/3
      p.push(0,y*.001,(cz-D/2)*.001)
      for(let i=0;i<n;i++){
        const a=off+i,b=off+(i+1)%n
        if(off===0)ix.push(k,a,b)
        else ix.push(k,b,a)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(ix);geo.computeVertexNormals()
    add('Basin',geo,ceramic,W/2,0,D/2)
    const drain=Math.min(28,W*.05,D*.07)
    rod(W/2,H-drop*.90+1,cz,drain,2)
    rod(W/2,H-drop*.90+3,cz,drain*.72,2,'y',ceramic)
    rod(W/2,H-1,D*.107,drain*.64,2,'y',rim)
  }

  switch(id){
    case 'kitchen-base':
      frame();pair(0,H);shelf(H*.5);break
    case 'kitchen-drawers':
      frame();drawerStack(0,H,[.44,.32,.24]);break
    case 'kitchen-pullout':{
      frame();slab('Guide',t,W-t,0+t,2*t,t,D)
      const mark=start()
      slab('Slide',t*1.4,W-t*1.4,2*t,H*.11,t,D,rim)
      for(const x of [t*1.5,W-t*1.5])rod(x,H*.425,2*t,5,H*.63)
      for(const y of [H*.11,H*.43,H*.74]){
        slab('Pullout base',t*1.38,W-t*1.38,y,y+t*.7,t,D)
        for(const x of [t*1.5,W-t*1.5])for(const z of [2*t,D-t/2])rod(x,y+.06*H,z,3,H*.12)
        for(const z of [2*t,D-t/2])rod(W/2,y+.115*H,z,3,W-3*t,'x')
        for(const x of [t*1.5,W-t*1.5])rod(x,y+.115*H,(D+1.5*t)/2,3,D-2.5*t,'z')
      }
      pull(mark,'三层拉篮')
      break
    }
    case 'kitchen-recycling':{
      frame(0,H-t,{back:false,lid:false})
      basin(Math.min(205,H*.25))
      face(H*.74,H-t,0,W,'Sink fascia')
      // Two open containers ride on the same slide behind a low retaining bar.
      const bottom=H*.105,top=H*.62,wall=t*.36,z0=D*.21,z1=D*.90
      for(const x of [t,W-1.2*t])slab('Guide',x,x+.2*t,bottom-t,bottom+t,t,f,rim)
      const mark=start()
      slab('Slide',t*1.2,W-t*1.2,bottom-t,bottom,t,f,rim)
      face(H*.048,H*.195,0,W,'Pull front')
      for(const x of [W*.096,W*.526]){
        const x1=x+W*.378
        slab('Bin floor',x,x1,bottom,bottom+wall,z0,z1)
        for(const xx of [x,x1-wall])slab('Bin wall',xx,xx+wall,bottom+wall,top,z0,z1)
        for(const zz of [z0,z1-wall]){
          slab('Bin end',x+wall,x1-wall,bottom+wall,top,zz,zz+wall)
          slab('Rolled rim',x-wall/2,x1+wall/2,top,top+wall,zz-wall*.5,zz+wall*1.5,rim)
        }
        for(const xx of [x,x1-wall])slab('Rolled rim',xx-wall*.5,xx+wall*1.5,top,top+wall,z0+1.5*wall,z1-1.5*wall,rim)
      }
      pull(mark,'分类桶')
      break
    }
    case 'kitchen-worktop':{
      // Keep the slide within the installation envelope. The work surface
      // projects beyond the recessed drawer fronts, ready for a pull.
      const out=D*.135
      frame()
      let y=t
      for(const end of [.34,.62,.82]){
        drawer(y,H*end,t+gap/2,W-t-gap/2,D-out)
        y=H*end
      }
      const mark=start()
      slab('Slide-out worktop',t+gap,W-t-gap,H*.86,H*.86+t,D*.06,D,ceramic,3)
      slab('Pull',t+gap,W-t-gap,H*.86-t,H*.86,D-t,D,rim)
      pull(mark,'拉出工作台',D*.74)
      for(const x of [t,W-t-gap])slab('Runner',x,x+gap,H*.84,H*.86+t,D*.06,f,rim)
      break
    }
    case 'kitchen-baskets':{
      frame()
      for(const q of [.65,.80])drawer(H*q,H*(q+.13),t+gap/2,W-t-gap/2,D-t,rim,'内抽')
      const x0=t+gap,x1=W-t-gap,wire=Math.min(t*.14,2.2)
      for(const y of [H*.095,H*.369]){
        const mark=start()
        const z0=t*1.5,z1=D-wire,h=H*.185
        slab('Basket base',x0,x1,y,y+t*.5,z0,z1,rim)
        for(const x of [x0,x1])for(const yy of [y+t*.5,y+h])
          rod(x,yy,(z0+z1)/2,wire,z1-z0,'z')
        for(const z of [z0,z1]){
          for(const yy of [y+t*.5,y+h])rod(W/2,yy,z,wire,x1-x0,'x')
          const steps=Math.max(3,Math.round((x1-x0)/37))
          for(let i=0;i<=steps;i++)rod(x0+(x1-x0)*i/steps,y+h/2,z,wire,h)
        }
        pull(mark,'网篮')
      }
      break
    }
    case 'kitchen-sink':
    case 'utility-sink':
    case 'bath-doors':
    case 'bath-vanity':{
      const base=id==='utility-sink'?H*.125:0
      if(base)legs(base)
      frame(base,H-t,{back:false,lid:false})
      const drop=Math.min(id.startsWith('bath')?169:224,H*.30)
      basin(drop)
      if(id==='bath-vanity')drawerStack(base,H-t,[.49,.51])
      else if(id==='kitchen-sink'){
        pair(0,H*.7);face(H*.7,H-t,0,W,'Fixed fascia')
      }else pair(base,H-t)
      break
    }
    case 'kitchen-hob':{
      frame(0,H-t,{lid:false})
      const edge=W*.11,tab=D*.13
      slab('Rim',0,W,H-t,H,0,tab)
      slab('Rim',0,W,H-t,H,D-tab,D)
      for(const x of [0,W-edge])slab('Rim',x,x+edge,H-t,H,tab,D-tab)
      drawerStack(0,H-t,[.445,.355,.2]);break
    }
    case 'kitchen-oven':
      frame(0,H,{back:false});shelf(H*.21);drawer(0,H*.21)
      slab('Top rail',0,W,H-t,H,f,D)
      break
    case 'kitchen-corner':{
      // True L footprint. Two quarter-notched trays turn around the spindle.
      const x=.68*W,z=.68*D
      for(const y of [0,H-t]){
        slab('L plate',0,W,y,y+t,0,z)
        slab('Return',0,x,y,y+t,z,D)
      }
      slab('Back',0,W,t,H-t,0,t)
      slab('Back',0,t,t,H-t,t,D)
      slab('End',W-t,W,t,H-t,t,z)
      slab('End',t,x,t,H-t,D-t,D)
      const cx=x*.75,cz=z*.75,r=Math.min(W,D)*.425
      rod(cx,H/2,cz,Math.min(13,t),H-2*t)
      for(const y of [H*.18,H*.56]){
        const pts=[]
        for(const outer of [true,false])for(let j=0;j<=45;j++){
          const a=Math.PI/2+(Math.PI*1.5)*(outer?j:45-j)/45
          const rad=(outer?r:Math.min(13,t)+1)*.001
          pts.push(new T.Vector2(rad*Math.cos(a),-rad*Math.sin(a)))
        }
        const profile=new T.Shape(pts);profile.closePath()
        const g=new T.ExtrudeGeometry(profile,{depth:t*.001,bevelEnabled:false})
        g.deleteAttribute('uv');g.clearGroups()
        const pan=add('Rotating shelf',g,rim,cx,y,cz)
        pan.rotation.x=-Math.PI/2
        articulate(pan,{kind:'rotate',label:'转角托盘',pivot:pivot(cx,0,cz),axis:'y',angle:270})
      }
      break
    }
    case 'kitchen-blind':
      frame();face(0,H,0,W*.52,'Blind return')
      drawer(H*.78,H,W*.52,W)
      slab('Divider',W*.52-t,W*.52,t,H-t,t/2,f)
      for(const y of [H*.12,H*.45]){
        const mark=start()
        const dx=.56*W
        slab('Pull-out',dx,W-t-3,y,y+t,t,D,rim,4)
        slab('Lip',dx,W-t-3,y+t,y+t*2.5,D-7,D,rim)
        pull(mark,'转角拉盘')
      }
      break
    case 'kitchen-wall':
      frame();pair(0,H);shelf(H/3);shelf(H*2/3);break
    case 'kitchen-lift':{
      frame();shelf(H*.5)
      const s=Math.min(39,H*.082,W*.10)
      for(const y of [0,H/2]){
        const mark=start()
        const a=y+gap/2,b=y+H/2-gap/2
        slab('Stile',gap/2,s,a,b,D-t,D)
        slab('Stile',W-s,W-gap/2,a,b,D-t,D)
        for(const u of [a,b-s])slab('Rail',s,W-s,u,u+s,D-t,D)
        slab('Glazing',s,W-s,a+s,b-s,D-t*.6,D-t*.4,glass)
        move(mark,{kind:'lift',label:y?'上层翻门':'下层翻门',pivot:pivot(0,b,D),axis:'x',angle:-90})
      }
      break
    }
    case 'kitchen-corner-wall':{
      const x=W*.545,z=D*.545
      const pts=[[0,0],[W,0],[W,z],[x,D],[0,D]].map(([x,z])=>new T.Vector2(x*.001,-z*.001))
      const poly=new T.Shape(pts);poly.closePath()
      const geo=new T.ExtrudeGeometry(poly,{depth:t*.001,bevelEnabled:false})
      geo.deleteAttribute('uv');geo.clearGroups()
      for(const y of [0,H-t])add('Pentagonal shelf',geo,paint,0,y,0).rotation.x=-Math.PI/2
      const innerPts=[[t,t],[W-t,t],[W-t,z],[x,D-t],[t,D-t]].map(([a,b])=>new T.Vector2(a*.001,-b*.001))
      const inner=new T.ExtrudeGeometry(new T.Shape(innerPts),{depth:t*.001,bevelEnabled:false})
      inner.deleteAttribute('uv');inner.clearGroups()
      add('Corner divider',inner,paint,0,H*.5-t/2,0).rotation.x=-Math.PI/2
      slab('Back',0,W,t,H-t,0,t)
      slab('Back',0,t,t,H-t,t,D)
      slab('Side',W-t,W,t,H-t,t,z)
      slab('Side',t,x,t,H-t,D-t,D)
      break
    }
    case 'kitchen-vent':
      frame(0,H,{back:false,floor:false,lid:false})
      ventPanel(0);ventPanel(H-t);face(H*.19,H);ribs(0,H*.17,5,0,W);break
    case 'kitchen-pantry':
      frame();face(H*.34,H*.81);face(H*.81,H)
      drawerStack(0,H*.34,[.38,.34,.28])
      for(const y of [.34,.49,.64,.81])shelf(H*y)
      break
    case 'kitchen-appliances':
      frame(0,H,{back:false,floor:false,lid:false});ventPanel(0);ventPanel(H-t)
      drawerStack(0,H*.31-t/2,[.55,.45])
      for(const y of [.31,.59,.81])shelf(H*y,true)
      face(H*.81+t/2,H);break
    case 'kitchen-fridge':
    case 'utility-tower':{
      const h=H*.81
      frame(0,H,{back:false,floor:false,lid:false});ventPanel(H-t)
      shelf(h,true)
      if(id==='utility-tower')pair(h+t/2,H)
      else {face(h+H*.04,H);ribs(h+t/2,h+H*.04,3)}
      break
    }
    case 'kitchen-frame':
      posts();for(const y of [0,H*.5-t/2,H-t])tray(y);break
    case 'kitchen-shutter':
      frame();shutter()
      break
    case 'bath-washstand':{
      const drop=Math.min(162,H*.30)
      posts(H-t);tray(0);tray(H*.4)
      basin(drop);break
    }
    case 'bath-mirror':
      frame();shelf(H*.37);shelf(H*.69)
      for(const x of [0,W/2])face(H*.03,H*.97,x,x+W/2,'Mirror',mirror)
      for(const y of [0,H*.97])slab('Light strip',0,W,y,y+H*.03,D-t,D,ceramic)
      break
    case 'bath-linen':
      frame();face(0,H*.45-t/2);face(H*.64+t/2,H)
      shelf(H*.45,true);shelf(H*.64,true)
      break
    case 'utility-washer':{
      const h=H*.52
      frame(h,H)
      pair(h,H)
      shelf(H*.755)
      for(const x of [0,W-t])slab('Side support',x,x+t,0,h,0,f)
      slab('Rear rail',t,W-t,H*.39,H*.45,0,t)
      break
    }
    case 'utility-bridge':
      for(const x of [0,W-t])slab('Cheek',x,x+t,0,H-t,0,D)
      slab('Counter',0,W,H-t,H,0,D)
      slab('Stretcher',t,W-t,H*.81,H-t,0,t)
      break
    case 'utility-hamper':
      posts();tray(H-t);tray(H*.09)
      for(const x of [W*.055,W*.525]){
        const right=x+W*.42
        const mark=start(),a=D*.067,b=D*.93,wall=t*.45
        slab('Basket base',x,right,H*.13,H*.13+wall,a,b)
        for(const xx of [x,right-wall])slab('Basket side',xx,xx+wall,H*.13+wall,H*.75,a,b,paint,4)
        for(const z of [a,b-wall])slab('Basket end',x+wall,right-wall,H*.13+wall,H*.75,z,z+wall,paint,4)
        for(const z of [D*.06,D*.94-t])slab('Basket rim',x-3,right+3,H*.75,H*.78,z,z+t,rim,3)
        for(const xx of [x-3,right+3-t])slab('Basket rim',xx,xx+t,H*.75,H*.78,D*.06+t,D*.94-t,rim,3)
        slab('Finger pull',x+W*.13,right-W*.13,H*.69,H*.705,D*.93,D*.952,rim)
        pull(mark,'分拣篮',D*.76)
      }
      break
    case 'utility-drying':
      posts();tray(H-t);tray(H*.66)
      rod(W/2,H*.52,D*.5,Math.min(t,11),W,'x')
      for(const x of [post*.5,W-post*.5])rod(x,H*.59,D*.5,Math.min(t*.45,6,post*.45),H*.14)
      break
    case 'utility-outdoor':
      legs(H*.05);frame(H*.05,H)
      pair(H*.115,H*.94)
      ribs(H*.05,H*.11,5);ribs(H*.94,H,5)
      slab('Central partition',W*.55,W*.55+t,H*.05+t,H-t,t/2,f)
      for(const r of [.24,.46,.68,.85])slab('Tool shelf',t,W*.55,H*r,H*r+t,t/2,f)
      break
    case 'utility-rack':
    case 'utility-store':{
      posts()
      for(const r of id==='utility-store'?[0,.49,.74,1]:[0,.24,.49,.74,1])tray((H-t)*r)
      if(id==='utility-store'){
        for(const x of [post,W-post-t])slab('Chest side',x,x+t,t,(H-t)*.49,0,f)
        slab('Chest back',post+t,W-post-t,t,(H-t)*.49,0,t)
        for(let i=0;i<3;i++)drawer(t+(H*.49-1.49*t)*i/3,t+(H*.49-1.49*t)*(i+1)/3,post,W-post)
      }
      break
    }
  }
  group.updateMatrixWorld(true)
  return group
}
