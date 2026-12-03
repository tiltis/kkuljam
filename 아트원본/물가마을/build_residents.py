"""Original metre-scale models for Kkuljam. Run with Python 3: no DCC or network required.
The GLBs use standard glTF meshes, vertex colours, articulated node hierarchies and
editable animation channels. Z is forward, Y is up, both feet rest at Y=0.
"""
import base64
import json
import math
import struct
import sys
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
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

def quat(x=0,y=0,z=0):
    a,b,c=[v*.5 for v in (x,y,z)]
    return [S(a)*C(b)*C(c)+C(a)*S(b)*S(c), C(a)*S(b)*C(c)-S(a)*C(b)*S(c),
            C(a)*C(b)*S(c)+S(a)*S(b)*C(c), C(a)*C(b)*C(c)-S(a)*S(b)*S(c)]

def qmul(a,b):
    ax,ay,az,aw=a; bx,by,bz,bw=b
    q=[aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz]
    k=math.sqrt(sum(v*v for v in q)); return [v/k for v in q]

class Clay:
    def __init__(self):
        self.p=[]; self.n=[]; self.c=[]; self.idx=[]
    def piece(self,points,triangles,ink,smooth=True):
        if not smooth:
            for a,b,c in triangles:
                self.piece([points[j] for j in (a,b,c)],[(0,1,2)],ink)
            return
        offset=len(self.p); normals=[[0,0,0] for _ in points]
        for a,b,c in triangles:
            face=cross(sub(points[b],points[a]),sub(points[c],points[a]))
            for i in (a,b,c): normals[i]=add(normals[i],face)
            self.idx.extend(offset+i for i in (a,b,c))
        self.p.extend(points); self.n.extend(map(norm,normals))
        self.c.extend([rgb(ink)]*len(points))
    def rings(self,sections,ink,n=16,smooth=True):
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
    def oval(self,x,y,z,rx,ry,rz,ink,n=14,r=8,tilt=0):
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
    def tube(self,centres,radii,ink,n=7):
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
    def patch(self,pts,ink):
        self.piece(pts,[(0,i,i+1) for i in range(1,len(pts)-1)],ink,False)
    def stamp(self,x,y,z,w,h,ink,slant=0,pitch=0):
        # Cut-paper pixels lie tangent to the surface rather than float in front of it.
        corners=[(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]
        # A stamp is planar, so its four corners share one normal and can share vertices.
        self.piece([[x+u*w,y+v*h,z+u*w*slant+v*h*pitch] for u,v in corners],[(0,1,2),(0,2,3)],ink)
    def slab(self,corners,thick,ink,edge=None):
        # A thin flat board (book cover, page) from four corners, thickness along the face normal.
        n=norm(cross(sub(corners[1],corners[0]),sub(corners[3],corners[0])))
        top=[add(c,mul(n,thick*.5)) for c in corners]; bot=[add(c,mul(n,-thick*.5)) for c in corners]
        self.quad(top,ink); self.quad(bot[::-1],edge or ink)
        for i in range(4):
            j=(i+1)%4; self.quad([bot[i],bot[j],top[j],top[i]],edge or ink)
    def quad(self,pts,ink):
        self.piece(pts,[(0,1,2),(0,2,3)],ink)

class Model:
    def __init__(self,name):
        self.name=name; self.nodes=[]; self.art=[]; self.lookup={}; self.clips=[]
    def joint(self,name,parent=None,at=(0,0,0),rot=None,when=None,extras=None):
        n={'name':name,'translation':list(at)}
        if rot:n['rotation']=quat(*rot)
        if when:n['extras']={'when':when}
        if extras:n.setdefault('extras',{}).update(extras)
        i=len(self.nodes)
        self.lookup[name]=i;self.nodes.append(n);self.art.append(Clay())
        if parent is not None:self.nodes[self.lookup[parent]].setdefault('children',[]).append(i)
        return self.art[i]
    def add_clip(self,name,duration,tracks):
        self.clips.append((name,duration,tracks))

def face(model,parent,at,wide,high,depth,style='tori'):
    # A different cheek shape, eye size and mouth spacing on each resident.
    f=model.joint('Face',parent,at)
    eye_w=.034 if style=='sori' else .044
    eye_h=.044 if style=='sori' else .056
    sep=wide*.405; eye_y=high*.11
    def z(x,y):return depth*math.sqrt(max(.02,1-(x/wide)**2-(y/high)**2))+.004
    def px(g,x,y,w,h,ink):
        g.stamp(x,y,z(x,y),w,h,ink,-x*depth/(wide*wide),-y*depth/(high*high))
    for side,sgn in [('L',-1),('R',1)]:
        x=sep*sgn; y=eye_y
        eye=model.joint('Eye'+side,'Face',(x,y,z(x,y)))
        # The eyes have a tiny warm reflected square and softly stepped corners.
        eye.stamp(0,0,.003,eye_w,eye_h,'493d43',-sgn*.22)
        eye.stamp(-sgn*.003,eye_h*.18,.006,eye_w*.68,eye_h*.54,'594047',-sgn*.22)
        eye.stamp(-eye_w*.17,eye_h*.27,.009,eye_w*.28,eye_w*.25,'fff1d5',-sgn*.22)
        lid=model.joint('Lid'+side,'Face',(x,y,z(x,y)))
        lid.stamp(0,0,.006,eye_w*1.28,.014,'56454b',-sgn*.22)
        lid.stamp(sgn*eye_w*.56,.009,.007,.014,.014,'56454b',-sgn*.22)
        cx=wide*.62*sgn; cy=-high*.20
        px(f,cx,cy,.061 if style=='tori' else .048,.029,'d99580' if style=='tori' else 'd9a9a2')
        px(f,cx-.023*sgn,cy+.014,.026,.018,'e7b29c')
    # Expression parts. Each is a separate node of flat pixels on the same surface; the runtime
    # shows one mouth and one eye shape at a time. Only the plain mouth is visible in the file.
    u=FACE_UNIT[style]; mouth=-.19*high
    def part(name,cx,cy,cells,lift=.006,unit=u,kind='face'):
        zc=z(cx,cy); j=model.joint(name,'Face',(cx,cy,zc),extras={'face':kind})
        for gx,gy,gw,gh,ink,*more in cells:
            x=cx+gx*unit; y=cy+gy*unit
            j.stamp(gx*unit,gy*unit,z(x,y)-zc+lift+(more[0] if more else 0),gw*unit,gh*unit,ink,
                    -x*depth/(wide*wide),-y*depth/(high*high))
    # The original three-pixel squiggle stays exactly where it was.
    part('Mouth_plain',0,mouth,[(-.013,0,.025,.014,'795650'),(.008,-.006,.018,.014,'795650'),
                                (.023,.004,.014,.012,'795650')],0,1,'mouth')
    M='795650'; D='6b4744'; T='e3918a'
    mouths={
        'smile':[(-2,.5,1,1,M),(-1,-.4,1,1,M),(0,-.6,1,1,M),(1,-.4,1,1,M),(2,.5,1,1,M)],
        'open':[(0,.5,5,1,D),(0,-.4,5,1,D),(0,-1.3,3,1,D),(0,-.9,3,1,T,.001)],
        'laugh':[(0,1,7,1,D),(0,0,7,1,D),(0,-1,5,1,D),(0,-1.9,3,1,D),(0,-1.2,3,1.4,T,.001)],
        'o':[(0,0,2,3,D),(0,0,3,2,D)],
        'frown':[(-2,-.5,1,1,M),(-1,.4,1,1,M),(0,.6,1,1,M),(1,.4,1,1,M),(2,-.5,1,1,M)],
        'wobble':[(-2,-.3,1,1,M),(-1,.4,1,1,M),(0,-.3,1,1,M),(1,.4,1,1,M),(2,-.3,1,1,M)],
        'hmm':[(.6,0,3,1,M),(2.6,.6,1,1,M)],
        'small':[(0,0,2,1,M)],
    }
    for key,cells in mouths.items():part('Mouth_'+key,0,mouth,cells,.002,kind='mouth')
    E='493d43'; B='5b4649'; P='ea998d'; H='cd7b72'; W='9fcde3'; L='f4fbff'
    for side,sgn in [('L',-1),('R',1)]:
        x=sep*sgn; y=eye_y
        # ^ ^ for a happy face, > < when laughing, a short brow bar that tilts for worry or surprise.
        part('Arc'+side,x,y,[(-1.6,-.6,1.1,1.1,E),(-.55,.4,1.1,1.1,E),(.55,.4,1.1,1.1,E),(1.6,-.6,1.1,1.1,E)],kind='eyes')
        part('Squeeze'+side,x,y,[(-.6*sgn,1,1.2,1.1,E),(.5*sgn,0,1.2,1.1,E),(-.6*sgn,-1,1.2,1.1,E)],kind='eyes')
        part('Brow'+side,x,y+eye_h*.5+u*1.6,[(0,0,3.2,1.15,B)],kind='brow')
        cx=wide*.62*sgn; cy=-high*.20
        part('Blush'+side,cx,cy,[(0,0,6.4,2.6,P),(0,0,4.8,3.6,P)]+
             [(k+.35,.55,.75,.8,H,.001) for k in (-1.7,0,1.7)]+[(k-.35,-.45,.75,.8,H,.001) for k in (-1.7,0,1.7)],.003,kind='blush')
    part('Tear',-sep,eye_y-eye_h*.95,[(0,0,1.5,2.2,W),(0,-1.4,1,1,W),(-.25,.3,.6,.7,L,.001)],kind='drop')
    part('Sweat',wide*.70,eye_y+eye_h*.75,[(0,0,1.7,2.1,W),(0,1.5,1,1.2,W),(-.3,-.1,.6,.8,L,.001)],kind='drop')

FACE_UNIT={'tori':.0148,'sori':.0116,'player':.014}

def cup(model,parent,at,k):
    # A small glazed tea cup held in the right hand, hidden until an action uses it.
    c=model.joint('Cup',parent,at,extras={'prop':'cup'})
    c.rings([(-.03*k,.026*k,.026*k,0,0),(-.02*k,.034*k,.034*k,0,0),(.02*k,.04*k,.04*k,0,0),(.03*k,.041*k,.041*k,0,0)],'7fa59a',12)
    c.rings([(.027*k,.035*k,.035*k,0,0),(.022*k,.0,.0,0,0)],'a8724a',12)
    c.tube([[.038*k,.012*k,0],[.058*k,.004*k,0],[.056*k,-.016*k,0],[.035*k,-.02*k,0]],[.008*k]*4,'6f948a',5)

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
    p.oval(0,0,0,.034*k,.028*k,.03*k,'a07a5c',10,5)
    p.oval(0,.018*k,0,.035*k,.014*k,.031*k,'7b5a47',10,4)
    p.tube([[0,.028*k,0],[.006*k,.042*k,-.003*k]],[.005*k,.003*k],'6a4d3c',5)

def tori():
    m=Model('토리 · 기울어진 도토리 모자');m.joint('Actor');body=m.joint('Body','Actor',(0,.15,0))
    body.rings([(-.092,.025,.025,0,.012),(-.032,.14,.13,0,.012),(.07,.255,.21,0,.008),
      (.20,.316,.261,0,0),(.34,.326,.272,0,0),(.46,.31,.26,0,0),(.56,.27,.22,0,0),
      (.625,.12,.12,0,0),(.638,.005,.005,0,0)],'e5ae77',20)
    # The leaf pinned to the left side of the coat is present in the original sprite.
    leaf=[[-.27,.175,.166],[-.228,.098,.193],[-.153,.075,.226],[-.165,.129,.233],[-.212,.168,.209]]
    body.patch(leaf,'739982');body.tube([[-.257,.165,.18],[-.222,.132,.208],[-.17,.092,.231]],[.006,.007,.002],'4f7969',5)
    face(m,'Body',(0,.275,.007),.326,.27,.272)
    # The cap rotates as one piece. Its shallow lip, two woven rings and bent woody
    # stalk are visible around the entire head, including from the rear.
    hat=m.joint('Cap','Body',(0,.508,0),(.015,-.04,.105))
    hat.rings([(-.049,.27,.238,0,0),(-.036,.342,.278,0,0),(-.012,.376,.307,0,0),
               (.033,.377,.31,0,0),(.055,.348,.286,0,0)],'916657',20)
    hat.rings([(.015,.36,.29,0,0),(.070,.369,.30,-.005,0),(.132,.321,.267,-.003,0),
               (.197,.219,.193,-.002,-.01),(.224,.075,.069,0,-.013),(.227,.002,.002,0,-.015)],'b38a65',20)
    for height,rx,rz,count,offset,ink in [(.078,.363,.294,14,0,'c99e76'),(.134,.307,.254,12,.14,'986f56')]:
        for i in range(count):
            a=TAU*i/count+offset; wid=.20
            p=[]
            for ang,dy in [(a-wid*.55,0),(a+.02,-.011),(a+wid*.60,.006),(a+.025,.017)]:
                p.append([(rx-1.18*dy)*S(ang)-.003,height+dy,(rz-1.04*dy)*C(ang)])
            hat.patch(p,ink)
    # Tiny staggered seed scales are integral to the acorn cup. In side light
    # they read as a few caramel-coloured pixels, with a darker seam below.
    for height,rx,rz,count,offset in [(.094,.352,.287,14,0),(.157,.287,.239,10,.16)]:
        for i in range(count):
            a=TAU*i/count+offset
            x=rx*S(a)-.004;z=rz*C(a)-.003
            hat.oval(x,height,z,.020,.012,.018,'c79a72',8,4,-.2*S(a))
    hat.tube([[.017,.198,-.024],[.029,.26,-.04],[.065,.31,-.045],[.117,.342,-.047],[.14,.355,-.048]],
             [.047,.041,.037,.031,.017],'835f4e',8)
    hat.oval(.126,.344,-.046,.032,.024,.027,'b58d65',8,4,-.4)
    for side,s in [('L',-1),('R',1)]:
        arm=m.joint('Arm'+side,'Body',(s*.265,.218,.016))
        arm.oval(s*.045,-.037,.02,.087,.129,.086,'dc9d6d',12,7,s*.28)
        arm.oval(s*.058,-.095,.056,.065,.065,.068,'edbc85',12,6)
        leg=m.joint('Foot'+side,'Actor',(s*.134,.112,.01))
        leg.oval(0,-.052,.033,.088,.058,.117,'ab775f',12,6)
    cup(m,'ArmR',(.05,-.10,.12),1.0); pebble(m,'ArmR',(.06,-.11,.11),1.0); book(m,'Body',(0,.05,.37),1.2,-.75)
    return m

def sori():
    m=Model('소리 · 찻집의 장밋빛 나선');m.joint('Actor');body=m.joint('Body','Actor',(0,.075,0))
    body.oval(0,.05,-.07,.248,.112,.434,'adbd9f',16,7)
    body.oval(0,.10,.117,.248,.137,.335,'c6cbad',18,8)
    # Wide flat foot tapers into a single rear tip.
    sole=m.joint('Sole','Body')
    sole.rings([(-.071,.04,.07,0,-.18),(-.050,.165,.36,0,-.08),(-.020,.249,.465,0,-.07),
                (.016,.249,.46,0,-.07),(.035,.225,.368,0,-.06)],'d9d8b6',20)
    head=m.joint('Head','Body',(0,.282,.249))
    head.oval(0,0,0,.235,.236,.21,'d7d9b7',18,9)
    face(m,'Head',(0,.012,.001),.235,.224,.212,'sori')
    for side,s in [('L',-1),('R',1)]:
        antenna=m.joint('Antenna'+side,'Head',(s*.099,.154,.007))
        antenna.tube([[0,0,0],[s*.024,.074,.009],[s*.049,.153,.016],[s*.074,.21,.033]],
                     [.033,.029,.024,.028],'a5b496',8)
        antenna.oval(s*.074,.214,.033,.051,.052,.048,'c4cbaa',12,6)
        antenna.oval(s*.069,.232,.057,.022,.016,.018,'e9d7b5',9,5)
    shell=m.joint('Shell','Body',(0,.355,-.148),(-.08,.035,0))
    shell.oval(0,0,0,.241,.317,.312,'bc949e',20,11)
    # Paired raised spirals run over the shell's flanks, following its ellipsoid.
    for s in (-1,1):
        pts=[];radii=[]
        for i in range(58):
            k=i/57; a=TAU*(1.64*k+.03);r=.024+.261*k
            y=r*S(a);z=r*C(a)
            x=.241*math.sqrt(max(.02,1-(y/.317)**2-(z/.312)**2))
            pts.append([s*(x+.002),y,z]);radii.append(.012+.010*k)
        shell.tube(pts,radii,'93747f',6)
        for k in range(5):
            a=.5+k*.32;r=.267;y=r*S(a);z=r*C(a);x=.244*math.sqrt(1-(y/.317)**2-(z/.312)**2)
            shell.oval(s*x,y,z,.012,.020,.021,'dab4b3',8,4)
    # Quiet resting hands; the right hand can rise while her foot stays grounded.
    for side,s in [('L',-1),('R',1)]:
        arm=m.joint('Arm'+side,'Body',(s*.174,.20,.245))
        arm.oval(s*.035,-.056,.036,.061,.091,.072,'c5c9a8',12,6,s*.35)
    cup(m,'ArmR',(.035,-.05,.09),.8); pebble(m,'ArmR',(.04,-.07,.08),.8); book(m,'Body',(0,.11,.50),.9,-.8)
    return m

# Player meshes share exactly the species, fur and clothing keys in KkulAvatar.
FUR='dec4a0'; SHADE='bd9b79'; CREAM='f8e5c3'; CLOTH='668e9e'; TRIM='abc4bd'
def player():
    m=Model('내 동물 주민');m.joint('Actor');body=m.joint('Body','Actor',(0,.23,0))
    body.oval(0,.037,0,.223,.24,.19,FUR,16,8)
    head=m.joint('Head','Body',(0,.355,.017))
    head.oval(0,0,0,.293,.259,.243,FUR,18,9)
    head.oval(0,-.072,.180,.142,.096,.078,CREAM,14,7)
    face(m,'Head',(0,.015,.002),.296,.24,.247,'player')
    head.stamp(0,-.049,.26,.040,.02,'73584d')
    for side,s in [('L',-1),('R',1)]:
        arm=m.joint('Arm'+side,'Body',(s*.197,.119,0))
        arm.oval(s*.03,-.075,.013,.079,.125,.077,FUR,12,7,s*.17)
        leg=m.joint('Foot'+side,'Actor',(s*.112,.145,0))
        leg.oval(0,-.057,.019,.089,.085,.122,FUR,12,6)
    cup(m,'ArmR',(.04,-.15,.08),.85); pebble(m,'ArmR',(.04,-.17,.07),.85); book(m,'Body',(0,.03,.27),1.0,-.7)
    # All optional parts live in the source GLB. The renderer selects only the saved choices.
    for species in ('rabbit','cat','bear','fox'):
        for side,s in [('L',-1),('R',1)]:
            ear=m.joint('Ear_'+species+'_'+side,'Head',(s*.154,.19,-.014),when={'species':species})
            if species=='rabbit':
                ear.oval(0,.132,-.013,.072,.206,.070,FUR,14,8,-s*.08)
                ear.oval(0,.151,.027,.038,.151,.034,'dea895',12,7,-s*.08)
            elif species=='bear':
                ear.oval(s*.035,.036,-.013,.103,.105,.076,FUR,14,7)
                ear.oval(s*.035,.040,.040,.061,.060,.023,'d9a49b',12,6)
            else:
                height=.207 if species=='fox' else .153
                ear.rings([(-.03,.111,.072,0,0),(.03,.102,.067,s*.012,0),
                           (height*.71,.054,.041,s*.045,-.004),(height,.008,.009,s*.065,-.01)],FUR,9)
                ear.patch([[s*.01,.018,.059],[s*.083,.010,.024],[s*.065,height*.78,.021]],'d8a197')
        tail=m.joint('Tail_'+species,'Body',(0,-.01,-.142),when={'species':species})
        if species=='fox':
            tail.tube([[.041,.006,-.028],[.146,.078,-.178],[.231,.149,-.24],[.274,.235,-.249]],
                      [.037,.085,.107,.070],FUR,12)
            tail.tube([[.253,.192,-.246],[.274,.239,-.252],[.274,.31,-.235],[.26,.35,-.232]],[.092,.072,.032,.006],CREAM,12)
        elif species=='cat':
            tail.tube([[0,0,-.038],[.096,.00,-.17],[.203,.075,-.203],[.225,.17,-.201],[.201,.206,-.172]],
                      [.045,.057,.054,.045,.037],FUR,9)
            tail.oval(.20,.208,-.172,.042,.041,.038,CREAM,10,5)
        else: tail.oval(.052,.008,-.062,.089,.096,.092,CREAM if species=='rabbit' else FUR,12,6)
    for outfit in ('overalls','knit','dress','raincoat','pajamas'):
        f=m.joint('Clothes_'+outfit,'Body',when={'outfit':outfit})
        f.rings([(-.186,.088,.076,0,0),(-.142,.194,.16,0,0),
                 (-.067,.25 if outfit in ('dress','raincoat') else .222,.189,0,0),
                 (.060,.222,.194,0,0),(.125,.194,.168,0,0),(.153,.143,.129,0,0)],CLOTH,18)
        if outfit=='overalls':
            f.stamp(0,.11,.177,.193,.105,'ebd9bb',0,-.35)
            for s in [-1,1]:
                f.tube([[s*.089,.16,-.095],[s*.095,.171,.015],[s*.088,.15,.105],[s*.079,.094,.184]],[.019]*4,CLOTH,5)
                f.stamp(s*.08,.079,.191,.028,.031,'ecc88f')
            f.stamp(0,-.003,.197,.093,.062,TRIM);f.stamp(0,.001,.20,.067,.034,CLOTH)
        elif outfit in ('knit','pajamas'):
            for yy in ([-.104,.104] if outfit=='knit' else [-.096,-.033,.030,.095]):
                rx=.224 if yy<.07 else .202
                rz=.192 if yy<.07 else .174
                f.rings([(yy,rx,rz,0,0),(yy+.017,rx,rz,0,0)],TRIM,18)
        elif outfit=='dress':
            for x,y,z in [(-.107,-.081,.17),(.106,-.11,.16),(.01,.06,.193)]:
                for i in range(4):f.oval(x+.012*C(i*PI/2),y+.014*S(i*PI/2),z,.011,.012,.007,TRIM,6,4)
                f.stamp(x,y,z+.009,.013,.014,'e9cb87')
        else:
            f.stamp(0,-.006,.197,.012,.147,TRIM)
            for yy in [-.061,.016,.083]:f.stamp(.022,yy,.199,.018,.018,'ebcd91')
    for key in ('tuft','wave'):
        part=m.joint('Hair_'+key,'Head',when={'hair':key})
        if key=='wave':part.oval(-.022,.176,.10,.158,.078,.099,SHADE,14,7,.25)
        else:
            for s in [-1,0,1]:
                part.tube([[s*.049,.199,.068],[s*.050+.018,.244,.077],[s*.052+.035,.285-.014*abs(s),.058]],[.048,.038,.005],FUR,7)
    marks=m.joint('Freckles','Head',when={'face':'freckle'})
    for sign in (-1,1):
        for x,y in [(.183,-.056),(.206,-.072),(.154,-.083)]:
            marks.stamp(sign*x,y,.245*math.sqrt(1-(x/.293)**2-(y/.259)**2)+.012,.014,.012,'966e5d',-sign*.56)
    patch=m.joint('FacePatch','Head',when={'face':'patch'})
    patch.oval(-.116,.038,.19,.083,.095,.045,SHADE,12,6,.32)
    for key in ('ribbon','sprig','acorn'):
        a=m.joint('Accessory_'+key,'Body' if key=='acorn' else 'Head',when={'accessory':key})
        if key=='acorn':
            a.tube([[-.149,.155,.111],[0,.029,.197],[.141,-.090,.157]],[.014]*3,'8d6b50',6)
            a.oval(.139,-.085,.16,.075,.085,.042,'c28e5f',12,6)
            a.oval(.139,-.048,.165,.082,.043,.047,'855f4e',12,6)
        elif key=='ribbon':
            for s in [-1,1]:a.oval(.157+.044*s,.169,.125,.051,.037,.031,'b17278',12,6,-s*.48)
            a.oval(.157,.169,.149,.027,.024,.018,'e3a29c',10,5)
        else:
            a.tube([[.159,.12,.151],[.177,.192,.119],[.192,.241,.083]],[.011,.009,.004],'587a63')
            a.oval(.213,.204,.113,.048,.023,.024,'8ca46c',10,5,.57)
            a.oval(.15,.199,.117,.032,.02,.028,'b1c587',10,5,-.42)
    return m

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
        ca=acc([c+[255] for c in art.c],'VEC4',5121,'B',34962)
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
    for id,make in [('tori',tori),('sori',sori),('player',player)]:
        m=make();animate(m);payload=export(m)
        (HERE/(id+'.glb')).write_bytes(payload);data[id]=base64.b64encode(payload).decode()
        print(id,len(payload),'bytes',sum(len(c.idx)//3 for c in m.art),'triangles')
    APP.mkdir(parents=True,exist_ok=True)
    (APP/'actor-data.js').write_text('/* Generated by art source build_residents.py. Each entry is an entire editable glTF 2.0 binary. */\nwindow.Kkul3ActorGLB='+json.dumps(data,separators=(',',':'))+';\n','utf8')
if __name__=='__main__':main()
