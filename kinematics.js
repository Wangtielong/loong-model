// Motion descriptors use their node's parent coordinates. Rest transforms are
// identity, including after a GLB round-trip. Angles are signed degrees.
import {Group,Vector3,Quaternion} from 'three'
const vector=a=>new Vector3(...a)
export const axisVector=a=>typeof a==='string'?new Vector3(+(a==='x'),+(a==='y'),+(a==='z')):vector(a).normalize()

export function articulate(nodes,spec){
  const list=[...new Set((Array.isArray(nodes)?nodes:[nodes]).filter(Boolean))]
  if(!list.length)return null
  const parent=list[0].parent
  if(!parent||list.some(o=>o.parent!==parent))throw Error('Motion requires siblings: '+spec.label)
  const g=new Group()
  g.name=spec.label||spec.kind
  g.userData.motion={...spec}
  parent.add(g)
  for(const child of list)g.add(child)
  return g
}

/** Independent driver per instance. No changes to source metadata or materials. */
export function joints(root){
  const parts=[]
  root.traverse(node=>{
    const m=node.userData.motion
    if(!m)return
    const pivot=vector(m.pivot||[0,0,0]),axis=axisVector(m.axis||'y'),d=vector(m.delta||[0,0,0])
    const rad=(m.angle||0)*Math.PI/180, initial=m.initial??0
    const scale=vector(m.scale||[1,1,1]),one=new Vector3(1,1,1),offset=new Vector3()
    const path=m.path?.map(k=>({t:k.t,d:vector(k.delta||[0,0,0]),angle:(k.angle||0)*Math.PI/180}))
    const part={node,kind:m.kind,label:m.label||m.kind,value:initial,initial,
      pose(t,p=new Vector3(),q=new Quaternion(),s=new Vector3()){
        const u=t-initial
        if(path){
          let i=1
          while(i<path.length-1 && path[i].t<t)i++
          const a=path[i-1],b=path[i],k=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t)))
          q.setFromAxisAngle(axis,a.angle+(b.angle-a.angle)*k)
          offset.lerpVectors(a.d,b.d,k)
        }else{
          q.setFromAxisAngle(axis,u*rad)
          offset.copy(d).multiplyScalar(u)
        }
        s.lerpVectors(one,scale,t).divide(new Vector3().lerpVectors(one,scale,initial))
        p.copy(pivot).multiply(s).applyQuaternion(q).negate().add(pivot).add(offset)
        return {p,q,s}
      },
      set(t){
        if(!Number.isFinite(t))throw TypeError('Invalid joint position')
        this.value=Math.max(0,Math.min(1,t))
        this.pose(this.value,node.position,node.quaternion,node.scale)
        node.updateMatrix()
        return this
      }
    }
    parts.push(part)
  })
  return parts
}

// Links and dependencies are local to an instance. Two identical adjacent
// cabinets, including cloned GLBs, must never share the same actuator.
export function mechanisms(root){
  const groups=[],scopes=new Map()
  for(const part of joints(root)){
    const m=part.node.userData.motion
    let scope=part.node.parent
    while(scope?.parent && scope!==root && !scope.userData.unitId && !scope.userData.motionRoot)scope=scope.parent
    if(!scopes.has(scope))scopes.set(scope,new Map())
    const lookup=scopes.get(scope),key=m.link||part
    if(!lookup.has(key)){
      const control={parts:[],kind:part.kind,label:part.label,bay:scope?.userData.bay,requires:[],dependents:[],
        get value(){return this.parts[0].value},
        get initial(){return this.parts[0].initial},
        seek(t){for(const p of this.parts)p.set(t);return this},
        set(t){
          if(t>0)for(const p of this.requires)if(p.value<1)p.set(1)
          if(t<1)for(const p of this.dependents)if(p.value>0)p.set(0)
          return this.seek(t)
        }}
      groups.push(control)
      lookup.set(key,control)
    }
    lookup.get(key).parts.push(part)
  }
  for(const lookup of scopes.values())for(const group of lookup.values()){
    for(const part of group.parts){
      const requires=part.node.userData.motion.requires
      for(const name of [requires||[]].flat()){
        const p=lookup.get(name)
        if(!p||p===group)throw Error('Unknown motion dependency: '+name+' in '+group.label)
        if(!group.requires.includes(p)){group.requires.push(p);p.dependents.push(group)}
      }
    }
  }
  return groups
}
