import {Group} from 'three'

// Left and right are seen from the foot of the bed. Align each cabinet
// with the headboard, leaving 70 mm of clearance at the outer bed edge.
export function bedSet(bed,stand,sides){
 const {width,depth,height}=bed.dimensions
 const side=stand.dimensions
 const left=sides==='left'||sides==='both',right=sides==='right'||sides==='both'
 const offset=(Number(left)-Number(right))*(side.width+.07)/2
 const dx=width/2+.07+side.width/2,dz=(side.depth-depth)/2+.035
 const pieces=[{id:bed.id,position:[offset,0,0]}]
 if(left)pieces.push({id:stand.id,position:[offset-dx,0,dz]})
 if(right)pieces.push({id:stand.id,position:[offset+dx,0,dz]})
 const modelId=pieces.length===1?bed.id:bed.id+'-'+sides
 const dimensions={width:width+(pieces.length-1)*(side.width+.07),height,depth}
 const boxes=pieces.map(({id,position:[x,,z]})=>{
   const d=id===bed.id?bed.dimensions:side
   return {center:[x,d.height/2,z],size:[d.width,d.height,d.depth]}
 })
 const metadata=pieces.length===1?{...bed}:{...bed,id:modelId,dimensions,pieces,collision:{type:'compound-box',boxes}}
 if(pieces.length>1){delete metadata.bytes;delete metadata.triangles}
 metadata.file=modelId+'.glb'
 return {metadata,async build(load){
   const root=new Group()
   root.name=modelId
   const source=await Promise.all(pieces.map(p=>load(p.id===bed.id?bed:stand)))
   pieces.forEach(({id,position},i)=>{
     const obj=source[i].clone(true)
     obj.position.fromArray(position)
     obj.name=id===bed.id?'Bed':(position[0]<0?'Nightstand left':'Nightstand right')
     root.add(obj)
   })
   return root
 }}
}
