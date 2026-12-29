// Typeset the actual 3D frame. Keep the visible model identifier useful even
// if a messaging app recompresses the PNG and drops its configuration.
const $ = id => document.getElementById(id)
const blue = '#073bb9', ink = '#12171c'
const sans = '"Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif'
const mono = 'Menlo, Consolas, monospace'
const repository = 'Wangtielong/loong-model'
// GitHub Brand Toolkit · GitHub_Invertocat_Black.svg (98 × 96), GitHub, Inc.
// Keep the original outline inline so sharing works from an offline file.
const invertocat = 'M41.4395 69.3848C28.8066 67.8535 19.9062 58.7617 19.9062 46.9902C19.9062 42.2051 21.6289 37.0371 24.5 33.5918C23.2559 30.4336 23.4473 23.7344 24.8828 20.959C28.7109 20.4805 33.8789 22.4902 36.9414 25.2656C40.5781 24.1172 44.4062 23.543 49.0957 23.543C53.7852 23.543 57.6133 24.1172 61.0586 25.1699C64.0254 22.4902 69.2891 20.4805 73.1172 20.959C74.457 23.543 74.6484 30.2422 73.4043 33.4961C76.4668 37.1328 78.0937 42.0137 78.0937 46.9902C78.0937 58.7617 69.1934 67.6621 56.3691 69.2891C59.623 71.3945 61.8242 75.9883 61.8242 81.252L61.8242 91.2051C61.8242 94.0762 64.2168 95.7031 67.0879 94.5547C84.4102 87.9512 98 70.6289 98 49.1914C98 22.1074 75.9883 6.69539e-07 48.9043 4.309e-07C21.8203 1.92261e-07 -1.9479e-07 22.1074 -4.3343e-07 49.1914C-6.20631e-07 70.4375 13.4941 88.0469 31.6777 94.6504C34.2617 95.6074 36.75 93.8848 36.75 91.3008L36.75 83.6445C35.4102 84.2188 33.6875 84.6016 32.1562 84.6016C25.8398 84.6016 22.1074 81.1563 19.4277 74.7441C18.375 72.1602 17.2266 70.6289 15.0254 70.3418C13.877 70.2461 13.4941 69.7676 13.4941 69.1934C13.4941 68.0449 15.4082 67.1836 17.3223 67.1836C20.0977 67.1836 22.4902 68.9063 24.9785 72.4473C26.8926 75.2227 28.9023 76.4668 31.2949 76.4668C33.6875 76.4668 35.2187 75.6055 37.4199 73.4043C39.0469 71.7773 40.291 70.3418 41.4395 69.3848Z'

function poster(frame, name, meta) {
  const canvas = document.createElement('canvas')
  const W = canvas.width = 1440
  const H = canvas.height = 1560
  const c = canvas.getContext('2d')
  const text = (label,x,y,weight,px,color,max=1320,font=sans,right=false) => {
    c.fillStyle=color
    c.textAlign=right?'right':'left'
    c.font=weight+' '+px+'px '+font
    const scale=Math.min(1,max/c.measureText(label).width)
    if(scale<1)c.font=weight+' '+Math.floor(px*scale)+'px '+font
    c.fillText(label,x,y)
  }
  const rule=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  c.fillStyle='#fafaf8'
  c.fillRect(0,0,W,H)
  const scale=Math.max(W/frame.width,1120/frame.height)
  c.drawImage(frame,(frame.width-W/scale)/2,(frame.height-1120/scale)/2,W/scale,1120/scale,0,0,W,1120)
  if(meta){
    text('loong-model',58,87,700,51,ink)
    text('WANGTIELONG',1382,82,500,26,ink,450,mono,true)
    const dims=meta.dimensions
    const size=[dims.width,dims.depth,dims.height].map(n=>Math.round(n*1000)).join(' × ')+' mm'
    text(name,56,1254,600,77,ink,820)
    text(size,1384,1250,500,35,ink,470,mono,true)
    const line=meta.ref||meta.modules.map(m=>m.id).join('  +  ')
    if(meta.ref)text(line,56,1356,600,52,blue,1320,mono)
    else{
      const ids=meta.modules.map(m=>m.id)
      for(let i=0;i<ids.length;i+=6)text(ids.slice(i,i+6).join(' + '),56,1330+(i/6)*44,500,35,blue,1320,mono)
    }
  }else{
    text('loong-model',54,1260,700,123,blue)
    text('住宅交互白模库',58,1361,600,60,ink)
    text('438 个模型   /   1,084 项交互',1384,1356,500,40,ink,680,sans,true)
  }
  rule(58,1426,1324,2,'#c2c8ce')
  rule(58,1425,94,5,blue)
  text('将这张图片发给你的 Agent',58,1507,600,40,blue,590)
  text(repository,1382,1505,600,39,ink,660,sans,true)
  const left=1382-c.measureText(repository).width
  c.save()
  c.translate(Math.round(left)-16-49,1468)
  c.scale(.5,.5)
  c.fillStyle='#000'
  c.fill(new Path2D(invertocat))
  c.restore()
  return canvas
}

// A standards-compliant, uncompressed iTXt chunk before IEND. Only the
// current model recipe is serialized. No browser storage or machine paths.
export function withRecipe(png,metadata) {
  const enc=new TextEncoder()
  const json=JSON.stringify({schema:'loong-model/v1',ref:metadata.ref,metadata})
  const payload=enc.encode('iTXtloong-model\0\0\0\0\0'+json)
  const block=new Uint8Array(payload.length+8)
  const header=new DataView(block.buffer)
  header.setUint32(0,payload.length-4)
  block.set(payload,4)
  let crc=0xffffffff
  for(const byte of payload){
    crc^=byte
    for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
  }
  header.setUint32(4+payload.length,crc^0xffffffff)
  return new Blob([png.slice(0,-12),block,png.slice(-12)],{type:'image/png'})
}

export async function copyValue(value,tell) {
  try{
    await navigator.clipboard.writeText(value)
  }catch{
    const field=document.createElement('textarea')
    field.value=value;field.readOnly=true
    field.style.cssText='position:fixed;left:-200vw;top:0'
    document.body.append(field)
    field.select()
    let copied=false
    try{copied=document.execCommand('copy')}catch{}finally{field.remove()}
    if(!copied){window.prompt('请复制以下内容',value);return}
  }
  tell(value.startsWith('loong-model:')?'已复制模型 ID':'已复制组合配置')
}

export async function shareCard({capture,name,metadata,save,tell}) {
  const dialog=$('shareDialog'),image=$('poster'),copy=$('copyImage'),status=$('shareMessage')
  if(dialog.open)return
  dialog.showModal()
  image.hidden=true;status.hidden=false;status.textContent='正在生成图片…'
  copy.hidden=!navigator.clipboard?.write||!window.ClipboardItem
  copy.disabled=$('saveImage').disabled=true
  const session=Symbol()
  dialog.session=session
  try{
    await new Promise(resolve=>requestAnimationFrame(resolve))
    if(!dialog.open||dialog.session!==session)return
    const canvas=poster(capture(),name,metadata)
    const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    if(!png)throw Error('无法生成图片')
    if(!dialog.open||dialog.session!==session)return
    const blob=metadata?withRecipe(png,metadata):png
    const url=URL.createObjectURL(blob)
    image.src=url;image.hidden=false
    status.hidden=true
    copy.disabled=$('saveImage').disabled=false
    $('saveImage').onclick=()=>save('loong-model'+(metadata?'-'+metadata.id:'')+'.png',blob)
    copy.onclick=async()=>{
      status.hidden=false
      try{
        await navigator.clipboard.write([new ClipboardItem({'image/png':blob})])
        status.textContent='已复制图片'
      }catch{status.textContent='当前浏览器不支持复制，请保存图片'}
    }
    dialog.addEventListener('close',()=>{
      URL.revokeObjectURL(url)
      if(dialog.session!==session)return
      image.removeAttribute('src')
      copy.onclick=$('saveImage').onclick=null
    },{once:true})
  }catch(err){
    if(dialog.session===session){dialog.close();tell('分享图片失败 · '+err.message)}
  }
}
