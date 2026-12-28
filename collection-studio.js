import {articulate} from './kinematics.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const studios=[
 ['host','围炉长茶席'],['dry','干泡长案'],['circle','环席矮茶桌'],['slats','架空沥水茶台'],
 ['screen','半透竹格茶隔断'],['carry','双层提篮茶车'],['bar','错位备酒车'],
 ['glass','倒挂杯架酒台'],['cellar','斜架窖藏酒墙'],['tasting','单柱试饮桌'],
 ['server','小型红酒冷藏柜'],['wine','醒酒器与杯组'],['filter','手冲台'],
 ['hifi','双表萃取机'],['mill','单剂量磨豆机'],
 ['pour','细口手冲壶'],['bowl','抬头式厨师机'],
 ['bread','双槽烤面包机'],['steam','蒸烤一体机'],['squeeze','立式料理机'],
 ['tea','盖碗公道杯茶盘'],['pot','小壶六盏'],['porcelain','叠盘与碗组'],['bottle','调味瓶架'],
 ['rack','沥水碗架'],['brunch','早餐果盘'],
 ['pair','双人对坐茶席'],['window','飘窗阅读茶案'],['column','圆柱藏酒塔'],['tower','多层点心台'],['prep','分层拉花备餐架'],['feast','四席方形茶桌'],['harp','双面挂杯屏'],['rack-bar','错层吧台推架'],['matcha','抹茶研磨台']
]
export const items=studios.map(([id,name],i)=>({id:'ritual-'+id,name,category:i>=26?(['column','harp','rack-bar'].includes(id)?'酒吧':'茶室'):i<6?'茶室':i<12?'酒吧':i<20?'小电器':'餐具',collection:'studio',placement:i<11||i>=26&&!['tower','prep','matcha'].includes(id)?'floor':'countertop'}))
export function make(asset){
 const id=asset.slice(7),root=new T.Group(),pi=Math.PI
 const white=new T.MeshStandardMaterial({color:0xf7f6f3})
 const glass=new T.MeshStandardMaterial({transparent:true,opacity:.32,depthWrite:false})
 root.scale.setScalar(.001)
 function add(geo,x,y,z,mat=white){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);root.add(m);return m}
 function box(x,y,z,w,h,d,b=4,a=0,mat=white){
   const m=add(new RoundedBoxGeometry(w,h,d,1,Math.min(b,.45*w,.45*h,.45*d)),x,y,z,mat)
   m.rotation.x=a;return m
 }
 const drum=(x,y,z,r,h,q=r,n=24)=>add(new T.CylinderGeometry(q,r,h,n),x,y,z)
 const dial=(x,y,z,r,d)=>{let m=drum(x,y,z,r,d);m.rotation.x=pi/2;return m}
 const round=(x,y,z,r,h=r,d=r)=>{let m=add(new T.SphereGeometry(1,16,10),x,y,z);m.scale.set(r,h,d);return m}
 const lathe=(x,y,z,pts,n=24,mat)=>add(new T.LatheGeometry(pts.map(a=>new T.Vector2(...a)),n),x,y,z,mat)
 function bend(points,r,n=14){return add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n,r,10),0,0,0)}
 const both=fn=>{fn(-1);fn(1)}
 const four=fn=>both(s=>both(t=>fn(s,t)))
 function saucer(x,y,z,r){
   lathe(x,y,z,[[0,0],[r*.44,0],[r*.46,3],[r,12],[r,15],[r*.5,7],[0,7]])
 }
 function cup(x,y,z,r=33){
   lathe(x,y,z,[[0,0],[.53*r,0],[.57*r,6],[.8*r,11],[r,r],[r-3,r],[.72*r,15],[.5*r,8],[0,8]])
 }
 function set(x,y,z){
   round(x,y+43,z,72,48,65)
   drum(x,y+89,z,44,12,30);round(x,y+103,z,12)
   bend([[x+54,y+48,z],[x+99,y+63,z],[x+105,y+32,z],[x+56,y+18,z]],7)
   bend([[x-47,y+35,z],[x-87,y+44,z],[x-111,y+81,z]],10)
   for(let i=0;i<6;i++)cup(x+147*Math.sin(i*pi/3),y,z+115*Math.cos(i*pi/3))
 }
 function wine(x,y,z){
   lathe(x,y,z,[[0,0],[36,0],[36,5],[5,9],[4,93],[28,101],[41,124],[44,159],[33,199],[30,199],[41,159],[38,124],[24,104],[0,100]],20)
 }
 function bottle(x,y,z,k=1){
   const b=lathe(x,y,z,[[0,0],[33,0],[38,5],[38,184],[30,202],[14,220],[14,291],[17,294],[17,303],[0,303]],18)
   b.scale.setScalar(k);return b
 }
 if(['host','circle','dry','slats'].includes(id)){
   const low=id==='circle',height=low?379:742,w=id==='host'?2370:1850
   if(low){
     drum(0,177,0,346,354,195,48);drum(0,360,0,638,38,627,64)
     both(s=>{drum(878*s,98,0,204,196,178,36);drum(878*s,213,0,186,46,187,36)})
   }else{
     const angled=id==='dry'
     both(s=>{
       if(angled){
         box(720*s,348,0,65,704,657,6).rotation.z=s*.16
         box(719*s,52,0,185,104,704,7)
       }else{
         both(t=>box(s*(w/2-178),358,t*281,91,716,79))
         box(s*(w/2-178),210,0,62,56,579)
       }
     })
     box(0,684,0,w-68,64,581,9)
     if(id==='slats'){
       for(let j=-19;j<=19;j++)box(46*j,725,0,39,34,744)
     }else box(0,719,0,w,46,798,9)
     if(id==='host'){
       drum(-684,748,0,208,16,203,48)
       drum(-684,817,0,143,122,175,36)
       bend([[-808,857,0],[-820,1051,0],[-684,1100,0],[-548,1051,0],[-558,857,0]],12,20)
     }
   }
   box(0,height+16,0,504,32,366)
   set(0,height+32,0)
   if(!low)for(let i=-1;i<=1;i++)drum(641,height+71,i*142,59,142)
 }else if(id==='screen'){
   both(s=>{box(765*s,904,0,61,1808,70);box(765*s,39,0,88,78,578);box(0,892+856*s,0,1523,69,61)})
   for(let i=-19;i<=19;i++)box(i*38,874,0,14,1662,39,3).rotation.y=.32
   box(0,871,192,1979,87,353,6)
   both(s=>box(s*846,435,221,76,870,222))
   set(-231,914,215)
 }else if(id==='carry'||id==='bar'){
   const bar=id==='bar',w=bar?1000:695
   four((s,t)=>{
     const x=s*(w/2-24),z=t*213
     dial(x,62,z,62,30);dial(x,62,z,23,44);drum(x,453,z,16,781)
     round(x,854,z,22)
   })
   for(const y of [188,725]){
     box(0,y,0,w,38,457)
     both(s=>{box(0,y+39,s*216,w-34,63,19);box((w/2-14)*s,y+39,0,19,63,423)})
   }
   bend([[-w/2+24,792,-213],[-w/2-78,895,-208],[-w/2-102,922,0],[-w/2-78,895,208],[-w/2+24,792,213]],16)
   if(bar){both(s=>{bottle(-310,743,s*81);wine(182,743,88*s);wine(318,743,88*s)})}
   else set(0,744,0)
 }else if(id==='glass'||id==='cellar'){
   const tall=id==='glass'
   both(s=>box(493*s,932,0,39,1864,409))
   for(const y of [35,863,1805])box(0,y,0,968,52,410)
   if(tall){
     for(let j=-3;j<=3;j++){const m=lathe(130*j,1781,-31,[[0,0],[50,0],[50,6],[7,10],[7,143],[54,166],[51,281],[47,281],[49,167],[0,150]],20);m.rotation.x=pi}
     box(0,445,-190,949,770,18)
     box(0,445,-6,18,770,355)
     box(0,445,-8,943,16,344)
     both(s=>articulate(box(235*s,445,190,466,770,21,4),
       {kind:'hinge',label:s<0?'酒台左门':'酒台右门',pivot:[s*468,445,200],axis:'y',angle:s*93}))
     for(let i=0;i<5;i++)bottle(i*112-231,889,-94)
   }else{
     for(let k=0;k<4;k++){
       const h=132+k*413+Math.floor(k/2)*58
       box(0,h,0,957,34,394,6,-.16)
       for(let j=0;j<6;j++)bottle(136*j-338,h+26.5,-154,.9).rotation.x=pi/2-.16
     }
   }
 }else if(id==='tasting'){
   lathe(0,0,0,[[0,0],[297,0],[300,19],[270,42],[91,75],[45,174],[45,924],[106,989],[0,989]],40)
   drum(0,1009,0,373,42,395,48)
   bottle(0,1030,-91);both(s=>wine(134*s,1030,71))
 }else if(id==='server'){
   box(0,52,0,550,104,516)
   box(0,448,-293,623,860,30,9)
   both(s=>box(s*294,448,-3,35,860,550,8))
   box(0,63,-4,557,88,548,8);box(0,840,-4,557,75,548,8)
   box(0,833,283,533,49,25);both(s=>dial(204*s,832,300,14,13))
   const door=root.children.length
   box(0,431,290,547,749,16,8,0,glass)
   both(s=>{box(271*s,431,289,15,747,24);box(0,431+s*365,289,530,18,24)})
   box(-278,452,298,18,331,62)
   articulate(root.children.slice(door),{kind:'hinge',label:'冷藏柜门',link:'front',pivot:[277,0,298],axis:'y',angle:99})
   for(let i=0;i<8;i++){
     const y=124+i*89
     const shelf=root.children.length
     box(0,y,12,522,10,517)
     box(0,y+6,270,522,20,13)
     both(s=>box(s*254,y+12,13,10,17,504))
     articulate(root.children.slice(shelf),{kind:'pull',label:'酒架 '+(8-i),requires:'front',delta:[0,0,338]})
   }
 }else if(id==='wine'){
   lathe(-77,0,0,[[0,0],[80,0],[116,26],[112,54],[34,161],[24,225],[29,281],[26,281],[20,224],[29,156],[107,56],[108,29],[77,7],[0,7]],32,glass)
   both(s=>wine(113,0,s*73))
 }else if(id==='filter'){
   box(0,14,0,461,28,247,8)
   drum(-146,173,-69,11,327);box(-101,251,-1,162,13,169)
   drum(-79,306,0,37,122,117);drum(-79,34,0,77,18)
   lathe(-79,39,0,[[0,0],[78,0],[79,16],[49,113],[65,146],[61,146],[45,115],[71,10],[0,8]],26,glass)
   both(s=>cup(138,28,s*59,48))
 }else if(id==='hifi'){
   box(0,37,0,388,65,493,12);box(0,215,-118,375,337,252,28);box(0,321,96,381,128,190,17)
   both(s=>{dial(s*105,333,192,38,20);dial(s*105,333,204,30,6)
     bend([[s*135,262,132],[s*188,223,167],[s*168,109,181]],8)
     box(172*s,398,0,14,46,435)
   })
   drum(0,237,113,53,58);bend([[15,223,139],[36,218,188],[69,216,319]],14)
   for(let i=-9;i<=9;i++)box(i*16,75,124,9,14,207)
   drum(0,117,115,39,71,46)
 }else if(id==='mill'){
   box(0,24,0,182,48,249,18);box(0,175,-52,137,306,131,19)
   drum(0,248,34,78,154);drum(0,165,34,27,45)
   drum(0,367,34,42,94,103);drum(0,437,34,105,56);drum(0,478,34,109,27)
   for(let i=0;i<24;i++){const a=i*pi/12;drum(80*Math.sin(a),293,34+80*Math.cos(a),4,36,4,8)}
   drum(0,94,61,39,92,49)
 }else if(id==='pour'){
   box(0,17,0,204,34,202,13);dial(70,21,102,15,19)
   drum(0,106,0,91,149,61);drum(0,185,0,63,11);round(0,201,0,14)
   bend([[-62,76,0],[-121,95,0],[-149,169,0],[-183,190,0]],8)
   bend([[61,157,0],[125,148,0],[127,68,0],[76,59,0]],14)
 }else if(id==='bowl'){
   box(0,24,0,254,47,410,20);box(0,195,-122,151,336,145,55)
   const mixer=root.children.length
   box(0,331,0,172,145,403,67);drum(0,257,58,34,108)
   lathe(0,46,58,[[0,0],[61,0],[97,49],[126,181],[118,181],[90,55],[59,8],[0,8]],36)
   for(let i=0;i<6;i++){
     const a=i*pi/3,x=Math.sin(a)*53,z=Math.cos(a)*53
     bend([[0,214,58],[x,166,58+z],[0,91,58],[-x,166,58-z],[0,214,58]],3)
   }
   articulate([root.children[mixer],root.children[mixer+1],...root.children.slice(mixer+3)],{kind:'lift',label:'搅拌机头',pivot:[0,307,-128],axis:'x',angle:-41})
 }else if(id==='bread'){
   box(0,96,0,318,192,197,41)
   both(s=>{box(0,189,39*s,235,21,46,10);box(0,201,s*39,197,5,26,2)})
   for(let j=-1;j<=1;j++)dial(j*79,73,99,22,16)
   articulate(box(148,109,0,52,18,72,6),{kind:'slide',label:'升降杆',delta:[0,-77,0]})
 }else if(id==='steam'){
   both(s=>box(s*278,176,0,42,348,431,12))
   box(0,176,-197,517,343,37,6);box(0,32,0,520,60,431,8);box(0,314,0,529,72,431,7)
   box(0,149,0,498,12,355)
   const door=root.children.length
   box(0,159,213,565,251,38,18)
   box(0,154,234,514,199,19,8,0,glass);box(0,267,254,421,24,63)
   articulate(root.children.slice(door),{kind:'fold',label:'蒸烤箱门',axis:'x',angle:86,pivot:[0,36,227]})
   both(s=>dial(204*s,311,214,21,38))
 }else if(id==='squeeze'){
   box(0,82,0,209,164,221,29);dial(0,86,103,31,34);drum(0,182,0,80,59)
   lathe(0,206,0,[[0,0],[68,0],[92,243],[86,243],[62,9],[0,9]],16,glass)
   drum(0,454,0,97,24);drum(0,477,0,43,29)
   bend([[84,402,0],[143,398,0],[148,298,0],[73,267,0]],12)
 }else if(id==='tea'){
   box(0,17,0,468,34,335,9)
   for(const x of [-120,0,120]){
     saucer(x,34,77,56);cup(x,41,77,46)
     drum(x,91,77,42,17,11);round(x,107,77,11)
     cup(x,34,-81,39)
   }
 }else if(id==='pot'){
   drum(0,18,0,226,36,226,52);set(0,36,0)
 }else if(id==='porcelain'){
   for(let i=0;i<8;i++)saucer(-128,i*10,0,125)
   for(let i=0;i<4;i++)cup(108,i*24,0,82)
 }else if(id==='bottle'){
   box(0,14,0,382,28,184)
   both(s=>{box(s*182,87,0,18,153,176);box(0,89,s*83,364,22,16)})
   for(let i=0;i<4;i++)bottle(i*86-128,28,0,.81)
 }else if(id==='rack'){
   box(0,9,0,481,18,285,7)
   for(let i=0;i<10;i++){
     const x=-203+i*45
     bend([[x,18,-109],[x,94,-96],[x,94,96],[x,18,109]],5)
     if(i!==9)drum(x+22,132,0,115,14).rotation.z=pi/2
   }
 }else if(id==='brunch'){
   lathe(0,0,0,[[0,0],[65,0],[80,25],[182,81],[181,93],[70,33],[0,18]],40)
   for(let i=0;i<8;i++){let a=i*pi/4;round(105*Math.cos(a),96,105*Math.sin(a),44,46,43)}
   round(0,92,0,63,76,62)
 }else if(id==='pair'||id==='feast'){
   const pair=id==='pair'
   const w=pair?1426:1120
   box(0,717,0,w,66,pair?782:w,17)
   four((s,t)=>box(s*(w/2-74),351,t*(pair?331:486),72,702,72,7))
   const seats=pair?2:4
   for(let i=0;i<seats;i++){
     const a=2*pi*i/seats,c=Math.sin(a),s=Math.cos(a),r=pair?572:746
     const x=r*c,z=r*s
     drum(x,408,z,213,70,219,32)
     four((u,v)=>{const leg=drum(x+u*123,194.261536,z+v*123,14,390,21,14);leg.rotation.x=-v*.13;leg.rotation.z=u*.13})
     const b=pair?308:455
     saucer(b*c,750,b*s,78);cup(b*c,757,b*s,50)
   }
   set(0,750,0)
 }else if(id==='window'){
   box(0,73,0,2275,146,815,22)
   both(s=>{
     box(s*731,212,-21,758,136,732,48)
     box(s*731,427,-297,741,372,148,46,-.18)
     box(s*236,250,0,51,215,602)
   })
   box(0,368,0,621,59,655,8)
   set(0,397,0)
 }else if(id==='column'){
   drum(0,42,0,364,84,337,44);drum(0,859,0,26,1704)
   for(let i=0;i<4;i++){
     const h=103+i*409,start=root.children.length
     drum(0,h,0,342,38,339,42)
     for(let j=0;j<10;j++){
       const a=j*pi/5+i*.31
       bottle(263*Math.cos(a),h+19,263*Math.sin(a))
     }
     const m=add(new T.TorusGeometry(335,9,8,44),0,h+165,0);m.rotation.x=pi/2
     four((s,t)=>drum(237*s,h+85,237*t,9,165))
     articulate(root.children.slice(start),{kind:'rotate',label:'旋转酒架 '+(4-i),axis:'y',angle:180})
   }
   drum(0,1714,0,348,49,318,40)
 }else if(id==='tower'){
   drum(0,226,0,9,452)
   for(let i=0;i<3;i++){
     const h=42+i*148,r=169-32*i
     drum(0,h,0,r,12,r+6,44);drum(0,h-21,0,r*.35,38)
     for(let j=0;j<8-i*2;j++){
       const a=j*pi/(4-i),x=Math.cos(a)*(r-38),z=Math.sin(a)*(r-38)
       drum(x,h+23,z,23,34,31,12);round(x,h+47,z,29,19,29);round(x,h+70,z,9)
     }
   }
   round(0,458,0,20)
 }else if(id==='prep'){
   four((s,t)=>drum(313*s,231,124*t,11,462))
   for(const h of [37,224,428])box(0,h,0,652,21,272,8)
   for(let i=-2;i<=2;i++){
     cup(i*112,47.5,0,46);saucer(i*112,234,0,52);cup(i*112,241,0,37)
     const x=i*114;drum(x,501,0,43,127);drum(x,571,0,45,15);round(x,584,0,10)
   }
 }else if(id==='harp'){
   both(s=>{box(s*654,1048,0,46,2096,92);box(s*654,42,0,82,84,619)})
   for(const h of [881,1466,2031])box(0,h,0,1328,44,h<900?440:317)
   for(let i=-5;i<=5;i++){
     bottle(i*97,903,0)
     for(const h of [1445,2010]){
       const before=root.children.length
       wine(i*108,0,0)
       const m=root.children[before];m.rotation.x=pi;m.position.y=h
     }
   }
 }else if(id==='rack-bar'){
   four((s,t)=>{dial(s*563,53,t*261,53,34);drum(s*563,541,t*261,16,984)})
   for(const h of [119,523,962]){
     box(0,h,0,1168,37,562,8)
     both(t=>box(0,h+51,t*261,1112,71,16))
   }
   both(t=>{for(let i=0;i<5;i++)bottle(208*i-412,137,121*t)})
   for(let i=-3;i<=3;i++)wine(i*144,541,0)
   set(298,980,0)
 }else if(id==='matcha'){
   box(0,12,0,637,24,312,10)
   drum(-167,72,0,109,96,110,44);drum(-167,144,0,104,48,99,44)
   drum(-167,200,0,13,78);box(-105,232,0,162,19,32,8)
   drum(-44,266,0,14,76)
   cup(86,24,0,76)
   drum(218,69,0,31,90,36)
   for(let j=0;j<24;j++){
     const a=j*pi/12,c=Math.cos(a),s=Math.sin(a)
     bend([[218+c*26,108,s*26],[218+c*34,131,s*34],[218+c*39,168,s*39],[218+c*20,178,s*20]],2.3,8)
   }
 }else throw Error(asset)
 return root
}
