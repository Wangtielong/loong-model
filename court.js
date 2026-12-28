// Preserve the measured profiles, pulls and curved ends of the three pre-built
// pieces. These vertex intervals refer to the original indexed meshes in source/.
import {Group,Mesh} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {articulate} from './kinematics.js'
import {joinery} from './casework.js'

export async function court(id,bin){
  const {scene}=await new GLTFLoader().parseAsync(bin,'')
  let src
  scene.traverse(o=>{if(o.isMesh)src=o})
  const root=new Group(),geometry=src.geometry
  const {caseBox,board,tray}=joinery(root,src.material)
  function piece(lo,hi=Infinity){
    const g=geometry.clone(),idx=geometry.index.array
    const out=[]
    for(let i=0;i<idx.length;i+=3)if(idx[i]>=lo&&idx[i]<hi){
      if([idx[i+1],idx[i+2]].some(j=>j<lo||j>=hi))throw Error('Source changed: '+id)
      out.push(idx[i],idx[i+1],idx[i+2])
    }
    if(!out.length)throw Error('Missing original component: '+id)
    g.setIndex(out)
    // Discard unused vertices outside this component's own bounds.
    const m=new Mesh(g.toNonIndexed(),src.material)
    root.add(m)
    return m
  }
  if(id==='court-wardrobe'){
    piece(0,1190)
    for(let j=0;j<5;j++){
      const x=-.8334+j*.4662,k=j===0?1238:1446+(j-1)*208,s=j%2===0?-1:1
      caseBox(x,.086,.257,.4652,2.674,.547)
      for(const y of [.456,1.99,2.151])board(x,y,-.017,.433,.016,.54)
      if(j===2||j===4)for(const y of [.82,1.20,1.59])board(x,y,-.017,.433,.016,.54)
      else board(x,1.872,-.014,.433,.024,.024,.011)
      const spec={kind:'hinge',axis:'y',pivot:[x+s*.226,0,.282],angle:90*s}
      articulate(piece(k,k+112),{...spec,label:'衣柜门 '+(j+1)})
      articulate(piece(k+112,k+168),{...spec,label:'顶柜门 '+(j+1)})
    }
  }else if(id==='court-dresser'){
    piece(0,1120);piece(1416)
    caseBox(-.637,.10,.2925,.443,.61,.599)
    for(let i=0;i<3;i++)tray([piece(1176+i*80,1256+i*80)],-.637,.13+.203*i,.295,.399,.142,.533,['下抽','中抽','上抽'][i])
  }else{
    piece(0,1424);piece(1810,7996)
    articulate([piece(1424,1810),piece(7996)],{kind:'rotate',axis:'y',angle:180,label:'中央转盘'})
  }
  return root
}
