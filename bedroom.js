import {joinery} from './casework.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export function make(id,v){
 const group=new T.Group()
 const {caseBox,tray}=joinery(group)
 const plaster=new T.MeshStandardMaterial({color:0xf0efeb,roughness:.88})
 function mesh(geo,x,y,z){const m=new T.Mesh(geo,plaster);m.position.set(x,y,z);group.add(m);return m}
 function box(x,y,z,w,h,d,r=.006){return mesh(new RoundedBoxGeometry(w,h,d,2,r),x,y,z)}
 function post(x,y,z,r,h,r0=r){return mesh(new T.CylinderGeometry(r,r0,h,28),x,y,z)}
 function turned(y,profile,x=0,z=0){return mesh(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),56),x,y,z)}
 function feet(w,d,h){for(let a of [-1,1])for(let b of [-1,1]){
  const leg=post(a*w/2,h/2,b*d/2,.019,h+.003,.012);leg.rotation.z=a*.105;leg.rotation.x=-b*.095
 }}
 if(id===18){
   box(0,.04,0,.461,.08,.365,.012)
   caseBox(0,.077,.184,.53,.38,.4)
   for(let i=0;i<2;i++){
     const face=box(0,.175+.181*i,.203,.52,.173,.035,.012)
     tray([face],0,.11+.181*i,.1855,.478,.123,.351,i?'上抽屉':'下抽屉')
   }
   box(0,.473,0,.544,.032,.45,.012)
 }else if(id===19||id===26){
   const w=v,d=id===19?.439:.373
   if(id===19){
    feet(w-.156,d-.124,.266)
    box(0,.281,0,w-.018,.038,d-.022,.014)
    box(0,.362,0,w,.13,d,.048)
   }else{
    for(let a of [-1,1])box(a*(w/2-.038),.169,0,.052,.338,d-.012,.01)
    box(0,.086,0,w-.091,.028,d-.059)
    box(0,.342,0,w,.043,d,.011)
    box(-w*.079,.401,0,w*.805,.086,d-.012,.03)
   }
 }else if(id===20){
   const w=v
   for(let i of [-1,1])post(-w/2+.071,.347,.17*i,.019,.694,.014)
   box(w/2-.191,.034,0,.305,.068,.384,.01)
   const x0=w/2-.191
   caseBox(x0,.067,.202,.366,.627,.432)
   for(let i=0;i<3;i++){
     const face=box(x0,.162+i*.194,.217,.357,.185,.027,.009)
     tray([face],x0,.096+i*.194,.2035,.316,.139,.39,['下抽屉','中抽屉','上抽屉'][i])
   }
   caseBox(-.18,.6055,.201,w-.404,.095,.427,.009)
   tray([box(-.18,.653,.214,w-.41,.089,.02,.005)],-.18,.621,.204,w-.44,.062,.373,'梳妆浅抽')
   box(0,.72,0,w,.052,.506,.016)
   post(-.14,.869,-.191,.014,.249)
   const x=-.14,y=1.111
   mesh(new T.CylinderGeometry(.286,.286,.03,64),x,y,-.196).rotation.x=Math.PI/2
   mesh(new T.TorusGeometry(.281,.0125,10,64),x,y,-.181)
   turned(.746,[[0,0],[.098,0],[.113,.015],[.111,.026],[.104,.026],[.092,.011],[0,.011]],w/2-.172,.011)
 }else if(id===21){
   turned(0,[[0,0],[.141,0],[.152,.012],[.151,.023],[.095,.045],[.072,.097],[.058,.22],[.082,.266],[.141,.298],[.159,.302],[0,.302]])
   turned(.295,[[0,0],[.148,0],[.179,.006],[.201,.02],[.21,.046],[.21,.096],[.204,.118],[.183,.14],[.119,.148],[0,.151]])
 }else if(id===25){
   box(0,.811,0,v,.058,.38,.022)
   box(0,.761,0,v-.038,.04,.336,.012)
   for(let a of [-1,1]){
    let x=a*(v/2-.174)
    box(x,.37,0,.096,.744,.29,.034).rotation.y=a*.27
    box(x,.018,0,.184,.036,.343,.016)
   }
 }else throw Error('Unknown bed room item '+id)
 return group
}
