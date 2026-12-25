# The heads of everyone else: one anatomical man and one woman, each with a dozen shapes (id_*) from which the game mixes a face of its own for every
# person. python heads.py m|f [size] -> head_m.glb / head_f.glb: face, eyes, brow (brows, lashes), beard, locks, top (hair in cards)
import bpy,sys,os,json,struct,math,io,numpy as np
S=os.path.dirname(os.path.abspath(__file__)); A=sys.argv[1:]; SX=A[0]; F_=SX=='f'; N_=int(A[1]) if len(A)>1 else 1024; sys.argv=['x']; sys.path.insert(0,S+'/../film/rd'); sys.path.insert(0,S+'/../film'); import head as HD
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
f4=np.float32; g_='female' if F_ else 'male'; YO='macrodetails/caucasian-%s-young'%g_; OL='macrodetails/caucasian-%s-old'%g_; AS='macrodetails/asian-%s-young'%g_; CH='macrodetails/caucasian-%s-child'%g_; UN='macrodetails/universal-%s-young-averagemuscle-averageweight'%g_; UC='macrodetails/universal-%s-child-averagemuscle-averageweight'%g_
BASE={YO:.80,OL:.20,UN:1,'head/head-oval':.25,'eyes/*-eye-height2-incr':.40,'cheek/*-cheek-bones-incr':.25,'chin/chin-prominent-incr':.10,'mouth/mouth-angles-up':.25,HD.E+'eye-left-slit':.24,HD.E+'eye-right-slit':.24,HD.E+'eye-left-closure':.07,HD.E+'eye-right-closure':.07,HD.E+'mouth-compression':.16} if not F_ else {YO:.90,OL:.10,UN:1,'head/head-oval':.55,'eyes/*-eye-height2-incr':.26,'eyes/*-eye-scale-incr':.10,HD.E+'eye-left-closure':.13,HD.E+'eye-right-closure':.13,HD.E+'mouth-compression':.12,'cheek/*-cheek-bones-incr':.30,'chin/chin-width-decr':.15,'mouth/mouth-angles-up':.30,'mouth/mouth-upperlip-volume-incr':.12,'nose/nose-scale-horiz-decr':.12}
HD.WHO['Х']=dict(mix=BASE,skin=(.40,.225,.145) if not F_ else (.47,.275,.185),iris=((.085,.044,.014),(.38,.205,.062)),age=.38 if not F_ else .06,mel=.85,red=.4,bare=True)
# what makes one face unlike another; weights in the game go from 0 to 1 (feature shapes from -1)
ID=dict(old={OL:.75,YO:-.75,'eyes/*-eye-bag-incr':.4,'mouth/mouth-laugh-lines-in':.4},young={OL:-BASE[OL],YO:BASE[OL]},steppe={AS:.55,YO:-.55},child={CH:1,YO:-BASE[YO],OL:-BASE[OL],UC:1,UN:-1},
 thin={'head/head-fat-decr':.8,'cheek/*-cheek-inner-decr':.45,'cheek/*-cheek-volume-decr':.5},heavy={'head/head-fat-incr':.55,'cheek/*-cheek-volume-incr':.45,'neck/neck-double-incr':.35},square={'head/head-square':.6,'chin/chin-width-incr':.45,'chin/chin-bones-incr':.4},long={'head/head-rectangular':.6,'chin/chin-height-incr':.35},round={'head/head-round':.6,'chin/chin-height-decr':.3},
 hook={'nose/nose-hump-incr':.65,'nose/nose-point-down':.35,'nose/nose-scale-vert-incr':.2},nose={'nose/nose-volume-incr':.4,'nose/nose-point-width-incr':.5,'nose/nose-width2-incr':.4},nosl={'nose/nose-scale-vert-decr':.45,'nose/nose-point-up':.4,'nose/nose-scale-horiz-decr':.3},
 lips={'mouth/mouth-upperlip-volume-incr':.5,'mouth/mouth-lowerlip-volume-incr':.5},wide={'mouth/mouth-scale-horiz-incr':.45},brow={'eyebrows/eyebrows-trans-down':.45,'eyebrows/eyebrows-angle-down':.3},eyes={'eyes/*-eye-scale-incr':.35,'eyes/*-eye-corner2-up':.3},chin={'chin/chin-prominent-incr':.6,'chin/chin-cleft-incr':.4})
import world as WL; g=WL.boot(WL.RD+'/g0',64,1); sc=bpy.context.scene; link=sc.collection.objects.link; H=HD.Head('Х',link,5.05,1.75); H.dirt=.13 if not F_ else .05; X=H.X
def deltas():
    """every identity as a shift of all points, the eyes kept in their place"""
    P,U,F,FT,G=HD.mh.base(); jj=[np.unique(np.concatenate([F[i] for i in np.where(G==n)[0]])) for n in('joint-l-eye','joint-r-eye')]; a=HD.mh.shape(HD.spread(BASE)); R={}; o0=(a[jj[0]].mean(0)+a[jj[1]].mean(0))/2
    for k,m in ID.items():
        q=dict(BASE)
        for n,w in m.items(): q[n]=q.get(n,0)+w
        b=HD.mh.shape(HD.spread(q)); o1=(b[jj[0]].mean(0)+b[jj[1]].mean(0))/2; sc_=1.
        if k=='child': sc_=.5*(np.ptp(a[H.idx][:,1])/np.ptp(b[H.idx][:,1])+np.ptp(a[H.idx][:,0])/np.ptp(b[H.idx][:,0]))*.97
        d=((b-o1)*sc_-(a-o0))*HD.SC; R['id_'+k]=(d[H.idx],d[jj[0]].mean(0),d[jj[1]].mean(0))
    return R
IDD=deltas(); print('N id',{k:(round(float(abs(v[0]).max()),4),v[1].round(4).tolist()) for k,v in IDD.items()})
def marks(h):
    Y=h.X; c=(abs(Y[:,0])<.012)&(Y[:,2]>.06); l=Y[c&(h.lip>.35)]; m=Y[(h.lip>.35)&(Y[:,2]>.03)]; return dict(lip=l[:,1].max(),low=l[:,1].min(),corner=abs(m[:,0]).max(),brow=float(np.polyval(h.brow,.034)),chin=Y[(abs(Y[:,0])<.01)&(Y[:,2]>.07)&(Y[:,1]<1.62)][:,1].min())
R0=HD.Head('Олесь',link,5.05,1.75); m0=marks(R0); m1=marks(H); bpy.data.objects.remove(R0.ob); print('N marks',{k:(round(m0[k],4),round(m1[k],4)) for k in m0}); DL=m1['lip']-m0['lip']; DB=m1['brow']-m0['brow']; SW=m1['corner']/m0['corner']
# the clothes, moved into the space of this head: women are smaller
SCL=.95 if F_ else 1.; EY0=np.array([0,1.698,.065]); EY1=np.array([0,1.656,.0588]) if F_ else EY0; out=lambda P:(np.asarray(P)-EY0)*SCL+EY1; inn=lambda P:(np.asarray(P)-EY1)/SCL+EY0
bpy.ops.import_scene.gltf(filepath='/home/user/repos/volyaukr/demo/models/people.glb'); up=lambda C:np.stack([C[:,0],C[:,2],-C[:,1]],1); OLD={}
for o in list(bpy.data.objects):
    if o.name.startswith(SX+'_') and o.type=='MESH' and not o.name.endswith('__lo'): C=np.empty(len(o.data.vertices)*3,f4); o.data.vertices.foreach_get('co',C); OLD[o.name[2:]]=(inn(up(C.reshape(-1,3))),[tuple(p.vertices) for p in o.data.polygons])
def tree(*n):
    P=[];F=[];k=0
    for a in n: P+=OLD[a][0].tolist(); F+=[tuple(i+k for i in f) for f in OLD[a][1]]; k+=len(OLD[a][0])
    return BVHTree.FromPolygons([V(p) for p in P],F)
WEAR=tree('caftan','trim','fur')
# ---- the light mesh: the outer skin only, with its own UV
P0,U,F,FT,G=HD.mh.base(); keep=[i for i in np.where(G=='body')[0] if min(P0[F[i]][:,1])>5.05 and max(abs(P0[F[i]][:,0]))<1.75]; mp={int(a):k for k,a in enumerate(H.idx)}
ins=np.empty(len(X),f4); H.me.attributes['inside'].data.foreach_get('value',ins)
Ff=[]; 
for i in keep:
    if any(a not in mp for a in F[i]): continue
    q=[mp[a] for a in dict.fromkeys(F[i])]
    if len(q)<3 or X[q,1].max()<1.462 or abs(X[q,0]).max()>.098 and X[q,1].min()<1.53: continue
    if len(dict.fromkeys(FT[i]))!=len(q): continue
    Ff.append((q,FT[i][:len(q)]))
# the sheet laid anew: the head takes most of it and the face most of the head; ears, neck and mouth go into a strip below
par={}
def fd(a):
    while par.setdefault(a,a)!=a: a=par[a]
    return a
for _,T in Ff:
    for t in T[1:]: par[fd(t)]=fd(T[0])
isl={}
for _,T in Ff:
    for t in T: isl.setdefault(fd(t),set()).add(t)
isl=sorted((sorted(v) for v in isl.values()),key=len,reverse=True); NU=np.zeros((len(U),2)); print('N islands',[len(i) for i in isl])
ts=np.linspace(0,1,2001)
def warp(c,w,k):
    d=1+k*np.exp(-((ts-c)/w)**2); q=np.cumsum(d); q=(q-q[0])/(q[-1]-q[0]); return lambda v:np.interp(v,ts,q)
i=np.array(isl[0]); q=U[i]; l_,h_=q.min(0),q.max(0); q=(q-l_)/(h_-l_); t2x={}; 
for Q,T in Ff:
    for a_,t in zip(Q,T): t2x[t]=a_
e_=np.array([k for k in range(len(i)) if np.linalg.norm(X[t2x[i[k]]]-[0,1.665,.10])<.045]); c_=q[e_].mean(0); print('N face at',c_); NU[i]=np.stack([warp(c_[0],.20,3.2)(q[:,0])*.98+.01,warp(c_[1],.17,3.4)(q[:,1])*.82+.17],1)
x_=.01
for I in isl[1:]:
    I=np.array(I); q=U[I]; l_,h_=q.min(0),q.max(0); d_=max((h_-l_)[1]/.14,(h_-l_)[0]/.30); NU[I]=(q-l_)/d_+[x_,.008]; x_+=(h_-l_)[0]/d_+.015
print('N strip',x_); U=NU; lo=np.zeros(2); hi=lo; k=1.; print('N uv',lo,hi,'faces',len(Ff)); key={}; VI=[]; VU=[]; TR=[]
for q,T in Ff:
    r=[]
    for a,t in zip(q,T):
        if (a,t) not in key: key[(a,t)]=len(VI); VI.append(a); VU.append(U[t])
        r.append(key[(a,t)])
    for j in range(1,len(r)-1): TR.append((r[0],r[j],r[j+1]))
VI=np.array(VI); VU=np.array(VU,f4); TR=np.array(TR,np.uint32); print('N light',len(VI),len(TR))
# under the collar the neck draws in, so that it never comes through the cloth
def neck(P): Q=P.copy(); e=np.maximum(abs(Q[:,0])-.064,0)*(Q[:,1]<1.545)*np.clip((1.545-Q[:,1])/.02,0,1); Q[:,0]-=np.sign(Q[:,0])*e*.85; Q[:,1]-=e*.9; t=np.clip((1.500-Q[:,1])/.05,0,1); Q[:,0]*=1-(.06 if not F_ else .26)*t; Q[:,2]=-.03+(Q[:,2]+.03)*(1-(.10 if not F_ else .16)*t); return Q
XN=neck(X)
np.savez(S+'/faceX_%s.npz'%SX,X=out(X[VI]),T=TR,A=out(X),idx=H.idx)   # the neck as it was, for the bare trunk (bare.py)
if os.environ.get('NECK_ONLY'): sys.exit()
lo_me=bpy.data.meshes.new('low'); lo_me.from_pydata(H.bl(X[VI]).tolist(),[],TR.tolist()); lo_me.shade_smooth(); u=lo_me.uv_layers.new(name='u'); u.data.foreach_set('uv',VU[TR.ravel()].ravel())
# smooth normals over the seams of the UV
def normals(P):
    n=np.zeros_like(P); T=VI[TR]; c=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    for j in range(3): np.add.at(n,T[:,j],c)
    return n/np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
NO=normals(X); lo_me.normals_split_custom_set_from_vertices(H.bl(NO[VI]).tolist()); LO=bpy.data.objects.new('low',lo_me); link(LO)
# ---- textures: skin with its colour, relief and shine, taken from the fine head
HN,sp=g['N'],g['setp']; n=HD.skin(HN,H,sp); [H.me.materials.append(m) for m in(n.m,n.m,n.m,n.m)]; H.ob.modifiers[-1].levels=3
sc.render.engine='CYCLES'; sc.cycles.samples=6; sc.cycles.use_denoising=False; sc.render.bake.use_selected_to_active=True; sc.render.bake.cage_extrusion=.004; sc.render.bake.max_ray_distance=.012; sc.render.bake.margin=12
lm=bpy.data.materials.new('low'); lm.use_nodes=True; lo_me.materials.append(lm); ti=lm.node_tree.nodes.new('ShaderNodeTexImage'); lm.node_tree.nodes.active=ti
for o in bpy.data.objects: o.select_set(False); o.hide_render=o not in(H.ob,LO)
H.ob.select_set(True); LO.select_set(True); bpy.context.view_layer.objects.active=LO
def bake(kind,spp):
    im=bpy.data.images.new(kind,N_,N_,float_buffer=True); im.colorspace_settings.name='Non-Color'; ti.image=im; sc.cycles.samples=spp
    out=next(x for x in n.n if x.type=='OUTPUT_MATERIAL'); 
    if kind in('col','rough'):
        e=n.add('ShaderNodeEmission'); s=n.b.inputs['Base Color' if kind=='col' else 'Roughness'].links[0].from_socket; n.k(s,e.inputs['Color']); n.k(e.outputs[0],out.inputs[0]); bpy.ops.object.bake(type='EMIT'); n.k(n.b.outputs[0],out.inputs[0])
    else: bpy.ops.object.bake(type='NORMAL')
    a=np.empty(N_*N_*4,f4); im.pixels.foreach_get(a); return a.reshape(N_,N_,4)[::-1,:,:3].copy()
import time; t0=time.time(); COL=bake('col',12); RO=bake('rough',4); NM=bake('nrm',6); print('N baked',round(time.time()-t0,1)); np.savez(S+'/bake.npz',COL=COL,RO=RO,NM=NM)
# ---- hair in cards
r=np.random.RandomState(5); tr=cKDTree(X); BV=H.bv
C=dict(r=[],l=[],p=[],n=[],u=[],c=[],w=[],x=[],m={k:[] for k in ['blink','frown','open']+list(IDD)+['id_beard']})
EX=dict(blink=H.D['shutL']+H.D['shutR'],open=H.D['open'],**{k:v[0] for k,v in IDD.items()})
def card(Q,w,side,out,strip,shade,wt,root=None,mor=None,taper=.55,lg=0):
    """a ribbon along points Q; strip: which lock of the sheet; wt: share of the neck at the tip"""
    b=len(C['p']); m=len(Q); root=Q[0] if root is None else root; d,j=tr.query(root,k=4); a=1/(d+1e-4); a/=a.sum()
    for i in range(m):
        t=i/(m-1); T=Q[min(m-1,i+1)]-Q[max(0,i-1)]; T/=np.linalg.norm(T)+1e-9; o=out-T*out.dot(T); o/=np.linalg.norm(o)+1e-9; s=np.cross(T,o); ww=w*(1-(1-taper)*t*t)
        for sg in(-1,1):
            C['p'].append(Q[i]+s*sg*ww/2-o*abs(sg)*ww*.10); q=o+s*sg*.55-T*.15; C['n'].append(q/np.linalg.norm(q)); C['u'].append(((strip+(.02 if sg<0 else .98))/8,t*.985+.007)); C['c'].append(shade*(.62+.38*min(1,t*2.2))); C['w'].append(wt*t)
            C['r'].append(int(j[0])); C['l'].append(lg*t**1.3)
    for i in range(m-1): q=b+i*2; C['x']+=[(q,q+1,q+2),(q+1,q+3,q+2)]
def grow(p,nn,d,L,grav,lift,n,off,wear=False,hug=None):
    p=np.array(p); nn=np.array(nn); d=np.array(d,float); d-=nn*d.dot(nn); d/=np.linalg.norm(d)+1e-9; d+=nn*lift; d/=np.linalg.norm(d); Q=[p-nn*.0012]
    for i in range(n-1):
        d=d+np.array(grav)/n+r.normal(0,.05,3); d/=np.linalg.norm(d); q=Q[-1]+d*L/(n-1)
        for B,o in((BV,off),)+(((WEAR,.008),) if wear else ()):
            h=B.find_nearest(V(q.tolist()))
            if h[0] is not None and h[3]<.05:
                w=np.array(h[1]); w=w if B is WEAR or w.dot(nn)>-.2 else -w; q=q+w*max(0,o*min(1,(i+1)/1.5)-(q-np.array(h[0])).dot(w))
        if hug is not None and i<hug:   # combed hair lies on the head
            h=BV.find_nearest(V(q.tolist())); w=q-np.array(h[0]); w/=np.linalg.norm(w)+1e-9; q=np.array(h[0])+w*(off*min(1,(i+1)/2)); e=q-Q[-1]; d=d-w*max(0,d.dot(w)); d/=np.linalg.norm(d)
        Q.append(q)
    return np.array(Q)
T=np.array([t for f in H.body for t in [(f[0],f[a],f[a+1]) for a in range(1,len(f)-1)]]); A3=X[T]; cr=np.cross(A3[:,1]-A3[:,0],A3[:,2]-A3[:,0]); ar=np.linalg.norm(cr,axis=1)/2; cen=A3.mean(1); fn=cr/(np.linalg.norm(cr,axis=1)[:,None]+1e-12)
def sample(k,mask):
    q=np.where(mask(cen)&(ins[T].max(1)<.2))[0]; t=q[r.choice(len(q),k,p=ar[q]/ar[q].sum())]; a=r.rand(k,2); a=np.where((a.sum(1)>1)[:,None],1-a,a); b=np.stack([1-a.sum(1),a[:,0],a[:,1]],1); return (A3[t]*b[:,:,None]).sum(1),fn[t],(H.lip[T[t]]*b).sum(1)
def beard_line(x): return 1.640+.95*np.clip(x-.040,0,1)
BY=1.7090 if not F_ else 1.7105
PART={}
def part(n,f):
    a=len(C['x']); f(); PART[n]=(a,len(C['x']))
def beard():
    # beard: long on the chin, short up the cheeks
    P,Nn,L_=sample(5200,lambda c:(c[:,1]>1.545)&(c[:,1]<1.70)&(c[:,2]>-.02)&(abs(c[:,0])<.095)); x=abs(P[:,0]); ok=(P[:,1]<beard_line(x))&(L_<.10)&~((P[:,1]>1.606+DL)&(x<.0275))&~((P[:,1]>1.597+DL)&(P[:,1]<1.607+DL)&(x>.006)&(x<.022)&(r.rand(len(x))<.6))&(Nn[:,1]>-.93); P,Nn=P[ok],Nn[ok]; o=np.argsort(P[:,1]); sel=np.sort(r.choice(len(o),min(520,len(o)),replace=False)); P,Nn=P[o][sel],Nn[o][sel]
    for p,nn in zip(P,Nn):
        ax=abs(p[0]); lowf=np.clip((1.640-p[1])/.06,0,1)*np.clip(1-ax/.085,0,1); L=(.014+.030*lowf**.8)*r.uniform(.8,1.15); card(grow(p,nn,(p[0]*2.2,-1,.35),L,(-p[0]*5,-1.1,.10),.42,4,.004),.0095+.004*lowf,None,nn+np.array([0,0,.25]),r.randint(0,5),r.uniform(.72,1.05),.10,lg=.075*lowf)
    # moustache, parted in the middle and drawn down into the beard
    P,Nn,L_=sample(2600,lambda c:(abs(c[:,0])<.036)&(c[:,1]>1.625+DL)&(c[:,1]<1.660+DL)&(c[:,2]>.05)); x=abs(P[:,0]); u_=x/.031; ok=(P[:,1]<1.6482+DL-.0125*u_**1.6)&(P[:,1]>1.6395+DL-.0125*np.clip(u_-.35,0,1)**1.2)&(x>.0015)&(x<.034)&(L_<.4); P,Nn=P[ok][:150],Nn[ok][:150]
    for p,nn in zip(P,Nn): sd=np.sign(p[0]); a=abs(p[0])/.031; card(grow(p,nn,(sd*(.55+.6*a),-.75-.3*a,.10),r.uniform(.0105,.015)*(1+1.0*a),(sd*.10,-.95,-.10),.17,4,.0022),.0056,None,nn,r.randint(0,5),r.uniform(.75,1.05),.04)
def brows():
    # brows
    P,Nn,_=sample(12,lambda c:(abs(c[:,0])>.006)&(abs(c[:,0])<.066)&(c[:,1]>1.690)&(c[:,1]<1.740)&(c[:,2]>.045)); x=abs(P[:,0]); u_=(x-.0115)/.0465; yb=BY+DB+.0050*np.sin(np.clip(u_*1.15,0,1)*math.pi*.60)-.0036*np.clip(u_-.76,0,1)/.24; th=(.0058 if not F_ else .0036)*(1-.45*np.clip(u_,0,1)**2); ok=(u_>0)&(u_<1)&(abs(P[:,1]-yb)<th); P,Nn,u_,yb=P[ok][:340],Nn[ok][:340],u_[ok][:340],yb[ok][:340]
    for p,nn,a,c0 in zip(P,Nn,u_,yb): sd=np.sign(p[0]); card(grow(p,nn,(sd*(.35+.85*a),(.85-1.25*a)-(p[1]-c0)*90,0),r.uniform(.008,.012),(sd*.4,-.25,0),.10,3,.0007),.0034,None,nn,r.randint(0,7),r.uniform(.7,.95),0)
    # lashes
    for q,LL,upw in(('up',.0068 if not F_ else .0084,1),('low',.0031,-1)):
        Y,D=H.LS[q]; o=np.argsort(Y[:,0]); x0,x1=Y[:,0].min()+.0008,Y[:,0].max()-.0004; e=H.eL; py=np.polyfit(Y[:,0]-e[0],Y[:,1],4); pz=np.polyfit(Y[:,0]-e[0],Y[:,2],4); K=9
        for sg in(1,-1):
            for i in range(K):
                xa=[x0+(x1-x0)*(i+q_)/K for q_ in(-.15,1.15)]; b=len(C['p'])
                for xi,uu in zip(xa,(.02,.98)):
                    a=np.array([xi,np.polyval(py,xi-e[0]),np.polyval(pz,xi-e[0])+.0002]); f=(xi-e[0])/.014; l=LL*(.7+.3*min(1,max(0,f+.8))); w=np.linalg.norm(Y-a,axis=1); j=np.argsort(w)[:3]; wt=1/(w[j]+1e-4); wt/=wt.sum(); sh={'blink':D['shutL'],'frown':D['frown'],'open':D['open'],**{k:0*D['open'] for k in C['m'] if k[:3]=='id_'}}
                    for t in(0,.5,1):
                        c=a+t*l*np.array([.38*f,0,.85])+t**1.8*l*np.array([0,(.36 if upw>0 else .5)*upw,-.10])+t*(1-t)*l*np.array([0,-.35*upw,0]); C['p'].append(c*[sg,1,1]); C['n'].append(np.array([0,.3,1.])/1.044); C['u'].append(((7+uu)/8,t*.985+.007)); C['c'].append(.10); C['w'].append(0)
                        C['r'].append(int(tr.query(a*[sg,1,1])[1])); C['l'].append(0)
                C['x']+=[(t_ if (upw*sg>0) else t_[::-1]) for t_ in((b,b+3,b+1),(b+1,b+3,b+4),(b+1,b+4,b+2),(b+2,b+4,b+5))]
# long hair from under the cap: temples and the nape, down to the shoulders
def locks():
    for i in range(170):
        a=r.uniform(-1,1)*2.55; back=math.cos(a); y0=1.699+(.012 if abs(a)>1.75 else -.015)+r.uniform(-.012,.012); d=np.array([math.sin(a),0,-back]); h=BV.ray_cast(V((d*.3+[0,y0,-.02]).tolist()),V((-d).tolist()))
        if h[0] is None: continue
        p=np.array(h[0]); 
        if p[2]>.028: continue
        L=r.uniform(.15,.205)-.02*abs(a/2.5); card(grow(p,d,(d[0]*.05,-1,d[2]*.05+(.05 if abs(a)>1.6 else -.05)),L,(d[0]*.16,-.5,d[2]*.10),.10,7,.006+.007*r.rand(),True),r.uniform(.014,.022),None,d,r.randint(0,5),r.uniform(.5,1.05),.80,taper=.5)
def hairline(x,z): return np.where(z>.035,1.768-.004*np.clip((x-.03)/.02,0,1),np.where(z>.008,1.768-.052*np.clip((.035-z)/.020,0,1),np.where(z>-.030,1.716,np.clip(1.716-(-.030-z)*1.4,1.64,9))))
def top():
    """a head of hair without a cap. Men: from the crown to all sides, over the ears; women: parted in the middle, drawn back over the ears to the nape"""
    P,Nn,_=sample(9000,lambda c:c[:,1]>1.65); x=abs(P[:,0]); ok=P[:,1]>hairline(x,P[:,2])-.002; P,Nn=P[ok],Nn[ok]; o=np.argsort(P[:,1]); P,Nn=P[o],Nn[o]; sel=np.sort(r.choice(len(P),300 if not F_ else 330,replace=False))
    for p,nn in zip(P[sel],Nn[sel]):
        sd=(1 if p[0]>0 else -1); hi=np.clip((p[1]-1.72)/.08,0,1)
        if F_: d=(sd*(.9*hi+.10),-.15-.9*(1-hi),-.45-.7*(1-hi)); L=r.uniform(.11,.15)*(.45+.55*hi); card(grow(p,nn,d,L,(-sd*.10,-.9,-.65),.0,8,.0028+.0030*r.rand()+.0020*hi,hug=8),r.uniform(.016,.024),None,nn,r.randint(0,5),r.uniform(.66,1.02),0,taper=.8)
        else: # swept back from the brow, over the tops of the ears, loose at the nape
            fr=np.clip((p[2]-.0)/.05,0,1); cn=min(1,abs(p[0])/.030); q=np.array([sd*(.45+.3*(1-hi))*cn+r.normal(0,.10),-.1-.8*(1-hi),-.9]) if p[2]>-.03 else np.array([p[0]*7,-.35-.6*(1-hi),(p[2]+.03)*8]); L=r.uniform(.060,.095)*(.6+.4*hi); card(grow(p,nn,q,L,(p[0]*2,-.8,-.35),.05,7,.0035+.0045*r.rand()+.002*fr,hug=5),r.uniform(.014,.021),None,nn,r.randint(0,5),r.uniform(.62,1.05),0,taper=.6)
part('brow',brows)
if not F_: part('beard',beard); part('locks',locks)
part('top',top); print('N cards',len(C['p']),PART)
# ---- the sheet of hair: eight locks side by side, every hair drawn; grey, the game gives the colour
sys.path.append(S+'/cv'); import cv2
def sheet(W=1024,HH=512,ss=3):
    c=np.zeros((HH*ss,W*ss),f4); al=np.zeros_like(c); rr=np.random.RandomState(3)
    for s in range(8):
        w=W*ss/8; x0=s*w; nn,th,cl=((62,1.35,.55),(54,1.35,.35),(70,1.25,.75),(48,1.45,.45),(60,1.3,.6),(20,1.6,.55),(16,1.6,.4),(13,1.0,0))[s]
        for i in range(nn):
            a=(rr.rand() if s<7 else (i+.5)/nn+rr.normal(0,.012)); a=.07+.86*np.clip(a,0,1); te=rr.uniform(.62,1.) if s<7 else rr.uniform(.7,1.); foc=.5+(rr.randint(0,3)-1)*.27; b=a+(foc-a)*cl*rr.uniform(.5,1); wv=rr.uniform(-.05,.05); ph=rr.uniform(0,6); st=rr.uniform(0,.05) if s<5 else 0; t=np.linspace(st,te,26); x=a+(b-a)*t**1.6+wv*np.sin(t*4+ph)*t; pt=np.stack([x0+np.clip(x,.03,.97)*w,t*(HH*ss-1)],1); g_=rr.uniform(.45,1.)
            for k in range(25): z=th*ss*(1-.72*(k/25)**2); q=(tuple(int(v*16) for v in pt[k]),tuple(int(v*16) for v in pt[k+1])); cv2.line(c,*q,float(g_*(.8+.2*math.sin(k*.5+ph))),max(1,round(z)),cv2.LINE_AA,4); cv2.line(al,*q,1.,max(1,round(z)),cv2.LINE_AA,4)
    c=cv2.resize(c,(W,HH),interpolation=cv2.INTER_AREA); al=cv2.resize(al,(W,HH),interpolation=cv2.INTER_AREA); fill=cv2.GaussianBlur(c,(0,0),6)/np.maximum(cv2.GaussianBlur(al,(0,0),6),1e-3); col=np.where(al>.02,c/np.maximum(al,.02),fill)*1.0; col=col*np.clip(al*3,0,1)+fill*(1-np.clip(al*3,0,1)); return col,al
hc,ha=sheet()
def srgb(a): a=np.clip(a,0,1); return np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)
def enc(a,ext,q=88):
    a=(np.clip(a,0,1)*255+.5).astype(np.uint8); a=a[...,[2,1,0,3][:a.shape[2]] if a.shape[2]==4 else [2,1,0]]; return cv2.imencode('.webp',a,[cv2.IMWRITE_WEBP_QUALITY,q])[1].tobytes()
HR=np.dstack([srgb(np.repeat((hc*.75+.25)[:,:,None],3,2)),ha])
# the roots of the beard, the brows and the hair painted on the skin
wp=np.zeros((N_,N_,3),f4); mk=np.zeros((N_,N_),f4)
for t in TR:
    pts=(VU[t]*[1,-1]+[0,1])*N_; x0,y0=np.floor(pts.min(0)).astype(int)-1; x1,y1=np.ceil(pts.max(0)).astype(int)+1; gx,gy=np.meshgrid(np.arange(max(0,x0),min(N_,x1)),np.arange(max(0,y0),min(N_,y1))); a,b,c=pts; dt=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]); 
    if abs(dt)<1e-9: continue
    l1=((b[1]-c[1])*(gx+.5-c[0])+(c[0]-b[0])*(gy+.5-c[1]))/dt; l2=((c[1]-a[1])*(gx+.5-c[0])+(a[0]-c[0])*(gy+.5-c[1]))/dt; l3=1-l1-l2; m=(l1>=-.08)&(l2>=-.08)&(l3>=-.08); wp[gy[m],gx[m]]=l1[m][:,None]*X[VI[t[0]]]+l2[m][:,None]*X[VI[t[1]]]+l3[m][:,None]*X[VI[t[2]]]; mk[gy[m],gx[m]]=1
Wx,Wy,Wz=abs(wp[...,0]),wp[...,1],wp[...,2]; ss_=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1)); lipm=np.zeros((N_,N_),f4); 
nz=cv2.GaussianBlur(np.random.RandomState(1).rand(N_,N_).astype(f4),(0,0),.8*N_/1024); nz=np.clip((nz-nz.mean())/nz.std()*.22+.5,0,1)
bd=ss_(.010,-.012,Wy-beard_line(Wx))*ss_(-.03,-.005,Wz)*ss_(1.535,1.56,Wy); hole=ss_(1.603+DL,1.609+DL,Wy)*ss_(.031,.0255,Wx)*(Wy<1.70); bd*=1-hole; u_=Wx/.031; ms=ss_(-.0015,.0015,1.6515+DL-.0125*u_**1.6-Wy)*ss_(-.0015,.0015,Wy-(1.6385+DL-.0125*np.clip(u_-.35,0,1)**1.2))*ss_(1.12,.98,u_)*(Wz>.05); u2=(Wx-.0115)/.0465; yb=BY+DB+.0050*np.sin(np.clip(u2*1.15,0,1)*math.pi*.60)-.0036*np.clip(u2-.76,0,1)/.24; br=np.exp(-((Wy-yb)/(.0040 if not F_ else .0027))**2)*ss_(-.03,.06,u2)*ss_(1.03,.9,u2)*(Wz>.03)
sc_=ss_(-.004,.004,Wy-np.where(Wz>.035,1.768,np.where(Wz>-.03,1.716,1.66)))*(Wz<.10); BM=np.clip(np.maximum(bd*.80,ms*.8)*(.75+.35*nz),0,1)*mk; TM=np.clip(sc_*(.8+.25*nz),0,1)*mk; TM=np.maximum(TM,np.clip(br*(.95 if not F_ else .85)*(.45+.9*nz),0,1)*mk) # beard in red, the hair of the head in blue: the game gives the colour
IMG={'face':enc(srgb(COL),'webp',90),'face_n':enc(NM,'webp',90),'face_r':enc(np.dstack([BM,RO[...,0],TM]),'webp',80)}
open(S+'/hair.webp','wb').write(enc(HR,'webp',88))
# the eye: white with veins, shadow of the lids, iris
n2=256; yy,xx=np.mgrid[0:n2,0:n2]; ex=(xx+.5)/n2*2-1; ey=1-(yy+.5)/n2*2; R=np.hypot(ex,ey); an=np.arctan2(ey,ex); rr=np.random.RandomState(2); fib=cv2.GaussianBlur(rr.rand(1,720).astype(f4),(0,0),1.2)[0]; fib=(fib-fib.min())/np.ptp(fib); fb_=fib[((an+math.pi)/(2*math.pi)*719).astype(int)]; w0=HD.WHO['Х']['iris']; ri=.40; k_=np.clip(R/ri,0,1); EC=[]
for w0 in(((.085,.044,.014),(.38,.205,.062)),((.115,.085,.05),(.30,.24,.12)),((.12,.165,.18),(.31,.38,.38))):
    ir=np.array(w0[0])[None,None]*(1-fb_[...,None])+np.array(w0[1])[None,None]*fb_[...,None]; ir=ir*(1.25-.45*k_[...,None]); ir*=(1-.85*ss_(.86,1.0,k_))[...,None]; ir=np.where((k_<.36)[...,None],.002,ir); wh=np.array([.50,.44,.39])*(1-.35*ss_(.55,1.0,R))[...,None]; wh=wh*(1-ss_(.5,1.,R)[...,None]*np.array([0,.22,.26])); t=ss_(ri+.012,ri-.012,R)[...,None]; ec=wh*(1-t)+ir*t; ec*=(1-.62*ss_(.05,.62,ey)-.12*ss_(-.25,-.7,ey))[...,None]; EC.append(srgb(ec))
IMG['eye']=enc(np.concatenate(EC,1),'webp',92)
E_=dict(p=[],n=[],u=[],x=[],m={k:[] for k in IDD})
for e in(H.eL,H.eR):
    sg=1 if e[0]>0 else -1; b=len(E_['p']); nu,nv=20,9; yaw=sg*.045; pit=.075
    for j in range(nv+1):
        a=1.25*(j/nv)
        for i in range(nu): f=2*math.pi*i/nu; q=.0157+.0011*max(0,1-(a/.46)**2)**1.2; d=np.array([math.sin(a)*math.cos(f),math.sin(a)*math.sin(f),math.cos(a)]); c,s=math.cos(pit),math.sin(pit); Rx=np.array([[1,0,0],[0,c,-s],[0,s,c]]); c,s=math.cos(yaw),math.sin(yaw); Ry=np.array([[c,0,s],[0,1,0],[-s,0,c]]); D_=Ry@Rx@d; E_['p'].append(np.array([e[0]+sg*.0014,e[1],e[2]])+D_*q); E_['n'].append(D_); [E_['m'][k].append(IDD[k][1 if sg>0 else 2]) for k in IDD]; E_['u'].append((.5+.5*d[0]*1.0,.5-.5*d[1]*1.0))
    E_['x']+=[t for j in range(nv) for i in range(nu) for t in((b+j*nu+i,b+(j+1)*nu+i,b+(j+1)*nu+(i+1)%nu),(b+j*nu+i,b+(j+1)*nu+(i+1)%nu,b+j*nu+(i+1)%nu))]
# ---- write: joints 0 Head, 1 Neck, 2 Chest
def ramp(y): he=np.clip((y-1.545)/.05,0,1); ch=np.clip((1.535-y)/.04,0,1); return np.stack([he,1-he-ch,ch,0*y],1)
J=dict(asset={'version':'2.0','generator':'heads.py'},scene=0,scenes=[{'nodes':[0,1,2]}],nodes=[],meshes=[],accessors=[],bufferViews=[],buffers=[{}],materials=[],textures=[],images=[],samplers=[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}]); B=bytearray()
def view(b,**k):
    while len(B)%4: B.append(0)
    J['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=len(b),**k)); B.extend(b); return len(J['bufferViews'])-1
def acc(a,t,ct,**k): J['accessors'].append(dict(bufferView=view(a.tobytes()),componentType=ct,count=len(a),type=t,**k)); return len(J['accessors'])-1
def vec(a,mm=False): a=np.asarray(a,f4); return acc(a,'VEC3',5126,**({'min':a.min(0).tolist(),'max':a.max(0).tolist()} if mm else {}))
for q,b in IMG.items(): J['images'].append(dict(name=q,mimeType='image/webp',bufferView=view(b))); J['textures'].append(dict(sampler=0,source=len(J['images'])-1)); print('N img',q,len(b)//1024,'KB'); open(S+'/'+q+'.webp','wb').write(b)
tx={q:{'index':i} for i,q in enumerate(IMG)}
J['materials']=[dict(name='Skin',pbrMetallicRoughness=dict(baseColorTexture=tx['face'],metallicFactor=0,metallicRoughnessTexture=tx['face_r'],roughnessFactor=1),normalTexture=tx['face_n']),dict(name='Eyes',pbrMetallicRoughness=dict(baseColorTexture=tx['eye'],metallicFactor=0,roughnessFactor=.12)),dict(name='Hair',pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.8))]
SC8={}
def q8(k,a): m=float(abs(np.asarray(a)).max())+1e-9; SC8[k]=m; a=np.round(np.asarray(a)/m*127).astype(np.int8); return acc(np.concatenate([a,np.zeros((len(a),1),np.int8)],1),'VEC3',5120,normalized=True,min=a.min(0).tolist(),max=a.max(0).tolist())
def mesh(name,P,N,Uv,Wt,Tri,mat,M=None,col=None,ex=None):
    s=np.round(np.asarray(Wt)*255).astype(int); s[:,0]+=255-s.sum(1); at=dict(POSITION=vec(out(P),True),NORMAL=acc(np.concatenate([np.round(np.asarray(N)*127).clip(-127,127).astype(np.int8),np.zeros((len(N),1),np.int8)],1),'VEC3',5120,normalized=True),TEXCOORD_0=acc(np.asarray(Uv,f4),'VEC2',5126),JOINTS_0=acc(np.tile(np.array([[0,1,2,0]],np.uint8),(len(P),1)),'VEC4',5121),WEIGHTS_0=acc(s.astype(np.uint8),'VEC4',5121,normalized=True))
    J['bufferViews'][J['accessors'][at['NORMAL']]['bufferView']]['byteStride']=4
    if col is not None: c=np.round(np.clip(col,0,1.0)*255).astype(np.uint8); at['COLOR_0']=acc(np.stack([c]+rt,1),'VEC4',5121,normalized=True)
    pr=dict(attributes=at,indices=acc(np.asarray(Tri,np.uint16).ravel(),'SCALAR',5123),material=mat); me=dict(name=name,primitives=[pr])
    if M:
        pr['targets']=[{'POSITION':q8(k,np.asarray(M[k])*SCL)} for k in M]; me['extras']={'targetNames':list(M)}; me['weights']=[0]*len(M); ex=dict(ex or {},scale=dict(SC8))
        for t in pr['targets']: J['bufferViews'][J['accessors'][t['POSITION']]['bufferView']]['byteStride']=4
    J['meshes'].append(me); nd=dict(name=name,mesh=len(J['meshes'])-1)
    if ex: nd['extras']=ex
    J['nodes'].append(nd); print('N mesh',name,len(P),len(Tri))
EXF={k:v for k,v in EX.items()}
mesh('head_face',XN[VI],NO[VI],VU*[1,-1]+[0,1],ramp(XN[VI][:,1]),TR,0,{k:v[VI] for k,v in EXF.items()})
mesh('head_eyes',E_['p'],E_['n'],E_['u'],np.tile([1.,0,0,0],(len(E_['p']),1)),E_['x'],1,E_['m'])
lv=cKDTree(X[VI]).query(X[np.array(C['r'])])[1]; LG=.09; rt=[(lv&255).astype(np.uint8),(lv>>8).astype(np.uint8),np.round(np.array(C['l'])/LG*255).clip(0,255).astype(np.uint8)]
wt=np.array(C['w']); mesh('head_hair',C['p'],C['n'],C['u'],np.stack([1-wt,wt,0*wt,0*wt],1),C['x'],2,None,np.array(C['c'])/1.1,ex={'grow':LG,'part':{k:[a*3,b*3] for k,(a,b) in PART.items()}})
while len(B)%4: B.append(0)
J['buffers'][0]['byteLength']=len(B); js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); fn=S+'/head_%s.glb'%SX; open(fn,'wb').write(struct.pack('<III',0x46546C67,2,20+len(js)+8+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+bytes(B)); print('N glb',os.path.getsize(fn)//1024,'KB')
