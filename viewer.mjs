// The Skill ships the GLBs once. Rehydrate the same offline page as the
// standalone viewer in a per-user cache, even when the Skill is read-only.
import {createHash,randomUUID} from 'node:crypto'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {homedir,tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fillViewer} from './pack.mjs'

const read = name => readFileSync(new URL(name,import.meta.url))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')

function cacheRoot(){
  if(process.platform==='darwin')return join(homedir(),'Library','Caches')
  if(process.platform==='win32')return process.env.LOCALAPPDATA || join(homedir(),'AppData','Local')
  return process.env.XDG_CACHE_HOME || join(homedir(),'.cache')
}

export function ensureViewer(){
  if(!existsSync(new URL('viewer.tpl',import.meta.url))){
    throw Error('看板尚未构建。请在源码目录执行 npm ci 和 npm run build，或使用发布页的 loong-model.zip。')
  }
  const template=read('viewer.tpl').toString('utf8')
  const manifest=read('models.lock.json')
  const version=JSON.parse(read('package.json')).version
  const key=createHash('sha256').update(version).update(template).update(manifest).update(read('pack.mjs')).digest('hex')
  const folder=resolve(cacheRoot(),'loong-model',key)
  const page=join(folder,'index.html')
  if(existsSync(page))return page

  const {files}=JSON.parse(manifest)
  function checked(name){
    if(!Object.hasOwn(files,name))throw Error('缺少模型记录 '+name)
    const data=read(name)
    if(sha(data)!==files[name])throw Error('文件与模型清单不一致，请重新解压模型包。'+name)
    return data
  }
  const records=['','units/'].flatMap(prefix=>
    JSON.parse(checked(prefix+'catalog.json')).map(m=>({id:m.id,file:prefix+m.file})))
  const html=fillViewer(template,records,checked)

  // Atomic replacement keeps simultaneous opens from reading partial HTML.
  const temp=join(folder,randomUUID()+'.tmp')
  try{
    mkdirSync(folder,{recursive:true,mode:0o700})
    writeFileSync(temp,html,{flag:'wx',mode:0o600})
    renameSync(temp,page)
    return page
  }catch{
    try{rmSync(temp,{force:true})}catch{}
    if(existsSync(page))return page
    const fallback=join(mkdtempSync(join(tmpdir(),'loong-model-')),'index.html')
    writeFileSync(fallback,html,{mode:0o600})
    return fallback
  }
}
