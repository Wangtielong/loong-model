// One shared coordinate system, in metres. Rows are measured after all edits.
// Objects always keep their true dimensions. Only the centres and yaw change.
export function orderedLayout(items,straight=false){
 const placements=new Map(),catalog=new Map(items.map(e=>[e.id,e]))
 const put=(id,x,z,angle=0)=>{
   if(!catalog.has(id)||placements.has(id))throw Error('Invalid placement '+id)
   placements.set(id,{x,z,angle})
 }
 const by=fn=>items.filter(m=>!placements.has(m.id)&&fn(m))
 const named=ids=>ids.split(' ').map(k=>catalog.get(k))
 const prefix=s=>by(m=>m.id.startsWith(s))
 const series=(id,sub)=>by(m=>m.collection===id&&(!sub||m.category===sub||m.tier===sub))
 const room=(...families)=>by(m=>families.includes(m.family))
 // Align the fronts of mixed-depth pieces. Distribute spare space across
 // each line. The following line starts beyond the highest object in front.
 function bank(left,right,z,direction){
   let cursor=z,prior=0
   return function run(group,gap=.43,turn=0,pad=.14){
     if(!group.length)return
     const width=right-left,rows=[]
     let row
     for(const [index,m] of group.entries()){
       const a=straight?0:typeof turn==='function'?turn(m,index):turn
       const w=a%180?m.d:m.w,d=a%180?m.w:m.d
       if(w>width)throw Error('Run too narrow for '+m.id)
       if(!row||row.span+gap+w>width){
         row={members:[],span:0,tall:0,deep:0}
         rows.push(row)
       }
       if(row.members.length)row.span+=gap
       row.members.push({m,w,d,a})
       row.span+=w;row.tall=Math.max(row.tall,m.h);row.deep=Math.max(row.deep,d)
     }
     for(const r of rows){
       const count=r.members.length
       const stretch=Math.min((width-r.span)/Math.max(count-1,1),gap*.9)
       const extra=(width-r.span-stretch*(count-1))*.5
       let x=left+extra
       const margin=.24+.69*r.tall
       cursor+=direction*(direction===1?margin:prior)
       const end=cursor+(direction===1?r.deep:0)
       for(const {m,w,d,a} of r.members){
         put(m.id,x+w/2,end-d/2,a)
         x+=w+gap+stretch
       }
       cursor+=r.deep*direction
       prior=margin
     }
     cursor+=pad*direction
   }
 }
 const mid=bank(-4.9,4.9,-4.9,-1)
 const near=bank(-4.9,4.9,7.76,1)
 // A quiet living group surrounded by compact runs of chairs and occasional tables.
 if(!straight){
   put('sofa-four',-4.25,-2.11,-90)
   put('sofa-triple',-2.34,-2.46,-90)
   put('tree',-.75,-3.08)
   put('sofa-double',1.78,-3.34)
   put('floor-lamp',4.32,-3.36,-90)
   put('armchair',-.42,-1.56,90)
   put('nesting',1.77,-1.58)
   put('lounge',4.04,-1.58,-90)
   put('sectional-chaise-left',-3.77,2.26,-90)
   put('sectional-chaise-right',3.78,2.26,-90)
   put('sculptural',0,.65)
   put('organic',.03,2.66,180)
   put('table-lamp',-1.78,2.59)
   put('side-table',1.80,2.59)
   put('sectional-corner-left',-2.22,6.37)
   put('sectional-corner-right',2.2,6.37)
 }else bank(-4.9,4.9,-4.6,1)(room(1,2,3,4,5,6,7,8,41,43,45),.42)
 const swing=(m,i)=>i%4<2?0:-90
 mid(series('classics'),.35,(m,i)=>['餐椅','休闲椅','摇椅','凳'].includes(m.category)?swing(m,i):m.category==='长凳'?180:0)
 mid(named('storage-tv storage-sideboard vase books'),.4)
 mid(room(35,36,37,38,39,40))
 const south=straight?bank(-4.9,4.9,10.6,1):near
 south([catalog.get('pendant'),...series('residence','灯具')],.39)
 south(series('residence','影音琴房'),.41)
 south(room(44,49,50,51),.43)
 south(room(48),.45)
 const westRear=bank(-17.1,-5.55,-1.21,-1)
 const west=bank(-17.1,-5.55,-1.21,1)
 westRear(series('cabinets','高定'),.47)
 westRear(prefix('design-'),.51)
 const doors=prefix('door-')
 west(doors.slice(0,6),.71);west(doors.slice(6),.71)
 west(named('vanity-1500 vanity-1200 vanity-1000 stool bed-1800 bedside'),.41,m=>m.id.startsWith('bed')?-90:0)
 west(room(19,52,53),.47)
 west(room(24,27),.44)
 west(room(22,23,25,26),.4)
 west(series('residence','亲子'),.44)
 const outerWest=bank(-29.1,-17.67,-16,1)
 outerWest(series('cabinets','中定'),.39)
 outerWest(series('cabinets','基础'),.28)
 outerWest(by(m=>m.id.startsWith('home-')||m.id.startsWith('utility-')||m.id.startsWith('bath-')||/^kitchen-[a-z]/.test(m.id)),.25)
 const east=bank(5.55,17.8,-7.2,1)
 const eastRear=bank(5.55,17.8,-7.2,-1)
 east(series('islands'),.43)
 east(room(14),.43)
 east(room(28,29,30,31,32,33,34),.45)
 eastRear(room(9,10,11,12,13,54),.51,m=>m.family===10?-90:m.family===11?180:0)
 const outerEast=bank(18.42,29.9,-12.6,1)
 outerEast(series('residence','露台'),.48)
 outerEast(series('residence','健身'),.56)
 // Tea suites and worktop pieces stay close to the dining area.
 eastRear(by(m=>m.collection==='studio'&&m.placement==='floor'),.36)
 eastRear(by(m=>m.collection==='studio'&&m.category==='小电器'),.37)
 eastRear(by(m=>m.collection==='studio'),.34)
 if(placements.size!==items.length)throw Error('Missing placements '+by(()=>true).map(x=>x.id))
 return {placements,home:{x:-1.34,y:-.93,width:36.5,height:23.44,azimuth:37,elevation:40}}
}
