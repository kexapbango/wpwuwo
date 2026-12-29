# Crow servant sheets (assets/fx/crow_*.png). Run: pip install numpy pillow scipy, then python3 liquid_crow.py (writes into ./out)
import os, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
C,S=256,4; N=C*S; OUT='out'; os.makedirs(OUT,exist_ok=True)
INK=(12,3,14); RIM=(232,36,132); LIT=(255,120,190); FAR=(140,10,84); BODY_C=(24,6,28); IN=(88,10,70); PALE=(180,32,116)
def tile(seed,sig):
    a=nd.gaussian_filter(np.random.default_rng(seed).random((N,N)).astype(np.float32),sig*S,mode='wrap'); return (a-a.mean())/a.std()
F1,F2,DX,DY=tile(31,9),tile(32,4),tile(5,6),tile(6,6)
YY,XX=np.mgrid[0:N,0:N].astype(np.float32)
P=lambda v:[((128+x)*S,(128+y)*S) for x,y in v]
def catmull(p,n=14):
    out=[]; L=len(p)
    for i in range(L):
        a,b,c,d=(np.array(p[(i+k-1)%L],float) for k in range(4))
        for t in np.linspace(0,1,n,False):
            out.append(tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return out
def tongue(d,p0,p1,p2,w):
    a,b,c=map(np.array,(p0,p1,p2)); L=[]; R=[]
    for t in np.linspace(0,1,40):
        q=(1-t)**2*a+2*(1-t)*t*b+t*t*c; v=2*(1-t)*(b-a)+2*t*(c-b); n=np.array([-v[1],v[0]])/(np.linalg.norm(v)+1e-6)
        h=w*(1-t)**.8+.9; L.append(q+n*h); R.append(q-n*h)
    d.polygon(P(L+R[::-1]),fill=255)
def ell(d,x,y,rx,ry): d.ellipse(P([(x-rx,y-ry),(x+rx,y+ry)]),fill=255)
BODY=[(-34,4),(-14,-13),(10,-18),(22,-32),(38,-37),(50,-30),(52,-20),(45,-9),(35,6),(17,19),(-6,21),(-28,15)]
WING={'up':[((6,-62),(-30,-92),11),((-6,-52),(-52,-74),10),((-14,-38),(-64,-50),9),((-18,-24),(-62,-28),8)],
 'mid':[((-18,-42),(-82,-38),11),((-22,-28),(-84,-20),10),((-24,-16),(-76,-4),9),((-22,-6),(-60,8),8)],
 'down':[((6,44),(-30,86),11),((-6,38),(-48,70),10),((-14,28),(-58,50),9),((-18,18),(-60,30),8)],
 'dive':[((-30,-30),(-104,-22),9),((-34,-18),(-98,-8),8),((-34,-6),(-86,4),7),((-28,2),(-68,12),6)]}
def lerp(a,b,t):
    m=lambda p,q:tuple(np.array(p)*(1-t)+np.array(q)*t)
    return [(m(x[0],y[0]),m(x[1],y[1]),x[2]*(1-t)+y[2]*t) for x,y in zip(a,b)]
def flap(u):
    k=[WING[n] for n in ('up','mid','down','mid')]; x=(u%1)*4; i=int(x); f=x-i
    return lerp(k[i],k[(i+1)%4],f*f*(3-2*f)*.6+f*.4)
def masks(w,u,beak=0):
    out=[]
    for part in ('far','body','wing'):
        m=Image.new('L',(N,N)); d=ImageDraw.Draw(m)
        if part!='body':
            sh,sc=((14,-12),.78) if part=='far' else ((4,-6),1)
            at=lambda p:(sh[0]+p[0]*sc,sh[1]+p[1]*sc)
            for i,(b,t,wd) in enumerate(w): tongue(d,(sh[0]-i*6,sh[1]+i*2),at(b),at(t),wd*sc*1.15)
            base=[(sh[0]+9,sh[1]+1),at((w[0][0][0]*.55,w[0][0][1]*.55)),at(w[3][0]),(sh[0]-24,sh[1]+9),(sh[0]-10,sh[1]+13),(sh[0]+3,sh[1]+9)]
            d.polygon(P(catmull(base)),fill=255)                                   # rounded wing root
        else:
            d.polygon(P(catmull(BODY)),fill=255)
            d.polygon(P([(45,-33),(60,-30),(73,-22),(77,-12-beak),(70,-17-beak),(58,-18-beak*.5),(48,-17)]),fill=255)
            d.polygon(P([(47,-14),(68,-11+beak),(47,-8)]),fill=255)
            for k,(tip,b,wd) in enumerate((((-92,0),(-52,0),9),((-86,18),(-50,14),9),((-70,30),(-40,22),7))):
                s=4*math.sin(2*math.pi*u+k*2); tongue(d,(-20,8),(b[0],b[1]+s),(tip[0],tip[1]-s),wd)
            for k,(x,y) in enumerate(((-2,18),(16,16),(-48,19))):                  # drips, offset in time
                l=12+4*math.sin(2*math.pi*(u+k/3))
                tongue(d,(x,y-3),(x-1,y+l*.5),(x-2,y+l),3); ell(d,x-2,y+l,2.6,3.2)
        out.append(m)
    return out
def paint(img,mk,col,al=1.0):
    k=(mk.astype(np.float32)*al)[...,None]
    return np.concatenate([np.array(col,np.float32)/255*k,k],-1)+img*(1-k)
def orbit(u,r): a=2*math.pi*u; return (int(r*S*math.sin(a)),int(r*S*math.cos(a)))
def liquid(m,u,wob=1.0):
    a=np.asarray(m.filter(ImageFilter.GaussianBlur(2*S)),np.float32)/255
    sh=orbit(u,3)
    dx=np.roll(DX,sh,(0,1))*1.4*S*wob; dy=np.roll(DY,sh,(0,1))*1.4*S*wob
    return nd.map_coordinates(a,[YY+dy,XX+dx],order=1)>.42
def flow(u): return np.roll(F1,orbit(u,7),(0,1))*.75+np.roll(F2,orbit(-u,4),(0,1))*.4
def shade(img,mk,fl,far=False):
    if not mk.any(): return img
    dist=nd.distance_transform_edt(mk)/S
    gy=np.gradient(nd.gaussian_filter(dist,2*S))[0]
    img=paint(img,mk,INK)
    edge=.9+1.5*np.clip(gy*S*1.6,0,1)                                             # thick on top, thin below
    img=paint(img,dist>.9,FAR if far else RIM)
    if not far: img=paint(img,(dist>.9)&(dist<edge+.9)&(gy*S>.35),LIT)
    img=paint(img,dist>edge+.9,(36,7,38) if far else BODY_C)
    img=paint(img,(dist>4)&(fl>.55),IN,.4 if far else .85)
    if not far: img=paint(img,(dist>5.5)&(fl>1.25),PALE,.9)
    return img
def finish(img): return Image.fromarray((np.clip(img,0,1)*255).astype(np.uint8),'RGBa').resize((C,C),Image.LANCZOS).convert('RGBA')
def warp(m,tilt,sx,sy,ox,oy):
    a=math.radians(tilt); c,s=math.cos(a),math.sin(a); cx=cy=128*S
    tx,ty=cx+ox*S,cy+oy*S
    return m.transform((N,N),Image.AFFINE,(c/sx,s/sx,cx-(c*tx+s*ty)/sx,-s/sy,c/sy,cy-(-s*tx+c*ty)/sy),Image.BILINEAR)
def eye(im,x,y,k=1):
    e=Image.new('RGBA',(N,N)); d=ImageDraw.Draw(e)
    for r,c in ((6.5,(255,45,150,110)),(4,(255,95,180,255)),(1.8,(255,235,245,255))):
        r*=k; d.ellipse(P([(x-r*1.15,y-r*.8),(x+r*1.15,y+r*.8)]),fill=c)
    im.alpha_composite(e.resize((C,C),Image.LANCZOS))
def halo(img,mks,a=.5):
    h=np.clip(nd.gaussian_filter(mks.astype(np.float32),7*S)*1.6,0,1)
    return paint(img,h,(230,30,135),a)
def crow(w,u,tilt=0,sx=1,sy=1,ox=0,oy=0,beak=0,under=None,over=None,show_eye=True):
    mk=[liquid(warp(m,tilt,sx,sy,ox,oy),u) for m in masks(w,u,beak)]
    img=np.zeros((N,N,4),np.float32)
    img=halo(img,mk[0]|mk[1]|mk[2])
    fl=flow(u)
    if under is not None: img=shade(img,under,fl)
    for m,f in zip(mk,(True,False,False)): img=shade(img,m,fl,f)
    if over is not None: img=shade(img,over,fl)
    im=finish(img)
    if show_eye:
        a=math.radians(tilt); x,y=40*sx,-23*sy
        eye(im,x*math.cos(a)-y*math.sin(a)+ox,x*math.sin(a)+y*math.cos(a)+oy)
    return im
def shapes(f,u,wob=1.0):
    m=Image.new('L',(N,N)); f(ImageDraw.Draw(m)); return liquid(m,u,wob)
def bob(u): return 4*math.sin(2*math.pi*u+1.6)
# ---- fly: 12-frame loop ----
fly=[crow(flap(i/12),i/12,oy=bob(i/12)) for i in range(12)]
# ---- form: puddle on the ground, mound swells, bird pulls out of it ----
def puddle(d,w,h,u):
    ell(d,0,74,w,h)
    for k in range(7):
        a=k*.9+u*6; ell(d,math.cos(a)*w*.9,74+math.sin(a)*h*.9,w*.14,h*.3)
form=[]
for i in range(11):
    t=i/10; u=i/12
    grow=min(1,t/.3); shrink=max(0,(t-.6)/.4)
    w=74*grow*(1-shrink)+2; h=14*grow*(1-shrink)+1
    mound=max(0,math.sin(math.pi*min(1,max(0,(t-.1)/.6))))
    def under(d,w=w,h=h,mound=mound,t=t,u=u):
        if t<.95: puddle(d,w,h,u)
        if mound>0: d.polygon(P(catmull([(-46*mound,74),(-20,74-30*mound),(2,74-70*mound),(16,74-34*mound),(46*mound,74),(0,80)])),fill=255)
        if .35<t<.85:                                                              # strands still holding the bird
            for x in (-16,4,22): tongue(d,(x,74),(x*.4,48),(x*.6,28+t*20),5*(1-t))
    r=max(0,(t-.35)/.65)
    if r<=0: form.append(crow(WING['dive'],u,sx=.01,sy=.01,oy=74,under=shapes(under,u),show_eye=False)); continue
    e=1-(1-r)**2; k=.25+.75*e
    pose=lerp(WING['dive'],WING['up'],max(0,(r-.3)/.7))
    form.append(crow(pose,u,tilt=-30*(1-e),sx=k,sy=k*(1+.35*math.sin(math.pi*r)),oy=62*(1-e)+bob(0)*e,under=shapes(under,u),show_eye=r>.35))
form.append(fly[0])
# ---- attack: coil, dive with smear, hit (frame 5), bounce, recover ----
def splash(r,hole,u):
    def f(d):
        x0,y0=60,6; pts=[]
        for k in range(14):
            a=2*math.pi*k/14; rr=r*(1.0 if k%2==0 else .72)
            pts.append((x0+math.cos(a)*rr,y0+math.sin(a)*rr))
        d.polygon(P(catmull(pts,6)),fill=255)
        for dx,dy,q in ((-.5,-.7,.34),(.55,-.45,.3),(.35,.7,.32)): ell(d,x0+dx*r,y0+dy*r,r*q,r*q)
        if hole>0: d.ellipse(P([(x0-r*hole,y0-r*hole),(x0+r*hole,y0+r*hole)]),fill=0)
    return shapes(f,u,1.2)
def burst(im,r,hole,u):
    mk=splash(r,hole,u); dist=nd.distance_transform_edt(mk)/S
    img=halo(np.zeros((N,N,4),np.float32),mk,.6)
    img=paint(img,mk,INK); img=paint(img,dist>1,RIM); img=paint(img,dist>r*.14,LIT); img=paint(img,dist>r*.34,(255,232,244))
    im.alpha_composite(finish(img)); return im
def drops(t,u,x0=62,y0=6):
    def f(d):
        for k in range(9):
            a=k*2.4+.4; v=28+12*(k%3); e=1-(1-t)**2
            x=x0+math.cos(a)*v*e; y=y0+math.sin(a)*v*e+34*t*t; rr=(6-(k%3))*(1-t*.8)
            tongue(d,(x,y),(x-math.cos(a)*7,y-math.sin(a)*7),(x-math.cos(a)*16*(1-t),y-math.sin(a)*16*(1-t)),rr*.8); ell(d,x,y,rr,rr)
    return shapes(f,u,.5)
def smear(x0,x1,u):
    def f(d):
        for y,w in ((-20,8),(-4,13),(12,7)): tongue(d,(x1,y+(x1-x0)*.12),((x0+x1)/2,y),(x0,y-12),w)
    return shapes(f,u,.6)
atk=[crow(flap(0),0,oy=bob(0))]
atk=[crow(lerp(WING['up'],WING['mid'],.15),.05,tilt=-14,ox=-10,oy=-6),
     crow(WING['up'],.1,tilt=-28,sx=.88,sy=1.1,ox=-24,oy=-14,beak=2),
     crow(WING['up'],.15,tilt=-32,sx=.84,sy=1.14,ox=-28,oy=-18,beak=4),
     crow(WING['dive'],.25,tilt=22,sx=1.06,sy=.76,ox=-6,oy=-2,beak=5,under=smear(-104,-20,.25)),
     crow(WING['dive'],.3,tilt=14,sx=1.08,sy=.72,ox=6,oy=8,beak=6,under=smear(-94,0,.3))]
hit=crow(WING['dive'],.35,tilt=8,sx=.82,sy=1.15,ox=4,oy=8,beak=2)
atk.append(burst(hit,36,0,.35))
atk.append(burst(crow(WING['mid'],.45,tilt=-18,ox=-22,oy=-6,under=drops(.35,.45)),44,.5,.45))
atk.append(crow(WING['down'],.6,tilt=-10,ox=-16,oy=2,under=drops(.68,.6)))
atk.append(crow(lerp(WING['down'],WING['up'],.55),.85,tilt=-4,ox=-6,oy=1,under=drops(.93,.85)))
atk.append(fly[0])
# ---- droplets: 4 shapes, 64 px cells, pointing right ----
def drop_cell(k):
    m=Image.new('L',(N,N)); d=ImageDraw.Draw(m)
    if k==0: tongue(d,(10,0),(-4,0),(-24,0),9)
    if k==1: tongue(d,(12,-3),(-2,4),(-20,-4),6); ell(d,-24,7,3,3)
    if k==2: ell(d,0,0,11,9); ell(d,-19,3,4,3)
    if k==3: ell(d,8,-6,5,5); ell(d,-6,8,4,4); ell(d,-16,-8,3,3)
    mk=np.asarray(m)>127
    return finish(shade(halo(np.zeros((N,N,4),np.float32),mk,.35),mk,flow(k/4))).crop((96,96,160,160))
strip=Image.new('RGBA',(256,64))
for k in range(4): strip.paste(drop_cell(k),(k*64,0))
strip.save(OUT+'/crow_drops.png')
def clean(im):
    a=np.array(im); a[:2,:,3]=a[-2:,:,3]=0; a[:,:2,3]=a[:,-2:,3]=0; return a
def sheet(fr,cols,name):
    s=Image.new('RGBA',(cols*C,math.ceil(len(fr)/cols)*C))
    for i,f in enumerate(fr): s.paste(Image.fromarray(clean(f)),((i%cols)*C,(i//cols)*C))
    s.save(f'{OUT}/{name}')
    edge=max(max(np.array(f)[[0,-1],:,3].max(),np.array(f)[:,[0,-1],3].max()) for f in fr)
    print(name,len(fr),'frames, strongest edge alpha before cleanup:',edge)
sheet(form,4,'crow_form.png'); sheet(fly,4,'crow_fly.png'); sheet(atk,5,'crow_attack.png')
cs=Image.new('RGBA',(12*170,3*170),(90,100,90,255))
for r,fr in enumerate((form,fly,atk)):
    for i,f in enumerate(fr): cs.alpha_composite(f.resize((170,170),Image.LANCZOS),(i*170,r*170))
cs.save(OUT+'/contact.png')
# GIF: form, idle, attack (with shake), idle
seq=[(f,62,0) for f in form]+[(f,50,0) for f in fly*2]+[(f,42,{5:6,6:-4,7:2}.get(i,0)) for i,f in enumerate(atk)]+[(f,50,0) for f in fly]
frames=[]
for f,ms,sh in seq:
    b=Image.new('RGBA',(384,384),(90,100,90,255)); b.alpha_composite(f.resize((384,384),Image.LANCZOS),(sh,-sh//2)); frames.append(b.convert('RGB'))
for name,k in (('crow_normal.gif',1),('crow_slow.gif',4)):
    frames[0].save(f'{OUT}/{name}',save_all=True,append_images=frames[1:],duration=[s[1]*k for s in seq],loop=0)

g=[]
for f in fly:
    b=Image.new('RGBA',(384,384),(90,100,90,255)); b.alpha_composite(f.resize((384,384),Image.LANCZOS)); g.append(b.convert('RGB'))
g[0].save(OUT+'/crow_fly_only.gif',save_all=True,append_images=g[1:],duration=50,loop=0)
