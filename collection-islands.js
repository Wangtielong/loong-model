// Original kitchen studies. Dimensions and offsets are in millimetres.
// Each work surface is drawn from its back left corner. +Z is the serving side.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { articulate } from './kinematics.js'

export const items = [
  ['span','双墩悬梁备餐岛'],['floor','错层长桌餐岛'],
  ['halo','圆桌环抱餐岛'],['galley','双轨层架水槽岛'],
  ['wing','透光端翼早餐岛'],['pantry','滑盖藏格料理岛'],
  ['reed','凹廊竖棂长岛'],['atoll','双弧侍酒岛'],
  ['gallery','玻璃展廊茶岛'],['bent','折返茶席半岛'],
  ['edge','斜板悬挑中岛'],['balcony','架空长腿水吧岛'],
  ['ribbon','下沉花槽备餐岛'],['banks','双体连桥分享岛'],
  ['vault','端架净水岛'],['mortar','瀑布边烘焙岛'],
  ['jetty','垂直接桌餐岛'],['twin','高低双盆洗涤岛'],
  ['lift','抬高早餐吧台'],['wheel','切角小食吧台'],
  ['cellar','交叉酒格品鉴岛'],['mill','研磨咖啡吧台'],
  ['studio','挂轨备菜岛'],['turn','旋臂餐台岛'],
  ['meal','卡座对坐餐岛'],['charcoal','双灶煎烤岛'],
  ['trolley','脚轮双层餐车'],['drop','双折页早餐岛'],
  ['bench','厚板刀架备餐台'],['fold','折腿靠墙半岛'],
  ['pier','四足单灶小岛'],['coast','弧端收纳半岛'],
  ['shelf','开架茶水台'],['rim','独立窄身洗涤台'],
  ['kiosk','侧挂吧台'],['basket','抽筐蔬果台']
].map(([id,name],i)=>({
  id:'isle-'+id, name, category:'岛台',
  tier:i<14?'高定':i<26?'中定':'基础', collection:'islands'
}))

const pi=Math.PI, vec=(x,y,z)=>new T.Vector3(x,y,z)
const chalk=new T.MeshStandardMaterial({color:0xf1f1ee,roughness:.8})
const glass=new T.MeshStandardMaterial({color:0xdbe6e9,roughness:.25,transparent:true,opacity:.28,depthWrite:false})

// A small library of actual component solids shared by the plans below.
// Only the final root is changed from millimetres to metres.
export function make(id){
  const root=new T.Group()
  root.name=id
  let parent=root
  function add(g,x=0,y=0,z=0,mat=chalk){
    const mesh=new T.Mesh(g,mat)
    mesh.position.set(x,y,z);parent.add(mesh)
    return mesh
  }
  function at(x,y,z,angle,fn){
    const last=parent
    parent=new T.Group();last.add(parent)
    parent.position.set(x,y,z);parent.rotation.y=angle
    fn()
    parent=last
  }
  function joint(spec,fn){
    const first=parent.children.length
    fn()
    return articulate(parent.children.slice(first),spec)
  }
  // Thin internal panels share sharp edges. Fronts and handles keep their
  // normal bevels. All coordinates in this module are local millimetres.
  function panel(x,y,z,w,h,d){
    if(!(Math.min(w,h,d)>0)) throw Error(id+' empty liner '+[w,h,d])
    add(new T.BoxGeometry(w,h,d),x+w/2,y+h/2,z+d/2)
  }
  function drawer(x,y,z,w,h,d,face,label='抽屉',requires){
    joint({kind:'drawer',label,delta:[0,0,d*.84],...(requires?{requires}:{})},()=>{
      face()
      const t=10
      panel(x,y,z-d,w,t,d)
      for(const a of [x,x+w-t])panel(a,y+t,z-d,t,h-t,d)
      panel(x+t,y+t,z-d,w-2*t,h-t,t)
    })
  }
  const door=(x,y,z,right,label,fn)=>joint({kind:'hinge',label,axis:'y',angle:right?89:-89,pivot:[x,y,z]},fn)
  function b(x,y,z,w,h,d,r=2,mat=chalk){
    const m=Math.min(w,h,d)
    if(!(m>0))throw Error(id+' invalid panel '+[w,h,d])
    return add(new RoundedBoxGeometry(w,h,d,r>8?2:1,Math.min(m*.44,r)),x+w/2,y+h/2,z+d/2,mat)
  }
  function pole(a,q,r,rt=r,n=16){
    const delta=vec(...q).sub(vec(...a))
    const mid=vec(...a).lerp(vec(...q),.5)
    const o=add(new T.CylinderGeometry(rt,r,delta.length(),n),mid.x,mid.y,mid.z)
    o.quaternion.setFromUnitVectors(vec(0,1,0),delta.normalize())
    return o
  }
  function cyl(x,y,z,r,h,rt=r,n=32){
    return add(new T.CylinderGeometry(rt,r,h,n),x,y+h/2,z)
  }
  // Rounded rectangular plan profile, oriented for horizontal extrusions.
  function contour(x,z,w,d,r){
    const p=new T.Shape()
    const R=Math.min(r,w*.5-.1,d*.5-.1)
    p.moveTo(x+R,z);p.lineTo(x+w-R,z)
    p.absarc(x+w-R,z+R,R,-pi/2,0,false);p.lineTo(x+w,z+d-R)
    p.absarc(x+w-R,z+d-R,R,0,pi/2,false);p.lineTo(x+R,z+d)
    p.absarc(x+R,z+d-R,R,pi/2,pi,false);p.lineTo(x,z+R)
    p.absarc(x+R,z+R,R,pi,pi*1.5,false)
    p.closePath();return p
  }
  function slab(shape,y,h,e=1.8,n=5){
    e=Math.min(e,h/3)
    const g=new T.ExtrudeGeometry(shape,{curveSegments:n,depth:h-2*e,
      bevelEnabled:true,bevelThickness:e,bevelSize:e,bevelSegments:2})
    g.rotateX(pi/2)
    return add(g,0,y+h-e,0)
  }
  function round(x,y,z,w,h,d,r,n=6){
    const e=Math.min(h*.18,2)
    return slab(contour(x+e,z+e,w-2*e,d-2*e,r-e),y,h,e,n)
  }
  function poly(points,y,h){
    return slab(new T.Shape(points.map(([x,z])=>new T.Vector2(x,z))),y,h,1.5)
  }
  function lathe(x,y,z,profile,n=24){
    return add(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n),x,y,z)
  }
  function disc(x,y,z,r,h,n=48){
    return lathe(x,y,z,[[0,0],[r-3,0],[r-1,.65],[r,2.5],[r,h-2.5],[r-1,h-.65],[r-3,h],[0,h]],n)
  }
  function pedestal(x,z,r,h){
    disc(x,0,z,r,16)
    cyl(x,16,z,r*.46,h-41,r*.25,44)
    disc(x,h-25,z,r*.68,25)
  }
  // The first and last cross sections of partial tori and tubes are open
  // in Three. Close both with a flat polygon and independent end normals.
  function closeEnds(g){
    const {radialSegments:n,tubularSegments:k}=g.parameters
    const src=g.attributes.position, pts=Array.from(src.array)
    const normals=Array.from(g.attributes.normal.array),idx=Array.from(g.index.array)
    for(const end of [0,k]){
      const first=pts.length/3
      for(let j=0;j<n;j++){
        const i=g.type==='TubeGeometry'?end*(n+1)+j:j*(k+1)+end
        pts.push(src.getX(i),src.getY(i),src.getZ(i))
      }
      const v=j=>new T.Vector3().fromArray(pts,3*(first+j))
      const normal=v(1).sub(v(0)).cross(v(2).sub(v(0))).normalize()
      if(end)normal.negate()
      for(let j=0;j<n;j++)normals.push(normal.x,normal.y,normal.z)
      for(let j=1;j<n-1;j++)idx.push(first,first+j+(end?1:0),first+j+(end?0:1))
    }
    g.deleteAttribute('uv')
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    g.setIndex(idx);return g
  }
  function tap(x,y,z){
    // Closed, mitre-free swan neck. The two vertical tangents align the spout.
    cyl(x,y,z,26,10);cyl(x,y+10,z,20,129)
    pole([x,y+98,z],[x-33,y+98,z],16)
    joint({kind:'rotate',label:'龙头扳手',axis:'x',angle:36,pivot:[x-35,y+98,z]},()=>{
      pole([x-35,y+88,z],[x-35,y+173,z+9],6)
    })
    joint({kind:'rotate',label:'出水弯管',axis:'y',angle:48,pivot:[x,y+139,z]},()=>{
      cyl(x,y+139,z,13,113)
      const arc=new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>
        vec(x,y+252+94*Math.sin(pi*i/12),z+94-94*Math.cos(pi*i/12))))
      const g=new T.TubeGeometry(arc,20,13,16)
      add(closeEnds(g))
      cyl(x,y+201,z+188,13,51);cyl(x,y+185,z+188,14,16)
    })
  }
  function plate(x,y,z,r=105,n=3){
    for(let i=0;i<n;i++)
      lathe(x,y+i*11,z,[[0,0],[r*.59,0],[r*.75,4],[r,18],[r-.8,22],[r*.71,9],[0,8]])
  }
  function bowl(x,y,z,r=138){
    lathe(x,y,z,[[0,0],[r*.43,0],[r*.55,5],[r*.72,r*.16],[r*.93,r*.42],[r,r*.65],[r-5,r*.65],[r*.87,r*.43],[r*.64,r*.19],[r*.4,12],[0,12]],32)
  }
  function flask(x,y,z,h=263,r=36){
    lathe(x,y,z,[[0,0],[r-4,0],[r,4],[r,h*.62],[r*.96,h*.68],[r*.71,h*.74],[14,h*.78],[14,h-19],[16,h-16],[16,h-7],[14,h-5],[14,h],[0,h]],18)
  }
  function cup(x,y,z){
    lathe(x,y,z,[[0,0],[26,0],[32,7],[42,83],[38,84],[30,14],[0,10]],20)
    const loop=new T.TorusGeometry(24,4.8,8,14,pi)
    loop.rotateZ(-pi/2);add(closeEnds(loop),x+34,y+44,z)
  }
  function tea(x,y,z){
    round(x,y,z,490,16,253,42)
    cyl(x+150,y+16,z+125,64,91,73)
    disc(x+150,y+107,z+125,66,8,28);cyl(x+150,y+115,z+125,11,13)
    pole([x+95,y+49,z+125],[x+38,y+109,z+125],22,13)
    let loop=new T.TorusGeometry(68,6,10,26,pi)
    add(closeEnds(loop),x+150,y+83,z+125)
    cup(x+327,y+16,z+64);cup(x+352,y+16,z+183)
  }
  function wine(x,y,z){
    disc(x,y,z,167,12)
    flask(x-36,y+12,z-47);flask(x+51,y+12,z-42,302,39)
    for(const i of [-1,1]) {
      const a=x+i*68
      cyl(a,y+12,z+60,37,4,34,20);cyl(a,y+16,z+60,4,95,4,12)
      lathe(a,y+111,z+60,[[0,0],[20,6],[34,17],[42,33],[43,61],[37,102],[34,102],[40,54],[36,28],[31,20],[18,10],[0,5]],20)
    }
  }
  function boards(x,y,z,n=4){
    for(let i=0;i<n;i++){
      const h=257-i%3*30
      b(x+i*44,y,z,20,h,208,7)
      b(x+i*44,y+h-4,z+78,20,84,52,8)
    }
  }
  function rail(x,y,z,w){
    for(const a of [x+21,x+w-21])pole([a,y,z],[a,y,z+63],9)
    pole([x,y,z+63],[x+w,y,z+63],10)
  }
  function hob(x,y,z,w=690,d=470,burners=4){
    round(x,y,z,w,12,d,22)
    const ww=w/(burners/2)
    for(let i=0;i<burners;i++){
      const cx=x+ww*(.5+Math.floor(i/2)),cz=z+(i%2?.71:.262)*d
      const r=(i===1||i===2?.202:.16)*d
      const rim=new T.TorusGeometry(r,2,6,36);rim.rotateX(pi/2)
      add(rim,cx,y+12,cz)
      cyl(cx,y+12,cz,6,1.5,6,12)
    }
    for(let i=0;i<burners;i++)cyl(x+w/2+(i-(burners-1)/2)*38,y+12,z+d-22,9,3,9,12)
  }
  // The aperture is cut all the way through the worktop. The basin walls,
  // bottom and drain occupy the open cabinet volume below it.
  function wet(x,y,z,w,t,d,basins){
    const deck=contour(x+2,z+2,w-4,d-4,9)
    for(const [u,v,a,c,faucet=true,drop=180] of basins){
      deck.holes.push(contour(u-1.5,v-1.5,a+3,c+3,29.5))
      const walls=contour(u-8,v-8,a+16,c+16,36)
      walls.holes.push(contour(u-1,v-1,a+2,c+2,29))
      slab(walls,y-drop,drop-t,1)
      round(u-8,y-drop-6,v-8,a+16,6,c+16,36)
      cyl(u+a/2,y-drop,v+c*.71,43,3)
      cyl(u+a/2,y-drop+3,v+c*.71,33,2)
      if(faucet)tap(u+a/2,y,v-56)
    }
    slab(deck,y-t,t,2)
  }
  function drainer(x,y,z,width,depth,n=10){
    for(let i=0;i<n;i++)b(x+i*width/(n-1),y,z,9,6,depth,2)
  }
  // Thin reveals, actual shelves and a recessed plinth. Front codes describe
  // a closed panel, drawers, a glazed door, a slot, an open shelf or an oven.
  function cabinet(x,z,w,d,h,run,foot=85,pull=false,under=[],rear=[]){
    const a=foot
    if(a>0){
      if(a<150)b(x+40,0,z+52,w-80,a,d-126)
      else{
        for(const u of [x+48,x+w-48])for(const v of [z+47,z+d-49])
          pole([u,0,v],[u,a,v],13,18)
        for(const v of [z+47,z+d-49])b(x+46,a-24,v-13,w-92,24,26)
      }
    }
    b(x,a,z+(rear.length?22:0),w,21,d-(rear.length?44:22))
    if(!rear.length)b(x,a+21,z,w,h-a-22,15)
    const span=(w-20)/run.length,F=z+d,z0=z+(rear.length?23:16),E=F-23
    // Where a sink spans two bays the divider stops below the bowl.
    for(let j=0;j<=run.length;j++){
      const u=x+j*span
      const top=under.reduce((t,[l,r,h])=>u+20>l&&u<r?Math.min(t,h):t,h)
      b(u,a+21,z0,20,top-a-21,E-z0)
    }
    for(const [i,kind] of [...run].entries()){
      const u=x+20+span*i,sw=span-20
      // Move the service opening to the opposite face only where a
      // perpendicular dining slab or bracket blocks the front of this bay.
      const reverse=rear.includes(i)
      if(reverse)at(2*u+sw,0,z+F,pi,buildBay)
      else buildBay()
      function buildBay(){
        if(rear.length)b(u-10,a+21,z,sw+20,h-a-22,15)
        const face=(lo,hi,knob=false)=>{
          b(u-7,lo,F-20,span-5,hi-lo,20,2.6)
          if(knob||pull){
            const bar=Math.min(195,sw*.62)
            b(u+(sw-bar)/2,hi-56,F,bar,10,24)
          }
        }
        const right=i%2===1
        const jamb=right?u+sw+(kind==='g'?7:8):u-7
        const headroom=under.reduce((t,[l,r,y])=>u+sw>l&&u<r?Math.min(t,y):t,h)
        function pullout(lo,hi){
          const bottom=Math.max(a+25,lo+7),top=Math.min(headroom-5,bottom+(hi-bottom)*.75)
          drawer(u+9,bottom,F-20,sw-18,top-bottom,Math.min(575,d-53),()=>face(lo,hi),
            reverse?'背面抽屉':'抽屉',id==='isle-fold'?'fold':null)
        }
        if(kind==='s'||kind==='g'){
          const mids=kind==='s'?[.45]:[.31,.64]
          for(const fraction of mids)b(u,a+(h-a)*fraction,z0,sw,19,d-63)
          if(kind==='g'){
            door(jamb,a+4,F,right,reverse?'背面玻璃门':'玻璃门',()=>{
              for(const shift of [-7,sw-12])b(u+shift,a+4,F-22,19,h-a-9,22)
              for(const t of [a+4,h-23])b(u+12,t,F-22,sw-24,18,22)
              b(u+12,a+22,F-13,sw-24,h-a-45,6,1,glass)
            })
            plate(u+sw*.5,a+19+(h-a)*.31,z+d*.72,Math.min(118,sw*.37),3)
            bowl(u+sw*.5,a+19+(h-a)*.64,z+d*.69,Math.min(124,sw*.4))
          }
        }else if(kind==='d'||kind==='t'){
          const bounds=kind==='t'?[a+2,a+.36*(h-a),a+.72*(h-a),h-17]:[a+1,a+(h-a)*.47,h-17]
          for(let k=1;k<bounds.length;k++)pullout(bounds[k-1]+3,bounds[k]-3)
        }else if(kind==='o'){
          const m=h-610
          pullout(a+2,m-5)
          for(const y of [m,m+469])panel(u,y,z0,sw,16,E-z0)
          panel(u,m+16,F-603,sw,453,12)
          panel(u+8,m+154,F-580,sw-16,10,528)
          joint({kind:'fold',label:'烤箱门',axis:'x',angle:88,pivot:[u,m,F]},()=>{
            b(u-7,m,F-20,span-5,483,20)
            b(u+20,m+40,F,sw-40,377,10,3,glass)
            b(u+38,m+432,F,sw-76,17,45)
          })
          b(u-7,m+486,F-20,span-5,119,20)
          for(const c of [u+80,u+sw-80])pole([c,h-95,F],[c,h-95,F+17],21)
        }else{
          const slats=kind==='r'
          door(jamb,a+3,F+(pull?24:slats?9:0),right,(reverse?'背面':'')+(slats?'格栅门':'柜门'),()=>{
            face(a+3,h-20)
            if(slats){
              const n=Math.max(3,Math.round(sw/47))
              for(let j=0;j<n;j++)b(u-1+j*(sw+2)/n,a+10,F,(sw+2)/n-8,h-a-39,9,2)
            }
          })
          panel(u,a+.42*(h-a),z0,sw,16,E-z0-16)
        }
      }
    }
  }
  function counter(x,z,w,d,h,pattern,t=30,foot=85,handles=false,rear=[]){
    cabinet(x+15,z+16,w-30,d-32,h-t,pattern,foot,handles,[],rear)
    b(x,h-t,z,w,t,d,4)
  }
  function legs(x,z,w,d,h,g=47,openFront=false){
    for(const a of [x,x+w-g])for(const v of [z,z+d-g])b(a,0,v,g,h,g,3)
    for(const v of openFront?[z]:[z,z+d-g])b(x+g,h-72,v,w-2*g,72,g)
    for(const a of [x,x+w-g])b(a,h-72,z+g,g,72,d-2*g)
  }
  function stem(x,z,h,r){
    cyl(x,0,z,r,11)
    cyl(x,11,z,43,h-30,39)
    cyl(x,h-19,z,116,19)
  }
  switch(id){
    // Integrated architectural pieces
    case 'isle-span': {
      cabinet(32,22,623,923,868,'t',35)
      cabinet(2395,22,623,923,868,'s',35)
      for(const p of [0,3018])b(p,0,8,32,868,947,4)
      for(const z of [55,787])b(655,777,z,1740,91,62)
      b(0,868,0,3050,47,970,5)
      hob(176,915,235,704,485)
      plate(2698,56,728,119,4);bowl(2700,35+833*.45+19,740,148)
      break
    }
    case 'isle-floor': {
      cabinet(18,16,1980,954,878,'cdd',62,false,[[131,711,696]])
      wet(0,910,0,2020,32,990,[[141,291,560,411]])
      drainer(750,910,314,310,380)
      b(1998,694,75,1532,57,844,5)
      b(3414,0,75,116,694,844,4)
      b(2036,659,187,1378,35,52)
      b(2036,659,758,1378,35,52)
      bowl(2628,751,493,151)
      break
    }
    case 'isle-halo': {
      counter(0,0,2240,900,900,'rcct',48,74)
      disc(2448,900,435,706,52,80)
      pedestal(2448,435,207,900)
      joint({kind:'rotate',label:'餐桌转盘',axis:'y',angle:145,pivot:[2448,952,435]},()=>{
        disc(2448,952,435,327,25,56)
        tea(2198,977,305)
      })
      break
    }
    case 'isle-galley': {
      cabinet(16,15,2708,941,876,'dtccd',84,false,[[912,1535,702]])
      wet(0,905,0,2740,29,980,[[922,322,603,420]])
      drainer(1584,905,322,318,417)
      for(const x of [102,2618]){
        for(const z of [55,257])b(x,905,z,20,770,20)
        for(const y of [1295,1653])b(x,y,75,20,19,182)
      }
      for(const y of [1314,1672])b(39,y,17,2662,22,290)
      for(const x of [323,425,527])flask(x,1336,149,264)
      plate(2210,1336,159,110)
      break
    }
    case 'isle-wing': {
      cabinet(0,0,1940,1000,871,'rdd',187)
      b(-16,871,-16,1972,32,1032,5)
      b(1100,903,486,2290,45,600,5)
      b(3235,10,537,29,893,514,3,glass)
      b(3214,0,516,71,10,556)
      for(const z of [533,1040])b(3231,10,z,37,893,15,2)
      b(3214,872,516,71,31,556)
      round(208,903,57,891,19,302,40)
      for(const a of [335,647,950])disc(a,922,189,101,13,30)
      bowl(2626,948,815,144)
      plate(700,903,701,122,4)
      break
    }
    case 'isle-pantry': {
      cabinet(16,25,2528,925,844,'dtcr',74)
      b(0,844,0,2560,26,972)
      b(0,870,0,1430,58,972)
      b(1430,870,0,1130,58,65)
      for(const u of [1430,1688,1946,2205])b(u,870,65,16,58,875)
      b(1430,870,940,1130,58,32)
      joint({kind:'slide',label:'滑盖',initial:1,delta:[760,0,0],link:'cover'},()=>{
        b(2190,928,27,1212,46,915,7)
        tea(2494,974,354)
      })
      b(2523,870,65,37,58,875)
      joint({kind:'slide',label:'端部支撑',initial:1,delta:[696,0,0],link:'cover'},
        ()=>b(3274,0,82,45,928,807))
      for(const z of [309,632])b(1446,870,z,744,49,14)
      for(const u of [1454,1712,1970])b(u,870,83,225,20,203,8)
      bowl(643,928,432,134)
      break
    }
    case 'isle-reed': {
      cabinet(24,15,520,1040,879,'d',59)
      cabinet(2346,15,520,1040,879,'t',59)
      b(544,59,15,1802,820,483)
      b(552,0,53,1786,59,435)
      const edge=t=>555+137*(2*t-1)**2
      for(let i=0;i<43;i++){
        const t=(i+.5)/43,z=edge(t)
        const x=544+1802*t
        b(x-18,59,498,36,820,z-498-6)
        const slat=b(x-18,59,z-6,36,820,15,3)
        slat.rotation.y=-Math.atan((2*t-1)*548/1802)
      }
      b(0,879,0,2890,26,1072,3)
      bowl(610,905,320);plate(2173,905,363,133,3)
      break
    }
    case 'isle-atoll': {
      round(0,870,0,2580,45,1000,500,12)
      round(72,0,72,2436,84,856,428,9)
      // Leave the flat front open between the two semicircular end returns.
      const shell=new T.Shape()
      shell.moveTo(500,53);shell.lineTo(2080,53)
      shell.absarc(2080,500,447,-pi/2,pi/2,false)
      shell.lineTo(2072,947);shell.lineTo(2072,95);shell.lineTo(503,95)
      shell.lineTo(503,947);shell.lineTo(500,947)
      shell.absarc(500,500,447,pi/2,pi*1.5,false)
      shell.closePath()
      slab(shell,84,786,2,10)
      panel(502,84,97,1570,18,850)
      for(let i=0;i<4;i++){
        const w=389,x=505+391*i,right=i%2===1
        if(i)panel(x-9,102,99,16,768,844)
        panel(x+8,419,100,w-16,15,800)
        door(right?x+w:x,85,985,right,i===2?'玻璃门':'侍酒柜门',()=>{
          b(x,85,949,w,764,17,2,i===2?glass:chalk)
          b(523+391*i,818,966,346,14,19,1.5)
        })
      }
      disc(540,915,485,320,34,48);wine(540,949,485)
      round(1103,915,177,1062,49,235,117)
      for(const x of [1260,1628,1996])cyl(x,964,291,68,27,72)
      break
    }
    case 'isle-gallery': {
      cabinet(54,27,2480,764,868,'gdcg',173)
      b(0,868,0,2588,48,835,6)
      for(const u of [0,2534])b(u,0,0,54,868,835)
      b(74,916,69,2436,32,215)
      tea(984,916,386)
      break
    }
    case 'isle-bent': {
      counter(0,0,2430,830,910,'dcrt',35,92,false,[2,3])
      b(1610,711,830,808,44,1440,5)
      b(1610,0,2178,808,711,92,5)
      b(1893,0,830,235,711,95)
      for(const x of [1732,2262])b(x,667,909,30,44,1269)
      tea(1764,755,1429)
      bowl(388,910,386,152)
      break
    }
    case 'isle-edge': {
      for(const x of [357,2327]){
        const s=x<1000?1:-1
        const profile=new T.Shape([
          [x,0],[x+156,0],[x+156+211*s,816],[x+211*s,816]
        ].map(p=>new T.Vector2(...p)))
        const g=new T.ExtrudeGeometry(profile,{depth:746,bevelThickness:2,bevelSize:2,bevelSegments:2})
        add(g,0,2,118)
      }
      b(98,820,155,2644,45,56)
      for(const x of [98,1784])b(x,820,768,958,45,56)
      b(0,865,0,2840,45,985,6)
      b(1056,624,110,728,15,657)
      panel(1056,639,110,728,226,15)
      for(const u of [1056,1412,1768])panel(u,639,125,16,226,642)
      for(const u of [1056,1422])
        drawer(u+26,648,767,310,157,562,()=>b(u,639,767,362,206,22),'悬抽')
      hob(1070,910,263)
      tea(118,910,311)
      break
    }
    case 'isle-balcony': {
      cabinet(0,0,3060,890,870,'tcdgs',232,true,[[737,1353,702]])
      wet(-17,908,-17,3094,38,924,[[747,265,596,421]])
      boards(2593,538.1,613,4)
      plate(2746,253,660,100,3)
      break
    }
    case 'isle-ribbon': {
      cabinet(15,18,2490,944,873,'drrd',77,false,[[163,850,702],[999,2346,765]])
      wet(0,906,0,2520,33,980,[[174,200,665,450],[1010,98,1325,222,false,121]])
      for(let i=0;i<6;i++){
        const u=1132+i*210
        round(u-89,791,123,178,126,172,13)
        for(let j=0;j<3;j++){
          let blade=b(u-54+j*39,906,189,25,88+(j*5+i*73)%66,13,6)
          blade.rotation.z=(1-j)*.29
          blade.rotation.y=(i-1)*.34
        }
      }
      break
    }
    case 'isle-banks': {
      counter(0,0,1178,995,875,'ct',42,72)
      counter(2042,0,1178,995,875,'sd',42,72)
      b(665,875,217,1890,77,702,5)
      for(const u of [762,2330])b(u,840,995,120,52,17)
      plate(2350,93,706,124,4)
      bowl(2349,72+(833-72)*.45+19,701)
      tea(1331,952,402)
      break
    }
    // Residential fitted islands
    case 'isle-vault': {
      cabinet(399,16,1640,807,870,'tdc',75,true,[[1003,1503,700]])
      wet(0,907,0,2060,37,838,[[1013,217,480,383]])
      for(const y of [62,395,769])b(0,y,16,399,23,807)
      for(const z of [33,773])b(16,0,z,34,870,34)
      plate(220,85,210,105,4)
      bowl(216,418,541,129)
      drainer(679,907,255,275,313,8)
      break
    }
    case 'isle-mortar': {
      b(0,0,0,62,837,898);b(2158,0,0,62,837,898)
      cabinet(62,13,2096,843,837,'dot',97,true)
      b(0,837,0,2220,62,898,4)
      round(170,899,147,773,25,549,43)
      pole([351,966,401],[753,966,401],42,42,34)
      for(const x of [351,753])pole([x,966,401],[x+(x===351?-112:112),966,401],20,15,24)
      bowl(1777,899,333,122)
      break
    }
    case 'isle-jetty': {
      counter(0,0,2220,782,898,'csgd',24,98,false,[2])
      b(704,704,782,812,41,1308,4)
      b(787,0,1845,644,704,84,5)
      b(848,0,782,512,704,46)
      for(const u of [769,1421])b(u,663,828,32,41,1017)
      tea(874,745,1354)
      break
    }
    case 'isle-twin': {
      cabinet(10,14,2165,868,867,'dccd',80,true,[[417,1664,650]])
      wet(0,902,0,2185,35,896,[[428,281,531,415],[994,281,660,415,false,219]])
      drainer(1706,902,300,329,365)
      for(let i=0;i<9;i++)b(1061+i*37,902,241,12,11,500,3)
      break
    }
    case 'isle-lift': {
      counter(0,0,2340,840,890,'tccr',27,100)
      for(const x of [260,1425])b(x,890,492,38,166,326)
      b(124,1056,442,1716,43,622,5)
      b(298,939,510,1127,15,219)
      cup(798,1099,755);cup(1396,1099,755)
      plate(2093,890,215,112,3)
      break
    }
    case 'isle-wheel': {
      const top=[[3,3],[1834,3],[2196,360],[2196,575],[1843,938],[3,938]]
      poly(top,876,37)
      cabinet(26,24,1287,867,876,'dr',65)
      for(const x of [1640,1750])b(x,0,263,31,876,455)
      poly([[1313,223],[1841,223],[2054,442],[2054,494],[1841,713],[1313,713]],165,26)
      plate(1490,191,373,95,3)
      bowl(1786,913,435,123)
      break
    }
    case 'isle-cellar': {
      cabinet(16,22,606,825,865,'t',80)
      cabinet(1510,22,606,825,865,'d',80)
      b(622,80,22,888,785,335)
      b(622,80,357,888,32,480)
      b(0,865,0,2132,40,865)
      for(const x of [631,1069]){
        for(const y of [112,483]){
          b(x,y+352,358,434,19,482)
          for(const s of [1,-1]){
            const pane=b(x-52,y+167,365,539,17,s===1?468:458)
            pane.rotation.z=s*.68
          }
        }
      }
      for(const x of [628,1062,1498])b(x,112,357,12,753,480)
      for(const x of [842,1286])for(const y of [161,532])at(x,y,421,0,()=>{
        const container=parent;flask(0,0,0,313,41)
        container.rotation.x=pi/2
      })
      wine(1556,905,450)
      break
    }
    case 'isle-mill': {
      counter(0,0,1670,755,904,'tgd',32,83)
      // Filter bar with hopper, group head, drip tray and crockery.
      b(155,904,79,506,36,425,7)
      b(155,940,79,506,346,170,8)
      b(155,1198,249,506,88,218,8)
      for(const x of [284,524]){
        cyl(x,1165,350,52,33)
        pole([x,1176,327],[x-63,1176,212],9)
        cup(x,940,345)
        pole([x,1240,467],[x,1240,483],18)
      }
      cyl(806,904,221,83,242)
      cyl(806,1146,221,63,127,82)
      cyl(806,1273,221,84,12)
      b(758,1064,275,96,44,76)
      cup(813,904,364)
      break
    }
    case 'isle-studio': {
      counter(0,0,1928,755,882,'tcs',43,111,true)
      for(const u of [90,1820])b(u,882,96,20,483,20)
      pole([110,1215,105],[1820,1215,105],11)
      b(40,1365,9,1848,25,239)
      for(let i=0;i<4;i++){
        const u=318+i*289
        pole([u,1224,108],[u,1104,174],5)
        b(u-14,1086,159,28,49,22,7)
        b(u-91,906,160,182,193,19,8)
      }
      round(294,882,248,741,33,397,54)
      flask(1530,882,264);flask(1630,882,303,232)
      break
    }
    case 'isle-turn': {
      counter(0,0,1760,808,888,'drt',38,87)
      cyl(1400,888,432,232,39)
      joint({kind:'rotate',label:'旋臂餐桌',axis:'y',angle:-35.1,initial:1,pivot:[1400,927,432]},()=>at(1400,927,432,-pi*.195,()=>{
        round(-343,0,-337,1754,46,674,335,9)
        stem(1095,0,927,209)
        const child=parent.children.slice(1)
        for(const obj of child)obj.position.y-=927
        tea(470,46,-128)
      }))
      break
    }
    case 'isle-meal': {
      at(2394,0,738,pi,()=>counter(0,0,2394,738,897,'cdcc',34,93))
      b(112,0,747,2170,316,499)
      b(59,316,739,2276,72,578,8)
      for(const x of [84,1201]){
        b(x,388,850,1109,69,459,22)
        const pad=b(x,411,747,1109,378,108,25)
        pad.rotation.x=-.083
      }
      round(563,698,1452,1268,44,648,278,8)
      pedestal(1197,1776,236,698)
      tea(964,742,1622)
      break
    }
    case 'isle-charcoal': {
      counter(0,0,2234,968,898,'tot',32,152)
      hob(298,898,224,666,494)
      round(1094,898,208,702,21,523,22)
      for(let k=0;k<24;k++)b(1134+k*27,919,227,10,13,488,3)
      for(let j=0;j<4;j++)cyl(1220+j*140,898,789,23,17)
      b(145,898,63,1810,108,37,4)
      break
    }
    // Compact and freestanding
    case 'isle-trolley': {
      const w=950,d=491
      for(const x of [48,w-48])for(const z of [46,d-46]){
        joint({kind:'rotate',label:'万向轮',pivot:[x,87,z],axis:'y',angle:90},()=>{
          pole([x-18,42,z],[x+18,42,z],42,42,24)
          pole([x-24,42,z],[x+24,42,z],13)
          for(const a of [x-26,x+18])b(a,36,z-11,8,53,22)
        })
        cyl(x,89,z,27,7)
        cyl(x,96,z,16,658)
      }
      for(const y of [105,735]){
        b(0,y,0,w,28,d,6)
        for(const u of [0,w-12])b(u,y+28,0,12,44,d,3)
        for(const v of [0,d-12])b(12,y+28,v,w-24,44,12,3)
      }
      for(const v of [71,419])pole([950,781,v],[1068,868,v],12)
      pole([1068,868,62],[1068,868,428],12)
      plate(248,133,224,117,4);bowl(646,133,226,123)
      tea(213,763,106)
      break
    }
    case 'isle-drop': {
      cabinet(26,14,658,605,844,'t',84,true)
      b(0,844,0,710,34,634,3)
      // The two independent drop leaves start in opposite poses. The
      // triangular brackets must swing in before a leaf can descend.
      for(const s of [-1,1]){
        const left=s<0,link=left?'wing-l':'wing-r',initial=left?0:1
        const leaf={kind:'fold',label:left?'左折页':'右折页',axis:'z',link,initial}
        const shut=left?0:-90,open=left?-90:0
        joint({...leaf,pivot:left?[-2,841,0]:[712,844,0],path:[
          {t:0,angle:shut},{t:.54,angle:open},{t:1,angle:open}
        ]},()=>left?b(-37,360,0,34,481,634):b(715,844,0,488,34,634,3))
        for(const v of [67,567]){
          const px=left?11:698,turn=s*(v===67?-90:90),base=left?turn:0
          joint({...leaf,axis:'y',pivot:[px,0,v],path:[
            {t:0,angle:turn-base},{t:.54,angle:turn-base},{t:.82,angle:-base},{t:1,angle:-base}
          ]},()=>at(px,0,v,base*pi/180,()=>{
            pole([0,506,0],[0,833,0],9)
            pole([0,531,0],[188*s,833,0],9)
            b(left?-198:0,832,-9,198,left?8:12,18)
          }))
        }
      }
      for(const v of [83,518]){
        pole([-2,841,v],[-2,841,v+50],8)
        pole([712,844,v],[712,844,v+50],7)
      }
      plate(335,878,344,119,3)
      joint({kind:'slide',label:'右折页',link:'wing-r',initial:1,path:[
        {t:0,delta:[-388,0,-100]},{t:.82,delta:[-388,0,-100]},{t:1}
      ]},()=>bowl(918,878,291,105))
      break
    }
    case 'isle-bench': {
      legs(48,41,1232,623,799,66,true)
      b(0,799,0,1328,107,705,8)
      for(const x of [114,1180])b(x,165,77,34,46,555)
      for(let j=0;j<8;j++)b(114,211,87+67*j,1100,22,57)
      b(114,614,70,1100,15,544)
      for(const u of [114,656,1198])panel(u,629,70,16,170,544)
      for(const [u,w,grip] of [[121,533,207],[664,530,854]]){
        drawer(u+17,635,614,w-34,122,495,()=>{
          b(u,618,614,w,162,23)
          rail(grip,703,637,196)
        })
      }
      b(123,906,135,240,191,119,5)
      for(let i=0;i<4;i++)b(144+i*55,1097,181,19,122,32,6)
      bowl(972,906,369,127)
      break
    }
    case 'isle-fold': {
      cabinet(0,0,972,366,734,'ds',67)
      b(-12,734,-1,996,36,368,4)
      // Stow the tray, lift the leaf a few degrees for floor clearance,
      // slide the crossed legs flat and finally park the whole leaf upright.
      const fold={kind:'fold',label:'折腿桌板',axis:'x',link:'fold',initial:1}
      joint({...fold,pivot:[0,770,369],path:[
        {t:0,angle:-90},{t:.42,angle:-11},{t:.84,angle:-11},{t:.91},{t:1}
      ]},()=>{
        b(-12,734,369,996,36,836,4)
        for(const x of [68,875])b(x-66,708,830,132,26,352)
        function legsPath(angle,delta){return [{t:0,angle,delta},{t:.42,angle,delta},{t:.84},{t:1}]}
        joint({...fold,pivot:[0,728,897],path:legsPath(110.37,[0,-44,275])},()=>{
          for(const x of [68,875]){
            pole([x,6,1165],[x,728,897],19)
            pole([x+(x<500?-21:-62),454,999],[x+(x<500?62:21),454,999],16)
          }
          pole([68,121,1121],[875,121,1121],14)
        })
        joint({...fold,pivot:[0,725,1147],path:legsPath(61.42,[0,-82,45])},()=>{
          for(const x of [109,834])pole([x,9,757],[x,725,1147],19)
        })
      })
      joint({...fold,path:[{t:0,delta:[0,0,-324]},{t:.91,delta:[0,0,-324]},{t:1}]},
        ()=>tea(239,770,379))
      break
    }
    case 'isle-pier': {
      legs(28,21,980,588,829,36)
      b(0,829,0,1036,32,630,5)
      b(64,127,22,908,37,586)
      b(64,485,43,908,22,524)
      hob(96,861,78,324,454,2)
      cyl(356,164,332,156,149)
      joint({kind:'lift',label:'锅盖',delta:[0,99,0]},()=>{
        disc(356,313,332,163,12);cyl(356,325,332,26,23)
      })
      for(const x of [144,512])b(x,276,305,56,15,54,4)
      bowl(736,507,263,148);plate(305,507,298,125,3)
      break
    }
    case 'isle-coast': {
      cabinet(0,21,905,640,860,'td',83)
      function endcap(x,y,w,h,d){
        const p=new T.Shape()
        p.moveTo(x,2);p.lineTo(x+w-d*.5,2)
        p.absarc(x+w-d*.5,d/2,d/2-2,-pi*.5,pi*.5,false)
        p.lineTo(x,d-2);p.closePath()
        slab(p,y,h,2,9)
      }
      endcap(-11,860,1473,41,682)
      for(const y of [83,452])endcap(907,y,519,28,682)
      cyl(1184,0,332,42,83)
      cyl(1184,111,332,27,341);cyl(1184,480,332,27,380)
      plate(1080,111,524,95,3)
      flask(978,480,422);flask(1041,480,540)
      break
    }
    case 'isle-shelf': {
      legs(14,12,1407,409,828,26)
      b(40,126,12,1355,11,409)
      b(742,137,12,653,13,409)
      b(40,411,12,1355,24,409)
      b(0,828,0,1435,24,433,3)
      joint({kind:'pull',label:'抽拉碗架',delta:[0,0,297]},()=>{
        b(44,138,16,694,12,405)
        for(let i=0;i<9;i++){
          pole([106+i*68,150,61],[106+i*68,150,350],8)
          pole([106+i*68,150,118],[106+i*68,259,118],8)
          pole([106+i*68,150,285],[106+i*68,259,285],8)
        }
      })
      plate(264,435,223,113,4)
      bowl(624,435,208,151)
      tea(822,852,106)
      break
    }
    case 'isle-rim': {
      legs(26,26,1050,624,867,42)
      wet(0,900,0,1102,33,676,[[137,153,509,387]])
      drainer(728,900,152,237,376,8)
      b(68,130,26,966,26,624)
      for(const x of [68,1016])panel(x,575,36,18,16,544)
      drawer(85,595,580,932,102,510,()=>{
        b(68,584,580,966,211,47)
        rail(167,694,627,760)
      },'水槽下抽屉')
      break
    }
    case 'isle-kiosk': {
      counter(0,0,1206,656,901,'rd',35,98,false,[0,1])
      for(const x of [214,963]) {
        b(x,574,640,27,282,46)
        b(x,782,686,27,74,332)
        pole([x+14,617,686],[x+14,781,986],11)
      }
      b(43,856,656,1120,45,428,6)
      tea(334,901,133)
      break
    }
    case 'isle-basket': {
      legs(22,16,1220,628,837,46)
      b(0,837,0,1264,49,660,6)
      b(68,142,20,1128,27,619);b(68,454,20,1128,27,619)
      for(let i=0;i<2;i++)for(let j=0;j<2;j++){
        const x=84+558*i,y=169+312*j,offset=i===0&&j===1?218:0,z=46+offset
        joint({kind:'pull',label:(i?'右':'左')+(j?'上':'下')+'拉篮',initial:offset/460,delta:[0,0,460]},()=>{
          b(x,y,z,533,19,550)
          for(const u of [x,x+512])b(u,y+19,z+21,21,204,508)
          for(const v of [z,z+529])for(let a=0;a<3;a++)b(x,y+24+70*a,v,533,55,21)
          b(x+194,y+182,z+550,145,8,25)
        })
      }
      boards(159,886,143,3);bowl(936,886,322,139)
      break
    }
    default: throw RangeError('Unknown island '+id)
  }
  // A single common scale preserves the proportions of every component.
  root.scale.setScalar(.001)
  const bounds=new T.Box3().setFromObject(root,true)
  root.position.set(-(bounds.max.x+bounds.min.x)*.5,-bounds.min.y,-(bounds.max.z+bounds.min.z)*.5)
  root.updateMatrixWorld(true)
  return root
}
