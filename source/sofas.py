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
def cushion(c,width,height,angle,seed=0,thick=.157):
    # Pinched tips, asymmetric tension folds and a sewn perimeter.
    tr=transform(c,angle)
    def p(u,v,t):
        s=(1-u*u)*(1-v*v)
        x=u*width/2*(1-.087*(1-v*v))
        y=v*height/2*(1-.091*(1-u*u))
        folds=0
        for j,k in enumerate([-.66,-.25,.3,.63]):
            f=u-k+.12*sin(seed+j+3*v)*(1-abs(v))
            g=v-k-.2*cos(seed+j+2*u)*(1-abs(u))
            folds+=exp(-190*f*f)*abs(v)**4*(.6+.4*sin(5*j+seed+v))+exp(-152*g*g)*abs(u)**4*(.6+.4*cos(j+seed+u))
        z=(thick*.5*max(s,0)**.39*(1-.28*folds)+.003)*t+.009*sin(4*u+seed)*v*v+.008*u*v
        return tr(x,y,z)
    n=22;values=[-cos(pi*i/n) for i in range(n+1)]
    rings=[];vs=[];fs=[]
    for t in [1,-1]:
        offset=len(vs)
        vs.extend(p(u,v,t) for v in values for u in values)
        for i in range(n):
            for j in range(n):
                k=offset+i*(n+1)+j
                f=(k,k+1,k+n+2,k+n+1);fs.append(f if t==1 else f[::-1])
    rim=list(range(n))+[n+i*(n+1) for i in range(n)]+[offset-1-i for i in range(n)]+[(n-i)*(n+1) for i in range(n)]
    for i,j in zip(rim,rim[1:]+rim[:1]):fs.append((j,i,i+offset,j+offset))
    piece(vs,fs,light)
    welt([p(values[k%(n+1)],values[k//(n+1)],0) for k in rim],.0036)
def C():
    # Kidney-shaped deck, rolled under at the toe. The offset back follows its outer edge.
    def power(x,k):return math.copysign(abs(x)**k,x)
    def deck(t):
        x=1.4*power(cos(t),.79)
        y=(.53+.061*cos(t))*power(sin(t),.84)+.129-.315*(x/1.4)**2-.044*x
        return Vector((x,y,0))
    def inset(t):
        d=(deck(t+.0001)-deck(t-.0001)).normalized()
        return Vector((-d.y,d.x,0))
    def deckloop(s,z):
        pts=[]
        for k in range(112):
            t=2*pi*k/112
            v=deck(t)
            v.x*=1-s/1.4
            v.y-=s*(power(sin(t),.84)-.27*cos(t)**2)
            pts.append((v.x,v.y,z))
        return pts
    loft([deckloop(s,z) for s,z in [(.154,0),(.146,.006),(.142,.015),(.14,.087),(.151,.091)]],base)
    rings=[deckloop(s,z) for s,z in [(.172,.069),(.125,.071),(.087,.078),(.053,.099),(.026,.129),(.012,.163),(.004,.21),(0,.279),(.004,.323),(.015,.359),(.033,.382),(.06,.401),(.101,.414),(.145,.42),(.189,.424)]]
    for f in [.85,.6,.35,.12]:
        rings.append([(x*f,y*f+.1*(1-f),.43-.006*f*f) for x,y,z in rings[14]])
    loft(rings)
    # Variable height back tapers into a low arm. Round endcaps follow the tangents.
    start=.896;end=3.525
    def rail(t):
        t=(t-start)/(end-start)
        if t<.5:
            pts=[(.896,.268),(.62,.424),(.238,.529),(-.203,.511)]
        else:
            pts=[(-.203,.511),(-.644,.493),(-1.243,.307),(-1.208,-.133)]
        u=2*t if t<.5 else 2*t-1
        return sum((Vector((x,y,0))*q for (x,y),q in zip(pts,[(1-u)**3,3*u*(1-u)**2,3*u*u*(1-u),u**3])),Vector((0,0,0)))
    def section(t,cap=0,direction=0):
        k=(t-start)/(end-start)
        mid=rail(t); tangent=(rail(t+.0002)-rail(t-.0002)).normalized()
        inward=Vector((-tangent.y,tangent.x,0))
        high=.625+.253*exp(-((k-.382)/.323)**2)+.041*sin(2.2*pi*k)
        low=.341
        r=.154+.019*sin(pi*k)
        shift=tangent*(r*direction*sin(cap))
        ring=[]
        for i in range(40):
            a=i*2*pi/40;z=power(sin(a),.79)*cos(cap)
            v=mid+shift+inward*(r*power(cos(a),.9)*cos(cap)-.021*z)
            ring.append((v.x,v.y,(high+low)*.5+z*(high-low)*.5))
        return ring
    caps=[pi*j/20 for j in range(1,10)]
    loft([section(start,a,-1) for a in caps[::-1]]+[section(start+(end-start)*i/90) for i in range(91)]+[section(end,a,1) for a in caps])
    cushion((-.772,-.014,.594),.451,.425,(56,-12,24),4,.177)
    cushion((-.478,-.048,.532),.421,.287,(54,-5,12),2,.158)
    # A round, deep-buttoned pillow
    tr=transform((.388,.165,.606),(67,0,-13))
    rings=[]
    for j in range(-13,14):
        a=pi*j/27;r=.221*cos(a);z=.096*sin(a)*(1-.7*exp(-r*r/.0027))
        rings.append([tr(r*cos(i*pi/28),r*sin(i*pi/28),z) for i in range(56)])
    loft(rings,light)
    welt([tr(.221*cos(i*pi/36),.221*sin(i*pi/36),0) for i in range(72)])
def A():
    for side in (-1,1):
        for y in (-.409,.409):leg(side*1.259,y)
    pad((0,0,.166),(2.733,.954,.045),.014,m=trim,seg=(1,1,1))
    pad((0,0,.232),(2.785,.992,.107),.036,seg=(2,2,1))
    pad((0,.418,.459),(2.774,.158,.435),.061,seg=(4,1,2),soft=.004)
    for side in (-1,1):
        pad((side*1.31,-.075,.423),(.18,.85,.39),.053,seg=(2,5,3),soft=.003,pipe=True)
        pad((side*.609,-.078,.359),(1.214,.853,.169),.056,seg=(12,8,1),puff=.016,pipe=True,soft=.006)
        def dent(x,y,z,u,v,w):
            z-=w*.006*exp(-((u-.49*side)**2)*13)*(1-v*v)
            return x,y,z
        pad((side*.603,.265,.591),(1.193,.477,.189),.084,ang=(76,0,0),puff=.035,seg=(14,8,1),edge=4,pipe=True,warp=dent,soft=.012)
    cushion((-.978,-.004,.621),.462,.433,(67,-9,22),1)
    cushion((.979,-.009,.61),.454,.41,(62,13,-24),6)
    cushion((.693,-.076,.545),.47,.273,(52,-5,-9),3,.146)

def leg(x,y,dx=None,dy=None):
    if dx is None:dx=.029*x
    if dy is None:dy=.078*y
    loft([[(x+dx*(1-z/.164)+r*cos(i*pi/8),y+dy*(1-z/.164)+r*sin(i*pi/8),z) for i in range(16)] for z,r in [(0,.009),(.003,.012),(.144,.019),(.159,.023),(.165,.022)]],trim)

def seat(x,y,width,depth=.853,turn=0):
    pad((x,y,.359),(width,depth,.169),.056,ang=(0,0,turn),seg=(10,9 if depth<1 else 16,1),puff=.016,pipe=True,soft=.006)
def back(x,y,width,turn=0):
    def dent(x,y,z,u,v,w):
        return x,y,z-w*.006*exp(-((abs(u)-.49)**2)*13)*(1-v*v)
    pad((x,y,.591),(width,.477,.189),.084,ang=(76,0,turn),puff=.035,seg=(12,8,1),edge=4,pipe=True,warp=dent,soft=.012)
def arm(x,y,turn=0):
    pad((x,y,.423),(.18,.85,.39),.053,ang=(0,0,turn),seg=(2,5,3),soft=.003,pipe=True)
def rail(x,y,w,d):
    pad((x,y,.166),(w-.067,d-.046,.045),.014,m=trim,seg=(1,1,1))
    pad((x,y,.232),(w-.015,d-.008,.107),.036,seg=(2,2,1))
def panel(x,y,width,turn=0):
    pad((x,y,.459),(width,.158,.435),.061,ang=(0,0,turn),seg=(4,1,2),soft=.004)
def family(kind,count,w):
    half=w/2
    chaise=kind=='chaise'
    corner=kind=='corner'
    rail(0,0,w,1)
    for dx in (-1,1):
        for dy in (-1,1):
            leg(dx*(half-.141),dy*.409,dx*.036,dy*.032)
    for dy in (-1,1):
        leg(0,dy*.32,0,dy*.012)
    panel(0,.418,w-.026)
    arm(-half+.09,-.075)
    if not corner:arm(half-.09,-.075)
    end=half-(1.006 if corner else .182)
    pitch=(end+half-.182)/(count-1 if corner else count)
    for i in range(count-1 if corner else count):
        x=-half+.182+(i+.5)*pitch
        if chaise and i==count-1:
            seat(x,-.501,pitch-.006,1.699)
        else:seat(x,-.078,pitch-.006)
        back(x,.265,pitch-.022)
    if chaise:
        ext=.846
        # A single long cushion continues past the arm and rests on its own frame.
        wing=pitch
        centre=half-.182-wing/2
        rail(centre,-.5-ext/2,wing,ext)
        for direction in (-1,1):
            leg(centre+direction*(wing/2-.118),-1.234,.024*direction,-.032)
    if corner:
        ext=1.758
        wing=1.006
        rail(half-wing/2,-.5-ext/2,wing,ext)
        for x in (half-wing+.116,half-.141):leg(x,-.5-ext+.129,.025 if x>half-.45 else -.025,-.032)
        panel(half-.082,(-.5-ext+.339)/2,.5+ext+.339-.02,-90)
        seat(half-.58,-.078,.843)
        back(half-.675,.265,.636)
        # Along the return, local +Y (the back) points to world +X.
        length=(ext-.184)/2
        for i in range(2):
            y=-.503-(i+.5)*length
            seat(half-.58,y,length-.007,.853,-90)
            back(half-.265,y,length-.019,-90)
        back(half-.265,-.17,.644,-90)
        arm(half-.58,-.5-ext+.09,-90)
    cushion((-half+.422,-.004,.621),.462,.433,(67,-9,22),1)
    if corner:
        cushion((half-.49,-1.835,.605),.438,.41,(64,9,-64),6)
        cushion((half-.552,-.085,.56),.45,.304,(55,0,-40),3,.146)
    else:
        cushion((half-.421,-.009,.61),.454,.41,(62,13,-24),6)
        cushion((half-.707,-.076,.545),.47,.273,(52,-5,-9),3,.146)
    return wing if chaise or corner else 0

def export(key):
    label='Sofa C' if key=='sculptural' else key
    mesh=bpy.data.meshes.new(label)
    mesh.from_pydata(V,[],F);mesh.update()
    for m in (linen,light,trim,base):mesh.materials.append(m)
    for p,m in zip(mesh.polygons,M):p.material_index=list(mesh.materials).index(m)
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges)
    bm.to_mesh(mesh);bm.free()
    for p in mesh.polygons:p.use_smooth=True
    ob=bpy.data.objects.new(label,mesh)
    sc.collection.objects.link(ob)
    x,y,z=zip(*V)
    shift=Vector(((max(x)+min(x))/2,(max(y)+min(y))/2,min(z)))
    scale=2.8/(max(x)-min(x)) if key in ('sofa-double','sculptural') else 1
    for v in mesh.vertices:v.co=(v.co-shift)*scale
    mesh.update();bpy.context.view_layer.update()
    path=root/'models'/f'{key}.glb'
    if key not in ('sofa-double','sculptural') or not path.exists():
        bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True,export_animations=False,export_texcoords=False,export_cameras=False,export_lights=False,export_skins=False)
        if key!='sculptural':
            # Keep the original foot mesh and envelope for each size.
            from runpy import run_path
            make_sofa=run_path(str(root/'source/sofa_quiet.py'))['make_sofa']
            body,_=make_sofa(path.read_bytes(),key)
            path.write_bytes(body)
    bpy.data.objects.remove(ob,do_unlink=True)
    bpy.data.meshes.remove(mesh)

configs=[
    ('double','双人位','straight',2,2.8),('triple','三人位','straight',3,3.18),('four','四人位','straight',4,3.88),
    ('chaise-left','左贵妃','chaise',3,3.18),('chaise-right','右贵妃','chaise',3,3.18),
    ('corner-left','左转角','corner',5,3.36),('corner-right','右转角','corner',5,3.36),
    ('sculptural','异形沙发','freeform',None,2.8)]
catalog=[]
for key,title,kind,count,w in configs:
    V.clear();F.clear();M.clear()
    wing=0
    if key=='double':A()
    elif key=='sculptural':C()
    else:wing=family(kind,3 if kind=='corner' else count,w)
    if key.endswith('left'):V[:]=[(-x,y,z) for x,y,z in V]
    asset=('sofa-'+key if kind=='straight' else 'sectional-'+key if wing else key)
    export(asset)
    path=root/'models'/f'{asset}.glb'
    data=path.read_bytes()
    doc=json.loads(data[20:20+int.from_bytes(data[12:16],'little')])
    prim=doc['meshes'][0]['primitives']
    positions=[doc['accessors'][p['attributes']['POSITION']] for p in prim]
    w,h,d=[round(max(a['max'][i] for a in positions)-min(a['min'][i] for a in positions),5) for i in range(3)]
    triangles=sum(doc['accessors'][p['indices']]['count']//3 for p in prim)
    side=key.split('-')[-1] if wing else None
    footprint=[dict(center=[0,h/2,0],size=[w,h,d])]
    if wing:
        # Enclose the actual return only. No false collision in the empty part of the L.
        ex=d-1.015
        dx=(w-wing)/2-(.182 if kind=='chaise' else 0)
        footprint=[dict(center=[0,h/2,-ex/2],size=[w,h,d-ex]),dict(center=[(-1 if side=='left' else 1)*dx,h/2,(d-ex)/2],size=[wing+.014,h,ex])]
    meta=dict(id=asset,name=title,unit='m',file='models/'+path.name,dimensions=dict(width=w,depth=d,height=h),up='+Y',front='+Z',anchor='floor-center',seatCount=count,layout=kind,sideViewedFromFront=side,scalePolicy='fixed',allowedScaleAxes=[],collision=dict(type='compound-box',boxes=footprint),cadMapping=['sofa',kind,key],triangles=triangles,bytes=len(data),source='Original procedural geometry, source/sofas.py')
    catalog.append(meta)
    print(key,w,h,d,triangles,len(data))
(root/'source'/'sofas.json').write_text(json.dumps(catalog,indent=2,ensure_ascii=False))
