import {articulate} from './kinematics.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// All sections are in metres. X is the span, Y is up, +Z faces the room.
// Sweep a closed YZ fabric profile along X. The end caps have their own
// normals so the fabric lips stay smooth all the way to the cut ends.
function fabric(width, profile, sag=0) {
  const ring=profile.map(([y,z])=>new T.Vector2(y,z))
  if (T.ShapeUtils.isClockWise(ring)) ring.reverse()
  const n=ring.length, spans=sag?12:1
  const p=[], normals=[], faces=[]
  const tangent=ring.map((u,k)=>ring[(k+1)%n].clone().sub(u).normalize())
  for(let j=0;j<=spans;j++) {
    const u=2*j/spans-1
    for(let i=0;i<n;i++) {
      const q=ring[i]
      const t=tangent[(i+n-1)%n].clone().add(tangent[i]).normalize()
      const normal=new T.Vector3(-4*u*sag/width*t.y,t.y,-t.x).normalize()
      p.push(u*width/2,q.x-sag*(1-u*u),q.y)
      normals.push(...normal.toArray())
      if(j<spans){
        const a=j*n+i,b=j*n+(i+1)%n
        faces.push(a,b,a+n,b,b+n,a+n)
      }
    }
  }
  const caps=T.ShapeUtils.triangulateShape(ring,[])
  for(const sign of [-1,1]) {
    const o=p.length/3
    for(const v of ring){
      p.push(sign*width/2,v.x,v.y);normals.push(sign,0,0)
    }
    for(const [a,b,c] of caps)
      if(sign===1)faces.push(o+a,o+b,o+c)
      else faces.push(o+c,o+b,o+a)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setIndex(faces)
  return g
}

export function make(id) {
  const root=new T.Group()
  root.name=id
  const plaster=new T.MeshStandardMaterial({name:'Plaster',color:0xf0efeb,roughness:.88})
  function add(name,g,x=0,y=0,z=0,mat=plaster) {
    const mesh=new T.Mesh(g,mat)
    mesh.name=name
    mesh.position.set(x,y,z)
    mesh.castShadow=mesh.receiveShadow=!mat.transparent
    root.add(mesh)
  }
  function box(name,w,h,d,x,y,z,r) {
    add(name,new RoundedBoxGeometry(w,h,d,2,r),x,y,z)
  }
  function barrel(name,w,r,x,y,z) {
    add(name,new T.CylinderGeometry(r,r,w,48).rotateZ(-Math.PI/2),x,y,z)
  }
  if(id==='blind-roller') {
    // Exposed roll, tangent drop, side clutch and a weighted lower bar.
    const axis=2.171
    barrel('Roll',1.704,.065,0,axis,0)
    for(const s of [-1,1]) {
      barrel('End disc',.012,.069,s*.857,axis,0)
      barrel('Journal',.024,.037,s*.874,axis,0)
      box('Bracket',.016,.132,.14,s*.892,axis,-.007,.006)
    }
    box('Shade',1.702,axis-.022,.005,0,(axis+.022)/2,-.0625,.0018)
    box('Hem bar',1.723,.039,.026,0,.0195,-.062,.008)
    const x=.872,lo=.892,r=.024
    const v=(y,z)=>new T.Vector3(x,y,z)
    const loop=new T.CurvePath()
    loop.add(new T.LineCurve3(v(axis,r),v(lo,r)))
    loop.add(new T.CubicBezierCurve3(v(lo,r),v(lo-1.33*r,r),v(lo-1.33*r,-r),v(lo,-r)))
    loop.add(new T.LineCurve3(v(lo,-r),v(axis,-r)))
    loop.add(new T.CubicBezierCurve3(v(axis,-r),v(axis+1.33*r,-r),v(axis+1.33*r,r),v(axis,r)))
    add('Loop',new T.TubeGeometry(loop,114,.0028,8,true))
    box('Tensioner',.018,.065,.057,x,lo,-.001,.008)
  } else if(id==='blind-roman') {
    box('Headrail',1.8,.077,.088,0,2.0015,-.030,.009)
    // Five long fields followed by three shorter stacked returns. The
    // bottom folds project further than the fields above, casting a deeper
    // shadow under each lip without seams, trim or texture maps.
    const hems=[2.003,1.678,1.351,1.024,.697,.37,.242,.119,.008]
    for(let j=1;j<hems.length;j++) {
      const y=hems[j],h=hems[j-1]-y+(j===1?0:.045)
      const nose=[0,.046,.046,.046,.046,.106,.085,.064,.043][j]
      const lip=Math.min(.018,nose*.32)
      const profile=[
        [h,-.014],[h,-.003],[h-.006,.001],
        [h*.76,.003],[h*.42,nose*.18],[lip*1.75,nose*.85],
        [lip,nose],[lip*.45,nose-.002],[lip*.1,nose-.008],
        [0,nose-.017],[.003,nose-.027],[.012,-.007],
        [.023,-.016],[h-.006,-.018]
      ]
      add('Fold '+j,fabric(1.79,profile,.008),0,y)
    }
    box('Lining',1.778,1.965,.004,0,1.0025,-.019,.001)
  } else if(id==='blind-sheer') {
    box('Cassette',1.8,.107,.128,0,2.1465,0,.022)
    box('Lower rail',1.753,.049,.091,0,.0245,0,.013)
    // Two independent sheer faces with gently curved suspended fabric vanes.
    const voile=new T.MeshStandardMaterial({name:'Veil',color:0xf0efeb,
      transparent:true,opacity:.24,depthWrite:false,roughness:.8})
    for(const sign of [-1,1]){
      add(sign<0?'Back voile':'Front voile',new T.BoxGeometry(1.742,2.056,.0009),
          0,1.071,sign*.036,voile)
    }
    const profile=[
      [.013,-.036],[.014,-.035],[.014,-.032],[.013,-.022],[.009,-.013],
      [-.004,.009],[-.008,.019],[-.010,.028],[-.010,.035],[-.011,.036],
      [-.013,.036],[-.014,.035],[-.014,.029],[-.012,.018],[-.008,.007],
      [.005,-.015],[.009,-.024],[.010,-.035],[.011,-.036]
    ]
    const vane=fabric(1.74,profile)
    for(let i=0;i<21;i++)add('Vane '+(i+1),vane,0,.096+i*.0975)
  } else throw Error('Unknown window shade '+id)
  const bounds=new T.Box3().setFromObject(root,true)
  const center=bounds.getCenter(new T.Vector3())
  for(const part of root.children)part.position.sub(new T.Vector3(center.x,bounds.min.y,center.z))
  const children=[...root.children]
  const linked={kind:'lift',label:'升降帘',link:'blind'}
  const moving=children.filter(m=>/Shade|Fold|Lining|voile|Vane/.test(m.name))
  const top=id==='blind-roman'?2.003:id==='blind-sheer'?2.099:2.171
  const ratio=id==='blind-roman'?.24:.085
  articulate(moving,{...linked,pivot:[0,top,0],scale:[1,ratio,1]})
  const bar=children.find(m=>/Hem bar|Lower rail/.test(m.name))
  if(bar)articulate(bar,{...linked,delta:[0,(top-bar.position.y*2)*(1-ratio),0]})
  root.updateMatrixWorld(true)
  return root
}
