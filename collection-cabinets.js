// Residential cabinetry. Authored in millimetres from left, floor, back.
import * as T from 'three'
import {articulate} from './kinematics.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const designs={
 高定:[
  ['arcade','玻璃廊桥衣墙','衣帽间',3220,2590,636],
  ['bridal','长礼服挑空柜','衣帽间',2060,2450,650],
  ['attire','坐凳通镜衣帽台','衣帽间',2680,2360,760],
  ['shoebox','斜层展鞋墙','衣帽间',2250,2290,420],
  ['port','门洞双塔书柜','书房',3120,2670,390],
  ['loft','带梯错层藏书阁','书房',3560,2820,840],
  ['window','长窗读书龛','客厅',3260,2320,710],
  ['slat','隔扇双面展墙','客厅',2630,2180,450],
  ['jewel','曲端珠宝陈列柜','衣帽间',1910,937,805],
  ['capsule','圆舷唱片长柜','客厅',2340,730,493],
  ['vault','卷门藏酒边柜','餐厅',1980,1080,570],
  ['wing','双翼端景高柜','玄关',1410,1720,468],
  ['float','偏轴悬托餐边柜','餐厅',2620,865,530],
  ['plinth','双层弧边茶器柜','餐厅',1860,1360,468],
  ['hearth','上揭锅具壁厨','厨房',3120,2330,805],
  ['brewer','烘焙咖啡壁台','厨房',2640,2260,742],
  ['scullery','净洗暗架工作墙','厨房',2860,2210,775],
  ['wine','多温区立式酒窖','餐厅',2380,2480,650],
  ['twins','双圆盆镜塔柜','卫浴',2490,2020,565],
  ['basin','端头错台盥洗柜','卫浴',1760,1980,550],
  ['spa','浴椅浴巾一体墙','卫浴',2270,2180,577],
  ['vanish','悬台双层壁镜柜','卫浴',1580,1520,525,415]
 ],
 中定:[
  ['arrival','穿衣镜与玄关挂柜','玄关',1630,2300,425],
  ['hatch','通透端景鞋柜','玄关',1370,2140,380],
  ['foyer','回家换鞋寄物墙','玄关',2200,2310,482],
  ['wrap','侧挂长短双衣柜','衣帽间',1250,2180,609],
  ['linen','被服与窄抽塔柜','衣帽间',1190,2290,583],
  ['pairs','旋转鞋架高柜','衣帽间',970,2220,544],
  ['track','多轨移门书柜','书房',2090,1910,395],
  ['double','双人分区学习柜','书房',2750,1950,610],
  ['mail','卷宗与信件分拣柜','书房',1430,1410,379],
  ['piano','琴谱与键盘收纳台','书房',1730,1580,514],
  ['cinema','幕布投影收纳墙','客厅',3180,2220,438],
  ['radio','黑胶试听边柜','客厅',1480,1060,485],
  ['porcelain','瓷碟挂杯柜','餐厅',1590,1890,443],
  ['caddy','早餐与杯具餐柜','餐厅',1660,1720,485],
  ['silo','拉出干货仓柜','厨房',915,2190,857],
  ['column','嵌入双机饮水柜','厨房',1380,2310,628],
  ['prep','备菜切配柜','厨房',1540,1620,635],
  ['wash','洗衣池叠机组合','家政',1870,2320,694],
  ['press','熨衣抽板收纳柜','家政',1390,2020,845],
  ['robot','清洁基站工具柜','家政',1240,2140,583],
  ['chalk','黑板玩具储藏墙','儿童房',1970,1650,415],
  ['nest','绘本阶梯与坐榻','儿童房',1830,1340,541]
 ],
 基础:[
  ['pegs','钥匙挂钩搁架','玄关',950,905,300,1040],
  ['boots','雨伞与长靴架','玄关',779,885,344],
  ['deck','悬层书写台','书房',960,987,493,650],
  ['paper','制图纸张平抽柜','书房',950,692,560],
  ['tape','磁带与光碟架','客厅',858,1020,175,480],
  ['spin','唱片推车','客厅',786,726,446],
  ['screen','层架透景花箱柜','客厅',1260,1420,394],
  ['bottles','斜格酒瓶陈列架','餐厅',755,961,397],
  ['cart','双层茶水车','餐厅',835,810,455],
  ['jars','侧开调料拉篮柜','厨房',355,800,802],
  ['pots','锅盖分槽地柜','厨房',800,806,580],
  ['grain','米面双桶抽柜','厨房',680,809,683],
  ['rack','吊挂沥水架柜','厨房',900,713,308,1390],
  ['panels','裤装夹杆柜','衣帽间',745,945,547],
  ['ties','配饰分格敞口柜','衣帽间',875,950,538],
  ['folds','亚麻叠衣框架','衣帽间',808,1675,405],
  ['cubes','活动收纳筐架','儿童房',887,765,390],
  ['stories','正面绘本展架','儿童房',813,895,315],
  ['soap','洗护用品窄架','卫浴',580,1280,268,325],
  ['rail','毛巾扶手卷纸柜','卫浴',747,855,346],
  ['sort','晾晒分色篮架','家政',1020,1630,474],
  ['tools','家用工具挂板柜','家政',923,1460,440]
 ]
}
export const units=Object.entries(designs).flatMap(([tier,list])=>list.map(([key,name,category,width,height,depth,base=0])=>({
  id:'line-'+key,name,category,tier,width,height,depth,base,collection:'cabinets'
})))

export function createUnit(id,width,height,depth,opts={}){
 const spec=units.find(u=>u.id===id)
 if(!spec)throw RangeError('Unknown cabinet '+id)
 const {width:W,height:H,depth:D}={width:width??spec.width,height:height??spec.height,depth:depth??spec.depth}
 const min=Math.min, max=Math.max,pi=Math.PI
 const g=new T.Group(),cache=new Map(),k=id.slice(5)
 const white=new T.MeshStandardMaterial({color:0xf2f1ed,roughness:.86})
 const trim=new T.MeshStandardMaterial({color:0xe7e6e1,roughness:.62})
 const glass=new T.MeshStandardMaterial({color:0xe2ebed,transparent:true,opacity:.26,depthWrite:false,roughness:.2})
 const V=(x,y,z)=>new T.Vector3((x-W/2)*.001,y*.001,(z-D/2)*.001)
 function add(shape,x,y,z,m=white){
   const o=new T.Mesh(shape,m)
   o.position.copy(V(x,y,z));g.add(o)
   return o
 }
 function part(key,f){
   if(!cache.has(key)){
     const geo=f()
     geo.clearGroups();geo.deleteAttribute('uv');cache.set(key,geo)
   }
   return cache.get(key)
 }
 function p(x,y,z,w,h,d,r=1.65,m=white){
   if(!(min(w,h,d)>0))throw RangeError([id,'invalid board',w,h,d].join('/'))
   const shape=part([w,h,d,r].join('/'),()=>r?new RoundedBoxGeometry(w*.001,h*.001,d*.001,1,min(r,w*.47,h*.47,d*.47)*.001):new T.BoxGeometry(w*.001,h*.001,d*.001))
   return add(shape,x+w/2,y+h/2,z+d/2,m)
 }
 function stick(x,y,z,a,b,c,r=7,m=trim){
   const s=V(x,y,z),t=V(a,b,c),l=t.distanceTo(s)
   const shape=part(['rod',r,l].join('/'),()=>new T.CylinderGeometry(r*.001,r*.001,l,12))
   const o=add(shape,(x+a)/2,(y+b)/2,(z+c)/2,m)
   o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),t.sub(s).normalize())
   return o
 }
 function turn(x,y,z,shape,m=white,n=24){
   return add(part('turn/'+shape.join('/')+'/'+n,()=>new T.LatheGeometry(shape.map(([r,h])=>new T.Vector2(r*.001,h*.001)),n)),x,y,z,m)
 }
 function disk(x,y,z,r,d,m=white,n=40){
   const o=add(part(['disk',r,d,n].join('/'),()=>new T.CylinderGeometry(r*.001,r*.001,d*.001,n)),x,y,z,m)
   o.rotation.x=pi/2
   return o
 }
 // Extruded stadium profile. Caps have independent normals to retain a sharp light line.
 function capsule(x,y,z,w,h,d,r=min(w,d)*.48,m=white,cap=0){
   const shape=part(['ell',w,h,d,r,cap].join('/'),()=>{
     const path=new T.Shape()
     const a=w*.0005,b=d*.0005,q=r*.001
     const left=cap>0?0:q,right=cap<0?0:q
     path.moveTo(-a+left,-b);path.lineTo(a-right,-b)
     if(right)path.absarc(a-q,-b+q,q,-pi/2,0)
     path.lineTo(a,b-right)
     if(right)path.absarc(a-q,b-q,q,0,pi/2)
     path.lineTo(-a+left,b)
     if(left)path.absarc(-a+q,b-q,q,pi/2,pi)
     path.lineTo(-a,-b+left)
     if(left)path.absarc(-a+q,-b+q,q,pi,pi*1.5)
     path.closePath()
     const mesh=new T.ExtrudeGeometry(path,{bevelEnabled:false,curveSegments:8,depth:h*.001})
     mesh.rotateX(-pi/2)
     const pos=mesh.attributes.position,n=mesh.attributes.normal
     for(let i=0;i<n.count;i++){
       if(Math.abs(n.getY(i))>.9)continue
       const dx=pos.getX(i),dz=pos.getZ(i)
       if(cap && Math.abs(n.getX(i))>.99999 && n.getX(i)*cap<0)continue
       const rx=dx-max(-a+left,min(dx,a-right)),rz=dz-max(-b+q,min(dz,b-q)),l=Math.hypot(rx,rz)
       if(l>1e-10)n.setXYZ(i,rx/l,0,rz/l)
     }
     return mesh
   })
   return add(shape,x+w/2,y,z+d/2,m)
 }
 function grid(n,x,w,f){for(let i=0;i<n;i++)f(x+i*w/n,w/n,i)}
 function body(x,y,z,w,h,d,n=0,t=18,back=true){
   p(x,y,z,t,h,d);p(x+w-t,y,z,t,h,d)
   if(back)p(x+t,y+t,z,w-2*t,h-2*t,10,.85)
   p(x+t,y,z,w-2*t,t,d);p(x+t,y+h-t,z,w-2*t,t,d)
   for(let i=1;i<=n;i++)p(x+t,y+i*(h-t)/(n+1),z+12,w-2*t,t,d-21)
 }
 function panel(x,y,w,h,f=D,mode='flush',right=false){
   const box=(a,b,c,d,e=15,m=white)=>p(x+a,y+b,f-e,c,d,e,1.55,m)
   if(mode==='frame'||mode==='glass'){
     const t=mode==='glass'?18:min(46,w*.1,h*.1)
     box(0,0,t,h);box(w-t,0,t,h)
     box(t,0,w-2*t,t);box(t,h-t,w-2*t,t)
     p(x+t,y+t,f-13,w-2*t,h-2*t,7,1,mode==='glass'?glass:white)
   }else if(mode==='rib'){
     p(x,y,f-16,w,h,10)
     grid(max(5,Math.round(w/44)),x,w,(a,b)=>p(a+4,y,f-6,b-8,h,6,2))
   }else if(mode==='lip'){
     box(0,0,w,h-18);box(0,h-18,w,18,8)
   }else if(mode==='knob'){
     p(x,y,f-32,w,h,16)
     disk(x+w/2,y+h*.65,f-8,min(w,h,132)*.095,16,trim,16)
   }else if(mode==='bar'){
     p(x,y,f-40,w,h,16)
     const hh=min(365,h*.36),hx=x+w*(right?.17:.83)
     for(const sign of [-1,1])p(hx-4,y+(h+sign*hh)*.5-4,f-24,8,8,16,1,trim)
     p(hx-4,y+(h-hh)/2-20,f-8,8,hh+40,8,2,trim)
   }else box(0,0,w,h)
 }
 // All geometry made between mark() and move() belongs to a single rigid
 // part. Panels, pulls, glazing, tray walls and their contents stay together.
 const mark=()=>g.children.length
 const move=(at,opts)=>articulate(g.children.slice(at),opts)
 const pivot=(x,y,z)=>V(x,y,z).toArray()
 function pull(at,length,label='抽屉',extra={}){
   return move(at,{kind:'drawer',label,delta:[0,0,length*.001],...extra})
 }
 function swing(at,x,w,f,right,label='柜门',extra={}){
   return move(at,{kind:'hinge',label,pivot:pivot(right?x+w:x,0,f),axis:'y',angle:right?90:-90,...extra})
 }
 function glazed(x,y,w,h,f,right,extra){
   const at=mark()
   panel(x,y,w,h,f,'glass')
   return swing(at,x,w,f,right,'玻璃门',extra)
 }
 function drawer(x,y,z,w,h,d){
   // Recess behind the front by the side clearance, including room for runners.
   const t=min(11,h*.15,w*.12,d*.08)
   p(x,y,z,w,t,d)
   p(x,y+t,z,w,h-t,t)
   for(const a of [x,x+w-t])p(a,y+t,z+t,t,h-t,d-t)
 }
 function banks(x,y,z,w,h,d,n=2,rows=1,mode='flush',options={}){
   const inset=mode==='bar'?40:mode==='knob'?32:16
   const type=options.type??(['lip','knob'].includes(mode)?'drawer':'hinge')
   const inside=d-inset-1
   body(x,y,z,w,h,inside)
   // Vertical partitions sit behind the leaf joints. They also provide
   // support for pairs of runners and small intermediate shelves.
   for(let i=1;i<n;i++)p(x+i*w/n-8,y+18,z+12,16,h-36,inside-18)
   if(type==='hinge') {
     const levels=rows*Math.max(1,Math.round(h/rows/440))
     for(let i=1;i<levels;i++)grid(n,x,w,(a,b,col)=>{
       const left=col?8:18,right=col===n-1?18:8
       p(a+left,y+i*h/levels-8,z+11,b-left-right,16,inside-21)
     })
   }
   grid(n,x,w,(a,b,col)=>grid(rows,y,h,(c,e,row)=>{
     const right=n===1?a+b/2>W/2:col%2===1
     const at=mark(),f=z+d
     panel(a+1.8,c+1.8,b-3.6,e-3.6,f,mode,right)
     options.finish?.(a,c,b,e,f,col,row)
     if(type==='drawer'){
       const depth=inside-28
       drawer(a+24,c+22,z+28,b-48,min((e-42)*.84,246),depth)
       pull(at,depth*.82,options.label||'抽屉',options.requires?{requires:options.requires}:{})
     }else if(type==='lift'){
       move(at,{kind:'lift',label:'上翻门',pivot:pivot(a,c+e-2,f),axis:'x',angle:-87})
     }else{
       swing(at,a+1.8,b-3.6,f-inset+16+(options.facing||0),right,options.label||'柜门')
     }
   }))
 }
 function caseGlass(x,y,z,w,h,d,n=3,cols=2){
   body(x,y,z,w,h,d-16,n)
   grid(cols,x,w,(a,b,i)=>glazed(a+1.6,y+2,b-3.2,h-4,z+d,cols===1?a+b/2>W/2:i%2===1))
 }
 function feet(x,y,z,w,h,d,s=24){
   for(const i of [x,x+w-s])for(const j of [z,z+d-s])p(i,y,j,s,h,s,3,trim)
 }
 function books(x,y,z,w,h,d,n=6){
   const a=min(w/n,48,h*.16)
   grid(n,x,a*n,(q,b,i)=>p(q+1.5,y,z+3*(i%3),b-3,min(h*(.72+.065*((i*7)%5)),310),min(d-8,164),1.45))
 }
 function stack(x,y,z,w,h,d,n=3){
   grid(n,y,h,(q,b,i)=>p(x+w*.03*(i%2),q,z+d*.04*(i%3),w*.96,b-1,d*.9,min(13,b*.12)))
 }
 function display(x,y,z,w,h,d,style=0){
   if(opts.dress===false)return
   const a=min(h/258,w/340,d/226,1.45),cx=x+w/2,cz=z+d*.53
   const vessels=[
    [[0,0],[45,0],[62,7],[71,82],[67,126],[47,159],[24,173],[22,217],[16,217],[16,177],[0,163]],
    [[0,0],[41,0],[47,9],[90,26],[115,50],[118,59],[114,60],[84,30],[40,17],[0,17]],
    [[0,0],[54,0],[76,32],[70,83],[53,115],[52,137],[46,137],[43,117],[0,95]],
    [[0,0],[35,0],[41,16],[37,83],[31,106],[17,115],[16,168],[11,168],[11,115],[0,108]]
   ]
   function vase(offset,j,s=1,raise=0){
     turn(cx+offset*a,y+raise*a,cz,vessels[j].map(([r,h])=>[r*a*s,h*a*s]))
   }
   if(style%6===0){vase(-58,0);vase(78,2,.72)}
   if(style%6===1)books(cx-121*a,y,cz-76*a,242*a,212*a,144*a,7)
   if(style%6===2){stack(cx-125*a,y,cz-80*a,250*a,68*a,158*a);vase(14,1,.81,68)}
   if(style%6===3){vase(-89,3,.8);vase(0,3,1.25);vase(94,3)}
   if(style%6===4){
     p(cx-78*a,y,cz-67*a,156*a,25*a,134*a,3)
     const mesh=part('ring'+a,()=>new T.TorusGeometry(.08*a,.019*a,8,32))
     add(mesh,cx,y+124*a,cz)
   }
   if(style%6===5)vase(0,1,min(1.2,d/(260*a)))
 }
 function wash(x,y,z,w,h,d){
   const r=min(w*.285,d*.34,h*.48)
   turn(x+w/2,y,z+d*.56,[[0,0],[r*.64,0],[r*.78,8],[r*.98,r*.5],[r,r*.68],[r*.94,r*.68],[r*.88,r*.5],[r*.66,20],[0,20]],white,36)
   const bx=x+w/2,bz=z+d*.12
   stick(bx,y,bz,bx,y+1.32*r,bz,13)
   stick(bx,y+1.32*r,bz,bx,y+1.32*r,bz+d*.31,9)
   stick(bx,y+1.32*r,bz+d*.31,bx,y+1.18*r,bz+d*.31,8)
 }
 function coat(x,y,z,w,h,d,n=4){
   const bar=y+h-33
   stick(x,bar,z+d*.5,x+w,bar,z+d*.5,12)
   grid(n,x+w*.11,w*.68,(a,b,i)=>{
     const q=a+b/2,dy=bar-127,span=min(d*.39,201)
     stick(q,bar,z+d*.5,q,bar-50,z+d*.5,4)
     for(const sign of [-1,1])stick(q,bar-49,z+d*.5,q,dy,z+d*.5+span*sign,7)
     stick(q,dy,z+d*.5-span,q,dy,z+d*.5+span,6)
     if(i===0||i===n-1)return
     const dh=(h-190)*(.71+.11*(i%3))
     // The shoulder follows the hanger rather than extruding a rectangular block.
     const width=min(57,b*.59),s=span*.926
     const form=part(['coat',dh,s,width].join('/'),()=>{
       const path=new T.Shape()
       const contour=[[-s*.86,-dh],[-s*.80,-dh*.29],[-s*.94,-dh*.50],[-s*1.09,-dh*.45],[-s,2],[-s*.18,63],[-s*.14,75],[s*.14,75],[s*.18,63],[s,2],[s*1.09,-dh*.45],[s*.94,-dh*.50],[s*.80,-dh*.29],[s*.86,-dh]]
       for(const [j,[a,e]] of contour.entries())path[j?'lineTo':'moveTo'](a*.001,e*.001)
       path.closePath()
       const geo=new T.ExtrudeGeometry(path,{depth:width*.001,bevelThickness:.003,bevelSize:.003,bevelSegments:1})
       geo.rotateY(pi/2)
       return geo
     })
     add(form,q-width/2,dy,z+d*.5)
   })
 }
 function oven(x,y,w,h,d){
   const aperture=h*.76
   body(x+2,y+2,0,w-4,aperture-2,d-47)
   p(x+2,y+aperture,0,w-4,h-aperture-2,d-45,3,trim)
   for(const b of [.15,.85])disk(x+w*b,y+h*.87,d-34,25,22,white,24)
   const at=mark()
   panel(x+4,y+4,w-8,aperture-6,d-30,'glass')
   for(const q of [42,w-58])p(x+q,y+aperture-40,d-30,16,16,17,2,trim)
   p(x+42,y+aperture-40,d-14,w-84,16,14,4)
   const link='oven-'+Math.round(y)
   move(at,{kind:'fold',label:'烤箱门',axis:'x',pivot:pivot(x,y+4,d-30),angle:88,link})
   const tray=mark()
   const rack=d*.83
   p(x+30,y+aperture*.41,d-56-rack,w-60,13,rack,3,trim)
   pull(tray,rack*.58,'烤盘',{kind:'pull',requires:link})
 }
 function coffee(x,y,z,w,h,d){
   const dx=min(w,400),dy=min(h,435),dz=min(d,372)
   p(x,y,z,dx,dy,dz*.66,6)
   p(x,y,z+dz*.66,dx,dy*.09,dz*.34,5)
   p(x,y+dy*.65,z+dz*.66,dx,dy*.35,dz*.34,4)
   p(x+dx*.36,y+dy*.55,z+dz*.74,dx*.28,dy*.1,dz*.16,2,trim)
   for(const i of [.29,.71]){
     disk(x+dx*i,y+dy*.82,z+dz+4,dy*.045,8,trim,20)
     turn(x+dx*i,y+dy*.09,z+dz*.818,[[0,0],[23,0],[34,34],[36,54],[32,54],[29,33],[17,6],[0,6]])
   }
 }
 function bin(x,y,z,w,h,d,free=true){
   const at=mark()
   const t=min(12,w*.1,h*.1,d*.1)
   p(x,y,z,w,t,d,2)
   p(x,y+t,z,w,h-t,t,2)
   for(const a of [x,x+w-t])p(a,y+t,z+t,t,h-t,d-2*t,2)
   p(x,y+t,z+d-t,w,h*.65-t,t,2)
   for(const a of [x,x+w*.64])p(a,y+h*.65,z+d-t,w*.36,h*.35,t,2)
   p(x+w*.36,y+h*.86,z+d-t,w*.28,h*.14,t,2)
   if(free)pull(at,d*.77,'收纳筐',{kind:'pull'})
 }
 function rails(x,y,z,w,h,d,n,back=true){
   feet(x,y,z,w,h,d,16)
   grid(n+1,0,1,(_,unused,i)=>p(x+16,y+10+i*(h-26)/n,z,w-32,16,d))
   if(back){
     stick(x+18,y+31,z+6,x+w-18,y+h-33,z+6,4)
     stick(x+w-18,y+31,z+14,x+18,y+h-33,z+14,4)
   }
 }
 function caster(x,z,r,d){
   const wheel=disk(x,r,z,r,d,trim,24)
   articulate(wheel,{kind:'rotate',link:'casters',label:'万向脚轮',axis:'y',pivot:pivot(x,0,z),angle:90})
 }
 function turntable(x,y,z,w,h,d){
   const a=min(w/477,h/142,d/367)
   p(x,y,z,461*a,45*a,368*a,10)
   turn(x+178*a,y+45*a,z+184*a,[[0,0],[154*a,0],[154*a,14*a],[148*a,17*a],[0,17*a]],trim,48)
   turn(x+178*a,y+62*a,z+184*a,[[0,0],[49*a,0],[49*a,3*a],[0,3*a]],white,32)
   stick(x+409*a,y+45*a,z+62*a,x+409*a,y+91*a,z+62*a,18*a)
   const at=mark()
   stick(x+409*a,y+91*a,z+62*a,x+337*a,y+91*a,z+293*a,5*a)
   stick(x+337*a,y+91*a,z+293*a,x+295*a,y+91*a,z+321*a,6*a)
   p(x+274*a,y+66*a,z+305*a,35*a,30*a,29*a,2)
   move(at,{kind:'rotate',label:'唱臂',axis:'y',pivot:pivot(x+409*a,y,z+62*a),angle:-20})
 }
 function bottle(x,y,z,r,h){
   turn(x,y,z,[[0,0],[r*.83,0],[r,6],[r,h*.62],[r*.97,h*.68],[r*.82,h*.75],[r*.36,h*.81],[r*.36,h*.96],[r*.42,h*.96],[r*.42,h],[0,h]],trim,16)
 }
 const t=18
 // Full architectural installations.
 switch(k){
 case 'arcade':case 'bridal':case 'attire':case 'shoebox':{
   const a=min(105,H*.05),b=k==='attire'?D*.66:D,h=H-a
   p(32,0,19,W-64,a,b-57)
   if(k==='arcade'){
     grid(5,0,W,(x,w,i)=>{
       body(x,a,0,w,h,b-22)
       p(x+t,H*.83,10,w-36,t,D-42)
       if(i===2){
         banks(x+t,a+t,11,w-36,h*.30,D-42,1,4,'lip')
         coat(x+t,a+h*.32,16,w-36,H*.83-a-h*.32,D-44,5)
       }else{
         if(i===0||i===4)coat(x+t,a+32,11,w-36,H*.83-a-32,b-40,5)
         else{
           for(let j=1;j<5;j++)p(x+t,a+j*(H*.83-a)/5,11,w-36,17,b-51)
           for(const j of [0,1,3])stack(x+w*.2,a+j*(H*.83-a)/5+t,b*.17,w*.6,h*.094,b*.58)
         }
         glazed(x+2,a+2,w-4,h-4,D,i===1||i===4)
       }
     })
   }else if(k==='bridal'){
     const w=W*.56
     banks(0,a,0,W-w,h,D,2,1,'bar')
     body(W-w,a,0,w,h,D-26)
     coat(W-w+t,a+27,12,w-36,h-74,D-52,7)
     grid(2,W-w,w,(x,e,i)=>glazed(x+2,a+2,e-4,h-4,D,!!i))
   }else if(k==='attire'){
     const w=W*.29
     for(const x of [0,W-w]){
       body(x,a,0,w,h,b,4)
       for(let i=0;i<5;i++)if(i%2||x)display(x+t,a+t+i*(h-t)/5,16,w-36,h/5-28,b-40,i+(x?1:0))
     }
     p(w,a,0,W-2*w,h,28,2,trim)
     p(w+41,a+25,28,W-2*w-82,h-68,17,4,glass)
     banks(w,a,b*.19,W-2*w,h*.12,D-b*.19,2,1,'lip')
     p(w,a+h*.12,b*.19,W-2*w,h*.052,D-b*.19,31)
   }else{
     grid(3,0,W,(x,w,i)=>{
       const ht=h*(i===1?.32:.18)
       banks(x,a,0,w,ht,D,1,i===1?3:2,'lip')
       body(x,a+ht,0,w,h-ht,D-24)
       grid(i===1?5:7,a+ht+22,h-ht-55,(y,step)=>{
         p(x+t,y+step*.14,D*.09,w-36,17,D*.79).rotation.x=.18
         p(x+t,y+step*.14-D*.07,D*.88,w-36,34,10)
       })
       glazed(x+2,a+ht+2,w-4,h-ht-4,D,i===2)
     })
   }
   break
 }
 case 'port':case 'loft':case 'window':case 'slat':{
   const width=W*(k==='window'?.222:k==='port'?.309:.25)
   if(k==='port'||k==='window'){
     for(const x of [0,W-width]){
       const d=k==='window'?D*.72:D
       banks(x,0,0,width,H*.285,d,2,1,x?'frame':'lip',{type:'hinge'})
       body(x,H*.285,0,width,H*.715,d,4)
       for(const i of [0,1,3,4])display(x+t,H*.285+t+i*(H*.715-t)/5,17,width-36,H*.143-30,d-38,i+(x?1:0))
     }
     if(k==='window'){
       const a=H*.156
       banks(width,0,0,W-width*2,a,D,3,1,'lip')
       p(width,a,0,W-width*2,H*.04,D,29)
       p(width,H-34,0,W-width*2,34,D*.72)
       for(let j=0;j<2;j++)p(width+19+j*(W-2*width-38)/2,a+H*.04,14,(W-2*width-44)/2,H*.14,D*.17,26)
     }else{
       body(width,H*.814,0,W-2*width,H*.186,D,0,t,false)
       for(const i of [1,2])p(width+i*(W-2*width)/3-9,H*.814+t,0,t,H*.186-36,D)
     }
   }else if(k==='loft'){
     grid(4,0,W,(x,w,i)=>{
       body(x,0,0,w,H,D*.50,6,22)
       for(let j=0;j<7;j++)if((i+j)%3!==1)display(x+26,22+j*(H-22)/7,16,w-52,H/7-42,D*.5-42,(j*3+i)%6)
     })
     stick(12,H*.86,D*.535,W-12,H*.86,D*.535,17)
     for(const x of [38,W*.5,W-38])stick(x,H*.86,D*.5,x,H*.86,D*.535,11)
     const at=mark(),a=W*.67,b=min(W*.155,516),h=H*.859
     for(const x of [a,a+b])stick(x,18,D-18,x,h,D*.535,18)
     p(a-20,0,D-39,b+40,30,39,4)
     for(let j=1;j<=8;j++)p(a,18+j*(h-18)/9,D-18-j*(D*.465-18)/9-56,b,22,101,2)
     move(at,{kind:'slide',label:'滑轨书梯',delta:[(.05*W-a)*.001,0,0]})
   }else{
     p(0,0,0,W,42,D);p(0,H-42,0,W,42,D)
     for(const x of [0,W*.7])grid(11,x,W*.30,(a,b)=>{
       const blade=p(a+7,42,D*.055,b-14,H-84,D*.34,4)
       const right=x>0
       articulate(blade,{kind:'rotate',label:right?'右隔扇':'左隔扇',link:right?'slat-r':'slat-l',
         axis:'y',pivot:pivot(a+b/2,0,D*.225),angle:right?22:-22})
     })
     for(let i=0;i<4;i++){
       const x=i%2?0:W*.21,w=W*.79,y=H*(.14+i*.214)
       p(x,y,D*.42,w,26,D*.58)
       p(i%2?W*.10:W*.896,i===0?42:y-H*.214+26,D*.42,21,i===0?y-42:H*.214-26,D*.58)
       display(W*(i%2?.27:.55),y+26,D*.45,W*.2,H*.19,D*.52,i)
     }
     p(W*.5,42,0,22,H-84,D*.41)
   }
   break
 }
 case 'jewel':case 'capsule':case 'vault':case 'wing':case 'float':case 'plinth':{
   const h=k==='jewel'?H*.75:k==='plinth'?H*.53:k==='capsule'?H*.77:H
   const base=k==='float'?h*.36:h*.16
   const r=min(D*.46,W*.19)
   if(k==='float'){
     capsule(W*.12,0,0,W*.23,base,D)
     capsule(W*.70,0,D*.1,W*.13,base,D*.8)
   }else if(k==='wing'||k==='capsule')feet(r*.72,0,D*.18,W-r*1.44,base,D*.64,34)
   else capsule(51,0,34,W-102,base,D-69)
   capsule(0,base,0,W,28,D,r)
   capsule(0,h-28,0,W,28,D,r)
   const a=base+28,e=h-a-28,inner=W-r*2
   capsule(5,a,6,r+11,e,D-12,r-7,white,-1)
   capsule(W-r-16,a,6,r+11,e,D-12,r-7,white,1)
   const x=r+16,w=inner-32
   if(k==='vault'||k==='wing'){
     // The open pose parks the rigid slats along a U-shaped pocket. Each
     // follows the same track at a pitch offset, including the return bend on
     // wide, shallow cabinets. Straight runs need only two keyframes.
     const half=w/2,park=w*(k==='vault'?.27:.12),travel=half-park
     const n=Math.ceil(half/min(41,max(21,park/8))),pitch=half/n
     const radius=min(72,D*.20,park*.60),arc=pi*radius/2
     const start=13+radius,side=D-30-2*radius,corner=start-arc-side
     const rear=pitch/2-travel<corner+10?radius+31:12
     body(x+32,a,rear,w-64,e,D-rear-94,2)
     for(const j of [0,1,2])display(x+park,a+18+j*(e-18)/3,rear+12,w-2*park,e/3-32,D-rear-116,j*2)
     const knots=[]
     for(const bend of [start,corner])for(let i=0;i<=10;i++)knots.push(bend-i*arc/10)
     function track(u){
       if(u>=start)return [u,D-14,0]
       if(u>start-arc){
         const theta=(start-u)/radius
         return [start-radius*Math.sin(theta),D-14-radius*(1-Math.cos(theta)),theta]
       }
       if(u>=corner)return [13,16+radius+u-corner,pi/2]
       if(u>corner-arc){
         const theta=(corner-u)/radius
         return [start-radius*Math.cos(theta),16+radius*(1-Math.sin(theta)),pi/2+theta]
       }
       return [start+corner-arc-u,16,pi]
     }
     for(const dir of [1,-1])for(let i=n-1;i>=0;i--){
       const begin=(i+.5)*pitch,end=begin-travel
       const [u,z,theta]=track(end),cx=(dir>0?x:W-x)+dir*u
       const slat=p(cx-pitch/2+1.6,a+1.5,z-4,pitch-3.2,e-3,8,2)
       slat.rotation.y=-dir*theta
       const samples=[begin,...knots.filter(q=>q<begin&&q>end),end]
       const path=samples.map(q=>{
         const [a,b,r]=track(q)
         return {t:(begin-q)/travel,delta:[dir*(a-u)*.001,0,(b-z)*.001],angle:dir*(theta-r)*180/pi}
       })
       path.at(-1).t=1
       articulate(slat,{kind:'slide',label:dir>0?'左卷门':'右卷门',link:'tambour'+dir,
         axis:'y',pivot:pivot(cx,0,z),path,initial:1})
     }
   }else if(k==='float'){
     banks(x,a,0,w*.59,e,D-5,3,1,'flush')
     body(x+w*.59,a,0,w*.41,e,D-7)
     display(x+w*.59+18,a+18,22,w*.41-36,e-41,D-46,4)
   }else{
     banks(x,a,0,w,e,D-6,3,k==='jewel'?2:1,k==='capsule'?'rib':'lip')
   }
   if(k==='jewel'){
     const hw=H-h-16
     for(const xx of [r,W-r])p(xx-7,h,23,14,hw,D-46,1,glass)
     p(r,h,16,inner,hw,8,1,glass)
     capsule(r-16,H-16,8,inner+32,16,D-16,46,glass)
     grid(3,r+16,inner-32,(a,b)=>{
       const at=mark()
       p(a+1.8,h+2,D-25,b-3.6,hw-4,8,1,glass)
       p(a+11,h,D*.87,b-22,12,D*.13-25)
       bin(a+11,h,D*.12,b-22,hw*.43,D*.75,false)
       for(let j=1;j<=3;j++)p(a+11+j*(b-22)/4,h+12,D*.12+12,5,hw*.43-14,D*.75-24)
       pull(at,D*.74,'珠宝抽盘')
     })
   }
   if(k==='capsule'){
     const x=W*.70,w=W*.20
     turntable(W*.15,h,10,W*.4,H-h,D-16)
     p(x,h,21,w,H-h,D-42,11)
     for(const a of [.29,.71])disk(x+w*a,h+(H-h)*.5,D-18,min(w*.176,(H-h)*.32),6,trim)
   }
   if(k==='plinth'){
     const u=H-h-25
     for(const x of [W*.14,W*.86])p(x-14,h,D*.1,28,u,D*.51)
     capsule(W*.08,H-25,D*.05,W*.84,25,D*.62)
     for(let i=0;i<3;i++)display(W*(.19+i*.21),h,D*.21,W*.2,u*.82,D*.53,i+1)
   }
   break
 }
 case 'hearth':case 'brewer':case 'scullery':{
   const top=H*.385
   const u=k==='hearth'?H*.25:H*.31
   const side=k==='brewer'?W*.29:0,w=W-side
   banks(0,0,0,w,top-31,D-21,k==='hearth'?5:3,2,'lip')
   p(0,top-31,0,w,31,D,3)
   p(0,top,0,w,H-top-u,21)
   for(const x of [0,w-25])p(x,top,21,25,H-top-u,D*.45)
   if(k==='hearth'){
     // Keep the overhead canopy above the lower light rail.
     banks(0,H-u+22,0,w,u-22,D*.52,2,1,'flush',{type:'lift'})
     p(0,H-u,0,w,22,D,3)
     stick(w*.15,H-u-91,D*.22,w*.85,H-u-91,D*.22,11)
     for(const x of [w*.15,w*.85])stick(x,H-u,D*.22,x,H-u-91,D*.22,8)
     for(let j=0;j<4;j++){
       const x=w*(.26+j*.152),y=H-u-323
       disk(x,y,D*.22,88+11*(j%2),36,trim,32)
       p(x-12,y+64,D*.22-8,24,167,16,6,trim)
     }
     p(w*.22,top,D*.32,w*.56,10,D*.59,4,trim)
     for(const x of [w*.33,w*.66])for(const z of [D*.456,D*.764])stick(x,top+10,z,x,top+13,z,min(88,D*.127))
   }else if(k==='brewer'){
     caseGlass(0,H-u,0,w,u,D*.5,1,4)
     banks(w,0,0,side,H/3,D,1,1,'lip')
     oven(w,H/3,side,H/3,D)
     banks(w,H*2/3,0,side,H/3,D,1,1,'flush',{type:'lift'})
     coffee(w*.10,top,D*.12,w*.37,H-top-u-42,D*.67)
     for(const j of [1,2]){
       const y=top+j*(H-top-u)/3
       p(w*.49,y,22,w*.44,17,D*.43)
       display(w*.50,y+17,35,w*.41,(H-top-u)/3-28,D*.37,j+1)
     }
   }else{
     banks(0,H-u,0,w*.3,u,D*.53,2,1,'frame')
     banks(w*.73,H-u,0,w*.27,u,D*.53,2,1,'frame')
     body(w*.30,H-u,0,w*.43,u,D*.53,1)
     display(w*.32,H-u+t,20,w*.39,u*.5-25,D*.49,5)
     wash(w*.27,top,D*.1,w*.46,H-u-top,D*.82)
     for(const x of [w*.04,w*.74]){
       p(x,top+195,21,w*.22,18,D*.35)
       display(x,top+213,22,w*.22,244,D*.32,3)
     }
     for(let i=0;i<9;i++)p(w*(.75+.022*i),top,D*.48,12,10,D*.42,3)
   }
   break
 }
 case 'wine':{
   grid(3,0,W,(x,w,i)=>{
     const a=i===1?H*.33:H*.13
     banks(x,0,0,w,a,D,1,i===1?3:1,'lip')
     caseGlass(x,a,0,w,H-a,D,i===1?5:7,1)
     grid(i===1?6:8,a+18,H-a-18,(y,h,j)=>{
       if(i===1&&j%2===0)display(x+t,y,20,w-36,h-26,D-50,5)
       else if((i+j)%2===0)for(const b of [.27,.5,.73]){
         for(const z of [.28,.45])p(x+w*b-31,y,D*z,62,24,15,3,trim)
         const o=turn(x+w*b,y+53,D*.20,[[0,0],[36,0],[40,8],[40,200],[36,222],[16,249],[16,305],[0,305]],trim,12)
         o.rotation.x=pi/2-.09
       }
     })
   })
   break
 }
 case 'twins':case 'basin':case 'spa':case 'vanish':{
   const h=H*(k==='vanish'?.285:.404),a=k==='basin'?W*.3:k==='spa'?W*.385:0
   if(a){
     body(0,0,0,a,H,D*.89,5)
     for(let i=0;i<6;i++){
       const y=18+i*(H-18)/6
       if(i%2)display(20,y,16,a-40,H/6-32,D*.84,3)
       else stack(a*.17,y,D*.12,a*.66,H*.093,D*.56)
     }
   }
   if(k==='spa'){
     const w=W-a,u=H*.205
     banks(a,0,0,w,u,D,3,1,'rib')
     p(a,u,0,w,H*.035,D,19)
     p(a,u+H*.035,0,w,H-u-H*.035,24)
     for(const j of [0,1]){
       const y=H*(.51+j*.28)
       stick(a+.14*w,y,D*.28,a+.86*w,y,D*.28,14)
       for(const x of [.14,.86])stick(a+x*w,y,24,a+x*w,y,D*.28,12)
       for(const x of [.23,.54])p(a+x*w,y-H*.19,D*.28-20,w*.21,H*.19+16,40,13)
     }
   }else{
     const w=W-a,lo=k==='vanish'?0:H*.12
     const n=k==='twins'?2:1
     if(lo)p(a+w*.1,0,20,w*.8,lo,D*.68)
     banks(a,lo,0,w,h-lo-28,D-9,n,2,'lip')
     p(a,h-28,0,w,28,D,4)
     grid(n,a,w,(x,b)=>{
       wash(x,h,0,b,H-h,D)
       const y=H*.734,r=min(b*.362,H*.238)
       if(k==='twins'||k==='basin'){
         disk(x+b/2,y,16,r,32,trim,64)
         disk(x+b/2,y,34,r-13,6,glass,64)
       }else{
         banks(x,H*.5,0,b,H*.5,D*.32,3,1,'flush',{label:'镜柜门',facing:9,
           finish:(a,c,w,h,f)=>p(a+4,c+7,f,w-8,h-14,9,2,glass)})
       }
     })
     if(k==='twins'){
       p(W*.454,h,0,W*.092,H-h,D*.34)
       for(let j=0;j<4;j++)p(W*.454,h+j*(H-h-20)/3,D*.34,W*.092,20,D*.17)
     }
   }
   break
 }
 // Modular fitted storage.
 case 'arrival':case 'hatch':case 'foyer':{
   const x=W*(k==='foyer'?.46:.39),w=W-x
   const b=k==='hatch'?H*.35:H*.177,u=H*.779
   banks(0,0,0,x,H,D,2,1,k==='hatch'?'frame':'bar')
   banks(x,0,0,w,b,D,2,k==='hatch'?3:1,'lip')
   banks(x,u,0,w,H-u,D*.91,2,1)
   if(k==='hatch'){
     for(const i of [x,W-23])p(i,b,0,23,u-b,D*.81)
     grid(13,x+24,w*.35,(a,c)=>p(a+3,b,D*.08,c-6,u-b,D*.26,2))
     p(x+w*.31,(b+u)/2,D*.40,w*.69,21,D*.48)
     display(x+w*.46,(b+u)/2+21,D*.41,w*.45,(u-b)*.44,D*.45,0)
     display(x+w*.44,b,D*.15,w*.48,(u-b)*.46,D*.65,4)
   }else{
     p(x,b,0,w,u-b,25)
     p(x,b,25,w,H*.037,D-25,21)
     if(k==='arrival'){
       p(x+w*.07,b+H*.09,25,w*.49,u-b-H*.15,20,4,trim)
       p(x+w*.07+12,b+H*.09+12,45,w*.49-24,u-b-H*.15-24,6,3,glass)
       grid(3,x+w*.59,w*.37,(a,c,i)=>{
         stick(a+c/2,H*(.65-i*.054),25,a+c/2,H*(.65-i*.054),106,10)
         disk(a+c/2,H*(.65-i*.054),113,22,14,trim,20)
       })
     }else{
       body(W-w*.26,b+H*.037,26,w*.26,u-b-H*.037,D*.68,4)
       for(let j=0;j<4;j++)display(W-w*.26+18,b+H*.037+18+j*(u-b-H*.037-18)/5,39,w*.26-36,(u-b-H*.037)/5-30,D*.56,j)
       coat(x+32,b+H*.11,33,w*.68,u-b-H*.14,D*.78,5)
     }
   }
   break
 }
 case 'wrap':case 'linen':case 'pairs':{
   const w=W*(k==='pairs'?.63:.51)
   if(k==='wrap'){
     for(const x of [0,w]){
       const b=x?W-w:w,h=x?H*.40:H*.73
       body(x,0,0,b,H,D-24)
       p(x+t,H*.78,12,b-36,17,D-50)
       coat(x+t,H*.78-h,12,b-36,h,D-44,5)
       glazed(x+2,2,b-4,H-4,D,!!x,x?{link:'wardrobe-right'}:{})
       if(x)banks(x+t,t,12,b-36,H*.35,D-46,1,3,'knob',{requires:'wardrobe-right',label:'内抽屉'})
     }
   }else if(k==='linen'){
     banks(0,0,0,w,H,D,1,2,'frame')
     banks(w,0,0,W-w,H*.35,D,1,5,'lip')
     body(w,H*.35,0,W-w,H*.65,D,3)
     grid(4,H*.35+t,H*.65-t,(y,h,i)=>stack(w+(W-w)*.17,y,D*.19,(W-w)*.66,h*.61,D*.66,2+i%2))
   }else{
     body(0,0,0,w,H,D)
     stick(w/2,t,D*.5,w/2,H-t,D*.5,22)
     const at=mark(),r=min(w*.405,D*.436)
     grid(8,40,H-80,(y,h,i)=>{
       turn(w/2,y,D*.5,[[0,0],[r,0],[r,16],[0,16]],white,32)
       p(w*.50-6,y+16,D*.5-r*.91,12,h-16,r*1.82,2).rotation.y=(i%4)*.31
     })
     move(at,{kind:'rotate',label:'旋转鞋架',axis:'y',pivot:pivot(w/2,0,D/2),angle:160})
     banks(w,0,0,W-w,H,D,1,2,'bar')
   }
   break
 }
 case 'track':{
   const front=D-61
   grid(3,0,W,(x,w,i)=>{
     body(x,0,0,w,H,front,4)
     for(let j=0;j<5;j++)if((j+2*i)%3!==0)display(x+t,t+j*(H-t)/5,23,w-36,H/5-27,front-54,i+j)
   })
   for(const y of [0,H-22])p(0,y,front,W,22,61)
   const glassAt=mark()
   panel(3,24,W*.345,H-48,D-26,'glass')
   move(glassAt,{kind:'slide',label:'玻璃移门',delta:[(W*.655-6)*.001,0,0]})
   const ribAt=mark()
   panel(W*.43,24,W*.346,H-48,D,'rib')
   move(ribAt,{kind:'slide',label:'格栅移门',delta:[(3-W*.43)*.001,0,0]})
   break
 }
 case 'double':case 'deck':{
   const b=k==='double'?H*.378:H*.12,n=k==='double'?2:1
   if(k==='double'){
     for(const x of [0,W*.84])banks(x,0,0,W*.16,b,D*.91,1,3,'knob')
     p(W*.50-19,0,0,38,b,D*.91)
   }else banks(0,0,0,W,b,D*.74,2,1,'lip')
   p(0,b,0,W,31,D)
   for(let i=0;i<=n;i++)p((W-25)*i/n,b+31,0,25,H-b-31,31,2,trim)
   for(const i of [.652,.82,1]){
     const y=b+i*(H-b)-20
     const f=i===.82?.49:.42
     p(0,y,31,W,20,D*f)
     if(i<1)grid(n,0,W,(x,w,j)=>display(x+w*.09,y+20,40,w*.75,(H-b)*.15,D*f-27,i===.82?j:1))
   }
   break
 }
 case 'mail':{
   banks(0,0,0,W,H*.453,D,3,2,'knob')
   grid(4,0,W,(x,w,i)=>{
     body(x,H*.453,0,w,H*.547,D,i===3?1:6,14)
     if(i===3)for(const y of [H*.453+14,H*.7265+7])books(x+29,y,20,w-58,H*.24,D-60)
   })
   break
 }
 case 'piano':{
   const a=H*.478
   for(const x of [0,W-52])p(x,0,0,52,a,D*.87)
   p(0,a,0,W,32,D)
   p(0,a+32,0,W,H-a-32,19)
   p(0,H*.804,19,W,t,D*.52)
   display(W*.16,H*.804+t,24,W*.25,H*.16,D*.45,1)
   const at=mark()
   p(W*.05,a+32,D*.32,W*.90,58,D*.59,5,trim)
   grid(37,W*.09,W*.82,(x,w,i)=>{
     p(x+1,a+90,D*.35,w-2,9,D*.54,.9)
     if(![2,6].includes(i%7))p(x+w*.74,a+99,D*.36,w*.52,14,D*.27,2,trim)
   })
   pull(at,D*.35,'键盘托盘',{kind:'pull'})
   p(W*.25,a+98,D*.20,W*.50,H*.208,16,2).rotation.x=-.19
   break
 }
 case 'cinema':{
   const a=H*.206
   banks(0,0,0,W,a,D,6,1,'lip')
   p(0,a,0,W,H-a,38)
   p(0,H-94,38,W,94,D*.52)
   for(const x of [0,W*.84]){
     body(x,a,38,W*.16,H-a-94,D-48,4)
     for(let j=0;j<5;j+=2)display(x+t,a+t+j*(H-a-94-t)/5,59,W*.16-36,(H-a-94)/5-30,D-93,j)
   }
   const screenHeight=H*.845-a-94
   const screen={kind:'lift',label:'投影幕',link:'screen'}
   articulate(p(W*.19,a+H*.155,96,W*.62,screenHeight,11,1),
     {...screen,pivot:pivot(0,H-94,0),scale:[1,.02,1]})
   articulate(p(W*.19-7,a+H*.155-16,94,W*.62+14,16,17,3),
     {...screen,delta:[0,.98*screenHeight*.001,0]})
   capsule(W*.37,a,D*.27,W*.26,44,D*.59,52)
   break
 }
 case 'radio':case 'spin':{
   const wheels=k==='spin',b=wheels?90:130,a=H*(wheels?.82:.66)
   if(wheels)for(const x of [55,W-55])for(const z of [50,D-50]){
     caster(x,z,31,39)
     p(x-10,60,z-10,20,30,20)
   }
   else feet(31,0,35,W-62,b,D-70)
   body(0,b,0,W,a-b,D)
   const dx=wheels?W*.66:W*.48
   p(dx,b+t,12,t,a-b-36,D-20)
   banks(dx+t,b+t,12,W-dx-36,a-b-36,D-15,1,2,'knob')
   grid(wheels?20:28,33,dx-58,(x,w,i)=>p(x+1,b+t,D*.159,w-2,min(362,(a-b)*(.66+i%3*.023)),D*.735,1))
   turntable(44,a,D*.06,W*.67,H-a,D*.82)
   const sw=W*(wheels?.19:.22)
   p(W-sw-26,a,D*.12,sw,H-a,D*.74,7)
   for(const h of [.32,.74])disk(W-sw/2-26,a+h*(H-a),D*.86+5,min(sw*.28,(H-a)*.171),10,trim,32)
   break
 }
 case 'porcelain':case 'caddy':{
   const a=H*.45,b=H*.31
   banks(0,0,0,W,a,D,3,2,'lip')
   p(0,a,0,W,H-a,21)
   if(k==='porcelain'){
     caseGlass(0,H-b,22,W,b,D*.69,1,3)
     stick(W*.08,H-b-54,86,W*.92,H-b-54,86,10)
     for(const x of [W*.08,W*.92])stick(x,H-b,86,x,H-b-54,86,8)
     grid(8,W*.12,W*.76,(x,w,i)=>{
       turn(x+w*.5,H-b-194,86,[[0,0],[35,0],[37,84],[34,84],[31,9],[0,9]],white,16)
       stick(x+w*.5,H-b-110,86,x+w*.5,H-b-54,86,4)
       if(i<5)disk(W*.19+i*W*.15,a+89,D*.49,89,18,white,32)
     })
     p(W*.12,a,D*.51,W*.76,39,17)
   }else{
     banks(0,H-b,21,W*.49,b,D*.68,2,1,'frame')
     body(W*.49,H-b,21,W*.51,b,D*.68,1)
     coffee(W*.08,a,D*.04,W*.33,H-a-b-10,D*.84)
     for(let i=0;i<2;i++)display(W*.49+18,H-b+18+i*(b-18)/2,42,W*.51-36,b*.5-35,D*.62,i+2)
     display(W*.57,a,D*.16,W*.34,H-a-b-15,D*.63,0)
   }
   break
 }
 case 'silo':case 'jars':{
   const high=k==='silo',n=high?5:2,w=high?W*.54:W
   body(0,0,0,w,H,D*.63)
   if(high)banks(w,0,0,W-w,H,D*.65,1,2,'bar')
   const at=mark()
   panel(2,2,w-4,H-4,D,'bar')
   for(const x of [36,w-36])stick(x,42,D*.42,x,H-68,D*.42,9)
   grid(n,28,H-62,(y,h,i)=>{
     p(26,y,D*.39,w-52,15,D*.61-42)
     for(const x of [37,w-37])for(const a of [.16,.32])stick(x,y+h*a,D*.41,x,y+h*a,D-42,6)
     grid(3,46,w-92,(x,b,j)=>bottle(x+b*.5,y+15,D*.75,min(b*.39,41),h*(.51+.09*((i+j)%3))))
   })
   pull(at,D*.37-42,high?'干货拉篮':'调料拉篮',{kind:'pull',initial:1})
   break
 }
 case 'column':{
   grid(2,0,W,(x,w,i)=>{
     const h=H*(i?.282:.39)
     banks(x,0,0,w,h,D,1,2,'lip')
     banks(x,H*.74,0,w,H*.26,D,1,1,'flush')
     if(i){
       body(x,h,0,w,H*.74-h,D)
       coffee(x+w*.18,h+t,D*.16,w*.64,H*.43,D*.73)
       p(x+t,H*.56,t,w-36,t,D*.61)
       display(x+20,H*.56+t,28,w-40,H*.15,D*.56,3)
     }else{
       grid(2,h,H*.74-h,(y,u)=>oven(x,y,w,u,D))
     }
   })
   break
 }
 case 'prep':{
   const h=H*.555
   banks(0,0,0,W*.41,h-34,D-12,1,3,'lip')
   banks(W*.41,0,0,W*.59,h-34,D-12,2,1,'frame')
   p(0,h-34,0,W,34,D)
   p(0,h,0,W,H-h,22)
   for(const y of [H*.74,H-22])p(0,y,22,W,t,D*.32)
   display(W*.07,H*.74+t,31,W*.32,H*.22,D*.28,3)
   for(let i=0;i<5;i++)bottle(W*(.57+i*.081),H*.74+t,D*.191,32,196+17*(i%2))
   p(W*.05,h,D*.45,W*.32,26,D*.435,8)
   break
 }
 case 'wash':case 'press':case 'robot':{
   const dx=k==='wash'?W*.42:W*.43
   const d=k==='press'?D*.59:D
   if(k==='wash'){
     body(0,0,0,dx,H,d-17)
     grid(2,t,H*.79,(y,h,i)=>{
       const r=min((dx-36)*.35,h*.331),cx=dx/2,cy=y+h*.438
       const face=d-49,ww=dx-36,doorR=r*.79
       body(t,y,12,ww,h*.81,d-71)
       // Leave a real slot in the fascia for the dispensing tray.
       p(t,y+h*.81,12,ww,h*.19-5,d*.61,3)
       const base=d*.61+12,length=d-66-base
       p(t,y+h*.81,base,dx*.13-t,h*.19-5,length,3)
       p(dx*.44,y+h*.81,base,dx*.56-t,h*.19-5,length,3)
       p(dx*.13,y+h*.81,base,dx*.31,h*.03,length,2)
       p(dx*.13,y+h*.893,base,dx*.31,h*.107-5,length,2)
       // Perforated face, a recessed drum and a separate glazed porthole.
       const shell=part(['drum',ww,h,r].join('/'),()=>{
         const shape=new T.Shape(),half=ww*.0005
         shape.moveTo(-half,-h*.000438);shape.lineTo(half,-h*.000438)
         shape.lineTo(half,h*.000372);shape.lineTo(-half,h*.000372);shape.closePath()
         const hole=new T.Path();hole.absarc(0,0,doorR*.001,0,pi*2,true);shape.holes.push(hole)
         return new T.ExtrudeGeometry(shape,{depth:.01,bevelEnabled:false,curveSegments:20})
       })
       add(shell,cx,cy,face-10)
       turn(cx,cy,face-10,[[0,-d*.68],[doorR,-d*.68],[doorR,0],[doorR-6,0],[doorR-6,12-d*.68],[0,12-d*.68]],trim,40).rotation.x=pi/2
       const at=mark()
       turn(cx,cy,face,[[doorR,0],[r-9,0],[r,8],[r,30],[r-8,39],[doorR,39],[doorR,0]],white,40).rotation.x=pi/2
       disk(cx,cy,d-9,doorR,18,glass)
       swing(at,cx-r,2*r,d-11,false,i?'烘干机门':'洗衣机门')
       disk(dx*.68,y+h*.88,d-56,26,20,trim)
       const tray=mark()
       p(dx*.13,y+h*.84,d-66,dx*.31,h*.053,17)
       drawer(dx*.13+5,y+h*.84+7,d*.65,dx*.31-10,h*.053-15,d*.35-66)
       pull(tray,d*.26,'投放盒')
     })
     p(t,H*.79+t,16,dx-36,t,d-40)
     banks(dx,0,0,W-dx,H*.37,D,2,1,'frame')
     wash(dx,H*.37,0,W-dx,H*.38,D)
     p(dx,H*.37,0,W-dx,H*.36,28)
     banks(dx,H*.73,0,W-dx,H*.27,D*.61,2,1)
   }else if(k==='press'){
     banks(0,0,0,dx,H,d,1,1,'bar')
     const h=H*.42,w=W-dx
     body(dx,0,0,w,H,d)
     banks(dx+t,t,21,w-36,h-2*t,d-27,1,3,'lip')
     const at=mark()
     capsule(dx+w*.16,h,d-30,w*.68,38,D-d+30,min(135,w*.26))
     stick(dx+w*.5,h+14,d-14,dx+w*.5,h+14,D-99,14)
     pull(at,D-d,'抽拉熨衣板',{initial:1,kind:'pull'})
     p(dx+w*.16,h+38,32,w*.68,22,d-32,6)
     p(dx+t,H*.71,19,w-36,t,d-27)
     coat(dx+t,H*.71+t,19,w-36,H*.29-34,d-33,4)
   }else{
     body(0,0,0,dx,H,D-20,0)
     const a=H*.29
     p(t,a,18,dx-36,t,D-46)
     const at=mark()
     panel(2,a+2,dx-4,H-a-4,D,'rib')
     swing(at,2,dx-4,D,false,'清洁柜门')
     p(dx*.15,t,D*.08,dx*.70,H*.16,D*.254,16)
     const r=min(dx*.396,D*.285)
     const robot=turn(dx*.5,t,D*.628,[[0,0],[r-7,0],[r,15],[r,90],[r-8,102],[0,102]],trim,40)
     articulate(robot,{kind:'slide',label:'扫地机器人',path:[
       {t:0,delta:[0,0,0]},{t:.9,delta:[0,0,D*.00072]},{t:1,delta:[0,-t*.001,D*.0008]}
     ]})
     body(dx,0,0,W-dx,H,D)
     for(let i=0;i<3;i++){
       const x=dx+(W-dx)*(.21+.284*i)
       stick(x,t+47,D*.386,x,H*(.73-i*.079),D*.31,16)
       p(x-(W-dx)*.11,t,D*.25,(W-dx)*.22,55,D*.37,9)
     }
     p(dx+t,H*.78,11,W-dx-36,t,D-31)
     display(dx+t,H*.78+t,18,W-dx-36,H*.19,D-39,3)
   }
   break
 }
 case 'chalk':case 'nest':{
   const low=H*.256
   if(k==='chalk'){
     grid(4,0,W,(x,w,i)=>{
       body(x,0,0,w,low,D)
       bin(x+24,18,21,w-48,low-48,D-28)
     })
     p(0,low,0,W,H-low,24)
     for(const x of [0,W*.78])body(x,low,24,W*.22,H-low,D*.83,3)
     panel(W*.22+6,low+8,W*.56-12,H-low-16,54,'frame')
     p(W*.26,low+68,54,W*.48,16,97,5)
   }else{
     grid(3,0,W*.58,(x,w,i)=>{
       const h=H*(1-i*.239)
       body(x,0,0,w,h,D,3-i)
       books(x+29,t,37,w-58,h/(4-i)-43,D*.75,6)
     })
     banks(W*.58,0,0,W*.42,low,D,2,1,'knob')
     p(W*.58,low,0,W*.42,75,D,25)
   }
   break
 }
 // Utility frames, mobile boxes and single bays.
 case 'pegs':case 'boots':case 'soap':case 'rack':{
   const n=k==='soap'?4:2
   for(const x of [0,W-17]){
     for(const z of [0,D-15])p(x,0,z,17,H,15,3,trim)
     grid(9,0,H-12,y=>stick(x+8,y+6,15,x+8,y+6,D-15,5))
     p(x,H-12,15,17,12,D-30,3,trim)
   }
   if(k==='boots'){
     for(const y of [16,H-32])p(17,y,12,W-34,17,D-24)
     for(const x of [.13,.28]){
       const r=min(W*.067,D*.18)
       turn(x*W,33,D/2,[[0,0],[r,0],[r,H*.39],[r-6,H*.39],[r-6,8],[0,8]],trim)
       stick(x*W,39,D/2,x*W,H*.84,D/2,9)
       stick(x*W,H*.84,D/2,x*W+54,H*.84,D/2,9)
     }
     for(const x of [.52,.80])for(const z of [.345,.63]){
       stick(x*W,33,z*D,x*W,340,z*D,12)
       turn(x*W,340,z*D,[[0,0],[42,0],[43,16],[38,23],[0,23]])
     }
   }else if(k==='pegs'){
     p(17,H*.804,7,W-34,18,D-14)
     p(17,0,7,W-34,18,D-14)
     stick(17,H*.66,D*.41,W-17,H*.66,D*.41,11)
     grid(6,29,W-58,(x,w)=>{
       const x0=x+w/2,y=H*.66
       stick(x0,y,D*.41,x0,y-75,D*.41,5)
       stick(x0,y-75,D*.41,x0,y-75,D*.63,5)
       stick(x0,y-75,D*.63,x0,y-51,D*.63,5)
     })
     display(W*.08,18,24,W*.39,H*.28,D*.71,2)
   }else{
     grid(n,12,H-29,(y,h,i)=>{
       p(17,y,7,W-34,17,D-14)
       stick(17,y+65,D-20,W-17,y+65,D-20,6)
       if(k==='soap'){
         if(i%2===0)display(28,y+17,20,W-56,h-30,D-43,3)
         else stack(W*.141,y+17,23,W*.68,h*.56,D-49)
       }else if(!i){
         for(let j=0;j<8;j++){
           const a=min(h*.36,D*.31)
           const o=disk(W*(.14+j*.10),y+17+a,D*.5,a,11)
           o.rotation.set(0,0,pi/2)
           stick(W*(.175+j*.10),y+17,D*.57,W*(.175+j*.10),y+17+h*.44,D*.57,6)
         }
       }else display(W*.07,y+17,20,W*.71,h-32,D-49,5)
     })
   }
   break
 }
 case 'paper':{
   feet(8,0,8,W-16,H*.125,D-16)
   banks(0,H*.125,0,W,H*.875,D-19,1,7,'lip',{
     label:'图纸抽屉',finish:(_,y,w,h)=>{
       for(const x of [.21,.71]){
         p(W*x,y+h*.5,D-7,W*.08,7,7)
         for(const j of [0,1])p(W*x+(W*.08-7)*j,y+h*.5,D-19,7,7,12)
       }
     }
   })
   break
 }
 case 'tape':{
   for(const x of [13,W*.5,W-13])stick(x,0,17,x,H,17,9)
   grid(5,0,H-14,(y,h,i)=>{
     p(0,y,0,W,14,D)
     if(i!==2)books(i%2?W*.53:35,y+14,30,W*.35,h-24,D-43,9)
     stick(W*.5,y+14,D*.82,W*.5,y+h,D*.82,6)
   })
   p(0,H-14,0,W,14,D)
   break
 }
 case 'screen':{
   rails(0,0,0,W,H,D,3,false)
   for(const x of [W*.33,W*.66])for(const z of [18,D-18])stick(x,26,z,x,H-15,z,8)
   const h=(H-26)/3
   for(const [a,b] of [[0,0],[1,1],[2,0]]){
     const x=22+(W-44)/3*a,w=(W-44)/3-8
     banks(x,26+b*h,7,w,h-20,D-14,1,b?1:2,'knob')
   }
   for(const i of [0,1,2]){
     const x=W*(.18+i*.32),y=26+2*h
     turn(x,y,D*.5,[[0,0],[62,0],[91,110],[84,110],[75,81],[0,81]])
     for(let j=0;j<5;j++){
       const z=D*.5+(j-2)*.04*D
       stick(x,y+81,D/2,x+(j-2)*32,y+h*.54,z,3)
       const o=add(part('leaf'+h,()=>new T.IcosahedronGeometry(1,1)),x+(j-2)*38,y+h*.594,z)
       o.scale.set(.042,.00018*h,.013)
       o.rotation.z=(2-j)*.28
     }
   }
   break
 }
 case 'bottles':{
   body(0,0,0,W,H,D,0,28)
   grid(3,28,W-56,(x,w,i)=>grid(3,28,H-56,(y,h,j)=>{
     if(!i||!j||i===2||j===2){
       const rw=w-15,rh=h-15,length=Math.hypot(rw,rh)*.5
       for(const a of [-1,1])for(const b of [-1,1])p(x+w*(.5+.25*a)-length/2,y+h*(.5+.25*b)-5,21,length,10,D-34).rotation.z=-a*b*Math.atan2(rh,rw)
       const clear=39*Math.hypot(w-15,h-15)/(w-15)
       turn(x+w*.5,y+12+clear,D*.105,[[0,0],[37,0],[39,10],[39,D*.52],[17,D*.65],[17,D*.82],[0,D*.82]],trim,20).rotation.x=pi/2
     }
   }))
   break
 }
 case 'cart':{
   for(const x of [42,W-42])for(const z of [37,D-37]){
     caster(x,z,32,31)
     stick(x,58,z,x,H-14,z,13)
   }
   for(const x of [42,W-42])stick(x,H-14,31,x,H-14,D-31,14)
   for(const y of [108,H*.678]){
     capsule(0,y,0,W,25,D,76)
     stick(42,y+56,D-38,W-42,y+56,D-38,7)
     stick(42,y+56,38,W-42,y+56,38,7)
   }
   display(W*.22,H*.678+25,37,W*.54,H*.31-31,D-74,5)
   display(W*.12,133,52,W*.51,H*.678-147,D-110,3)
   break
 }
 case 'pots':{
   body(0,0,0,W,H,D,1)
   function rack(y){
     for(const x of [33,W-33])stick(x,y+14,23,x,y+14,D-25,7)
     p(44,y+8,29,W-88,8,D-59)
     stick(33,y+94,D-23,W-33,y+94,D-23,7)
   }
   const upper=mark()
   rack((H+t)/2)
   for(const i of [0,1,2,3,4]){
     const x=W*(.19+i*.148),r=min(H*.151,D*.32)
     const y=(H+t)/2+16
     const lid=disk(x,y+r,D*.47,r,17,white,32)
     lid.rotation.set(0,0,pi/2)
     stick(x+8,y+r,D*.47,x+31,y+r,D*.47,20)
     stick(x-28,y,D*.66,x-28,y+140,D*.66,6)
   }
   pull(upper,D*.72,'锅盖拉篮',{kind:'pull'})
   const lower=mark()
   rack(t)
   for(const x of [.29,.71]){
     const r=W*.16
     turn(W*x,t+16,D*.48,[[0,0],[r-21,0],[r,14],[r,H*.205],[r-11,H*.205],[r-11,22],[0,22]])
   }
   pull(lower,D*.72,'锅具拉篮',{kind:'pull'})
   break
 }
 case 'grain':{
   body(0,0,0,W,H,D*.71)
   banks(18,H*.702,14,W-36,H*.298-18,D*.71-18,1,2,'lip')
   const at=mark(),front=D*.71
   p(24,t,D*.32,W-48,21,D*.68-15)
   panel(6,21,W-12,H*.67,D,'frame')
   for(const x of [.26,.74]){
     const r=min(W*.19,D*.282)
     turn(W*x,39,D*.674,[[0,0],[r*.87,0],[r,H*.57],[r+4,H*.57],[r+4,H*.603],[0,H*.603]])
     disk(W*x,H*.425,D-11,14,9,trim)
   }
   pull(at,D-front-18,'米面双桶',{initial:1,kind:'pull'})
   break
 }
 case 'panels':{
   body(0,0,0,W,H,D)
   p(19,H*.8,31,W-38,20,D-37)
   const at=mark()
   p(24,H*.727-10,20,W-48,20,21)
   p(24,H*.727-10,D*.93-10,W-48,20,21)
   grid(8,31,W-62,(x,w,i)=>{
     stick(x+w*.5,H*.727,41,x+w*.5,H*.727,D*.93-10,10)
     if(i%3!==1)p(x+w*.5-16,H*.137,D*.17,32,H*.594,D*.63,14)
   })
   pull(at,D*.68,'裤架',{kind:'pull'})
   stack(W*.14,H*.8+20,43,W*.41,H*.119,D*.61)
   break
 }
 case 'ties':{
   banks(0,0,0,W,H*.71,D,1,4,'lip')
   p(0,H*.71,0,18,H*.29-10,D,2)
   p(W-18,H*.71,0,18,H*.29-10,D,2)
   p(18,H*.71,0,W-36,18,D)
   p(18,H*.71+18,0,W-36,H*.29-28,15)
   const at=mark()
   bin(29,H*.71+t,17,W-58,H*.173,D-46,false)
   grid(5,41,W-82,(x,w,i)=>{
     if(i)p(x,H*.71+t+12,29,7,H*.14,D-70)
     for(const j of [.27,.50,.73])turn(x+w*.51,H*.71+t+12,D*j,[[0,0],[30,0],[36,5],[36,48],[31,48],[31,7],[0,7]],trim,12)
   })
   pull(at,D*.77,'配饰分格盘',{kind:'pull'})
   p(2,H-10,0,W-4,10,D,2,glass)
   break
 }
 case 'folds':case 'cubes':case 'sort':case 'tools':{
   if(k==='folds'||k==='cubes'){
     const n=k==='folds'?5:2
     rails(0,0,0,W,H,D,n)
     grid(n,26,H-26,(y,h,i)=>{
       if(k==='folds'&&i>0)for(const x of [.10,.56])stack(x*W,y,D*.16,W*.34,h*.65,D*.68,i%2?2:3)
       else grid(2,22,W-44,(x,w)=>bin(x+4,y,28,w-8,h*.75,D-46))
     })
   }else if(k==='sort'){
     feet(0,0,0,W,H,D,21)
     p(21,91,0,W-42,22,D)
     grid(3,24,W-48,(x,w)=>bin(x+8,113,12,w-16,H*.294,D-31))
     p(21,H*.431,0,W-42,21,D)
     p(21,H-26,0,W-42,26,D)
     coat(26,H*.45,15,W-52,H*.55-33,D-35,7)
     for(const x of [11,W-11])for(let i=0;i<6;i++)stick(x,H*(.56+.061*i),21,x,H*(.56+.061*i),D-21,7)
   }else{
     rails(0,0,0,W,H,D,2,false)
     banks(22,26,17,W-44,H*.44,D-29,2,3,'knob')
     p(18,H*.514,21,W-36,H*.463,19)
     for(let i=0;i<6;i++){
       const x=W*(.13+i*.146),h=H*(.196+(i%3)*.041),y=H*.95-h
       stick(x,y,78,x,y+h,78,9)
       p(x-22,y,56,44,109,44,11)
       stick(x,y+h*.72,40,x,y+h*.72,84,9)
       if(i%2)p(x-49,y+h-27,65,98,27,31,6)
     }
     display(W*.26,H*.5+14,D*.28,W*.49,H*.162,D*.58,3)
   }
   break
 }
 case 'stories':{
   for(const x of [0,W-18])p(x,0,0,18,H,D,6)
   p(18,0,0,W-36,H,18)
   grid(3,0,H,(y,b,i)=>{
     const d=D*(.94-.25*i)
     p(18,y,18,W-36,17,d-18)
     stick(18,y+b*.43,d-12,W-18,y+b*.43,d-12,9)
     grid(3,29,W-58,(x,w,j)=>{
       const h=b*(.71+.066*((i+j)%3))
       p(x+6,y+17,d-63,w-12,h,27,3).rotation.x=.087
       p(x+11,y+17+h*.36,d-39,w*.12,h*.44,6,1)
     })
   })
   break
 }
 case 'rail':{
   const w=W*.57,h=H*.77
   banks(0,0,0,w,h,D,1,2,'frame')
   body(w,0,0,W-w,h,D*.78,2)
   grid(3,18,h-18,(y,b,i)=>{
     if(i===2)stack(w+31,y,D*.08,W-w-62,b*.65,D*.53)
     else for(const x of [.25,.73])disk(w+(W-w)*x,y+min((W-w)*.18,b*.4),D*.43,min((W-w)*.18,b*.4),D*.50,white,24)
   })
   p(0,h,0,W,18,D)
   for(const x of [29,W-29]){
     stick(x,h+18,D*.28,x,H-14,D*.28,12)
     stick(x,H-14,D*.28,x,H-14,D*.73,12)
   }
   stick(29,H-14,D*.73,W-29,H-14,D*.73,14)
   for(const x of [.22,.54])p(x*W,h+28,D*.73-18,W*.24,H-h-29,36,12)
   break
 }
 default:throw RangeError('Unhandled cabinet '+id)
 }
 g.name=spec.name
 return g
}
