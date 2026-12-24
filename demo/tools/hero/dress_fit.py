# dress_fit.py : what the simulations of dress.py gave -> the clothes of everybody for the game, dress.glb. Caftans and braid on the new cloth, and all that is worn over it (fur, cape, cloak, apron, gold) laid outside
import bpy,sys,os,json,struct,math,numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
S=os.path.dirname(os.path.abspath(__file__)); f4=np.float32; src=open(S+'/dress.py').read(); sys.argv=['x','m','0']; exec(src[src.index("import bpy"):src.index("P0,T0,W0,U0,C0=get(")])
J=dict(asset={'version':'2.0','generator':'dress_fit.py'},scene=0,scenes=[{'nodes':[]}],nodes=[],meshes=[],accessors=[],bufferViews=[],buffers=[{}],extras={}); B=bytearray(); yup=lambda A:np.stack([A[:,0],A[:,2],-A[:,1]],1)
def view(b,**k):
    while len(B)%4: B.append(0)
    J['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=len(b),**k)); B.extend(b); return len(J['bufferViews'])-1
def acc(a,t,ct,**k): J['accessors'].append(dict(bufferView=view(a.tobytes()),componentType=ct,count=len(a),type=t,**k)); return len(J['accessors'])-1
def mesh(name,P,N,U,W,T,c=None):
    j=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,j,1); w/=w.sum(1,keepdims=True); s=np.round(w*255).astype(int); s[:,0]+=255-s.sum(1); p=yup(P).astype(f4); at=dict(POSITION=acc(p,'VEC3',5126,min=p.min(0).tolist(),max=p.max(0).tolist()),NORMAL=acc(np.concatenate([np.round(yup(N)*127).astype(np.int8),np.zeros((len(N),1),np.int8)],1),'VEC3',5120,normalized=True),TEXCOORD_0=acc((U*[1,-1]+[0,1]).astype(f4),'VEC2',5126),JOINTS_0=acc(j.astype(np.uint8),'VEC4',5121),WEIGHTS_0=acc(s.astype(np.uint8),'VEC4',5121,normalized=True)); J['bufferViews'][J['accessors'][at['NORMAL']]['bufferView']]['byteStride']=4
    if c is not None: q=np.round(np.clip(c,0,1)*255).astype(np.uint8); at['COLOR_0']=acc(np.stack([q,q,q,q*0+255],1),'VEC4',5121,normalized=True)
    J['meshes'].append(dict(name=name,primitives=[dict(attributes=at,indices=acc(np.asarray(T,np.uint16).ravel(),'SCALAR',5123))],extras={'bones':BN})); J['nodes'].append(dict(name=name,mesh=len(J['meshes'])-1,extras={'bones':BN})); J['scenes'][0]['nodes'].append(len(J['nodes'])-1); print('N mesh',name,len(P),len(T))
def bary(p,a,b,c):
    v0,v1,v2=b-a,c-a,p-a; d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1; d=d00*d11-d01*d01
    if abs(d)<1e-16: return 1.,0.,0.
    v=(d11*d20-d01*d21)/d; w=(d00*d21-d01*d20)/d; return 1-v-w,v,w
SETS={}
def one(sx,cu):
    global SX,A,F_; SX=sx; A=bpy.data.objects['Base'+sx]; F_=sx=='f'; D=np.load(S+'/cloth_%s.npz'%(sx+(cu or '_')))
    P,T,W,R=D['P1'],D['T1'],D['W1'],D['Rr'][:len(D['P1'])]; P0,T0,U0,C0,mp,Tw=D['P0'],D['T0'],D['U0'],D['C0'],D['mp'],D['Tw']
    d_=R-P; rd_=P*[1,1,0]-[0,.02,0]; rd_/=np.maximum(np.linalg.norm(rd_,axis=1,keepdims=True),1e-6); tg_=np.stack([-rd_[:,1],rd_[:,0],0*rd_[:,0]],1); R=R-tg_*((d_*tg_).sum(1)*.8*ss(1.0,.90,P[:,2]))[:,None]   # the skirt folds in and out but does not turn round the legs
    R1=smooth(R,T,4,.5); k_=(ss(.36,.42,abs(R[:,0]))*ss(.64,.58,abs(R[:,0]))*ss(-.02,.05,R[:,1])*(R[:,2]>1.3))[:,None]; R=smooth(R,T,1,.35); R=R*(1-k_)+R1*k_
    # height of a fold over the mean of the cloth round it: the hollows are darker
    L=smooth(R,T,14,.6); N=norm(R,T); h=((R-L)*N).sum(1); cav=np.clip(.90+h*24,.62,1.06); cav=smooth(np.repeat(cav[:,None],3,1),T,1)[:,0]
    # back to the corners that have their own place on the pattern
    _ok=(mp[T0][:,0]!=mp[T0][:,1])&(mp[T0][:,1]!=mp[T0][:,2])&(mp[T0][:,0]!=mp[T0][:,2]); T0k=T0[_ok]
    nw=int(Tw.max())+1; assert len(T0k)==len(Tw); Tf,Uf,Cf,Wdummy=split(T0k,U0,C0,U0); Pi=np.zeros(len(Uf),int); Pi[Tf.ravel()]=T.ravel(); used=np.unique(Tf); re_=np.zeros(len(Uf),int); re_[used]=np.arange(len(used)); Tf=re_[Tf]; Pi=Pi[used]; Uf=Uf[used]; Cf=Cf[used]
    CP,CN,CW,CC=R[Pi],N[Pi],W[Pi],np.clip(Cf*cav[Pi],0,1); mesh(sx+'_caftan'+cu,CP,CN,Uf,CW,Tf,CC)
    # the braid lies on the cloth where it lay before
    Pr,Tr,Wr,Ur,Cr=get('trim'+cu); Ow,Tz,Wz,m2,ok=weld(Pr,Tr,Wr); 
    for _ in range(1): Tr,Pr,Wr,Ur=split(Tr,Pr,Wr,Ur)
    BV=BVHTree.FromPolygons([V(p) for p in P0.tolist()],T0.tolist()); fine=BVHTree.FromPolygons([V(p) for p in P.tolist()],T.tolist()); NEW=BVHTree.FromPolygons([V(p) for p in R.tolist()],T.tolist()); Q=Pr.copy(); mv=0; TN=norm(Pr,Tr)
    for i,p in enumerate(Pr):
        if p[2]>1.60 or False: continue        # the cap, the boots
        collar=p[2]>1.44 and abs(p[0])<.13 and False
        c,n,f,d=fine.find_nearest(V(p))
        if c is None or d>.05: continue
        a=T[f]; w=bary(np.array(c),*P[a]); w=np.clip(w,0,1); w/=w.sum(); q=w@R[a]; nn=w@N[a]; nn/=np.linalg.norm(nn); on=w@norm(P,T)[a] if 0 else np.array(n); s=(p-np.array(c))@(on if on@(w@CNOLD[a])>0 else -on) if 0 else d
        Q[i]=q+nn*(.0045+min(max(d-.004,0),.004)); mv+=1; Wr[i]=.0*Wr[i]+w@W[a]
    _,mT,_,mQ,okT=weld(Pr,Tr,Wr); Lq=np.zeros((mQ.max()+1,3)); cn=np.bincount(mQ)[:,None]; np.add.at(Lq,mQ,Q); Lq/=cn; Ls=smooth(Lq,mT,5,.5); q_=(Pr[:,2]>(1.43 if not F_ else 1.38))&(Pr[:,2]<1.575)&(abs(Pr[:,0])<.14); Q[q_]=Ls[mQ][q_]
    for i in np.where(q_)[0]: # after the smoothing it lies on the cloth again
        c,n,f,d=NEW.find_nearest(V(Q[i])); 
        if d<.02: a=T[f]; w=np.clip(bary(np.array(c),*R[a]),0,1); nn=w@N[a]; nn/=np.linalg.norm(nn); s=(Q[i]-np.array(c))@nn; Q[i]+=nn*max(0,.0045-s)
    print('N trim',len(Pr),'moved',mv); mesh(sx+'_trim'+cu,Q,norm(Q,Tr),Ur,Wr,Tr); SETS.setdefault(sx,[]).append((R,T,Q,Tr,P))
for a in(('m',''),('m','_mid'),('m','_long'),('f',''),('f','_short')): one(*a)
def belted(P): t=np.clip(1-abs(P[:,2]-BZ)/.085,0,1); t=t*t*(3-2*t)*(abs(P[:,0])<.21); P=P.copy(); P[:,0]*=1-(.075 if not F_ else .11)*t; P[:,1]=.02+(P[:,1]-.02)*(1-(.06 if not F_ else .09)*t); return P
for sx in 'mf':
    SX=sx; F_=sx=='f'; BZ=1.028 if not F_ else 1.005; P_,T_,W_,U_,C_=get('leather'); P_=belted(P_); mesh(sx+'_leather',P_,norm(P_,T_),U_,W_,T_,C_)
# what is worn over the caftan: finer, softer, and nowhere under the cloth of any cut
for sx,L in(('m',('fur','cape','cloak','cloaktrim','apron_mid','aprontrim_mid','gold')),('f',('fur','cape','apron','aprontrim','gold'))):
    SX=sx; A=bpy.data.objects['Base'+sx]; F_=sx=='f'; BZ=1.028 if not F_ else 1.005; TB=[BVHTree.FromPolygons([V(p) for p in np.concatenate([R,Q]).tolist()],np.concatenate([T,Tr+len(R)]).tolist()) for R,T,Q,Tr,P in SETS[sx]]; ax=.03; prev=None
    for n in L:
        Pg,Tg,Wg,Ug,Cg=get(n)
        if n in('fur','cape','cloak'):
            Tg,Pg,Wg,Ug,Cg=split(Tg,Pg,Wg,Ug,Cg); w_,tw,_,mq,ok=weld(Pg,Tg,Wg); Pg=smooth(w_,tw,2,.4)[mq]
        w_,tw,_,mq,ok=weld(Pg,Tg,Wg); G=w_.copy()
        if n=='gold':
            t_=G[:,2]>(1.40 if not F_ else 1.36); i_=np.where(t_)[0]; an=np.arctan2(G[i_,0],G[i_,1]-.03); K_=48; need=np.zeros(K_); bn=((an+math.pi)/(2*math.pi)*K_).astype(int)%K_; out_=lambda a:np.array([math.sin(a)*.8,math.cos(a)*.8,.62])/1.291
            for j,a,b in zip(i_,an,bn):
                d=out_(a)
                for B_ in TB:
                    h=B_.ray_cast(V((G[j]+d*.12).tolist()),V((-d).tolist()),.24)
                    if h[0] is not None: need[b]=max(need[b],(np.array(h[0])-G[j])@d+.0015)
            need=np.minimum(need,.030); need=np.array([max(need[(k+e)%K_] for e in(-1,0,1)) for k in range(K_)]); need=np.convolve(np.concatenate([need[-4:],need,need[:4]]),np.ones(5)/5,'same')[4:-4]
            for j,a in zip(i_,an): t=(a+math.pi)/(2*math.pi)*K_-.5; f=int(math.floor(t)); G[j]+=out_(a)*(need[f%K_]*(1-t+f)+need[(f+1)%K_]*(t-f))
            rest=np.where(~t_)[0]
        else: rest=np.arange(len(G))
        off={'fur':.010,'cape':.014,'cloak':.012,'cloaktrim':.015,'gold':.004}.get(n,.007); push=np.zeros((len(G),3)); G=belted(G) if n in('fur','apron','apron_mid') else G; no=norm(G,tw)
        for i in rest:
            c0=np.array([0,.03,G[i][2]]); d=G[i]-c0; x_=abs(G[i][0]); 
            if G[i][2]>(1.42 if not F_ else 1.38): d=d+[0,0,.10]       # over the shoulders outwards and up
            r_=np.linalg.norm(d); d/=max(r_,1e-6); m=0
            for B_ in TB:
                h=B_.ray_cast(V((G[i]+d*.14).tolist()),V((-d).tolist()),.24)
                if h[0] is not None: q_=(np.array(h[0])-G[i])@d+off; m=max(m,q_ if q_<.045 else 0)   # farther out it is a sleeve
            push[i]=d*m
        # pushed evenly, so that the piece keeps its fold and does not become a cast of what is under it
        mg=np.linalg.norm(push,axis=1); q=smooth(np.stack([mg]*3,1),tw,6,.5)[:,0]; q=np.maximum(q,mg*.96); dr=push/np.maximum(mg,1e-6)[:,None]; nb=smooth(np.where(mg[:,None]>1e-6,dr,0),tw,8,.5); nl=np.linalg.norm(nb,axis=1,keepdims=True); dr=np.where(mg[:,None]>1e-6,dr,nb/np.maximum(nl,1e-6)); G=G+dr*q[:,None]; print('N over',sx,n,len(G),'pushed',(mg>0).sum(),mg.max().round(3)); G=G[mq]
        N=norm(w_*0+G[np.unique(mq,return_index=True)[1]],tw)[mq]; mesh(sx+'_'+n,G,N,Ug,Wg,Tg,Cg)
while len(B)%4: B.append(0)
J['buffers'][0]['byteLength']=len(B); js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); open(S+'/dress.glb','wb').write(struct.pack('<III',0x46546C67,2,20+len(js)+8+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+bytes(B)); print('N glb',os.path.getsize(S+'/dress.glb')//1024,'KB')
