# dress.py : the caftans of everybody, the way of wear.py. python dress.py m _mid [frames] -> cloth_m_mid.npz. Was: the caftan of Argis sewn anew. Heavy wool is laid on a strong body, the arms go down, the cloth falls: folds at the elbows, under the arms, over the belt and down the skirts.
# The folds are carried back to the pose of the model, so the same bones move it.   python wear.py [frames] -> wear.glb (caftan, trim)
import bpy,sys,os,json,struct,math,numpy as np
from mathutils import Vector as V,Matrix as M,Quaternion as Q
from mathutils.bvhtree import BVHTree
S=os.path.dirname(os.path.abspath(__file__)); SX,CUT=sys.argv[1],sys.argv[2].replace('0',''); FR=int(sys.argv[3]) if len(sys.argv)>3 else 70; f4=np.float32; F_=SX=='f'; NM=SX+(CUT or '_')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath='/home/user/repos/volyaukr/demo/models/people.glb'); A=bpy.data.objects['Base'+SX]
XC=.678 if not F_ else .614; ZC=1.40 if not F_ else 1.36; CT=(0,.066,1.456) if not F_ else (0,.054,1.418); ZB=.985 if not F_ else .955; ZL=.80; BZ=1.028 if not F_ else 1.005; BN=[b.name for b in A.data.bones]; sc=bpy.context.scene
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def get(n):
    o=bpy.data.objects[SX+'_'+n]; m=o.data; P=np.array([v.co[:] for v in m.vertices]); T=np.array([p.vertices[:] for p in m.polygons]); W=np.zeros((len(P),len(BN))); gi={g.index:BN.index(g.name) for g in o.vertex_groups if g.name in BN}
    for v in m.vertices:
        for g in v.groups:
            if g.group in gi: W[v.index,gi[g.group]]=g.weight
    W/=W.sum(1,keepdims=True); L=np.array([l.vertex_index for l in m.loops]); u=np.array([d.uv[:] for d in m.uv_layers[0].data]); U=np.zeros((len(P),2)); U[L]=u
    c=np.ones(len(P)); 
    if m.color_attributes: 
        a=m.color_attributes[0]; q=np.array([d.color[0] for d in a.data]); 
        if a.domain=='POINT': c=q
        else: c[L]=q
    return P,T,W,U,c
def norm(P,T):
    N=np.zeros_like(P); n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); [np.add.at(N,T[:,k],n) for k in range(3)]; return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def weld(P,T,W,e=2e-4):
    k={}; mp=np.zeros(len(P),int); L=[]
    for i,p in enumerate(P):
        q=tuple(np.round(p/e).astype(int)); 
        if q not in k: k[q]=len(L); L.append(i)
        mp[i]=k[q]
    T2=mp[T]; ok=(T2[:,0]!=T2[:,1])&(T2[:,1]!=T2[:,2])&(T2[:,0]!=T2[:,2]); return P[L],T2[ok],W[L],mp,ok
def split(T,*A_):
    """each triangle into four; the values are halves between the ends"""
    E={}; n=len(A_[0]); ab=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in E: E[k]=n+len(ab); ab.append(k)
        return E[k]
    R=[]
    for a,b,c in T.tolist(): x,y,z=mid(a,b),mid(b,c),mid(c,a); R+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
    ab=np.array(ab); return (np.array(R),)+tuple(np.concatenate([q,(q[ab[:,0]]+q[ab[:,1]])/2]) for q in A_)
def smooth(P,T,it,lam=.5):
    e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); e=np.unique(np.sort(e,1),axis=0); d=np.bincount(e.ravel(),minlength=len(P))[:,None]; P=P.copy()
    for _ in range(it): s=np.zeros_like(P); np.add.at(s,e[:,0],P[e[:,1]]); np.add.at(s,e[:,1],P[e[:,0]]); P+=lam*(s/np.maximum(d,1)-P)
    return P
P0,T0,W0,U0,C0=get('caftan'+CUT); Pt,Tt,Wt,Ut,Ct=get('trousers')
# a belt draws the waist in
def belted(P): t=np.clip(1-abs(P[:,2]-BZ)/.085,0,1); t=t*t*(3-2*t)*(abs(P[:,0])<.21); P=P.copy(); P[:,0]*=1-(.075 if not F_ else .11)*t; P[:,1]=.02+(P[:,1]-.02)*(1-(.06 if not F_ else .09)*t); return P
# a strong man: chest, back under the arms, shoulders, arms (x side, y back is +, z up)
def strong(P):
    x,y,z=abs(P[:,0]),P[:,1],P[:,2]; g=lambda c,s:np.exp(-(((P*[1,1,1]-c*np.array([1,1,1]))/s)**2).sum(1)); D=np.zeros_like(P)
    for sd in(1,-1):
        for c,s,d in(((.085,-.13,1.36),(.075,.10,.075),(0,-.020,0)),((.085,.13,1.40),(.10,.10,.12),(0,.012,0)),((.17,.04,1.30),(.07,.12,.10),(.013,0,0)),((.225,.05,1.50),(.075,.12,.07),(0,0,.012)),((.33,0,1.46),(.075,.14,.12),None),((.55,.05,1.46),(.07,.14,.12),None)):
            w=g(np.array(c)*[sd,1,1],np.array(s))[:,None]
            if d is None: q=P-np.array([0,.066,1.456]); q[:,0]=0; q/=np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1e-6); D+=w*q*(.011 if c[0]<.4 else .008)
            else: D+=w*np.array(d)*[sd,1,1]
    return P+D
P0s=P0+(strong(P0)-P0)*(.25 if not F_ else 0); Pw,Tw,Ww,mp,_=weld(P0s,T0,W0); Pw=belted(Pw); print('N weld',len(P0),len(Pw),len(Tw))
# the ragged edges of the old cut are laid under the cuffs and the collar
ed={}
for a,b,c in Tw.tolist():
    for q in((a,b),(b,c),(c,a)): k=(min(q),max(q)); ed[k]=ed.get(k,0)+1
bd=np.array(sorted({i for k,v in ed.items() if v==1 for i in k})); Pr,Tr,Wr,Ur,Cr=get('trim'+CUT)
for i in bd:
    x,y,z=Pw[i]; 
    if abs(x)>XC-.078: sg=1 if x>0 else -1; q=np.array([y-CT[1],z-CT[2]]); q=q/np.linalg.norm(q)*min(np.linalg.norm(q),.036); Pw[i]=[sg*XC,q[0]+CT[1],q[1]+CT[2]]
    elif z>ZC and abs(x)<.16:
        co=Pr[(Pr[:,2]>ZC+.02)&(Pr[:,2]<1.57)&(np.hypot(Pr[:,0],Pr[:,1]-.03)<.13)&(abs(Pr[:,0])<.12)]; an=np.arctan2(co[:,0],co[:,1]-.03); a=math.atan2(x,y-.03); d=abs((an-a+math.pi)%(2*math.pi)-math.pi); q=co[d<.20]; lo=q[:,2].min(); q=q[q[:,2]<lo+.09]; r=np.hypot(q[:,0],q[:,1]-.03).mean()-.002; zz=lo+.030+.026*(1-max(0,-math.cos(a))**2); Pw[i]=[math.sin(a)*r,.03+math.cos(a)*r,zz]
nbv=[set() for _ in Pw]; [(nbv[a].update((b,c)),nbv[b].update((a,c)),nbv[c].update((a,b))) for a,b,c in Tw.tolist()]
ring={int(i) for i in bd if abs(Pw[i][0])>XC-.078 or Pw[i][2]>ZC}; fixed=set(ring); near_=set(ring)
for _ in range(2): near_|={j for i in near_ for j in nbv[i]}
for _ in range(9):
    N_=Pw.copy()
    for i in near_-fixed: N_[i]=.4*Pw[i]+.6*Pw[list(nbv[i])].mean(0)
    # along the edge itself the points spread evenly
    for i in fixed:
        q=[j for j in nbv[i] if j in fixed and ed.get((min(i,j),max(i,j)))==1]
        if len(q)==2: N_[i]=.5*Pw[i]+.25*(Pw[q[0]]+Pw[q[1]])
    Pw=N_
EDGE=np.array(sorted(ring)); print('N edge',len(bd),len(ring)); T1,P1,W1=split(Tw,Pw,Ww); n1=len(P1); T2,P2,W2=(T1,P1,W1) if os.environ.get('LV','1')=='1' else split(T1,P1,W1); print('N cloth',n1,len(P2),len(T2))
# pose at rest and with the arms down
def pose(k):
    bpy.context.view_layer.objects.active=A; A.animation_data and A.animation_data_clear()
    for b in A.pose.bones: b.matrix_basis=M()
    bpy.context.view_layer.update()
    def turn(n,ax,an): b=A.pose.bones[n]; p=b.head.copy(); b.matrix=M.Translation(p)@M.Rotation(an,4,ax)@M.Translation(-p)@b.matrix; bpy.context.view_layer.update()
    for s,g in(('L',1),('R',-1)):
        turn('Shoulder.'+s,'Y',g*k*math.radians(7)); turn('UpperArm.'+s,'Y',g*k*math.radians(52)); turn('UpperArm.'+s,'X',-k*math.radians(10)); d=(A.pose.bones['LowerArm.'+s].tail-A.pose.bones['LowerArm.'+s].head); turn('LowerArm.'+s,V((-1,0,0)) if 1 else 'X',k*math.radians(34)); turn('UpperLeg.'+s,'Y',-g*k*math.radians(0 if F_ or CUT=='_long' else 3))
    return np.array([np.array(A.pose.bones[n].matrix@A.data.bones[n].matrix_local.inverted()) for n in BN])
def lbs(P,W,B): Mx=np.tensordot(W,B,1); return np.einsum('nij,nj->ni',Mx[:,:3,:3],P)+Mx[:,:3,3],Mx
Bf=pose(1.); P2p,Mx2=lbs(P2,W2,Bf); K=24
Ws=[lbs(P2,W2,pose(k/K*1.))[0] for k in range(K+1)]
# the body under it
Pt=Pt+norm(Pt,Tt)*(.036*ss(.40,.62,Pt[:,2]))[:,None]   # the skirts must clear the legs of a man who strides
Tb,Pb,Wb=T1,P1,W1; Nb=norm(Pb,Tb); y=Pb[:,2]; sk=ss(.99,.94,y); Pc=smooth(Pb-Nb*(.017*(1-sk))[:,None],Tb,3); Pc=np.where((Pb[:,2]<ZB-.02)[:,None],Pb-Nb*(.018+.022*ss(ZB,ZB-.35,Pb[:,2]))[:,None],Pc); Fb=Tb   # a form inside the skirt, so that it does not fall in between the legs
def body(k):
    B=pose(k); a=lbs(Pc,Wb,B)[0]; b=lbs(Pt,Wt,B)[0]; return np.concatenate([a,b])
FT=np.concatenate([Fb,Tt+len(Pc)]); mc=bpy.data.meshes.new('body'); mc.from_pydata(body(0).tolist(),[],FT.tolist()); oc=bpy.data.objects.new('body',mc); sc.collection.objects.link(oc); oc.shape_key_add(name='b')
prev=None
for k in range(K+1):
    q=oc.shape_key_add(name='k%d'%k); q.data.foreach_set('co',body(k/K).astype(f4).ravel())
    for j in(-1,0,1):
        if 0<=k+j<=K: q.value=1. if j==0 else 0.; q.keyframe_insert('value',frame=k+j+1)
m=oc.modifiers.new('c','COLLISION'); oc.collision.thickness_outer=.004; oc.collision.cloth_friction=8; oc.collision.damping=.5
me=bpy.data.meshes.new('cloth'); me.from_pydata(P2.tolist(),[],T2.tolist()); ob=bpy.data.objects.new('cloth',me); sc.collection.objects.link(ob); z=P2[:,2]; x=abs(P2[:,0]); arm=(x>(.2 if not F_ else .17))&(z>(1.3 if not F_ else 1.26))
belt=np.maximum(0,1-abs(z-BZ)/.030)*(~arm); belt=np.clip(belt*2,0,1); cuff=ss(XC-.023,XC-.010,x)*arm; coll=np.zeros(len(P2)); coll[EDGE]=1; pin=np.maximum.reduce([belt,cuff,coll]); print('N pin',(belt>0).sum(),(cuff>0).sum(),(coll>0).sum())
vg=ob.vertex_groups.new(name='pin'); [vg.add([int(i)],float(pin[i]),'REPLACE') for i in np.where(pin>0)[0]]
vs=ob.vertex_groups.new(name='grow'); gr=np.where(arm,.45,np.where(z>BZ+.02,.38,.85))*(1-pin); [vs.add([int(i)],float(gr[i]),'REPLACE') for i in range(len(P2)) if gr[i]>0]
ob.shape_key_add(name='b')
for k in range(K+1):
    q=ob.shape_key_add(name='k%d'%k); q.data.foreach_set('co',Ws[k].astype(f4).ravel())
    for j in(-1,0,1):
        if 0<=k+j<=K: q.value=1. if j==0 else 0.; q.keyframe_insert('value',frame=k+j+1)
c=ob.modifiers.new('cloth','CLOTH'); s=c.settings; s.quality=7; s.mass=.35; s.air_damping=1.5; s.tension_stiffness=s.compression_stiffness=25; s.shear_stiffness=8; s.bending_stiffness=float(os.environ.get('BEND','7')); s.tension_damping=s.compression_damping=10; s.bending_damping=1.; s.vertex_group_mass='pin'; s.pin_stiffness=3; s.vertex_group_shrink='grow'; s.shrink_min=0.; s.shrink_max=-float(os.environ.get('GROW','.14')); s.use_dynamic_mesh=False
c.collision_settings.collision_quality=3; c.collision_settings.distance_min=.004; c.collision_settings.use_self_collision=True; c.collision_settings.self_distance_min=.007; c.point_cache.frame_start=1; c.point_cache.frame_end=FR+1; sc.frame_start=1; sc.frame_end=FR+1
import time; t0=time.time()
for f in range(1,FR+1):
    sc.frame_set(f); f%5==0 and print('N f',f,round(time.time()-t0),flush=True)
dg=bpy.context.evaluated_depsgraph_get(); e=ob.evaluated_get(dg); R=np.empty(len(P2)*3,f4); e.data.vertices.foreach_get('co',R); R=R.reshape(-1,3).astype(float); print('N sim',round(time.time()-t0),'s moved',np.linalg.norm(R-P2p,axis=1).mean().round(4),np.linalg.norm(R-P2p,axis=1).max().round(3)); np.save(S+'/sim_%s.npy'%NM,R)
inv=np.linalg.inv(Mx2); Rr=np.einsum('nij,nj->ni',inv[:,:3,:3],R)+inv[:,:3,3]; np.savez(S+'/cloth_%s.npz'%NM,R=R,Rr=Rr,P2=P2,T2=T2,W2=W2,P1=P1,T1=T1,W1=W1,Pw=Pw,Tw=Tw,mp=mp,P0=P0,P0s=P0s,T0=T0,U0=U0,C0=C0,BN=np.array(BN),pin=pin,Bf=Bf)
