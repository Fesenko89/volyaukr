"""Draws textures/grain.webp: relief of wood (red), leather (green) and felt (blue), tileable.
Run: python3 tools/look/grain.py textures/grain.webp"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng=np.random.default_rng(7); N=1024
def noise(fx,fy,seed=None):   # tileable value noise, fx/fy cells
    g=rng.random((fy,fx)); y=np.arange(N)*fy/N; x=np.arange(N)*fx/N; yi=y.astype(int); xi=x.astype(int); ty=(y-yi); tx=(x-xi); ty=ty*ty*(3-2*ty); tx=tx*tx*(3-2*tx)
    a=g[yi%fy][:,xi%fx]; b=g[yi%fy][:,(xi+1)%fx]; c=g[(yi+1)%fy][:,xi%fx]; d=g[(yi+1)%fy][:,(xi+1)%fx]
    return (a*(1-tx)+b*tx)*(1-ty)[:,None]+(c*(1-tx)+d*tx)*ty[:,None]
def nrm(a,lo=1,hi=99):
    p,q=np.percentile(a,[lo,hi]); return np.clip((a-p)/(q-p),0,1)
def warp(a,dx,dy):
    y,x=np.mgrid[0:N,0:N]; return a[(y+dy).astype(int)%N,(x+dx).astype(int)%N]
def blurw(a,r):
    im=Image.fromarray((np.clip(np.tile(a,(3,3))[N-64:2*N+64,N-64:2*N+64],0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)); return np.asarray(im)[64:-64,64:-64]/255.
# wood: fibres along x, wide year rings, pores, a few splits
ring=np.sin((np.mgrid[0:N,0:N][0]/N*11+noise(2,5)*2.6+noise(5,9)*.7)*2*np.pi)*.5+.5
fib=sum(noise(fx,fy)*w for fx,fy,w in [(4,90,.8),(7,190,1),(12,380,.9),(20,512,.6)])
wood=nrm(fib)*.62+ring**1.6*.30+noise(3,14)*.25
def strokes(n,l0,l1,w,ang,dark,curve=0,al=(90,200)):
    im=Image.new('L',(N*3,N*3),0); d=ImageDraw.Draw(im)
    for _ in range(n):
        x,y=rng.random(2)*N; L=rng.uniform(l0,l1); t=ang() ; v=int(rng.uniform(*al)); pts=[]; k=rng.uniform(-curve,curve)
        for i in range(7): s=i/6; pts.append((x+np.cos(t+k*s)*L*s,y+np.sin(t+k*s)*L*s))
        for ox in (0,N,2*N):
            for oy in (0,N,2*N): d.line([(a+ox,b+oy) for a,b in pts],fill=v,width=int(rng.integers(1,w+1)))
    return np.asarray(im)[N:2*N,N:2*N]/255.
pores=strokes(2600,8,60,1,lambda:rng.normal(0,.02),1); cracks=blurw(strokes(26,150,520,3,lambda:rng.normal(0,.012),1,.03,(150,255)),1.0)
wood=np.clip(nrm(wood)-pores*.35-cracks*.8,0,1)
# leather: irregular cells of two sizes, creases, rubbed places
def worley(n):
    p=rng.random((n*n,2)); gx,gy=np.meshgrid(np.arange(n),np.arange(n)); p=np.stack([(gx.ravel()+.15+p[:,0]*.7)/n,(gy.ravel()+.15+p[:,1]*.7)/n],1)
    y,x=np.mgrid[0:N,0:N]/N; f1=np.full((N,N),9.); f2=f1.copy(); cx=(x*n).astype(int); cy=(y*n).astype(int); P=p.reshape(n,n,2)
    for i in range(-2,3):
        for j in range(-2,3):
            q=P[(cy+i)%n,(cx+j)%n]; dx=np.abs(x-q[...,0]); dx=np.minimum(dx,1-dx); dy=np.abs(y-q[...,1]); dy=np.minimum(dy,1-dy); d=np.sqrt(dx*dx+dy*dy)*n; f2=np.where(d<f1,f1,np.minimum(f2,d)); f1=np.minimum(f1,d)
    return f2-f1
dx=(noise(24,24)-.5)*14; dy=(noise(24,24)-.5)*14
cell=np.minimum(np.clip(warp(worley(74),dx,dy)*3.2,0,1),.35+.65*np.clip(warp(worley(26),dx,dy)*7,0,1))
crease=blurw(strokes(60,60,240,2,lambda:rng.uniform(0,6.28),1,.9,(100,220)),1.2)
leather=np.clip(nrm(blurw(cell,1.6)*.30+noise(9,9)*.42+noise(30,30)*.25+noise(90,90)*.15+noise(300,300)*.10)-crease*.45,0,1)
# felt: matted fibres over soft lumps
f=np.zeros((N,N))
for k in range(5):
    a=strokes(5200,14,46,1,lambda:rng.uniform(0,6.28),1,1.6,(80,255)); b=strokes(4200,14,46,1,lambda:rng.uniform(0,6.28),1,1.6,(80,255)); f=blurw(f,1.0)*.72+a*.55; f=np.where(b>0,f*(1-b*.55),f)
felt=nrm(nrm(blurw(np.clip(f,0,1),.6))*.75+noise(14,14)*.28+noise(40,40)*.2+noise(5,5)*.2)
out=np.stack([wood,leather,felt],2)
for i in range(3): out[...,i]=np.clip((out[...,i]-out[...,i].mean())/(out[...,i].std()*5.2)+.5,0,1)
im=Image.fromarray((out*255).astype('uint8')); im.resize((512,512),Image.LANCZOS).save(sys.argv[1],quality=80,method=6)
