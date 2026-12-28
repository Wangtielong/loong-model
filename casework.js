import {Mesh,MeshStandardMaterial} from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {articulate} from './kinematics.js'

// A front requires actual air behind it. Dimensions are in metres, z is
// the *inside* face of the door, and bottom is the bottom of the tray.
const white=new MeshStandardMaterial({color:0xf0efeb,roughness:.88})
export function joinery(root,mat=white){
  function board(x,y,z,w,h,d,r=.002){
    const m=new Mesh(new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.4,h*.4,d*.4)),mat)
    m.position.set(x,y,z);root.add(m)
    return m
  }
  function caseBox(x,base,front,w,h,d,t=.016){
    const mid=front-d/2
    for(const s of [-1,1])board(x+s*(w-t)/2,base+h/2,mid,t,h,d)
    for(const b of [base+t/2,base+h-t/2])board(x,b,mid,w-t*2,t,d)
    board(x,base+h/2,front-d+t/2,w-t*2,h-t*2,t)
  }
  function tray(fascia,x,bottom,z,w,h,d,label='抽屉',spec={}){
    const t=Math.min(.012,h*.19),mid=z-d/2
    const list=[...fascia,board(x,bottom+t/2,mid,w,t,d)]
    for(const s of [-1,1])list.push(board(x+s*(w-t)/2,bottom+(h+t)/2,mid,t,h-t,d))
    list.push(board(x,bottom+(h+t)/2,z-d+t/2,w-2*t,h-t,t))
    return articulate(list,{kind:'drawer',label,delta:[0,0,d*.82],...spec})
  }
  return {board,caseBox,tray}
}
