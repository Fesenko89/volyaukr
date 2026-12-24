# fit.py : what the simulation gave -> the pieces for the game: caftan and trim with weights, wear.glb
import bpy,sys,os,json,struct,math,numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
S=os.path.dirname(os.path.abspath(__file__)); f4=np.float32; src=open(S+'/wear.py').read(); exec(src[src.index("import bpy"):src.index("P0,T0,W0,U0,C0=get(")])
D=np.load(S+'/cloth.npz'); P,T,W,R=D['P1'],D['T1'],D['W1'],D['Rr'][:len(D['P1'])]; P0,T0,U0,C0,mp,Tw=D['P0'],D['T0'],D['U0'],D['C0'],D['mp'],D['Tw']
R1=smooth(R,T,4,.5); k_=(ss(.36,.42,abs(R[:,0]))*ss(.64,.58,abs(R[:,0]))*ss(-.02,.05,R[:,1])*(R[:,2]>1.3))[:,None]; R=smooth(R,T,1,.35); R=R*(1-k_)+R1*k_
# height of a fold over the mean of the cloth round it: the hollows are darker
L=smooth(R,T,14,.6); N=norm(R,T); h=((R-L)*N).sum(1); cav=np.clip(.90+h*24,.62,1.06); cav=smooth(np.repeat(cav[:,None],3,1),T,1)[:,0]
# back to the corners that have their own place on the pattern
_ok=(mp[T0][:,0]!=mp[T0][:,1])&(mp[T0][:,1]!=mp[T0][:,2])&(mp[T0][:,0]!=mp[T0][:,2]); T0k=T0[_ok]
nw=int(Tw.max())+1; assert len(T0k)==len(Tw); Tf,Uf,Cf,Wdummy=split(T0k,U0,C0,U0); Pi=np.zeros(len(Uf),int); Pi[Tf.ravel()]=T.ravel(); used=np.unique(Tf); re_=np.zeros(len(Uf),int); re_[used]=np.arange(len(used)); Tf=re_[Tf]; Pi=Pi[used]; Uf=Uf[used]; Cf=Cf[used]
CP,CN,CW,CC=R[Pi],N[Pi],W[Pi],np.clip(Cf*cav[Pi],0,1); print('N caftan',len(CP),len(Tf))
# the braid lies on the cloth where it lay before
Pr,Tr,Wr,Ur,Cr=get('trim'); Ow,Tz,Wz,m2,ok=weld(Pr,Tr,Wr); 
for _ in range(1): Tr,Pr,Wr,Ur=split(Tr,Pr,Wr,Ur)
BV=BVHTree.FromPolygons([V(p) for p in P0.tolist()],T0.tolist()); fine=BVHTree.FromPolygons([V(p) for p in P.tolist()],T.tolist()); NEW=BVHTree.FromPolygons([V(p) for p in R.tolist()],T.tolist()); Q=Pr.copy(); mv=0; TN=norm(Pr,Tr)
def bary(p,a,b,c):
    v0,v1,v2=b-a,c-a,p-a; d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1; d=d00*d11-d01*d01
    if abs(d)<1e-16: return 1.,0.,0.
    v=(d11*d20-d01*d21)/d; w=(d00*d21-d01*d20)/d; return 1-v-w,v,w
for i,p in enumerate(Pr):
    if p[2]>1.60 or p[2]<.50: continue        # the cap, the boots
    collar=p[2]>1.44 and abs(p[0])<.13 and False
    c,n,f,d=fine.find_nearest(V(p))
    if c is None or d>.05: continue
    a=T[f]; w=bary(np.array(c),*P[a]); w=np.clip(w,0,1); w/=w.sum(); q=w@R[a]; nn=w@N[a]; nn/=np.linalg.norm(nn); on=w@norm(P,T)[a] if 0 else np.array(n); s=(p-np.array(c))@(on if on@(w@CNOLD[a])>0 else -on) if 0 else d
    Q[i]=q+nn*(.0045+min(max(d-.004,0),.004)); mv+=1; Wr[i]=.0*Wr[i]+w@W[a]
_,mT,_,mQ,okT=weld(Pr,Tr,Wr); Lq=np.zeros((mQ.max()+1,3)); cn=np.bincount(mQ)[:,None]; np.add.at(Lq,mQ,Q); Lq/=cn; Ls=smooth(Lq,mT,5,.5); q_=(Pr[:,2]>1.43)&(Pr[:,2]<1.575)&(abs(Pr[:,0])<.14); Q[q_]=Ls[mQ][q_]
for i in np.where(q_)[0]: # after the smoothing it lies on the cloth again
    c,n,f,d=NEW.find_nearest(V(Q[i])); 
    if d<.02: a=T[f]; w=np.clip(bary(np.array(c),*R[a]),0,1); nn=w@N[a]; nn/=np.linalg.norm(nn); s=(Q[i]-np.array(c))@nn; Q[i]+=nn*max(0,.0045-s)
print('N trim',len(Pr),'moved',mv); TN2=norm(Q,Tr)
# the torc lies on the new cloth, all the way round
Pg,Tg,Wg,Ug,Cg=get('gold'); G=Pg.copy(); i_=np.where(Pg[:,2]>1.40)[0]; an=np.arctan2(Pg[i_,0],Pg[i_,1]-.03); TB=BVHTree.FromPolygons([V(p) for p in np.concatenate([R,Q]).tolist()],np.concatenate([T,Tr+len(R)]).tolist()); K_=48; need=np.zeros(K_); bn=((an+math.pi)/(2*math.pi)*K_).astype(int)%K_
def out_(a): v=np.array([math.sin(a)*.8,math.cos(a)*.8,.62]); return v/np.linalg.norm(v)
for j,a,b in zip(i_,an,bn):
    d=out_(a); h=TB.ray_cast(V((Pg[j]+d*.12).tolist()),V((-d).tolist()),.24)
    if h[0] is not None: need[b]=max(need[b],(np.array(h[0])-Pg[j])@d+.0015)
print('N torc',np.round(need,3)); need=np.minimum(need,.030); need=np.array([max(need[(k+e)%K_] for e in(-1,0,1)) for k in range(K_)]); need=np.convolve(np.concatenate([need[-4:],need,need[:4]]),np.ones(5)/5,'same')[4:-4]
for j,a in zip(i_,an): t=(a+math.pi)/(2*math.pi)*K_-.5; f=int(math.floor(t)); G[j]+=out_(a)*(need[f%K_]*(1-t+f)+need[(f+1)%K_]*(t-f))
# the open ends of the torc: a knob on each, as on the gold ones from the barrows
for sg in(1,-1):
    a=np.where(sg*G[i_,0]>0)[0]; a=i_[a]; fr=np.abs(np.arctan2(G[a,0],-(G[a,1]-.03))); e=a[fr<fr.min()+.05]; c=G[e].mean(0); wt=Wg[e].mean(0); b=len(G); nu,nv=12,8; P_=[]; 
    for j in range(nv+1):
        for k in range(nu): t=math.pi*j/nv; f=2*math.pi*k/nu; r=.0105*(1+.10*math.cos(6*f)*math.sin(t)); P_.append(c+np.array([math.cos(t)*.0145,math.sin(t)*math.cos(f)*r,math.sin(t)*math.sin(f)*r]))
    G=np.concatenate([G,P_]); Wg=np.concatenate([Wg,np.tile(wt,(len(P_),1))]); Ug=np.concatenate([Ug,np.tile(Ug[e[0]],(len(P_),1))]); F_=[]
    for j in range(nv):
        for k in range(nu): q0,q1,q2,q3=b+j*nu+k,b+j*nu+(k+1)%nu,b+(j+1)*nu+(k+1)%nu,b+(j+1)*nu+k; F_+=[(q0,q2,q1),(q0,q3,q2)]
    F_=np.array(F_); n=norm(G,F_); 
    if ((G[b:]-c)*n[b:]).sum()<0: F_=F_[:,::-1]
    Tg=np.concatenate([Tg,F_])
BNs=[str(b) for b in D['BN']]
J=dict(asset={'version':'2.0','generator':'fit.py'},scene=0,scenes=[{'nodes':[0,1,2]}],nodes=[],meshes=[],accessors=[],bufferViews=[],buffers=[{}],extras={}); B=bytearray(); yup=lambda A:np.stack([A[:,0],A[:,2],-A[:,1]],1)
def view(b,**k):
    while len(B)%4: B.append(0)
    J['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=len(b),**k)); B.extend(b); return len(J['bufferViews'])-1
def acc(a,t,ct,**k): J['accessors'].append(dict(bufferView=view(a.tobytes()),componentType=ct,count=len(a),type=t,**k)); return len(J['accessors'])-1
def mesh(name,P,N,U,W,T,c=None):
    j=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,j,1); w/=w.sum(1,keepdims=True); s=np.round(w*255).astype(int); s[:,0]+=255-s.sum(1); p=yup(P).astype(f4); at=dict(POSITION=acc(p,'VEC3',5126,min=p.min(0).tolist(),max=p.max(0).tolist()),NORMAL=acc(np.concatenate([np.round(yup(N)*127).astype(np.int8),np.zeros((len(N),1),np.int8)],1),'VEC3',5120,normalized=True),TEXCOORD_0=acc((U*[1,-1]+[0,1]).astype(f4),'VEC2',5126),JOINTS_0=acc(j.astype(np.uint8),'VEC4',5121),WEIGHTS_0=acc(s.astype(np.uint8),'VEC4',5121,normalized=True)); J['bufferViews'][J['accessors'][at['NORMAL']]['bufferView']]['byteStride']=4
    if c is not None: q=np.round(np.clip(c,0,1)*255).astype(np.uint8); at['COLOR_0']=acc(np.stack([q,q,q,q*0+255],1),'VEC4',5121,normalized=True)
    J['meshes'].append(dict(name=name,primitives=[dict(attributes=at,indices=acc(np.asarray(T,np.uint16).ravel(),'SCALAR',5123))],extras={'bones':BNs})); J['nodes'].append(dict(name=name,mesh=len(J['meshes'])-1,extras={'bones':BNs})); print('N mesh',name,len(P),len(T))
mesh('wear_caftan',CP,CN,Uf,CW,Tf,CC); mesh('wear_trim',Q,TN2,Ur,Wr,Tr); mesh('wear_gold',G,norm(G,Tg),Ug,Wg,Tg)
while len(B)%4: B.append(0)
J['buffers'][0]['byteLength']=len(B); js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); open(S+'/wear.glb','wb').write(struct.pack('<III',0x46546C67,2,20+len(js)+8+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+bytes(B)); print('N glb',os.path.getsize(S+'/wear.glb')//1024,'KB')
