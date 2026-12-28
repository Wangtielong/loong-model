"""Seating family derived from two-seat A with the original inclined feet. X width, Y height and +Z towards the viewer, in metres."""
import math as m
import json
import struct
from itertools import chain
from copy import deepcopy

def make_sofa(ref, key="sofa-double"):
    """Rebuild the clean upper frame from a matching original GLB, retaining the feet verbatim."""
    n=struct.unpack_from('<I',ref,12)[0]
    src=json.loads(ref[20:20+n]); srcbin=ref[28+n:]
    old=src['meshes'][0]['primitives']
    xmin,ymin,zmin=[min(src['accessors'][q['attributes']['POSITION']]['min'][i] for q in old) for i in range(3)]
    X,Y,Z=[max(src['accessors'][q['attributes']['POSITION']]['max'][i] for q in old) for i in range(3)]
    verts=[]; normals=[]; idx=[]
    def unit(v):
        d=m.sqrt(sum(a*a for a in v))
        return tuple(a/d for a in v)

    def fillet(dims,r,warp,samples=(1,1,1),arc=3):
        """Planar patches share their tangent with a short rounded shoulder.
        Analytic normals transformed by the local surface derivatives keep flat fields flat."""
        core=[d*.5-r for d in dims]
        ticks=[]
        for edge,steps in zip(core,samples):
            shoulder=[edge+r*m.tan(m.pi*.25*j/arc) for j in range(1,arc+1)]
            ticks.append([-t for t in shoulder[::-1]]+[edge*(2*i/steps-1) for i in range(steps+1)]+shoulder)
        memo={}
        def point(ijk):
            if ijk in memo:return memo[ijk]
            v=[ticks[k][ijk[k]] for k in range(3)]
            q=[min(c,max(-c,u)) for c,u in zip(core,v)]
            normal=unit([a-b for a,b in zip(v,q)])
            a=[b+r*dn for b,dn in zip(q,normal)]
            out=warp(*a)
            delta=.000001
            def diff(j):
                left=a.copy();right=a.copy()
                left[j]-=delta;right[j]+=delta
                return [u-v for u,v in zip(warp(*right),warp(*left))]
            dx,dy,dz=map(diff,range(3))
            def cross(x,y):
                return [(x[(k+1)%3]*y[(k+2)%3]-x[(k+2)%3]*y[(k+1)%3]) for k in range(3)]
            terms=[cross(dy,dz),cross(dz,dx),cross(dx,dy)]
            world=unit([sum(terms[j][k]*normal[j] for j in range(3)) for k in range(3)])
            memo[ijk]=len(verts);verts.append(out);normals.append(world)
            return memo[ijk]
        for k in range(3):
            i,j=(k+1)%3,(k+2)%3
            for end in [0,len(ticks[k])-1]:
                for p in range(len(ticks[i])-1):
                    for q in range(len(ticks[j])-1):
                        corners=[]
                        for di,dj in [(0,0),(1,0),(1,1),(0,1)]:
                            v=[0]*3;v[k]=end;v[i]=p+di;v[j]=q+dj
                            corners.append(point(tuple(v)))
                        a,b,c,d=corners if end else corners[::-1]
                        idx.extend([a,b,c,a,c,d])
    if key=="sofa-double":
        # Thin, recessed base above the original inclined feet and support plate.
        fillet((2.772,.101,.978),.013,lambda x,y,z:(x,y+.2355,z-.006))
        # The inner side of the back follows the slant of the two back cushions.
        slope=m.radians(11);S,C=m.sin(slope),m.cos(slope)
        def shell(x,y,z):
            t=(z+.084)/.168
            depth=.152-y*m.tan(slope)
            return (x,y+.471,zmin+t*depth)
        fillet((2.786,.38,.168),.019,shell,(1,2,1))
        # Lower front, subtly swept arms, with the same full outside span as the reference.
        for side in [-1,1]:
            def arm(x,y,z):
                t=(z+.428)/.856; up=(y+.343/2)/.343
                # Track the inclined inner face of the rear shell at the joint.
                rear=zmin+.152-(.280+up*.375-.471)*m.tan(slope)-.003
                front=.500-.036*(1-up)
                return (side*(X-.083)+x, .280+up*(.375-.062*t), rear+(front-rear)*t)
            fillet((.166,.343,.856),.024,arm,(1,2,3))
        # A single seat, with a 3 mm crown and no piping or sewn line.
        def seat(x,y,z):
            k=(1-(x/1.229)**2)*(1-(z/.42)**2)
            return (x,y+.369+.003*k*(y/.087),z+Z-.42)
        fillet((2.458,.174,.840),.031,seat,(10,1,5))
        # One fine reveal separates the backs. Local Y is inclined 11 degrees.
        for side in [-1,1]:
            start=len(verts)
            def back(x,y,z):
                face=z+.0035*(1-(x/.610)**2)*(1-(y/.202)**2)*(z/.091)
                return (x+side*.614,y*C+face*S,-.293-y*S+face*C)
            fillet((1.22,.404,.182),.033,back,(6,4,1))
            shift=Y-max(p[1] for p in verts[start:])
            verts[start:]=[(x,y+shift,z) for x,y,z in verts[start:]]

    else:
        family(key,X,Y,Z,zmin,fillet,verts,normals,idx)

    raw=bytearray(); access=[]; views=[]
    def store(data,a,kind):
        while len(raw)%4:raw.append(0)
        views.append(dict(buffer=0,byteLength=len(data),byteOffset=len(raw),target=kind))
        raw.extend(data);access.append(dict(a,bufferView=len(views)-1))
        return len(access)-1
    def vec(values,pos=False):
        info=dict(componentType=5126,count=len(values),type='VEC3')
        if pos:
            info['min']=[min(a) for a in zip(*values)];info['max']=[max(a) for a in zip(*values)]
        return store(struct.pack('<%df'%(len(values)*3),*chain.from_iterable(values)),info,34962)
    body=dict(attributes=dict(POSITION=vec(verts,True),NORMAL=vec(normals)),indices=store(struct.pack('<%dH'%len(idx),*idx),dict(componentType=5123,count=len(idx),type='SCALAR'),34963),material=0)
    # Copy the approved Porcelain component, including position, normals and winding, byte for byte.
    foot=deepcopy(next(q for q in old if src['materials'][q['material']]['name']=='Porcelain'))
    trim=src['materials'][foot['material']]
    def copy(i):
        a=src['accessors'][i];view=src['bufferViews'][a['bufferView']]
        s=view.get('byteOffset',0)
        return store(srcbin[s:s+view['byteLength']],a,view['target'])
    foot['attributes']={k:copy(v) for k,v in foot['attributes'].items()}
    foot['indices']=copy(foot['indices']);foot['material']=1
    cloth=deepcopy(src['materials'][0]);cloth['name']='Matte plaster'
    name="Sofa A" if key=="sofa-double" else key
    doc=dict(asset=dict(version='2.0',generator='White model study / A'),scene=0,scenes=[dict(nodes=[0])],
        nodes=[dict(mesh=0,name=name)],meshes=[dict(name=name,primitives=[body,foot])],materials=[cloth,trim],
        buffers=[dict(byteLength=len(raw))],bufferViews=views,accessors=access)
    def pack(tag,buf,pad):
        buf+=pad*((-len(buf))%4)
        return struct.pack('<I4s',len(buf),tag)+buf
    chunks=pack(b'JSON',json.dumps(doc,separators=(',',':')).encode(),b' ')+pack(b'BIN\0',bytes(raw),b'\0')
    binfile=struct.pack('<4sII',b'glTF',2,len(chunks)+12)+chunks
    return binfile,(len(idx)+access[foot['indices']]['count'])//3

def family(key,X,Y,Z,zmin,fillet,verts,normals,idx):
    """Build in metres in a right-handed corner, then reflect left-hand bodies.
    The original foot mesh already carries the required handedness.
    """
    chaise=key.startswith('sectional-chaise-')
    corner=key.startswith('sectional-corner-')
    count=4 if key=='sofa-four' else 3
    if key not in ('sofa-triple','sofa-four') and not (chaise or corner):
        raise ValueError('Unknown A variant: '+key)
    extension=1.758 if corner else .846 if chaise else 0.
    front=Z-extension
    depth=front-zmin
    slope=m.radians(11); S,C,T=m.sin(slope),m.cos(slope),m.tan(slope)

    def point(u,y,v,turn=False):
        # u runs along an individual seat, v is measured from the outer back.
        return (X-v,y,zmin+u) if turn else (u,y,zmin+v)

    def frame(x0,x1,z0,z1):
        fillet((x1-x0,.101,z1-z0),.013,lambda x,y,z:(x+(x1+x0)/2,y+.2355,z+(z0+z1)/2))

    def shell(start,stop,turn=False):
        def place(x,y,z):
            v=(z+.084)/.168*(.152-y*T)
            t=x/(stop-start)+.5
            # The two shells meet along a 45-degree mitre at all heights.
            u=start+t*(stop-start)
            if corner:u+=v*(1-t if turn else -t)
            return point(u,y+.471,v,turn)
        fillet((stop-start,.38,.168),.019,place,(1,2,1))

    def arm(at,turn=False):
        def place(x,y,z):
            t=(z+.428)/.856; up=(y+.343/2)/.343
            rear=.152-(.280+up*.375-.471)*T-.003
            lip=depth-.005-.036*(1-up)
            return point(at+x,.280+up*(.375-.062*t),rear+t*(lip-rear),turn)
        fillet((.166,.343,.856),.024,place,(1,2,3))

    def seat(start,stop,lip,turn=False):
        half=(stop-start)/2
        run=(lip-.169)/2
        def place(x,y,z):
            k=(1-(x/half)**2)*(1-(z/run)**2)
            return point(start+half+x,y+.369+.003*k*(y/.087),lip-run+z,turn)
        fillet((2*half,.174,2*run),.031,place,(max(5,round(8*half)),1,max(5,round(12*run))))

    def backs(start,stop,n,turn=False,mitre=False):
        # Uninterrupted full-width seat below. Only the inclined backs reveal bays.
        pitch=(stop-start+.008)/n
        width=pitch-.008
        for i in range(n):
            at=start+pitch*i
            first=len(verts)
            def place(x,y,z):
                face=z+.0035*(1-(2*x/width)**2)*(1-(y/.202)**2)*(z/.091)
                v=.2114-y*S+face*C
                t=x/width+.5
                u=at+t*width
                if mitre:u+=(v-.2114)*(1-t if turn else -t)
                return point(u,y*C+face*S,v,turn)
            fillet((width,.404,.182),.033,place,(6,4,1))
            rise=Y-max(v[1] for v in verts[first:])
            verts[first:]=[(x,y+rise,z) for x,y,z in verts[first:]]

    frame(-X+.014,X-.014,zmin+.011,front-.021)
    shell(-X+.007,X if corner else X-.007)
    arm(-X+.083)
    if not corner: arm(X-.083)
    if corner:
        # Count the shared corner once. The near run and return each have two
        # full backrests, plus the two mitred faces wrapping the corner bay.
        shell(0,Z-zmin-.007,True)
        arm(Z-zmin-.083,True)
        seat(-X+.171,X-.169,depth)
        seat(depth+.006,Z-zmin-.171,depth,True)
        frame(X-depth+.013,X-.014,front-.018,Z-.014)
        backs(-X+.176,X-depth-.004,2)
        backs(X-depth+.004,X-.2114-.003,1,mitre=True)
        backs(.2114+.003,depth-.004,1,True,True)
        backs(depth+.004,Z-zmin-.176,2,True)
    elif chaise:
        end=X-.177
        seam=end-(2*X-.352)/3+.004
        seat(-X+.171,seam-.006,depth)
        seat(seam,end,Z-zmin)
        frame(seam+.008,end-.009,front-.018,Z-.022)
        backs(-X+.176,X-.176,3)
    else:
        seat(-X+.171,X-.171,depth)
        backs(-X+.176,X-.176,count)

    if key.endswith('-left'):
        verts[:]=[(-x,y,z) for x,y,z in verts]
        normals[:]=[(-x,y,z) for x,y,z in normals]
        idx[1::3],idx[2::3]=idx[2::3],idx[1::3]
