import * as T from 'three'
import {daylight} from './gallery-light.js'
import {orderedLayout} from './ordered-layout.js'

// Each shelf is specified by its left edge and front edge in metres. The camera
// uses a single pixels-per-metre value, shared by every object at every zoom.
export function board(canvas,load,open,manual){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,150)
 const ray=new T.Raycaster(),pointers=new Map(),lighting=daylight(canvas,scene,camera)
 const tags=document.getElementById('tags'),tip=document.getElementById('tip')
 const objects=new Map(),css=n=>Math.round(n)+'px'
 const clamp=T.MathUtils.clamp
 let aim=null,W=0,H=0,origin=0,cx=0,cy=0,ppm=1,minScale=1,limits,hover,drag=false,span=0,anim=0,idle=0,raf=0,filter
 const projection=v=>{v.applyMatrix4(camera.matrixWorldInverse);return new T.Vector2(v.x,-v.y)}
 const size=m=>objects.get(m.id)?.box
 const initialHome={x:-.96,y:-.08,width:20.45,height:13}
 let home=initialHome, appearance={galleryFloor:true,galleryLight:true,ordered:true,gap:3}
 function homeScale(){
   const {width,height}=home
   if(home===initialHome)return Math.min(Math.max(W/20.45,Math.min(W/14.8,H/13)),H/11.5)
   // Preserve the full two runs of doors and the blind swatches on tablets.
   // Let phones crop to the seating group rather than shrinking the assets.
   const span=T.MathUtils.lerp(16.8,33.9,clamp((W-465)/200,0,1))
   return Math.min(Math.max(W/width,Math.min(W/(width*.735),H/height),Math.min(W/16.8,H/34)),H/(height*.885),W/span)
 }
 function arrange(){
   const items=Array.from(objects.values(),a=>({...a.m,w:a.w,h:a.h,d:a.d}))
   const layout=orderedLayout(items,!appearance.ordered)
   if(!appearance.ordered)layout.home=initialHome
   if(layout.placements.size!==objects.size)throw Error('Incomplete board')
   home=layout.home
   const az=T.MathUtils.degToRad(home.azimuth??33),el=T.MathUtils.degToRad(home.elevation??38)
   camera.position.set(-Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(70)
   camera.lookAt(0,0,0);camera.updateMatrixWorld()
   origin=homeScale()
   // Space the centres further apart without ever stretching the geometry.
   const spread=1+appearance.gap/100
   for(const [id,a] of objects){
     const {x,z,angle}=layout.placements.get(id)
     if(![x,z,angle].every(Number.isFinite))throw Error('Invalid placement '+id)
     const {w,d,h,g}=a
     g.rotation.y=T.MathUtils.degToRad(angle)
     g.position.set(x*spread,0,z*spread)
     g.updateMatrixWorld(true)
     a.box=new T.Box2()
     for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2])for(const y of [0,h]){
       a.box.expandByPoint(projection(new T.Vector3(dx,y,dz).applyMatrix4(g.matrixWorld)))
     }
     a.center=a.box.getCenter(new T.Vector2())
     a.bottom=projection(g.position.clone()).add(new T.Vector2(0,Math.min(w,d)*.27))
   }
   limits=extent(Array.from(objects.values(),a=>a.m))
   minScale=fit(limits).s
 }
 function style(settings,quick=false){
   if(!objects.size)return
   const place=appearance.ordered!==settings.ordered||appearance.gap!==settings.gap
   const changeLight=appearance.galleryLight!==settings.galleryLight||appearance.galleryFloor!==settings.galleryFloor
   stop();hide()
   let sticky
   if(place&&aim===undefined){
     const center=new T.Vector2(cx,cy)
     let best=Infinity
     for(const a of objects.values()){
       const score=a.center.distanceToSquared(center)
       if(score<best){best=score;sticky={a,offset:center.clone().sub(a.center)}}
     }
   }
   appearance={...settings}
   if(changeLight)lighting.setStyle(appearance)
   if(place){
     arrange()
     if(sticky){
       cx=sticky.a.center.x+sticky.offset.x;cy=sticky.a.center.y+sticky.offset.y
       ppm=Math.max(minScale,ppm)
     }
   }
   if(aim!==undefined){
     const goal=aim?.length?fit(extent(aim)):cameraHome()
     cx=goal.x;cy=goal.y;ppm=goal.s
   }
   if(quick)redraw()
   else draw()
 }
 function make(m,object,old){
   const g=new T.Group(),instance=object.clone(true)
   g.add(instance)
   const b=new T.Box3().setFromObject(instance,true),s=b.getSize(new T.Vector3())
   instance.position.sub(new T.Vector3((b.min.x+b.max.x)/2,b.min.y,(b.min.z+b.max.z)/2))
   instance.traverse(o=>{
     if(!o.isMesh)return
     if(o.material.transparent&&o.material.opacity<.7){o.material=lighting.glass;o.layers.set(1)}
     else o.material=lighting.clay
   })
   const tag=old?.tag||document.createElement('button')
   if(!old){
     tag.className='tag';tag.dataset.id=m.id;tag.onclick=()=>open(m)
     tags.append(tag)
   }else scene.remove(old.g)
   tag.textContent=m.title;tag.setAttribute('aria-label',m.title)
   scene.add(g)
   return {g,tag,m,w:s.x,d:s.z,h:s.y}
 }
 function extent(items){
   const b=new T.Box2()
   for(const m of items)if(size(m))b.union(size(m))
   return b
 }
 function fit(b){
   const c=b.getCenter(new T.Vector2()),s=b.getSize(new T.Vector2())
   const spaceX=W*(W<680?.94:.925),spaceY=H-Math.min(H*.28,W<1000?164:126)
   return {x:c.x,y:c.y,s:Math.min(spaceX/(s.x+.45),spaceY/(s.y+.45),origin*3)}
 }
 const cameraHome=()=>({x:home.x*(1+appearance.gap/100),y:(home.y+(home!==initialHome&&W>=600&&W<=855?.65:0))*(1+appearance.gap/100),s:origin})
 function positions(){
   const enabled=tags.classList.contains('show'),occupied=[]
   const compact=!enabled&&!filter
   tags.classList.toggle('compact',compact)
   for(const a of objects.values()){
     const {tag,center,bottom}=a
     const x=W/2+(center.x-cx)*ppm
     const y=compact?H/2+(center.y-cy)*ppm-7:H/2+(bottom.y-cy)*ppm+2
     const inside=x>10&&x<W-10&&y>42&&y<H-46&&!a.dim
     const show=inside&&(enabled||['ok','fix'].includes(tag.dataset.status)||!!filter)
     if(!show){tag.hidden=true;continue}
     const width=enabled||filter?Math.min(134,tag.textContent.length*12+22):16
     const taken=occupied.some(r=>Math.abs(y-r.y)<21&&Math.abs(x-r.x)<(width+r.width)/2+3)
     tag.hidden=taken
     if(!taken){
       occupied.push({x,y,width})
       tag.style.transform='translate('+css(x)+','+css(y)+') translateX(-50%)'
     }
   }
   document.getElementById('pct').textContent=Math.round(100*ppm/origin)+'%'
 }
 function draw(quick=false){
   if(!limits||!W||!H)return
   const w=W/ppm/2,h=H/ppm/2
   const c=limits.getCenter(new T.Vector2()),s=limits.getSize(new T.Vector2())
   const mx=Math.max(0,s.x/2-w*.58),my=Math.max(0,s.y/2-h*.58)
   cx=clamp(cx,c.x-mx,c.x+mx);cy=clamp(cy,c.y-my,c.y+my)
   camera.left=cx-w;camera.right=cx+w;camera.top=-cy+h;camera.bottom=-cy-h
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   lighting.draw(W,H,quick)
   positions()
   if(!quick)canvas.dataset.ready='1'
 }
 function redraw(){
   if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw(true)})
   canvas.dataset.ready='0';clearTimeout(idle);idle=setTimeout(()=>draw(),135)
 }
 function stop(){
   cancelAnimationFrame(anim);anim=0;clearTimeout(idle);cancelAnimationFrame(raf);raf=0
 }
 function go(goal,instant=false){
   stop();hide()
   const start=performance.now(),from={x:cx,y:cy,s:ppm}
   const duration=instant||matchMedia('(prefers-reduced-motion: reduce)').matches?0:560
   canvas.dataset.ready='0'
   function move(time){
     const t=duration?clamp((time-start)/duration,0,1):1,f=t*t*(3-2*t)
     cx=T.MathUtils.lerp(from.x,goal.x,f);cy=T.MathUtils.lerp(from.y,goal.y,f)
     ppm=Math.exp(T.MathUtils.lerp(Math.log(from.s),Math.log(goal.s),f))
     if(t<1){draw(true);anim=requestAnimationFrame(move)}
     else{anim=0;draw()}
   }
   if(!duration)move(start);else anim=requestAnimationFrame(move)
 }
 function focus(items,instant=false){
   aim=items
   if(!limits)return
   go(items?.length?fit(extent(items)):cameraHome(),instant)
 }
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h||w===W&&h===H)return
   const ratio=origin?ppm/origin:1
   W=w;H=h;origin=homeScale()
   if(limits){
     stop();minScale=fit(limits).s
     if(aim!==undefined)focus(aim,true)
     else{ppm=Math.max(minScale,origin*ratio);draw()}
   }
 }
 function setFilter(visible){
   filter=visible?new Set(visible.map(m=>m.id)):null
   for(const a of objects.values()){
     const dim=!!filter&&!filter.has(a.m.id)
     if(!!a.dim===dim)continue
     a.dim=dim;a.g.traverse(o=>{if(o.isMesh&&o.material!==lighting.glass)o.material=dim?lighting.fade:lighting.clay})
   }
 }
 async function set(items,settings){
   if(settings){appearance={...settings};lighting.setStyle(appearance)}
   canvas.dataset.ready='0'
   const results=await Promise.all(items.map(load))
   items.forEach((m,i)=>objects.set(m.id,make(m,results[i])))
   arrange()
 }
 async function update(items){
   if(!items.length)return
   for(const m of items)objects.set(m.id,make(m,await load(m),objects.get(m.id)))
   arrange();if(filter)setFilter([...objects.values()].filter(a=>filter.has(a.m.id)).map(a=>a.m));draw()
 }
 function release(){aim=undefined;manual()}
 function zoom(factor,x=W/2,y=H/2){
   if(!limits)return
   stop();hide();release()
   const old=ppm
   ppm=clamp(ppm*factor,minScale,origin*5.5)
   cx+=(x-W/2)*(1/old-1/ppm);cy+=(y-H/2)*(1/old-1/ppm)
   redraw()
 }
 function hit(x,y){
   const p=new T.Vector2((x-W/2)/ppm+cx,(y-H/2)/ppm+cy)
   const near=[...objects.values()].filter(a=>!a.dim&&a.box.distanceToPoint(p)<4/ppm)
   ray.setFromCamera({x:x/W*2-1,y:1-y/H*2},camera)
   ray.layers.enable(1)
   let result,min=Infinity
   for(const a of near){
     const d=ray.intersectObject(a.g,true)[0]?.distance
     if(d<min){result=a;min=d}
   }
   return result||near.find(a=>a.center.distanceTo(p)<Math.max(.12,7/ppm))
 }
 function hide(){hover=null;tip.hidden=true;canvas.style.cursor='grab'}
 function distance(){const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 canvas.onpointerdown=e=>{
   if(!limits)return
   hide();canvas.setPointerCapture(e.pointerId)
   pointers.set(e.pointerId,{x:e.offsetX,y:e.offsetY,ox:e.offsetX,oy:e.offsetY})
   drag=pointers.size>1;if(drag)span=distance()
 }
 canvas.onpointermove=e=>{
   if(!limits)return
   const x=e.offsetX,y=e.offsetY,a=pointers.get(e.pointerId)
   if(a){
     const dx=x-a.x,dy=y-a.y;a.x=x;a.y=y
     if(pointers.size>=2){const d=distance(),[p,q]=pointers.values();if(span&&d)zoom(d/span,(p.x+q.x)/2,(p.y+q.y)/2);span=d;return}
     if(Math.hypot(a.ox-x,a.oy-y)>4)drag=true
     if(drag){stop();release();cy-=dy/ppm;cx-=dx/ppm;redraw();canvas.style.cursor='grabbing'}
     return
   }
   if(e.pointerType==='touch'||anim)return
   const t=hit(x,y)
   if(t!==hover){
     hide()
     if(t){hover=t;tip.hidden=false;tip.textContent=t.m.title;canvas.style.cursor='pointer'}
   }
   if(t){tip.style.left=clamp(x+14,8,W-tip.offsetWidth-8)+'px';tip.style.top=css(Math.max(5,y-42))}
 }
 canvas.onpointerleave=hide
 canvas.onpointercancel=e=>{pointers.delete(e.pointerId);drag=true}
 canvas.onpointerup=e=>{
   if(!pointers.delete(e.pointerId))return
   if(!drag){const t=hit(e.offsetX,e.offsetY);if(t)open(t.m)}
   hide()
 }
 canvas.addEventListener('wheel',e=>{
   e.preventDefault()
   if(!limits)return
   if(e.ctrlKey||e.metaKey||(!e.deltaX&&Math.abs(e.deltaY)>=50)){
     zoom(Math.exp(-clamp(e.deltaY*(e.ctrlKey?.012:.002),-.48,.48)),e.offsetX,e.offsetY)
   }else{stop();hide();release();cy+=e.deltaY/ppm;cx+=e.deltaX/ppm;redraw()}
 },{passive:false})
 new ResizeObserver(resize).observe(canvas.parentElement);resize()
 return {set,update,focus,zoom,style,filter:setFilter,
   labels:on=>{tags.classList.toggle('show',on);positions()},
   status:fn=>{for(const a of objects.values())a.tag.dataset.status=fn(a.m);positions()}
 }
}
