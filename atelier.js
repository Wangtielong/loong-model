// Bespoke studies. All measurements in millimetres. Independent authored geometry.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {articulate} from './kinematics.js'
export const fronts={flush:'无拉手',groove:'通高拉槽',pull:'细长拉手',frame:'窄边内框',vitrine:'玻璃细框',reed:'竖向格栅',louvre:'横百叶',line:'横向暗拉',split:'偏心分割',relief:'双层浮框',fold:'斜切拼板',screen:'半透竖棂'}
const designs=[
 ['pier','通高衣墙','衣帽间',3060,2620,610,'groove'],
 ['gallery','玻璃陈列衣柜','衣帽间',2880,2460,615,'vitrine'],
 ['portal','留空梳妆衣墙','衣帽间',3580,2540,610,'pull'],
 ['center','双面岛式抽屉柜','衣帽间',1820,895,940,'line'],
 ['book','错层悬架书墙','客厅',3600,2250,410,'flush'],
 ['low','悬挑长边柜','客厅',2840,620,467,'reed'],
 ['media','悬浮影音墙','客厅',3820,2320,450,'split'],
 ['case','透景玻璃展柜','客厅',1720,2010,435,'screen'],
 ['bar','藏门水吧','餐厨',2880,2450,642,'flush'],
 ['tea','通长茶台餐柜','餐厨',3220,2130,525,'frame'],
 ['buffet','几何拼板餐边柜','餐厨',2170,834,478,'fold'],
 ['pantry','内嵌电器高柜','餐厨',3040,2380,660,'line'],
 ['entry','悬挑换鞋座','玄关与书房',2720,2390,535,'louvre'],
 ['floating','悬浮玄关台','玄关与书房',1880,1130,390,'relief'],
 ['bureau','嵌入式工作台','玄关与书房',2780,2280,610,'split'],
 ['grid','通透格架与封闭盒','玄关与书房',3000,2100,405,'frame']
]
export const units=designs.map(([id,name,category,width,height,depth,front])=>({id:'design-'+id,name,category,width,height,depth,front,base:0,bespoke:true}))
// One standard double-door module per finish, separate from the full installations.
export const doorUnits=Object.entries(fronts).map(([front,label])=>({
 id:'door-'+front,front,name:label+'柜',category:'门型',width:960,height:2100,depth:540,
 base:0,doorSample:true
}))
export function createUnit(id,W,H,D,opts={}){
 const ref=units.find(u=>u.id===id)||doorUnits.find(u=>u.id===id)
 if(!ref)throw RangeError('Unknown atelier unit: '+id)
 const sample=ref.doorSample,kind=id.slice(7),style=opts.front||ref.front
 const g=new T.Group(),cache=new Map()
 const white=new T.MeshStandardMaterial({color:0xf4f3f0,roughness:.78})
 const glass=new T.MeshStandardMaterial({color:0xd3dfe0,transparent:true,opacity:.24,roughness:.22,depthWrite:false})
 const light=new T.MeshStandardMaterial({color:0xe9e8e5,roughness:.48})


 const add=(geo,x,y,z,mat=white)=>{const m=new T.Mesh(geo,mat);m.position.set((x-W/2)/1000,y/1000,(z-D/2)/1000);g.add(m);return m}
 const point=(x,y,z)=>[(x-W/2)/1000,y/1000,(z-D/2)/1000]
 const moving=(start,spec)=>articulate(g.children.slice(start),spec)
 function box(x,y,z,w,h,d,b=1.3,mat=white){
   if(Math.min(w,h,d)<=0)throw Error([id,'empty part',x,y,z,w,h,d].join(' '))
   const k=[w,h,d,b].join('/')
   if(!cache.has(k)){
     const shape=b?new RoundedBoxGeometry(w/1000,h/1000,d/1000,1,Math.min(b,w*.48,h*.48,d*.48)/1000):new T.BoxGeometry(w/1000,h/1000,d/1000)
     shape.clearGroups();shape.deleteAttribute('uv');cache.set(k,shape)
   }
   return add(cache.get(k),x+w/2,y+h/2,z+d/2,mat)
 }
 function ceramic(x,y,z,scale,form=0){
   const profiles=[[[0,0],[44,0],[54,6],[67,73],[65,100],[55,122],[25,152],[22,213],[18,213],[19,154],[0,150]],[[0,0],[49,0],[51,9],[116,41],[130,61],[128,65],[120,62],[110,48],[38,18],[0,18]],[[0,0],[48,0],[66,32],[72,65],[66,95],[38,124],[35,158],[30,158],[31,126],[0,111]]]
   return add(new T.LatheGeometry(profiles[form].map(([a,b])=>new T.Vector2(a*scale/1000,b*scale/1000)),28),x,y,z,light)
 }
 function decor(x,y,z,w,h,form){
   if(opts.dress===false)return
   const k=Math.min(w/440,h/315,z/184,1)
   if(form%5===3){
    for(let j=0;j<6;j++){
      const h=[164,205,215,184,200,216][j]
      box(x+.17*w+j*30*k,y,z-69*k,(j===3?24:27)*k,h*k,135*k,1)
    }
   }else if(form%5===4){
    const rad=86*k
    add(new T.TorusGeometry(rad*.001,.015*k,7,32),x+w*.5,y+111*k,z,light)
    box(x+w*.5-47*k,y,z-36*k,94*k,15*k,72*k)
   }else if(form%3===0){
    ceramic(x+.44*w,y,z,k);ceramic(x+.44*w+114*k,y,z+14*k,k*.66,2)
   }else if(form%3===1){
    for(let i=0;i<3;i++)box(x+w*.46-129*k+i*4*k,y+i*26*k,z-72*k,(251-8*i)*k,26*k,164*k,2)
    ceramic(x+w*.46,y+78*k,z,.51*k,1)
   }else ceramic(x+.51*w,y,z,k,1)
 }
 function panel(x,y,z,w,h,finish=style,flip=false){
   x+=2;y+=2;w-=4;h-=4
   const slab=(a,b,c,e,t=19,off=0)=>box(x+a,y+b,z-t-off,c,e,t,1.3)
   function frame(a,t=21,off=0){
     slab(0,0,a,h,t,off);slab(w-a,0,a,h,t,off)
     slab(a,0,w-2*a,a,t,off);slab(a,h-a,w-2*a,a,t,off)
   }
   if(finish==='groove'){
     const gap=sample?30:22, a=flip?Math.max(26,w*.12):w-Math.max(26,w*.12)-gap
     slab(0,0,a,h,22);slab(a+gap,0,w-a-gap,h,22);slab(a,0,gap,h,5,17)
   }else if(finish==='frame'||finish==='relief'){
     const a=Math.min(finish==='frame'?26:40,w*.19,h*.21)
     frame(a);slab(a,a,w-2*a,h-2*a,10,11)
     if(finish==='relief')slab(a+12,a+12,w-2*a-24,h-2*a-24,9,2)
   }else if(finish==='vitrine'||finish==='screen'){
     const a=16
     frame(a,24);box(x+a,y+a,z-15,w-a*2,h-a*2,5,0,glass)
     if(finish==='screen'){
       const bar=sample?13:8,n=Math.max(2,Math.round(w/(sample?82:68)))
       for(let j=1;j<n;j++)slab(w*j/n-bar/2,a,bar,h-2*a,8,1)
     }
   }else if(finish==='reed'||finish==='louvre'){
     const vert=finish==='reed',pitch=sample?(vert?44:65):(vert?32:52),gap=sample?9:(vert?4:6)
     const n=Math.min(50,Math.max(2,Math.round((vert?w:h)/pitch)))
     slab(0,0,w,h,9,13)
     for(let j=0;j<n;j++){
       if(vert)box(x+j*w/n+gap/2,y,z-13,w/n-gap,h,13,0)
       else box(x,y+j*h/n+gap/2,z-13,w,h/n-gap,13,0)
     }
   }else if(finish==='line'&&sample){
     // On a full-height module, keep the recessed grip within reach.
     const grip=Math.min(1000,h*.46)
     slab(0,0,w,grip,22);slab(0,grip,w,36,6,16);slab(0,grip+36,w,h-grip-36,22)
   }else if(finish==='line'){
     const top=Math.min(42,h*.16)
     slab(0,0,w,h-top,22);slab(0,h-top,w,top,6,16);slab(0,h-top+Math.min(19,top*.62),w,top-Math.min(19,top*.62),13,3)
   }else if(finish==='split'){
     const a=h*.315;slab(0,0,w,a-4,21);slab(0,a+4,w,h-a-4,18);slab(0,a-4,w,8,6,15)
   }else if(finish==='fold'){
     const a=h*(flip?.37:.63),b=h-a
     for(const [pts,t] of [[[[0,0],[w,0],[w,b-3],[0,a-3]],22],[[[0,a+3],[w,b+3],[w,h],[0,h]],15]]){
      const shape=new T.Shape(pts.map(q=>new T.Vector2(q[0]/1000,q[1]/1000)))
      const geo=new T.ExtrudeGeometry(shape,{depth:t/1000,bevelEnabled:false});geo.clearGroups()
      add(geo,x,y,z-22)
     }
   }else if(finish==='pull'){
     slab(0,0,w,h,18,21)
     const len=Math.min(870,h*.55),px=x+(flip?34:w-46),py=y+Math.min(h*.25,670)
     box(px,py,z-10,12,len,10,2,light)
     for(let d of [20,len-32])box(px,py+d,z-21,12,12,11,1)
   }else slab(0,0,w,h,21)
 }
 function carcass(x,y,w,h,d=D,back=true){
   const t=18
   box(x,y,0,w,t,d-1,1.8);box(x,y+h-t,0,w,t,d-1,1.8)
   box(x,y+t,0,t,h-2*t,d-40);box(x+w-t,y+t,0,t,h-2*t,d-40)
   if(back)box(x+t,y+t,0,w-t*2,h-t*2,11)
 }
 // Front and tray travel together. Keep an open top, solid bottom and
 // thin walls. The recessed pull needs a deeper setback than a slab.
 function tray(x,y,z,w,h,d){
   const t=11
   box(x,y,z-d,w,t,d,0)
   for(const a of [x,x+w-t])box(a,y+t,z-d,t,h-t,d,0)
   box(x+t,y+t,z-d,w-2*t,h-t,t,0)
   box(x+t,y+t,z-t,w-2*t,h-t,t,0)
 }
 let doorNo=0
 function front(x,y,z,w,h,f,right,mode='hinge',link){
   const first=g.children.length
   panel(x,y,z,w,h,f,right)
   if(mode==='drawer'){
     const gauge=({pull:39,vitrine:24,screen:24,flush:21,frame:21,relief:21,split:21})[f]||22
     const back=z-gauge,depth=back-(kind==='floating'?62:22)
     tray(x+26,y+12,back,w-52,(h-21)*.76,depth)
     moving(first,{kind:'drawer',label:'抽屉',delta:[0,0,.00084*depth]})
   }else if(mode==='lift'){
     moving(first,{kind:'lift',label:'上翻门',axis:'x',angle:-88,pivot:point(x,y+h-2,z)})
   }else{
     moving(first,{kind:'hinge',label:right?'右柜门':'左柜门',axis:'y',angle:right?89:-89,
       pivot:point(right?x+w-2:x+2,y,z),...(link?{link}:{})})
   }
 }
 function block(x,y,w,h,n=2,d=D,f=style,mode='shelf'){
   carcass(x,y,w,h,d)
   let b=w/n
   for(let i=0;i<n;i++){
     const l=x+i*b, right=n===1?l+b/2>W/2:i%2===1
     const drawers=kind==='center'||kind==='floating'||kind==='low'||
       (kind==='book'||kind==='media')&&y<100
     const hanging=mode==='hang'&&h>1400
     const link=hanging&&f!=='open'?'wardrobe-'+(++doorNo):null
     if(i)box(l-8,y+18,12,16,h-36,d-53)
     if(f!=='open')front(l,y+18,d,b,h-36,f,right,drawers?'drawer':y>H*.62&&h<b*1.15?'lift':'hinge',link)
     if(!drawers){
       let k=Math.max(1,Math.round(h/415))
       if(hanging){
         box(l+20,y+h*.8,15,b-40,18,d-74)
         box(l+20,y+h*.745,d*.46,b-40,14,20)
         // Recess the drawer bank at the hinge jamb so a fully open
         // wardrobe door (including the pull profile) clears its travel.
         const dx=l+(right?25:62),width=b-87
         box(dx,y+448,18,width,15,d-85,0)
         for(let j=0;j<3;j++){
           const first=g.children.length,base=y+22+j*142
           box(dx,base,d-85,width,133,18,3)
           tray(dx+8,base+8,d-85,width-16,103,d-108)
           moving(first,{kind:'drawer',label:['下内抽','中内抽','上内抽'][j],delta:[0,0,(d-95)*.00085],
            ...(link?{requires:link}:{})})
         }
       }else{
         for(let j=0;j<k;j++){
           const display=['vitrine','screen','open'].includes(f)
           if(j)box(l+18,y+j*h/k,14,b-36,14,d-74,display?1.3:0)
           if(display&&(i+j)%3!==1)decor(l+12,y+j*h/k+(j?14:18),d*.48,b-24,h/k-27,i*3+j)
         }
       }
     }
   }
 }
 function base(h=67,w=W){box(55,0,34,w-110,h,D-120,3)}
 function stem(x,h,d=D){box(x,0,0,18,h,d)}
 function shelving(x,y,w,h,n,rows,d,openBack=false){
   carcass(x,y,w,h,d,!openBack)
   let b=(w-36)/n,c=(h-36)/rows
   for(let i=0;i<n;i++){
    const l=x+18+i*b
    if(i)box(l-8,y+18,12,16,h-36,d-54)
    for(let j=0;j<rows;j++){
      const bottom=y+18+j*c
      if(j)box(l+8,bottom-7,15,b-16,14,d-69)
      if((i*3+j*2)%7<2)front(l+7,bottom+7,d,b-14,c-14,style,i%2===0,c<b?'lift':'hinge')
      else if((i+j*2)%5<3)decor(l+15,bottom+(j?7:0),d*.52,b-30,c-20,i*4+j*3)
    }
   }
 }
 // Two folding leaves per side. They first book-fold in front of the
 // carcass and then retract into the side pockets. Bake the parked pose into
 // the meshes for the default open display, leaving each joint at identity.
 function pocketDoors(x,y,w,h){
   const a=w/4,travel=Math.min(a+4,D-23),initial=opts.closed?0:1
   for(const dir of [1,-1])for(const outside of [true,false]){
     const start=g.children.length,edge=dir>0?x:x+w
     const px=edge+dir*(outside?2:2*a-2)
     panel(edge+dir*(outside?0:a)-(dir>0?0:a),y,D,a,h,style,dir<0)
     function pose(t){
       const turn=Math.min(1,t/.64),theta=turn*Math.PI/2
       const dx=outside?0:dir*((2*a-4)*(Math.cos(theta)-1)+88*Math.sin(theta))
       const dz=-travel*Math.max(0,(t-.64)/.36)
       return {angle:(outside?-dir:dir)*90*turn,delta:[dx/1000,0,dz/1000]}
     }
     const parked=pose(initial)
     const anchor=new T.Vector3(...point(px,y,D))
     const pivot=anchor.clone().add(new T.Vector3(...parked.delta))
     if(initial){
       const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),parked.angle*Math.PI/180)
       for(const o of g.children.slice(start)){
         o.position.sub(anchor).applyQuaternion(q).add(pivot)
         o.quaternion.premultiply(q)
       }
     }
     const path=[...Array.from({length:13},(_,j)=>.64*j/12),1].map(t=>{
       const {angle,delta}=pose(t)
       return {t,angle:angle-parked.angle,delta:delta.map((v,i)=>v-parked.delta[i])}
     })
     moving(start,{kind:'fold',label:dir>0?'左藏门':'右藏门',link:'bar-'+dir,initial,
        axis:'y',pivot:pivot.toArray(),path})
   }
 }
 const X=kind
 if(sample){
   base()
   block(0,67,W,H-67,2,D,style)
 }else if(X==='pier'||X==='gallery'){
   base();const n=6,w=W/n
   if(X==='pier'){block(0,67,w*4,H-67,4,D,style,'hang');block(4*w,67,w,H-67,1,D-65,'open');block(5*w,67,w,H-67,1,D,style,'hang')}
   else{block(0,67,w,H-67,1,D,'flush');block(w,67,w*4,H-67,4,D,style,'hang');block(5*w,67,w,H-67,1,D,'flush')}
 }else if(['bar','tea','entry','portal','bureau'].includes(X)){
   const seat=X==='entry',desk=['portal','bureau'].includes(X),bar=X==='bar',tea=X==='tea'
   const left=W*(seat?.414:bar?.225:tea?.18:.307),right=W*(seat?.184:bar?.225:tea?.18:.21)
   const x=left,w=W-left-right,h=seat?H*.185:desk?H*.32:H*.385
   base(60)
   block(0,60,left,H-60,left>855?2:1,D,style,'hang')
   block(W-right,60,right,H-60,right>855?2:1,D,tea?'vitrine':style,'hang')
   const backStart=desk||seat?60:h+33
   box(x,backStart,0,w,H*(seat?.806:desk?.802:.733)-backStart,12)
   if(!desk&&!seat)block(x,60,w,h-60,3,D-14,bar?'line':'flush')
   if(seat)box(x+35,h-98,25,w-70,98,D-58,14)
   box(x,h,15,w,33,D-16,3)
   if(seat)box(x+36,h+33,41,w-72,55,D-99,20)
   const top=H*(seat?.806:desk?.802:.733)
   block(x,top,w,H-top,Math.max(2,Math.round(w/530)),D*.62,bar?'flush':desk?'open':style)
   if(X==='portal'){
     const rad=Math.min(w*.301,(top-h-80)*.393)
     const disc=add(new T.CylinderGeometry(rad/1000,rad/1000,.024,64),x+w*.5,(h+top)*.5,45,light);disc.rotation.x=Math.PI/2
     add(new T.TorusGeometry(rad/1000,.009,8,64),x+w*.5,(h+top)*.5,58)
     decor(x+w*.63,h+33,D*.54,w*.36,300,0)
   }else if(seat){
     for(let i=0;i<4;i++)box(x+w*(.2+.2*i),top-(top-h)*.31,24,18,45,62,5)
   }else{
     const shelf=h+(top-h)*.58
     const inset=bar?98:34
     box(x+inset,shelf,12,w-2*inset,18,D*.43)
     decor(x+Math.max(w*.06,inset),shelf+18,D*.27,w*.43,top-shelf-24,1)
     decor(x+w*.56,h+33,D*.46,w*.38,shelf-h-55,0)
     if(bar)pocketDoors(x,h+34,w,top-h-34)
   }
 }else if(X==='book'||X==='grid'){
   if(X==='book'){base();block(0,67,W,H*.234-67,6,D);shelving(0,H*.234,W,H*.766,6,4,D*.85)}
   else shelving(0,0,W,H,5,5,D,true)
 }else if(X==='low'||X==='buffet'||X==='case'){
   const leg=H*(X==='case'?.099:.21)
   for(let a of [.056,.944]){
    for(let b of [.13,.855])box(a*W-10,0,b*D,20,leg,21,3)
    box(a*W-10,0,D*.13,20,16,D*.725,2)
   }
   if(X==='case')block(0,leg,W,H-leg,3)
   else if(X==='low'){block(0,leg,W*.61,H-leg,3);block(W*.61,leg,W*.39,H-leg,2,D,'flush')}
   else block(0,leg,W,H-leg,4)
 }else if(X==='center'){
   base(85)
   const split=H*.75
   for(let j=0;j<2;j++){
    const idx=g.children.length
    for(let i=0;i<3;i++)block(0,85+(split-85)*i/3,W,(split-85)/3,3,D*.5)
    const bank=new T.Group()
    bank.add(...g.children.slice(idx))
    bank.position.z=(j?-1:1)*D*.0005
    if(j)bank.rotation.y=Math.PI
    bank.traverse(o=>{if(o.userData.motion)o.userData.motion.label=j?'背面抽屉':'正面抽屉'})
    g.add(bank)
   }
   for(const x of [0,W-28])box(x,split,0,28,H-split,D)
   box(28,H-15,0,W-56,15,D,3,glass)
   for(let j=1;j<6;j++)box(W*j/6-5,split,14,10,H-split-20,D-28)
   box(28,split,D*.5-7,W-56,H-split-21,14)
 }else if(X==='media'){
   const left=W*.208,bottom=H*.204
   base(73);block(0,73,W,bottom-73,6)
   block(0,bottom,left,H-bottom,1,D*.889,'vitrine')
   box(left,bottom,0,W-left,H-bottom,36)
   box(left+(W-left)*.12,bottom+H*.137,36,(W-left)*.674,H*.405,36,14,light)
   box(left,bottom+H*.621,36,W-left,21,D*.68)
   decor(W*.754,bottom+H*.621+21,D*.38,W*.19,H*.153,1)
 }else if(X==='pantry'){
   base()
   const b=W/5
   block(0,67,b*2,H-67,2)
   block(3*b,67,2*b,H-67,2)
   block(2*b,67,b,H*.36-67,1)
   block(2*b,H*.69,b,H*.31,1)
   for(let j=0;j<2;j++){
    let y=H*(.36+j*.165)
    const x=2*b,h=.165*H
    carcass(x,y,b,h,D-52)
    box(x+19,y+.06*H,14,b-38,9,D-93,0,light)
    const first=g.children.length
    box(x,y+2,D-51,b,h-4,22,2)
    box(x+34,y+.018*H,D-29,b-68,H*.099,6,3,light)
    box(x+44,y+.125*H,D-29,b-88,18,29,3)
    moving(first,{kind:'fold',label:j?'上烤箱门':'下烤箱门',axis:'x',angle:88,pivot:point(x,y+2,D-29)})
   }
 }else if(X==='floating'){
   box(0,0,0,W,H,46,6)
   for(let i=1;i<=3;i++)box(i*W/4,0,46,5,H,9)
   block(0,H*.33,W,H*.32,3)
   decor(W*.089,H*.65,D*.62,W*.38,H*.32,0)
 }
 g.name=sample?fronts[style]+'柜':ref.name;return g
}
