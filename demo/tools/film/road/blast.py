# blast.py NAME H FRAMES SEED : a shell in the soil. Clods fly by their own weight and drag the dust after them; the gas is solved on a grid
import numpy as np,sys,os,time,math
import numba as nb
from scipy.fft import dctn,idctn
NAME,H,NF,SEED=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); D='sim/'+NAME; os.makedirs(D,exist_ok=True); R=np.random.default_rng(SEED)
LX,LZ=22.,26.; nx=ny=int(LX/H)//4*4; nz=int(LZ/H)//4*4; S=(nx,ny,nz); f4=np.float32
u,v,w,d,T,F=[np.zeros(S,f4) for _ in range(6)]
@nb.njit(parallel=True,fastmath=True)
def adv(q,u,v,w,k,out):
    nx,ny,nz=q.shape
    for i in nb.prange(nx):
        for j in range(ny):
            for l in range(nz):
                x=i-u[i,j,l]*k; y=j-v[i,j,l]*k; z=l-w[i,j,l]*k
                x=min(max(x,0),nx-1.001); y=min(max(y,0),ny-1.001); z=min(max(z,0),nz-1.001); a=int(x); b=int(y); c=int(z); x-=a; y-=b; z-=c
                out[i,j,l]=((q[a,b,c]*(1-z)+q[a,b,c+1]*z)*(1-y)+(q[a,b+1,c]*(1-z)+q[a,b+1,c+1]*z)*y)*(1-x)+((q[a+1,b,c]*(1-z)+q[a+1,b,c+1]*z)*(1-y)+(q[a+1,b+1,c]*(1-z)+q[a+1,b+1,c+1]*z)*y)*x
@nb.njit(parallel=True,fastmath=True)
def fix(q,f,bk,u,v,w,k,out):
    # MacCormack with a clamp: keeps the small curls
    nx,ny,nz=q.shape
    for i in nb.prange(nx):
        for j in range(ny):
            for l in range(nz):
                x=min(max(i-u[i,j,l]*k,0),nx-1.001); y=min(max(j-v[i,j,l]*k,0),ny-1.001); z=min(max(l-w[i,j,l]*k,0),nz-1.001); a=int(x); b=int(y); c=int(z); lo=1e9; hi=-1e9
                for A in (a,a+1):
                    for B in (b,b+1):
                        for C in (c,c+1):
                            e=q[A,B,C]; lo=min(lo,e); hi=max(hi,e)
                out[i,j,l]=min(max(f[i,j,l]+.5*(q[i,j,l]-bk[i,j,l]),lo),hi)
def mac(q,u,v,w,k): a=np.empty_like(q); b=np.empty_like(q); c=np.empty_like(q); adv(q,u,v,w,k,a); adv(a,u,v,w,-k,b); fix(q,a,b,u,v,w,k,c); return c
@nb.njit(parallel=True,fastmath=True)
def splat(d,T,F,u,v,w,P,V,rad,em,ht,fi,cp,H,LX):
    nx,ny,nz=d.shape
    for q in range(len(P)):
        if em[q]<=0 and cp[q]<=0: continue
        x=(P[q,0]+LX/2)/H; y=(P[q,1]+LX/2)/H; z=P[q,2]/H; r=max(rad[q]/H,.9); n=int(r)+2
        for i in range(max(0,int(x)-n),min(nx,int(x)+n+1)):
            for j in range(max(0,int(y)-n),min(ny,int(y)+n+1)):
                for l in range(max(0,int(z)-n),min(nz,int(z)+n+1)):
                    s=1-((i-x)**2+(j-y)**2+(l-z)**2)/(r*r)
                    if s<=0: continue
                    s=s*s; d[i,j,l]+=em[q]*s; T[i,j,l]=max(T[i,j,l],ht[q]*s); F[i,j,l]=max(F[i,j,l],fi[q]*s); c=min(1.,cp[q]*s); u[i,j,l]+=(V[q,0]-u[i,j,l])*c; v[i,j,l]+=(V[q,1]-v[i,j,l])*c; w[i,j,l]+=(V[q,2]-w[i,j,l])*c
@nb.njit(parallel=True,fastmath=True)
def curl(u,v,w,ox,oy,oz,m):
    nx,ny,nz=u.shape
    for i in nb.prange(1,nx-1):
        for j in range(1,ny-1):
            for l in range(1,nz-1):
                a=(w[i,j+1,l]-w[i,j-1,l]-v[i,j,l+1]+v[i,j,l-1])*.5; b=(u[i,j,l+1]-u[i,j,l-1]-w[i+1,j,l]+w[i-1,j,l])*.5; c=(v[i+1,j,l]-v[i-1,j,l]-u[i,j+1,l]+u[i,j-1,l])*.5; ox[i,j,l]=a; oy[i,j,l]=b; oz[i,j,l]=c; m[i,j,l]=math.sqrt(a*a+b*b+c*c)
@nb.njit(parallel=True,fastmath=True)
def force(u,v,w,d,T,ox,oy,oz,m,e,dt,bu,gr):
    nx,ny,nz=u.shape
    for i in nb.prange(1,nx-1):
        for j in range(1,ny-1):
            for l in range(1,nz-1):
                gx=m[i+1,j,l]-m[i-1,j,l]; gy=m[i,j+1,l]-m[i,j-1,l]; gz=m[i,j,l+1]-m[i,j,l-1]; n=1/math.sqrt(gx*gx+gy*gy+gz*gz+1e-6); gx*=n; gy*=n; gz*=n
                k=e*dt*min(1.,d[i,j,l]*3)
                u[i,j,l]+=k*(gy*oz[i,j,l]-gz*oy[i,j,l]); v[i,j,l]+=k*(gz*ox[i,j,l]-gx*oz[i,j,l]); w[i,j,l]+=k*(gx*oy[i,j,l]-gy*ox[i,j,l])+dt*(bu*T[i,j,l]-gr*min(d[i,j,l],2.))
L=[2*np.cos(np.pi*np.arange(n)/n)-2 for n in S]; LAM=(L[0][:,None,None]+L[1][None,:,None]+L[2][None,None,:]).astype(f4); LAM[0,0,0]=1
def project(u,v,w,src=None):
    # faces from centres, free sides, hard floor
    U=np.zeros((nx+1,ny,nz),f4); U[1:-1]=(u[1:]+u[:-1])*.5; V=np.zeros((nx,ny+1,nz),f4); V[:,1:-1]=(v[:,1:]+v[:,:-1])*.5; W=np.zeros((nx,ny,nz+1),f4); W[:,:,1:-1]=(w[:,:,1:]+w[:,:,:-1])*.5
    q=U[1:]-U[:-1]+V[:,1:]-V[:,:-1]+W[:,:,1:]-W[:,:,:-1]
    if src is not None: q=q-src
    p=dctn(q,type=2,workers=4); p/=LAM; p[0,0,0]=0; p=idctn(p,type=2,workers=4).astype(f4)
    for a,c in((0,u),(1,v),(2,w)):
        c[tuple(slice(1,-1) if k==a else slice(None) for k in range(3))]-=.5*(p[tuple(slice(2,None) if k==a else slice(None) for k in range(3))]-p[tuple(slice(0,-2) if k==a else slice(None) for k in range(3))])
    w[:,:,0]=np.maximum(w[:,:,0],0)
# ---- what is thrown: tongues (groups of clods with one direction), single clods, the low ring
P=[];V=[];K=[];A=[];HT=[];FI=[];RD=[];LF=[]
def throw(p,vv,drag,em,ht,fi,rad,life): P.append(p);V.append(vv);K.append(drag);A.append(em);HT.append(ht);FI.append(fi);RD.append(rad);LF.append(life)
def dirv(az,el): return np.array([math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)])
for g in range(26):
    az=R.random()*math.tau; off=abs(R.normal(0,.30))+.04; el=math.pi/2-min(off,.95); sp=R.uniform(20,42)*(1-.35*off)
    for i in range(24): q=R.random(); throw(dirv(az,.2)*R.random()*.5+[0,0,.2],dirv(az+R.normal(0,.10),el+R.normal(0,.045))*sp*(.35+.72*q),R.uniform(.5,1.25),.16*(1.25-q),.9*(1-q),.0,R.uniform(.22,.50)*(1.15-.5*q),R.uniform(.35,.9))
for i in range(150): az=R.random()*math.tau; throw(np.array([0,0,.3]),dirv(az,R.uniform(.5,1.45))*R.uniform(12,38),R.uniform(.25,.6),.045,0,0,.13,R.uniform(.8,1.6))
for i in range(70): az=i/70*math.tau+R.random()*.1; throw(dirv(az,0)*.7+[0,0,.25],dirv(az,R.uniform(.02,.22))*R.uniform(9,21),R.uniform(1.8,3.2),.10,-.1,0,R.uniform(.3,.5),.5)
for i in range(40): az=R.random()*math.tau; throw(dirv(az,.8)*R.random()*.5+[0,0,.3],dirv(az,R.uniform(.5,1.5))*R.uniform(4,13),2.4,.07,2.2,1.6,R.uniform(.5,.95),.16)
P,V,K,A,HT,FI,RD,LF=[np.array(x,np.float64) for x in(P,V,K,A,HT,FI,RD,LF)]; print(S,len(P),flush=True)
import bpy; bpy.utils.expose_bundled_modules(); import openvdb as vdb
TR=vdb.createLinearTransform([[H,0,0,0],[0,H,0,0],[0,0,H,0],[-LX/2,-LX/2,0,1]])
t=0; ox,oy,oz,m=[np.zeros(S,f4) for _ in range(4)]; t0=time.time(); CL=[]
for fr in range(NF):
    n=6 if fr<8 else 3 if fr<24 else 2; dt=1/24/n
    for _ in range(n):
        age=np.exp(-t/ (LF*.55)); al=(P[:,2]>.02); V[:,2]-=9.8*dt*al; V*=np.exp(-K*dt)[:,None]; P+=V*dt; hit=P[:,2]<=.02; P[hit,2]=.02; V[hit]=0
        em=np.where(al&(t<LF*2.2),A*age*dt*60,0); splat(d,T,F,u,v,w,P,V,RD*(1+t*1.1),em,HT*np.exp(-t/.25),FI*(math.exp(-(t/.085)**2)),np.where(em>0,.55*np.exp(-t/.5),0),H,LX)
        curl(u,v,w,ox,oy,oz,m); force(u,v,w,d,T,ox,oy,oz,m,.34*math.exp(-t/.9),dt*3.2,1.7/3.2*1.0,.16)
        src=None
        if t<.10: # gas from the charge pushes everything apart
            X=(np.arange(nx)+.5)*H-LX/2; Z=np.arange(nz)*H; r2=X[:,None,None]**2+X[None,:,None]**2+(Z[None,None,:]-.5)**2; src=(np.exp(-r2/.9)*26*math.exp(-t/.04)*H).astype(f4)
        project(u,v,w,src); k=dt/H; a=u.copy(); b=v.copy(); c=w.copy(); u,v,w=mac(a,a,b,c,k),mac(b,a,b,c,k),mac(c,a,b,c,k); d=mac(d,a,b,c,k); T=mac(T,a,b,c,k); F=mac(F,a,b,c,k)
        d*=math.exp(-dt*.16)
        if t>.5:
            q=min(.10,(t-.5)*.12); e=d.copy(); e[1:-1,1:-1,1:-1]=d[1:-1,1:-1,1:-1]*(1-q)+q/6*(d[2:,1:-1,1:-1]+d[:-2,1:-1,1:-1]+d[1:-1,2:,1:-1]+d[1:-1,:-2,1:-1]+d[1:-1,1:-1,2:]+d[1:-1,1:-1,:-2]); d=e
        T*=math.exp(-dt*1.6); F*=math.exp(-dt*9); u*=math.exp(-dt*.25); v*=math.exp(-dt*.25); w*=math.exp(-dt*.25); t+=dt
    CL.append(P.copy()); G=[]
    for nm,q,cut in(('density',d,.004),('flame',F,.01),('temperature',T,.02)):
        if q.max()<cut: q=np.zeros_like(q)
        g=vdb.FloatGrid(); g.copyFromArray(q,tolerance=cut); g.prune(); g.name=nm; g.transform=TR; g.gridClass=vdb.GridClass.FOG_VOLUME; g.saveFloatAsHalf=True; G.append(g)
    vdb.write(f'{D}/b_{fr:04d}.vdb',grids=G)
    if fr%10==0: print(fr,round(time.time()-t0,1),'dmax',d.max().round(2),'top',round(float(np.where(d.max((0,1))>.05)[0].max(initial=0)*H),1),'vmax',float(np.abs(w).max().round(1)),flush=True); np.save(f'{D}/pv_{fr:03d}.npy',np.exp(-d.sum(1)*H*2.2))
np.save(D+'/clods.npy',np.array(CL,np.float32))
