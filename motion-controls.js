import {Raycaster,Vector2} from 'three'
import {mechanisms} from './kinematics.js'

// Operate the private stage instance only. The overview, GLB and dimension
// inputs always refer to the authored assembly, even while a drawer is open.
export function motionControls(view,camera,onPick,redraw){
 const $=id=>document.getElementById(id),selector=$('movingPart'),slider=$('opening')
 const ray=new Raycaster(),owners=new Map(),tweens=new Map()
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let model,controls=[],active,drag,tap,raf
 function sync(){
   if(!active)return
   const percent=Math.round(active.value*100)
   slider.value=percent
   slider.style.setProperty('--open',percent+'%')
   slider.setAttribute('aria-valuetext',percent+'%')
   $('amount').textContent=percent+'%'
   const words=({drawer:['拉出','推回'],pull:['拉出','推回'],rotate:['转动','复位'],shutter:['升起','降下']})[active.kind]||['打开','合上']
   $('actuate').textContent=words[Number((tweens.get(active)?.to??active.value)>=.5)]
   $('operateAll').textContent=controls.some(a=>(tweens.get(a)?.to??a.value)>.001)?'全部合上':'全部打开'
 }
 function select(control){
   active=control
   selector.selectedIndex=controls.indexOf(control)
   sync()
 }
 function stop(){
   cancelAnimationFrame(raf);tweens.clear()
   if(drag&&view.hasPointerCapture(drag.id))view.releasePointerCapture(drag.id)
   drag=tap=null
   view.style.cursor=''
 }
 function reset(root){
   stop();model=root;controls=mechanisms(root);owners.clear()
   const n=controls.length
   $('motion').hidden=!n;$('operateAll').hidden=n<2
   selector.replaceChildren()
   const labels=controls.map(a=>Number.isInteger(a.bay)&&root.children[0]?.children.length>1?(a.bay+1)+' · '+a.label:a.label)
   const count=new Map()
   for(const [i,a] of controls.entries()){
     const name=labels[i],num=(count.get(name)||0)+1
     count.set(name,num)
     selector.add(new Option(labels.indexOf(name)===labels.lastIndexOf(name)?name:name+' '+num,String(i)))
     for(const part of a.parts)owners.set(part.node,{control:a,part})
   }
   active=null
   if(n)select(controls[0])
   view.setAttribute('aria-label',n?'点击部件开合，拖动部件调节行程，拖动空白处旋转':'拖动旋转模型，滚轮缩放')
   return controls
 }
 function tick(now){
   for(const [a,t] of tweens){
     if(now<t.start)continue
     const k=t.ms?Math.min(1,(now-t.start)/t.ms):1
     a.seek(t.from+(t.to-t.from)*k*k*(3-2*k))
     if(k>=1)tweens.delete(a)
   }
   sync();redraw()
   if(tweens.size)raf=requestAnimationFrame(tick)
 }
 function moveTo(a,to,now=performance.now()){
   const current=tweens.get(a)
   if(current?.to===to)return current.start+current.ms
   tweens.delete(a)
   let start=now
   const before=(to===1?a.requires:a.dependents)
   for(const other of before)start=Math.max(start,moveTo(other,to,now))
   if(Math.abs(a.value-to)<1e-6)return start
   const ms=reduce.matches?0:Math.max(160,420*Math.abs(to-a.value))
   tweens.set(a,{start,from:a.value,to,ms})
   return start+ms
 }
 function play(all=false){
   if(!active)return
   const targets=all?controls:[active],now=performance.now()
   const to=targets.some(a=>(tweens.get(a)?.to??a.value)>(all?.001:.499))?0:1
   for(const a of targets)moveTo(a,to,now)
   cancelAnimationFrame(raf);tick(now)
 }
 function scrub(a,value){
   tweens.delete(a)
   for(const p of [...a.requires,...a.dependents])tweens.delete(p)
   a.set(Math.max(0,Math.min(1,value)))
   sync();redraw()
 }
 selector.onchange=()=>select(controls[selector.selectedIndex])
 slider.oninput=()=>scrub(active,Number(slider.value)/100)
 $('actuate').onclick=()=>play()
 $('operateAll').onclick=()=>play(true)
 function hit(e){
   if(!model)return
   const b=view.getBoundingClientRect()
   ray.setFromCamera(new Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera)
   const h=ray.intersectObject(model,true).find(r=>r.object.visible)
   if(!h)return
   let owner=h.object
   while(owner&&!owners.has(owner))owner=owner.parent
   return {bay:h.object.userData.bay,point:h.point,...owners.get(owner)}
 }
 // Project the complete travel of the grabbed point into the current view.
 // When the track faces the camera head-on, pull down to open and up to close.
 function travel(h){
   const {part,point}=h,local=part.node.worldToLocal(point.clone())
   function project(t){
     const {p,q,s}=part.pose(t)
     const world=local.clone().multiply(s).applyQuaternion(q).add(p)
     part.node.parent.localToWorld(world)
     world.project(camera)
     return new Vector2(world.x*view.clientWidth/2,-world.y*view.clientHeight/2)
   }
   const dir=project(1).sub(project(0)),length=dir.length()
   const min=Math.min(130,Math.max(65,view.clientHeight*.20))
   if(length<26)return new Vector2(0,min)
   return dir.setLength(Math.max(min,Math.min(length,Math.min(view.clientWidth,view.clientHeight)*.55)))
 }
 function down(e){
   if(!e.isPrimary||e.button!==0||e.shiftKey||e.altKey||e.ctrlKey||e.metaKey||drag)return
   const h=hit(e)
   if(!h)return
   const start={id:e.pointerId,x:e.clientX,y:e.clientY,bay:h.bay}
   if(!h.control){tap=start;return}
   e.stopImmediatePropagation();view.setPointerCapture(e.pointerId)
   const a=h.control
   select(a)
   drag={...start,control:a,dir:travel(h),value:a.value}
   view.style.cursor='grabbing'
 }
 function move(e){
   if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>5)tap=null
   if(!drag){
     if(!e.buttons&&e.pointerType!=='touch'&&controls.length)view.style.cursor=hit(e)?.control?'pointer':''
     return
   }
   if(drag.id!==e.pointerId)return
   e.stopImmediatePropagation()
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y,d=drag.dir
   if(!drag.moved&&Math.hypot(dx,dy)<4)return
   drag.moved=true
   const u=(dx*d.x+dy*d.y)/d.lengthSq()
   scrub(drag.control,drag.value+u)
 }
 function up(e){
   const d=drag||tap
   if(!d||d.id!==e.pointerId)return
   if(e.type==='lostpointercapture'&&!drag)return
   if(drag){
     e.stopImmediatePropagation();view.style.cursor=''
     if(view.hasPointerCapture(d.id))view.releasePointerCapture(d.id)
     if(!d.moved&&e.type==='pointerup')play()
   }
   drag=tap=null
   if(e.type==='pointerup'&&Number.isInteger(d.bay)&&d.bay>=0)onPick?.(d.bay)
 }
 for(const [type,fn] of Object.entries({pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up}))view.addEventListener(type,fn,true)
 return {reset,stop,animating:()=>tweens.size>0,demo(){
   const door=controls.find(a=>a.kind==='hinge'),drawer=controls.find(a=>a.kind==='drawer'&&a.label.includes('上'))||controls.find(a=>a.kind==='drawer')
   if(door)door.set(.84)
   if(drawer){drawer.set(.73);select(drawer)}
   sync();redraw()
 }}
}
