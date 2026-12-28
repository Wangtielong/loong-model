import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {fronts} from './atelier.js'
import {board} from './board.js'
import {createStage} from './stage.js'
import {columns,bayUnits} from './modules.js'
import {displayItem,isBlind} from './inventory.js'
import {bedSet} from './bed-set.js'
import {layout} from './options.js'
import {assemble,units} from './units.js'
const $=id=>document.getElementById(id),on=(id,fn)=>$(id).onclick=fn
const pressed=(b,yes)=>b.setAttribute('aria-pressed',String(yes))
function button(text,fn,active){const b=document.createElement('button');b.textContent=text;b.onclick=fn;if(active!==undefined)pressed(b,active);return b}
function save(file,data){
 const blob=data instanceof ArrayBuffer?new Blob([data],{type:'model/gltf-binary'}):new Blob([JSON.stringify(data,null,2)],{type:'application/json'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
let toastTimer
function tell(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2200)}
const store=(name,fallback)=>{try{return JSON.parse(localStorage.getItem(name))??fallback}catch{return fallback}}
const persist=(name,data)=>{try{localStorage.setItem(name,JSON.stringify(data))}catch{tell('本地保存不可用，请导出审核记录')}}
const marks=store('whiteReviewV1',{}),edits=store('cabinetEditsV1',{})
const individual=m=>m.bespoke||m.tier==='高定'
const libraryParts=[...bayUnits,...units]
let combo=store('whiteAssemblyV1',[]).filter(p=>libraryParts.some(u=>u.id===p.id))
const status=m=>marks[m.id]?.state||'todo'
const groups=new Map()
for(const m of catalog){
 if(!groups.has(m.family))groups.set(m.family,[])
 groups.get(m.family).push(m)
 m.title=m.family===27?m.label:m.name+(m.label?' · '+m.label:'')
}
const cabinets=units.map(u=>({...u,title:u.name,unitModel:true}))
const part=m=>({id:m.id,front:m.front,layout:m.layout,width:m.width,height:m.height,depth:m.depth,base:m.base||0})
const loader=new GLTFLoader(),cache=new Map()
function buffer(m){return extractGLB(m.id)}
function raw(m){
 if(!cache.has(m.id))cache.set(m.id,loader.parseAsync(buffer(m),'').then(g=>g.scene))
 return cache.get(m.id)
}
const visible=catalog.filter(displayItem)
const bed=visible.find(m=>m.family===15),stand=visible.find(m=>m.id==='bedside')
const bedOptions=store('whiteBedV1',{id:bed.id,sides:'none'})
function bedRecord(){return groups.get(15).find(m=>m.id===bedOptions.id)||bed}
function selection(){return bedSet(bedRecord(),stand,bedOptions.sides)}
function bedTitle(){bed.title=bed.name+' · '+bedRecord().label}
bedTitle()
function changeBed(id,sides){
 Object.assign(bedOptions,{id,sides});persist('whiteBedV1',bedOptions)
 bedTitle();dirty.add(bed);open(bed,true)
}
function load(m){
 if(m===bed)return selection().build(raw)
 if(m.modules)return assemble(m.config?columns(edits[m.id]||m.config):edits[m.id]||m.modules,50)
 if(m.unitModel&&edits[m.id])return assemble([{...edits[m.id],base:0}])
 return raw(m)
}
const all=visible.concat(cabinets),dirty=new Set()
let labels=false,list=all,active,stage,selected=0,current,config,parts,busy=0,assembling=false,exploded=false
const zones=[
 ['首页',null],['全景',all],
 ['岛台',visible.filter(m=>m.collection==='islands'||m.family===14)],
 ['经典桌椅',visible.filter(m=>m.collection==='classics')],
 ['高定柜',cabinets.filter(individual)],
 ['中定柜',cabinets.filter(m=>m.tier==='中定')],
 ['基础柜',cabinets.filter(m=>m.tier==='基础')],
 ['门型',cabinets.filter(m=>m.doorSample)],
 ['柜体单元',cabinets.filter(m=>!m.collection&&!m.doorSample&&!m.bespoke)],
 ['客厅',visible.filter(m=>m.category==='客厅'&&!m.collection)],
 ['卧室',visible.filter(m=>m.category==='卧室')],
 ['餐厅',visible.filter(m=>m.category==='餐厅'&&m.family!==14)],
 ['茶酒空间',visible.filter(m=>m.collection==='studio'&&m.placement==='floor')],
 ['咖啡与餐具',visible.filter(m=>m.collection==='studio'&&m.placement==='countertop')],
 ['书房玄关',visible.filter(m=>m.category==='书房与玄关'&&!['storage-sideboard','storage-tv'].includes(m.id))],
 ['卫浴',visible.filter(m=>m.category==='卫浴')],
 ['厨房',visible.filter(m=>m.category==='厨房与家政')],
 ['窗帘',visible.filter(isBlind)],
 ['灯具',visible.filter(m=>m.category==='灯具')],
 ['亲子',visible.filter(m=>m.category==='亲子')],
 ['影音琴房',visible.filter(m=>m.category==='影音琴房')],
 ['健身',visible.filter(m=>m.category==='健身')],
 ['露台',visible.filter(m=>m.category==='露台')],
 ['地毯',visible.filter(m=>m.family===48)],
 ['陈设',visible.filter(m=>[41,42,43,45,46,47].includes(m.family))]
].filter(([,items])=>!items||items.length)
let selectedZone=0
const map=board($('map'),load,open,()=>select(-1))
// Each switch changes one aspect of the same view. Retain the last mix while
// the user checks the original, including the manually adjusted centre spacing.
const original={galleryFloor:false,galleryLight:false,ordered:false,gap:0}
const proposal={galleryFloor:true,galleryLight:true,ordered:true,gap:3}
const studies={
 '#original':original,
 '#light':{...original,galleryFloor:true,galleryLight:true},
 '#layout':{...original,ordered:true,gap:proposal.gap},
 '#combined':proposal
}
let look={...(studies[location.hash]||proposal)},previous={...proposal}
const lookKeys=['galleryFloor','galleryLight','ordered']
function isOriginal(){return !look.gap&&!lookKeys.some(k=>look[k])}
function showLook(){
 for(const k of lookKeys)pressed($(k),look[k])
 pressed($('reference'),isOriginal())
 $('reference').title=isOriginal()?'恢复上次的组合':'查看原先的底色、光影和排布'
 $('reference').querySelector('span').textContent=isOriginal()?'返回':'原样'
 $('spread').value=look.gap
 $('spread').style.setProperty('--fill',(look.gap/25*100)+'%')
 $('spread').setAttribute('aria-valuetext','家具中心间距增加 '+look.gap+'%')
}
function applyLook(quick=false){showLook();map.style(look,quick)}
for(const k of lookKeys)on(k,()=>{look[k]=!look[k];applyLook()})
on('reference',()=>{
 if(isOriginal())look={...previous}
 else{previous={...look};look={...original}}
 applyLook()
})
$('spread').oninput=()=>{look.gap=Number($('spread').value);applyLook(true)}
$('spread').onchange=()=>applyLook()
showLook()
function markBoard(){
 const n=all.filter(m=>status(m)!=='todo').length
 $('progress').textContent=n+' / '+all.length+' 已审'
 map.status(status)
}
function select(i){
 selectedZone=i
 $('rail').classList.remove('expanded')
 $('zonesToggle').setAttribute('aria-expanded','false')
 for(const [n,b] of Array.from($('cats').children).entries())pressed(b,n===i)
}
function fly(i,instant=false){
 $('query').value='';$('filter').value='';$('empty').hidden=true
 select(i);list=zones[i][1]||all
 map.filter(null);map.focus(zones[i][1],instant)
 const nav=$('cats'),b=nav.children[i]
 if(nav.scrollWidth>nav.clientWidth)nav.scrollLeft=b.offsetLeft-(nav.clientWidth-b.offsetWidth)/2
}
for(const [i,[label]] of zones.entries()){
 const b=button(label,()=>fly(i),i===0)
 if(i===0){
   b.innerHTML='<svg viewBox="0 0 24 24"><path d="m12 2 9 5v10l-9 5-9-5V7Z M3 7l9 5 9-5M12 12v10 M7.5 4.5l9 5"/></svg>'
   b.title='回到首页';b.setAttribute('aria-label',b.title)
 }
 $('cats').append(b)
}
function refresh(){
 const q=$('query').value.trim().toLowerCase(),f=$('filter').value
 if(!q&&!f){fly(0);return}
 list=all.filter(m=>(!f||status(m)===f)&&(!q||[m.title,m.id,m.category,m.name,m.tier,m.collection,m.collection==='classics'?'经典桌椅':'',m.collection==='cabinets'?'柜体':'',m.category==='小电器'?'咖啡家电':''].join(' ').toLowerCase().includes(q)))
 select(-1)
 $('empty').hidden=!!list.length
 map.filter(list);map.focus(list,true)
}
$('combo').textContent='组合柜 · '+combo.length
on('labels',()=>{labels=!labels;pressed($('labels'),labels);map.labels(labels)})
on('more',()=>map.zoom(1.24));on('less',()=>map.zoom(1/1.24));on('pct',()=>fly(0))
on('zonesToggle',()=>{
 const yes=$('rail').classList.toggle('expanded')
 $('zonesToggle').setAttribute('aria-expanded',String(yes))
 if(yes)$('cats').scrollLeft=0
})
function dismissZones(){
 $('rail').classList.remove('expanded')
 $('zonesToggle').setAttribute('aria-expanded','false')
}
document.addEventListener('pointerdown',e=>{if(!$('rail').contains(e.target))dismissZones()})
$('query').oninput=refresh;$('filter').onchange=refresh
$('query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&list.length){e.preventDefault();open(list[0])}}
on('export',()=>save('白模审核.json',{time:new Date().toISOString(),bed:bedOptions,items:all.map(m=>({id:m.id,name:m.title,group:m.category,status:{todo:'未看',fix:'待改',ok:'通过'}[status(m)],note:marks[m.id]?.note||''})),edits,combo}))
function setReview(){
 $('note').value=marks[active.id]?.note||''
 for(const key of ['ok','fix'])pressed($(key),key===status(active))
}
function changeMark(key){
 const record=marks[active.id]??={}
 if(key)record.state=key===status(active)?'todo':key
 record.note=$('note').value
 persist('whiteReviewV1',marks);if(key)setReview();markBoard()
}
$('note').oninput=()=>changeMark()
for(const key of ['ok','fix'])on(key,()=>changeMark(key))
function showGroup(model){
 current=model
 const dims=new T.Box3().setFromObject(model,true).getSize(new T.Vector3())
 const size=[dims.x,dims.z,dims.y].map(n=>Math.round(n*1000)).join(' × ')+' mm'
 $('dims').textContent=active.tier?active.tier+' · '+size:size
 stage.setModel(exploded?assemble(components(),140,140):model)
}
function section(msg){const p=document.createElement('p');p.className='section';p.textContent=msg;$('cab').append(p)}
function wrap(){const div=document.createElement('div');div.className='wrap';$('cab').append(div);return div}
function sliders(obj,defs){
 for(const [k,label,min,max,step] of defs){
  const line=document.createElement('label'),range=document.createElement('input'),num=document.createElement('input')
  range.type='range';num.type='number'
  for(const e of [range,num]){e.min=min;e.max=max;e.step=e===range?step:1;e.value=obj[k];e.setAttribute('aria-label',label+' 毫米')}
  const set=value=>{
   const n=Math.max(min,Math.min(max,Math.round(+value)))
   obj[k]=n;num.value=range.value=n
   if(config&&k==='width'){
    let a=layout(config.type,n),b=config.bays
    if(b.length!==a.length){config.bays=a.map((t,i)=>b[i]||t);selected=Math.min(selected,a.length-1);drawBays()}
   }
   rebuild()
  }
  range.oninput=()=>set(range.value);num.onchange=()=>set(num.value)
  line.append(label,range,num);$('cab').append(line)
 }
}
function components(){return config?columns(config):parts}
function rememberCombo(){
 combo[0].stack=false
 persist('whiteAssemblyV1',combo);$('combo').textContent='组合柜 · '+combo.length
}
function addCombo(items){
 if(combo.length+items.length>12)return tell('组合最多 12 件')
 const additions=structuredClone(items)
 additions[0].stack=false
 combo.push(...additions);rememberCombo()
 tell('已加入 '+items.length+' 件，共 '+combo.length+' 件')
}
function rebuild(){
 if(assembling)rememberCombo()
 else{dirty.add(active);edits[active.id]=config||(active.modules?parts:parts[0]);persist('cabinetEditsV1',edits)}
 showGroup(assemble(components()))
}
function drawBays(){
 const div=$('bays');div.replaceChildren()
 const numbers=document.createElement('div');numbers.className='wrap'
 config.bays.forEach((t,i)=>numbers.append(button(i+1,()=>{selected=i;drawBays()},i===selected)))
 const choices=document.createElement('div');choices.className='wrap';choices.style.marginTop='10px'
 for(const [id,name] of Object.entries(layouts))choices.append(button(name,()=>{config.bays[selected]=id;drawBays();rebuild()},config.bays[selected]===id))
 div.append(numbers,choices)
}
const layouts={door:'柜门',drawers:'抽屉',open:'开放格',niche:'中空格'}
function drawEdit(){
 const div=$('cab');div.replaceChildren()
 if(active===bed){
   section('床头柜')
   const choices=wrap()
   for(const [key,label] of Object.entries({none:'不配',left:'左侧',right:'右侧',both:'两侧'}))
     choices.append(button(label,()=>changeBed(bedRecord().id,key),bedOptions.sides===key))
   return
 }
 if(components()?.length>1){
   const mode=wrap()
   for(const [name,value] of [['合拢',false],['分开展示',true]])
     mode.append(button(name,()=>{exploded=value;showGroup(current);drawEdit()},exploded===value))
 }else exploded=false
 if(config){
   sliders(config,[['width','宽',1200,4200,10],['height','高',400,2800,10],['depth','深',300,700,5]])
   section('选择一列调整分格');const bays=document.createElement('div');bays.id='bays';div.append(bays);drawBays()
 }else if(parts){
   if(assembling||active.modules&&parts.length>1){
    section(assembling?'选择组合单元':'选择柜体单元');const order=wrap()
    parts.forEach((p,i)=>order.append(button((i&&p.stack?'↑ ':'')+(i+1),()=>{selected=i;drawEdit()},selected===i)))
    if(assembling){
      const picker=document.createElement('select');picker.setAttribute('aria-label','替换当前单元')
      for(const item of libraryParts)if(!individual(item)||item.id===parts[selected].id)
        picker.add(new Option(item.category+' · '+item.name,item.id,false,item.id===parts[selected].id))
      picker.onchange=()=>{
        parts[selected]={...part(libraryParts.find(u=>u.id===picker.value)),stack:!!parts[selected].stack}
        rebuild();drawEdit()
      }
      div.append(picker)
    }
   }
   const seed=libraryParts.find(u=>u.id===parts[selected].id)
   if(active.modules&&parts.length>1)section(seed.name)
   if(seed.bay){
     const choices=wrap(),draft=parts[selected]
     for(const [id,name] of Object.entries(layouts))choices.append(button(name,()=>{
       draft.layout=id;rebuild();drawEdit()
     },draft.layout===id))
   }
   if(seed.bespoke||seed.doorSample){
     const draft=parts[selected];section(active.doorSample?'对比门型':'门板')
     const frontSet=wrap()
     for(const [f,title] of Object.entries(fronts)){
       const b=button(title,()=>{
         if(active.doorSample){
           const target=cabinets.find(c=>c.doorSample&&c.front===f)
           if(!list.includes(target))list=cabinets.filter(c=>c.doorSample)
           return open(target,true)
         }
         if(seed.doorSample)draft.id='door-'+f
         draft.front=f;rebuild();drawEdit()
       },(draft.front||seed.front)===f)
       frontSet.append(b)
     }
   }
   if(seed.bespoke){
     const draft=parts[selected]
     const options=wrap();options.style.margin='10px 0'
     options.append(button('原设计',()=>{draft.front=seed.front;draft.dress=true;draft.closed=false;rebuild();drawEdit()}))
     if(['design-book','design-grid','design-case','design-pier','design-tea','design-portal','design-bar','design-media','design-floating','design-bureau'].includes(seed.id))
      options.append(button(draft.dress===false?'显示陈设':'隐藏陈设',()=>{draft.dress=draft.dress===false;rebuild();drawEdit()}))
   }
   const dims=seed.basin?[['width','宽',600,1200,5]]:seed.bay?
     [['width','宽',320,950,5],['height','高',400,2800,10],['depth','深',300,700,5]]:
     [['width','宽',['kitchen-base','kitchen-wall'].includes(seed.id)?480:Math.ceil(seed.width*.8),Math.floor(seed.width*1.35),5],['height','高',Math.ceil(seed.height*.82),Math.floor(seed.height*1.18),5],['depth','深',Math.ceil(seed.depth*.85),Math.floor(seed.depth*1.25),5]]
   sliders(parts[selected],[...dims,['base','离地',0,2400,10]])
   if(assembling){
    const tools=wrap()
    if(selected>0)tools.append(button(parts[selected].stack?'取消叠放':'叠在前一件上方',()=>{parts[selected].stack=!parts[selected].stack;rebuild();drawEdit()},!!parts[selected].stack))
    for(const [label,d] of [['左移',-1],['右移',1],['复制',0],['移除',2]]){
      const b=button(label,()=>{
       if(d===0){parts.splice(selected+1,0,{...parts[selected]});selected++}
       else if(d===2){parts.splice(selected,1);selected=Math.min(selected,parts.length-1)}
       else{const x=selected+d;[parts[x],parts[selected]]=[parts[selected],parts[x]];selected=x}
       rebuild();drawEdit()
      })
      b.disabled=(d===2&&parts.length===1)||(d===-1&&!selected)||(d===1&&selected===parts.length-1)||(d===0&&parts.length>=12);tools.append(b)
    }
   }
 }else return
 if(!assembling&&!individual(active)){
   const tools=wrap()
   if(components().length>1)tools.append(button('加入所选单元',()=>addCombo([components()[selected]])))
   tools.append(button(components().length>1?'整组加入':'加入组合',()=>addCombo(components())),button('查看组合',combine))
 }
 if(!assembling){const b=button('恢复原尺寸与分格',()=>{dirty.add(active);delete edits[active.id];persist('cabinetEditsV1',edits);open(active,true)});b.className='muted';div.append(b)}
}
let cursor=0
async function open(m,variant=false){
 if(!m)return
 if(!variant&&!m.assembly&&!list.includes(m)){select(-1);list=all}
 const ticket=++busy
 active=m;selected=0;assembling=!!m.assembly;exploded=false
 if(!variant||list.some(t=>t.id===m.id))cursor=list.findIndex(t=>t.id===m.id)
 $('detail').hidden=false;$('sheet').inert=true
 stage??=createStage($('view'),i=>{if((assembling||config||active.modules)&&i<components().length){selected=i;drawEdit()}})
 $('head').hidden=$('reviews').hidden=assembling
 $('fields').scrollTop=0;$('fields').parentElement.scrollTop=0
 $('title').textContent=m.family===27?m.label:m.name
 $('step').textContent=(cursor+1)+' / '+list.length
 $('prev').disabled=cursor<=0;$('next').disabled=cursor>=list.length-1
 $('variants').replaceChildren()
 const vars=groups.get(m.family)||[]
 if(vars.length>1)for(const v of vars)$('variants').append(m===bed?
   button(v.label,()=>changeBed(v.id,bedOptions.sides),v===bedRecord()):button(v.label,()=>open(v,true),v===m))
 config=m.config?structuredClone(edits[m.id]||m.config):null
 parts=assembling?combo:m.unitModel?[{...(edits[m.id]||part(m))}]:m.modules&&!config?structuredClone(edits[m.id]||m.modules):null
 drawEdit();setReview()
 const model=components()?assemble(components()):await load(m)
 if(ticket!==busy)return
 showGroup(model);if(!variant)stage.reset()
 $('close').focus({preventScroll:true})
}
async function close(){
 stage?.motion.stop()
 $('detail').hidden=true;$('sheet').inert=false;busy++
 if(dirty.size){
   const changed=Array.from(dirty);dirty.clear()
   await map.update(changed);markBoard()
 }
 if($('filter').value)refresh()
}
function combine(){
 if(!combo.length){
   const start=!$('detail').hidden&&components()&&!individual(active)?components():cabinets.slice(0,3).map(part)
   combo.push(...structuredClone(start))
 }
 rememberCombo()
 open({assembly:true,id:'assembly',name:'组合柜'})
}
on('combo',combine);on('close',close)
on('front',()=>stage.front());on('home',()=>stage.reset());on('top',()=>stage.top())
on('prev',()=>open(list[cursor-1]));on('next',()=>open(list[cursor+1]))
window.addEventListener('keydown',e=>{
 if($('detail').hidden){if(e.key==='Escape')dismissZones();return}
 if(e.key==='Escape'){close();return}
 if(assembling||e.target.matches('textarea,input,select'))return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();open(list[cursor+(e.key==='ArrowLeft'?-1:1)])}
})
on('glb',async()=>{
 const selectedBed=active===bed?selection().metadata:null
 const key=selectedBed?.id||active.id
 try{const bin=parts||config||selectedBed?.pieces?await new GLTFExporter().parseAsync(current,{binary:true,trs:true}):buffer(selectedBed||active);save(key+'.glb',bin)}catch(e){tell('导出失败 · '+e.message)}
})
on('json',()=>{
 if(active===bed){
   const {metadata}=selection()
   return save(metadata.id+'.json',metadata)
 }
 if(!parts&&!config)return save(active.id+'.json',{...active,file:active.id+'.glb'})
 const bounds=new T.Box3().setFromObject(current,true),size=bounds.getSize(new T.Vector3())
 save(active.id+'.json',{id:active.id,unit:'m',dimensions:{width:size.x,height:size.y,depth:size.z},anchor:'floor-center',front:'+Z',up:'+Y',configUnit:'mm',config:config||parts,modules:components(),file:active.id+'.glb',allowedScaleAxes:[]})
})
map.set(all,look).then(async()=>{
 markBoard()
 const zone=({'#tea':'茶酒空间','#appliances':'咖啡与餐具','#islands':'岛台','#classics':'经典桌椅','#mid':'中定柜','#basic':'基础柜','#units':'柜体单元','#custom':'高定柜','#doors':'门型','#curtains':'窗帘','#bed':'卧室'})[location.hash]
 fly(Math.max(0,zones.findIndex(([label])=>label===zone)),true)
 $('loading').hidden=true;$('sheet').inert=false
 if(location.hash==='#motion'){
   await open(all.find(m=>m.id==='island-2400'))
   stage.motion.demo()
 }
}).catch(err=>{$('loading').textContent='模型载入失败';console.error(err)})
