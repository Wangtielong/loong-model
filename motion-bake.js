// Batch only meshes that share a rigid parent. All vertices are baked into
// the export frame, so pivots, translation paths and axes must follow them.
import {Group,Matrix3,Vector3} from 'three'
import {axisVector} from './kinematics.js'

export function bakeParts(root,origin=new Vector3(),white=false){
  const targets=new Map(),batches=new Map(),materials=new Map()
  const out=new Group()
  out.userData.motionRoot=true
  let serial=0
  function target(o){
    if(!o)return out
    if(targets.has(o))return targets.get(o)
    const parent=target(o.parent)
    const spec=o.userData.motion
    if(!spec){targets.set(o,parent);return parent}
    const m={...spec},frame=o.parent.matrixWorld
    const basis=new Matrix3().setFromMatrix4(frame)
    const direction=a=>new Vector3(...a).applyMatrix3(basis).toArray()
    m.pivot=new Vector3(...(m.pivot||[0,0,0])).applyMatrix4(frame).sub(origin).toArray()
    if(m.delta)m.delta=direction(m.delta)
    if(m.path)m.path=m.path.map(k=>k.delta?{...k,delta:direction(k.delta)}:k)
    m.axis=axisVector(m.axis||'y').applyMatrix3(basis).normalize().multiplyScalar(Math.sign(basis.determinant())).toArray()
    if(m.scale){
      const a=m.scale
      m.scale=[0,1,2].map(i=>{
        const row=[0,1,2].map(j=>Math.abs(basis.elements[i+j*3]))
        const largest=Math.max(...row)
        if(row.some(k=>k>largest*1e-5 && k!==largest))throw Error('Non-orthogonal scale axis')
        return a[row.indexOf(largest)]
      })
    }
    let owner=o.parent
    while(owner&&owner.userData.bay==null)owner=owner.parent
    if(owner){
      if(m.link)m.link=owner.userData.bay+'/'+m.link
      if(m.requires)m.requires=[m.requires].flat().map(link=>owner.userData.bay+'/'+link)
    }
    const node=new Group()
    node.name='Joint_'+(++serial)
    node.userData.motion=m
    parent.add(node)
    targets.set(o,node)
    return node
  }
  root.updateMatrixWorld(true)
  root.traverse(mesh=>{
    if(!mesh.isMesh)return
    const parent=target(mesh),mat=Array.isArray(mesh.material)?mesh.material[0]:mesh.material
    const key=parent.id+'|'+(white?!!mat.transparent:[mat.color?.getHex(),mat.roughness,mat.metalness,mat.transparent,mat.opacity].join('/'))
    if(!materials.has(mat))materials.set(mat,white?mat:mat.clone())
    if(!batches.has(key))batches.set(key,{parent,material:materials.get(mat),geometries:[]})
    const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone()
    if(!g.attributes.normal)g.computeVertexNormals()
    for(const name of Object.keys(g.attributes))if(!['position','normal'].includes(name))g.deleteAttribute(name)
    g.applyMatrix4(mesh.matrixWorld)
    g.translate(-origin.x,-origin.y,-origin.z)
    if(mesh.matrixWorld.determinant()<0)for(const a of Object.values(g.attributes)){
      const t=new Vector3()
      for(let j=0;j<a.count;j+=3){
        t.fromBufferAttribute(a,j)
        a.setXYZ(j,a.getX(j+1),a.getY(j+1),a.getZ(j+1))
        a.setXYZ(j+1,t.x,t.y,t.z)
      }
    }
    batches.get(key).geometries.push(g)
  })
  return {out,batches:batches.values()}
}
