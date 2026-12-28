// Run from any working directory. Only read text indexes, never mesh binaries.
import {readFileSync} from 'node:fs'
const terms=process.argv.slice(2).map(t=>t.toLowerCase())
const load=base=>JSON.parse(readFileSync(new URL(base+'catalog.json',import.meta.url),'utf8')).map(m=>({
 id:m.id,name:m.name+(m.label?' · '+m.label:''),category:m.category,
 tier:m.tier,placement:m.placement,dimensions:m.dimensions,file:base+m.file,
 actions:m.actions||0,collection:m.collection,adjustable:m.scalePolicy==='regenerate'
}))
const all=[...load(''),...load('units/')]
if(!terms.length){
 console.log(JSON.stringify({count:all.length,categories:[...new Set(all.map(m=>m.category))]}))
}else{
 const hits=all.filter(m=>{
   const key=[m.id,m.name,m.category,m.tier,m.collection,m.file.startsWith('units/')?'柜体':''].join(' ').toLowerCase()
   return terms.every(t=>key.includes(t))
 })
 const exact=hits.find(m=>m.id===terms[0])
 console.log(JSON.stringify({count:hits.length,items:exact?[exact]:hits.slice(0,12)}))
}
