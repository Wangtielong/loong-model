// Model references are catalog IDs, never user-supplied file paths.
import {closeSync, existsSync, fstatSync, openSync, readFileSync, readSync, realpathSync, statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const load = base => JSON.parse(readFileSync(new URL(base+'catalog.json',import.meta.url),'utf8')).map(m=>({
  id:m.id, ref:'loong-model:'+m.id, name:m.name+(m.label?' · '+m.label:''), category:m.category,
  tier:m.tier, file:base+m.file, dimensions:m.dimensions, unit:m.unit,
  front:m.front, up:m.up, anchor:m.anchor, placement:m.placement,
  baseHeight:m.baseHeight, countertopOffset:m.countertopOffset,
  actions:m.actions||0, collection:m.collection, adjustable:m.scalePolicy==='regenerate'
}))
const all = [...load(''),...load('units/')]
const byId = new Map(all.map(m=>[m.id,m]))
if (byId.size !== all.length) throw Error('Duplicate model ID in catalogs')

const prefix = /^loong-model[:：]/i
export function findModel(ref) {
  if (typeof ref !== 'string') return undefined
  return byId.get(ref.trim().replace(prefix,'').toLowerCase())
}

const maxImage = 32*1024*1024
const signature = Buffer.from('89504e470d0a1a0a','hex')
const keyword = Buffer.from('loong-model\0')
const failure = error => ({count:0,items:[],error})
const noMetadata = () => ({...failure('NO_METADATA'),hint:'请读取图片上可见的 loong-model: 标识，使用 --id 查询。自定义组合需原始 PNG 或导出配置。'})

// The viewer writes one uncompressed iTXt field. Never inflate image data,
// execute embedded text, or follow a file path supplied by the image.
function checksum(bytes) {
  let crc=0xffffffff
  for (const b of bytes) {
    crc ^= b
    for (let j=0;j<8;j++) crc=(crc>>>1)^((crc&1)?0xedb88320:0)
  }
  return (crc^0xffffffff)>>>0
}
function requireField(ok) {
  if (!ok) throw Error('Invalid loong-model field')
}
const bays = new Set(['wardrobe','sideboard','bookcase','entry','tv','basin'])
const layouts = new Set(['door','drawers','open','niche'])
const fronts = new Set(['flush','groove','pull','frame','vitrine','reed','louvre','line','split','relief','fold','screen'])
function dimensions(obj, optional=false) {
  const size={}
  for (const key of ['width','height','depth']) {
    const n=obj[key]
    if (optional && n===undefined) continue
    requireField(Number.isFinite(n) && n>0 && n<=(optional?100000:100))
    size[key]=n
  }
  return size
}
function modules(list) {
  requireField(Array.isArray(list) && list.length>=1 && list.length<=12)
  return list.map(m=>{
    const id=m.id
    requireField(typeof id==='string' && (byId.get(id)?.file.startsWith('units/') ||
      (id.startsWith('bay-') && bays.has(id.slice(4)))))
    const part={id,...dimensions(m,true)}
    if (m.base!==undefined) {
      requireField(Number.isFinite(m.base) && m.base>=0 && m.base<=100000)
      part.base=m.base
    }
    for (const k of ['stack','dress','closed']) if (m[k]!==undefined) {
      requireField(typeof m[k]==='boolean')
      part[k]=m[k]
    }
    if (m.front!==undefined) { requireField(fronts.has(m.front)); part.front=m.front }
    if (m.layout!==undefined) { requireField(layouts.has(m.layout)); part.layout=m.layout }
    return part
  })
}
function selection({schema,ref,metadata:m}) {
  requireField(schema==='loong-model/v1' && typeof m?.id==='string')
  requireField(m.ref===undefined || m.ref===ref)
  const item=findModel(ref)
  if (ref!==null && (!item || item.ref!==ref)) return failure('NOT_FOUND')
  const metadata={id:m.id,unit:'m',dimensions:dimensions(m.dimensions)}
  requireField(m.unit===undefined || m.unit==='m')
  if (m.pieces!==undefined) {
    requireField(/^bed-\d+$/.test(item?.id) && Array.isArray(m.pieces) && m.pieces.length>=1 && m.pieces.length<=3)
    requireField(m.id===item.id || ['left','right','both'].some(s=>m.id===item.id+'-'+s))
    metadata.pieces=m.pieces.map(({id,position},i)=>{
      requireField(id===(i?'bedside':item.id) && Array.isArray(position) && position.length===3 &&
        position.every(n=>Number.isFinite(n) && Math.abs(n)<=100))
      return {id,position}
    })
  } else requireField(m.id===(item?.id??'assembly'))
  if (m.modules!==undefined || m.config!==undefined) {
    requireField(!m.pieces && (!item || item.adjustable) && (m.configUnit===undefined || m.configUnit==='mm'))
    metadata.configUnit='mm'
    if (m.modules!==undefined) metadata.modules=modules(m.modules)
    if (Array.isArray(m.config)) metadata.config=modules(m.config)
    else if (m.config!==undefined) {
      const {type,bays:columns}=m.config
      requireField(bays.has(type) && type!=='basin' && Array.isArray(columns) && columns.length>=1 &&
        columns.length<=12 && columns.every(value=>layouts.has(value)))
      metadata.config={type,...dimensions(m.config,true),bays:columns}
    }
  }
  requireField(item || metadata.modules || Array.isArray(metadata.config))
  return {count:item?1:0,items:item?[item]:[],schema,ref,metadata}
}

export function parseSharePng(bytes) {
  if (bytes.length>maxImage) return failure('IMAGE_TOO_LARGE')
  if (!bytes.subarray(0,8).equals(signature)) return failure('INVALID_PNG')
  let payload, pixels=false, chunks=0
  for (let start=8; start+12<=bytes.length; ) {
    const size=bytes.readUInt32BE(start), end=start+8+size
    const type=bytes.toString('latin1',start+4,start+8)
    if (++chunks>8192 || end+4>bytes.length || (start===8 && (type!=='IHDR' || size!==13))) return failure('INVALID_PNG')
    if (type==='IDAT') pixels=true
    if (type==='IEND') {
      if (!pixels || size!==0 || end+4!==bytes.length) return failure('INVALID_PNG')
      if (!payload) return noMetadata()
      try { return selection(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(payload))) }
      catch { return failure('INVALID_METADATA') }
    }
    const data=bytes.subarray(start+8,end)
    if (type==='iTXt' && data.subarray(0,keyword.length).equals(keyword)) {
      if (payload || size>65536 || data[keyword.length]!==0 || data[keyword.length+1]!==0 ||
          checksum(bytes.subarray(start+4,end))!==bytes.readUInt32BE(end)) return failure('INVALID_METADATA')
      const lang=data.indexOf(0,keyword.length+2)
      const translated=lang<0 ? -1 : data.indexOf(0,lang+1)
      if (translated<0) return failure('INVALID_METADATA')
      payload=data.subarray(translated+1)
    }
    start=end+4
  }
  return failure('INVALID_PNG')
}

function readImage(path) {
  try {
    if (!statSync(path).isFile()) return failure('IMAGE_READ_ERROR')
    const fd=openSync(path,'r')
    try {
      const st=fstatSync(fd)
      if (!st.isFile()) return failure('IMAGE_READ_ERROR')
      if (st.size>maxImage) return failure('IMAGE_TOO_LARGE')
      const bytes=Buffer.alloc(st.size)
      for (let offset=0;offset<bytes.length;) {
        const n=readSync(fd,bytes,offset,bytes.length-offset,offset)
        if (!n) return failure('IMAGE_READ_ERROR')
        offset+=n
      }
      return parseSharePng(bytes)
    } finally { closeSync(fd) }
  } catch { return failure('IMAGE_READ_ERROR') }
}

function query(args) {
  if (args[0]==='--image') return args.length===2 && args[1] ? readImage(args[1]) : failure('BAD_ARGUMENTS')
  const terms=args.map(t=>t.trim().toLowerCase())
  if (!terms.length) return {count:all.length,categories:[...new Set(all.map(m=>m.category))]}
  if (terms[0]==='--list' && terms.length===1) return {count:all.length,items:all}
  if (terms[0]==='--id' || prefix.test(terms[0])) {
    const args = terms[0]==='--id' ? terms.slice(1) : terms
    if (args.length!==1 || !args[0] || args[0].startsWith('--')) return {count:0,items:[],error:'BAD_ARGUMENTS'}
    const item = findModel(args[0])
    return item ? {count:1,items:[item]} : {count:0,items:[],error:'NOT_FOUND'}
  }
  if (terms.some(t=>t.startsWith('--'))) return {count:0,items:[],error:'BAD_ARGUMENTS'}
  const hits = all.filter(m=>{
    const key = [m.id,m.name,m.category,m.tier,m.collection,m.file.startsWith('units/')?'柜体':''].join(' ').toLowerCase()
    return terms.every(t=>key.includes(t))
  })
  const exact = hits.find(m=>m.id===terms[0])
  return exact ? {count:1,items:[exact]} : {count:hits.length,items:hits.slice(0,12)}
}

// Keep the module silent when imported. Resolve linked skill directories on older Node releases.
if (import.meta.main ?? (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1])===fileURLToPath(import.meta.url))) {
  const result = query(process.argv.slice(2))
  console.log(JSON.stringify(result))
  if (result.error) process.exitCode = result.error==='NOT_FOUND' ? 1 : result.error==='NO_METADATA' ? 3 : 2
}
