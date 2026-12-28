import {articulate} from './kinematics.js'
// Coordinates in millimetres, +Z front.
// All geometry is converted to metres before leaving the factory.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const groups = {
 '休闲椅':[
  ['canopy','屏翼高背转椅'], ['loop','悬带框架椅'], ['harbor','圆港圈椅'],
  ['sand','折面低坐椅'], ['stave','弧排木梳椅'], ['sling','斜撑吊带椅'],
  ['ribbon','折线扶手椅'], ['hearth','宽肩阅读椅'], ['basket','束丝座椅'],
  ['pivot','双片旋座椅']
 ],
 '摇椅':[['runner','雪橇摇椅'], ['sway','双环弓背摇椅']],
 '躺椅':[['reed','双轨软垫躺椅'], ['deck','条板露台躺椅'], ['shell','悬壳贵妃躺椅']],
 '餐椅':[
  ['fan','扇骨餐椅'], ['keel','脊骨扶手椅'], ['sheet','折壳餐椅'],
  ['float','悬臂餐椅'], ['fork','双叉腿餐椅'], ['yoke','半月扶手椅'],
  ['arch','拱背餐椅'], ['petal','缺口花瓣椅'], ['slip','裙座餐椅'], ['warp','弦背餐椅']
 ],
 '凳':[
  ['trivet','三足叠凳'], ['saddle','鞍面吧凳'], ['stem','单柱旋转吧凳'],
  ['spool','束腰脚凳'], ['step','阶梯踏凳'], ['fold','交叉折凳']
 ],
 '长凳':[
  ['bridge','双榀条板凳'], ['perch','托盘换鞋凳'], ['loggia','弧廊软凳'],
  ['gallery','悬挑画廊凳'], ['beam','贯梁双座凳']
 ],
 '餐桌':[
  ['obelisk','偏心双柱椭圆桌'], ['halo','束线圆桌'],
  ['trestle','斜撑长餐桌'], ['clover','三瓣小餐桌']
 ],
 '书桌':[['inlet','内湾书桌'], ['rail','悬架工作桌']],
 '茶几':[
  ['delta','三角玻璃茶几'], ['cage','线笼圆几'], ['terrace','阶台茶几'],
  ['crescent','月牙对几'], ['vault','双拱石几'], ['cross','十字桥几']
 ],
 '边几':[
  ['orbit','偏轴托盘几'], ['trolley','双层茶车'], ['lens','透镜边几'],
  ['flute','喇叭口茶几'], ['nest','弯框套几'], ['hook','提梁边几']
 ]
}
export const items=Object.entries(groups).flatMap(([category,rows])=>rows.map(([code,name])=>({
 id:'form-'+code,name,category,collection:'classics'
})))

const {sin,cos,PI,abs,min,max,sqrt,hypot}=Math
const pair=[-1,1], tau=2*PI, v=a=>new T.Vector3(...a)
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1),i))
const ring=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*tau/n,i))
const sp=(a,k)=>Math.sign(a)*Math.pow(abs(a),k)
const mix=(a,b,t)=>a+(b-a)*t
const white=new T.MeshStandardMaterial({color:0xf0efec,roughness:.85})
const glass=new T.MeshStandardMaterial({color:0xe0e5e6,roughness:.22,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide})

// A ring loft is always closed. Directed volume resolves mirrored profiles.
function loft(rows,closed=false){
 const n=rows[0].length,N=rows.length,points=rows.flat(2),ix=[]
 for(let j=0;j<N-(closed?0:1);j++)for(let i=0;i<n;i++){
   const l=j*n,k=(j+1)%N*n,b=(i+1)%n
   ix.push(l+i,k+i,k+b,l+i,k+b,l+b)
 }
 if(!closed)for(const end of [0,N-1]){
   const c=points.length/3
   for(let i=0;i<3;i++)points.push(rows[end].reduce((a,t)=>a+t[i],0)/n)
   for(let i=0;i<n;i++){
     const a=end*n+i,b=end*n+(i+1)%n
     if(end)ix.push(c,b,a);else ix.push(c,a,b)
   }
 }
 let volume=0
 for(let q=0;q<ix.length;q+=3){
   const a=ix[q]*3,b=ix[q+1]*3,c=ix[q+2]*3
   volume+=points[a]*(points[b+1]*points[c+2]-points[b+2]*points[c+1])
          +points[a+1]*(points[b+2]*points[c]-points[b]*points[c+2])
          +points[a+2]*(points[b]*points[c+1]-points[b+1]*points[c])
 }
 if(volume<0)for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]]
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geom.setIndex(ix)
 geom.computeVertexNormals()
 return geom
}

export function make(id){
 if(!items.some(m=>m.id===id))throw Error('Unknown study '+id)
 const key=id.slice(5), root=new T.Group()
 root.name=id
 function add(label,g,x=0,y=0,z=0,mat=white){
   const mesh=new T.Mesh(g,mat)
   mesh.name=label
   mesh.position.set(x,y,z)
   root.add(mesh)
   return mesh
 }
 function box(x,y,z,w,h,d,r=4,n=2){
   return add('Panel',new RoundedBoxGeometry(w,h,d,n,min(r,w*.49,h*.49,d*.49)),x,y,z)
 }
 function beam(a,b,width,depth,r=4){
   const ab=v(b).sub(v(a)),c=v(a).lerp(v(b),.5)
   const m=box(c.x,c.y,c.z,width,ab.length(),depth,r)
   m.quaternion.setFromUnitVectors(v([0,1,0]),ab.normalize())
   return m
 }
 function rod(a,b,r,R=r,n=16){
   const ab=v(b).sub(v(a)),c=v(a).lerp(v(b),.5)
   const m=add('Rail',new T.CylinderGeometry(R,r,ab.length(),n),c.x,c.y,c.z)
   m.quaternion.setFromUnitVectors(v([0,1,0]),ab.normalize())
   return m
 }
 // Continuous frame tube. The ring centres follow a centripetal spline;
 // flat ends are closed at the actual join with their supporting member.
 function tube(pts,r,steps=32,seg=12,closed=false){
   const curve=new T.CatmullRomCurve3(pts.map(v),closed)
   const {normals,binormals}=curve.computeFrenetFrames(steps,closed)
   const rows=seq(steps+1,(t,i)=>{
     const p=curve.getPointAt(t),radius=typeof r==='function'?r(t):r
     return ring(seg,a=>p.clone().addScaledVector(normals[i],radius*cos(a)).addScaledVector(binormals[i],radius*sin(a)).toArray())
   })
   if(closed)rows.pop()
   return add('Bent frame',loft(rows,closed))
 }
 // Bent timber strips and shaped shells. The YZ profile is a neutral
 // axis, with the transverse section rolled outward at both edges.
 function strip(x,pts,w,h,steps=34,curve=0,closed=false){
   const path=new T.CatmullRomCurve3(pts.map(([y,z])=>v([x,y,z])),closed)
   const wide=typeof w==='function'||w>150
   const rows=seq(steps+1,t=>{
     const p=path.getPointAt(t),u=path.getTangentAt(t),size=typeof w==='function'?w(t):w
     return ring(wide?36:16,a=>{
       const f=sp(cos(a),wide?.7:.5), d=sp(sin(a),.32)*h/2+curve*f*f
       return [x+f*size/2,p.y+u.z*d,p.z-u.y*d]
     })
   })
   if(closed)rows.pop()
   return add('Laminated strip',loft(rows,closed))
 }
 // Broad radiused corners in plan with a separate rolled edge in section.
 function top(x,y,z,w,h,d,r=45,e=4,mat=white,warp=null){
   r=min(w*.49,d*.49,r);e=min(h*.48,r*.8,e)
   const rows=[[-h/2,e],[-h/2+e*.12,e*.5],[-h/2+e*.43,e*.17],[-h/2+e,0],
     [h/2-e,0],[h/2-e*.43,e*.17],[h/2-e*.12,e*.5],[h/2,e]].map(([Y,trim])=>
     [0,1,2,3].flatMap(j=>seq(r<40?6:11,f=>{
       const t=(j+f)*PI/2
       const X=(j===0||j===3?1:-1)*(w/2-r)+(r-trim)*cos(t)
       const Z=(j<2?1:-1)*(d/2-r)+(r-trim)*sin(t)
       return warp?warp(X,Y,Z):[X,Y,Z]
     })))
   return add('Milled surface',loft(rows),x,y,z,mat)
 }
 function turn(x,z,profile,n=60,ratio=1,mat=white,warp=null){
   return add('Turned body',loft(profile.map(([y,r])=>ring(n,a=>{
      const k=warp?warp(a,y):1
      return [r*k*cos(a),y,r*k*sin(a)*ratio]
   }))),x,0,z,mat)
 }
 function disc(x,y,z,r,h,ratio=1,mat=white,warp=null){
   const a=y-h/2,b=y+h/2,e=min(h*.42,5)
   return turn(x,z,[[a,r-e],[a+.12*e,r-e*.5],[a+.44*e,r-.15*e],[a+e,r],
     [b-e,r],[b-.44*e,r-.15*e],[b-.12*e,r-e*.5],[b,r-e]],r<35?20:r<80?36:72,ratio,mat,warp)
 }
 function hoop(x,y,z,r,t,ratio=1,n=60){
   return add('Hoop',loft(ring(n,a=>ring(12,b=>[(r+t*cos(b))*cos(a),t*sin(b),(r*ratio+t*cos(b))*sin(a)])),true),x,y,z)
 }
 // Broad planes remain dominant over a restrained upholstered shoulder.
 function pad(x,y,z,w,h,d,shape=.43,bowl=0){
   const section=[[-1,.73],[-.985,.82],[-.947,.90],[-.86,.95],[-.7,.98],[-.5,.995],[-.25,.999],
    [.25,1],[.5,.995],[.7,.98],[.86,.95],[.947,.90],[.985,.82],[1,.70],[1.02,.5],[1.025,.24]]
   const rows=section.map(([s,k])=>ring(56,t=>[
     w*.5*k*sp(cos(t),shape),
     h*.5*s-(s>0?bowl*(1-k*k):0),d*.5*k*sp(sin(t),shape)]))
   return add('Upholstery',loft(rows),x,y,z)
 }
 // Wrap around a plan ellipse. Heights can vary independently of its sweep.
 function wrap(rx,rz,z0,arc,base,rise,drop,thick,lean=0,shape=.39){
   const rows=seq(43,t=>{
     const a=arc*(2*t-1),s=abs(2*t-1),bottom=base+6*s*s,high=rise-drop*sp(s,1.85)
     const u=min(1,t*18,(1-t)*18),shrink=sqrt(1-(1-u)*(1-u))*.9+.1
     return ring(24,b=>{
       const edge=sp(cos(b),shape)*thick*.5*shrink
       const y=(high+bottom)/2+sp(sin(b),shape)*((high-bottom)/2-(1-shrink)*min(18,thick/2))
       const spread=(y-bottom)*lean
       return [(rx+edge+spread*.38)*sin(a),y,z0-(rz+edge+spread)*cos(a)]
     })
   })
   return add('Backrest',loft(rows))
 }
 function legs(x,z,h,r=16,s=29,rz=r*1.25){
   for(const a of pair)for(const b of pair){
     rod([a*(x+s),5,b*(z+s)],[a*x,h,b*z],r,rz,20)
     disc(a*(x+s),4,b*(z+s),r*.85,8)
   }
 }
 function swivel(y,r,n=4){
   disc(0,y-13,0,100,26)
   turn(0,0,[[20,36],[31,44],[46,44],[58,35],[76,29],[y-25,29],[y-20,34],[y-17,42]],32)
   for(let i=0;i<n;i++){
     const a=2*PI*(i+.5)/n,x=r*sin(a),z=r*cos(a)
     rod([0,51,0],[x,19,z],18,11)
     disc(x,8,z,18,16)
   }
 }
 function column(x,z,h,r,neck=48,ratio=1){
   return turn(x,z,[[0,r*.88],[6,r*.97],[12,r],[18,r*.98],[24,r*.89],[32,r*.71],
     [45,r*.53],[66,r*.39],[94,r*.28],[h*.36,neck*1.06],[h*.54,neck],
     [h*.73,neck*1.07],[h*.83,neck*1.22],[h*.9,neck*1.46],[h-24,neck*2.25],
     [h-13,neck*2.9],[h-10,neck*3.1],[h,neck*3.1]],64,ratio)
 }
 function wires(y0,y1,bottom,waist,upper,count=18,r=5,oval=1){
   hoop(0,y0+r,0,bottom,r*1.28,oval);hoop(0,y1-r,0,upper,r*1.28,oval)
   for(let i=0;i<count;i++){
     const a=tau*i/count
     tube([[bottom,y0+r],[mix(bottom,waist,.66),mix(y0,y1,.23)],[waist,mix(y0,y1,.48)],
       [mix(waist,upper,.35),mix(y0,y1,.74)],[upper,y1-r]].map(([k,y])=>[k*sin(a),y,k*cos(a)*oval]),r,18,10)
   }
 }
 function rail(x,z0,depth,base,height,thick){
   const L=z0-depth/2,R=z0+depth/2
   return strip(x,[[base+22,L+52],[base,L+122],[base,R-106],[base+18,R-43],
    [base+85,R],[height-110,R],[height-33,R-25],[height,R-95],[height,L+85],
    [height-29,L+24],[height-104,L],[base+94,L]],56,thick,62,0,true)
 }
 function slats(w,n,depth,ht,thickness){
   for(let i=0;i<n;i++)top(0,ht,(i-(n-1)/2)*depth/n,w,thickness,depth/n-9,8,3)
 }
 function sled(x,h,z,t=13){
   return tube([[x,h,-z],[x,h,z-64],[x,h-15,z-15],[x,h-65,z],
    [x,72,z],[x,26,z-10],[x,t,z-60],[x,t,-z]],t,36)
 }
 function armRail(w,y,z0,reach,r){
   return tube(seq(11,f=>{
     const a=(f-.5)*3.62
     return [w*sin(a),y-50*abs(a/1.81)**2,z0-reach*cos(a)]
   }),r,36,16)
 }
 function deskDrawer(x,y,z,w,h,d,front){
   const z0=z-d/2,mid=(front+z0)/2
   for(const side of pair){
     box(x+side*(w-17)/2,y,mid,17,h,front-z0,3,1)
     box(x,y+side*(h-10)/2,mid,w-34,10,front-z0,3,1)
   }
   box(x,y,z0+7,w-34,h-20,14,3,1)
   const from=root.children.length
   box(x,y-h*.31,mid+10,w-66,9,front-z0-20,2,1)
   box(x,y,mid-(front-z0)/2+25,w-66,h*.61,10,2,1)
   for(const side of pair)box(x+side*(w-76)/2,y,mid+10,10,h*.61,front-z0-20,2,1)
   return from
 }
 let swivelStart
 // Lounge seating
 switch(key){
 case 'canopy':{
   swivel(315,353,5);swivelStart=root.children.length
   pad(0,327,-6,755,92,687,.77)
   wrap(361,327,-4,2.08,324,1050,472,76,.146,.55)
   pad(0,406,32,647,105,573,.64,8)
   pad(0,701,-258,500,86,473,.67).rotation.x=1.39
   break
 }
 case 'loop':{
   for(const a of pair){
     rail(a*338,0,665,22,584,38)
     for(const z of [-214,193])rod([a*338,577,z],[a*338,z<0?294:375,z],13)
   }
   for(const [z,y] of [[-214,295],[193,376]])rod([-341,y,z],[341,y,z],17)
   strip(0,[[835,-398],[815,-358],[708,-330],[422,-245],[349,-209],[330,-133],[373,80],[426,257],[426,319],[389,349]],t=>624-58*sin(PI*t),27,58,13)
   pad(0,412,58,551,65,444,.42).rotation.x=-.203
   break
 }
 case 'harbor':{
   legs(221,193,337,19,60,26)
   pad(0,337,0,730,110,687,.62)
   wrap(354,308,-3,2.18,302,763,200,83,.057)
   pad(0,408,56,623,116,549,.62,9)
   break
 }
 case 'sand':{
   pad(0,87,6,891,172,934,.38)
   pad(0,239,98,874,183,730,.43,12).rotation.x=-.085
   pad(0,441,-292,875,274,619,.41).rotation.x=1.25
   pad(0,466,-140,803,111,380,.45).rotation.x=1.23
   break
 }
 case 'stave':{
   legs(220,195,346,16,63,25)
   disc(0,344,0,354,52,.934)
   armRail(353,774,18,351,27)
   for(const [t,i] of seq(13,(f,i)=>[(f-.5)*3.62,i])){
     const s=sin(t),c=cos(t)
     rod([307*s,351,8-286*c],[351*s,773-50*(t/1.81)**2,18-351*c],i%3?11:16,i%3?10:17,16)
   }
   pad(0,394,46,566,83,512,.79,7)
   break
 }
 case 'sling':{
   for(const a of pair){
     const x=a*315
     beam([x,5.56,382],[x,840,-363],57,48,6)
     beam([x,12,-323],[x,441,340],47,54,7)
     rod([x-32,262,64],[x+32,262,64],20)
     tube([[x,444,328],[x,548,269],[x,576,194],[x,593,-144]],17)
   }
   for(const [y,z] of [[824,-348],[433,330],[277,-1]])rod([-321,y,z],[321,y,z],19)
   strip(0,[[817,-380],[849,-344],[822,-313],[654,-249],[362,-126],[307,-52],[306,14],[428,313],[453,337],[412,367]],538,25,55,24)
   pad(0,738,-272,493,78,139,.5).rotation.x=1.20
   break
 }
 case 'ribbon':{
   for(const s of pair){
     const x=s*337
     tube([[x,555,277],[x,560,-217],[x,543,-296],[x,473,-309],[x,378,-303],
      [x,337,-245],[x,337,225],[x,310,290],[x,223,301],[x,74,301],[x,20,257],[x,16,-290]],17,54)
     top(x,570,37,75,32,494,33,5)
   }
   for(const z of [-240,209])rod([-337,337,z],[337,337,z],16)
   rod([-337,536,-279],[337,536,-279],16)
   pad(0,397,18,637,114,584,.39,8)
   pad(0,611,-259,627,123,483,.45).rotation.x=1.425
   break
 }
 case 'hearth':{
   legs(259,228,279,23,32,26)
   top(0,278,1,742,81,670,89,14)
   pad(0,375,48,590,133,600,.42,7)
   for(const side of pair){
     pad(side*336,463,4,112,375,633,.44).rotation.z=-side*.063
   }
   pad(0,609,-281,682,163,738,.48).rotation.x=1.431
   pad(0,864,-240,547,84,171,.58).rotation.x=1.43
   break
 }
 case 'basket':{
   wires(0,336,297,182,308,20,6,.94)
   disc(0,345,0,339,36,.95)
   wrap(337,297,2,1.85,337,736,192,56,.135)
   pad(0,388,43,601,100,550,.82,7)
   break
 }
 case 'pivot':{
   swivel(303,338);swivelStart=root.children.length
   top(0,309,0,692,53,595,136,12).rotation.x=-.07
   pad(0,376,20,660,103,571,.47,5).rotation.x=-.07
   for(const s of pair){
     tube([[s*209,305,-68],[s*212,309,-231],[s*219,366,-325],[s*234,736,-397]],22)
     tube([[s*262,319,148],[s*332,380,145],[s*331,517,102],[s*302,547,-271]],15)
     top(s*327,554,-61,79,30,351,31)
   }
   pad(0,578,-311,666,106,303,.48).rotation.x=1.39
   pad(0,793,-368,578,120,177,.51).rotation.x=1.39
   break
 }
 case 'runner':{
   for(const s of pair){
     strip(s*329,[[95,-530],[58,-394],[26,-160],[21,19],[40,238],[102,488]],52,38,27)
     for(const b of pair){
       rod([s*330,38,b*245],[s*208,343,b*176],16,23)
       rod([s*330,38,b*245],[-s*207,336,b*153],8)
     }
   }
   top(0,337,0,682,54,568,144,15)
   pad(0,399,41,608,94,508,.57,9)
   wrap(317,292,9,1.947,317,831,246,42,.214)
   break
 }
 case 'sway':{
   for(const a of pair){
     strip(a*345,[[121,-478],[60,-279],[22,0],[57,281],[120,462],[355,364],[533,284],
      [571,205],[575,-38],[589,-239],[536,-283],[320,-376]],58,36,64,0,true)
   }
   for(const [y,z] of [[346,366],[370,-351]])rod([-348,y,z],[348,y,z],21)
   strip(0,[[908,-377],[882,-339],[474,-246],[345,-184],[323,-45],[356,288],[383,348],[348,387]],610,45,48,9)
   beam([0,376,-355],[0,369,-163],248,43)
   pad(0,393,74,600,92,563,.44,5).rotation.x=-.085
   break
 }
 case 'reed':{
   for(const a of pair){
     const x=a*334
     tube([[x,750,-798],[x,525,-576],[x,303,-276],[x,266,-119],[x,384,277],[x,377,411],[x,241,863]],21,52)
     beam([x,276,-207],[x,13,-513],56,49)
     beam([x,385,355],[x,7.72,596],56,49)
     beam([x,190,-295],[x,190,482],33,44)
   }
   for(const [y,z] of [[705,-757],[282,-224],[378,271],[261,807]])rod([-351,y,z],[351,y,z],22)
   strip(0,[[802,-781],[541,-517],[359,-263],[324,-129],[448,273],[441,397],[299,879]],608,96,62,11)
   rod([-278,761,-628],[278,761,-628],75,75,40)
   break
 }
 case 'deck':{
   for(const a of pair){
     const x=a*349
     for(const b of pair)beam([x,7,b*675],[x,289,b*629],68,49)
     beam([x,275,-850],[x,275,892],52,65)
     beam([x,306,-284],[x,777,-852],53,49)
     beam([x,268,-740],[x,647,-712],43,41)
   }
   for(let j=0;j<14;j++)box(0,319,-238+87*j,737,31,75,6,1)
   for(let j=0;j<8;j++)box(0,364+j*60,-300-j*72,737,31,82,6,1).rotation.x=.695
   pad(0,745,-671,615,90,178,.45).rotation.x=.695
   break
 }
 case 'shell':{
   for(const a of pair){
     const x=a*314
     strip(x,[[57,-659],[25,-581],[25,434],[65,513],[284,570],[318,446],[294,-366],
      [255,-564],[99,-656]],82,48,45,0,true)
   }
   for(const [y,z] of [[308,-430],[349,497]])rod([-322,y,z],[322,y,z],34)
   strip(0,[[785,-857],[774,-778],[512,-632],[354,-456],[336,-143],[384,431],[375,671],[298,868]],t=>742-123*t,57,63,34)
   pad(0,430,155,612,101,1319,.37,11).rotation.x=-.069
   pad(0,602,-619,620,116,533,.45).rotation.x=.958
   break
 }
 // Dining chairs
 case 'fan':{
   legs(169,159,428,14,45,21)
   top(0,439,0,493,40,475,160,9)
   tube(seq(15,t=>{const s=t*2-1;return [271*s,878-31*s*s,-261+95*s*s]}),22,32,20)
   for(let i=-4;i<=4;i++){
     const s=i/4
     rod([148*s,445,-182+46*s*s],[248*s,877-27*s*s,-261+78*s*s],9,12)
   }
   for(const s of pair)rod([s*190,226,181],[s*190,226,-181],13)
   rod([-192,226,0],[192,226,0],13)
   break
 }
 case 'keel':{
   legs(177,154,419,17,48,21)
   disc(0,429,0,248,38,.95)
   pad(0,455,14,435,48,406,.78,6)
   armRail(266,792,10,260,21)
   for(const s of pair){
     tube([[s*171,399,-144],[s*180,456,-148],[s*203,610,-150],[s*242,780,-108]],19,24)
     tube([[s*205,401,82],[s*247,512,80],[s*268,674,71],[s*258,748,65]],16,23)
   }
   strip(0,[[408,-181],[470,-217],[651,-227],[788,-248]],t=>89+72*t,31,23,-12)
   break
 }
 case 'sheet':{
   legs(153,146,407,17,65,24)
   for(const a of pair)for(const b of pair)rod([a*172,289,b*166],[-a*165,404,b*160],6)
   top(0,406,0,404,37,381,84,8)
   strip(0,[[857,-256],[808,-241],[635,-204],[477,-186],[438,-143],[437,24],[445,176],[425,237]],t=>456-107*sin(PI*t)**2+44*t,23,49,32)
   pad(0,469,48,418,53,353,.71,10)
   break
 }
 case 'float':{
   for(const a of pair){
     sled(a*227,408,193)
     tube([[a*222,404,108],[a*222,406,-139],[a*222,440,-199],[a*222,570,-210],[a*222,781,-256]],13,33)
   }
   rod([-226,14,-193],[226,14,-193],13)
   top(0,434,0,487,39,451,49,7)
   top(0,454,4,417,12,386,32,4)
   top(0,692,-217,486,41,248,42,7).rotation.x=1.392
   top(0,696,-194,421,13,183,29,5).rotation.x=1.392
   break
 }
 case 'fork':{
   for(const a of pair){
     const x=a*184
     beam([x,7,-227],[x,425,78],49,51)
     beam([x,7,227],[x,425,-78],49,51)
     beam([x,418,153],[x,418,-169],57,47)
     beam([x,413,-132],[x,767,-244],35,57)
   }
   rod([-218,314,0],[218,314,0],14)
   pad(0,459,0,500,79,474,.42,6)
   wrap(303,155,-82,.913,612,835,69,54,.136)
   break
 }
 case 'yoke':{
   legs(169,154,425,15,38,24)
   top(0,421,7,542,61,470,93,14)
   pad(0,466,32,474,73,418,.57,6)
   for(const a of pair){
     tube([[a*215,424,128],[a*239,482,124],[a*248,626,102]],20,20,16)
     beam([a*157,435,-151],[a*186,699,-164],33,41)
   }
   wrap(244,250,34,1.944,602,822,144,61,.135)
   break
 }
 case 'arch':{
   legs(154,142,415,14,44,19)
   disc(0,435,0,226,44,.973)
   hoop(0,222,0,180,12,.92,52)
   for(const a of pair)for(const s of pair)rod([a*138,222,s*105],[a*172,222,s*159],11)
   tube([[-185,428,-97],[-192,618,-128],[-178,788,-200],[-118,856,-231],[0,882,-251],
     [118,856,-231],[178,788,-200],[192,618,-128],[185,428,-97]],18,53,18)
   tube([[-178,676,-150],[-100,658,-198],[0,651,-223],[100,658,-198],[178,676,-150]],18,23,16)
   for(const s of pair)rod([s*92,658,-203],[s*102,857,-232],11)
   break
 }
 case 'petal':{
   column(0,0,409,229,30)
   pad(0,437,0,506,83,474,.69,8)
   for(const s of pair){
     const m=wrap(236,208,5,.894,411,805,146,38,.17,.55)
     m.rotation.y=s*.943
   }
   break
 }
 case 'slip':{
   legs(171,148,317,17,38,26)
   pad(0,374,0,483,167,472,.38,4)
   pad(0,690,-205,466,104,546,.47).rotation.x=1.421
   for(const s of pair)pad(s*218,506,-87,58,208,264,.53).rotation.x=-.19
   break
 }
 case 'warp':{
   legs(157,147,413,9,51,13)
   pad(0,441,0,491,72,453,.55,8)
   const span=t=>[246*t,804-38*t*t,-252+94*t*t]
   tube(seq(12,t=>span(t*2-1)),14,34)
   for(let j=-7;j<=7;j++){
     const f=j/7
     tube([[197*f,414,-163+67*f*f],[173*f,580,-223+50*f*f],span(f)],5,14,9)
   }
   break
 }
 // Stools
 case 'trivet':{
   for(let i=0;i<3;i++){
     const m=strip(0,[[0,213],[274,184],[356,164],[394,131],[406,61],[406,20]],68,33,31)
     m.rotation.y=i*tau/3
   }
   disc(0,435,0,193,42)
   pad(0,468,0,350,38,350,1,8)
   break
 }
 case 'saddle':{
   legs(159,122,687,14,48,25)
   for(const b of pair)rod([-192,231,b*154],[192,231,b*154],15)
   for(const a of pair)rod([a*184,341,148],[a*184,341,-148],13)
   top(0,687,0,398,57,314,64,8)
   strip(0,[[790,-235],[748,-178],[720,-95],[708,0],[720,95],[748,178],[790,235]],t=>352-59*sin(PI*t),45,38,8).rotation.y=PI/2
   break
 }
 case 'stem':{
   column(0,0,677,246,29)
   hoop(0,247,0,179,13)
   for(let i=0;i<3;i++)rod([0,237,0],[179*sin(tau*i/3),247,179*cos(tau*i/3)],11)
   swivelStart=root.children.length
   disc(0,690,0,228,31,.94)
   pad(0,730,4,423,77,394,.76,8)
   wrap(218,206,4,1.52,682,874,108,41,.15)
   break
 }
 case 'spool':{
   wires(0,352,216,123,221,16,7)
   pad(0,389,0,484,110,484,1,4)
   break
 }
 case 'step':{
   for(const s of pair){
     const x=182*s
     strip(x,[[3.77,-174],[383,-161],[434,-143],[444,-86],[443,49],[406,82],[6,134]],61,32,44)
     strip(x,[[212,73],[212,252],[183,295],[5,319]],49,34,27)
   }
   top(0,468,-49,463,35,313,61,7)
   top(0,232,221,441,33,194,47,7)
   rod([-184,175,-169],[184,175,-169],17)
   break
 }
 case 'fold':{
   for(const a of pair){
     const x=a*230
     beam([x,15,-173],[x,423,175],39,48)
     beam([x-a*44,15,173],[x-a*44,423,-175],39,48)
     rod([x+a*24,217,0],[x-a*69,217,0],19)
   }
   for(const s of pair){
     rod([-245,422,173*s],[245,422,173*s],22)
     rod([-239,19,173*s],[239,19,173*s],19)
   }
   strip(0,[[392,-190],[429,-189],[446,-174],[410,-72],[399,0],[410,72],[446,174],[429,189],[392,190]],404,17,35,4)
   break
 }
 // Benches
 case 'bridge':{
   slats(1750,8,489,417,38)
   for(const s of pair){
     const x=s*628
     beam([x,377,-238],[x,377,238],67,48)
     tube([[x,377,-211],[x+s*66,45,-176],[x+s*72,18,-139],[x+s*72,18,139],[x+s*66,45,176],[x,377,211]],17,36)
     for(const z of [-132,132])rod([x+s*66,57,z],[x-s*230,381,z],11)
   }
   for(const z of [-132,132])beam([-647,377,z],[647,377,z],32,47)
   break
 }
 case 'perch':{
   for(const a of pair)for(const b of pair){
     const m=strip(0,[[0,193],[289,173],[337,151],[359,91],[359,10]],71,43,31)
     m.rotation.y=b<0?PI:0
     m.position.x=a*518
   }
   top(0,396,0,1420,43,461,72,8)
   pad(-209,448,0,983,83,442,.39)
   disc(490,427,0,191,24)
   hoop(490,449,0,182,12)
   break
 }
 case 'loggia':{
   for(const a of pair)for(const b of pair){
     rod([a*623,4,b*197],[a*587,304,b*176],22,33)
     disc(a*623,4,b*197,18,8)
   }
   top(0,299,0,1454,68,457,135,17)
   pad(0,383,0,1358,129,419,.39,6)
   for(const s of pair){
     pad(s*689,441,0,104,305,445,.54).rotation.z=-s*.162
   }
   break
 }
 case 'gallery':{
   for(const a of pair)for(const b of pair){
     const x=a*768
     tube([[x,382,b*11],[x,382,b*155],[x-a*16,363,b*181],[x-a*136,55,b*181],
       [x-a*179,19,b*181],[x-a*392,19,b*181]],18,36)
     rod([a*380,20,b*181],[0,20,b*181],18)
   }
   top(0,409,0,1710,44,453,96,8)
   for(const s of pair)pad(s*414,455,0,819,57,428,.34,6)
   break
 }
 case 'beam':{
   beam([-910,316,0],[910,316,0],122,120,9)
   for(const s of pair){
     const x=s*584
     top(x,385,0,635,35,525,113,9)
     pad(x,438,0,607,88,500,.47,14)
     for(const a of pair){
       beam([x,336,a*37],[x+56*s,16,a*228],65,64,8)
       rod([x,363,a*177],[x,181,a*139],15)
     }
   }
   top(0,401,0,493,74,489,54,8)
   top(0,444,0,454,29,442,42,6)
   break
 }
 // Dining tables and work desks
 case 'obelisk':{
   disc(0,748,0,1170,54,.456)
   for(const s of pair)column(s*528,-58*s,724,407,82,.83)
   top(0,700,0,1497,49,371,168,11)
   break
 }
 case 'halo':{
   wires(0,707,466,211,456,24,9)
   disc(0,717,0,540,32)
   disc(0,752,0,784,43,1,glass)
   break
 }
 case 'trestle':{
   top(0,732,0,2110,58,928,57,12)
   for(const a of pair){
     const x=a*735
     top(x,670,0,107,75,794,27,7)
     for(const b of pair){
       beam([x+53*a,14,b*390],[x,679,b*136],95,72,8)
       rod([x,388,235*b],[x,388,0],38)
       rod([x-112,389,b*167],[x+112,389,b*167],18)
     }
   }
   beam([-851,388,0],[851,388,0],86,87,8)
   for(const a of pair){
     rod([a*722,384,0],[a*178,683,0],22)
     top(a*192,685,0,226,47,132,28,6)
     for(const z of [-276,276]){
       beam([a*751,630,z],[a*751,697,z],51,55)
       rod([a*784,666,z],[a*794,666,z],18,16,24)
     }
   }
   for(const z of [-203,203])beam([-738,666,z],[738,666,z],63,80,6)
   break
 }
 case 'clover':{
   const outline=a=>1+.117*sin(3*a)
   disc(0,734,0,609,53,1,white,outline)
   for(let j=0;j<3;j++){
     const a=j*tau/3
     const x=sin(a),z=cos(a)
     rod([393*x,11,393*z],[267*x,697,267*z],39,59,36)
     disc(399*x,8,399*z,35,16)
     disc(267*x,693,267*z,118,34)
     rod([278*x,634,278*z],[0,638,0],27,26,24)
   }
   break
 }
 case 'inlet':{
   // The perimeter is sampled continuously, including the concave writing edge.
   const rows=[[-37,9],[-35,4],[-30,1],[-25,0],[25,0],[30,1],[35,4],[37,9]].map(([y,k])=>
     ring(116,a=>{
       const x=sp(cos(a),.38),z=sp(sin(a),.38)
       return [x*(973-k),y,(407-k)*z+282*x*x+33*x]
     }))
   add('Curved desk',loft(rows),0,716,0)
   for(const a of pair){
     const x=a*708
     turn(x,134+a*24,[[0,164],[8,177],[28,184],[109,166],[328,141],[480,132],[643,156],[666,181],[682,181]],64,1.46)
     top(x,661,153,442,35,527,124,8)
   }
   const start=deskDrawer(-66,623,-122,713,118,442,96)
   top(-66,617,105,654,85,18,9,3)
   top(-67,618,122,228,14,24,11,4)
   articulate(root.children.slice(start),{kind:'drawer',label:'书桌抽屉',delta:[0,0,346]})
   break
 }
 case 'rail':{
   top(0,733,0,1650,44,744,33,7)
   for(const s of pair){
     const x=s*693
     tube([[x,712,271],[x,712,-272],[x,698,-326],[x,628,-346],[x,69,-312],
      [x,29,-274],[x,22,318]],23,43)
     rod([x,76,-312],[x,712,148],14)
     tube([[x,635,-335],[x,742,-387],[x,939,-387],[x,956,-318],[x,956,-179]],15,31)
   }
   top(0,978,-274,1548,32,249,23,5)
   tube([[-694,23,307],[-614,22,315],[614,22,315],[694,23,307]],22,12)
   const start=deskDrawer(370,638,-11,493,153,552,261)
   box(370,639,271,452,122,19)
   articulate(root.children.slice(start),{kind:'drawer',label:'书桌抽屉',delta:[0,0,435]})
   break
 }
 // Low tables
 case 'delta':{
   disc(0,394,0,677,32,.76,glass,a=>1+.146*cos(3*a+.63))
   for(const s of pair){
     const m=strip(0,[[8,-291],[29,-159],[130,-47],[316,119],[361,203],[361,370]],182,48,40,5)
     m.rotation.y=s>0?1.17:-.49
     m.position.x=s*116
     const n=strip(0,[[14,365],[13,180],[48,121],[128,57],[294,-66],[360,-142],[360,-244]],112,48,41)
     n.rotation.y=m.rotation.y
     n.position.x=s*116
   }
   break
 }
 case 'cage':{
   wires(0,342,398,284,443,22,7)
   disc(0,352,0,501,41,.995)
   break
 }
 case 'terrace':{
   for(const a of pair)for(const b of pair){
     const h=a>0?277:365
     for(const x of [193,543]){
       rod([a*x,7,b*257],[a*x,h,b*257],19)
       disc(a*x,5,b*257,17,10)
     }
     beam([a*143,h-17,b*257],[a*625,h-17,b*257],41,48)
   }
   for(const x of [-510,-215])beam([x,346,-271],[x,346,271],46,43)
   for(let i=0;i<8;i++)top(-343,382,(i-3.5)*84,656,46,71,12,5)
   top(343,298,0,659,48,671,67,8)
   disc(356,340,33,219,41)
   for(const a of pair)beam([-555,137,a*253],[553,137,a*253],39,53)
   break
 }
 case 'crescent':{
   // A nested inner disc leaves an open reveal along the curved lip.
   const rows=seq(57,t=>{
     const a=mix(-2.33,2.33,t)
     const k=.30+.70*sp(sin(t*PI),.38)
     return ring(24,b=>{
       const r=497+sp(cos(b),.28)*145*k
       return [r*sin(a),329+sp(sin(b),.32)*28,-r*cos(a)]
     })
   })
   add('Horseshoe top',loft(rows))
   for(const a of [-1.965,-.81,.81,1.965]){
     turn(507*sin(a),-507*cos(a),[[0,63],[5,68],[17,67],[268,54],[285,58],[305,69]],40)
   }
   column(0,63,361,220,42)
   disc(0,383,63,307,48)
   break
 }
 case 'vault':{
   top(0,387,0,1410,69,702,249,12)
   for(const a of pair){
     strip(389*a,[[3,-254],[124,-254],[237,-218],[294,-125],[302,0],[294,125],[237,218],[124,254],[3,254]],203,108,53,0)
   }
   break
 }
 case 'cross':{
   top(0,348,0,1090,46,901,242,7,glass)
   for(const a of pair)for(const s of pair){
     const m=strip(0,[[0,396],[171,341],[269,306],[299,196],[300,58]],132,54,33)
     m.rotation.y=(s>0?PI:0)+a*.936
   }
   disc(0,301,0,144,36)
   break
 }
 // Side tables and a serving cart
 case 'orbit':{
   const arc=seq(31,u=>{const a=(u-.5)*4.76;return [248*sin(a),14,-248*cos(a)]})
   tube(arc,14,49,16)
   for(const s of pair){
     const x=s*61
     rod([x,14,-238],[x,383,-238],17)
     rod([x,356,-238],[x,616,-238],12)
     disc(x,373,-238,23,39)
   }
   hoop(0,621,0,246,15)
   disc(0,622,0,241,19,1,glass)
   hoop(0,634,0,225,7)
   rod([-97,593,-238],[97,593,-238],14)
   break
 }
 case 'trolley':{
   top(0,198,0,906,38,459,45,7)
   top(0,610,0,932,39,467,49,8)
   for(const s of pair){
     const z=s*207
     tube([[-318,89,z],[-362,262,z],[-361,534,z],[-320,581,z],[365,581,z],[423,550,z],[432,348,z],
       [396,197,z],[315,181,z],[-376,181,z]],17,50,12)
     rod([338,185,z],[338,51,z],13)
     rod([338,50,z-19],[338,50,z+19],50,50,30)
     const wheel=disc(0,0,0,178,34)
     wheel.rotation.x=PI/2
     wheel.position.set(-318,178,z+s*60)
     rod([-318,178,z],[-318,178,z+s*86],32,30,28)
   }
   tube([[379,580,-211],[462,665,-211],[468,687,-169],[468,687,169],[462,665,211],[379,580,211]],16,34)
   break
 }
 case 'lens':{
   for(const s of pair){
     const m=turn(0,0,[[0,65],[6,79],[33,79],[98,61],[258,46],[394,61],[438,83],[459,83]],56,2.23)
     m.position.x=s*106;m.rotation.y=-s*.32
   }
   disc(0,472,0,337,27,.815,glass)
   disc(0,102,0,298,24,.84)
   break
 }
 case 'flute':{
   column(0,0,521,212,46)
   disc(0,542,0,290,51)
   hoop(0,571,0,278,12)
   break
 }
 case 'nest':{
   for(const [x,y,z,w,d] of [[-115,544,-62,590,501],[-96,437,202,434,391]]){
     const first=root.children.length
     top(x,y,z,w,31,d,67,7)
     for(const s of pair){
       const a=x+s*(w/2-24),b=d/2-25
       tube([[a,y-25,z+b],[a,y-25,z-b+53],[a,y-28,z-b+19],[a,y-74,z-b],[a,54,z-b],[a,24,z-b+10],[a,13,z-b+35],[a,13,z-b+66],[a,13,z+b]],13,46)
       for(const sign of pair)disc(a,-3,z+sign*(b-70),15,11)
     }
     rod([x-w/2+24,14,z-d/2+80],[x+w/2-24,14,z-d/2+80],13)
     // The smaller table is independent and rests on the same support plane.
     const group=root.children.slice(first)
     const floor=min(...group.map(m=>new T.Box3().setFromObject(m,true).min.y))
     for(const m of group)m.position.y-=floor
   }
   break
 }
 case 'hook':{
   for(const s of pair){
     const x=s*246
     tube([[x,29,-183],[x,483,-114],[x,553,-61],[x,585,-19],[x,553,61],[x,483,114],[x,29,183]],16,39)
     for(const side of pair)disc(x,18,side*183,19,36)
   }
   tube([[-246,538,0],[-251,706,0],[-221,774,0],[-146,789,0],[146,789,0],[221,774,0],[251,706,0],[246,538,0]],16,40)
   rod([-142,789,0],[142,789,0],24)
   top(0,478,0,494,37,438,114,8)
   top(0,136,0,487,31,423,54,5)
   for(const s of pair)rod([-246,119,s*170],[246,119,s*170],11)
   break
 }
 default:throw Error('Unimplemented furniture '+id)
 }
 if(swivelStart!=null)articulate(root.children.slice(swivelStart),{kind:'rotate',label:'座面旋转',axis:'y',angle:180})
 root.scale.setScalar(.001)
 root.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(root,true)
 const offset=bounds.getCenter(new T.Vector3())
 offset.y=bounds.min.y
 root.position.sub(offset)
 root.updateMatrixWorld(true)
 return root
}
