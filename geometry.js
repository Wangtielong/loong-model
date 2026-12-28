import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {articulate} from './kinematics.js'

// Construction dimensions in mm. The resulting object is in metres, Y up, front +Z.
// Left and right refer to a person facing the cabinet.
const profiles = {
  wardrobe:  { toe: 78, inset: 54, cap: 18, shelf: 382, split: 2270, top: 445, sill: 845, void: 515, drawer: 217 },
  sideboard: { toe: 65, inset: 65, cap: 25, shelf: 313, split: 2110, top: 395, sill: 855, void: 530, drawer: 219 },
  bookcase:  { toe: 45, inset: 30, cap: 18, shelf: 323, split: 2160, top: 370, sill: 720, void: 435, drawer: 213 },
  entry:     { toe: 96, inset: 85, cap: 18, shelf: 222, split: 2220, top: 405, sill: 855, void: 625, drawer: 176 },
  tv:        { toe: 77, inset: 95, cap: 21, shelf: 229, split: 2090, top: 395, sill: 455, void: 715, drawer: 238 }
}
const sectionTypes = new Set(['door', 'open', 'drawers', 'niche'])
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
const T = 18, REVEAL = 3, BACK = 9

// A front, two sides, a back and a floor form an actual open drawer. Bounds
// exclude the front panel, runner clearance and any fixtures above the drawer.
export function drawerBody(board,x0,x1,y0,y1,z0,z1) {
  const t=Math.min(12,(x1-x0)*.1,(y1-y0)*.24,(z1-z0)*.1)
  board('Drawer floor',x0,x1,y0,y0+t,z0,z1)
  for(const x of [x0,x1-t])board('Drawer side',x,x+t,y0+t,y1,z0,z1)
  board('Drawer back',x0+t,x1-t,y0+t,y1,z0,z0+t)
}

/** Create a complete cabinet without external files or scene dependencies. */
export function buildCabinet({type, width, height, depth, bays}) {
  const p = profiles[type]
  if (!p || !Array.isArray(bays) || !bays.length || bays.some(b => !sectionTypes.has(b))) {
    throw new TypeError('Unknown cabinet type or invalid bays')
  }
  if (![width, height, depth].every(Number.isFinite) || height < 250 || depth < 100 || width/bays.length < 100) {
    throw new RangeError('Invalid cabinet dimensions in millimetres')
  }
  const root = new THREE.Group()
  root.name = type
  root.userData = { type, width, height, depth, bays: [...bays] }
  const plaster = new THREE.MeshStandardMaterial({ color: 0xf0efeb, roughness: .89, metalness: 0 })
  plaster.name = 'Plaster'
  // Cache only within this cabinet so disposing it cannot affect other instances.
  const shapes = new Map()
  function panel(name, x0, x1, y0, y1, z0, z1, bay, bevel = 1.25) {
    const size = [x1-x0, y1-y0, z1-z0].map(d => d / 1000)
    const id = [bevel, ...size.map(d => d.toFixed(8))].join('/')
    let shape = shapes.get(id)
    if (!shape) {
      shape = new RoundedBoxGeometry(...size, 2, bevel / 1000)
      shape.clearGroups()
      shape.deleteAttribute('uv')
      shapes.set(id, shape)
    }
    const mesh = new THREE.Mesh(shape, plaster)
    mesh.name = bay === undefined ? name : 'Bay ' + (bay + 1) + ' ' + name
    if (bay !== undefined) mesh.userData.bay = bay
    mesh.position.set((x0+x1)/2000, (y0+y1)/2000, (z0+z1)/2000)
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
  }

  const L = -width/2, R = width/2, F = depth/2, B = -F
  const toe = Math.min(p.toe, Math.round(height * .144))
  const recess = Math.min(p.inset, depth * .33)
  const inset = Math.min(recess * .85, width * .095)
  const base = toe + T, top = height - p.cap
  const rear = B + BACK
  const front = F - T - 2  // 2 mm air between the frame and the fronts.
  const pitch = width / bays.length
  panel('Plinth', L+inset,R-inset,0,toe,B+recess*.42,F-recess,undefined,2)
  panel('Bottom', L,R,toe,base,B,F-3)
  panel('Top', L,R,top,height,B,F,undefined,type === 'sideboard' ? 2.5 : 1.5)
  panel('Left side', L,L+T,base,top,B,front)
  panel('Right side', R-T,R,base,top,B,front)
  for (let i=1; i<bays.length; ++i) {
    const x = L + i*pitch
    panel('Divider '+i, x-T/2,x+T/2,base,top,B,front)
  }

  // The same overhead datum is shared by neighbouring door and drawer bays.
  const upper = height >= p.split ? top - clamp(height * .18, p.top-65, p.top+45) : top
  bays.forEach((layout, i) => {
    const x = L + i*pitch
    const left = x + (i === 0 ? T : T/2)
    const right = x + pitch - (i === bays.length-1 ? T : T/2)
    panel('Back',left,right,base,top,B,rear,i,.65)
    const shelf = y => panel('Shelf',left,right,y-T/2,y+T/2,rear,front-4,i)
    const face = (name, y0, y1,drawer=false) => {
      const start=root.children.length
      const a=x+REVEAL/2,b=x+pitch-REVEAL/2
      panel(name,a,b,y0+REVEAL/2,y1-REVEAL/2,F-T,F,i,1.4)
      if(drawer){
        const pad=Math.min(17,(y1-y0)*.2)
        drawerBody((...bounds)=>panel(...bounds,i,.9),left+5,right-5,y0+pad,y0+(y1-y0)*.78,rear+T,F-T)
        articulate(root.children.slice(start),{kind:'drawer',label:'抽屉',delta:[0,0,(F-T-rear-T)*.00085]})
      }else{
        const rightHinge=i>=bays.length/2
        const label=name==='Upper door'?'上柜门':name==='Lower door'?'下柜门':'柜门'
        articulate(root.children.slice(start),{kind:'hinge',label,pivot:[(rightHinge?b:a)/1000,0,F/1000],axis:'y',angle:rightHinge?90:-90})
      }
    }
    const drawers = (y0,y1,n) => {
      const step = (y1-y0)/n
      for (let j=0; j<n; ++j) face('Drawer '+(j+1),y0+j*step,y0+(j+1)*step,true)
    }
    const capped = () => {
      if (upper < top) {
        shelf(upper)
        face('Upper door',upper,top)
      }
    }
    if (layout === 'open') {
      const n = Math.max(1, Math.round((top-base+T)/p.shelf))
      const pitchY = (top-base+T)/n
      for (let j=1; j<n; ++j) shelf(base-T/2+j*pitchY)
    } else if (layout === 'door') {
      face('Door',base,upper)
      capped()
    } else if (layout === 'drawers') {
      const room = upper-base
      if (room <= 960) {
        drawers(base,upper,clamp(Math.round(room/p.drawer),1,4))
      } else {
        const ledge = base + Math.min(room*.52, p.drawer*3)
        drawers(base,ledge,3)
        shelf(ledge)
        face('Door',ledge,upper)
      }
      capped()
    } else {
      // Low consoles have a media slot above a drawer; tall cabinets have
      // a working niche with a lower storage door and wall cabinet above it.
      const room = top-base
      const low = room < 885
      const bottom = low
        ? base + room*(type === 'tv' ? .51 : .61)
        : clamp(p.sill,base+room*.26,base+room*.49)
      const ceiling = low ? top : Math.min(bottom+p.void,top-Math.max(180,room*.18))
      if (low || type === 'tv' || type === 'sideboard') {
        drawers(base,bottom,clamp(Math.round((bottom-base)/p.drawer),1,3))
      } else {
        face('Lower door',base,bottom)
      }
      shelf(bottom)
      if (!low) {
        shelf(ceiling)
        if (upper < top && upper-ceiling > 280) {
          face('Door',ceiling,upper)
          capped()
        } else face('Upper door',ceiling,top)
      }
    }
  })
  root.updateMatrixWorld(true)
  return root
}
