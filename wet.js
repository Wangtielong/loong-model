// Original parametric fixtures. Metres, +Y up, +Z front. The origin is the
// lower face of the installation envelope. No image maps or external models.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {articulate} from './kinematics.js'
import {joinery} from './casework.js'

const pi=Math.PI, {sin,cos}=Math
const names = ['Freestanding bath','Smart WC','Wall hung WC','Basin cabinet','Vessel basin','Shower column','Shower screen','Kitchen units','Kitchen sink','Gas hob','Side by side refrigerator','Steam oven','Laundry tower']

export function make(id,variant=null) {
  if (!Number.isInteger(id) || id<28 || id>40) throw new RangeError('Unknown fixture')
  const root=new T.Group()
  root.name=names[id-28]
  const surface=(name,color,roughness)=>new T.MeshStandardMaterial({name,color,roughness})
  const clay=surface('Matte white',0xeeeDE9,.86)
  const china=surface('Glazed white',0xf3f2ee,.41)
  const satin=surface('Satin white',0xe4e5e3,.44)
  const inside=surface('Recessed white',0xd6d8d8,.75)
  const frost=surface('Frosted white',0xdde1e2,.28)
  const {caseBox,tray}=joinery(root,clay)
  const start=()=>root.children.length
  const move=(from,spec)=>articulate(root.children.slice(from),spec)
  const cache=new Map()
  function mesh(name,geom,mat,x=0,y=0,z=0){
    const m=new T.Mesh(geom,mat)
    m.name=name;m.position.set(x,y,z)
    m.castShadow=m.receiveShadow=true
    root.add(m)
    return m
  }
  function shape(k,maker){
    if(!cache.has(k)){
      let g=maker()
      g.deleteAttribute('uv')
      g.clearGroups()
      if(!g.index) g=mergeVertices(g,.0000001)
      cache.set(k,g)
    }
    return cache.get(k)
  }
  function box(name,x,y,z,w,h,d,r=.002,mat=clay){
    r=Math.min(r,.45*Math.min(w,h,d))
    const g=shape(['b',w,h,d,r].join(),()=>r ? new RoundedBoxGeometry(w,h,d,r>=.008 ? 2:1,r) : new T.BoxGeometry(w,h,d))
    return mesh(name,g,mat,x,y,z)
  }
  function cyl(name,x,y,z,r,h,mat=satin,axis='y',n=24,rt=r){
    const g=shape(['c',r,h,n,rt].join(),()=>new T.CylinderGeometry(rt,r,h,n))
    const m=mesh(name,g,mat,x,y,z)
    if(axis==='z')m.rotation.x=pi/2
    if(axis==='x')m.rotation.z=-pi/2
    return m
  }
  function bead(name,x,y,z,r,t,mat=satin,axis='z',n=48){
    const g=shape(['o',r,t,n].join(),()=>new T.TorusGeometry(r,t,6,n))
    const m=mesh(name,g,mat,x,y,z)
    if(axis==='y')m.rotation.x=pi/2
    return m
  }
  function pipe(name,pts,r,mat=satin,steps=28){
    const path=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)))
    const g=new T.TubeGeometry(path,steps,r,12,false)
    g.deleteAttribute('uv')
    return mesh(name,g,mat)
  }
  // Sections are [elevation, width, depth, plan corner radius or zero for
  // elliptical, centre Z, centre X]. Walk up the exterior then down the well.
  // Small planar lands preserve crisp changes in curvature at the rim.
  function shell(name,sections,mat=china,N=48,ring=false){
    const p=[],idx=[]
    const n=N/4
    for(const [y,w,d,r=0,z=0,x=0] of sections){
      for(let i=0;i<N;i++){
        const q=Math.floor(i/n),a=r ? (q+(i%n)/(n-1))*pi/2 : 2*pi*i/N
        const dx=r ? (q===0||q===3?1:-1)*(w/2-r)+r*cos(a) : w/2*cos(a)
        const dz=r ? (q<2?1:-1)*(d/2-r)+r*sin(a) : d/2*sin(a)
        p.push(x+dx,y,z+dz)
      }
    }
    const end=(sections.length-1)*N
    for(let a=0;a<end;a+=N)for(let i=0;i<N;i++){
      const u=a+i,v=a+(i+1)%N
      idx.push(u,u+N,v+N,u,v+N,v)
    }
    if(ring){
      for(let i=0;i<N;i++){
        const j=(i+1)%N
        idx.push(end+i,i,j,end+i,j,end+j)
      }
    }else for(const [at,s] of [[0,sections[0]],[end,sections.at(-1)]]){
      const centre=p.length/3
      p.push(s[5]||0,s[0],s[4]||0)
      for(let i=0;i<N;i++){
        const a=at+i,b=at+(i+1)%N
        if(at===0)idx.push(centre,a,b)
        else idx.push(centre,b,a)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setIndex(idx);g.computeVertexNormals()
    return mesh(name,g,mat)
  }
  function plug(x,y,z,r=.031){
    cyl('Waste rim',x,y+.001,z,r,.002,satin)
    cyl('Drain shadow',x,y+.002,z,r*.8,.002,inside)
    const mark=start()
    cyl('Plug shaft',x,y+.0035,z,r*.14,.003)
    cyl('Pop-up cap',x,y+.004,z,r*.71,.004,china)
    move(mark,{kind:'lift',label:'弹跳下水器',delta:[0,.008,0],link:'cap'+x})
    const stem=cyl('Plug stem',x,y+.0025,z,r*.115,.001)
    articulate(stem,{kind:'lift',label:'弹跳下水器',pivot:[x,y+.002,z],scale:[1,9,1],link:'cap'+x})
  }
  function mixer(x,y,z,tall=false){
    const h=tall?.235:.134
    cyl('Tap foot',x,y+.004,z,.026,.008)
    cyl('Mixer',x,y+h/2+.008,z,.019,h)
    cyl('Valve',x,y+h+.022,z,.018,.026)
    const lever=box('Lever',x,y+h+.037,z+.033,.024,.008,.089,.003,satin)
    articulate(lever,{kind:'rotate',label:'龙头把手',axis:'x',pivot:[x,y+h+.036,z],angle:-22})
    box('Spout',x,y+h-.019,z+.068,.032,.021,.152,.006,satin)
    cyl('Aerator',x,y+h-.031,z+.131,.011,.009)
  }
  const reveal=.003
  function fronts(x,z,w,b,t,count=1){
    const step=(t-b)/count
    for(let i=0;i<count;i++){
      const face=box(count===1?'Door':'Drawer',x,b+step*(i+.5),z-.009,w-reveal,step-reveal,.018,.0016)
      if(count===1){
        const side=x>0?1:-1
        articulate(face,{kind:'hinge',label:'柜门',pivot:[x+side*(w-reveal)/2,b,z],axis:'y',angle:90*side})
      }else{
        const bottom=b+step*i+.026
        const top=id===31?Math.min(.376,b+step*(i+.79)):b+step*(i+.79)
        tray([face],x,bottom,z-.018,w-.071,top-bottom,id===31?.426:.52)
      }
    }
  }

  if(id===28){
    const L=variant||1.7, D=.78+(L-1.7)*.24
    shell('Inset foot',[[0,L-.416,D-.286],[.018,L-.407,D-.276],[.043,L-.392,D-.257]],satin,64)
    shell('Bath shell',[
      [.028,L-.438,D-.251],[.029,L-.366,D-.223],[.04,L-.332,D-.204],[.076,L-.288,D-.175],
      [.235,L-.164,D-.104],[.444,L-.042,D-.026],[.538,L-.006,D-.004],[.561,L,D],
      [.57,L-.006,D-.006],[.573,L-.018,D-.018],[.573,L-.043,D-.043],[.57,L-.055,D-.055],
      [.561,L-.062,D-.062],[.525,L-.07,D-.07],[.397,L-.142,D-.112],[.238,L-.309,D-.191],
      [.161,L-.42,D-.253],[.12,L-.526,D-.332],[.107,L-.602,D-.386],[.104,L-.694,D-.437]],china,80)
    plug(0,.104,0,.041)
    box('Overflow',0,.486,-D/2+.044,.102,.011,.006,.002,inside)
  }
  if(id===29 || id===30){
    const wall=id===30
    // A broad, flattened rear and a continuous bowed front.
    const L=wall?.548:.691, W=wall?.364:.388, H=wall?.275:.39
    const section=(y,w,d,r)=>[y,w,d,r,-L/2+d/2]
    const depth=wall?.478:.491, z=(L-depth)/2-.008
    shell('Porcelain bowl',[
      section(0,W-.121,L-.182,.093),section(.004,W-.103,L-.171,.1),
      section(.022,W-.072,L-.134,.124),section(H*.39,W-.063,L-.121,.132),
      section(H*.54,W-.054,L-.088,.143),section(H*.69,W-.019,L-.029,.159),
      section(H*.79,W-.005,L-.005,.167),section(H*.91,W,L,.17),
      section(H-.011,W,L,.17),section(H-.003,W-.005,L-.005,.169),
      section(H,W-.018,L-.018,.164),[H,W-.051,L-.068,.144,-.01],
      [H,W-.074,depth-.087,.128,z],[H-.008,W-.078,depth-.092,.127,z],
      [H*.83,W-.094,depth-.135,.116,z],[H*.63,W-.152,depth-.214,.094,z-.021],
      [H*.48,W-.238,.151,.061,z-.059],[H*.46,W-.26,.13,.05,z-.059]],china)
    const seat=shell('Seat',[[H+.006,W-.042,depth-.021,.148,z],[H+.009,W-.018,depth-.007,.16,z],
      [H+.021,W-.014,depth,.16,z],[H+.029,W-.023,depth-.006,.158,z],
      [H+.03,W-.061,depth-.047,.129,z],[H+.03,W-.123,depth-.134,.108,z],
      [H+.026,W-.133,depth-.14,.106,z],[H+.01,W-.129,depth-.137,.106,z],
      [H+.006,W-.116,depth-.129,.108,z]],satin,48,true)
    const lid=shell('Lid',[[H+.032,W-.029,depth-.017,.156,z],[H+.035,W-.006,depth,.166,z],
      [H+.044,W-.004,depth,.168,z],[H+.053,W-.013,depth-.008,.165,z],
      [H+.056,W-.028,depth-.026,.16,z],[H+.059,W-.129,depth-.111,.11,z]],china)
    articulate(lid,{kind:'lift',label:'盖板',link:'lid',axis:'x',pivot:[0,H+.059,z-depth/2+.001],angle:-90})
    articulate(seat,{kind:'lift',label:'座圈',requires:'lid',axis:'x',pivot:[0,H+.063,z-depth/2+.001],angle:-90})
    if(!wall){
      const b=-L/2+(L-depth)/2
      box('Hinge housing',0,H+.042,b,W-.045,.092,L-depth-.015,.035,china)
      box('Control strip',0,H+.089,b-.014,.146,.004,.022,.002,satin)
      const mark=start()
      cyl('Side dial',W/2-.014,H+.041,b,.024,.02,satin,'x')
      box('Index',W/2-.003,H+.057,b,.002,.009,.003,.001,inside)
      move(mark,{kind:'rotate',label:'侧旋钮',axis:'x',pivot:[0,H+.041,b],angle:90})
    } else {
      for(const s of [-1,1])cyl('Hinge',s*.079,H+.025,-L/2+.047,.016,.062,satin,'x')
    }
  }
  if(id===31){
    const w=variant||1.2, k=w>=1.4?2:1, d=.505
    box('Vanity floor',0,.009,-.013,w-.018,.018,d-.052,.002)
    box('Vanity back',0,.241,-.23,w-.054,.446,.018)
    for(const s of [-1,1])box('Cheek',s*(w/2-.018),.241,-.013,.018,.446,d-.052)
    for(let j=0;j<k;j++){
      const x=(j+.5)*w/k-w/2
      fronts(x,d/2-.012,w/k-.012,0,.462,2)
      const a=w/k
      // Solid integrated counter transitions to a softened rectangular bowl.
      const c=Math.min(.64,a-.151)
      shell('Integrated basin',[[.385,c-.14,.18,.042,.043],[.389,c-.075,.23,.055,.043],
        [.398,c-.039,.28,.066,.043],[.429,c-.01,.318,.07,.043],[.46,c+.016,.349,.074,.043],
        [.464,c+.032,.355,.075,.043],[.464,a-.016,d-.016,.012],[.465,a-.004,d-.004,.009],
        [.469,a,d,.008],[.516,a,d,.008],[.52,a-.006,d-.006,.009],
        [.52,a-.019,d-.017,.011],[.52,c+.027,.353,.078,.043],[.52,c+.012,.338,.073,.043],
        [.512,c,.326,.069,.043],[.445,c-.046,.282,.061,.043],[.417,c-.075,.245,.052,.043],
        [.408,c-.127,.201,.048,.043],[.407,c-.158,.175,.041,.043]],china,40).position.x=x
      plug(x,.407,.015)
      mixer(x,.52,-.186)
    }
  }
  if(id===32){
    shell('Vessel',[[0,.39,.218],[.005,.424,.244],[.024,.464,.286],
      [.103,.545,.364],[.139,.56,.38],[.145,.554,.374],[.145,.534,.354],
      [.137,.528,.348],[.083,.495,.309],[.045,.424,.247],[.028,.358,.198],[.025,.315,.175]],china,60).position.z=.042
    plug(0,.025,.042)
    mixer(0,0,-.197,true)
  }
  if(id===33){
    for(const s of [-1,1]){
      cyl('Mixer escutcheon',s*.076,.61,-.232,.032,.017,satin,'z')
      cyl('Feed',s*.076,.61,-.202,.016,.061,satin,'z')
      const mark=start()
      cyl('Thermostat control',s*.116,.61,-.164,.023,.053,satin,'x')
      box('Dial marker',s*.132,.633,-.164,.012,.002,.004,.0008,inside)
      move(mark,{kind:'rotate',label:s>0?'温控旋钮':'流量旋钮',axis:'x',pivot:[0,.61,-.164],angle:s*95})
    }
    cyl('Thermostat',0,.61,-.164,.022,.177,satin,'x')
    cyl('Riser',0,1.108,-.164,.011,.995)
    cyl('Wall clamp',0,1.417,-.202,.014,.078,satin,'z')
    pipe('Gooseneck',[[0,1.6,-.164],[0,1.645,-.162],[0,1.682,-.133],[0,1.687,-.078],
      [0,1.687,.228],[0,1.676,.258],[0,1.646,.263]],.011)
    cyl('Swivel',0,1.638,.263,.017,.043)
    const overhead=start()
    cyl('Overhead rose',0,1.609,.263,.141,.017,china,'y',56,.138)
    cyl('Diffuser',0,1.599,.263,.132,.004,satin,'y',56)
    for(const [r,n] of [[.037,10],[.075,18],[.115,28]])for(let i=0;i<n;i++){
      const a=i*2*pi/n
      cyl('Spray outlet',r*cos(a),1.596,.263+r*sin(a),.0024,.003,china,'y',8)
    }
    move(overhead,{kind:'rotate',label:'顶喷倾角',pivot:[0,1.617,.263],axis:'x',angle:20})
    const handset=start()
    cyl('Slider',0,1.012,-.164,.017,.058)
    cyl('Holder',.044,1.012,-.164,.011,.084,satin,'x')
    cyl('Hand shower',.087,1.051,-.155,.014,.217)
    cyl('Hand rose',.087,1.191,-.153,.052,.027,china,'z',36)
    cyl('Hand diffuser',.087,1.191,-.138,.045,.005,satin,'z',36)
    move(handset,{kind:'slide',label:'手持花洒',link:'handset',delta:[0,.317,0]})
    const neck=pipe('Upper hose',[[.087,.956,-.155],[.098,.826,-.13],[.114,.74,-.106],[.152,.528,-.067]],.0075,satin,20)
    articulate(neck,{kind:'slide',label:'手持花洒',link:'handset',scale:[1,1+.317/.428,1],pivot:[0,.528,0]})
    pipe('Hose',[[.152,.528,-.067],[.171,.375,-.044],[.155,.091,.006],
      [.061,.013,.024],[-.051,.054,.014],[-.089,.242,-.038],[-.047,.49,-.133],[-.047,.595,-.163]],.0075,satin,60)
  }
  if(id===34){
    const w=variant||1.4,h=2.06
    const glass=surface('Translucent glass',0xe1e9ec,.19)
    glass.transparent=true;glass.opacity=.29;glass.depthWrite=false
    const door=Math.min(.75,w*.61),split=w/2-door
    for(const x of [-w/2+.012,w/2-.012])box('Wall channel',x,h/2,0,.024,h,.032,.002,satin)
    box('Sill',0,.009,0,w-.048,.018,.031,.002,satin)
    box('Header',0,h-.009,0,w-.048,.018,.03,.002,satin)
    const pane=(a,b)=>{
      const m=box('Glass',.5*(a+b),h/2,0,b-a,h-.042,.01,.001,glass)
      m.castShadow=false
      for(const x of [a,b])box('Glass edge',x,h/2,0,.0017,h-.042,.011,.0006,frost)
    }
    pane(-w/2+.024,split-.002)
    const mark=start()
    pane(split+.002,w/2-.024)
    for(const y of [.265,h-.265]){
      box('Hinge leaf',w/2-.054,y,.009,.065,.088,.013,.003,satin)
      cyl('Hinge pin',w/2-.03,y,.017,.008,.092,satin)
    }
    for(const sign of [-1,1]){
      for(const y of [.865,1.155])cyl('Return',split+.059,y,sign*.034,.009,.063,satin,'z')
      cyl('Pull',split+.059,1.01,sign*.062,.01,.35)
    }
    move(mark,{kind:'hinge',label:'淋浴玻璃门',axis:'y',pivot:[w/2-.03,0,.017],angle:90})
  }
  if(id===35){
    const w=variant||2.4, L=-w/2, R=w/2, span=w-.6, count=Math.round(span/.6)
    box('Plinth',0,.048,-.04,w-.085,.096,.505,.003,satin)
    for(const [low,high] of [[.096,.89],[.89,1.854],[1.854,2.325]]){
      caseBox(L+.3,low,.269,.6,high-low,.568)
      fronts(L+.3,.288,.6,low,high)
    }
    box('Counter',.3,.874,0,span,.032,.6,.004,china)
    box('Rear upstand',.3,1.176,-.29,span,.572,.018,.001,china)
    for(let i=0;i<count;i++){
      const x=L+.6+(i+.5)*span/count
      caseBox(x,.096,.269,span/count,.762,.568)
      caseBox(x,1.463,.037,span/count,.862,.336)
      fronts(x,.288,span/count,.096,.854,i===count-1?3:1)
      fronts(x,.056,span/count,1.463,2.325)
    }
    box('Undercabinet strip',.3,1.459,-.045,span-.08,.008,.022,.002,satin)
  }
  if(id===36){
    // Overmount lip, y=0.203 is the cutout datum. The underside follows the bowl.
    shell('Sink',[[0,.62,.274,.068,.041],[.004,.654,.295,.073,.041],
      [.025,.683,.321,.065,.041],[.071,.701,.34,.055,.041],[.196,.714,.352,.053,.041],
      [.202,.722,.36,.056,.041],[.203,.79,.468,.024],[.204,.796,.474,.022],
      [.209,.796,.474,.022],[.21,.79,.468,.024],[.21,.73,.367,.059,.041],
      [.209,.719,.357,.057,.041],[.203,.707,.345,.052,.041],
      [.07,.69,.327,.051,.041],[.033,.668,.304,.055,.041],
      [.015,.628,.272,.061,.041],[.013,.598,.247,.062,.041]],satin,40)
    plug(0,.013,.037,.047)
    const strainer=start()
    for(let i=0;i<8;i++){
      const a=i*pi/4
      cyl('Strainer',.024*cos(a),.019,.037+.024*sin(a),.003,.001,inside,'y',8)
    }
    move(strainer,{kind:'lift',label:'弹跳下水器',link:'cap0',delta:[0,.008,0]})
    cyl('Mixer flange',0,.215,-.19,.031,.011)
    cyl('Mixer body',0,.286,-.19,.023,.135)
    cyl('Handle pivot',.024,.301,-.19,.02,.052,satin,'x')
    const handle=cyl('Lever',.05,.344,-.19,.005,.089)
    articulate(handle,{kind:'rotate',label:'龙头把手',axis:'x',pivot:[0,.301,-.19],angle:40})
    const curve=[[0,.34,-.19],[0,.485,-.19]]
    for(let i=0;i<=10;i++){
      const t=pi*i/10
      curve.push([0,.518+.12*sin(t),-.07-.12*cos(t)])
    }
    curve.push([0,.465,.05])
    const neck=start()
    pipe('Swing spout',curve,.012,satin,42)
    const head=start()
    cyl('Pull-out head',0,.441,.05,.017,.068)
    cyl('Aerator',0,.405,.05,.014,.005,inside)
    move(head,{kind:'pull',label:'抽拉喷头',link:'extend',delta:[0,-.162,0]})
    const hose=cyl('Flexible hose',0,.475,.05,.007,.03)
    articulate(hose,{kind:'pull',link:'extend',label:'抽拉喷头',scale:[1,6.4,1],pivot:[0,.49,0]})
    move(neck,{kind:'rotate',label:'出水弯管',axis:'y',pivot:[0,.35,-.19],angle:48})
  }
  if(id===37){
    box('Recessed firebox',0,.022,0,.68,.044,.375,.009,satin)
    box('Hob surface',0,.05,0,.766,.014,.445,.006,china)
    for(const s of [-1,1]){
      const x=s*.201,z=-.012
      cyl('Tray',x,.061,z,.134,.008,satin,'y',48)
      cyl('Burner',x,.071,z,.082,.018,inside,'y',40)
      cyl('Burner cap',x,.084,z,.074,.009,satin,'y',40)
      bead('Burner ring',x,.09,z,.053,.004,china,'y')
      cyl('Inner burner',x,.091,z,.031,.01,china)
      bead('Pan trivet',x,.075,z,.119,.006,satin,'y')
      for(let i=0;i<4;i++){
        const a=pi*(i+.5)/2
        const radial=(r,y,w,h)=>{box('Pan support',x+r*cos(a),y,z+r*sin(a),w,h,.012,.002,satin).rotation.y=-a}
        radial(.125,.088,.019,.053);radial(.098,.111,.076,.013)
      }
      cyl('Dial seat',s*.043,.061,.153,.027,.008,satin)
      const mark=start()
      cyl('Dial',s*.043,.077,.153,.022,.026,china)
      box('Grip',s*.043,.093,.153,.009,.01,.039,.0025,satin)
      move(mark,{kind:'rotate',label:s>0?'右旋钮':'左旋钮',axis:'y',pivot:[s*.043,0,.153],angle:-98})
    }
  }
  function applianceDial(x,y,z,r) {
    cyl('Dial collar',x,y,z+.002,r+.004,.006,satin,'z',36)
    const mark=start()
    cyl('Dial',x,y,z+.014,r,.021,china,'z',36)
    box('Index',x,y+r*.69,z+.025,.002,.008,.0015,.0005,inside)
    move(mark,{kind:'rotate',label:'旋钮',axis:'z',pivot:[x,y,z],angle:-135})
  }
  if(id===38){
    box('Refrigerator plinth',0,.038,-.052,.836,.076,.56,.007,inside)
    caseBox(0,.045,.2555,.9,1.786,.601,.037)
    const split=-.066
    box('Partition',split,.938,-.0265,.026,1.712,.564,.004)
    for (const [l,r,s] of [[-.45,split,-1],[split,.45,1]]){
      const x=(l+r)/2
      const inner=l<-.4?l+.04:l+.016,outer=r>.4?r-.04:r-.016
      const middle=(inner+outer)/2
      for(const y of [.421,.683,.945,1.207,1.469]){
        box('Shelf',middle,y,-.058,outer-inner,.012,.49,.003,frost)
        box('Shelf lip',middle,y,.187,outer-inner,.021,.012,.003,satin)
      }
      const link=s<0?'freezer':'fridge'
      const bin=box('Crisper',middle,.244,.211,outer-inner,.294,.017,.005,frost)
      tray([bin],middle,.115,.2025,outer-inner-.008,.249,.484,s<0?'冷冻抽屉':'保鲜抽屉',{requires:link})
      const mark=start()
      box('Door gasket',x,.946,.261,r-l-.008,1.766,.012,.004,inside)
      box('Door',x,.946,.303,r-l-.005,1.777,.073,.012,clay)
      const h=split+s*.041
      for(const y of [.672,1.388])box('Handle stand',h,y,.357,.017,.028,.038,.004,satin)
      box('Handle',h,1.03,.383,.019,.797,.023,.007,satin)
      if(s<0){
        box('Temperature panel',-.294,1.418,.34,.123,.068,.004,.002,frost)
        for(let j=0;j<4;j++)cyl('Touch key',-.329+j*.024,1.407,.343,.004,.001,china,'z',12)
      }
      move(mark,{kind:'hinge',link,label:s<0?'冷冻室门':'冷藏室门',axis:'y',pivot:[s*.448,0,.276],angle:s*106})
    }
  }
  if(id===39){
    caseBox(0,.016,.2235,.558,.56,.5005,.026)
    box('Control block',0,.51,-.02675,.506,.08,.4485,.003,satin)
    for(const s of [-1,1]){
      box('Front stile',s*.274,.2975,.2305,.047,.595,.014)
      for(const y of [.142,.251,.36])box('Oven runner',s*.244,y,-.027,.018,.008,.416,.002,satin)
    }
    for(const [y,h] of [[.021,.042],[.5325,.125]])box('Front flange',0,y,.2305,.501,h,.014)
    box('Control panel',0,.537,.247,.593,.112,.023,.003,satin)
    for(const s of [-1,1])applianceDial(s*.206,.537,.2585,.026)
    box('Display',0,.537,.26,.158,.047,.004,.0015,frost)
    const mark=start()
    box('Door',0,.25,.251,.593,.453,.026,.004)
    box('Viewing window',0,.219,.265,.487,.298,.006,.003,frost)
    box('Window reveal',0,.219,.269,.452,.264,.003,.001,inside)
    for(const s of [-1,1])box('Standoff',s*.222,.428,.284,.034,.026,.044,.005,satin)
    box('Bar handle',0,.428,.309,.502,.026,.026,.006,satin)
    move(mark,{kind:'fold',label:'烤箱门',link:'oven',axis:'x',pivot:[0,.024,.264],angle:90})
    const rack=start()
    for(const x of [-.24,.24])cyl('Rack side',x,.26,-.02,.004,.4,satin,'z',12)
    for(let i=0;i<13;i++)cyl('Rack bar',0,.265,-.216+i*.032,.0028,.48,satin,'x',12)
    move(rack,{kind:'pull',label:'烤架',requires:'oven',delta:[0,0,.338]})
    const pan=start()
    box('Baking pan',0,.151,-.024,.489,.008,.413,.003,satin)
    for(const s of [-1,1]){
      box('Pan edge',s*.241,.168,-.024,.007,.026,.413,.002,satin)
      box('Pan lip',0,.168,-.024+s*.203,.475,.026,.007,.002,satin)
    }
    move(pan,{kind:'pull',label:'烤盘',requires:'oven',delta:[0,0,.345]})
    box('Vent',0,.012,.25,.564,.008,.022,.002,inside)
  }
  if(id===40){
    function escutcheon(name,x,y,z,r,hole,d,mat){
      const g=shape(['annulus',r,hole,d].join(),()=>{
        const ring=new T.Shape(),cutout=new T.Path()
        ring.absarc(0,0,r,0,pi*2,false)
        cutout.absarc(0,0,hole,0,pi*2,true)
        ring.holes.push(cutout)
        return new T.ExtrudeGeometry(ring,{curveSegments:32,depth:d,bevelEnabled:false})
      })
      return mesh(name,g,mat,x,y,z)
    }
    for (const x of [-.244,.244])for(const z of [-.233,.233])cyl('Levelling foot',x,.013,z,.028,.026,satin)
    for(const i of [0,1]){
      const b=.026+i*.843,y=b+.389
      caseBox(0,b,.25,.596,.82,.5505,.011)
      // A circular cutout and a return lip keep the drum visible through the
      // open hatch. Its front plane is separate from the dispenser cavity.
      const face=shape('laundry fascia',()=>{
        const plate=new T.Shape(),hole=new T.Path()
        plate.moveTo(-.297,0);plate.lineTo(.297,0);plate.lineTo(.297,.681)
        plate.lineTo(-.297,.681);plate.closePath()
        hole.absarc(0,.389,.207,0,pi*2,true)
        plate.holes.push(hole)
        return new T.ExtrudeGeometry(plate,{curveSegments:32,depth:.0185,bevelEnabled:false})
      })
      mesh(i?'Dryer':'Washer',face,clay,0,b,.25)
      const drum=shell('Drum',[[-.213,.428,.428],[.245,.428,.428],[.249,.423,.423],
        [.249,.397,.397],[.222,.389,.389],[.192,.41,.41],[-.184,.41,.41],[-.193,.37,.37]],satin,64)
      drum.rotation.x=pi/2;drum.position.y=y
      bead('Drum back',0,y,-.191,.135,.008,inside)
      box('Control fascia',.099,b+.748,.26975,.396,.134,.0395,.005)
      box('Return',-.292,b+.748,.26975,.01,.134,.0395)
      for(const [cy,h] of [[.6885,.015],[.8095,.011]])box('Trim',-.193,b+cy,.26975,.188,h,.0395)
      const fascia=box('Dispenser',-.193,b+.75,.291,.185,.105,.009,.004,satin)
      const recess=box('Finger recess',-.194,b+.722,.296,.114,.014,.004,.001,inside)
      const divider=box('Chamber divider',-.193,b+.746,.132,.007,.055,.309)
      tray([fascia,recess,divider],-.193,b+.706,.2865,.17,.072,.317,i?'冷凝水盒':'洗涤剂盒')
      box('Display',.172,b+.752,.291,.196,.076,.005,.002,frost)
      applianceDial(-.017,b+.75,.29,.04)
      escutcheon('Door surround',0,y,.2685,.243,.207,.015,china)
      escutcheon('Door gasket',0,y,.2835,.221,.195,.006,inside)
      const mark=start()
      bead('Port trim',0,y,.305,.212,.015,satin,'z',64)
      bead('Inner rim',0,y,.307,.182,.017,china,'z',64)
      cyl('Glass',0,y,.304,.17,.014,frost,'z',64)
      bead('Glass shoulder',0,y,.31,.147,.007,frost,'z',56)
      move(mark,{kind:'hinge',label:i?'烘干机门':'洗衣机门',axis:'y',pivot:[-.23,y,.318],angle:-108})
      if(!i){
        cyl('Filter recess',.214,b+.073,.27,.047,.003,inside,'z',32)
        cyl('Filter',.214,b+.073,.272,.029,.001,satin,'z',32)
        const service=cyl('Service panel',.214,b+.073,.275,.043,.004,clay,'z',32)
        articulate(service,{kind:'hinge',label:'检修盖',axis:'y',pivot:[.257,0,.277],angle:95})
      } else {
        for(let k=0;k<4;k++)box('Air intake',-.121,b+.041+k*.013,.269,.269,.005,.003,.001,inside)
      }
    }
    box('Stacking kit',0,.8575,-.012,.59,.023,.58,.003,satin)
  }
  // Centre the actual envelope including handles, fittings and hose.
  const bb=new T.Box3().setFromObject(root,true), centre=bb.getCenter(new T.Vector3())
  const delta=new T.Vector3(-centre.x,-bb.min.y,-centre.z)
  root.position.add(delta)
  root.updateMatrixWorld(true)
  return root
}
