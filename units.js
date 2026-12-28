// Cabinet catalogue / assembly parameters use millimetres. Three.js uses metres.
import * as T from 'three';
import {units as home, createUnit as makeHome} from './home-units.js';
import {units as service, createUnit as makeService} from './service-units.js';

import {units as hobbies,createUnit as makeHobby} from './collection-special.js'
import {units as lines,createUnit as makeLine} from './collection-cabinets.js'
import {bayUnits,makeBay} from './modules.js'
import {units as design,doorUnits, createUnit as makeDesign} from './atelier.js'
export const units=[...home,...service,...design,...doorUnits,...lines,...hobbies];
const builders=new Map();
for(const [series,build] of [[home,makeHome],[service,makeService],[design,makeDesign],[doorUnits,makeDesign],[hobbies,makeHobby],[lines,makeLine],[bayUnits,makeBay]]){
  for(const item of series){
    if(builders.has(item.id))throw Error('Duplicate cabinet unit: '+item.id);
    builders.set(item.id,{item,build});
  }
}

/** Ordered from left to right when looking toward the fronts (+Z).
 * Each part occupies one nominal bay. The origin lies on the floor below
 * the centre of the assembled footprint, even when all bays are wall-hung.
 */
export function assemble(parts,gap=0,verticalGap=0){
  if(!Array.isArray(parts))throw TypeError('Expected an array of cabinet units');
  const root=new T.Group();
  root.name='Cabinet assembly';
  let width=0,depth=0;
  const stacks=[];
  const bays=parts.map((part,bay)=>{
    const entry=builders.get(part.id);
    if(!entry)throw RangeError('Unknown cabinet unit: '+part.id);
    const {id,width:w,height:h,depth:d,base=0}={...entry.item,...part};
    if(![w,h,d].every(n=>Number.isFinite(n)&&n>0)||!Number.isFinite(base)||base<0)
      throw RangeError('Invalid dimensions for '+id+' at bay '+bay);
    const object=entry.build(id,w,h,d,part);
    const box=new T.Box3().setFromObject(object,true);
    if(box.isEmpty())throw Error('Empty cabinet unit: '+id);
    if(!part.stack || !stacks.length)stacks.push({span:0,top:0});
    const slot=stacks.at(-1);
    slot.span=Math.max(slot.span,w);
    const bottom=Math.max(slot.top?slot.top+verticalGap:0,base);
    slot.top=bottom+h;
    depth=Math.max(depth,box.max.z-box.min.z);
    object.name=id;
    object.userData={...object.userData,unitId:id,bay,width:w,height:h,depth:d,base};
    object.traverse(child=>{if(child.isMesh)child.userData.bay=bay;});
    root.add(object);
    return {object,box,slot,base:bottom};
  });
  for(const slot of stacks){if(width)width+=gap;slot.midpoint=width+slot.span*.5;width+=slot.span}
  for(const {object,box,slot,base} of bays){
    const midpoint=slot.midpoint;
    object.position.x+=(midpoint-width*.5)/1000-(box.min.x+box.max.x)*.5;
    object.position.y+=base/1000-box.min.y;
    object.position.z+=-depth*.5-box.min.z;
  }
  root.updateMatrixWorld(true);
  return root;
}
