"""Original metre-scale models for Kkuljam. Run with Python 3 (numpy and scikit-image): no DCC or network required.
The GLBs use standard glTF meshes, vertex colours, articulated node hierarchies and
editable animation channels. Z is forward, Y is up, both feet rest at Y=0.

Bodies are soft clay (see sculpt.py): rounded forms that melt into each other, so a cheek runs into the
head and a shoulder into the body. The colour's fourth byte is a baked soft shade (how open the surface is
to the air around it); the app multiplies it into the colour after the player's own dyes are applied.
"""
import base64
import json
import math
import struct
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from sculpt import (V, Blend, Skin, above, ball, below, drop, ell, euler, gradient, limb, moved, oval, ring, slab,  # noqa: E402
                    smooth_path, squeezed, strand, surface, turned)

APP = HERE.parents[1] / '앱_웹시제품' / 'three-village'
# `python build_residents.py --out DIR` writes the GLBs and actor-data.js into DIR instead (for checking a build first).
if '--out' in sys.argv:
    HERE = APP = Path(sys.argv[sys.argv.index('--out')+1]).resolve()
PI = math.pi
TAU = math.tau
S, C = math.sin, math.cos

def add(a,b): return [x+y for x,y in zip(a,b)]
def sub(a,b): return [x-y for x,y in zip(a,b)]
def mul(a,k): return [x*k for x in a]
def cross(a,b): return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def norm(v):
    length = math.sqrt(sum(x*x for x in v))
    return mul(v,1/length) if length>1e-8 else [0,1,0]

def rgb(ink):
    def channel(i):
        x=int(ink.lstrip('#')[i:i+2],16)/255
        return round(255*(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4))
    return [channel(i) for i in (0,2,4)]

def tint(a,b,w):
    """Two inks mixed per vertex, w=0 is a and w=1 is b."""
    w=np.clip(np.asarray(w,float),0,1)[:,None]
    return np.round(np.array(rgb(a))*(1-w)+np.array(rgb(b))*w).astype(int)

# `--plain` builds the forms with the flat inks the sprites were drawn in and no baked shade, to compare form alone.
PLAIN='--plain' in sys.argv
def soft(a,b,w,plain=None):
    """A gentle shift of colour across a form. In a plain build it is the single original ink."""
    if PLAIN:return np.tile(np.array(rgb(plain or a)),(len(w),1))
    return tint(a,b,w)

def ease(x,lo,hi):
    t=np.clip((np.asarray(x,float)-lo)/(hi-lo),0,1)
    return t*t*(3-2*t)

def quat(x=0,y=0,z=0):
    a,b,c=[v*.5 for v in (x,y,z)]
    return [S(a)*C(b)*C(c)+C(a)*S(b)*S(c), C(a)*S(b)*C(c)-S(a)*C(b)*S(c),
            C(a)*C(b)*S(c)+S(a)*S(b)*C(c), C(a)*C(b)*C(c)-S(a)*S(b)*S(c)]

def qmul(a,b):
    ax,ay,az,aw=a; bx,by,bz,bw=b
    q=[aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz]
    k=math.sqrt(sum(v*v for v in q)); return [v/k for v in q]

DETAIL=2.0

class Clay:
    """One joint's mesh. Colours are [r,g,b,shade]; shade 255 means untouched."""
    def __init__(self):
        self.p=[]; self.n=[]; self.c=[]; self.idx=[]; self.fields=[]; self.spans=[]
    def raw(self,points,normals,triangles,ink):
        offset=len(self.p)
        self.p.extend([list(map(float,q)) for q in points]); self.n.extend([list(map(float,q)) for q in normals])
        cols=ink if not isinstance(ink,str) else [rgb(ink)]*len(points)
        self.c.extend([[int(c[0]),int(c[1]),int(c[2]),255] for c in cols])
        self.idx.extend(int(offset+i) for t in triangles for i in t)
        return offset
    def sculpt(self,field,ink,voxel=.016,lo=None,hi=None,fine=False):
        """A soft form. ink is a colour or a function (points, normals) -> colours.
        The mesh is as coarse as the form allows: every vertex lies on the true surface and carries the true
        normal, so large round forms need few triangles. Thin leaves and trims pass fine=True."""
        v,nrm,tris=surface(field,voxel if fine else voxel*DETAIL,lo,hi)
        offset=self.raw(v,nrm,tris,ink(v,nrm) if callable(ink) else ink)
        self.fields.append(field); self.spans.append((offset,offset+len(v)))
        return field
    def decal(self,outline,ink,skin,origin=(0,0,0),lift=.004,rings=3):
        """A flat shape laid on the skin; it follows the curve underneath."""
        pts=np.array(outline,float); c=pts.mean(0); m=len(pts)
        xy=np.vstack([c[None,:]]+[c+(pts-c)*(k/rings) for k in range(1,rings+1)])
        P,N=skin.points(xy,lift); tris=[(0,1+i,1+(i+1)%m) for i in range(m)]
        for k in range(rings-1):
            a=1+k*m; b=a+m
            for i in range(m):
                j=(i+1)%m; tris+=[(a+i,b+i,b+j),(a+i,b+j,a+j)]
        self.raw(P-V(origin),N,tris,ink)
    def stroke(self,points,width,ink,skin,origin=(0,0,0),lift=.004,per=6,cap=5):
        """A round-ended line drawn on the skin through the points."""
        path=np.array(smooth_path(points,per),float); n=len(path)
        tang=np.gradient(path,axis=0); tang/=np.maximum(np.linalg.norm(tang,axis=1),1e-9)[:,None]
        side=np.column_stack([-tang[:,1],tang[:,0]])*width/2
        xy=[]; tris=[]
        for i in range(n): xy+=[path[i]+side[i],path[i],path[i]-side[i]]
        for i in range(n-1):
            a=3*i; b=a+3
            tris+=[(a,b,b+1),(a,b+1,a+1),(a+1,b+1,b+2),(a+1,b+2,a+2)]
        for i,sign in ((0,-1),(n-1,1)):
            base=len(xy); xy.append(path[i])
            for ang in np.linspace(0,PI,cap+2):
                xy.append(path[i]+side[i]*math.cos(ang)+tang[i]*sign*width/2*math.sin(ang))
            tris+=[(base,base+1+k,base+2+k) for k in range(cap+1)]
        P,N=skin.points(np.array(xy),lift)
        self.raw(P-V(origin),N,tris,ink)
    def band(self,field,y0,y1,ink,lift=.003,puff=0.0,n=56,rows=3):
        """A ring of trim lying on a form between two heights (a stripe, a ribbed hem): a few rows of vertices
        found on the surface all the way round, lifted a little, fuller in the middle when puff is set."""
        pts=[]
        for r in range(rows):
            y=y0+(y1-y0)*r/(rows-1)
            for j in range(n):
                th=TAU*j/n; pts.append((S(th),y,C(th)))
        D=np.array(pts); lo=np.zeros(len(D)); hi=np.full(len(D),.7)
        for _ in range(30):
            mid=(lo+hi)/2; P=np.column_stack([D[:,0]*mid,D[:,1],D[:,2]*mid])
            inside=field(P)<0; lo=np.where(inside,mid,lo); hi=np.where(inside,hi,mid)
        rad=(lo+hi)/2; P=np.column_stack([D[:,0]*rad,D[:,1],D[:,2]*rad])
        from sculpt import gradient
        g=gradient(field,P); g/=np.maximum(np.linalg.norm(g,axis=1),1e-12)[:,None]
        rise=np.array([lift+puff*math.sin(PI*(r/(rows-1))) for r in range(rows) for _ in range(n)])
        P=P+g*rise[:,None]; tris=[]
        for r in range(rows-1):
            for j in range(n):
                a=r*n+j;b=r*n+(j+1)%n;c=a+n;d=b+n
                tris+=[(a,b,d),(a,d,c)]
        self.raw(P,g,tris,ink)
    def sticker(self,field,at,ru,rv,ink,lift=.004,rings=5,n=26,toward=(0,0,1),reach=.14):
        """A round or oval patch laid on any surface (a pale tummy, a spot on a cap). `at` is a point inside
        the form; the patch sits where the ray from it along `toward` leaves the form, ru wide and rv high,
        and every point of it is dropped onto the surface, so its edge is clean however coarse the form is."""
        d=V(toward)/np.linalg.norm(toward); a=V(at); lo,hi=0.0,1.2
        for _ in range(32):
            mid=(lo+hi)/2
            if field((a+d*mid)[None,:])[0]<0:lo=mid
            else:hi=mid
        c=a+d*lo; nrm=gradient(field,c[None,:])[0]; nrm/=np.linalg.norm(nrm)
        u=np.cross(nrm,(0,1,0))
        if np.linalg.norm(u)<1e-5:u=np.array([1.0,0,0])
        u/=np.linalg.norm(u); v=np.cross(nrm,u)
        pts=[c]
        for i in range(1,rings+1):
            for j in range(n):
                th=TAU*j/n; pts.append(c+u*(ru*i/rings*C(th))+v*(rv*i/rings*S(th)))
        P=np.array(pts); lo=np.full(len(P),-reach); hi=np.full(len(P),.03)
        for _ in range(28):
            mid=(lo+hi)/2; inside=field(P+nrm*mid[:,None])<0
            lo=np.where(inside,mid,lo); hi=np.where(inside,hi,mid)
        Q=P+nrm*((lo+hi)/2)[:,None]
        g=gradient(field,Q); g/=np.maximum(np.linalg.norm(g,axis=1),1e-12)[:,None]
        tris=[(0,1+j,1+(j+1)%n) for j in range(n)]
        for i in range(1,rings):
            a0=1+(i-1)*n; b0=a0+n
            for j in range(n):
                k=(j+1)%n; tris+=[(a0+j,b0+j,b0+k),(a0+j,b0+k,a0+k)]
        self.raw(Q+g*lift,g,tris,ink)
    def cord(self,points,radius,ink,n=8):
        """A round cord through the points (a strap, a stripe round a scarf); the ring of each section is
        carried along the path so the cord never twists."""
        P=[V(q) for q in points]; T=[]
        for i in range(len(P)):
            t=P[min(i+1,len(P)-1)]-P[max(i-1,0)]; T.append(t/np.linalg.norm(t))
        ax=np.cross(T[0],(0,1,0))
        if np.linalg.norm(ax)<1e-5:ax=np.array([1.0,0,0])
        pts=[]; nrms=[]; tris=[]
        for i,c in enumerate(P):
            ax=ax-T[i]*(ax@T[i]); ax/=np.linalg.norm(ax); bx=np.cross(T[i],ax)
            for j in range(n):
                th=TAU*j/n; o=ax*C(th)+bx*S(th); pts.append(c+o*radius); nrms.append(o)
        for i in range(len(P)-1):
            for j in range(n):
                a=i*n+j;b=i*n+(j+1)%n;c=a+n;d=b+n
                tris+=[(a,d,b),(a,c,d)]
        self.raw(pts,nrms,tris,ink)
    # ---- hard-surface helpers for hand props ----
    def piece(self,points,triangles,ink,smooth=True):
        if not smooth:
            for a,b,c in triangles:
                self.piece([points[j] for j in (a,b,c)],[(0,1,2)],ink)
            return
        normals=[[0,0,0] for _ in points]
        for a,b,c in triangles:
            face=cross(sub(points[b],points[a]),sub(points[c],points[a]))
            for i in (a,b,c): normals[i]=add(normals[i],face)
        self.raw(points,list(map(norm,normals)),triangles,ink)
    def rings(self,sections,ink,n=20,smooth=True):
        # Each ring is (height, width, depth, lateral offset, forward offset).
        points=[]; triangles=[]
        for y,rx,rz,x,z in sections:
            for j in range(n):
                theta=TAU*j/n
                points.append([x+rx*S(theta),y,z+rz*C(theta)])
        for i in range(len(sections)-1):
            for j in range(n):
                a=i*n+j;b=i*n+(j+1)%n;c=a+n;d=b+n
                triangles.extend([(a,b,d),(a,d,c)])
        self.piece(points,triangles,ink,smooth)
    def oval(self,x,y,z,rx,ry,rz,ink,n=16,r=10,tilt=0):
        points=[]; tris=[]
        for i in range(r+1):
            ph=-PI*.5+PI*i/r
            for j in range(n):
                th=TAU*j/n
                xx=rx*C(ph)*S(th); yy=ry*S(ph)
                points.append([x+C(tilt)*xx-S(tilt)*yy,y+S(tilt)*xx+C(tilt)*yy,z+rz*C(ph)*C(th)])
        for i in range(r):
            for j in range(n):
                a=i*n+j;b=i*n+(j+1)%n;c=a+n;d=b+n
                if i>0: tris.append((a,b,d))
                if i<r-1: tris.append((a,d,c))
        self.piece(points,tris,ink)
    def tube(self,centres,radii,ink,n=10):
        points=[]; tris=[]
        for i,c in enumerate(centres):
            tangent=norm(sub(centres[min(i+1,len(centres)-1)],centres[max(i-1,0)]))
            ax=norm(cross(tangent,[.133,0,1] if abs(tangent[2])<.88 else [0,1,.133]))
            bx=cross(tangent,ax)
            for j in range(n):
                theta=j*TAU/n
                points.append(add(c,add(mul(ax,radii[i]*C(theta)),mul(bx,radii[i]*S(theta)))))
        for i in range(len(centres)-1):
            for j in range(n):
                a=i*n+j;b=i*n+(j+1)%n;c=a+n;d=b+n
                tris.extend([(a,b,d),(a,d,c)])
        self.piece(points,tris,ink)
    def slab(self,corners,thick,ink,edge=None):
        # A thin flat board (book cover, page) from four corners, thickness along the face normal.
        n=norm(cross(sub(corners[1],corners[0]),sub(corners[3],corners[0])))
        top=[add(c,mul(n,thick*.5)) for c in corners]; bot=[add(c,mul(n,-thick*.5)) for c in corners]
        self.quad(top,ink); self.quad(bot[::-1],edge or ink)
        for i in range(4):
            j=(i+1)%4; self.quad([bot[i],bot[j],top[j],top[i]],edge or ink)
    def quad(self,pts,ink):
        self.piece(pts,[(0,1,2),(0,2,3)],ink)

DEFAULT_LOOK={'species':'rabbit','outfit':'overalls','face':'round','hair':'smooth','accessory':'none'}

class Model:
    def __init__(self,name):
        self.name=name; self.nodes=[]; self.art=[]; self.lookup={}; self.clips=[]; self.rest={}
    def joint(self,name,parent=None,at=(0,0,0),rot=None,when=None,extras=None):
        n={'name':name,'translation':list(at)}
        if rot:n['rotation']=quat(*rot)
        if when:n['extras']={'when':when}
        if extras:n.setdefault('extras',{}).update(extras)
        i=len(self.nodes)
        self.lookup[name]=i;self.nodes.append(n);self.art.append(Clay());self.rest[name]=(at,rot,parent)
        if parent is not None:self.nodes[self.lookup[parent]].setdefault('children',[]).append(i)
        return self.art[i]
    def add_clip(self,name,duration,tracks):
        self.clips.append((name,duration,tracks))
    def placed(self,name):
        """Where a joint stands at rest: (rotation matrix, position) in the actor's own space."""
        at,rot,parent=self.rest[name]
        R=euler(*rot) if rot else np.eye(3); t=V(at)
        if parent is not None:
            Rp,tp=self.placed(parent); t=tp+Rp@t; R=Rp@R
        return R,t
    def choice(self,name):
        """The avatar choices a joint depends on, gathered up the tree."""
        out={}
        while name is not None:
            out.update(self.nodes[self.lookup[name]].get('extras',{}).get('when',{}))
            name=self.rest[name][2]
        return out
    def bake(self,depth=.34):
        """Soft shade where forms come close: under a brim, in the fold of an arm, between two whorls."""
        solid=[]
        for node,art in zip(self.nodes,self.art):
            if not art.fields:continue
            R,t=self.placed(node['name'])
            for f in art.fields:solid.append((R,t,f,self.choice(node['name'])))
        for node,art in zip(self.nodes,self.art):
            if not art.spans:continue
            R,t=self.placed(node['name']); mine=self.choice(node['name'])
            # Seen with: everything that is always there, the default choices, and this piece's own alternatives.
            def near(when):
                return all(mine.get(k,DEFAULT_LOOK.get(k))==v for k,v in when.items())
            others=[(Ro,to,f) for Ro,to,f,when in solid if near(when)]
            for a,b in art.spans:
                P=V(art.p[a:b])@R.T+t; N=V(art.n[a:b])@R.T
                open_air=np.zeros(len(P))
                for h in (.03,.085):
                    Q=P+N*h; d=np.full(len(Q),9.0)
                    for Ro,to,f in others:d=np.minimum(d,f((Q-to)@Ro))
                    open_air+=.5*np.clip(d/(h*.9),0,1)
                shade=np.round(255*(1-depth*(1-open_air))).astype(int)
                for k,s in enumerate(shade):art.c[a+k][3]=int(s)

# How each face is laid out: k scales the eyes, u is the width of a mouth stroke unit, mouth is its height when
# it sits on a muzzle or a bill instead of the usual place, cheek is the size of the resting cheek mark.
FACE_STYLE={
    'tori':dict(k=1.0,u=.0148,cheek=(.036,.019),cheek_ink='e09a82'),
    'sori':dict(k=.80,u=.0116),
    'player':dict(k=.96,u=.014,mouth=-.100),
    'mugi':dict(k=.98,u=.0142,cheek=(.034,.018),cheek_ink='f0b7a4'),
    'dot':dict(k=.90,u=.0130,cheek_ink='eba99a'),
    'bami':dict(k=.94,u=.0136,mouth=-.098,cheek_ink='ee9f93'),
    'nabi':dict(k=.96,u=.014,mouth=-.102,cheek_ink='c9909a'),
    'dori':dict(k=.92,u=.013,mouth=-.104,cheek_ink='f3b08c',cheek_at=(.66,-.02)),
    'nunu':dict(k=.84,u=.012,cheek_ink='e9aa9a',sep=.43),
    'bibi':dict(k=.92,u=.0136,mouth=-.103,cheek_ink='d99a86',cheek_at=(.64,-.16)),
    'podo':dict(k=.90,u=.013,mouth=-.112,cheek_ink='efb3a6',cheek_at=(.60,-.14)),
}
FACE_UNIT={k:v['u'] for k,v in FACE_STYLE.items()}

def face(model,parent,at,wide,high,style,field):
    """Eyes, cheeks and mouths laid on the real surface of the piece they sit on.
    The face keeps its small dark upright eyes with a warm glint; corners are rounded and every part follows the curve."""
    f=model.joint('Face',parent,at)
    skin=Skin(field,at)
    st=FACE_STYLE[style]; k=st['k']
    eye_w=.050*k; eye_h=.066*k
    sep=wide*st.get('sep',.405); eye_y=high*st.get('eye_y',.07)
    cheek_x,cheek_y=st.get('cheek_at',(.60,-.20)); cheek_r=st.get('cheek',(.029,.016))
    u=FACE_UNIT[style]
    def spot(name,x,y,extras=None):
        o=(x,y,skin(x,y)); return model.joint(name,'Face',o,extras=extras),o
    for side,sgn in [('L',-1),('R',1)]:
        x=sep*sgn; y=eye_y
        eye,o=spot('Eye'+side,x,y)
        eye.decal(oval(x,y,eye_w/2,eye_h/2,3.0),'493d43',skin,o,.0035)
        eye.decal(oval(x-sgn*.003,y+eye_h*.10,eye_w*.30,eye_h*.30,2.6),'594047',skin,o,.0050,2)
        eye.decal(oval(x-eye_w*.15,y+eye_h*.22,eye_w*.17,eye_w*.19),'fff1d5',skin,o,.0065,2)
        lid,o=spot('Lid'+side,x,y)
        lid.stroke([(x-eye_w*.62,y+.003),(x,y-.007),(x+eye_w*.62,y+.003)],.012*k+.002,'56454b',skin,o,.005)
        cx=wide*cheek_x*sgn; cy=high*cheek_y
        f.decal(oval(cx,cy,cheek_r[0],cheek_r[1]),
                'd99580' if PLAIN and style=='tori' else st.get('cheek_ink','d9a9a2'),skin,(0,0,0),.003)
    # On a muzzle or a bill the mouth sits lower, below the nose.
    mouth=st.get('mouth',-.19*high)
    def part(name,cx,cy,kind):
        return spot(name,cx,cy,{'face':kind})
    M='795650'; D='6b4744'; T='e3918a'
    # The resting mouth is the same small wavy line as the sprite.
    j,o=part('Mouth_plain',0,mouth,'mouth')
    j.stroke([(-.021*k,mouth+.003),(-.010*k,mouth-.004),(.001,mouth+.003),(.012*k,mouth-.004),(.022*k,mouth+.002)],.0105*k,M,skin,o,.004)
    def line(name,pts,width=1.0,ink=M,kind='mouth',cx=0,cy=mouth):
        j,o=part(name,cx,cy,kind)
        j.stroke([(cx+x*u,cy+y*u) for x,y in pts],width*u,ink,skin,o,.004)
        return j,o
    line('Mouth_smile',[(-2.4,.55),(-1.3,-.35),(0,-.65),(1.3,-.35),(2.4,.55)])
    line('Mouth_frown',[(-2.4,-.55),(-1.3,.35),(0,.65),(1.3,.35),(2.4,-.55)])
    line('Mouth_wobble',[(-2.4,-.25),(-1.2,.4),(0,-.3),(1.2,.4),(2.4,-.25)])
    line('Mouth_hmm',[(-.9,0),(1.6,0),(2.7,.55)])
    line('Mouth_small',[(-.9,0),(.9,0)])
    def shut(name,w,h):
        # An open mouth: flat above, round below, with a tongue.
        j,o=part(name,0,mouth,'mouth')
        outline=[(x*u,mouth+y*u) for x,y in [(-w,.9),(w,.9)]+[(w*C(a),.9-.35-h*S(a)) for a in np.linspace(0,PI,14)[1:-1]]]
        j.decal(outline[::-1],D,skin,o,.004)
        j.decal(oval(0,mouth+(.9-.35-h*.62)*u,w*.52*u,h*.33*u),T,skin,o,.0055,2)
    shut('Mouth_open',2.5,1.9); shut('Mouth_laugh',3.5,2.7)
    j,o=part('Mouth_o',0,mouth,'mouth'); j.decal(oval(0,mouth,1.25*u,1.6*u),D,skin,o,.004)
    E='493d43'; B='5b4649'; P='ea998d'; H='cd7b72'; W='9fcde3'; L='f4fbff'
    for side,sgn in [('L',-1),('R',1)]:
        x=sep*sgn; y=eye_y
        # A rounded arch for a happy face, pinched eyes when laughing, a short brow that tilts for worry or surprise.
        line('Arc'+side,[(-1.75,-.6),(-.9,.35),(0,.62),(.9,.35),(1.75,-.6)],1.1,E,'eyes',x,y)
        j,o=part('Squeeze'+side,x,y,'eyes')
        j.stroke([(x+sgn*.75*u,y+1.05*u),(x-sgn*.6*u,y),(x+sgn*.75*u,y-1.05*u)],1.1*u,E,skin,o,.004,per=1)
        line('Brow'+side,[(-1.6,0),(1.6,0)],1.1,B,'brow',x,y+eye_h*.5+u*1.7)
        cx=wide*cheek_x*sgn; cy=high*cheek_y
        j,o=part('Blush'+side,cx,cy,'blush')
        j.decal(oval(cx,cy,3.3*u,1.75*u),P,skin,o,.0038)
        for dx in (-1.5,0,1.5):
            j.stroke([(cx+(dx-.35)*u,cy-.6*u),(cx+(dx+.35)*u,cy+.6*u)],.5*u,H,skin,o,.005,per=1,cap=3)
    j,o=part('Tear',-sep,eye_y-eye_h*.95,'drop')
    j.decal(drop(-sep,eye_y-eye_h*.95,1.9*u,2.9*u),W,skin,o,.005)
    j.decal(oval(-sep-.3*u,eye_y-eye_h*.95-.2*u,.3*u,.5*u),L,skin,o,.0062,2)
    j,o=part('Sweat',wide*.70,eye_y+eye_h*.75,'drop')
    j.decal(drop(wide*.70,eye_y+eye_h*.75,1.9*u,2.9*u),W,skin,o,.005)
    j.decal(oval(wide*.70-.3*u,eye_y+eye_h*.75-.2*u,.3*u,.5*u),L,skin,o,.0062,2)
    return skin

def cup(model,parent,at,k):
    # A small glazed tea cup held in the right hand, hidden until an action uses it.
    c=model.joint('Cup',parent,at,extras={'prop':'cup'})
    c.rings([(-.03*k,.026*k,.026*k,0,0),(-.026*k,.031*k,.031*k,0,0),(-.016*k,.036*k,.036*k,0,0),(0,.039*k,.039*k,0,0),
             (.02*k,.0405*k,.0405*k,0,0),(.03*k,.041*k,.041*k,0,0),(.0325*k,.039*k,.039*k,0,0)],'7fa59a',18)
    c.rings([(.027*k,.036*k,.036*k,0,0),(.022*k,.0,.0,0,0)],'a8724a',18)
    c.tube([[.038*k,.014*k,0],[.052*k,.012*k,0],[.060*k,.002*k,0],[.058*k,-.012*k,0],[.048*k,-.02*k,0],[.035*k,-.021*k,0]],[.0075*k]*6,'6f948a',8)

def book(model,parent,at,k,tilt):
    # An open book held in front of the chest, pages facing the reader.
    b=model.joint('Book',parent,at,(tilt,0,0),extras={'prop':'book'})
    w=.085*k; h=.062*k; lift=.018*k
    for s in (-1,1):
        b.slab([[0,0,-h],[0,0,h],[s*w,lift,h],[s*w,lift,-h]],.008*k,'6f8f9c')
        b.slab([[s*.004,.007*k,-h*.92],[s*.004,.007*k,h*.92],[s*w*.94,lift+.007*k,h*.92],[s*w*.94,lift+.007*k,-h*.92]],.006*k,'f6ead2','e7d6b4')
        for r in (-.5,-.15,.2,.5):
            b.quad([[s*w*.18,lift*.18+.0112*k,r*h-.003*k],[s*w*.18,lift*.18+.0112*k,r*h+.003*k],
                     [s*w*.82,lift*.82+.0112*k,r*h+.003*k],[s*w*.82,lift*.82+.0112*k,r*h-.003*k]],'cbb99b')

def pebble(model,parent,at,k):
    p=model.joint('Pebble',parent,at,extras={'prop':'pebble'})
    p.oval(0,0,0,.034*k,.028*k,.03*k,'a07a5c',14,8)
    p.oval(0,.018*k,0,.035*k,.014*k,.031*k,'7b5a47',14,6)
    p.tube([[0,.028*k,0],[.006*k,.042*k,-.003*k]],[.005*k,.003*k],'6a4d3c',6)

def tori():
    m=Model('토리 · 기울어진 도토리 모자');m.joint('Actor');body=m.joint('Body','Actor',(0,.15,0))
    # A nut that is full at the cheeks and comes to a soft point between the feet.
    nut=(Blend(ell((0,.315,0),(.322,.305,.268)))
         .add(limb((0,.24,0),(0,-.055,.008),.262,.07),.14)
         .add(ell((-.178,.165,.150),(.105,.092,.098)),.10).add(ell((.178,.165,.150),(.105,.092,.098)),.10)
         .add(ball((-.262,.212,.016),.078),.08).add(ball((.262,.212,.016),.078),.08))
    body.sculpt(nut,lambda P,N:soft('e9b47d','dba06c',ease(-P[:,1],-.26,.06),'e5ae77'),.019)
    skin=face(m,'Body',(0,.262,.007),.326,.27,'tori',nut)
    # The leaf pinned to the left side of the coat is present in the original sprite.
    belly=Skin(nut,(0,0,0))
    body.decal(oval(-.215,.135,.058,.026,2.0,22,.9),'739982',belly,(0,0,0),.006)
    body.stroke([(-.25,.168),(-.215,.135),(-.182,.102)],.008,'4f7969',belly,(0,0,0),.0085,per=3,cap=3)
    # The cap turns as one piece: a thick rolled rim, a low dome of overlapping seed scales and a bent woody stalk.
    hat=m.joint('Cap','Body',(0,.508,0),(.015,-.04,.105))
    rim=squeezed(ring((0,-.014,0),.352,.050),(1,1,.82))
    dome=Blend(ell((0,.03,0),(.372,.212,.305))).keep(above(-.05),.035).add(rim,.045)
    seeds=[]
    for height,count,offset,size in [(.062,16,0,.043),(.116,14,.22,.042),(.164,10,.45,.040),(.204,6,.1,.036)]:
        rho=math.sqrt(max(.02,1-((height-.03)/.212)**2))
        for i in range(count):
            a=TAU*i/count+offset
            seeds.append((V([.372*rho*S(a)*.928,height-.016,.305*rho*C(a)*.928]),size))
    for c,size in seeds:dome.add(ball(c,size),.012)
    centres=np.array([c for c,_ in seeds])
    def cap_ink(P,N):
        nearest=np.min(np.linalg.norm(P[:,None,:]-centres[None,:,:],axis=2),axis=1)
        cols=tint('b38a65','c79a72',1-ease(nearest,.026,.05))
        low=1-ease(P[:,1],-.03,.022)
        return np.round(cols*(1-low[:,None])+np.array(rgb('916657'))*low[:,None]).astype(int)
    hat.sculpt(dome,cap_ink,.0118)
    stalk=Blend(strand([(.017,.19,-.024),(.029,.26,-.04),(.065,.31,-.045),(.117,.342,-.047),(.14,.355,-.048)],[.05,.041,.037,.031,.026])).add(ball((.132,.349,-.047),.034),.02)
    hat.sculpt(stalk,lambda P,N:tint('835f4e','b58d65',ease(P[:,0],.09,.15)),.0095)
    for side,s in [('L',-1),('R',1)]:
        arm=m.joint('Arm'+side,'Body',(s*.265,.218,.016))
        hand=V((s*.072,-.128,.052))
        arm.sculpt(Blend(limb((s*.004,-.004,0),(s*.062,-.108,.042),.074,.064)).add(ball(hand,.069),.03),
                   lambda P,N,hand=hand:tint('dc9d6d','edbc85',1-ease(np.linalg.norm(P-hand,axis=1),.058,.092)),.0135)
        leg=m.joint('Foot'+side,'Actor',(s*.134,.112,.01))
        leg.sculpt(Blend(ell((0,-.05,.034),(.094,.066,.128))).keep(above(-.108),.022),'ab775f',.0135)
    cup(m,'ArmR',(.05,-.10,.12),1.0); pebble(m,'ArmR',(.06,-.11,.11),1.0); book(m,'Body',(0,.05,.37),1.2,-.75)
    return m

def sori():
    m=Model('소리 · 찻집의 장밋빛 나선');m.joint('Actor');body=m.joint('Body','Actor',(0,.075,0))
    # One slug form: a low back, a neck that rises into the head and a tail that thins away.
    slug=(Blend(ell((0,.04,-.09),(.212,.118,.40)))
          .add(limb((0,.03,.11),(0,.215,.236),.195,.178),.13)
          .add(limb((0,.0,-.36),(0,-.03,-.52),.115,.034),.09)
          .add(ell((0,.11,-.13),(.185,.13,.24)),.10)
          .keep(above(-.058),.02))
    body.sculpt(slug,lambda P,N:tint('c6cbad','adbd9f',ease(-P[:,2],.05,.5)),.019)
    # The wide foot shows as a paler skirt all the way round and tapers into a single rear tip.
    sole=m.joint('Sole','Body')
    skirt=Blend(ell((0,-.040,-.075),(.250,.052,.468))).keep(above(-.0725),.02)
    sole.sculpt(skirt,'d9d8b6',.019)
    head=m.joint('Head','Body',(0,.282,.249))
    skull=(Blend(ell((0,0,0),(.236,.232,.212)))
           .add(ell((-.138,-.078,.085),(.098,.088,.092)),.09).add(ell((.138,-.078,.085),(.098,.088,.092)),.09))
    head.sculpt(skull,'d7d9b7',.017)
    face(m,'Head',(0,.012,.001),.235,.224,'sori',skull)
    for side,s in [('L',-1),('R',1)]:
        antenna=m.joint('Antenna'+side,'Head',(s*.099,.154,.007))
        tip=V((s*.074,.214,.033))
        antenna.sculpt(Blend(strand([(0,-.03,0),(s*.024,.074,.009),(s*.049,.153,.016),tuple(tip)],[.04,.031,.027,.03])).add(ball(tip,.053),.03),
                       lambda P,N,tip=tip:tint('a5b496','c4cbaa',1-ease(np.linalg.norm(P-tip,axis=1),.04,.095)),.0115)
    # The shell is one tube wound two and a half times; the groove between the turns is the spiral on each flank.
    shell=m.joint('Shell','Body',(0,.355,-.148),(-.08,.035,0))
    # A full round shell with the spiral pressed into each flank as a soft groove; round from behind, a swirl from the side.
    bun=Blend(ell((0,0,0),(.236,.312,.308)))
    grooves=[]
    for s in (-1,1):
        pts=[]
        for i in range(64):
            k=i/63; a=TAU*(1.86*k+.02)-.5; r=.020+.262*k
            y=r*S(a); z=r*C(a)
            x=.236*math.sqrt(max(.03,1-(y/.312)**2-(z/.308)**2))
            pts.append((s*x,y,z))
        groove=strand(pts,[(.022+.010*(i/63))*(1-.86*float(ease(np.array([i/63]),.70,1.0)[0])) for i in range(64)])
        bun.cut(groove,.05); grooves.append(groove)
    wound=bun
    def shell_ink(P,N):
        deep=np.minimum(grooves[0](P),grooves[1](P))
        base=soft('c69ca6','b88e9a',ease(np.hypot(P[:,1],P[:,2]),.05,.30),'bc949e')
        w=(1-ease(deep,-.012,.04))[:,None]
        return np.round(base*(1-w)+np.array(rgb('93747f'))*w).astype(int)
    shell.sculpt(wound,shell_ink,.0128)
    # Quiet resting hands; the right hand can rise while her foot stays grounded.
    for side,s in [('L',-1),('R',1)]:
        arm=m.joint('Arm'+side,'Body',(s*.174,.20,.245))
        arm.sculpt(limb((s*.002,-.004,0),(s*.046,-.092,.05),.06,.052),'c5c9a8',.0125)
    cup(m,'ArmR',(.035,-.05,.09),.8); pebble(m,'ArmR',(.04,-.07,.08),.8); book(m,'Body',(0,.11,.50),.9,-.8)
    return m

# Player meshes share exactly the species, fur and clothing keys in KkulAvatar. These five inks stay pure so the
# app can dye them; shading lives in the fourth colour byte.
FUR='dec4a0'; SHADE='bd9b79'; CREAM='f8e5c3'; CLOTH='668e9e'; TRIM='abc4bd'
def player():
    m=Model('내 동물 주민');m.joint('Actor');body=m.joint('Body','Actor',(0,.23,0))
    torso=Blend(ell((0,.0,0),(.214,.226,.188))).add(ell((0,.15,.0),(.168,.135,.152)),.10)
    body.sculpt(torso,FUR,.0175)
    head=m.joint('Head','Body',(0,.355,.017))
    skull=(Blend(ell((0,0,0),(.290,.252,.240)))
           .add(ell((-.182,-.088,.062),(.122,.102,.116)),.11).add(ell((.182,-.088,.062),(.122,.102,.116)),.11))
    head.sculpt(skull,FUR,.0175)
    muzzle=ell((0,-.080,.170),(.132,.086,.086))
    head.sculpt(muzzle,CREAM,.011)
    snout=Blend(skull).add(muzzle)
    face(m,'Head',(0,.015,.002),.296,.24,'player',snout)
    head.decal(oval(0,-.040,.022,.014,2.4),'73584d',Skin(snout,(0,0,0)),(0,0,0),.004)
    for side,s in [('L',-1),('R',1)]:
        arm=m.joint('Arm'+side,'Body',(s*.197,.119,0))
        arm.sculpt(limb((s*.004,-.004,0),(s*.040,-.146,.018),.066,.071),FUR,.0135)
        leg=m.joint('Foot'+side,'Actor',(s*.112,.145,0))
        leg.sculpt(Blend(ell((0,-.060,.022),(.092,.086,.126))).keep(above(-.142),.022),FUR,.0135)
    cup(m,'ArmR',(.04,-.15,.08),.85); pebble(m,'ArmR',(.04,-.17,.07),.85); book(m,'Body',(0,.03,.27),1.0,-.7)
    # All optional parts live in the source GLB. The renderer selects only the saved choices.
    for species in ('rabbit','cat','bear','fox'):
        for side,s in [('L',-1),('R',1)]:
            ear=m.joint('Ear_'+species+'_'+side,'Head',(s*.154,.19,-.014),when={'species':species})
            if species=='rabbit':
                ear.sculpt(turned(ell((0,.136,-.012),(.070,.205,.047)),(0,0,-s*.08)),FUR,.0135)
                ear.sculpt(turned(ell((0,.150,.021),(.037,.148,.021)),(0,0,-s*.08)),'dea895',.0105,fine=True)
            elif species=='bear':
                ear.sculpt(ell((s*.035,.040,-.013),(.102,.100,.062)),FUR,.0135)
                ear.sculpt(ell((s*.035,.043,.034),(.059,.057,.019)),'d9a49b',.0105,fine=True)
            else:
                height=.207 if species=='fox' else .153
                ear.sculpt(squeezed(limb((0,-.02,0),(s*.062,height,-.008),.108,.020),(1,1,.62)),FUR,.0135)
                ear.sculpt(squeezed(limb((s*.012,.022,.046),(s*.054,height*.72,.030),.056,.012),(1,1,.34),(0,0,.04)),'d8a197',.0105,fine=True)
        tail=m.joint('Tail_'+species,'Body',(0,-.01,-.142),when={'species':species})
        if species=='fox':
            tail.sculpt(strand([(.041,.006,-.028),(.146,.078,-.178),(.231,.149,-.24),(.274,.235,-.249)],[.04,.086,.106,.076]),FUR,.014)
            tail.sculpt(strand([(.253,.192,-.246),(.274,.25,-.252),(.272,.31,-.235),(.26,.35,-.232)],[.095,.076,.036,.010]),CREAM,.012)
        elif species=='cat':
            tail.sculpt(strand([(0,0,-.038),(.096,.00,-.17),(.203,.075,-.203),(.225,.17,-.201),(.201,.206,-.172)],[.046,.056,.053,.046,.040]),FUR,.012)
            tail.sculpt(ball((.20,.208,-.172),.045),CREAM,.011)
        else:tail.sculpt(ball((0,.012,-.068),.096) if species=='rabbit' else ball((0,.010,-.050),.076),CREAM if species=='rabbit' else FUR,.012)
    def garment(lo,hi,thick=.016,edge=.012):
        """Cloth that lies on the body: the torso grown by the cloth's thickness and cut to a band of heights."""
        g=Blend(lambda P:torso(P)-thick)
        if lo>-.3:g.keep(above(lo),edge)
        if hi<.3:g.keep(below(hi),edge)
        return g
    for outfit in ('overalls','knit','dress','raincoat','pajamas'):
        f=m.joint('Clothes_'+outfit,'Body',when={'outfit':outfit})
        if outfit=='overalls':
            trousers=garment(-.5,.045)
            bib=Blend(lambda P:torso(P)-.017).keep(slab((0,.115,.2),(.098,.085,.2),.035),.012)
            straps=Blend(lambda P:torso(P)-.018).keep(strand([(-.082,.15,.14),(-.105,.235,.02),(-.09,.15,-.13),(-.085,.03,-.175)],[.027]*4))
            straps2=Blend(lambda P:torso(P)-.018).keep(strand([(.082,.15,.14),(.105,.235,.02),(.09,.15,-.13),(.085,.03,-.175)],[.027]*4))
            wear=Blend(trousers).add(bib,.006).add(straps).add(straps2)
            f.sculpt(wear,CLOTH,.015)
            cloth=Skin(wear,(0,0,0))
            f.decal(oval(0,-.005,.050,.034,3.4),TRIM,cloth,(0,0,0),.004)
            f.decal(oval(0,-.001,.036,.019,3.4),CLOTH,cloth,(0,0,0),.0058,2)
            for s in (-1,1):f.decal(oval(s*.078,.150,.015,.015),'ecc88f',cloth,(0,0,0),.005,2)
        elif outfit=='knit':
            knit=f.sculpt(garment(-.118,.205,.019),CLOTH,.016)
            f.band(knit,-.112,-.070,TRIM,.002,.010); f.band(knit,.158,.200,TRIM,.002,.010)
        elif outfit=='pajamas':
            pj=f.sculpt(garment(-.5,.212),CLOTH,.016)
            for yy in (-.110,-.040,.030,.100):f.band(pj,yy,yy+.024,TRIM,.0022)
        elif outfit=='dress':
            wear=Blend(garment(-.02,.20)).add(Blend(limb((0,.03,0),(0,-.19,0),.196,.282)).keep(above(-.166),.012),.05)
            f.sculpt(wear,CLOTH,.0165)
            cloth=Skin(wear,(0,0,0))
            for x,y in [(-.107,-.081),(.106,-.11),(.01,.06)]:
                for i in range(5):f.decal(oval(x+.013*C(i*TAU/5),y+.013*S(i*TAU/5),.0085,.0085),TRIM,cloth,(0,0,0),.004,2)
                f.decal(oval(x,y,.0065,.0065),'e9cb87',cloth,(0,0,0),.0055,2)
        else:
            wear=Blend(garment(-.02,.21,.018)).add(Blend(limb((0,.03,0),(0,-.17,0),.20,.262)).keep(above(-.150),.012),.05)
            f.sculpt(wear,CLOTH,.015)
            cloth=Skin(wear,(0,0,0))
            f.stroke([(0,.19),(0,.05),(0,-.13)],.014,TRIM,cloth,(0,0,0),.004,per=5)
            for yy in (-.061,.016,.090):f.decal(oval(.024,yy,.010,.010),'ebcd91',cloth,(0,0,0),.0055,2)
    for key in ('tuft','wave'):
        part=m.joint('Hair_'+key,'Head',when={'hair':key})
        if key=='wave':part.sculpt(ell((-.022,.176,.10),(.158,.078,.099),(0,0,.25)),SHADE,.012)
        else:
            tuft=None
            for s in (-1,0,1):
                lock=strand([(s*.049,.185,.068),(s*.050+.018,.244,.077),(s*.052+.035,.288-.014*abs(s),.058)],[.052,.040,.010])
                tuft=Blend(lock) if tuft is None else tuft.add(lock,.02)
            part.sculpt(tuft,FUR,.0105)
    crown=Skin(skull,(0,0,0))
    marks=m.joint('Freckles','Head',when={'face':'freckle'})
    for sign in (-1,1):
        for x,y in [(.183,-.056),(.206,-.072),(.154,-.083)]:
            marks.decal(oval(sign*x,y,.0075,.0068),'966e5d',crown,(0,0,0),.004,2)
    patch=m.joint('FacePatch','Head',when={'face':'patch'})
    patch.sculpt(ell((-.116,.038,.192),(.086,.097,.050),(0,0,.32)),SHADE,.011)
    for key in ('ribbon','sprig','acorn'):
        a=m.joint('Accessory_'+key,'Body' if key=='acorn' else 'Head',when={'accessory':key})
        if key=='acorn':
            a.sculpt(Blend(lambda P:torso(P)-.021).keep(strand([(-.149,.165,.111),(0,.035,.197),(.141,-.080,.157)],[.016]*3)),'8d6b50',.010,fine=True)
            a.sculpt(ell((.139,-.090,.170),(.062,.072,.045)),'c28e5f',.0095)
            a.sculpt(Blend(ell((.139,-.052,.172),(.070,.040,.052))).add(ball((.139,-.012,.172),.014),.012),'855f4e',.0095)
        elif key=='ribbon':
            bow=None
            for s in (-1,1):
                loop=ell((.157+.046*s,.169,.125),(.053,.038,.030),(0,0,-s*.48))
                bow=Blend(loop) if bow is None else bow.add(loop,.012)
            a.sculpt(bow,'b17278',.011,fine=True); a.sculpt(ell((.157,.169,.148),(.027,.025,.019)),'e3a29c',.009,fine=True)
        else:
            a.sculpt(strand([(.159,.12,.151),(.177,.192,.119),(.192,.241,.083)],[.012,.010,.006]),'587a63',.0075,fine=True)
            a.sculpt(ell((.213,.204,.113),(.048,.014,.026),(0,0,.57)),'8ca46c',.0085,fine=True)
            a.sculpt(ell((.15,.199,.117),(.034,.012,.028),(0,0,-.42)),'b1c587',.0085,fine=True)
    return m

# ---- the other eight residents, built the same way: a few rounded forms melted together, then the face laid on ----
def patch(base,region,grow=.008,edge=.02):
    """A thin layer of another colour lying on a form where it meets a region (a pale tummy, a face mask)."""
    return Blend(lambda P:base(P)-grow).keep(region,edge)

def hug(field,pts,lift=0.0):
    """Points pushed out from the middle axis until they lie on the form (a strap, a cord)."""
    out=[]
    for q in pts:
        d=V((q[0],0,q[2])); d=d/np.linalg.norm(d); lo,hi=0.0,1.2
        for _ in range(30):
            mid=(lo+hi)/2
            if field(np.array([[d[0]*mid,q[1],d[2]*mid]]))[0]<0:lo=mid
            else:hi=mid
        out.append((d[0]*(lo+lift),q[1],d[2]*(lo+lift)))
    return out

def lens(c,normal,r,h=.012):
    """A shallow round patch: a big ball sunk into a surface so only a cap of radius r stands out by h."""
    R=(r*r+h*h)/(2*h); n=V(normal)/np.linalg.norm(normal)
    return ball(tuple(V(c)-n*(R-h)),R)

def paws(m,fur,at,to,size,tip=None,voxel=.0135,flat=None):
    """Two arms hanging from the shoulders. tip is another ink toward the hand; flat presses them into wings."""
    for side,s in [('L',-1),('R',1)]:
        arm=m.joint('Arm'+side,'Body',(s*at[0],at[1],at[2]))
        hand=V((s*to[0],to[1],to[2]))
        form=limb((s*.004,-.004,0),tuple(hand),size[0],size[1])
        if flat:form=squeezed(form,flat)
        ink=fur if tip is None else (lambda P,N,hand=hand:tint(fur,tip,1-ease(np.linalg.norm(P-hand,axis=1),size[1]*.8,size[1]*1.45)))
        arm.sculpt(form,ink,voxel)

def soles(m,ink,at,r,voxel=.0135):
    """Two feet that end flat on the ground."""
    for side,s in [('L',-1),('R',1)]:
        leg=m.joint('Foot'+side,'Actor',(s*at[0],at[1],at[2]))
        leg.sculpt(Blend(ell((0,.003-at[1]+r[1]*.95,.022),r)).keep(above(.003-at[1]),.022),ink,voxel)

def carry(m,k=.85,arm=(.04,-.15,.08),chest=(0,.03,.27)):
    cup(m,'ArmR',arm,k); pebble(m,'ArmR',(arm[0],arm[1]-.02,arm[2]-.01),k); book(m,'Body',chest,1.0,-.7)

def mugi():
    m=Model('무기 · 초록 스카프를 두른 무');m.joint('Actor');body=m.joint('Body','Actor',(0,.15,0))
    # A round bulb that narrows to a short root with a little curl at the tip; the shoulder near the leaves is faintly green.
    bulb=(Blend(ell((0,.305,0),(.305,.292,.268)))
          .add(limb((0,.22,0),(0,-.045,.006),.245,.062),.13)
          .add(strand([(0,-.04,.006),(.022,-.092,.002),(.052,-.118,-.004)],[.05,.03,.013]),.03))
    body.sculpt(bulb,lambda P,N:tint('fff0d6','e3edc6',ease(P[:,1],.43,.60)),.019)
    face(m,'Body',(0,.278,.006),.312,.262,'mugi',bulb)
    scarf=Blend(lambda P:bulb(P)-.020).keep(above(.090),.014).keep(below(.160),.014)
    knot=(Blend(ball((.128,.122,.178),.046)).add(limb((.128,.112,.182),(.196,.010,.176),.036,.024),.012)
          .add(limb((.128,.112,.182),(.098,.004,.214),.034,.022),.012))
    wrap=Blend(scarf).add(knot,.012)
    body.sculpt(wrap,lambda P,N:tint('76a683','9cc4a2',ease(P[:,1],.105,.150)),.013)
    # Two leaves of different lengths turn as one piece, the long one to the left.
    top=m.joint('Cap','Body',(0,.585,0),(0,0,-.03))
    top.sculpt(ball((0,-.014,0),.058),'a9c08c',.011)
    for stalk,centre,radii,lean in [([(-.012,-.01,0),(-.05,.085,-.004)],(-.112,.222,-.008),(.084,.186,.030),.46),
                                    ([(.014,-.01,0),(.056,.064,0)],(.128,.152,0),(.075,.132,.030),-.76)]:
        blade=Blend(ell(centre,radii,(0,0,lean))).add(strand(stalk,[.024,.019]),.03)
        c=V(centre)
        top.sculpt(blade,lambda P,N,c=c:tint('6f9d6c','8bb679',ease(np.linalg.norm(P-c,axis=1),.02,.19)),.012)
        axis=V((-S(lean),C(lean),0))
        top.sculpt(limb(tuple(c-axis*radii[1]*.78+V((0,0,.024))),tuple(c+axis*radii[1]*.7+V((0,0,.022))),.009,.005),'a9cf93',.008,fine=True)
    for side,s in [('L',-1),('R',1)]:
        arm=m.joint('Arm'+side,'Body',(s*.256,.205,.016)); hand=V((s*.066,-.118,.046))
        arm.sculpt(Blend(limb((s*.004,-.004,0),(s*.056,-.098,.038),.068,.058)).add(ball(hand,.062),.03),'f8e5c8',.0135)
        leg=m.joint('Foot'+side,'Actor',(s*.128,.105,.012))
        leg.sculpt(Blend(ell((0,-.046,.032),(.088,.060,.118))).keep(above(-.102),.022),'e9d3b1',.0135)
    cup(m,'ArmR',(.05,-.10,.12),1.0); pebble(m,'ArmR',(.06,-.11,.11),1.0); book(m,'Body',(0,.05,.37),1.2,-.75)
    return m

def dot():
    m=Model('도트 · 붉은 갓에 크림 점이 앉은 버섯');m.joint('Actor');body=m.joint('Body','Actor',(0,.135,0))
    stem=Blend(ell((0,.235,0),(.212,.258,.198))).add(ell((0,.115,0),(.236,.150,.216)),.09)
    body.sculpt(stem,'fbe9cf',.019)
    face(m,'Body',(0,.208,.006),.300,.246,'dot',stem)
    # The satchel strap runs over one shoulder and round the back; the little bag rests on the right hip.
    loop=hug(stem,smooth_path([(-.185,.385,.03),(-.10,.32,.19),(.06,.17,.225),(.215,.05,.10),(.215,.03,-.10),
                               (.05,.17,-.215),(-.12,.33,-.17),(-.185,.385,.03)],5),.004)
    body.cord(loop,.0150,'8d6b50')
    body.sculpt(slab((.236,.056,.050),(.056,.064,.044),.022,(0,.5,0)),'b98c62',.011)
    body.sculpt(slab((.248,.090,.056),(.058,.030,.046),.02,(0,.5,0)),'a3764f',.011)
    cap=m.joint('Cap','Body',(0,.472,0),(-.13,-.05,.06))
    A,Bv,Cz=.378,.262,.352
    dome=(Blend(ell((0,.05,0),(A,Bv,Cz))).keep(above(-.035),.05)
          .add(squeezed(ring((0,-.018,0),A-.05,.050),(1,1,Cz/A)),.045))
    cap.sculpt(dome,lambda P,N:tint('dc9186','c47c74',1-ease(P[:,1],-.07,.0)),.0155)
    cap.oval(0,-.045,0,A-.08,.028,Cz-.08,'f1d6bd',26,6)
    for az,el,r in [(.15,1.02,.082),(1.25,.55,.066),(-1.15,.62,.072),(2.45,.6,.064),(-2.5,.5,.06),(.35,.28,.05),(-.5,.33,.044),(3.3,1.0,.05)]:
        cap.sticker(dome,(0,.05,0),r*.9,r*.9,'fcebd4',rings=3,n=20,toward=(A*C(el)*S(az),Bv*S(el),Cz*C(el)*C(az)),reach=.06)
    for side,s in [('L',-1),('R',1)]:
        arm=m.joint('Arm'+side,'Body',(s*.214,.200,.016)); hand=V((s*.056,-.108,.040))
        arm.sculpt(Blend(limb((s*.004,-.004,0),(s*.048,-.092,.034),.058,.050)).add(ball(hand,.054),.03),'f7e2c5',.0135)
        leg=m.joint('Foot'+side,'Actor',(s*.115,.100,.012))
        leg.sculpt(Blend(ell((0,-.044,.030),(.082,.058,.112))).keep(above(-.097),.022),'ead4b3',.0135)
    cup(m,'ArmR',(.045,-.095,.11),.95); pebble(m,'ArmR',(.05,-.105,.10),.95); book(m,'Body',(0,.06,.32),1.1,-.75)
    return m

def bami():
    m=Model('밤이 · 한쪽 귀가 늘어진 살구빛 토끼');m.joint('Actor');body=m.joint('Body','Actor',(0,.226,0))
    F='f9cbb1'; PALE='fdeadb'; INNER='eea796'
    torso=Blend(ell((0,0,0),(.198,.222,.178))).add(ell((0,.15,0),(.152,.128,.140)),.10)
    body.sculpt(torso,F,.0175)
    body.sticker(torso,(0,-.03,0),.104,.142,PALE)
    body.sculpt(ball((0,.0,-.2),.088),PALE,.012)
    head=m.joint('Head','Body',(0,.345,.015))
    skull=(Blend(ell((0,0,0),(.274,.246,.232)))
           .add(ell((-.172,-.086,.060),(.116,.098,.110)),.11).add(ell((.172,-.086,.060),(.116,.098,.110)),.11))
    head.sculpt(skull,F,.0175)
    muzzle=ell((0,-.078,.166),(.112,.076,.080))
    head.sculpt(muzzle,PALE,.011)
    snout=Blend(skull).add(muzzle)
    face(m,'Head',(0,.014,.002),.282,.234,'bami',snout)
    head.decal(oval(0,-.040,.020,.013,2.4),'cf877c',Skin(snout,(0,0,0)),(0,0,0),.004)
    # One ear stands; the other folds over halfway and hangs beside the cheek.
    root=(-.120,.185,-.014)
    head.sculpt(moved(turned(ell((0,.150,-.012),(.064,.212,.045)),(0,0,.10)),root),F,.0135)
    head.sculpt(moved(turned(ell((0,.158,.021),(.033,.152,.021)),(0,0,.10)),root),INNER,.0135,fine=True)
    fold=squeezed(strand([(0,-.03,0),(.018,.085,-.004),(.052,.165,-.004),(.118,.205,.008),(.182,.170,.022),(.212,.095,.030)],
                         [.060,.062,.062,.060,.056,.048]),(1,1,.74))
    head.sculpt(moved(fold,(.120,.185,-.014)),F,.0135)
    head.sculpt(moved(ell((.016,.072,.036),(.030,.078,.016),(0,0,-.2)),(.120,.185,-.014)),INNER,.0135,fine=True)
    paws(m,F,(.186,.115,0),(.038,-.140,.018),(.062,.066))
    soles(m,F,(.106,.140,0),(.088,.082,.122))
    carry(m,.85,(.04,-.145,.08),(0,.03,.265))
    return m

def nabi():
    m=Model('나비 · 꼬리 끝이 밝은 회보랏빛 고양이');m.joint('Actor');body=m.joint('Body','Actor',(0,.226,0))
    F='958793'; CREAMY='f3e6d4'; INNER='d9a8a2'
    torso=Blend(ell((0,0,0),(.206,.220,.182))).add(ell((0,.15,0),(.160,.130,.146)),.10)
    body.sculpt(torso,F,.0175)
    body.sticker(torso,(0,.075,0),.094,.108,CREAMY)
    # The tail curls up beside her and ends in a pale tip.
    tail=strand([(0,-.01,-.17),(.090,-.02,-.300),(.196,.050,-.340),(.226,.150,-.338),(.204,.200,-.310)],[.046,.056,.054,.047,.041])
    body.sculpt(tail,F,.012); body.sculpt(ball((.202,.203,-.309),.048),CREAMY,.011)
    head=m.joint('Head','Body',(0,.345,.016))
    skull=(Blend(ell((0,0,0),(.296,.238,.236)))
           .add(ell((-.190,-.082,.056),(.120,.100,.112)),.11).add(ell((.190,-.082,.056),(.120,.100,.112)),.11)
           .add(limb((-.262,-.074,.03),(-.318,-.066,.014),.046,.017),.03).add(limb((.262,-.074,.03),(.318,-.066,.014),.046,.017),.03))
    head.sculpt(skull,F,.0175)
    muzzle=ell((0,-.082,.170),(.128,.082,.082))
    head.sculpt(muzzle,CREAMY,.011)
    snout=Blend(skull).add(muzzle)
    face(m,'Head',(0,.014,.002),.300,.234,'nabi',snout)
    head.decal(oval(0,-.042,.021,.013,2.4),'c98a86',Skin(snout,(0,0,0)),(0,0,0),.004)
    for s in (-1,1):
        at=(s*.158,.172,-.014)
        head.sculpt(moved(squeezed(limb((0,-.02,0),(s*.060,.152,-.008),.110,.022),(1,1,.62)),at),F,.0135)
        head.sculpt(moved(squeezed(limb((s*.012,.022,.046),(s*.052,.108,.030),.054,.012),(1,1,.34),(0,0,.04)),at),INNER,.0135,fine=True)
    paws(m,F,(.194,.117,0),(.040,-.144,.018),(.064,.069),tip=CREAMY)
    soles(m,CREAMY,(.110,.142,0),(.090,.084,.124))
    carry(m,.85,(.04,-.15,.08),(0,.03,.27))
    return m

def dori():
    m=Model('도리 · 파란 손수건을 맨 버터빛 오리');m.joint('Actor');body=m.joint('Body','Actor',(0,.226,0))
    Y='ffe3a1'; ORANGE='f0a35f'
    # A pear of a body with a small tail turned up behind.
    torso=(Blend(ell((0,-.005,0),(.226,.216,.202))).add(ell((0,.15,0),(.152,.126,.142)),.10)
           .add(limb((0,.0,-.16),(0,.125,-.285),.088,.022),.06))
    body.sculpt(torso,Y,.0175)
    body.sticker(torso,(0,-.035,0),.112,.132,'fff2cc')
    scarf=squeezed(ring((0,.186,.004),.168,.044),(1,1,.95))
    knot=(Blend(ball((.085,.185,.150),.044)).add(limb((.085,.175,.152),(.135,.065,.168),.034,.022),.012)
          .add(limb((.085,.175,.152),(.045,.075,.186),.032,.020),.012))
    body.sculpt(Blend(scarf).add(knot,.01),'6d94b5',.012)
    head=m.joint('Head','Body',(0,.335,.02))
    skull=(Blend(ell((0,0,0),(.262,.238,.230)))
           .add(ell((-.160,-.080,.058),(.108,.094,.104)),.10).add(ell((.160,-.080,.058),(.108,.094,.104)),.10)
           .add(strand([(0,.21,.01),(.01,.275,-.01),(.04,.31,-.04)],[.05,.032,.012]),.03)
           .add(strand([(-.03,.205,.0),(-.05,.262,-.03),(-.045,.292,-.07)],[.045,.028,.010]),.03))
    head.sculpt(skull,Y,.0175)
    bill=Blend(ell((0,-.066,.205),(.116,.046,.090))).add(ell((0,-.100,.190),(.092,.030,.072)),.012)
    head.sculpt(bill,ORANGE,.0105)
    front=Blend(skull).add(bill)
    face(m,'Head',(0,.016,.002),.270,.230,'dori',front)
    paws(m,Y,(.205,.130,0),(.052,-.150,-.010),(.072,.046),tip='f6d68e',flat=(.62,1,1.25))
    soles(m,ORANGE,(.115,.100,.020),(.105,.046,.150))
    carry(m,.85,(.05,-.15,.07),(0,.03,.28))
    return m

def nunu():
    m=Model('누누 · 이마에 곱슬 털이 난 크림빛 양');m.joint('Actor');body=m.joint('Body','Actor',(0,.205,0))
    WOOL='fff1d4'; SKIN='ecd0b4'; HOOF='6e5a52'
    # Wool is a cloud: one soft mass with rounds of puffs pressed into it.
    wool=Blend(ell((0,.02,0),(.232,.212,.204)))
    for i in range(10):
        a=TAU*i/10
        wool.add(ball((.205*S(a),.045+.085*S(a*2+.6),.178*C(a)),.094),.03)
    for i in range(7):
        a=TAU*i/7+.3
        wool.add(ball((.150*S(a),-.105,.130*C(a)),.092),.03)
    wool.add(ball((0,.02,-.215),.085),.03)
    body.sculpt(wool,WOOL,.016)
    head=m.joint('Head','Body',(0,.335,.03))
    skull=ell((0,-.015,.02),(.218,.198,.200))
    head.sculpt(skull,SKIN,.016)
    cap=Blend(ell((0,.035,-.07),(.250,.215,.215)))
    for i in range(9):
        a=-.62+(PI+1.24)*i/8
        cap.add(ball((.212*C(a),.015+.185*S(a),.055),.086),.028)
    cap.add(ball((0,.170,.150),.066),.03).add(ball((.052,.195,.118),.058),.03).add(ball((-.050,.192,.112),.058),.03)
    head.sculpt(cap,WOOL,.0145)
    for s in (-1,1):
        head.sculpt(squeezed(limb((s*.205,-.02,.03),(s*.305,-.075,.02),.052,.034),(1,1,.6),(0,0,.03)),SKIN,.011)
    face(m,'Head',(0,-.012,.003),.226,.196,'nunu',skull)
    head.decal(oval(0,-.036,.017,.011,2.4),'b9857a',Skin(skull,(0,0,0)),(0,0,0),.004)
    paws(m,WOOL,(.236,.100,.020),(.046,-.112,.034),(.072,.064))
    for side,s in [('L',-1),('R',1)]:m.art[m.lookup['Arm'+side]].sculpt(ball((s*.056,-.150,.044),.040),HOOF,.011)
    soles(m,HOOF,(.108,.105,.030),(.082,.070,.108))
    carry(m,.8,(.04,-.13,.085),(0,.03,.29))
    return m

def bibi():
    m=Model('비비 · 바다유리를 쥔 황갈색 수달');m.joint('Actor');body=m.joint('Body','Actor',(0,.235,0))
    F='d3af90'; CREAMY='f0ddc6'; DARK='b98f77'
    # A longer body than the others and a thick tail that rests on the ground behind.
    torso=(Blend(ell((0,.02,0),(.200,.246,.180))).add(ell((0,.185,0),(.158,.130,.146)),.10)
           .add(strand([(0,-.06,-.13),(.045,-.125,-.285),(.125,-.165,-.405)],[.088,.070,.034]),.06))
    body.sculpt(torso,F,.0175)
    body.sticker(torso,(0,.03,0),.110,.190,CREAMY,rings=7)
    head=m.joint('Head','Body',(0,.385,.015))
    skull=(Blend(ell((0,0,0),(.290,.224,.232)))
           .add(ell((-.182,-.074,.066),(.118,.094,.110)),.11).add(ell((.182,-.074,.066),(.118,.094,.110)),.11)
           .add(ball((-.222,.150,-.02),.060),.03).add(ball((.222,.150,-.02),.060),.03))
    head.sculpt(skull,F,.0175)
    for s in (-1,1):head.sculpt(ell((s*.226,.152,.024),(.030,.030,.018)),DARK,.0095,fine=True)
    muzzle=ell((0,-.078,.172),(.150,.084,.086))
    head.sculpt(muzzle,CREAMY,.011)
    snout=Blend(skull).add(muzzle)
    face(m,'Head',(0,.016,.002),.292,.222,'bibi',snout)
    head.decal(oval(0,-.036,.028,.018,2.6),'6b4f48',Skin(snout,(0,0,0)),(0,0,0),.004)
    for s in (-1,1):
        for x,y in [(.076,-.070),(.098,-.094)]:head.decal(oval(s*x,y,.0062,.0062),'a5806c',Skin(snout,(0,0,0)),(0,0,0),.004,2)
    paws(m,F,(.190,.150,0),(.040,-.146,.022),(.064,.068))
    # the green sea glass kept in the left paw
    m.art[m.lookup['ArmL']].sculpt(ell((-.034,-.152,.076),(.046,.036,.020),(.2,0,.3)),'86c2a8',.0095,fine=True)
    soles(m,'c8a283',(.108,.125,.005),(.090,.078,.120))
    carry(m,.85,(.04,-.15,.08),(0,.06,.27))
    return m

def podo():
    m=Model('포도 · 푸른 목도리를 두른 회보랏빛 펭귄');m.joint('Actor');body=m.joint('Body','Actor',(0,.225,0))
    G='a39bad'; CREAMY='f8ecd9'; ORANGE='e9a15f'; STRIPE='a9c8de'
    torso=Blend(ell((0,.03,0),(.214,.250,.194))).add(ell((0,.205,0),(.166,.130,.150)),.10)
    body.sculpt(torso,G,.0175)
    body.sticker(torso,(0,.0,0),.128,.212,CREAMY,rings=7)
    # The scarf goes once round the neck and one end hangs down the front, with pale stripes across it.
    wrap=(Blend(squeezed(ring((0,.262,.006),.150,.050),(1,1,.94)))
          .add(squeezed(limb((-.075,.235,.150),(-.105,.075,.176),.050,.046),(1,1,.5),(0,0,.165)),.012))
    body.sculpt(wrap,'6d94b5',.012)
    for yy in (.104,.160):
        t=(.235-yy)/.160
        body.sculpt(slab((-.075-.030*t,yy,.165+(.150+.026*t-.165)*.5),(.057,.0125,.031),.0105,(0,0,.18)),STRIPE,.011,fine=True)
    body.cord([(.198*S(TAU*i/36),.262,.006+.186*C(TAU*i/36)) for i in range(37)],.0095,STRIPE)
    head=m.joint('Head','Body',(0,.385,.012))
    skull=(Blend(ell((0,0,0),(.262,.232,.226)))
           .add(ell((-.158,-.080,.056),(.106,.092,.102)),.10).add(ell((.158,-.080,.056),(.106,.092,.102)),.10))
    head.sculpt(skull,G,.0175)
    # A pale face in the shape of a heart, and a small beak.
    for x,y,ru,rv in [(-.086,-.004,.116,.120),(.086,-.004,.116,.120),(0,-.082,.150,.088)]:
        head.sticker(skull,(x,y,0),ru,rv,CREAMY,lift=.0045)
    beak=squeezed(limb((0,-.050,.205),(0,-.060,.268),.042,.012),(1,.72,1),(0,-.055,.2))
    head.sculpt(beak,ORANGE,.0095,fine=True)
    front=Blend(lambda P:skull(P)-.0055).add(beak)
    face(m,'Head',(0,.018,.002),.262,.226,'podo',front)
    paws(m,G,(.205,.165,0),(.066,-.185,-.005),(.070,.040),flat=(.58,1,1.2))
    soles(m,ORANGE,(.105,.085,.030),(.100,.042,.140))
    carry(m,.85,(.06,-.18,.07),(0,.05,.28))
    return m

RESIDENTS=[('mugi',mugi),('bami',bami),('nabi',nabi),('dori',dori),('tori',tori),('nunu',nunu),('bibi',bibi),('dot',dot),('podo',podo),('sori',sori)]

def animate(m):
    """Named, editable sample clips in the exported GLB. Runtime blends the same joints."""
    is_snail='Shell' in m.lookup; acorn='Cap' in m.lookup; head='Head' in m.lookup
    y=m.nodes[m.lookup['Body']]['translation'][1]
    rest_t={n['name']:n['translation'] for n in m.nodes}
    rest_q={n['name']:n.get('rotation',[0,0,0,1]) for n in m.nodes}
    def frames(name,path,values,at=None):return (name,path,values,at)
    def rotations(name,angles,at=None):return frames(name,'rotation',[qmul(rest_q[name],quat(*v)) for v in angles],at)
    def moves(name,offsets,at=None):return frames(name,'translation',[add(rest_t[name],list(o)) for o in offsets],at)
    def pos(values,at=None):return frames('Body','translation',[[0,y+v,0] for v in values],at)
    def arms(angles,at=None,sides=('L','R')):
        # x lifts the arm forward (negative), z raises it outward on either side.
        return [rotations('Arm'+side,[(a,b*s,c*s) for a,b,c in angles],at) for side,s in [('L',-1),('R',1)] if side in sides]
    def look(angles,at=None,scale=1):
        # The head turns; Tori has no neck, so her whole body bows or turns and the face slides a little.
        if head:return [rotations('Head',[(a*scale,b*scale,c*scale) for a,b,c in angles],at)]
        return [rotations('Body',[(a*.5,b*.55,c*.7) for a,b,c in angles],at),
                rotations('Face',[(a*.35,b*.32,0) for a,b,c in angles],at)]
    m.add_clip('idle',3.2,[pos([0,.008,0]),rotations('Body',[(0,0,0),(-.014,0,-.01),(0,0,0)])])
    # Walking is read from about 45 px: two clear bounces a stride, a sway and feet that swap.
    if is_snail:
        walk=[pos([0,.006,0,.006,0]),rotations('Body',[(.02,0,0),(.03,.03,.02),(.02,0,0),(.03,-.03,-.02),(.02,0,0)]),
              rotations('Head',[(0,0,0),(-.06,.06,.03),(0,0,0),(-.06,-.06,-.03),(0,0,0)]),
              rotations('Shell',[(0,0,0),(.04,0,.035),(0,0,0),(.04,0,-.035),(0,0,0)])]
    else:
        walk=[pos([0,.034,0,.034,0]),rotations('Body',[(.05,0,0),(.07,.05,.065),(.05,0,0),(.07,-.05,-.065),(.05,0,0)])]
        if head:walk.append(rotations('Head',[(-.04,0,0),(-.05,-.04,-.05),(-.04,0,0),(-.05,.04,.05),(-.04,0,0)]))
        if acorn:walk.append(rotations('Cap',[(0,0,0),(-.05,0,.04),(0,0,0),(-.05,0,-.04),(0,0,0)]))
    for side,s in [('L',-1),('R',1)]:
        if not is_snail:walk.append(rotations('Foot'+side,[(a*s,0,0) for a in [0,.55,0,-.55,0]]))
        walk.append(rotations('Arm'+side,[(a*s,0,.12*s) for a in [0,-.5,0,.5,0]]))
    m.add_clip('walk',.80,walk)
    m.add_clip('turn',.48,[rotations('Actor',[(0,0,0),(0,.68,0),(0,1.55,0)])])
    # Arms are short: when they wave or cheer the shoulder lifts out so the paw clears the head or cap.
    arm_lift={'snail':(.03,.07,.02),'acorn':(.07,.09,.02),'animal':(.075,.09,.02)}['snail' if is_snail else 'acorn' if acorn else 'animal']
    def reach(sides,ks,at=None):
        return [moves('Arm'+side,[(arm_lift[0]*s*k,arm_lift[1]*k,arm_lift[2]*k) for k in ks],at) for side,s in [('L',-1),('R',1)] if side in sides]
    def scales(name,values,at=None):return frames(name,'scale',[list(v) for v in values],at)
    def antennae(angles,at=None,sides=('L','R')):
        # x tips an antenna forward, z swings it outward on either side.
        if not is_snail:return []
        return [rotations('Antenna'+side,[(a,b*s,-c*s) for a,b,c in angles],at) for side,s in [('L',-1),('R',1)] if side in sides]
    wave=[rotations('ArmR',[(0,0,0),(-.3,0,1.7),(-.38,0,2.35),(-.3,0,1.68),(-.37,0,2.3),(0,0,0)])]
    wave+=reach('R',[0,1,1,1,1,0])+antennae([(0,0,0),(-.2,0,.7),(-.2,0,.2),(-.2,0,.75),(-.2,0,.25),(0,0,0)],None,('R',))
    wave+=[rotations('Cap',[(0,0,0),(-.1,0,-.12),(-.1,0,-.1),(-.1,0,-.12),(-.1,0,-.1),(0,0,0)])] if acorn else []
    m.add_clip('wave',1.32,wave)
    # Sitting: the seat lifts the actor by 3/4 of its height, so the rump settles on it,
    # the feet come forward off the edge and the body leans back.
    if is_snail:
        sit_end=dict(body=.07,lean=-.11,feet=None,arm=(-.35,0,.15))
        sit=[pos([0,.03,.07],[0,.45,1]),rotations('Body',[(0,0,0),(.08,0,0),(-.11,0,0)],[0,.45,1]),
             rotations('Head',[(0,0,0),(-.04,0,0),(.09,0,0)],[0,.45,1]),rotations('Shell',[(0,0,0),(0,0,0),(.07,0,0)],[0,.45,1])]
    else:
        sit_end=dict(body=-.04 if acorn else .03,lean=-.12,feet=(-1.05,.0 if acorn else -.01,.17 if acorn else .15),arm=(-.55,0,.12))
        lift=sit_end['body']
        sit=[pos([0,-.05,lift],[0,.45,1]),rotations('Body',[(0,0,0),(.12,0,0),(-.12,0,0)],[0,.45,1])]
        fr,fy,fz=sit_end['feet']
        for side,s in [('L',-1),('R',1)]:
            sit.append(rotations('Foot'+side,[(0,0,0),(-.5,0,0),(fr,0,0)],[0,.45,1]))
            sit.append(moves('Foot'+side,[(0,0,0),(0,.02,fz*.5),(0,fy,fz)],[0,.45,1]))
        if head:sit.append(rotations('Head',[(0,0,0),(.05,0,0),(.06,0,0)],[0,.45,1]))
    sit+=arms([(0,0,0),(-.3,0,.2),sit_end['arm']],[0,.45,1])
    m.add_clip('sit',.6,sit)
    # Standing up: lean forward over the feet, push up with a little hop, settle.
    if is_snail:
        rise=[pos([.07,.08,.02,0],[0,.35,.7,1]),rotations('Body',[(-.11,0,0),(.2,0,0),(.03,0,0),(0,0,0)],[0,.35,.7,1]),
              rotations('Head',[(.09,0,0),(-.08,0,0),(0,0,0),(0,0,0)],[0,.35,.7,1]),
              rotations('Shell',[(.07,0,0),(-.05,0,0),(.02,0,0),(0,0,0)],[0,.35,.7,1])]
    else:
        lift=sit_end['body']
        rise=[pos([lift,lift-.02,.035,0],[0,.35,.7,1]),rotations('Body',[(-.12,0,0),(.3,0,0),(.04,0,0),(0,0,0)],[0,.35,.7,1])]
        fr,fy,fz=sit_end['feet']
        for side,s in [('L',-1),('R',1)]:
            rise.append(rotations('Foot'+side,[(fr,0,0),(-.15,0,0),(0,0,0),(0,0,0)],[0,.35,.7,1]))
            rise.append(moves('Foot'+side,[(0,fy,fz),(0,0,.03),(0,0,0),(0,0,0)],[0,.35,.7,1]))
        if head:rise.append(rotations('Head',[(.06,0,0),(-.12,0,0),(0,0,0),(0,0,0)],[0,.35,.7,1]))
    rise+=arms([sit_end['arm'],(.35,0,.3),(0,0,.1),(0,0,0)],[0,.35,.7,1])
    m.add_clip('rise',.6,rise)
    low=.04 if is_snail else .10
    m.add_clip('sleep',2.7,[pos([-low,-low-.008,-low]),rotations('Body',[(.16,0,-.10),(.18,0,-.11),(.16,0,-.10)])])
    # Tend: crouch and work the ground with alternating hands.
    k=[0,.25,.5,.75,1]
    if is_snail:
        tend=[pos([-.01]*5,k),rotations('Body',[(.08,0,0)]*5,k),
              rotations('Head',[(.5,.12,0),(.58,.1,.04),(.5,-.1,0),(.58,-.12,-.04),(.5,.12,0)],k)]
    else:
        tend=[pos([-.06,-.07,-.06,-.07,-.06],k),rotations('Body',[(.3,.06,0),(.33,.03,.02),(.3,-.06,0),(.33,-.03,-.02),(.3,.06,0)],k)]
        if head:tend.append(rotations('Head',[(.3,.1,0),(.34,.1,0),(.3,-.1,0),(.34,-.1,0),(.3,.1,0)],k))
        else:tend.append(rotations('Face',[(.12,0,0)]*5,k))
        for side,s in [('L',-1),('R',1)]:tend.append(rotations('Foot'+side,[(-.25,0,0)]*5,k))
    tend.append(rotations('ArmR',[(-1.0,0,-.15),(-1.35,0,-.25),(-1.0,0,-.15),(-1.15,0,-.2),(-1.0,0,-.15)],k))
    tend.append(rotations('ArmL',[(-1.15,0,.2),(-1.0,0,.15),(-1.35,0,.25),(-1.0,0,.15),(-1.15,0,.2)],k))
    m.add_clip('tend',2.4,tend)
    # Read: an open book held at the chest; the eyes run along a line, then a small nod for the next one.
    k=[0,.3,.45,.55,.85,1]
    hold=(-1.0,0,-.3) if not is_snail else (-.9,0,-.35)
    read=look([(.3,-.12,0),(.3,.1,0),(.36,.1,0),(.3,-.12,0),(.3,.1,0),(.3,-.12,0)],k)
    read+=arms([hold]*6,k)
    if not head:read=[r for r in read if r[0]!='Body']+[rotations('Body',[(.08,-.04,0),(.08,.04,0),(.1,.04,0),(.08,-.04,0),(.08,.04,0),(.08,-.04,0)],k)]
    m.add_clip('read',4.0,read)
    # Sip (seated by default): the cup comes up to the mouth now and then, the head meets it.
    k=[0,.28,.36,.58,.68,1]; cup_rest=(-.5,0,-.05); cup_up=(-1.35,0,-.45)
    sip=[rotations('ArmR',[cup_rest,cup_rest,cup_up,cup_up,cup_rest,cup_rest],k),
         rotations('ArmL',[(-.45,0,.1)]*6,k),
         rotations('Cup',[(.5,0,.05),(.5,0,.05),(.85,0,.45),(.85,0,.45),(.5,0,.05),(.5,0,.05)],k)]
    sip+=look([(0,0,0),(0,0,0),(-.06,.3,-.06),(-.08,.3,-.06),(0,0,0),(0,0,0)],k)
    m.add_clip('sip',5.0,sip)
    # Look: standing and gazing, small turns of the head.
    k=[0,.15,.4,.55,.85,1]
    m.add_clip('look',6.0,look([(0,0,0),(-.1,.4,.03),(-.12,.42,.05),(.04,-.32,-.02),(.04,-.3,0),(0,0,0)],k)+
               [pos([0,.006,.006,0,0,0],k)])
    # One-shot gestures. The runtime adds them on top of any action with a soft start and end.
    k=[0,.25,.5,.72,1]
    m.add_clip('gesture_nod',1.0,look([(0,0,0),(.48,0,0),(.06,0,0),(.42,0,0),(0,0,0)],k)+
               antennae([(0,0,0),(.35,0,0),(-.1,0,0),(.3,0,0),(0,0,0)],k)+
               ([rotations('Cap',[(0,0,0),(.14,0,0),(-.02,0,0),(.12,0,0),(0,0,0)],[0,.3,.55,.78,1])] if acorn else []))
    k=[0,.18,.4,.6,.8,1]
    m.add_clip('gesture_shake',1.1,look([(0,0,0),(0,.5,0),(0,-.5,0),(0,.4,0),(0,-.3,0),(0,0,0)],k)+
               antennae([(0,0,0),(0,0,-.25),(0,0,.3),(0,0,-.2),(0,0,.15),(0,0,0)],k))
    k=[0,.18,.5,.8,1]
    m.add_clip('gesture_point',1.6,arms([(0,0,0),(-1.3,0,.75),(-1.22,0,.75),(-1.3,0,.75),(0,0,0)],k,('R',))+
               reach('R',[0,.6,.6,.6,0],k)+antennae([(0,0,0),(-.5,0,.35),(-.5,0,.35),(-.5,0,.35),(0,0,0)],k,('R',))+
               look([(0,0,0),(-.05,.3,0),(-.05,.3,0),(-.05,.3,0),(0,0,0)],k))
    k=[0,.3,.45,.75,1]
    pick=arms([(0,0,0),(-1.0,0,.12),(-.95,0,.05),(-1.3,0,-.3),(0,0,0)],k,('R',))
    if is_snail:pick+=[rotations('Head',[(0,0,0),(.5,.1,0),(.5,.1,0),(-.05,0,0),(0,0,0)],k),rotations('Body',[(0,0,0),(.1,0,0),(.1,0,0),(0,0,0),(0,0,0)],k)]
    else:
        pick+=[pos([0,-.06,-.06,0,0],k),rotations('Body',[(0,0,0),(.4,0,0),(.42,0,0),(.05,0,0),(0,0,0)],k)]
        if head:pick.append(rotations('Head',[(0,0,0),(.3,0,0),(.3,0,0),(-.08,0,0),(0,0,0)],k))
    m.add_clip('gesture_pick',1.6,pick)
    k=[0,.25,.7,1]
    m.add_clip('gesture_sip',2.0,[rotations('ArmR',[(0,0,0),cup_up,cup_up,(0,0,0)],k),
               rotations('Cup',[(0,0,0),(.85,0,.45),(.85,0,.45),(0,0,0)],k)]+look([(0,0,0),(-.07,.3,-.06),(-.08,.3,-.06),(0,0,0)],k))
    k=[0,.35,.65,1]
    stretch=arms([(0,0,0),(-.2,0,2.6),(-.25,0,2.75),(0,0,0)],k)+[pos([0,.03,.035,0],k)]+reach('LR',[0,1,1,0],k)
    stretch+=[scales('Body',[(1,1,1),(.95,1.1,.95),(.94,1.12,.94),(1,1,1)],k)]+antennae([(0,0,0),(-.35,0,.15),(-.35,0,.15),(0,0,0)],k)
    stretch+=look([(0,0,0),(-.22,0,0),(-.22,0,0),(0,0,0)],k) if head else [rotations('Body',[(0,0,0),(-.09,0,0),(-.1,0,0),(0,0,0)],k),
              rotations('Face',[(0,0,0),(-.12,0,0),(-.12,0,0),(0,0,0)],k),rotations('Cap',[(0,0,0),(-.1,0,0),(-.1,0,0),(0,0,0)],k)]
    m.add_clip('gesture_stretch',1.8,stretch)
    k=[0,.3,.7,1]
    m.add_clip('gesture_yawn',2.0,arms([(0,0,0),(-1.3,0,-.4),(-1.3,0,-.4),(0,0,0)],k,('R',))+
               look([(0,0,0),(-.2,0,.05),(-.22,0,.06),(0,0,0)],k)+[pos([0,.012,.012,0],k)])
    k=[0,.22,.45,.68,1]
    cheer=arms([(0,0,0),(-.3,0,2.4),(-.2,0,1.7),(-.3,0,2.5),(0,0,0)],k)+reach('LR',[0,1,.7,1,0],k)
    cheer+=[moves('Actor',[(0,0,0),(0,.08,0),(0,0,0),(0,.08,0),(0,0,0)],k),
            scales('Body',[(1,1,1),(.96,1.07,.96),(1.05,.93,1.05),(.96,1.07,.96),(1,1,1)],k)]
    cheer+=look([(0,0,0),(-.12,0,0),(-.04,0,0),(-.12,0,0),(0,0,0)],k)+antennae([(0,0,0),(-.3,0,.6),(0,0,.2),(-.3,0,.65),(0,0,0)],k)
    if acorn:cheer.append(moves('Cap',[(0,0,0),(0,.07,0),(0,0,0),(0,.07,0),(0,0,0)],[0,.3,.5,.76,1]))
    m.add_clip('gesture_cheer',1.2,cheer)

def export(m):
    blob=bytearray(); views=[]; accessors=[]; meshes=[]; anims=[]
    def acc(items,typ,component,fmt,target=None,bounds=False):
        while len(blob)%4:blob.append(0)
        off=len(blob)
        for v in items:
            seq=v if isinstance(v,(tuple,list)) else [v]
            blob.extend(struct.pack('<'+fmt*len(seq),*seq))
        view={'buffer':0,'byteOffset':off,'byteLength':len(blob)-off}
        if target:view['target']=target
        views.append(view)
        ax={'bufferView':len(views)-1,'componentType':component,'count':len(items),'type':typ}
        if bounds:
            axis=zip(*items) if isinstance(items[0],(tuple,list)) else [items]
            axis=[list(z) for z in axis];ax.update(min=[min(z) for z in axis],max=[max(z) for z in axis])
        if typ=='VEC4' and component==5121:ax['normalized']=True
        accessors.append(ax);return len(accessors)-1
    for node,art in zip(m.nodes,m.art):
        if not art.p:continue
        pa=acc(art.p,'VEC3',5126,'f',34962,True);na=acc(art.n,'VEC3',5126,'f',34962)
        assert len(art.p)<65536,(node['name'],len(art.p))
        ca=acc(art.c,'VEC4',5121,'B',34962)
        ia=acc(art.idx,'SCALAR',5123,'H',34963)
        node['mesh']=len(meshes);meshes.append({'name':node['name'],'primitives':[{'attributes':{'POSITION':pa,'NORMAL':na,'COLOR_0':ca},'indices':ia,'material':0}]})
    # Animation keys share one buffer view, and tracks with the same key times share one input accessor.
    while len(blob)%4:blob.append(0)
    anim_start=len(blob); views.append({'buffer':0,'byteOffset':anim_start,'byteLength':0}); anim_view=len(views)-1
    def key_acc(items,typ,bounds=False):
        off=len(blob)
        for v in items:
            seq=v if isinstance(v,(tuple,list)) else [v]
            blob.extend(struct.pack('<'+'f'*len(seq),*seq))
        ax={'bufferView':anim_view,'byteOffset':off-anim_start,'componentType':5126,'count':len(items),'type':typ}
        if bounds:ax.update(min=[min(items)],max=[max(items)])
        accessors.append(ax);return len(accessors)-1
    for name,duration,tracks in m.clips:
        samplers=[]; channels=[]; inputs={}
        for joint,path,values,at in tracks:
            times=[duration*f for f in at] if at else [i*duration/(len(values)-1) for i in range(len(values))]
            assert len(times)==len(values),(name,joint)
            key=tuple(round(t,6) for t in times)
            if key not in inputs:inputs[key]=key_acc(times,'SCALAR',True)
            samplers.append({'input':inputs[key],'output':key_acc(values,'VEC3' if path in ('translation','scale') else 'VEC4')})
            channels.append({'sampler':len(samplers)-1,'target':{'node':m.lookup[joint],'path':path}})
        anims.append({'name':name,'samplers':samplers,'channels':channels})
    views[anim_view]['byteLength']=len(blob)-anim_start
    while len(blob)%4:blob.append(0)
    # Export closed eyelids hidden. Runtime dilates them when the pose calls for it.
    for node in m.nodes:
        if node['name'].startswith('Lid'):node['scale']=[.00001,.00001,.00001]
        # Other expression parts and hand props are hidden the same way; a stock viewer opens the plain face.
        extra=node.get('extras',{})
        if 'prop' in extra or (extra.get('face') and node['name']!='Mouth_plain'):node['scale']=[.00001]*3
    if m.name=='내 동물 주민':
        # A stock editor opens the same default avatar seen on entering the game.
        default={'species':'rabbit','outfit':'overalls','face':'round','hair':'smooth','accessory':'none'}
        for n in m.nodes:
            if any(default[k]!=v for k,v in n.get('extras',{}).get('when',{}).items()):n['scale']=[.00001]*3
    else:
        m.nodes[0]['scale']=[1.065,1.04,1.045] if m.name.startswith('토리') else [1.04,1.09,1.03]
    doc={'asset':{'version':'2.0','generator':'Kkuljam clay character studio'},'scene':0,'scenes':[{'name':m.name,'nodes':[0]}],
         'nodes':m.nodes,'meshes':meshes,'materials':[{'name':'Soft painted clay','doubleSided':True,'pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':1}}],
         'animations':anims,'buffers':[{'byteLength':len(blob)}],'bufferViews':views,'accessors':accessors}
    # Short float text: node transforms to 7 significant digits, accessor bounds exact to float32.
    f32=lambda x:float('%.9g'%struct.unpack('<f',struct.pack('<f',x))[0])
    for a in accessors:
        for k in ('min','max'):
            if k in a and a['componentType']==5126:a[k]=[f32(v) for v in a[k]]
    for n in m.nodes:
        for k in ('translation','rotation','scale'):
            if k in n:n[k]=[float('%.7g'%v) for v in n[k]]
    js=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode()
    js+=b' '*(-len(js)%4)
    return b'glTF'+struct.pack('<II',2,28+len(js)+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+bytes(blob)

def main():
    data={}
    only=set(sys.argv[sys.argv.index('--only')+1].split(',')) if '--only' in sys.argv else None
    for id,make in RESIDENTS+[('player',player)]:
        if only and id not in only:continue
        m=make()
        if not PLAIN:m.bake()
        animate(m);payload=export(m)
        (HERE/(id+'.glb')).write_bytes(payload);data[id]=base64.b64encode(payload).decode()
        print(id,len(payload),'bytes',sum(len(c.idx)//3 for c in m.art),'triangles')
    APP.mkdir(parents=True,exist_ok=True)
    (APP/'actor-data.js').write_text('/* Generated by art source build_residents.py. Each entry is an entire editable glTF 2.0 binary. */\nwindow.Kkul3ActorGLB='+json.dumps(data,separators=(',',':'))+';\n','utf8')
if __name__=='__main__':main()
