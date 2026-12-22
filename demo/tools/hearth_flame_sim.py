# The flame of a hearth: the solver of flame_sim.py with a small round bed of embers, air drawn in from the sides and tongues that narrow and tear off; a looping sheet of 32 frames
import numpy as np, sys
from PIL import Image
rng=np.random.default_rng(7)
W,H=128,256; dt=1.0
def zeros(): return np.zeros((H,W),np.float32)
u,v,T,S=zeros(),zeros(),zeros(),zeros()
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
def samp(f,x,y):
    x=np.clip(x,0,W-1.001); y=np.clip(y,0,H-1.001); x0=x.astype(int); y0=y.astype(int); a=x-x0; b=y-y0
    return (f[y0,x0]*(1-a)+f[y0,x0+1]*a)*(1-b)+(f[y0+1,x0]*(1-a)+f[y0+1,x0+1]*a)*b
kx=np.fft.rfftfreq(W*2)*2*np.pi; ky=np.fft.fftfreq(H*2)*2*np.pi; K=(2-2*np.cos(kx))[None,:]+(2-2*np.cos(ky))[:,None]; K[0,0]=1
KX=kx[None,:]; KY=ky[:,None]; K2=KX**2+KY**2; K2[0,0]=1; DAMP=np.exp(-K2*0.05)
def project(u,v):
    U=np.fft.rfft2(np.concatenate([np.pad(u,((0,0),(0,W))),np.pad(u[::-1],((0,0),(0,W)))])); V=np.fft.rfft2(np.concatenate([np.pad(v,((0,0),(0,W))),-np.pad(v[::-1],((0,0),(0,W)))]))
    q=(KX*U+KY*V)/K2; U=(U-KX*q)*DAMP; V=(V-KY*q)*DAMP
    return np.clip(np.fft.irfft2(U,s=(2*H,2*W))[:H,:W],-9,9).astype(np.float32), np.clip(np.fft.irfft2(V,s=(2*H,2*W))[:H,:W],-9,9).astype(np.float32)
src=[(64+q*9.5+rng.uniform(-2,2),rng.uniform(4.5,8.5)*(1-abs(q)*.1),rng.uniform(.5,1.3),rng.uniform(0,6.28)) for q in (-3,-2,-1,0,0,1,2,3)]
def psi():
    n=np.zeros((H*4,W),np.float32)
    for L,am in ((40,.55),(22,.8),(12,.75),(7,.4)):
        g=np.fft.irfft2(np.fft.rfft2(rng.normal(0,1,(H*4,W)))*np.exp(-((np.fft.fftfreq(H*4)[:,None]**2+np.fft.rfftfreq(W)[None,:]**2)*(L*1.6)**2)),s=(H*4,W)); n+=g/g.std()*am*L*.16
    return n
PS=psi(); cu=(np.roll(PS,-1,0)-np.roll(PS,1,0))*.5; cv=-(np.roll(PS,-1,1)-np.roll(PS,1,1))*.5
frames=[]; WARM=150; N=32; STEP=2; OV=12
for t in range(WARM+(N+OV)*STEP):
    e=np.zeros(W,np.float32)
    for x,w,f,ph in src: e+=1.1*np.exp(-((np.arange(W)-x-4*np.sin(t*.09*f+ph))/w)**2)*(.55+.45*np.sin(t*.30*f+ph*3))
    e=np.clip(e,0,1.1)*np.exp(-((np.arange(W)-64)/36)**4)
    T[0:7]=np.maximum(T[0:7],e[None,:]*.96); S[2:9]=np.maximum(S[2:9],e[None,:])
    v+=T*.16+0; w=(np.roll(v,-1,1)-np.roll(v,1,1)-np.roll(u,-1,0)+np.roll(u,1,0))*.5
    gx=(np.roll(abs(w),-1,1)-np.roll(abs(w),1,1))*.5; gy=(np.roll(abs(w),-1,0)-np.roll(abs(w),1,0))*.5; l=np.sqrt(gx*gx+gy*gy)+1e-4
    u+=.8*gy/l*w; v-=.8*gx/l*w
    v[0:2]=0; u,v=project(u,v); off=int(H*4-1-t*2.1)%(H*4); idx=(np.arange(H)+off)%(H*4); k=np.clip(Y/46,0.18,1.25); nu=cu[idx]*k*1.5; nv=cv[idx]*k*1.2; up=2.3+Y*.007+1.1*np.exp(-((X-64)/20)**2); x=X-(u*.5+nu-(X-W/2)*(.010+.016*np.clip(1-Y/110,0,1)))*dt; y=Y-(v*.5+nv+up)*dt; u,v,T,S=[samp(f,x,y).astype(np.float32) for f in (u,v,T,S)]
    u*=.86; v*=.86; T=np.clip(T*.982-.0105,0,None); S*=.978
    side=np.clip(np.minimum(X,W-1-X)/8,0,1); T*=side; S*=side
    if t>=WARM and (t-WARM)%STEP==0: frames.append((T.copy(),S.copy()))
print(len(frames),max(f[0].max() for f in frames), [round(float((f[0]>.12).any(1).nonzero()[0].max()),0) for f in frames[::8]])
out=[]
for i in range(N):
    a=frames[i]
    if i>=N-OV: k=(i-(N-OV)+1)/(OV+1); b=frames[i-(N-OV)] if False else None
    out.append(a)
# loop: the last OV frames fade into the ones just before the first
loop=[]
for i in range(N):
    A=frames[i+OV]
    if i>=N-OV: k=(i-(N-OV)+1)/(OV+1); B=frames[i-(N-OV)]; A=(A[0]*(1-k)+B[0]*k,A[1]*(1-k)+B[1]*k)
    loop.append(A)
cw,ch=128,256; sheet=np.zeros((ch*4,cw*8,3),np.uint8)
for i,(t,s) in enumerate(loop):
    im=np.stack([np.clip(t*1.0,0,1),np.clip(s,0,1),np.zeros_like(t)],2)[:H][::-1]
    im=np.asarray(Image.fromarray((im*255).astype(np.uint8)).resize((cw,ch),Image.LANCZOS)); sheet[(i//8)*ch:(i//8+1)*ch,(i%8)*cw:(i%8+1)*cw]=im
Image.fromarray(sheet).save('hearth.png'); Image.fromarray(sheet).save('hearth.webp',quality=82)
t=sheet[...,0]/255.; ramp=np.stack([np.clip(t*2.6,0,1),np.clip(t*2.2-.45,0,1)**1.3,np.clip(t*3-1.9,0,1)],2); Image.fromarray((ramp*255).astype(np.uint8)).save('prev.png')
