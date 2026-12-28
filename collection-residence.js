import {articulate} from './kinematics.js'
// Measurements in millimetres. +Z faces the person using the piece.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const names={
 灯具:[
  ['reach','偏心长弧落地灯'],['lever','双臂平衡工作灯','countertop'],
  ['petal','四重反射盘吊灯','ceiling'],['mobile','三轴平衡枝灯','ceiling'],
  ['lantern','三足纸笼灯'],['bridge','双向阅读落地灯'],['belt','折带长餐吊灯','ceiling'],
  ['moon','月相双盘台灯','countertop'],['pillar','环翼庭院柱灯'],['mushroom','蘑菇小夜灯','countertop'],
  ['cascade','楼梯间错层灯簇','ceiling'],['stack','叠碗壁灯','wall']
 ],
 影音琴房:[
  ['grand','小型三角钢琴'],['upright','立式钢琴'],['keys','双层电子琴架'],
  ['vinyl','独立黑胶唱机','countertop'],['hi-fi','双塔唱片音响'],
  ['monitor','落地监听音箱'],['stand','三脚谱架'],['cinema','升降幕投影台']
 ],
 健身:[
  ['trainer','斜撑跑步机'],['bike','飞轮健身车'],
  ['rowing','水阻划船器'],['spring','滑床普拉提器'],['rack','双层哑铃架'],
  ['bar','墙式拉力训练架','wall'],['bench','多档哑铃凳'],['ladder','攀爬训练肋木','wall']
 ],
 亲子:[
  ['high','梯足儿童餐椅'],['draw','双面画架'],['tent','五角阅读帐篷'],
  ['house','屋架游戏角'],['activity','积木游戏桌'],['pony','摇摇木马'],['stove','儿童料理台'],
  ['work','斜板升降课桌'],['cart','推行绘本车']
 ],
 露台:[
  ['parasol','偏轴折臂伞'],['pavilion','双帘遮阳榻'],['sun','户外可调躺椅'],
  ['swing','双人悬吊秋千'],['pit','环边火盆'],['barbecue','带盖烧烤车'],['orchard','香草花箱'],
  ['garden','层架种植台'],['screen','四折格片屏风'],['olive','疏枝庭院乔木'],['fern','扇叶陶盆']
 ]
}
export const items=Object.entries(names).flatMap(([category,rows])=>rows.map(([code,name,placement])=>({
 id:'life-'+code,name,category,placement:placement||'floor',collection:'residence'
})))
const V=(...v)=>new T.Vector3(...v)
const pi=Math.PI
export function make(asset){
 const id=asset.slice(5),g=new T.Group()
 g.scale.setScalar(.001)
 const white=new T.MeshStandardMaterial({color:0xf0efec,roughness:.88})
 const glass=new T.MeshStandardMaterial({color:0xd3dadd,transparent:true,opacity:.23,depthWrite:false})
 const put=(geo,x,y,z,mat=white)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m}
 const slab=(x,y,z,w,h,d,b=3,rx=0,ry=0,rz=0)=>{
   const m=put(b?new RoundedBoxGeometry(w,h,d,1,Math.min(w*.47,h*.47,d*.47,b)):new T.BoxGeometry(w,h,d),x,y,z)
   m.rotation.set(rx,ry,rz);return m
 }
 const drum=(x,y,z,r,h,top=r,n=32,mat=white)=>put(new T.CylinderGeometry(top,r,h,n),x,y,z,mat)
 const disc=(x,y,z,r,h,n=32)=>{const m=drum(x,y,z,r,h,r,n);m.rotation.x=pi/2;return m}
 const unit=V(0,1,0)
 const rod=(a,b,r,R=r,n=12)=>{
   const p=V(...a),q=V(...b),d=q.clone().sub(p)
   const m=drum(...p.add(q).multiplyScalar(.5).toArray(),r,d.length(),R,n)
   m.quaternion.setFromUnitVectors(unit,d.normalize());return m
 }
 const orb=(x,y,z,w,h=w,d=w,n=24)=>{const m=put(new T.SphereGeometry(.5,n,Math.max(6,n/2)),x,y,z);m.scale.set(w,h,d);return m}
 const ring=(x,y,z,r,t,vert=false,n=40)=>{const m=put(new T.TorusGeometry(r,t,8,n),x,y,z);if(!vert)m.rotation.x=pi/2;return m}
 function tube(points,r,n=22,k=9){
   const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)))
   const m=put(new T.TubeGeometry(curve,n,r,k),0,0,0)
   for(const p of [points[0],points.at(-1)])orb(...p,2*r,2*r,2*r,10)
   return m
 }
 function lathe(x,y,z,profile,n=40){
   return put(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n),x,y,z)
 }
 const both=fn=>{fn(-1);fn(1)}
 const four=fn=>both(s=>both(t=>fn(s,t)))
 const around=(n,fn)=>{for(let i=0;i<n;i++){const a=2*pi*i/n;fn(Math.cos(a),Math.sin(a),i,a)}}
 function foot(x,z,r){drum(x,14,z,r,28,r-5,48);drum(x,38,z,r*.36,24,r*.31)}
 function shade(x,y,z,r,h){
   lathe(x,y,z,[[r-5,0],[r,0],[r,h*.05],[r*.72,h*.95],[r*.67,h],[r*.61,h],[r-5,h*.04],[r-5,0]])
   orb(x,y+h*.38,z,r*.7,r*.74,r*.7);drum(x,y+h*.76,z,10,h*.49);drum(x,y+h,z,r*.65,6)
 }
 function lid(x,y,z,w,d,h,rx=0){return slab(x,y,z,w,h,d,Math.min(16,h*.24),rx)}
 function caster(x,z){disc(x,35,z,34,25,18);disc(x,35,z,13,31,16);rod([x,35,z],[x,92,z],10)}
 function arch(x,y,z,r,h){lathe(x,y,z,[[0,0],[r*.75,0],[r*.94,h*.22],[r,h*.51],[r*.9,h*.8],[r*.68,h*.94],[r*.4,h],[0,h]],36)}
 function lamp(){
   if(id==='reach'){
     slab(-880,265,0,245,530,260,14);rod([-860,495,0],[-860,1410,0],18,15,20)
     tube([[-860,1395,0],[-788,1810,0],[-445,2040,0],[160,2110,0],[667,2040,0],[896,1845,0]],13,48,14)
     drum(896,1825,0,36,88);lathe(896,1600,0,[[0,215],[45,215],[85,207],[130,189],[165,155],[188,109],[198,62],[198,0],[191,0],[191,62],[181,109],[158,152],[116,185],[60,200],[0,200]],48)
     ring(896,1600,0,195,4);orb(896,1660,0,150);drum(896,1761,0,17,117)
   }else if(id==='lever'){
     foot(-243,0,135)
     for(const z of [-17,17]){
       rod([-243,44,z],[-351,418,z],9);rod([-351,418,z],[202,536,z],8)
       rod([-243,86,z],[-170,444,z],2.2);rod([-170,444,z],[-352,418,z],3)
     }
     for(const [x,y] of [[-243,62],[-351,418],[202,536]])disc(x,y,0,24,61)
     rod([202,530,0],[251,450,0],11);shade(251,339,0,104,116)
   }else if(id==='petal'||id==='stack'){
     if(id==='petal'){drum(0,760,0,67,34);rod([0,38,0],[0,760,0],5)}
     else{slab(0,128,-128,145,232,18);rod([0,119,-124],[0,119,0],14)}
     let rs=id==='petal'?[82,142,188,278]:[70,96,117]
     rs.forEach((r,i)=>{let y=8+i*58;lathe(0,y,0,[[25,57],[r*.62,42],[r*.92,16],[r,5],[r,0],[r*.94,6],[r*.6,32],[25,49],[25,57]],48)})
     drum(0,120,0,28,240);orb(0,24,0,90,46,90)
   }else if(id==='mobile'){
     drum(0,995,0,68,32);rod([0,222,0],[0,995,0],7)
     for(const [i,a] of [0,1.1,2.2].entries()){
       const x=Math.cos(a)*(730-i*95),z=Math.sin(a)*(730-i*95),y=215+i*142
       rod([-x,y-45,-z],[x,y+45,z],9);drum(0,y,0,19,39)
       orb(x,y+45,z,206-i*22);orb(-x,y-45,-z,132+i*21)
     }
   }else if(id==='lantern'){
     around(3,(c,s)=>rod([c*224,0,s*224],[c*101,558,s*101],10))
     arch(0,348,0,260,698)
     // Keep each hoop on the actual faceted envelope of the paper lantern.
     const section=[[0,.75],[.22,.94],[.51,1],[.8,.9],[.94,.68],[1,.4]]
     for(let j=0;j<9;j++){
       const y=403+j*550/8,t=(y-348)/698
       const i=section.findIndex(([h])=>h>=t)
       const [h0,r0]=section[i-1],[h1,r1]=section[i]
       const radius=260*(r0+(r1-r0)*(t-h0)/(h1-h0))
       ring(0,y,0,radius+.6,3,false,36)
     }
     drum(0,1055,0,86,20)
   }else if(id==='bridge'){
     foot(0,0,196);drum(0,722,0,18,1400)
     both(s=>{let y=1270+153*s;drum(0,y,0,30,52);tube([[0,y,0],[s*153,y+135,0],[s*306,y+118,0],[s*351,y+14,0]],9);shade(s*351,y-115,0,104,134)})
   }else if(id==='belt'){
     slab(0,766,0,670,35,76);both(s=>rod([s*325,757,0],[s*565,105,0],3))
     both(s=>{rod([s*565,54,-37],[s*565,54,37],9);rod([s*565,49,0],[s*565,109,0],9)})
     for(const z of [-37,37])tube([[-805,79,z],[-491,47,z],[0,126,z],[491,47,z],[805,79,z]],24,46,14)
     for(let i=-3;i<=3;i++)orb(i*205,70+30*Math.cos(i*pi/2),0,76)
   }else if(id==='moon'){
     foot(0,0,135);rod([0,35,0],[0,292,0],10);disc(0,276,-32,172,12,56);disc(64,290,22,108,22,48)
     orb(-60,264,22,117);ring(0,276,-27,169,6,true,56)
   }else if(id==='pillar'){
     drum(0,310,0,117,620,102,48);drum(0,733,0,74,228)
     for(let i=0;i<7;i++)drum(0,618+i*36,0,120,12,111,44)
     drum(0,853,0,118,18,107,44)
   }else if(id==='mushroom'){
     lathe(0,0,0,[[0,0],[121,0],[119,18],[99,48],[75,136],[56,276],[0,276]],54)
     lathe(0,218,0,[[0,125],[56,124],[114,107],[158,88],[192,56],[208,14],[208,0],[201,0],[182,52],[150,78],[95,102],[0,115]],48)
     ring(0,220,0,205,4);drum(0,298,0,21,71)
   }else{
     drum(0,1850,0,366,37,366,44)
     around(8,(c,s,i)=>{const h=i*179+124;rod([c*287,h,s*287],[c*287,1840,s*287],3);drum(c*287,h+63,s*287,22,110);orb(c*287,h,s*287,i%2?146:198,221,158,20)})
   }
 }
 function keyboard(x,y,z,w,whiteKeys=52){
   const pitch=w/whiteKeys
   slab(x,y-33,z,w+78,54,215)
   for(let i=0;i<whiteKeys;i++){
     const dx=x-w/2+pitch*(i+.5)
     slab(dx,y,z,pitch-1.1,15,175,1.6)
     if(![1,4].includes(i%7)&&i<whiteKeys-1)slab(dx+pitch/2,y+14,z-31,pitch*.56,18,108,1.7)
   }
   both(s=>slab(x+s*(w/2+19),y+8,z,37,64,215,4))
 }
 function music(){
   if(id==='grand'||id==='upright'){
     const grand=id==='grand'
     keyboard(0,746,grand?642:236,1220)
     both(s=>{slab(s*692,780,grand?548:177,76,230,grand?420:328,12);rod([s*664,56,grand?624:208],[s*664,695,grand?604:208],27,55,18);caster(s*664,grand?624:208)})
     if(grand){
       const profile=new T.Shape()
       profile.moveTo(-730,520);profile.lineTo(730,520);profile.lineTo(730,93)
       profile.bezierCurveTo(727,-290,324,-185,189,-543)
       profile.bezierCurveTo(-4,-1040,-729,-910,-730,-493);profile.closePath()
       for(const [y,h] of [[757,170],[953,24]]){
         const m=put(new T.ExtrudeGeometry(profile,{depth:h,curveSegments:22,bevelSegments:3,bevelThickness:5,bevelSize:5}),0,y+h,0)
         m.rotation.x=pi/2
       }
       rod([-327,41,-654],[-327,766,-603],31,56,18);caster(-327,-654)
       slab(0,941,287,1420,16,52);both(s=>rod([s*65,102,405],[s*50,774,254],15))
     }else{
       slab(0,630,-99,1450,1188,445,16);slab(0,1237,-99,1490,35,477,7)
       slab(0,1001,129,1340,337,24);slab(0,376,129,1340,564,24)
       both(s=>slab(s*668,51,-4,105,102,542))
     }
     const z=grand?506:116
     slab(0,956,z,862,296,28,8,-.25);slab(0,809,z+58,900,28,126)
     slab(0,97,z-82,210,57,97)
     for(const s of [-1,0,1])slab(s*56,59,z-23,29,19,136,6,.19)
   }else if(id==='keys'){
     keyboard(0,758,82,1100,42);keyboard(0,964,-104,936,36)
     both(s=>{rod([s*500,30,0],[-s*428,723,0],23);rod([s*500,27,-282],[s*500,27,267],26)
       rod([s*401,685,-151],[s*401,685,174],21)
       rod([s*401,685,-133],[s*401,887,-201],18)
       rod([s*401,888,-212],[s*401,888,-7],19)})
     disc(0,403,0,49,90)
   }else if(id==='vinyl'){
     four((s,t)=>drum(193*s,18,137*t,21,36))
     slab(0,61,0,472,69,362,13);drum(-44,105,0,152,25,152,64)
     for(const [r,y] of [[150,119],[105,120],[61,120],[43,121]])drum(-44,y,0,r,1.1,r,64)
     drum(-44,128,0,4,18);drum(173,124,-102,37,57);tube([[179,150,-110],[173,143,-34],[128,135,73],[59,124,93]],5)
     slab(61,120,94,22,15,32);drum(186,102,132,16,19)
     const m=put(new RoundedBoxGeometry(470,8,362,1,3),0,262,-228,glass);m.rotation.x=1.25
   }else if(id==='stand'){
     around(3,(c,s)=>rod([c*262,0,s*262],[0,298,0],12))
     drum(0,712,0,13,1031);drum(0,713,0,24,110)
     slab(0,1277,12,529,338,12,5,-.25);slab(0,1112,83,557,17,105)
     rod([0,1197,0],[0,1241,30],13)
     for(let i=-3;i<=3;i++)rod([i*48,1130,54],[i*76,1417,-19],3)
   }else if(id==='cinema'){
     slab(0,89,0,2420,178,423,20)
     const screen=g.children.length
     slab(0,833,-115,2350,1340,32,7)
     slab(0,829,-95,2298,1283,12);slab(0,1517,-115,2399,33,46)
     const spec={kind:'lift',label:'升降投影幕',link:'screen',initial:1}
     articulate(g.children.slice(screen,screen+2),{...spec,pivot:[0,163,0],scale:[1,40,1]})
     articulate(g.children[screen],{...spec,delta:[0,1303,0]})
     slab(0,238,98,543,120,214,23);drum(0,300,125,57,12)
     for(let i=-12;i<=12;i++)slab(i*78,97,212,8,102,6)
   }else{
     const pair=id==='hi-fi'
     for(const x of pair?[-819,819]:[0]){
       const w=pair?155:302,h=pair?1290:1010
       slab(x,26,0,w+98,52,388,12);slab(x,52+h/2,0,w,h,295,21)
       for(const [r,y] of [[.34,.23],[.34,.51],[.27,.75],[.12,.91]]){
         disc(x,h*y+53,151,w*r,24)
         ring(x,h*y+53,164,w*r*.91,5,true,30);orb(x,h*y+53,163,w*r*.7,w*r*.7,w*r*.25,12)
       }
     }
     if(pair){
       slab(0,70,0,376,140,342,18);slab(0,643,0,213,1134,126,16)
       for(let i=0;i<5;i++){disc(0,248+207*i,72,87,26);disc(0,248+207*i,91,22,14)}
       put(new RoundedBoxGeometry(211,1104,9,1,4),0,651,108,glass)
     }
   }
 }
 function gym(){
   const grip=(x,y,z,w,r=17)=>rod([x-w/2,y,z],[x+w/2,y,z],r)
   if(id==='trainer'){
     slab(0,126,0,935,170,2040,52);slab(0,219,148,665,31,1640,15)
     for(let i=-12;i<=12;i++)slab(0,236,150+i*60,633,4,8,1.7)
     both(s=>{
       slab(414*s,50,0,68,100,1748,14)
       rod([s*399,164,-801],[s*360,1131,-585],42)
       tube([[s*360,1047,-596],[s*386,1099,-465],[s*386,1112,-323],[s*389,1050,93]],28)
     })
     grip(0,1117,-580,854,41)
     slab(0,1255,-589,732,371,98,35,-.42)
     slab(0,1264,-539,518,284,21,10,-.42)
     for(let j=-3;j<=3;j++)disc(j*61,1128,-478,13,12).rotation.x=pi/2-.42
   }else if(id==='bike'){
     both(s=>grip(0,48,s*510,558,42))
     slab(0,104,0,111,82,1087,23)
     const hub=[0,355,0]
     for(const [p,q] of [[[0,116,-498],hub],[[0,116,500],hub],[hub,[0,950,270]],[hub,[0,932,-472]],[[0,780,185],[0,833,-419]],[[0,445,-355],[0,852,-415]]])rod(p,q,31)
     rod([-59,388,-365],[59,388,-365],244,244,48)
     both(s=>{
       const ax=s*78
       rod([ax,355,0],[ax,355+110*s,105*s],14)
       rod([0,355,0],[ax,355,0],33)
       slab(ax*1.62,355+110*s,105*s,122,31,94,9)
       tube([[0,938,-477],[s*262,932,-438],[s*272,1008,-332],[s*249,1110,-365]],18)
       const m=ring(s*66,388,-365,177,12,true);m.rotation.y=pi/2
     })
     orb(0,946,245,247,100,312);slab(0,1081,-478,324,218,38,15,-.5)
     rod([0,932,-472],[0,1078,-478],17)
   }else if(id==='rowing'){
     both(s=>{
       slab(s*191,108,0,64,112,2099,18)
       for(const z of [-859,859])slab(s*191,31,z,82,62,143)
       slab(s*110,265,-282,173,429,38,9,-.72)
       rod([s*191,135,-893],[s*144,395,-503],22)
     })
     drum(0,250,-723,248,282,248,48,glass);drum(0,402,-723,237,24)
     drum(0,245,-723,50,310);around(8,(c,s)=>rod([0,225,-723],[208*c,225,-723+208*s],13))
     grip(0,469,-473,502);rod([0,412,-723],[0,469,-473],9)
     lid(0,224,399,476,299,104);grip(0,176,399,450,42)
   }else if(id==='spring'){
     four((s,t)=>slab(s*333,117,t*1082,68,234,98,15))
     both(s=>{
       slab(s*334,248,0,63,112,2430,14);slab(0,248,s*1174,612,164,78,12)
       rod([s*327,244,-991],[s*326,768,-1107],19)
       rod([s*297,256,1009],[s*296,687,1136],22)
       rod([s*327,758,-1105],[s*218,401,-237],4)
       slab(s*149,409,-513,111,170,81,22)
       disc(s*327,750,-1101,44,23)
     })
     grip(0,687,1136,650,37);slab(0,299,-167,585,100,1140,24)
     slab(0,393,-590,154,94,282,19,-.18)
     for(let k=-2;k<=2;k++){
       rod([57*k,258,386],[57*k,258,1150],8)
       for(let i=0;i<9;i++)grip(k*57,260,503+i*30,28,12)
     }
   }else if(id==='rack'){
     both(s=>{
       slab(s*575,375,0,59,720,83,16,-.22)
       slab(s*575,35,0,120,70,609)
     })
     for(let i=0;i<2;i++){
       let y=250+393*i,z=145-159*i
       slab(0,y,z,1195,47,282,13)
       for(let j=-2;j<=2;j++){
         const r=67-13*i+3*(j+2)
         rod([j*222,y+23+r,z-102],[j*222,y+23+r,z+102],16)
         both(s=>disc(j*222,y+23+r,z+s*86,r,72,10))
       }
     }
   }else if(id==='bench'){
     for(const z of [-463,548]){grip(0,29,z,508,27);rod([0,29,z],[0,341,z],34)}
     slab(0,315,0,81,72,1114)
     lid(0,430,353,375,460,119);lid(0,659,-279,354,923,119,.62)
     both(s=>rod([s*48,318,-481],[s*48,681,-424],19))
     for(let i=0;i<9;i++)slab(0,369,-523+i*51,139,45,23)
   }else{
     const equipment=id==='bar',w=equipment?657:404
     if(equipment){slab(0,1027,-124,1480,2050,147,33);slab(0,1047,-20,924,1747,64,18)}
     both(s=>{
       slab(s*w,1092,0,81,2184,109,18)
       if(equipment)for(let j=0;j<3;j++){
         const y=198+j*840
         disc(s*w,y,70,84,46)
         rod([s*w,y,94],[s*(w-224),y-76,201],6)
         grip(s*(w-224),y-77,205,149,14)
       }
       rod([s*w,2029,0],[s*w,2211,470],20)
     })
     grip(0,2211,470,w*2+74,25)
     if(!equipment)for(let i=0;i<12;i++)grip(0,162+i*165,0,w*2,21)
   }
 }
 function children(){
   if(id==='high'){
     four((s,t)=>rod([s*251,6,t*281],[s*135,542,t*138],17,21))
     slab(0,550,0,380,65,359,30);slab(0,689,-144,386,330,56,26,-.14)
     both(s=>slab(s*162,633,-7,48,154,295,18));slab(0,713,157,501,40,272,19)
     slab(0,322,211,410,32,128,11)
   }else if(id==='draw'){
     both(t=>{
       both(s=>{rod([s*299,3,t*278],[s*294,1161,t*12],17);slab(s*296,716,t*127,28,733,30,4,-.225*t)})
       slab(0,729,114*t,575,697,32,9,-.224*t);slab(0,381,236*t,630,48,142)
     })
     rod([-334,1160,0],[334,1160,0],22)
     for(let i=0;i<5;i++)drum(94*i-189,468,231,32,137)
   }else if(id==='tent'){
     const pts=[]
     around(5,(x,z,i)=>{
       const a=pi/2+pi/5+i*2*pi/5,c=Math.cos(a),s=Math.sin(a)
       const p=[799*c,5,799*s],q=[110*c,1526,110*s]
       rod(p,[-61*c,1881,-61*s],18)
       pts.push([p,q])
     })
     pts.forEach(([p,q],i)=>{
       if(i===4)return
       const [a,b]=pts[i+1]
       const geom=new T.BufferGeometry()
       geom.setAttribute('position',new T.Float32BufferAttribute([...p,...a,...q,...a,...b,...q],3));geom.computeVertexNormals()
       const m=put(geom,0,0,0);m.material=white.clone();m.material.side=T.DoubleSide
     })
     drum(0,39,0,623,78,623,40);orb(0,131,-298,554,174,261)
   }else if(id==='house'){
     four((s,t)=>{slab(571*s,550,452*t,54,1100,54,6);rod([571*s,1083,452*t],[0,1612,452*t],36)})
     slab(0,1612,0,63,73,983);lid(0,76,0,1205,987,150)
     both(s=>{slab(571*s,518,0,57,51,899);for(let i=-4;i<=4;i++)rod([571*s,144,87*i],[571*s,518,87*i],13)})
     slab(0,302,-377,1078,304,139,37)
   }else if(id==='activity'){
     drum(0,418,0,446,58,446,48);drum(0,442,0,408,26,408,48)
     around(4,(c,s,i,a)=>{rod([c*386,4,s*386],[c*288,398,s*288],20,28);drum(c*386,1,s*386,21,6,21,14)
       const x=c*655,z=s*655
       drum(x,246,z,159,48)
       around(3,(u,v)=>{rod([x+137*u,4,z+137*v],[x+91*u,231,z+91*v],15);drum(x+137*u,1,z+137*v,16,6,16,12)})
       slab(174*c,492,174*s,79,76,87,7,0,a+.32)
     })
     drum(0,528,0,42,147);orb(0,634,0,85)
   }else if(id==='pony'){
     both(s=>{
       tube([[-502,134,s*145],[-311,61,s*145],[0,24,s*145],[311,61,s*145],[502,134,s*145]],24)
       both(t=>rod([t*284,60,s*145],[t*187,335,s*79],22,32))
     })
     orb(0,344,0,620,175,249)
     rod([198,336,0],[290,603,0],92,71,26);orb(346,605,0,288,155,134)
     both(s=>rod([286,647,43*s],[283,749,58*s],24,6));rod([265,551,-196],[265,551,196],16)
     tube([[-231,362,0],[-365,341,0],[-413,259,0]],25)
   }else if(id==='stove'){
     slab(0,271,0,905,542,449,18);slab(0,545,0,956,46,472,8)
     both(s=>slab(s*449,757,-195,38,430,44,8));slab(0,967,-145,942,39,172,7)
     slab(0,727,-207,877,399,29)
     both(s=>slab(s*225,239,232,437,436,24,8))
     put(new RoundedBoxGeometry(346,235,12,1,5),-224,204,248,glass)
     for(const x of [-299,-129,163,306])disc(x,494,242,32,28)
     for(const x of [-315,-117])drum(x,579,0,80,26)
     drum(213,580,0,124,42);tube([[213,563,-151],[213,763,-146],[213,783,0],[213,692,0]],14)
     for(let i=0;i<4;i++)drum(124*i-270,1030,-145,44,91)
   }else if(id==='work'){
     both(s=>{
       slab(421*s,35,0,85,70,649,16);slab(421*s,305,0,68,530,95)
       slab(421*s,504,0,57,227,80);slab(421*s,614,0,78,51,551)
     })
     slab(0,660,-264,1101,53,176);slab(0,682,101,1097,48,520,7,.17)
     slab(0,672,323,754,25,22)
     slab(0,441,-59,857,119,31)
     both(s=>rod([s*453,678,-243],[s*453,1032,-243],19))
     slab(0,1021,-232,1097,39,201);slab(0,1072,-326,1092,104,18)
   }else{
     four((s,t)=>caster(s*245,t*124))
     slab(0,106,0,597,76,368);both(s=>{slab(s*279,232,0,43,251,376);rod([s*262,135,-154],[s*262,619,-301],15)})
     rod([-270,619,-301],[270,619,-301],15)
     both(s=>slab(0,195,s*171,552,162,26))
     for(let i=-6;i<=6;i++){let h=155+(i+7)*17%103;slab(i*37,137+h/2,0,31,h,247,3,0,0,.03)}
   }
 }
 function leaves(x,y,z,size,angle,tilt,kind=0){
   const m=orb(x,y,z,.34*size,size,.058*size,kind?10:12)
   m.rotation.order='YXZ';m.rotation.set(tilt,angle,0);return m
 }
 function terrace(){
   if(id==='parasol'){
     slab(-1386,94,0,695,188,693,34)
     rod([-1386,181,0],[-1386,2340,0],48)
     rod([-1386,1825,0],[0,2662,0],42)
     rod([-1386,2324,0],[-373,2427,0],26)
     drum(0,2576,0,62,194,48)
     lathe(0,2103,0,[[0,488],[505,338],[943,173],[1372,0],[1372,17],[943,190],[505,355],[0,506]],10)
     around(10,(c,s)=>{rod([0,2591,0],[s*1356,2095,c*1356],11);rod([0,2368,0],[s*753,2308,c*753],9)})
     drum(0,2396,0,27,392)
   }else if(id==='pavilion'){
     slab(0,178,0,2170,246,1710,26)
     both(s=>{slab(0,39,679*s,1948,78,153);slab(492*s,414,0,978,214,1543,41)
       slab(492*s,680,-591,958,398,189,41,-.19)
       for(let j=0;j<8;j++)slab(s*(1026-j%2*24),1174,-629+72*j,47,1768,91,17)
     })
     four((s,t)=>slab(1056*s,1186,811*t,51,1964,51,11))
     for(let i=-9;i<=9;i++)slab(0,2141,i*91,2183,73,78,6,.14)
     both(s=>slab(s*1055,2105,0,67,63,1768))
   }else if(id==='sun'){
     both(s=>{
       slab(s*958,154,0,71,306,656,15)
       slab(0,299,s*331,2102,84,42,7)
     })
     for(let i=-3;i<=10;i++)slab(i*92,361,0,83,44,650,7)
     for(let i=0;i<9;i++)slab(-363-i*75,385+i*48,0,82,46,650,8,0,0,-.563)
     for(const x of [-315,-816])rod([x,315,-331],[x,315,331],16)
     both(s=>{
       rod([-315,315,s*274],[-976,738,s*274],17)
       rod([-816,315,s*274],[-877,694,s*274],16)
     })
     orb(-912,795,0,183,166,588)
   }else if(id==='swing'){
     both(s=>{
       both(t=>rod([s*977,10,t*628],[s*977,1946,0],37))
       both(t=>rod([s*742,402,t*306],[s*788,1923,0],12))
       slab(360*s,476,0,706,153,653,32)
       slab(360*s,711,-267,705,415,118,28,-.253)
       slab(717*s,551,0,59,318,604,14)
     })
     rod([-1055,1945,0],[1055,1945,0],55)
     slab(0,369,0,1548,85,734,13)
   }else if(id==='pit'){
     lathe(0,0,0,[[0,0],[498,0],[528,31],[542,298],[656,310],[656,386],[418,386],[407,350],[356,249],[0,249]],64)
     around(14,(c,s,i,a)=>{const m=orb(275*c,293+9*(i%2),275*s,119,106,157,16);m.rotation.y=-a})
     drum(0,288,0,128,79)
   }else if(id==='barbecue'){
     four((s,t)=>{caster(s*423,t*281);slab(s*423,475,t*281,47,772,47,7)})
     slab(0,150,0,844,68,557);slab(0,796,0,925,228,614,16)
     for(let i=-2;i<=2;i++)disc(i*142,797,329,43,51)
     both(s=>slab(626*s,877,0,352,54,584))
     for(let j=-9;j<=9;j++)slab(42*j,920,0,16,21,518)
     const hood=g.children.length
     slab(0,1138,-377,918,491,176,77,-.341)
     rod([-389,1335,-224],[389,1335,-224],19)
     both(s=>rod([s*362,1335,-224],[s*362,1338,-392],16))
     articulate(g.children.slice(hood),{kind:'lift',label:'烤炉盖',initial:1,pivot:[0,956,-294],axis:'x',angle:-109.5})
     drum(0,385,0,156,411,156)
   }else if(id==='screen'){
     // Four folding leaves share three pivots and two outside uprights.
     const w=539,a=.47,dz=w*Math.tan(a)*.5
     for(let j=0;j<5;j++){
       const x=(j-2)*w,z=j%2?dz:-dz
       rod([x,0,z],[x,1958,z],19)
       if(j>0&&j<4)for(const y of [327,995,1658])drum(x,y,z,22,72,22,18)
     }
     for(let j=0;j<4;j++){
       const s=j%2?1:-1,x=(j-1.5)*w
       both(t=>slab(x,989+937*t,0,w/Math.cos(a)-28,65,61,7,0,s*a))
       for(let i=-5;i<=5;i++)slab(x+49*i,980,-s*Math.tan(a)*49*i,29,1883,44,5,0,s*a)
     }
   }else if(id==='orchard'||id==='garden'){
     let num=id==='garden'?3:1
     four((s,t)=>slab(615*s,num===1?211:681,180*t,48,num===1?422:1362,48))
     for(let i=0;i<num;i++){
       const h=num===1?419:299+505*i
       slab(0,h-90,0,1199,181,389,23)
       for(let j=-2;j<=2;j++){
         const k=j*219
         if(num>1)drum(k,h+58,0,74,143,96,18)
         const base=num===1?h-8:h+116
         around(num===1?11:5,(c,s,a,r)=>{
           let l=104+33*((a+7+j)%4)
           leaves(k+64*s,base+.32*l,65*c,l,r,.8+Math.sin(r)*.4,1)
         })
       }
     }
   }else{
     const tall=id==='olive'
     lathe(0,0,0,[[0,0],[151,0],[189,23],[238,293],[233,356],[246,362],[246,385],[220,385],[219,350],[0,350]],36)
     if(tall){
       // Interpolate the trunk and branch at the actual tube rings. This
       // gives every shoot a stem inside the wood and a tip inside a leaf.
       const atHeight=(mesh,h)=>{
         const {path,tubularSegments:n}=mesh.geometry.parameters
         let p=path.getPointAt(0)
         for(let i=1;i<=n;i++){
           const q=path.getPointAt(i/n)
           if(q.y>=h)return p.lerp(q,(h-p.y)/(q.y-p.y)).toArray()
           p=q
         }
         return p.toArray()
       }
       const trunk=tube([[0,341,0],[37,862,-42],[-91,1404,53],[-39,1956,19]],26,20,12)
       for(let j=0;j<11;j++){
         const a=2.4*j,h=930+93*j,r=382+88*Math.sin(j),x=r*Math.sin(a),z=r*Math.cos(a)
         let y=h+258
         const branch=tube([atHeight(trunk,h),[x*.64,y-154,z*.64],[x,y,z]],9,7,6)
         around(7,(c,s,i,t)=>{
           const k=i/7,dy=170*k
           const xx=x*(.68+k*.38)+s*99,zz=z*(.68+k*.38)+c*99
           rod(atHeight(branch,y-157+dy),[xx+2*s,y-46+dy,zz+2*c],4,2,5)
           leaves(xx+42*s,y-15+dy,zz+42*c,188,t,.91,1)
         })
       }
     }else around(17,(c,s,i,a)=>{
       let h=666+46*(i%6),r=136+44*(i%6)
       const tilt=.45+.13*(i%4),tip=r+118-146*Math.sin(tilt)
       rod([43*s,346,43*c],[s*tip,h+142-146*Math.cos(tilt),c*tip],8,5)
       leaves(s*(r+118),h+142,c*(r+118),494,a,tilt)
     })
   }
 }
 if(!items.find(m=>m.id===asset))throw Error('Unknown residence '+asset)
 const kind=items.find(m=>m.id===asset).category
 ;({灯具:lamp,影音琴房:music,健身:gym,亲子:children,露台:terrace})[kind]()
 g.name=asset
 return g
}
