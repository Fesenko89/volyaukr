# legs.py : the legs and feet of a trained man and his short linen drawers -> legs.glb, on the bones of hero.glb. The CC0 body of MakeHuman, brought hip to hip, knee to knee, ankle to ankle
import sys,os,json,struct,re,numpy as np
S=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,S+'/../film/rd'); sys.path.insert(0,S+'/../film'); import mh,muscle
f4=np.float32; P,U,F,FT,G=mh.base(); B0=mh.shape(muscle.MIX); fk=[i for i in np.where(G=='body')[0]]; idx=np.unique(np.concatenate([F[i] for i in fk])); lo=(B0[idx][:,1]*.105).min(); X=B0*.105; X[:,1]-=lo
R=json.load(open(mh.MH+'/rigs/default.mhskel')); J=lambda b,e='head':X[R['joints'][R['bones'][b][e]]].mean(0); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
h,k,a,b=[J(n) for n in('upperleg01.L','lowerleg01.L','foot.L','toe1-1.L')]; b=np.array([a[0]*.5+b[0]*.5,b[1],b[2]]); print('mh',h.round(3),k.round(3),a.round(3),b.round(3))
GH,GK,GA=np.array([.114,.971,-.036]),np.array([.114,.542,-.036]),np.array([.114,.086,-.088]); BN=['Hips','Abdomen','UpperLeg.L','LowerLeg.L','Foot.L','UpperLeg.R','LowerLeg.R','Foot.R','ball_l','ball_r']
W=np.zeros((len(X),len(BN)))
def to(n):
    s=n[-1]; q=n.split('.')[0]
    if q.startswith('upperleg'): return 'UpperLeg.'+s
    if q.startswith('lowerleg'): return 'LowerLeg.'+s
    if q.startswith('foot'): return 'Foot.'+s
    if q.startswith('toe'): return 'ball_'+s.lower()
    return 'Hips' if q in('root','pelvis','spine05') else 'Abdomen'
for n,L in json.load(open(mh.MH+'/rigs/default_weights.mhw'))['weights'].items():
    c=BN.index(to(n)); 
    for i,w in L: W[int(i),c]+=w
W/=np.maximum(W.sum(1,keepdims=True),1e-6)
def rot(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def seg(Q,a,b,A,B):
    e=(b-a)/np.linalg.norm(b-a); m=np.linalg.norm(B-A)/np.linalg.norm(b-a); d=Q-a; d=d+np.outer(d@e,e)*(m-1); return d@rot(b-a,B-A).T+A
s=np.sign(X[:,0]+1e-9); q=X.copy(); q[:,0]=abs(q[:,0]); kx=GH[0]/h[0]; tr=np.stack([q[:,0]*1.0,q[:,1]-h[1]+GH[1],q[:,2]-h[2]+GH[2]],1); up_=seg(q,h,k,GH,GK); dn=seg(q,k,a,GK,GA); ft=q-a+GA; ft[:,1]=q[:,1]*GA[1]/a[1]*np.where(q[:,1]<a[1],1,1)
wu=W[:,2]+W[:,5]; wl=W[:,3]+W[:,6]; wf=W[:,4]+W[:,7]+W[:,8]+W[:,9]; wt=1-wu-wl-wf; Z=tr*wt[:,None]+up_*wu[:,None]+dn*wl[:,None]+ft*wf[:,None]; Z[:,0]=np.maximum(Z[:,0],0)*s; print('kx',kx,'foot y',Z[idx][:,1].min().round(4))
keep=[i for i in fk if Z[F[i],1].max()<1.05 and abs(Z[F[i],0]).max()<.30 and W[F[i]].sum()>3.5 and X[F[i],1].max()<1.12]
def normals(Z,fs):
    N=np.zeros_like(Z)
    for f in fs: p=Z[f]; n=np.cross(p[2]-p[0],p[-1]-p[1]); N[f]+=n
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
qs=[list(dict.fromkeys(F[i])) for i in keep]; N=normals(Z,qs)
# neighbours, to smooth the drawers
nb={}; 
for f in qs:
    for i in range(len(f)): nb.setdefault(f[i],set()).update((f[i-1],f[(i+1)%len(f)]))
# ---- the drawers: linen to the middle of the thigh, gathered with a cord at the waist
sh=[f for f in qs if Z[f,1].min()>.655]; D=Z.copy(); vs=sorted({i for f in sh for i in f}); y=Z[:,1]
D[vs]+=N[vs]*(.007+.013*ss(.86,.68,y[vs])+.004*ss(.98,1.02,y[vs]))[:,None]
nbs={}; 
for f in sh:
    for i in range(len(f)): nbs.setdefault(f[i],set()).update((f[i-1],f[(i+1)%len(f)]))
for _ in range(14):
    E=D.copy()
    for i in vs:
        if len(nbs[i])<3: continue
        t=.55*ss(1.04,.94,y[i]); E[i]=D[i]*(1-t)+D[list(nbs[i])].mean(0)*t
    D=E
Rn=np.random.RandomState(3); ang=np.arctan2(Z[:,2]+.036,abs(Z[:,0])-.114); fold=np.sin(ang*7+y*31)*np.cos(ang*3-y*17); D[vs]+=N[vs]*(.0035*fold[vs]*ss(1.0,.9,y[vs]))[:,None]
# an even hem: the lowest ring is drawn to one height, a little off the leg
_c={}
for f in sh:
    for i in range(len(f)): e=tuple(sorted((f[i-1],f[i]))); _c[e]=_c.get(e,0)+1
_r={i for e,n in _c.items() if n==1 for i in e if y[i]<.80}
for i in _r: D[i,1]=.665; D[i]+=N[i]*[.006,0,.006]
print('hem',len(_r),y[list(_r)].min().round(3),y[list(_r)].max().round(3)); DN=normals(D,sh)
body=[f for f in qs if Z[f,1].min()<.86]
def tris(fs): return [(f[0],f[j],f[j+1]) for f in fs for j in range(1,len(f)-1)]
# colour of the skin: redder knees, heels and toes, darker folds behind the knee
def skin(i):
    p=Z[i]; c=np.array([1,1,1.]); kn=np.exp(-((p[1]-.545)/.045)**2)*max(0,N[i][2]); c*=1-np.array([.04,.16,.18])*kn; t=ss(.05,.0,p[1])+ss(.075,.16,p[2])*(p[1]<.07); c*=1-np.array([.03,.12,.13])*min(1,t); c*=1-.10*np.exp(-((p[1]-.53)/.05)**2)*max(0,-N[i][2]); return c
J_=dict(asset={'version':'2.0','generator':'legs.py'},scene=0,scenes=[{'nodes':[]}],nodes=[],meshes=[],accessors=[],bufferViews=[],buffers=[{}],materials=[dict(name='Legs',pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.6)),dict(name='Linen',doubleSided=True,pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.95))]); B=bytearray()
def view(b,**k):
    while len(B)%4: B.append(0)
    J_['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=len(b),**k)); B.extend(b); return len(J_['bufferViews'])-1
def acc(a,t,ct,vw={},**k): J_['accessors'].append(dict(bufferView=view(a.tobytes(),**vw),componentType=ct,count=len(a),type=t,**k)); return len(J_['accessors'])-1
def put(name,m,fs,P,N,col,uv):
    T=np.array(tris(fs)); I=np.unique(T); mp=-np.ones(len(P),int); mp[I]=range(len(I)); w=W[I]; j=np.argsort(-w,1)[:,:4]; w=np.take_along_axis(w,j,1); w/=w.sum(1,keepdims=True); s=np.round(w*255).astype(int); s[:,0]+=255-s.sum(1); p=P[I].astype(f4); pad=lambda a:np.concatenate([a,np.zeros((len(a),1),a.dtype)],1)
    at=dict(POSITION=acc(p,'VEC3',5126,min=p.min(0).tolist(),max=p.max(0).tolist()),NORMAL=acc(pad(np.round(N[I]*127).astype(np.int8)),'VEC3',5120,{'byteStride':4},normalized=True),TEXCOORD_0=acc(uv(I).astype(f4),'VEC2',5126),COLOR_0=acc(pad((np.array([col(i) for i in I])*255).clip(0,255).astype(np.uint8)),'VEC3',5121,{'byteStride':4},normalized=True),JOINTS_0=acc(j.astype(np.uint8),'VEC4',5121),WEIGHTS_0=acc(s.astype(np.uint8),'VEC4',5121,normalized=True))
    J_['meshes'].append(dict(name=name,primitives=[dict(material=m,attributes=at,indices=acc(mp[T].astype(np.uint16).ravel(),'SCALAR',5123))])); J_['nodes'].append(dict(name=name,mesh=len(J_['meshes'])-1,extras={'bones':BN})); J_['scenes'][0]['nodes'].append(len(J_['nodes'])-1); print(name,len(I),len(T),p.min(0).round(3),p.max(0).round(3))
uv=lambda P:(lambda I:np.stack([np.arctan2(P[I,2]+.036,abs(P[I,0])-.114)/6.2832,P[I,1]*2],1))
put('legs_skin',0,body,Z,N,skin,uv(Z)); put('legs_linen',1,sh,D,DN,lambda i:np.ones(3)*(1-.10*(fold[i]<-.3)*ss(1.0,.9,y[i])),uv(D))
while len(B)%4: B.append(0)
J_['buffers'][0]['byteLength']=len(B); js=json.dumps(J_,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); open(S+'/legs.glb','wb').write(struct.pack('<III',0x46546C67,2,20+len(js)+8+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+bytes(B)); print(os.path.getsize(S+'/legs.glb')//1024,'KB')
