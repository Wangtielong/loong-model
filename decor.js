import {articulate} from './kinematics.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// All dimensions are in metres. Each piece is made of solid, untextured surfaces.
const { sin, cos, PI, sqrt, pow } = Math
const TAU=2*PI
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const names = ['Arc floor light','Three suspended lights','Bedside light','Ripple curtains',
  'Indoor tree','Ceramic vase with branches','Tray and books','Low pile rug']

function indexed(vertices,faces) {
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

// Ascend the outside, return inside. Each pole uses a single centre vertex.
function sweep(section,outline) {
  const vertices=[],faces=[]
  let prev=[]
  for(const [r,y] of section) {
    const row=[]
    for(const [x,z] of r===0?[[0,0]]:outline(r)){
      row.push(vertices.length/3)
      vertices.push(x,y,z)
    }
    const n=Math.max(row.length,prev.length)
    if(prev.length)for(let j=0;j<n;j++){
      const a=prev[j%prev.length],b=prev[(j+1)%prev.length]
      const c=row[j%row.length],d=row[(j+1)%row.length]
      if(a!==b)faces.push(a,b,c)
      if(c!==d)faces.push(b,d,c)
    }
    prev=row
  }
  return indexed(vertices,faces)
}

function workshop(){
  const group=new T.Group()
  const white=new T.MeshStandardMaterial({name:'Plaster',color:0xf0efeb,roughness:.89})
  let parts=[]
  function add(g,x=0,y=0,z=0,yaw=0){
    if(yaw)g.rotateY(yaw)
    g.translate(x,y,z)
    g.deleteAttribute('uv')
    g.clearGroups()
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,j)=>j))
    parts.push(g)
  }
  function close(name){
    const mesh=new T.Mesh(parts.length===1?parts[0]:mergeGeometries(parts),white)
    mesh.name=name
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
    parts=[]
  }
  function lathe(x,z,section,n=48){
    const g=sweep(section,r=>Array.from({length:n},(_,k)=>[r*sin(TAU*k/n),r*cos(TAU*k/n)]))
    add(g,x,0,z)
  }
  function box(x,y,z,w,h,d,r=0.003,yaw=0){
    add(new RoundedBoxGeometry(w,h,d,2,r),x,y,z,yaw)
  }
  function post(x,z,low,high,r,n=24){
    add(new T.CylinderGeometry(r,r,high-low,n),x,(low+high)/2,z)
  }
  // The cap triangles close the slender stem ends without rounded tube artefacts.
  function stem(path,r0,r1,steps=16,n=8){
    const vertices=[],faces=[]
    const frame=path.computeFrenetFrames(steps,false)
    for(let j=0;j<=steps;j++){
      const t=j/steps,r=r0+(r1-r0)*t,centre=path.getPointAt(t)
      for(let k=0;k<n;k++){
        const a=TAU*k/n
        vertices.push(...centre.clone().addScaledVector(frame.normals[j],r*cos(a))
                         .addScaledVector(frame.binormals[j],r*sin(a)).toArray())
        if(j){
          const a=(j-1)*n+k,b=(j-1)*n+(k+1)%n
          faces.push(a,b,a+n,b,b+n,a+n)
        }
      }
    }
    for(let j=1;j<n-1;j++)faces.push(0,j+1,j,steps*n,steps*n+j,steps*n+j+1)
    add(indexed(vertices,faces))
  }
  function finish(name){
    if(parts.length)close(name)
    group.name=name
    const bounds=new T.Box3().setFromObject(group,true)
    const centre=bounds.getCenter(v())
    for(const mesh of group.children)mesh.geometry.translate(-centre.x,-bounds.min.y,-centre.z)
    group.updateMatrixWorld(true)
    return group
  }
  return {add,close,lathe,box,post,stem,finish}
}

function floorLight({lathe,post,stem,close}){
  lathe(-.322,0,[[0,0],[.141,0],[.144,.003],[.144,.009],[.169,.01],[.175,.014],[.175,.033],
    [.172,.036],[.165,.038],[.049,.038],[.041,.041],[.035,.049],[.028,.065],[.025,.068],[0,.068]],64)
  post(-.322,0,.062,1.015,.012)
  post(-.322,0,1.01,1.045,.014)
  const arch=new T.CurvePath()
  arch.add(new T.LineCurve3(v(-.322,1.032),v(-.322,1.347)))
  arch.add(new T.CubicBezierCurve3(v(-.322,1.347),v(-.322,1.605),v(-.21,1.732),v(.046,1.732)))
  arch.add(new T.CubicBezierCurve3(v(.046,1.732),v(.223,1.732),v(.295,1.665),v(.295,1.542)))
  stem(arch,.0095,.0095,72,16)
  close('Pedestal and arc')
  const x=.295
  lathe(x,0,[[0,1.305],[.151,1.305],[.158,1.312],[.16,1.31],[.16,1.302],[.163,1.298],
    [.169,1.298],[.172,1.302],[.171,1.309],[.149,1.38],[.14,1.406],[.133,1.422],
    [.124,1.437],[.111,1.453],[.094,1.466],[.073,1.476],[.055,1.481],[.03,1.483],[0,1.483]],64)
  lathe(x,0,[[0,1.481],[.031,1.481],[.029,1.493],[.021,1.499],[.02,1.55],[.017,1.555],[0,1.555]],36)
}

function pendant({box,lathe,post,close}){
  box(0,1.106,0,1.137,.032,.094,.006)
  for(const x of [-.476,.476]){
    post(x,0,1.064,1.092,.012)
    post(x,0,.246,1.068,.003)
    post(x,0,.243,.274,.009)
  }
  box(0,.239,0,1.213,.024,.024,.011)
  close('Suspension')
  for(let i=-1;i<=1;i++){
    const x=i*.534
    const y=i===0?0:.041
    post(x,0,y+.106,.24,.0075)
    post(x,0,y+.104,y+.139,.015)
    // Recessed disc, fine rolled lip and shallow flared dome.
    lathe(x,0,[[0,.006],[.09,.008],[.151,.014],[.17,.016],[.174,.014],[.174,.002],
      [.178,0],[.182,0],[.185,.003],[.185,.011],[.18,.018],[.108,.055],[.091,.065],
      [.072,.078],[.059,.091],[.05,.104],[.046,.109],[.038,.112],[0,.112]].map(([r,h])=>[r,y+h]),64)
    close('Shade '+(i+2))
  }
}

function bedside({lathe,post,close}){
  lathe(0,0,[[0,0],[.06,0],[.064,.003],[.064,.009],[.073,.01],[.078,.014],[.08,.02],
    [.079,.039],[.075,.064],[.063,.115],[.052,.167],[.047,.195],[.045,.218],
    [.043,.232],[.039,.238],[.031,.24],[0,.24]],64)
  post(0,0,.238,.27,.017)
  post(0,0,.268,.303,.032)
  close('Ceramic foot')
  lathe(0,0,[[0,.293],[.119,.293],[.15,.288],[.164,.28],[.168,.277],[.169,.264],
    [.171,.26],[.177,.26],[.18,.264],[.18,.27],[.178,.289],[.172,.31],[.163,.329],
    [.149,.35],[.131,.369],[.108,.386],[.082,.399],[.058,.407],[.031,.412],[.014,.413],[0,.413]],64)
}

// Each layer keeps its corner radius in plan, independent of the edge thickness.
function carpet({add},width){
  const depth=width*1.5,round=.058
  function layer(inset,base,thickness){
    const halfX=width/2-inset,halfZ=depth/2-inset,r=round-inset
    const contour=k=>{
      const points=[]
      for(let q=0;q<4;q++)for(let i=0;i<=12;i++){
        const a=(q+i/12)*PI/2
        points.push([(q<2?1:-1)*(halfX-r)+k*sin(a),(q===0||q===3?1:-1)*(halfZ-r)+k*cos(a)])
      }
      return points
    }
    const t=thickness
    add(sweep([[0,base],[r-.002,base],[r-.0005,base+t*.1],[r,base+t*.32],
      [r,base+t*.66],[r-.0006,base+t*.88],[r-.002,base+t],[0,base+t]],contour))
  }
  layer(.011,0,.004)
  layer(0,.004,.009)
}

function curtains({add,box,close},width){
  const n=Math.round(width/.24),slices=n*14,rows=10
  box(0,2.698,0,width,.024,.062,.005)
  close('Track')
  for(const side of [-1,1]){
    const vertices=[],faces=[]
    const cols=slices+1,stride=(rows+1)*cols
    for(let f=0;f<2;f++)for(let j=0;j<=rows;j++)for(let i=0;i<=slices;i++){
      const t=j/rows,u=i/slices
      const phase=TAU*(n*u+.047*sin(7*u+side)*(1-t)+.021*sin(3*t+6*u))
      const envelope=sin(PI*u)
      const x=side*(.004+u*(width*.5-.004)+envelope*(.005*sin(2*phase)+.008*(1-t)*cos(9*u)))
      const y=t*2.692+(1-t)*(.003+.003*cos(phase))
      const z=(.059+.004*cos(14*u+side)-.008*t)*cos(phase)
        +.005*sin(phase*2)+.009*sin(5*u+side)*(1-t)+(f===0?.002:-.002)
      vertices.push(x,y,z)
      if(i<slices&&j<rows){
        const k=f*stride+j*cols+i
        if(f===0)faces.push(k,k+1,k+cols,k+1,k+1+cols,k+cols)
        else faces.push(k,k+cols,k+1,k+1,k+cols,k+1+cols)
      }
    }
    const edge=[]
    for(let j=0;j<slices;j++)edge.push(j)
    for(let j=0;j<rows;j++)edge.push(j*cols+slices)
    for(let j=slices;j>0;j--)edge.push(rows*cols+j)
    for(let j=rows;j>0;j--)edge.push(j*cols)
    for(let j=0;j<edge.length;j++){
      const a=edge[j],b=edge[(j+1)%edge.length]
      // Isolate the hem normal from the drape's two long faces.
      const k=vertices.length/3
      for(const p of [a,b,a+stride,b+stride])vertices.push(...vertices.slice(p*3,p*3+3))
      faces.push(k+1,k,k+2,k+1,k+2,k+3)
    }
    if(side<0)for(let k=0;k<faces.length;k+=3)[faces[k],faces[k+1]]=[faces[k+1],faces[k]]
    add(indexed(vertices,faces))
    close(side<0?'Left drape':'Right drape')
  }
}

// A leaf is an arched lens. Alternating tilt, cupping and gravity give each branch
// a distinct silhouette without image maps, transparency or double-sided planes.
function leaf({add},origin,angle,rise,len,halfWidth,roll,bow){
  const dir=v(sin(angle),rise,cos(angle)).normalize()
  const across=v(cos(angle),0,-sin(angle)).applyAxisAngle(dir,roll)
  const normal=dir.clone().cross(across)
  const steps=10,sides=8,vertices=[],faces=[]
  for(let j=0;j<=steps;j++){
    const t=j/steps
    const centre=origin.clone().addScaledVector(dir,len*t)
      .addScaledVector(normal,len*bow*sin(PI*t))
      .addScaledVector(across,.045*len*sin(PI*t))
    if(j===0||j===steps){
      vertices.push(...centre.toArray())
      continue
    }
    const r=halfWidth*pow(sin(PI*t),.72)*(1.08-.17*t)
    for(let i=0;i<sides;i++){
      const a=TAU*i/sides
      const x=cos(a),z=.058*sin(a)-.24*Math.abs(x)+.12*x*t
      vertices.push(...centre.clone().addScaledVector(across,x*r).addScaledVector(normal,z*r).toArray())
    }
  }
  const end=vertices.length/3-1
  let underside
  for(let i=0;i<sides;i++){
    if(i===sides/2)underside=faces.length
    const a=1+i,b=1+(i+1)%sides
    faces.push(0,b,a,end,end-1-sides+a,end-1-sides+b)
    for(let j=0;j<steps-2;j++){
      const s=a+j*sides,t=b+j*sides
      faces.push(s,t,s+sides,t,t+sides,s+sides)
    }
  }
  // Separate the top and bottom shading along the knife edge.
  const duplicates=new Map()
  for(let i=underside;i<faces.length;i++){
    const p=faces[i]
    if(p===0 || p===end || (p-1)%(sides/2)===0){
      if(!duplicates.has(p)){
        duplicates.set(p,vertices.length/3)
        vertices.push(...vertices.slice(3*p,3*p+3))
      }
      faces[i]=duplicates.get(p)
    }
  }
  add(indexed(vertices,faces))
}
const bezier=(...pts)=>new T.CubicBezierCurve3(...pts.map(p=>v(...p)))
function tree(shop){
  const {lathe,stem,close}=shop
  lathe(0,0,[[0,0],[.153,0],[.157,.004],[.157,.015],[.168,.015],[.173,.021],
    [.177,.034],[.199,.36],[.199,.378],[.198,.383],[.195,.386],[.184,.386],[.181,.382],
    [.18,.37],[.178,.341],[.172,.338],[0,.338]],64)
  close('Planter')
  const trunk=bezier([.005,.327,.01],[-.076,.628,-.006],[.059,.824,.026],[-.021,1.03,-.014])
  stem(trunk,.024,.012,20,12)
  const paths=[
    [.41,[-.17,.79,.087],[-.279,.848,.025],[-.378,1.065,.1]],
    [.62,[.125,1.048,.075],[.369,.998,.13],[.399,1.308,.14]],
    [.79,[-.041,1.143,-.191],[.055,1.227,-.248],[.166,1.49,-.307]],
    [.96,[-.069,1.229,.099],[-.218,1.178,.072],[-.216,1.462,.115]],
    [1,[.055,1.231,.019],[-.09,1.465,-.003],[.053,1.739,.04]]]
  paths.forEach(([fraction,...controls],branch)=>{
    const path=bezier(trunk.getPointAt(fraction).toArray(),...controls)
    stem(path,branch===4?.012:.009,.0028,18,10)
    for(let k=0;k<5;k++){
      const i=5*branch+k
      const a=i*2.399+.32
      const from=path.getPointAt(.26+.182*k)
      const reach=(.112+.044*sin(i*3.7))*(k===4?.36:1)
      const to=from.clone().add(v(sin(a)*reach,.077+.033*sin(i*1.4),cos(a)*reach))
      const middle=from.clone().lerp(to,.56).add(v(.012,-.019,.008))
      const twig=new T.QuadraticBezierCurve3(from,middle,to)
      stem(twig,.0032,.0014,6,6)
      for(let j=0;j<4;j++){
        const index=i*4+j
        const angle=a+[-1.36,1.41,-.87,.4][j]+.24*sin(index*3.63)
        const scale=(.159+.03*cos(index*.78))*(1-.034*k)
        const start=twig.getPointAt([.24,.48,.78,1][j])
        const incline=[-.38,-.17,.1,.46][j]+.31*cos(i*5.25-.9*j)
        leaf(shop,start,angle,incline,scale,scale*.256,.67*sin(index*1.249),.119+.053*sin(i+3*j))
      }
    }
    close('Branch '+(branch+1))
  })
}

function vase(shop){
  const {lathe,stem,close}=shop
  lathe(0,0,[[0,0],[.057,0],[.059,.003],[.059,.009],[.066,.014],[.076,.024],
    [.087,.042],[.092,.061],[.093,.083],[.089,.111],[.08,.142],[.065,.175],
    [.048,.205],[.038,.231],[.035,.247],[.035,.279],[.037,.284],[.037,.288],
    [.035,.29],[.03,.29],[.028,.288],[.028,.246],[.034,.218],[.056,.17],
    [.08,.093],[.079,.062],[.06,.026],[0,.026]],64)
  close('Thrown vase')
  const branches=[
    [[.004,.202,0],[-.043,.431,.008],[-.191,.372,.059],[-.301,.59,.092]],
    [[-.005,.198,-.004],[.003,.478,.018],[-.071,.544,-.058],[.023,.803,-.043]],
    [[.002,.192,-.006],[.015,.439,-.024],[.222,.433,.003],[.25,.665,.045]],
    [[.002,.204,.01],[.006,.422,.017],[.098,.381,.153],[.115,.482,.184]]]
  branches.forEach((controls,b)=>{
    const main=bezier(...controls)
    stem(main,.0038,.0009,24,8)
    for(let k=0;k<5;k++){
      const baseAngle=[-1.35,-.19,1.43,.05][b]
      const a=baseAngle+(k%2?.98:-1.19)+.48*sin(k+b)
      const p=main.getPointAt(.43+.14*k)
      const dist=.054+.018*sin(7*k+4*b)
      const end=p.clone().add(v(dist*sin(a),.054+.017*cos(b*4-k),dist*cos(a)))
      const path=new T.QuadraticBezierCurve3(p,p.clone().lerp(end,.5).add(v(.008,-.012,0)),end)
      stem(path,.0015,.00064,7,6)
      for(let j=0;j<3;j++) {
        const index=15*b+3*k+j
        const len=.071+.017*sin(index*7.43)
        leaf(shop,path.getPointAt(.29+j*.35),a+[1.34,-1.05,.21][j],.32+.58*sin(index*5.21),len,
          len*.173,.84*cos(4.46*index),.087)
      }
    }
    close('Sprig '+(b+1))
  })
}

function objects({box,lathe,close}){
  // A narrow recess along the exposed page edges separates the book covers.
  function book(x,z,y,w,d,h,a){
    box(x,y+.0018,z,w,.0036,d,.0012,a)
    box(x-.001*cos(a),y+h/2,z+.001*sin(a),w-.005,h-.0072,d-.009,.0014,a)
    box(x,y+h-.0018,z,w,.0036,d,.0012,a)
    box(x-(w/2-.002)*cos(a),y+h/2,z+(w/2-.002)*sin(a),.004,h-.004,d-.002,.0018,a)
  }
  book(-.205,.01,0,.252,.317,.041,-.059)
  book(-.211,.01,.041,.237,.293,.031,.064)
  book(-.202,.014,.072,.213,.272,.034,-.085)
  close('Bound volumes')
  lathe(.109,0,[[0,0],[.137,0],[.141,.003],[.141,.006],[.152,.009],
    [.158,.014],[.16,.022],[.16,.032],[.158,.034],[.154,.034],[.152,.031],
    [.152,.023],[.15,.019],[.143,.016],[0,.016]],64)
  close('Tray')
  lathe(.163,-.039,[[0,.016],[.034,.016],[.036,.019],[.046,.027],[.051,.042],
    [.052,.055],[.049,.072],[.042,.084],[.031,.095],[.022,.107],[.019,.12],
    [.019,.147],[.022,.149],[.022,.154],[.02,.156],[.015,.156],[.014,.153],
    [.014,.103],[.036,.064],[.035,.042],[0,.027]],48)
  lathe(.058,.036,[[0,.016],[.029,.016],[.03,.018],[.03,.022],[.033,.025],
    [.047,.03],[.058,.039],[.063,.049],[.065,.059],[.064,.061],[.06,.061],
    [.057,.051],[.051,.043],[.042,.036],[.03,.032],[.012,.03],[0,.03]],48)
  close('Pitcher and bowl')
}

export function make(id,variant=null){
  const shop=workshop()
  const builders=[floorLight,pendant,bedside,curtains,tree,vase,objects,carpet]
  const index=Number(id)-41
  if(!Number.isInteger(index)||!builders[index])throw new RangeError('Unknown decoration')
  const width=variant==null?(index===3?2.4:2):Number(variant)
  if(!Number.isFinite(width)||width<=0)throw new RangeError('Expected width in metres')
  builders[index](shop,width)
  const model=shop.finish(names[index])
  if(id===44)for(const [i,drape] of model.children.slice(1).entries()){
    articulate(drape,{kind:'slide',label:i?'右侧帘':'左侧帘',pivot:[(i?1:-1)*width/2,0,0],scale:[.23,1,1]})
  }
  return model
}
