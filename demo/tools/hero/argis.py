# Argis for the game: the anatomical head of the film made light. python argis.py [size]  ->  argis.glb (face, eyes, hair cards; blink, frown, open, pain as morphs)
import bpy,sys,os,json,struct,math,io,numpy as np
S=os.path.dirname(os.path.abspath(__file__)); A=sys.argv[1:]; N_=int(A[0]) if A else 1024; sys.argv=['x']; sys.path.insert(0,S+'/../film/rd'); sys.path.insert(0,S+'/../film'); import head as HD
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
f4=np.float32; AGE='macrodetails/caucasian-male-%s'
HD.WHO['Аргіс']=dict(mix={AGE%'young':.66,AGE%'old':.34,'macrodetails/universal-male-young-maxmuscle-averageweight':1,'head/head-rectangular':.35,'chin/chin-prominent-incr':.25,'chin/chin-width-incr':.25,'nose/nose-hump-incr':.45,'nose/nose-scale-vert-incr':.15,'nose/nose-width2-incr':.15,'cheek/*-cheek-bones-incr':.40,'eyebrows/eyebrows-trans-down':.28,'eyes/*-eye-height2-incr':.42,'mouth/mouth-laugh-lines-in':.20,HD.E+'eye-left-slit':.30,HD.E+'eye-right-slit':.30,HD.E+'eye-left-closure':.10,HD.E+'eye-right-closure':.10,HD.E+'eyebrows-left-down':.35,HD.E+'eyebrows-right-down':.35,HD.E+'mouth-compression':.15},skin=(.312,.160,.095),iris=((.085,.044,.014),(.38,.205,.062)),age=.62,mel=.85,red=.4,bare=True)
import world as WL; g=WL.boot(WL.RD+'/g0',64,1); sc=bpy.context.scene; link=sc.collection.objects.link; H=HD.Head('Аргіс',link,5.05,1.75); H.dirt=.13; X0=H.X.copy(); H.W['iris']=((.026,.014,.007),(.125,.066,.026))
# the face at rest: the brows drawn together, the lids open, hollow cheeks (the same shape as in tools/film/road/portrait.py)
def _g(cx,cy,rx,ry): return np.exp(-((np.abs(X0[:,0])-cx)/rx)**2-((X0[:,1]-cy)/ry)**2)*np.clip(X0[:,2]/.03,0,1)
_n=np.stack([np.sign(X0[:,0])*.75,0*X0[:,0],0*X0[:,0]+.66],1); SC=-_n*(.0042*_g(.056,1.648,.017,.020))[:,None]+_n*(.0020*_g(.060,1.678,.015,.009))[:,None]; SC[:,1]-=.0056*_g(.018,1.7135,.020,.0085)+.0034*_g(.045,1.7145,.014,.007)+.0020*_g(.0255,1.632,.010,.008); SC[:,2]+=.0042*_g(.026,1.7135,.024,.0065)-.0012*_g(0,1.706,.007,.006)
REST=dict(frown=1.15,press=.45,shutL=.07,shutR=.07); X=H.pose(**REST)+SC; DX=X-X0; TX=cKDTree(X0); H.me.vertices.foreach_set('co',H.bl(X).ravel()); H.me.update(); H.bv=BVHTree.FromPolygons([V(p) for p in X.tolist()],[tuple(f) for f in H.body])
def mv(P): d,j=TX.query(P,k=4); w=1/(d+1e-4); w/=w.sum(1)[:,None]; return P+(DX[j]*w[:,:,None]).sum(1)
def marks(h):
    Y=X0 if h is H else h.X; c=(abs(Y[:,0])<.012)&(Y[:,2]>.06); l=Y[c&(h.lip>.35)]; m=Y[(h.lip>.35)&(Y[:,2]>.03)]; return dict(lip=l[:,1].max(),low=l[:,1].min(),corner=abs(m[:,0]).max(),brow=float(np.polyval(h.brow,.034)),chin=Y[(abs(Y[:,0])<.01)&(Y[:,2]>.07)&(Y[:,1]<1.62)][:,1].min())
R0=HD.Head('Олесь',link,5.05,1.75); m0=marks(R0); m1=marks(H); bpy.data.objects.remove(R0.ob); print('N marks',{k:(round(m0[k],4),round(m1[k],4)) for k in m0}); DL=m1['lip']-m0['lip']; DB=m1['brow']-m0['brow']; SW=m1['corner']/m0['corner']
# the body and the clothes he wears in the game: to keep the hair outside them
bpy.ops.import_scene.gltf(filepath='/home/user/repos/volyaukr/demo/models/hero.glb'); up=lambda C:np.stack([C[:,0],C[:,2],-C[:,1]],1); OLD={}
for o in list(bpy.data.objects):
    if o.name.startswith('hero_') and o.type=='MESH': C=np.empty(len(o.data.vertices)*3,f4); o.data.vertices.foreach_get('co',C); OLD[o.name[5:]]=(up(C.reshape(-1,3)),[tuple(p.vertices) for p in o.data.polygons])
def tree(*n):
    P=[];F=[];k=0
    for a in n: P+=OLD[a][0].tolist(); F+=[tuple(i+k for i in f) for f in OLD[a][1]]; k+=len(OLD[a][0])
    return BVHTree.FromPolygons([V(p) for p in P],F)
WEAR=tree('caftan','trim')
bpy.ops.import_scene.gltf(filepath='/home/user/repos/volyaukr/demo/models/wear.glb'); wo_=[o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith('wear_caftan')][0]; C_=np.empty(len(wo_.data.vertices)*3,f4); wo_.data.vertices.foreach_get('co',C_); COAT=BVHTree.FromPolygons([V(q) for q in up(C_.reshape(-1,3)).tolist()],[tuple(q.vertices) for q in wo_.data.polygons]); print('N coat',up(C_.reshape(-1,3)).max(0))
CAP=tree('felt')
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
def neck(P): Q=P.copy(); t=np.clip((1.500-Q[:,1])/.05,0,1); Q[:,0]*=1-.22*t; Q[:,2]=-.03+(Q[:,2]+.03)*(1-.22*t); return Q
XN=neck(X)
lo_me=bpy.data.meshes.new('low'); lo_me.from_pydata(H.bl(X[VI]).tolist(),[],TR.tolist()); lo_me.shade_smooth(); u=lo_me.uv_layers.new(name='u'); u.data.foreach_set('uv',VU[TR.ravel()].ravel())
# smooth normals over the seams of the UV
def normals(P):
    n=np.zeros_like(P); T=VI[TR]; c=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    for j in range(3): np.add.at(n,T[:,j],c)
    return n/np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
NO=normals(X); lo_me.normals_split_custom_set_from_vertices(H.bl(NO[VI]).tolist()); LO=bpy.data.objects.new('low',lo_me); link(LO)
# ---- textures: skin with its colour, relief and shine, taken from the fine head
HN,sp=g['N'],g['setp']; n=HD.skin(HN,H,sp); sk=n.m; rng=np.random.default_rng(7)
# ---- years, wind and war: lines and an old scar, painted from the front over the rest shape
from scipy.ndimage import gaussian_filter; blur=lambda a,q: gaussian_filter(a,q).astype(f4); PX=2048; xs=np.linspace(-.1,.1,PX); ys=np.linspace(1.59,1.79,PX); GXx,GYy=np.meshgrid(xs,ys); hgt=np.zeros((PX,PX),f4); red=np.zeros((PX,PX),f4)
def line_(pts,w,dep,both=True,img=None):
    pts=np.array(pts); n=max(2,len(pts)*12); u=np.linspace(0,len(pts)-1,n); k_=np.arange(len(pts)); from scipy.interpolate import make_interp_spline as sp_; c=sp_(k_,pts,k=min(2,len(pts)-1))(u); c=c+rng.normal(0,.00018,c.shape)
    tt_=np.linspace(0,1,1200); cx_=np.interp(tt_,np.linspace(0,1,n),c[:,0]); cy_=np.interp(tt_,np.linspace(0,1,n),c[:,1]); f_=np.sin(np.pi*np.clip(tt_,.02,.98))**.6; pw=w/.2*PX*.5
    for q in((1,-1) if both else (1,)):
        ix=((cx_*q+.1)/.2*PX); iy=((cy_-1.59)/.2*PX); x0_,x1_=int(ix.min()-6*pw),int(ix.max()+6*pw)+1; y0_,y1_=int(iy.min()-6*pw),int(iy.max()+6*pw)+1; yy_,xx_=np.mgrid[y0_:y1_,x0_:x1_]; d_,j_=cKDTree(np.stack([ix,iy],1)).query(np.stack([xx_.ravel(),yy_.ravel()],1)); (hgt if img is None else img)[y0_:y1_,x0_:x1_]+=(np.exp(-(d_/pw)**2)*f_[j_]).reshape(xx_.shape)*dep
line_([(.0075,1.7215),(.0066,1.714),(.0072,1.7055)],.0022,-1.15); line_([(.0118,1.7235),(.0108,1.718)],.0010,-.45); line_([(-.004,1.7035),(.004,1.7033)],.0011,-.45,False)
for a_ in(-.32,-.05,.24,.52): line_([(.0495,1.6985+.006*a_),(.0565,1.6985+.0125*a_),(.063,1.6975+.020*a_)],.0008,-.60)
line_([(.018,1.6885),(.028,1.6825),(.040,1.6835)],.0012,-.50); line_([(.024,1.6795),(.035,1.6765),(.046,1.680)],.0009,-.32); line_([(.0165,1.668),(.0235,1.659),(.0295,1.647)],.0036,-1.05)
for y_,d_,a0,b0 in((1.7385,.50,-.030,.026),(1.7465,.62,-.041,.036),(1.7555,.36,-.024,.040)): line_([(a0,y_+.0004),(a0*.5,y_+.0032),(.002,y_+.0008),(b0*.5,y_+.0036),(b0,y_+.0010)],.0026,-d_*.9,False); line_([(a0*.8,y_+.0016),(a0*.35,y_+.0027),(b0*.2,y_+.0014),(b0*.7,y_+.0030)],.0010,-d_*.35,False)
SS=-1.; sc_=[(.0375,1.7345),(.0400,1.7225),(.0445,1.7100)]; sc2=[(.0505,1.6880),(.0535,1.6760),(.0525,1.6620)]
for q_ in(sc_,sc2): P__=[(a*SS,b) for a,b in q_]; line_(P__,.0044,1.1,False); line_(P__,.0016,-2.6,False); line_(P__,.0040,1.5,False,red)
v_=rng.random((PX,PX)).astype(f4); po_=blur(v_,1.6); po_=(po_-po_.mean())/po_.std(); fo_=blur(rng.random((PX,PX)).astype(f4),5.); fo_=(fo_-fo_.mean())/fo_.std(); hgt+=-.11*np.clip(-po_-.2,0,2.5)+.045*fo_
IM_=bpy.data.images.new('lines',PX,PX,float_buffer=True); IM_.colorspace_settings.name='Non-Color'; px_=np.ones((PX,PX,4),f4); px_[...,0]=.5+hgt*.2; px_[...,1]=np.clip(red,0,1); px_[...,2]=np.clip(-hgt,0,1); IM_.pixels.foreach_set(px_.ravel()); IM_.update()
ft=sk.node_tree; bs=next(q for q in ft.nodes if q.type=='BSDF_PRINCIPLED'); L_=ft.links.new; at_=ft.nodes.new('ShaderNodeAttribute'); at_.attribute_name='rest'; mp=ft.nodes.new('ShaderNodeMapping'); mp.vector_type='POINT'; mp.inputs['Scale'].default_value=(5,5,0); mp.inputs['Location'].default_value=(.5,-1.59*5,0); L_(at_.outputs['Vector'],mp.inputs['Vector']); im=ft.nodes.new('ShaderNodeTexImage'); im.image=IM_; im.extension='EXTEND'; im.interpolation='Cubic'; L_(mp.outputs[0],im.inputs[0]); se=ft.nodes.new('ShaderNodeSeparateColor'); L_(im.outputs[0],se.inputs[0]); sz=ft.nodes.new('ShaderNodeSeparateXYZ'); L_(at_.outputs['Vector'],sz.inputs[0]); fr_=ft.nodes.new('ShaderNodeMapRange'); L_(sz.outputs[2],fr_.inputs[0]); fr_.inputs[1].default_value=.022; fr_.inputs[2].default_value=.045
bu=ft.nodes.new('ShaderNodeBump'); bu.inputs['Distance'].default_value=.0055; L_(fr_.outputs[0],bu.inputs['Strength']); L_(se.outputs[0],bu.inputs['Height']); L_(bs.inputs['Normal'].links[0].from_socket,bu.inputs['Normal']); L_(bu.outputs[0],bs.inputs['Normal'])
def mixc_(fac_sock,k_,col):
    mu=ft.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L_(fac_sock,mu.inputs[0]); mu.inputs[1].default_value=k_; m2_=ft.nodes.new('ShaderNodeMath'); m2_.operation='MULTIPLY'; L_(mu.outputs[0],m2_.inputs[0]); L_(fr_.outputs[0],m2_.inputs[1]); mx=ft.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; L_(m2_.outputs[0],mx.inputs[0]); L_(bs.inputs['Base Color'].links[0].from_socket,mx.inputs[6]); mx.inputs[7].default_value=(*col,1); L_(mx.outputs[2],bs.inputs['Base Color'])
mixc_(se.outputs[2],.55,(.12,.050,.030)); mixc_(se.outputs[1],.85,(.56,.31,.23)); bs.inputs['Subsurface Scale'].default_value=.0032
[H.me.materials.append(m) for m in(n.m,n.m,n.m,n.m)]; H.ob.modifiers[-1].levels=3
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
C=dict(p=[],n=[],u=[],c=[],w=[],x=[],m={k:[] for k in('blink','frown','open','pain')})
EX=dict(blink=H.D['shutL']+H.D['shutR'],frown=H.D['frown']+.4*H.D['press'],open=H.D['open'],pain=H.D['pain']+.2*H.D['frown']+.5*H.D['slit']); EX['frown']=EX['frown']*.45; EX['blink']=EX['blink']*.93
def card(Q,w,side,out,strip,shade,wt,root=None,mor=None,taper=.55,vt=None,row=None,soft=False,rk=.8):
    """a ribbon along points Q; strip: which lock of the sheet; wt: share of the neck at the tip"""
    b=len(C['p']); m=len(Q); root=Q[0] if root is None else root; d,j=tr.query(root,k=4); a=1/(d+1e-4); a/=a.sum()
    for i in range(m):
        t=i/(m-1); T=Q[min(m-1,i+1)]-Q[max(0,i-1)]; T/=np.linalg.norm(T)+1e-9; oi=out[i] if np.ndim(out)==2 else out; o=oi-T*oi.dot(T); o/=np.linalg.norm(o)+1e-9; s=np.cross(T,o); ww=w*(1-(1-taper)*t*t)
        for sg in(-1,1):
            C['p'].append(Q[i]+s*sg*ww/2-o*abs(sg)*ww*.10); q=(o if soft else o+s*sg*.55-T*.15); q=q*np.array([1,1,1.]); C['n'].append(q/np.linalg.norm(q)); C['u'].append(((strip+(.02 if sg<0 else .98))/8,((t if vt is None else vt[i])*.985+.007) if row is None else (row+(t if vt is None else vt[i])*.975+.012)*.5)); C['c'].append(shade*(.62+.38*min(1,t*2.2)) if row!=0 else shade*(rk+(1-rk)*min(1,(t if vt is None else vt[i])*3.2))); C['w'].append(wt[i] if np.ndim(wt) else wt*t)
            for k in C['m']: C['m'][k].append((EX[k][j]*a[:,None]).sum(0) if mor is None else mor[k][i])
    for i in range(m-1): q=b+i*2; C['x']+=[(q,q+1,q+2),(q+1,q+3,q+2)]
def grow(p,nn,d,L,grav,lift,n,off,wear=False):
    p=np.array(p); nn=np.array(nn); d=np.array(d,float); d-=nn*d.dot(nn); d/=np.linalg.norm(d)+1e-9; d+=nn*lift; d/=np.linalg.norm(d); Q=[p-nn*.0012]
    for i in range(n-1):
        d=d+np.array(grav)/n+r.normal(0,.05,3); d/=np.linalg.norm(d); q=Q[-1]+d*L/(n-1)
        for B,o in((BV,off),)+(((WEAR,.008),) if wear else ()):
            h=B.find_nearest(V(q.tolist()))
            if h[0] is not None and h[3]<.05:
                w=np.array(h[1]); w=w if B is WEAR or w.dot(nn)>-.2 else -w; q=q+w*max(0,o*min(1,(i+1)/1.5)-(q-np.array(h[0])).dot(w))
        Q.append(q)
    return np.array(Q)
T=np.array([t for f in H.body for t in [(f[0],f[a],f[a+1]) for a in range(1,len(f)-1)]]); A3=X0[T]; cr=np.cross(A3[:,1]-A3[:,0],A3[:,2]-A3[:,0]); ar=np.linalg.norm(cr,axis=1)/2; cen=A3.mean(1); fn=cr/(np.linalg.norm(cr,axis=1)[:,None]+1e-12)
def sample(k,mask):
    q=np.where(mask(cen)&(ins[T].max(1)<.2))[0]; t=q[r.choice(len(q),k,p=ar[q]/ar[q].sum())]; a=r.rand(k,2); a=np.where((a.sum(1)>1)[:,None],1-a,a); b=np.stack([1-a.sum(1),a[:,0],a[:,1]],1); return (A3[t]*b[:,:,None]).sum(1),fn[t],(H.lip[T[t]]*b).sum(1)
# beard: long on the chin, short up the cheeks
def beard_line(x): return 1.640+.95*np.clip(x-.040,0,1)
CF0=C; C=dict(p=[],n=[],u=[],c=[],w=[],x=[],m={k:[] for k in EX})
P,Nn,L_=sample(16000,lambda c:(c[:,1]>1.545)&(c[:,1]<1.70)&(c[:,2]>-.02)&(abs(c[:,0])<.095)); x=abs(P[:,0]); ok=(P[:,1]<beard_line(x))&(L_<.10)&~((P[:,1]>1.606+DL)&(x<.0275))&~((P[:,1]>1.597+DL)&(P[:,1]<1.607+DL)&(x>.006)&(x<.022)&(r.rand(len(x))<.6))&(Nn[:,1]>-.93); P,Nn=P[ok],Nn[ok]; o=np.argsort(P[:,1]); sel=np.sort(r.choice(len(o),min(1500,len(o)),replace=False)); P,Nn=P[o][sel],Nn[o][sel]
for p,nn in zip(mv(P),Nn):
    ax=abs(p[0]); lowf=np.clip((1.640-p[1])/.06,0,1)*np.clip(1-ax/.085,0,1); L=(.014+.048*lowf**.8)*r.uniform(.75,1.15); top_=r.rand(); rad=np.array([p[0],0,p[2]+.02]); rad/=np.linalg.norm(rad); card(grow(p,nn,(p[0]*2.2,-1,.35),L,(-p[0]*5,-1.1,.10),.30+.25*top_,6,.0015+.006*top_*(.4+lowf)),.0100+.004*lowf,None,rad*.8+nn*.35+np.array([0,.10,.15]),r.randint(0,8),(.28+.72*top_)*r.uniform(.85,1.1),.10,row=1,soft=True,taper=.75)
# moustache, parted in the middle and drawn down into the beard
P,Nn,L_=sample(2600,lambda c:(abs(c[:,0])<.036)&(c[:,1]>1.625+DL)&(c[:,1]<1.660+DL)&(c[:,2]>.05)); x=abs(P[:,0]); u_=x/.031; ok=(P[:,1]<1.6482+DL-.0125*u_**1.6)&(P[:,1]>1.6395+DL-.0125*np.clip(u_-.35,0,1)**1.2)&(x>.0015)&(x<.034)&(L_<.4); P,Nn=P[ok][:300],Nn[ok][:300]
for p,nn in zip(mv(P),Nn): sd=np.sign(p[0]); a=abs(p[0])/.031; card(grow(p,nn,(sd*(.55+.6*a),-.75-.3*a,.10),r.uniform(.014,.020)*(1+.8*a),(sd*.10,-.95,-.10),.17,5,.0012+.0022*r.rand()),.0072,None,nn,r.randint(1,8),r.uniform(.45,1.05),.04,row=1,soft=True,taper=.75)
CB=C; C=CF0
# brows
P,Nn,_=sample(6000,lambda c:(abs(c[:,0])>.006)&(abs(c[:,0])<.066)&(c[:,1]>1.690)&(c[:,1]<1.740)&(c[:,2]>.045)); x=abs(P[:,0]); u_=(x-.0115)/.0465; yb=1.7090+DB+.0050*np.sin(np.clip(u_*1.15,0,1)*math.pi*.60)-.0036*np.clip(u_-.76,0,1)/.24; th=.0058*(1-.45*np.clip(u_,0,1)**2); ok=(u_>0)&(u_<1)&(abs(P[:,1]-yb)<th); P,Nn,u_,yb=P[ok][:420],Nn[ok][:420],u_[ok][:420],yb[ok][:420]
for p,nn,a,c0,x_ in zip(mv(P),Nn,u_,yb+(mv(P)-P)[:,1],P[:,0]):
    if abs(-x_-np.interp(-c0,[-1.7345,-1.7225,-1.7100],[.0375,.0400,.0445]))<.0016: continue   # the scar
    sd=np.sign(p[0]); card(grow(p,nn,(sd*(.35+.85*a),(.85-1.25*a)-(p[1]-c0)*90,0),r.uniform(.008,.012),(sd*.4,-.25,0),.10,3,.0007),.0034,None,nn,r.randint(0,7),r.uniform(.7,.95),0)
# lashes
for q,LL,upw in(('up',.0068,1),('low',.0031,-1)):
    Y,D=H.LS[q]; Y=Y+sum(D[k_]*w_ for k_,w_ in REST.items() if k_ in D and k_!='shutR')+(SC[TX.query(Y)[1]]); o=np.argsort(Y[:,0]); x0,x1=Y[:,0].min()+.0008,Y[:,0].max()-.0004; e=H.eL; py=np.polyfit(Y[:,0]-e[0],Y[:,1],4); pz=np.polyfit(Y[:,0]-e[0],Y[:,2],4); K=9
    for sg in(1,-1):
        for i in range(K):
            xa=[x0+(x1-x0)*(i+q_)/K for q_ in(-.15,1.15)]; b=len(C['p'])
            for xi,uu in zip(xa,(.02,.98)):
                a=np.array([xi,np.polyval(py,xi-e[0]),np.polyval(pz,xi-e[0])+.0002]); f=(xi-e[0])/.014; l=LL*(.7+.3*min(1,max(0,f+.8))); w=np.linalg.norm(Y-a,axis=1); j=np.argsort(w)[:3]; wt=1/(w[j]+1e-4); wt/=wt.sum(); sh={'blink':D['shutL'],'frown':D['frown'],'open':D['open'],'pain':D['pain']}
                for t in(0,.5,1):
                    c=a+t*l*np.array([.38*f,0,.85])+t**1.8*l*np.array([0,(.36 if upw>0 else .5)*upw,-.10])+t*(1-t)*l*np.array([0,-.35*upw,0]); C['p'].append(c*[sg,1,1]); C['n'].append(np.array([0,.3,1.])/1.044); C['u'].append(((7+uu)/8,t*.985+.007)); C['c'].append(.10); C['w'].append(0)
                    for k in C['m']:
                        s_=(sh[k][j]*wt[:,None]).sum(0)*(1,1,1); s_=s_*[sg,1,1]; C['m'][k].append(s_*(1-(.9*t if k=='blink' and upw>0 else 0)*0))
            C['x']+=[(t_ if (upw*sg>0) else t_[::-1]) for t_ in((b,b+3,b+1),(b+1,b+3,b+4),(b+1,b+4,b+2),(b+2,b+4,b+5))]
nb=len(C['x']); CF=C; new=lambda:dict(p=[],n=[],u=[],c=[],w=[],x=[],m={}); C=new()
# long hair from under the cap: temples and the nape, down to the shoulders
for i in range(230):
    a=r.uniform(-1,1)*2.55; back=math.cos(a); y0=1.699+(.012 if abs(a)>1.75 else -.015)+r.uniform(-.012,.012); d=np.array([math.sin(a),0,-back]); h=BV.ray_cast(V((d*.3+[0,y0,-.02]).tolist()),V((-d).tolist()))
    if h[0] is None: continue
    p=np.array(h[0]); 
    if p[2]>.028: continue
    L=r.uniform(.17,.225)-.02*abs(a/2.5); card(grow(p,d,(d[0]*.05,-1,d[2]*.05+(.05 if abs(a)>1.6 else -.05)),L,(d[0]*.16,-.5,d[2]*.10),.10,7,.006+.007*r.rand(),True),r.uniform(.011,.019),None,d,r.randint(0,5),r.uniform(.5,1.05),.80,taper=.5)
CN=C; C=new()
# ---- without the cap: thrown back from the brow with the hand, without a parting, down to the shoulders (tools/film/road/portrait.py)
def hairline(x,z):
    line=np.where(z>.035,1.765-.004*np.clip((x-.03)/.02,0,1),np.where(z>.008,1.768-.052*np.clip((.035-z)/.020,0,1),np.where(z>-.030,1.716,np.clip(1.716-(-.030-z)*1.4,1.622,9)))); line=np.where((x>.056)&(z>.004),np.minimum(line,1.766-.052*np.clip((.056-z)/.024,0,1)),line); return np.where((x>.066)&(z>.002)&(z<.022),1.672,line)
def lead(p,nn,d0,L,step,force,lay,yend):
    Q=[np.array(p)-nn*.0015]; d=d0/np.linalg.norm(d0); O=[nn]; hit=0
    for i in range(1,int(L/step)+1):
        d=d+force(Q[-1],i*step); d/=np.linalg.norm(d); q=Q[-1]+d*step; on=O[-1]
        for tree_,of in((H.bv,lay*min(1,i*step/.02)),(COAT,.010)):
            g_=tree_.find_nearest(V(q.tolist()),.09)
            if g_[0] is None: continue
            c_=np.array(g_[0]); no=np.array(g_[1]); out_=q-np.array([0,max(1.52,min(q[1],1.72)),-.02])
            if tree_ is H.bv and no@out_<0: no=-no
            h_=(q-c_)@no
            if h_<of and (tree_ is H.bv or h_>-.05): q=q+no*(of-h_); hit+=tree_ is COAT
            if tree_ is H.bv: on=no if q[1]>1.62 else out_*[1,0,1]/max(1e-6,np.linalg.norm(out_*[1,0,1]))
        d=q-Q[-1]; d/=np.linalg.norm(d)+1e-9; Q.append(q); O.append(on*.35+O[-1]*.65)
        if q[1]<yend or hit>r.randint(2,7): break
    return np.array(Q),np.array(O)
def even(Q,m): a=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; return lambda A:np.stack([np.interp(np.linspace(0,1,m)**1.2*a[-1],a,A[:,j]) for j in range(3)],1)
def sow(gap,lo_,hi_,n0=26000):
    P,Nn,_=sample(n0,lambda c:c[:,1]>1.61); x=abs(P[:,0]); e=P[:,1]-hairline(x,P[:,2]+r.normal(0,.0016,len(P))); ok=(e>lo_)&(e<hi_)&~((x>.0765)&(P[:,2]>-.042)&(P[:,2]<.006)&(P[:,1]<1.722)); P,Nn=P[ok],Nn[ok]; t_=cKDTree(P); dead=np.zeros(len(P),bool); K=[]
    for i in range(len(P)):
        if dead[i]: continue
        K.append(i); dead[t_.query_ball_point(P[i],gap)]=True
    return P[K],Nn[K]
def mane(gap,lay0,wid,sh,strips,m=12,band=(-.001,9)):
    P,Nn=sow(gap,*band); print('N sown',len(P)); P=mv(P)
    for p,nn in zip(P,Nn):
        h=np.clip((p[1]-1.70)/.09,0,1); fr=np.clip(p[2]/.09,0,1); edge=np.clip((p[1]-hairline(abs(p[0]),p[2]))/.02,0,1); lay=.0018+(.0025+.0085*h)*lay0+.004*lay0*r.rand(); d0=np.array([p[0]*3.,.10*fr,-1.])+nn*(.10+.30*fr)*lay0+r.normal(0,.05,3)
        def F(q,a): b_=np.exp(-a/.09); return np.array([-np.sign(q[0])*.06*np.clip((abs(q[0])-.070)/.02,0,1),-.07-.11*(1-b_),-.13*b_-.045*(q[2]>-.05)])
        Q,O=lead(p,nn,d0,.44,.006,F,lay,r.normal(1.508,.018))
        if len(Q)<8: continue
        for _ in range(34): Q[2:-1]=.25*Q[1:-2]+.5*Q[2:-1]+.25*Q[3:]
        e=even(Q,m); Q=e(Q); O=e(O); t=(np.linspace(0,1,m)**1.2)[:,None]; ph=r.uniform(0,6.3,2); Q=Q+np.stack([np.sin(t[:,0]*11+ph[0]),0*t[:,0],np.cos(t[:,0]*10+ph[1])],1)*.0035*t*lay0
        wt_=np.clip((1.62-Q[:,1])/.10,0,.85); card(Q,wid*r.uniform(.75,1.2),None,O,int(r.choice(strips)),r.uniform(*sh),wt_,root=p,taper=.8,vt=t[:,0],row=0,soft=True,rk=.8 if lay0<.2 else .42)
mane(.0105,.10,.032,(.22,.34),(0,1)); mane(.0088,.34,.023,(.50,.66),(0,1,2)); mane(.0088,.62,.018,(.74,.92),(1,2,6)); mane(.0120,.80,.014,(.84,.98),(6,7)); mane(.0036,.12,.0095,(.50,.64),(3,4,5),9,(-.004,.007)); CM_=C; C=CF
print('N beard',len(CB['x'])); print('N cards',len(CF['x']),len(CN['x']),len(CM_['x']))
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
def sheet2(W=2048,HH=2048):
    """strands of 1.5-3 mm, each of its own tone, made of single hairs; gaps open between them towards the tips, every one ends in a point"""
    c=np.zeros((HH,W),f4); al=np.zeros_like(c); rr=np.random.RandomState(9); A_=cv2.LINE_AA
    def hair(x0,w,y0,h,xs,st,te,tone,z0,z1):
        t=np.linspace(st,te,len(xs)); pt=np.stack([x0+np.clip(xs,.02,.98)*w,y0+t*(h-2)],1); q=[(int(a*16),int(b*16)) for a,b in pt]
        for k in range(len(q)-1):
            u=k/(len(q)-1); z=max(1,round(z0+(z1-z0)*u)); cv2.line(c,q[k],q[k+1],float(tone*(.86+.14*math.sin(k*.7+tone*40))),z,A_,4); cv2.line(al,q[k],q[k+1],1.,z,A_,4)
    for s in range(8):      # long hair
        w=W/8; x0=s*w; ns=(13,12,12,11,10,8,7,5)[s]; ce=np.sort((np.arange(ns)+rr.uniform(.2,.8,ns))/ns); order=rr.permutation(ns); sp=rr.uniform(.75,1.35,ns)/ns*(1.05 if s<5 else .72); tone=rr.uniform(.30,1.,ns); end=rr.uniform(.86,1.,ns); ph=rr.uniform(0,6.3,ns); amp=rr.uniform(.006,.022,ns)
        for j in order:
            for i in range(26):
                a=rr.normal(0,.36); te=end[j]*(1-abs(a)*.10*rr.rand()-.10*rr.rand()**3); t=np.linspace(rr.uniform(0,.012) if s in(3,4,5) else rr.uniform(0,.07),te,34); wd=sp[j]*(1-.80*t**2.2); x=ce[j]+a*wd+amp[j]*np.sin(t*6+ph[j])*t; hair(x0,w,0,HH/2,x,t[0],te,np.clip(tone[j]*rr.uniform(.72,1.2)*(1-.35*abs(a)),.12,1),2.6,1.2)
        for i in range(10): a=rr.uniform(.04,.96); te=rr.uniform(.6,1); t=np.linspace(0,te,30); hair(x0,w,0,HH/2,a+rr.uniform(-.10,.10)*t**2+.02*np.sin(t*5+i),0,te,rr.uniform(.5,1),1.6,1)
    for s in range(8):      # beard: thicker, curlier, sparser
        w=W/8; x0=s*w; n=(20,18,16,14,12,10,8,6)[s]
        for i in range(n):
            a=(i+rr.rand())/n; fo=.5+(rr.randint(0,3)-1)*.24; te=rr.uniform(.62,1.); t=np.linspace(rr.uniform(0,.04),te,22); x=a+(fo-a)*.62*t**1.4+rr.uniform(-.07,.07)*np.sin(t*rr.uniform(3,7)+rr.uniform(0,6))*t; hair(x0,w,HH/2,HH/2,.06+.88*x,t[0],te,rr.uniform(.30,1.),6.5,1.6)
    fill=cv2.GaussianBlur(c,(0,0),7)/np.maximum(cv2.GaussianBlur(al,(0,0),7),1e-3); k=np.clip(al*2,0,1); return np.where(al>.02,c/np.maximum(al,.02),fill)*k+fill*(1-k),al
hc,ha=sheet(); hc2,ha2=sheet2()
def srgb(a): a=np.clip(a,0,1); return np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)
def enc(a,ext,q=88):
    a=(np.clip(a,0,1)*255+.5).astype(np.uint8); a=a[...,[2,1,0,3][:a.shape[2]] if a.shape[2]==4 else [2,1,0]]; return cv2.imencode('.webp',a,[cv2.IMWRITE_WEBP_QUALITY,q])[1].tobytes()
HR=np.dstack([srgb(np.repeat((hc*.75+.25)[:,:,None],3,2)),ha])
HR2=np.dstack([srgb(np.repeat((hc2*.92+.08)[:,:,None],3,2)),ha2])
# the roots of the beard, the brows and the hair painted on the skin
wp=np.zeros((N_,N_,3),f4); mk=np.zeros((N_,N_),f4)
for t in TR:
    pts=(VU[t]*[1,-1]+[0,1])*N_; x0,y0=np.floor(pts.min(0)).astype(int)-1; x1,y1=np.ceil(pts.max(0)).astype(int)+1; gx,gy=np.meshgrid(np.arange(max(0,x0),min(N_,x1)),np.arange(max(0,y0),min(N_,y1))); a,b,c=pts; dt=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]); 
    if abs(dt)<1e-9: continue
    l1=((b[1]-c[1])*(gx+.5-c[0])+(c[0]-b[0])*(gy+.5-c[1]))/dt; l2=((c[1]-a[1])*(gx+.5-c[0])+(a[0]-c[0])*(gy+.5-c[1]))/dt; l3=1-l1-l2; m=(l1>=-.08)&(l2>=-.08)&(l3>=-.08); wp[gy[m],gx[m]]=l1[m][:,None]*X0[VI[t[0]]]+l2[m][:,None]*X0[VI[t[1]]]+l3[m][:,None]*X0[VI[t[2]]]; mk[gy[m],gx[m]]=1
Wx,Wy,Wz=abs(wp[...,0]),wp[...,1],wp[...,2]; ss_=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1)); lipm=np.zeros((N_,N_),f4); 
nz=cv2.GaussianBlur(np.random.RandomState(1).rand(N_,N_).astype(f4),(0,0),.8*N_/1024); nz=np.clip((nz-nz.mean())/nz.std()*.22+.5,0,1)
bd=ss_(.010,-.012,Wy-beard_line(Wx))*ss_(-.03,-.005,Wz)*ss_(1.535,1.56,Wy); hole=ss_(1.603+DL,1.609+DL,Wy)*ss_(.031,.0255,Wx)*(Wy<1.70); bd*=1-hole; u_=Wx/.031; ms=ss_(-.0015,.0015,1.6515+DL-.0125*u_**1.6-Wy)*ss_(-.0015,.0015,Wy-(1.6385+DL-.0125*np.clip(u_-.35,0,1)**1.2))*ss_(1.12,.98,u_)*(Wz>.05); u2=(Wx-.0115)/.0465; yb=1.7090+DB+.0050*np.sin(np.clip(u2*1.15,0,1)*math.pi*.60)-.0036*np.clip(u2-.76,0,1)/.24; br=np.exp(-((Wy-yb)/.0040)**2)*ss_(-.03,.06,u2)*ss_(1.03,.9,u2)*(Wz>.03)
sc_=ss_(-.002,.012,Wy-hairline(Wx,Wz))*(Wz<.10)*(1-(Wx>.0765)*(Wz>-.042)*(Wz<.006)*(Wy<1.722)); root=np.clip(np.maximum.reduce([bd*.88,ms*.85,br*.80,sc_*.9])*(.80+.3*nz),0,.96)*mk; HC=np.array([.030,.019,.012]); COL=COL*(1-root[...,None])+HC*root[...,None]; s9=(np.clip(sc_,0,1)*mk*.97)[...,None]; COL=COL*(1-s9)+np.array([.015,.0095,.0065])*s9
RO=RO*(1-root[...,None])+.72*root[...,None]
IMG={'face':enc(srgb(COL),'webp',90),'face_n':enc(NM,'webp',90),'face_r':enc(np.dstack([np.ones_like(RO[...,0]),RO[...,0],np.zeros_like(RO[...,0])]),'webp',80),'hair':enc(HR,'webp',88),'mane':enc(HR2,'webp',84)}
# the eye: white with veins, shadow of the lids, iris
n2=256; yy,xx=np.mgrid[0:n2,0:n2]; ex=(xx+.5)/n2*2-1; ey=1-(yy+.5)/n2*2; R=np.hypot(ex,ey); an=np.arctan2(ey,ex); rr=np.random.RandomState(2); fib=cv2.GaussianBlur(rr.rand(1,720).astype(f4),(0,0),1.2)[0]; fib=(fib-fib.min())/np.ptp(fib); fb_=fib[((an+math.pi)/(2*math.pi)*719).astype(int)]; w0=H.W['iris']; ri=.40; k_=np.clip(R/ri,0,1); ir=np.array(w0[0])[None,None]*(1-fb_[...,None])+np.array(w0[1])[None,None]*fb_[...,None]; ir=ir*(1.25-.45*k_[...,None]); ir*=(1-.85*ss_(.86,1.0,k_))[...,None]; ir=np.where((k_<.36)[...,None],.002,ir); wh=np.array([.50,.44,.39])*(1-.35*ss_(.55,1.0,R))[...,None]; wh=wh*(1-ss_(.5,1.,R)[...,None]*np.array([0,.22,.26])); t=ss_(ri+.012,ri-.012,R)[...,None]; ec=wh*(1-t)+ir*t; ec*=(1-.62*ss_(.05,.62,ey)-.12*ss_(-.25,-.7,ey))[...,None]; IMG['eye']=enc(srgb(ec),'webp',92)
E_=dict(p=[],n=[],u=[],x=[])
for e in(H.eL,H.eR):
    sg=1 if e[0]>0 else -1; b=len(E_['p']); nu,nv=20,9; yaw=sg*.045; pit=.075
    for j in range(nv+1):
        a=1.25*(j/nv)
        for i in range(nu): f=2*math.pi*i/nu; q=.0157+.0011*max(0,1-(a/.46)**2)**1.2; d=np.array([math.sin(a)*math.cos(f),math.sin(a)*math.sin(f),math.cos(a)]); c,s=math.cos(pit),math.sin(pit); Rx=np.array([[1,0,0],[0,c,-s],[0,s,c]]); c,s=math.cos(yaw),math.sin(yaw); Ry=np.array([[c,0,s],[0,1,0],[-s,0,c]]); D_=Ry@Rx@d; E_['p'].append(np.array([e[0]+sg*.0014,e[1],e[2]])+D_*q); E_['n'].append(D_); E_['u'].append((.5+.5*d[0]*1.0,.5-.5*d[1]*1.0))
    E_['x']+=[t for j in range(nv) for i in range(nu) for t in((b+j*nu+i,b+(j+1)*nu+i,b+(j+1)*nu+(i+1)%nu),(b+j*nu+i,b+(j+1)*nu+(i+1)%nu,b+j*nu+(i+1)%nu))]
# ---- write: joints 0 Head, 1 Neck, 2 Chest
def ramp(y): he=np.clip((y-1.545)/.05,0,1); ch=np.clip((1.535-y)/.04,0,1); return np.stack([he,1-he-ch,ch,0*y],1)
J=dict(asset={'version':'2.0','generator':'argis.py'},scene=0,scenes=[{'nodes':[0,1,2,3,4,5]}],nodes=[],meshes=[],accessors=[],bufferViews=[],buffers=[{}],materials=[],textures=[],images=[],samplers=[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}]); B=bytearray()
def view(b,**k):
    while len(B)%4: B.append(0)
    J['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=len(b),**k)); B.extend(b); return len(J['bufferViews'])-1
def acc(a,t,ct,**k): J['accessors'].append(dict(bufferView=view(a.tobytes()),componentType=ct,count=len(a),type=t,**k)); return len(J['accessors'])-1
def vec(a,mm=False): a=np.asarray(a,f4); return acc(a,'VEC3',5126,**({'min':a.min(0).tolist(),'max':a.max(0).tolist()} if mm else {}))
for q,b in IMG.items(): J['images'].append(dict(name=q,mimeType='image/webp',bufferView=view(b))); J['textures'].append(dict(sampler=0,source=len(J['images'])-1)); print('N img',q,len(b)//1024,'KB'); open(S+'/'+q+'.webp','wb').write(b)
tx={q:{'index':i} for i,q in enumerate(IMG)}
J['materials']=[dict(name='Skin',pbrMetallicRoughness=dict(baseColorTexture=tx['face'],metallicRoughnessTexture=tx['face_r'],metallicFactor=0,roughnessFactor=1),normalTexture=tx['face_n']),dict(name='Eyes',pbrMetallicRoughness=dict(baseColorTexture=tx['eye'],metallicFactor=0,roughnessFactor=.12)),dict(name='Hair',doubleSided=True,alphaMode='MASK',alphaCutoff=.38,pbrMetallicRoughness=dict(baseColorTexture=tx['hair'],baseColorFactor=[.044,.025,.0145,1],metallicFactor=0,roughnessFactor=.72)),dict(name='Mane',doubleSided=True,alphaMode='MASK',alphaCutoff=.38,pbrMetallicRoughness=dict(baseColorTexture=tx['mane'],baseColorFactor=[.056,.0315,.0185,1],metallicFactor=0,roughnessFactor=.58))]
def mesh(name,P,N,Uv,Wt,Tri,mat,M=None,col=None):
    s=np.round(np.asarray(Wt)*255).astype(int); s[:,0]+=255-s.sum(1); at=dict(POSITION=vec(P,True),NORMAL=acc(np.concatenate([np.round(np.asarray(N)*127).clip(-127,127).astype(np.int8),np.zeros((len(N),1),np.int8)],1),'VEC3',5120,normalized=True),TEXCOORD_0=acc(np.asarray(Uv,f4),'VEC2',5126),JOINTS_0=acc(np.tile(np.array([[0,1,2,0]],np.uint8),(len(P),1)),'VEC4',5121),WEIGHTS_0=acc(s.astype(np.uint8),'VEC4',5121,normalized=True))
    J['bufferViews'][J['accessors'][at['NORMAL']]['bufferView']]['byteStride']=4
    if col is not None: c=np.round(np.clip(col,0,1.0)*255).astype(np.uint8); at['COLOR_0']=acc(np.stack([c,c,c,c*0+255],1),'VEC4',5121,normalized=True)
    pr=dict(attributes=at,indices=acc(np.asarray(Tri,np.uint16).ravel(),'SCALAR',5123),material=mat); me=dict(name=name,primitives=[pr])
    if M: pr['targets']=[{'POSITION':vec(M[k],True)} for k in M]; me['extras']={'targetNames':list(M)}; me['weights']=[0]*len(M)
    J['meshes'].append(me); J['nodes'].append(dict(name=name,mesh=len(J['meshes'])-1)); print('N mesh',name,len(P),len(Tri))
XN=XN.copy()
for i_ in np.where((XN[:,1]<1.575)&(XN[:,1]>1.38))[0]:   # the neck lies under the coat
    g_=COAT.find_nearest(V(XN[i_].tolist()),.07)
    if g_[0] is None: continue
    c_=np.array(g_[0]); n_=np.array(g_[1]); n_=n_ if n_@(c_-np.array([0,1.44,-.03]))>0 else -n_; h_=(XN[i_]-c_)@n_; la=abs(XN[i_,0])
    if h_>-.008 and la>.055: XN[i_]+=n_*(-.008-h_)*min(1,(la-.055)/.018)
mesh('argis_face',XN[VI],NO[VI],VU*[1,-1]+[0,1],ramp(XN[VI][:,1]),TR,0,{k:v[VI] for k,v in EX.items()})
mesh('argis_eyes',E_['p'],E_['n'],E_['u'],np.tile([1.,0,0,0],(len(E_['p']),1)),E_['x'],1)
for nm_,C in(('argis_hair',CF),('argis_nape',CN),('argis_mane',CM_),('argis_beard',CB)): wt=np.array(C['w']); mesh(nm_,C['p'],C['n'],C['u'],np.stack([1-wt,wt,0*wt,0*wt],1),C['x'],3 if nm_ in('argis_mane','argis_beard') else 2,C['m'],np.array(C['c'])/1.1)
while len(B)%4: B.append(0)
J['buffers'][0]['byteLength']=len(B); js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); open(S+'/argis.glb','wb').write(struct.pack('<III',0x46546C67,2,20+len(js)+8+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+bytes(B)); print('N glb',os.path.getsize(S+'/argis.glb')//1024,'KB')
