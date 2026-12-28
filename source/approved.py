"""Original white seating studies. Run with Blender 5.x in background mode.
Blender +Z up, front -Y. GLB +Y up, front +Z. One unit = one metre.
"""
import bpy, bmesh, math, sys, os, json
from pathlib import Path
from math import sin,cos,sqrt,exp,pi,radians,atan2
from mathutils import Vector, Euler
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def mat(name,c,rough):
    m=bpy.data.materials.new(name);m.use_nodes=True
    s=m.node_tree.nodes.get('Principled BSDF')
    s.inputs['Base Color'].default_value=(*c,1)
    s.inputs['Roughness'].default_value=rough
    return m
linen=mat('Chalk linen',(.805,.79,.757),.91)
trim=mat('Porcelain',(.72,.709,.69),.39)
light=mat('Ivory boucle',(.85,.837,.80),.95)
base=mat('Warm plaster',(.624,.62,.599),.59)
V=[];F=[];M=[]
def piece(verts,faces,m=linen):
    off=len(V);V.extend(verts)
    F.extend([tuple(off+i for i in f) for f in faces]);M.extend([m]*len(faces))
def loft(rings,m=linen,loop=False):
    n=len(rings[0]);l=len(rings)
    faces=[(i*n+j,i*n+(j+1)%n,((i+1)%l)*n+(j+1)%n,((i+1)%l)*n+j) for i in range(l if loop else l-1) for j in range(n)]
    if not loop: faces.extend([tuple(reversed(range(n))),tuple(range(n*(l-1),n*l))])
    piece(sum(rings,[]),faces,m)
def transform(center,ang):
    r=Euler(tuple(map(radians,ang))).to_matrix();c=Vector(center)
    return lambda x,y,z: tuple(c+r@Vector((x,y,z)))
def welt(pts,rad=.0028,m=light,n=5):
    p=list(map(Vector,pts));rings=[]
    for i,v in enumerate(p):
        t=(p[(i+1)%len(p)]-p[i-1]).normalized()
        a=t.cross(Vector((0,0,1))).normalized();b=t.cross(a)
        rings.append([tuple(v+rad*(a*cos(2*pi*j/n)+b*sin(2*pi*j/n))) for j in range(n)])
    loft(rings,m,True)
def pad(c,d,r,ang=(0,0,0),m=linen,puff=0,seg=(8,5,1),edge=3,pipe=False,warp=None,soft=0):
    # Sample a filleted cuboid with extra loops at its edges. Share patch vertices.
    tr=transform(c,ang);half=[q/2 for q in d];a,b,h=half
    r=min(r,min(half)*.999)
    def coords(s,n):
        start=[-s+r-r*math.tan(pi/4*(1-j/edge)) for j in range(edge)]
        return start+[(s-r)*(2*j/n-1) for j in range(n+1)]+[-q for q in start[::-1]]
    ticks=[coords(s,n) for s,n in zip(half,seg)]
    def at(x,y,z):
        core=[max(r-s,min(s-r,v)) for v,s in zip((x,y,z),half)]
        dx,dy,dz=(Vector((x,y,z))-Vector(core)).normalized()
        x,y,z=core[0]+dx*r,core[1]+dy*r,core[2]+dz*r
        u,v,w=x/a,y/b,z/h
        z+=puff*(1-u*u)*(1-v*v)*w
        if soft:
            x+=soft*u*(1-v*v)*(1-w*w)
            y+=soft*v*(1-u*u)*(1-w*w)
        if warp:x,y,z=warp(x,y,z,u,v,w)
        return tr(x,y,z)
    vert=[];ids={};faces=[]
    def idx(q):
        k=tuple(q)
        if k not in ids:
            ids[k]=len(vert);vert.append(at(*[ticks[i][j] for i,j in enumerate(q)]))
        return ids[k]
    for k in range(3):
        i,j=(k+1)%3,(k+2)%3
        for end in (0,len(ticks[k])-1):
            for p in range(len(ticks[i])-1):
                for q in range(len(ticks[j])-1):
                    f=[]
                    for s,t in [(0,0),(1,0),(1,1),(0,1)]:
                        pt=[0]*3;pt[k]=end;pt[i]=p+s;pt[j]=q+t
                        f.append(idx(pt))
                    faces.append(f if end else f[::-1])
    piece(vert,faces,m)
    if pipe:
        x,y=ticks[:2];z=h-r*.22
        line=[(u,-b) for u in x[:-1]]+[(a,v) for v in y[:-1]]+[(u,b) for u in x[:0:-1]]+[(-a,v) for v in y[:0:-1]]
        welt([at(u,v,z) for u,v in line],.003)
def cover(w,top,drop):
    # A folded duvet. Three sides turn downward, the fourth stops at the pillow line.
    rings=[]
    def ring(offset,z,back,sz):
        a=w*.5+offset
        front=-1-offset
        r=.071+offset*.61
        R=[]
        for q,(x,y) in enumerate(((a-r,back-r),(-a+r,back-r),(-a+r,front+r),(a-r,front+r))):
            for j in range(10):
                t=(q+j/9)*pi/2
                R.append((x+r*cos(t),y+r*sin(t),top+z+sz*(.5+.5*sin(t))))
        rings.append(R)
    # Underside lies against mattress, open edges roll into a small hem.
    ring(-.032,-.008,.391,0)
    ring(-.003,-.024,.394,0)
    for s,h in [(.005,.049),(.009,drop-.01),(.014,drop),(.03,drop+.005),(.044,drop),(.049,drop-.012)]:
        ring(s,-h,.395,min(.026,h*.18))
    ring(.051,-.032,.397,.003)
    ring(.049,-.01,.399,.004)
    ring(.044,.013,.401,.003)
    ring(.031,.037,.404,.002)
    ring(.011,.054,.403,0)
    ring(-.018,.066,.398,0)
    ring(-.053,.071,.386,0)
    ring(-.079,.072,.375,0)
    loft(rings,linen)

def pillow(x,y,z,angle,w):
    def shape(x,y,z,u,v,t):
        return x*(1-.029*(1-v*v)),y*(1-.055*(1-u*u)),z+.009*(1-u*u)*(1-v*v)
    pad((x,y,z),(w,.443,.112),.054,ang=(angle,0,0),m=light,puff=.036,seg=(18,12,1),edge=5,soft=.004,warp=shape)
def legs(w):
    for sx in [-1,1]:
        for sy in [-1,1]:
            rings=[]
            for z,r in [(0,.013),(.005,.015),(.14,.024),(.153,.028)]:
                t=1-z/.153
                rings.append([(sx*(w/2-.052+.035*t)+r*cos(k*pi/10),sy*(.895+.042*t)+r*sin(k*pi/10),z) for k in range(20)])
            loft(rings,trim)
def bed(w):
    legs(w)
    # Continuous A rail with a deeper rear crossbar to support both inclined headrests.
    pad((0,.061,.166),(w+.071,2.192,.053),.014,m=trim,seg=(1,1,1))
    pad((0,.068,.245),(w+.121,2.257,.123),.035,seg=(4,4,1))
    pad((0,1.18,.529),(w+.118,.105,.594),.023,seg=(4,1,2))
    for side in (-1,1):
        pad((side*(w+.095)/4,1.069,.682),((w+.095)/2-.009,.775,.18),.068,ang=(79,0,0),seg=(12,6,1),puff=.017,edge=4)
    top=.553
    pad((0,0,top-.129),(w,2,.258),.05,seg=(8,8,1))
    cover(w,top,.178)
    pad((0,.285,top+.082),(w+.022,.218,.043),.019,seg=(12,4,1),puff=.008)
    for side in (-1,1):pillow(side*w*.238,.675,top+.077,7,min(w*.424,.79))
def export(key):
    mesh=bpy.data.meshes.new(key)
    mesh.from_pydata(V,[],F);mesh.update()
    for m in (linen,light,trim,base):mesh.materials.append(m)
    for p,m in zip(mesh.polygons,M):p.material_index=list(mesh.materials).index(m)
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges)
    bm.to_mesh(mesh);bm.free()
    for p in mesh.polygons:p.use_smooth=True
    ob=bpy.data.objects.new(key,mesh)
    sc.collection.objects.link(ob)
    x,y,z=zip(*V)
    shift=Vector(((max(x)+min(x))/2,(max(y)+min(y))/2,min(z)))
    scale=1
    for v in mesh.vertices:v.co=(v.co-shift)*scale
    mesh.update();bpy.context.view_layer.update()
    path=root/'models'/f'{key}.glb'

    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True,export_animations=False,export_texcoords=False,export_cameras=False,export_lights=False,export_skins=False)
    bpy.data.objects.remove(ob,do_unlink=True)
    bpy.data.meshes.remove(mesh)

catalog=[]
for mm in (1500,1800,2000):
    key=f'bed-{mm}'
    V.clear();F.clear();M.clear()
    bed(mm/1000)
    export(key)
    path=root/'models'/f'{key}.glb'
    data=path.read_bytes()
    doc=json.loads(data[20:20+int.from_bytes(data[12:16],'little')])
    prim=doc['meshes'][0]['primitives']
    positions=[doc['accessors'][p['attributes']['POSITION']] for p in prim]
    w,h,d=[round(max(a['max'][i] for a in positions)-min(a['min'][i] for a in positions),5) for i in range(3)]
    tri=sum(doc['accessors'][p['indices']]['count']//3 for p in prim)
    meta=dict(id=key,unit='m',file='../models/'+path.name,dimensions=dict(width=w,depth=d,height=h),mattress=[mm/1000,2],up='+Y',front='+Z',anchor='floor-center',scalePolicy='fixed',allowedScaleAxes=[],collision=dict(type='box',center=[0,h/2,0],size=[w,h,d]),cadMapping=['bed','double-bed'],triangles=tri,bytes=len(data),source='Original geometry, generators/build.py')
    pass
    catalog.append(dict(meta,file='models/'+path.name))
    print(meta)
(root/'source'/'approved.json').write_text(json.dumps(catalog,indent=2))
