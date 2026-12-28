// Columns in a basic cabinet are independent, full carcasses. Cabinet widths are
// apportioned in integer millimetres so the sum stays exact when edited.
import {buildCabinet} from './geometry.js'
import {cabinetTypes,defaults} from './options.js'
import {make as wet} from './wet.js'

export const bayUnits=Object.entries(cabinetTypes).map(([type,[name,width,height,depth]])=>({
 id:'bay-'+type,category:'基础单元',name:name+'单元',width:Math.round(width/defaults(type).bays.length),
 height,depth,base:0,layout:defaults(type).bays[0],bay:true
}))
bayUnits.push({id:'bay-basin',category:'卫浴',name:'台盆柜单元',width:800,height:695,depth:505,base:0,basin:true})
export function makeBay(id,width,height,depth,opts){
 if(id==='bay-basin')return wet(31,width/1000)
 return buildCabinet({type:id.slice(4),width,height,depth,bays:[opts.layout||'door']})
}
export function columns(config){
 const {width,height,depth,bays,type}=config
 const edge=i=>Math.round(i*width/bays.length)
 return bays.map((layout,i)=>({id:'bay-'+type,layout,width:edge(i+1)-edge(i),height,depth,base:0}))
}
export function suite(family,width){
 if(family===31){
   const n=width>=1400?2:1
   return Array.from({length:n},()=>({id:'bay-basin',width:width/n,height:695,depth:505,base:0}))
 }
 if(family!==35)return null
 const parts=[{id:'kitchen-pantry',width:600,height:2325,depth:600,base:0}]
 const count=width/600-1
 for(let j=0;j<count;j++){
   parts.push({id:j===count-1?'kitchen-drawers':'kitchen-base',width:600,height:890,depth:600,base:0})
   parts.push({id:j===0?'kitchen-lift':'kitchen-wall',width:600,height:865,depth:360,base:1460,stack:true})
 }
 return parts
}
