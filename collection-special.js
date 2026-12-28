// Original storage for residential hobbies. All dimensions are laid out
// explicitly from the edited panel edges, in millimetres.
import * as T from 'three'
import {articulate} from './kinematics.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const program=[
 ['cha','茶饼藏品墙','茶室',2520,2260,443],
 ['gallery','连廊博古格','书房',2990,2380,433],
 ['ink','书画卷轴案柜','书房',2530,1030,812],
 ['plants','双层玻璃花房','阳台',1920,2140,630],
 ['pet','猫道与猫窝柜','客厅',2060,2030,514],
 ['scroll','画框插槽柜','书房',1340,1330,791],
 ['coffee','咖啡豆罐分装柜','餐厨',1240,1900,430],
 ['weights','瑜伽垫与球收纳架','健身',1240,1570,582],
 ['parcel','快递暂存换鞋柜','玄关',1040,880,455],
 ['wrap','手作线轴柜','书房',865,1110,350],
 ['seed','育苗抽盘架','阳台',835,1210,465],
 ['leash','宠物用品备餐柜','家政',920,970,501]
]
export const units=program.map(([code,name,category,width,height,depth],i)=>({
 id:'hobby-'+code,name,category,width,height,depth,base:0,tier:['高定','中定','基础'][i>>2],collection:'cabinets',special:true
}))
export function createUnit(id,W,H,D){
 const kind=id.slice(6),g=new T.Group(),white=new T.MeshStandardMaterial({color:0xfafaf9}),glass=new T.MeshStandardMaterial({transparent:true,opacity:.25})
 const t=18
 g.scale.setScalar(.001)
 function add(geo,x,y,z,mat=white){
   const mesh=new T.Mesh(geo,mat);mesh.position.set(x-W/2,y,z-D/2);g.add(mesh);return mesh
 }
 const panel=(x,y,z,w,h,d,mat)=>add(new RoundedBoxGeometry(w,h,d,1,Math.min(2.8,w*.35,h*.35,d*.35)),x,y,z,mat)
 const cyl=(x,y,z,r,h,b=r,n=20)=>add(new T.CylinderGeometry(b,r,h,n),x,y,z)
 const disk=(x,y,z,r,h,n=20)=>{const obj=cyl(x,y,z,r,h,r,n);obj.rotation.x=Math.PI/2;return obj}
 const oval=(x,y,z,r,h,d)=>{const m=add(new T.SphereGeometry(1,14,10),x,y,z);m.scale.set(r,h,d);return m}
 const repeat=(n,f)=>{for(let i=0;i<n;i++)f(i,(i+.5)/n)}
 const frame=()=>{
   for(const x of [t/2,W-t/2])panel(x,H/2,D/2,t,H,D)
   for(const y of [t/2,H-t/2])panel(W/2,y,D/2,W-2*t,t,D)
 }
 const shelf=(top,x1=t,x2=W-t,d=D-14)=>panel((x1+x2)/2,top-9,d/2+5,x2-x1,18,d)
 const door=(x1,x2,y1,y2,mat=white)=>panel((x1+x2)/2,(y1+y2)/2,D-12,x2-x1-4,y2-y1-4,17,mat)
 const back=()=>panel(W/2,H/2,6,W-2*t,H-2*t,12)
 // These builders use the root's local millimetres. The handles, sides,
 // floor and contents of a tray share one joint.
 const mark=()=>g.children.length
 const pull=(at,label,d)=>articulate(g.children.slice(at),{kind:'drawer',label,delta:[0,0,d]})
 const hinge=(at,x,z,right,label='柜门')=>articulate(g.children.slice(at),{
   kind:'hinge',label,axis:'y',angle:right?90:-90,pivot:[x-W/2,0,z-D/2]})
 const tray=(x,y,z,w,h,d)=>{
   const th=Math.min(h*.25,11)
   panel(x,y+th*.5,z,w,th,d)
   panel(x,y+(h+th)*.5,z-(d-th)*.5,w,h-th,th)
   for(const side of [-1,1])panel(x+side*(w-th)*.5,y+(h+th)*.5,z+th*.5,th,h-th,d-th)
 }
 const drawer=(x1,x2,y1,y2,length,label='底抽')=>{
   const at=mark(),x=(x1+x2)/2,y=label==='底抽'?y2-54:(y1+y2)/2
   door(x1,x2,y1,y2)
   panel(x,y,D-2,length,label==='底抽'?9:14,4)
   tray(x,y1+13,D*.5,x2-x1-25,Math.min((y2-y1)*.67,197),D-42)
   pull(at,label,(D-42)*.8)
 }
 const low=(y,n)=>{
   shelf(y)
   repeat(n,i=>{
     const w=(W-2*t)/n
     if(i)panel(t+i*w,y/2,D/2,14,y-2*t,D-48)
     drawer(t+i*w,t+(i+1)*w,t,y-t,Math.min(w*.64,183))
   })
 }
 const box=(x,y,z,w,h,d)=>{
   panel(x,y+h/2,z,w,h,d);panel(x,y+h+6,z,w+5,12,d+5);panel(x,y+h*.6,z+d/2+4,w*.22,12,9)
 }
 const plant=(x,y,z,r)=>{
   cyl(x,y+r*.48,z,r*.72,.96*r,r)
   repeat(6,(i,u)=>{
     let a=Math.PI*2*u,m=oval(x+r*.56*Math.sin(a),y+r*1.57,z+r*.56*Math.cos(a),r*.3,r*1.07,r*.09)
     m.rotation.order='YXZ';m.rotation.set(.21+i*.052,a,0)
   })
 }
 frame()
 if(!['plants','gallery','weights','seed'].includes(kind))back()
 switch(kind){
 case 'cha':{
   const b=H*.26,step=(H-b-t)/4,w=(W-t*2)/6
   low(b,4)
   repeat(4,(j)=>{
     const y=b+j*step
     if(j)shelf(y)
     repeat(6,(i,u)=>{
       const x=t+(W-t*2)*u,r=Math.min(w,step-18)*.38
       if(i)panel(x-w/2,y+(step-18)/2,D/2,t,step-18,D*.85)
       panel(x,y+19,D*.56,r*1.46,38,93)
       disk(x,y+r+28,D*.56,r,44,28);disk(x,y+r+28,D*.56+24,r*.54,7,24)
     })
   })
   break
 }
 case 'gallery':{
   const w=(W-2*t)/5
   repeat(5,(i,u)=>{
     const x=t+w*i,n=[3,4,2,4,3][i],dy=(H-2*t)/n
     if(i)panel(x,H/2,D/2,t,H-2*t,D-7)
     repeat(n,(j)=>{
       let y=t+j*dy,r=Math.min(w*.17,D*.21,dy/5)
       if(j)shelf(y,x,x+w)
       cyl(x+w/2,y+.94*r,D*.48,r*.56,r*1.88,r,22);cyl(x+w/2,y+2.2*r,D*.48,r,.64*r,r*.44)
       cyl(x+w/2,y+2.7*r,D*.48,r*.44,.37*r)
       if(j===1)panel(x+w/2,y+dy*.53,D*.15,w-30,dy*.81,12,glass)
     })
   })
   break
 }
 case 'ink':{
   const b=H*.47,rx=W*.39,r=Math.min((H-b-t)/8,rx/23)
   panel(rx,(H+b-t)/2,D/2,t,H-b-t,D-30);shelf(b)
   repeat(3,i=>drawer(rx+10,W-t,b+(H-b-t)*i/3,b+(H-b-t)*(i+1)/3,305,'书画平抽'))
   repeat(3,(j)=>repeat(10,(i,u)=>{
     const x=t+10+(rx-t-27)*u,y=b+r+2*r*j
     disk(x,y,D*.5,r,D*.82,16);disk(x,y,D*.92,r*.33,D*.055,14)
   }))
   repeat(4,i=>{
     const at=mark(),w=(W-2*t)/4,x=t+i*w,right=i%2===1
     door(x,x+w,t,b-t)
     hinge(at,right?x+w-2:x+2,D-3.5,right)
     if(i===2)panel(x,b/2,D/2,t,b-2*t,D-48)
   })
   break
 }
 case 'plants':case 'seed':{
   const enclosed=kind==='plants',n=enclosed?2:4,dy=(H-2*t)/n
   repeat(n,(j)=>{
     const y=t+j*dy;if(j)shelf(y,t,W-t,D-49)
     if(enclosed){
       repeat(5,(i,u)=>plant(t+u*(W-2*t),y,D*.49,Math.min(136,W*.063,D*.21)))
       panel(W/2,y+dy-45,D*.5,W-102,57,136)
     }else{
       const at=mark()
       tray(W/2,y+2,D/2-12,W-2*t-9,57,D-64)
       repeat(5,(i,u)=>{
         cyl(t+u*(W-2*t),y+61,D*.46,42,96,57)
         cyl(t+u*(W-2*t),y+109,D*.46,61,13)
       })
       panel(W/2,y+41,D-35,W-2*t-6,78,t)
       pull(at,'育苗抽盘',(D-64)*.79)
     }
   })
   if(enclosed){
     panel(W/2,H/2,7,W-2*t,H-2*t,10,glass)
     repeat(3,(i,u)=>{
       const at=mark(),w=(W-2*t)/3,x=t+u*(W-2*t),right=i===2
       panel(x,H/2,D-7,w-4,H-2*t-4,10,glass)
       panel(x,H/2,D-24,28,H-2*t-4,27)
       hinge(at,x+(right?1:-1)*(w/2-2),D-2,right,'花房玻璃门')
     })
   }
   break
 }
 case 'pet':{
   const b=H*.27
   low(b,4)
   for(let i=0;i<4;i++){
     const x=i%2?.69:.32,y=b+(i+1)*(H-b-t)/5
     shelf(y,x*W-W*.259,x*W+W*.259)
     cyl(x*W,y-(H-b-t)/10-8,D*.36,54,(H-b-t)/5-16)
     if(i===2){
       const r=Math.min(H*.082,D*.274)
       const m=add(new T.TorusGeometry(r,17,10,40),W*x,y+r+16,D*.67)
       panel(W*x,y+22,D*.5,r*1.62,44,D*.61)
     }else oval(x*W,y+38,D*.49,W*.151,45,D*.29)
   }
   break
 }
 case 'scroll':{
   const b=.29*H;low(b,3)
   const w=(W-2*t)/10
   repeat(10,(i,u)=>{
     const x=t+(W-2*t)*u,dh=(H-b)*(.58+i%4*.09)
     if(i)panel(x-w/2,b+(H-b-t)/2,D*.47,15,H-b-t,D*.85)
     panel(x,b+dh/2,D*.47,24,dh,D*.72);panel(x,b+dh/2,D*.47,28,dh-38,D*.68)
   })
   break
 }
 case 'coffee':case 'wrap':{
   const big=kind==='coffee',b=H*.28,dy=(H-t-b)/4,n=big?5:6
   low(b,big?3:2)
   repeat(4,(j)=>{
     const y=b+j*dy;if(j)shelf(y)
     repeat(n,(_,u)=>{
       const x=t+u*(W-2*t),r=Math.min((W-2*t)/n*.35,dy*.235)
       if(big){
         cyl(x,y+dy*.27,D*.54,r,dy*.54);cyl(x,y+dy*.59,D*.54,r,dy*.1,.47*r)
         cyl(x,y+dy*.68,D*.54,.56*r,dy*.08)
       }else{
         cyl(x,y+dy*.34,D*.6,r*.77,dy*.68);for(const k of [.04,.64])cyl(x,y+k*dy,D*.6,r,dy*.08)
       }
     })
   })
   break
 }
 case 'weights':{
   const b=H*.52;shelf(b)
   repeat(5,(i,u)=>{const r=Math.min(W*.082,D*.21)
     cyl(t+u*(W-2*t),b+(H-b)*.42,D*.53,r,(H-b)*.84)
     cyl(t+u*(W-2*t),b+(H-b)*.84,D*.53,r*.46,6)})
   repeat(2,(i,u)=>{const r=Math.min(D*.443,W*.214);oval(t+u*(W-2*t),t+r,D/2,r,r,r)})
   panel(W/2,154,D-31,W-2*t,28,36)
   break
 }
 case 'parcel':{
   let y=H*.41;low(y,3)
   repeat(3,(i,u)=>{const w=(W-2*t)/3
     if(i)panel(t+i*w,(H-t+y)/2,D*.5,15,H-t-y,D*.9)
     box(t+u*(W-2*t),y,D*.52,w*.78,(H-y)*(.44+i*.1),D*.67)})
   break
 }
 case 'leash':{
   const b=H*.32;shelf(b);shelf(H*.72)
   repeat(2,(i,u)=>{
     const x=W*u,r=Math.min(128,D*.26)
     const at=mark()
     const mid=t+u*(W-2*t),d=D*.79
     panel(mid,t+8,D*.47,(W-2*t)/2-12,16,d)
     panel(mid,t+22,D*.47+d/2-8,(W-2*t)/2-12,12,16)
     cyl(x,t+60,D*.47,r*.68,88,r);cyl(x,t+108,D*.47,r,12)
     pull(at,'喂食托盘',D*.69)
     box(x,b,D*.49,W*.4,H*.31,D*.67)
   })
   repeat(5,(i,u)=>{disk(t+u*(W-2*t),H*.9,D*.36,14,D*.7);add(new T.TorusGeometry(H*.063,7,8,26),t+u*(W-2*t),H*.837+19,D*.55)})
   break
 }
 default:throw Error(id)
 }
 return g
}
