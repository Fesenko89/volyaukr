# bare.py [size] : the bare trunk and arms of a trained man for the game -> bare.glb. The CC0 anatomical body with the muscles cut in (film/rd/muscle.py), laid
# into the bones of people.glb, met at the neck by the real head (head_m.glb) and at the wrists by the hands of the old body. Colour, relief and shine are baked
import bpy,sys,os,json,struct,math,io,re,numpy as np
S=os.path.dirname(os.path.abspath(__file__)); N_=int(sys.argv[1]) if len(sys.argv)>1 else 1024; sys.argv=['x']; sys.path.insert(0,S+'/../film/rd'); sys.path.insert(0,S+'/../film')
import mh,muscle,world as WL
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
f4=np.float32; D=S+'/../serve/demo/models/'; g=WL.boot(WL.RD+'/g0',64,1); sc=bpy.context.scene; link=sc.collection.objects.link; up=lambda C:np.stack([C[:,0],C[:,2],-C[:,1]],1); bl=lambda C:np.stack([C[:,0],-C[:,2],C[:,1]],1); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
P,U,F,FT,G=mh.base(); B0=mh.shape(muscle.MIX); fk=[i for i in np.where(G=='body')[0]]; idx=np.unique(np.concatenate([F[i] for i in fk])); lo=(B0[idx][:,1]*.105).min(); X=B0*.105; X[:,1]-=lo; mp=-np.ones(len(X),int); mp[idx]=range(len(idx))
R=json.load(open(mh.MH+'/rigs/default.mhskel')); J=lambda b,e='head':X[R['joints'][R['bones'][b][e]]].mean(0)
# weights of the many bones gathered into the few of the game
BN=['Hips','Abdomen','Torso','Chest','Neck','Head','ShoulderL','UpperArmL','LowerArmL','FistL','ShoulderR','UpperArmR','LowerArmR','FistR','UpperLegL','UpperLegR']
def to(b):
    s=b[-1]; q=b.split('.')[0]
    if re.match('finger|metacarpal|wrist',q): return 'Fist'+s
    if q.startswith('lowerarm'): return 'LowerArm'+s
    if q.startswith('upperarm'): return 'UpperArm'+s
    if re.match('clavicle|shoulder',q): return 'Shoulder'+s
    if re.match('upperleg|lowerleg|foot|toe',q): return 'UpperLeg'+s
    return {'root':'Hips','pelvis':'Hips','spine05':'Hips','spine04':'Abdomen','spine03':'Torso','spine02':'Chest','spine01':'Chest','breast':'Chest','neck01':'Neck','neck02':'Neck','neck03':'Neck'}.get(q,'Head')
W0=np.zeros((len(X),len(BN)),f4); 
for b,L in json.load(open(mh.MH+'/rigs/default_weights.mhw'))['weights'].items():
    k=BN.index(to(b)); 
    for i,w in L: W0[int(i),k]+=w
W0/=np.maximum(W0.sum(1,keepdims=True),1e-6)
print('N joints',{b:J(b).round(3).tolist() for b in('upperarm01.L','lowerarm01.L','wrist.L','upperleg01.L','neck01','head','spine01','clavicle.L')})
# trunk, arms and a hand's breadth beyond every edge
Y0=X.copy(); wr=J('wrist.L'); el=J('lowerarm01.L'); keep=[i for i in fk if X[F[i],1].min()>.90 and X[F[i],1].max()<1.66 and W0[F[i]][:,[9,13]].max()<.97 and not(W0[F[i]][:,5].max()>.9)]
bpy.ops.import_scene.gltf(filepath=D+'people.glb'); o=bpy.data.objects['m_skin_bare']; OV=up(np.array([v.co[:] for v in o.data.vertices])); OT=[tuple(p.vertices) for p in o.data.polygons]; OB=BVHTree.FromPolygons(OV.tolist(),OT)
im=o.data.materials[0].node_tree.nodes; im=[n.image for n in im if n.type=='TEX_IMAGE'][0]; aw,ah=im.size; AT=np.array(im.pixels[:]).reshape(ah,aw,4)[...,:3]
ou=np.array([l.uv[:] for l in o.data.uv_layers[0].data]); ov=np.array([l.vertex_index for l in o.data.loops])
_h=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=D+'head_m.glb'); hd=[q for q in bpy.data.objects if q not in _h and 'face' in q.name][0]; HV=up(np.array([v.co[:] for v in hd.data.vertices])); FX=np.load(S+'/../heads/faceX_m.npz')['X']; assert len(FX)==len(HV); HD_=HV; HV=FX; HB=BVHTree.FromPolygons(HV.tolist(),[tuple(p.vertices) for p in hd.data.polygons]); hu=np.array([l.uv[:] for l in hd.data.uv_layers[0].data]); hv=np.array([l.vertex_index for l in hd.data.loops])
him=[n.image for n in hd.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image.colorspace_settings.name=='sRGB'][0]; HT=np.array(him.pixels[:]).reshape(him.size[1],him.size[0],4)[...,:3]
nk=(HV[hv][:,1]<1.56)&(HV[hv][:,1]>1.50); q=hu[nk]; NECK=np.median(HT[(q[:,1]%1*him.size[1]).astype(int).clip(0,him.size[1]-1),(q[:,0]%1*him.size[0]).astype(int).clip(0,him.size[0]-1)],0); print('N neck colour (srgb)',NECK.round(3))
# ---- into the bones of the game
GJ=dict(sh=np.array([.212,1.456,-.065]),el=np.array([.463,1.456,-.073]),wr=np.array([.706,1.456,-.065]))
s0,e0,w0=J('upperarm01.L'),el,wr; h0=J('upperleg01.L')[1]; n0=J('neck01'); hd0=J('head')
_j=[np.unique(np.concatenate([F[i] for i in np.where(G==n)[0]])) for n in('joint-l-eye','joint-r-eye')]; ey=(X[_j[0]].mean(0)+X[_j[1]].mean(0))/2; DE=np.array([0,1.698,.065])-ey; print('N head shift',DE.round(4)); yk=np.array([.60,h0,s0[1],1.56,1.9]); yv=np.array([.60+.971-h0,.971,1.456,1.56+DE[1],1.9+DE[1]]); print('N y map',yk.round(3),yv.round(3)); kx=GJ['sh'][0]/s0[0]; print('N kx',kx); dz=GJ['sh'][2]-s0[2]
def rot(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def seg(Q,a,b,A,B):
    """moved so that the line a-b lies on A-B; the thickness is kept"""
    e=(b-a)/np.linalg.norm(b-a); k=np.linalg.norm(B-A)/np.linalg.norm(b-a); d=Q-a; d=d+np.outer(d@e,e)*(k-1); return d@rot(b-a,B-A).T+A
def pose(Q,w):
    s=np.sign(Q[:,0]+1e-9); q=Q.copy(); q[:,0]=abs(q[:,0]); tr=np.stack([q[:,0]*kx,np.interp(q[:,1],yk,yv),q[:,2]+dz+(DE[2]-dz)*ss(1.44,1.56,q[:,1])],1); k=ss(1.46,1.56,q[:,1]); tr[:,0]*=1-(1-1/kx)*k
    ua=seg(q,s0,e0,GJ['sh'],GJ['el']); la=seg(q,e0,w0,GJ['el'],GJ['wr']); wu=w[:,7]+w[:,11]; wl=w[:,8]+w[:,12]+w[:,9]+w[:,13]; ws=(w[:,6]+w[:,10]); wt=1-wu-wl
    r=tr*wt[:,None]+ua*wu[:,None]+la*wl[:,None]; r[:,0]*=s; return r
_f=np.load(S+'/../heads/faceX_m.npz'); _i=_f['idx']
def neckd(Q): D_=np.zeros((len(Q),3)); p=pose(Q,W0); D_[_i]=_f['A']-p[_i]; D_*=(ss(1.44,1.500,p[:,1])*ss(.205,.128,abs(p[:,0])))[:,None]; return D_   # the same points of the same body, so the trunk and the head share one neck
u_='macrodetails/universal-male-young-'; SOFT=mh.shape({'macrodetails/caucasian-male-young':1,u_+'averagemuscle-averageweight':.85,u_+'maxmuscle-averageweight':.15,'stomach/stomach-tone-incr':.2})*.105; SOFT[:,1]-=lo; _g=np.unique(np.concatenate([R['joints'][R['bones'][b]['head']] for b in('upperarm01.L','upperarm01.R')])); SOFT[:,1]+=X[_g][:,1].mean()-SOFT[_g][:,1].mean(); SOFT[:,2]+=X[_g][:,2].mean()-SOFT[_g][:,2].mean()
def subd(l,X=X,cut=True):
    DLT=neckd(X)
    me=bpy.data.meshes.new('b'); ii=np.unique(np.concatenate([F[i] for i in keep])); m=-np.ones(len(X),int); m[ii]=range(len(ii)); me.from_pydata(bl(X[ii]).tolist(),[],[tuple(int(m[a]) for a in dict.fromkeys(F[i])) for i in keep]); uv=me.uv_layers.new(name='u'); k=0; A=[]
    for i in keep:
        n=len(dict.fromkeys(F[i])); A+=[U[t] for t in FT[i][:n]]
    uv.data.foreach_set('uv',np.array(A,f4).ravel()); ob=bpy.data.objects.new('b',me); link(ob); q=ob.modifiers.new('s','SUBSURF'); q.levels=q.render_levels=l; m2=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob); n=len(m2.vertices); C=np.empty(n*3,f4); m2.vertices.foreach_get('co',C); C=up(C.reshape(-1,3)).astype(float); m2.shade_smooth(); NO=up(np.array([v.normal[:] for v in m2.vertices])).astype(float)
    ed=np.empty(len(m2.edges)*2,np.int32); m2.edges.foreach_get('vertices',ed); ed=ed.reshape(-1,2); M=coo_matrix((np.ones(len(ed)*2),(np.r_[ed[:,0],ed[:,1]],np.r_[ed[:,1],ed[:,0]])),(n,n)).tocsr(); dg=np.asarray(M.sum(1)); 
    Y=muscle.sculpt(C,NO) if cut else C+0.; d=Y-C; bw=np.clip(-NO[:,2:]*2+.3,0,1); d1=d
    for _ in range({1:3,2:8,3:26}[l]): d1=.4*d1+.6*(M@d1)/dg
    d2=d
    for _ in range({1:0,2:3,3:12}[l]): d2=.4*d2+.6*(M@d2)/dg
    Y=C+d1*bw*1.12+d2*(1-bw)
    dd,j=cKDTree(X[ii]).query(C,k=6); a=1/(dd+.004)**2; a/=a.sum(1,keepdims=True); w=(W0[ii][j]*a[:,:,None]).sum(1)
    for _ in range({1:3,2:8,3:26}[l]): w=.5*w+.5*(M@w)/dg
    w/=w.sum(1,keepdims=True); Z=pose(Y,w); dl=(DLT[ii][j]*a[:,:,None]).sum(1)
    for _ in range({1:1,2:3,3:10}[l]): dl=.5*dl+.5*(M@dl)/dg
    q=Z+dl; t=ss(1.525,1.55,q[:,1])*ss(.11,.08,abs(q[:,0])); Z=q-NO*(.0012*t)[:,None]; return m2,C,Z,w,M,dg
def meet(Z):
    """the neck lies under the skin of the head, the wrist under that of the hand"""
    Q=Z.copy(); y,ax=Z[:,1],abs(Z[:,0]); 
    for i in np.where(ax>.60)[0]:
        c=np.array([Z[i][0],1.456,-.069]); d=Z[i]-c; r=np.linalg.norm(d); d/=max(r,1e-6); h=OB.ray_cast(V((c+d*.12).tolist()),V((-d).tolist()),.12)
        if h[0] is None: continue
        t=ss(.62,.70,ax[i]); Q[i]=Z[i]*(1-t)+(np.array(h[0])-d*.0008)*t
    # the waist goes into the belt that was cut for the old body
    for i in np.where((y<1.17)&(ax<.25))[0]:
        c=np.array([0,max(Z[i][1],.968),-.03]); d=np.array([Z[i][0],0,Z[i][2]+.03]); r=np.linalg.norm(d); d/=max(r,1e-6); h=OB.ray_cast(V((c+d*.32).tolist()),V((-d).tolist()),.32)
        if h[0] is None: continue
        t=ss(1.165,1.050,y[i]); q=(np.array(h[0])-c)@d-.007*ss(1.07,1.035,y[i])-.028*ss(1.032,.990,y[i]); Q[i]=c*[1,0,1]+[0,Z[i][1],0]+d*(r*(1-t)+min(q,r+.02)*t)
    return Q
def finish(m2,Z,cut):
    m2.vertices.foreach_set('co',bl(Z).astype(f4).ravel()); import bmesh; bm=bmesh.new(); bm.from_mesh(m2); bm.verts.ensure_lookup_table(); lay=bm.verts.layers.int.new('id')
    for i,v in enumerate(bm.verts): v[lay]=i
    dl=[f for f in bm.faces if min(v.co.z for v in f.verts)>1.566-cut or min(v.co.z for v in f.verts)<.984+cut or min(abs(v.co.x) for v in f.verts)>.712-cut]; bmesh.ops.delete(bm,geom=dl,context='FACES'); bm.to_mesh(m2); bm.free(); m2.shade_smooth(); a=np.empty(len(m2.vertices),np.int32); m2.attributes['id'].data.foreach_get('value',a); return a
mh_,Ch,Zh,wh,_,_=subd(3 if N_>=1024 else 2); Zh=meet(Zh); ih=finish(mh_,Zh,-.01); HI=bpy.data.objects.new('hi',mh_); link(HI)
ml,Cl,Zl,wl,Ml,dgl=subd(1); Zl=meet(Zl); _s=subd(1,SOFT,False); Zs=meet(_s[2]); _s[0].vertices.foreach_set('co',bl(Zs).astype(f4).ravel()); _s[0].update(); Ns=up(np.array([v.normal[:] for v in _s[0].vertices])); assert len(Zs)==len(Zl); il=finish(ml,Zl,0); LO=bpy.data.objects.new('lo',ml); link(LO); print('N verts',len(ih),len(il),'faces',len(ml.polygons))
# ---- the sheet: one side of the UV islands of the trunk and arms, stretched over the whole square
uv=ml.uv_layers[0]; q=np.empty(len(ml.loops)*2,f4); uv.data.foreach_get('uv',q); q=q.reshape(-1,2); print('N uv box',q.min(0),q.max(0))
vi=np.empty(len(ml.loops),np.int32); ml.loops.foreach_get('vertex_index',vi)
bpy.context.view_layer.objects.active=LO; [x.select_set(x is LO) for x in bpy.data.objects]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.006,rotate=True); bpy.ops.object.mode_set(mode='OBJECT'); uv=ml.uv_layers[0]; q=np.empty(len(ml.loops)*2,f4); uv.data.foreach_get('uv',q); q=q.reshape(-1,2); print('N uv packed',q.min(0),q.max(0))
# ---- colour: skin with its mottling, the areolas, a little darker and redder in the folds
NN=g['N']; sp=g['setp']; n=NN('skb'); lin=lambda c:np.where(np.array(c)<=.04045,np.array(c)/12.92,((np.array(c)+.055)/1.055)**2.4); base=(.44,.25,.165); c,nr=g['skin'](n,base)
at=mh_.attributes.new('cv','FLOAT_COLOR','POINT'); K=len(ih); ed=np.empty(len(mh_.edges)*2,np.int32); mh_.edges.foreach_get('vertices',ed); ed=ed.reshape(-1,2); M=coo_matrix((np.ones(len(ed)*2),(np.r_[ed[:,0],ed[:,1]],np.r_[ed[:,1],ed[:,0]])),(K,K)).tocsr(); dg=np.maximum(np.asarray(M.sum(1)),1); Zc=Zh[ih]; L=Zc.copy()
for _ in range(260): L=.4*L+.6*(M@L)/dg
no=up(np.array([v.normal[:] for v in mh_.vertices])); cav=((Zc-L)*no).sum(1); edge=(Zc[:,1]>1.53)|(Zc[:,1]<.97)|(abs(Zc[:,0])>.69); cav[edge]=0; print('N cav',np.percentile(cav,[1,10,50,90,99]).round(4))
Cr=Ch[ih]; f_=(abs(abs(Zc[:,0])-.106)<.030)&(abs(Zc[:,1]-1.335)<.030)&(no[:,2]>.2); q_=cav*0; loc=np.zeros(K)
d3=Zc-L; L2=Zc.copy()
for _ in range(60): L2=.4*L2+.6*(M@L2)/dg
fine=Cr[:,2]*0-np.linalg.norm((np.abs(Zc)*[1,1,0]-[.108,1.342,0]),axis=1); NP=[]
for s in(-1,1): t=np.where(f_&(np.sign(Cr[:,0])==s))[0]; b=t[np.argmax(fine[t])]; NP.append(Zc[b]); print('N nipple',Zc[b].round(3),Cr[b].round(3),fine[b].round(5))
ar=np.zeros(K); 
for p in NP: ar=np.maximum(ar,1-ss(.0135,.0185,np.linalg.norm((Zc-p)*[1,1.15,1],axis=1)))
cc=np.stack([ss(.0005,.009,-cav)*(1-.6*(no[:,2]<0)),ar,ss(0,.006,cav),np.ones(K)],1).astype(f4); at.data.foreach_set('color',cc.ravel()); vc=n.add('ShaderNodeVertexColor',layer_name='cv'); se=n.add('ShaderNodeSeparateColor'); n.k(vc.outputs[0],se.inputs[0])
def mul(col,by,fac): 
    x=n.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); n.k(fac,x.inputs['Factor']); n.k(col,x.inputs['A']); x.inputs['B'].default_value=(*by,1); return x.outputs['Result']
c=mul(c,(.60,.46,.42),se.outputs[0]); c=mul(c,(.56,.40,.38),se.outputs[1]); n.k(c,n.b.inputs['Base Color']); n.k(nr,n.b.inputs['Normal'])
if not n.b.inputs['Roughness'].links: v=n.add('ShaderNodeValue'); v.outputs[0].default_value=.5; n.k(v.outputs[0],n.b.inputs['Roughness'])
mh_.materials.clear(); mh_.materials.append(n.m); lm=bpy.data.materials.new('low'); lm.use_nodes=True; ml.materials.clear(); ml.materials.append(lm); ti=lm.node_tree.nodes.new('ShaderNodeTexImage'); lm.node_tree.nodes.active=ti
sc.render.engine='CYCLES'; sc.cycles.use_denoising=False; bk=sc.render.bake; bk.use_selected_to_active=True; bk.cage_extrusion=.012; bk.max_ray_distance=.03; bk.margin=10
for x in bpy.data.objects: x.select_set(x in(HI,LO)); x.hide_render=x not in(HI,LO)
bpy.context.view_layer.objects.active=LO
def bake(kind,spp):
    im=bpy.data.images.new(kind,N_,N_,float_buffer=True); im.colorspace_settings.name='Non-Color'; ti.image=im; sc.cycles.samples=spp; ou_=next(x for x in n.n if x.type=='OUTPUT_MATERIAL')
    if kind!='nrm':
        e=n.add('ShaderNodeEmission'); s=n.b.inputs['Base Color' if kind=='col' else 'Roughness'].links[0].from_socket; n.k(s,e.inputs['Color']); n.k(e.outputs[0],ou_.inputs[0]); bpy.ops.object.bake(type='EMIT'); n.k(n.b.outputs[0],ou_.inputs[0])
    else: bpy.ops.object.bake(type='NORMAL')
    a=np.empty(N_*N_*4,f4); im.pixels.foreach_get(a); return a.reshape(N_,N_,4)[::-1,:,:3].copy()
COL=bake('col',8); RO=bake('rough',2); NM=bake('nrm',4)
# the neck of the body has the colour of the neck of the head
i_=(Zl[il][vi][:,1]>1.49)&(abs(Zl[il][vi][:,0])<.09); t=q[i_]; m_=np.median(COL[((1-t[:,1])*N_).astype(int).clip(0,N_-1),(t[:,0]*N_).astype(int).clip(0,N_-1)],0); print('N body neck',m_,'to',lin(NECK)); COL*=lin(NECK)/m_
sr=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-9,1)**(1/2.4)-.055)
from PIL import Image
def webp(a,ql): b=io.BytesIO(); Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(b,'WEBP',quality=ql,method=6); return b.getvalue()
IMG=dict(bare=webp(sr(np.clip(COL,0,1)),86),bare_r=webp(np.stack([RO[...,0]*0,np.clip(RO[...,0],.3,1),RO[...,0]*0],2),75),bare_n=webp(NM,84)); [open(S+'/%s.webp'%k,'wb').write(b) for k,b in IMG.items()]
# ---- write
Zf=Zl[il]; Wf=wl[il].copy(); Zs=Zs[il]; Ns=Ns[il]
# at the neck the bones are shared as heads.py shares them, or a turned head would tear the skin
_y=Zf[:,1]; _h=np.clip((_y-1.545)/.05,0,1); _c=np.clip((1.535-_y)/.04,0,1); _r=np.zeros_like(Wf); _r[:,5]=_h; _r[:,3]=_c; _r[:,4]=1-_h-_c; _t=(ss(1.490,1.520,_y)*ss(.135,.095,abs(_Zx:=Zf[:,0])))[:,None]; Wf=Wf*(1-_t)+_r*_t;
_vg=[g_.name.replace('.','').replace('_','') for g_ in o.vertex_groups]; _ow=np.zeros((len(OV),len(BN)))
for _k,_v in enumerate(o.data.vertices):
    for _e in _v.groups:
        if _vg[_e.group] in BN: _ow[_k,BN.index(_vg[_e.group])]+=_e.weight
_ow/=np.maximum(_ow.sum(1,keepdims=True),1e-6); _dd,_j=cKDTree(OV).query(Zf,k=4); _a=1/(_dd+.003)**2; _a/=_a.sum(1,keepdims=True); _q=(_ow[_j]*_a[:,:,None]).sum(1); _t=ss(.620,.685,abs(Zf[:,0]))[:,None]; Wf=Wf*(1-_t)+_q*_t; print('N wrist weights',_q[abs(Zf[:,0])>.69].mean(0).round(2)); NO=up(np.array([v.normal[:] for v in ml.vertices])); hN=cKDTree(Zc).query(Zf)[1]; NO=.0*NO+no[hN]; NO/=np.linalg.norm(NO,axis=1,keepdims=True)
# near the neck the light falls as on the head
for i in np.where((Zf[:,1]>1.50)&(abs(Zf[:,0])<.12))[0]:
    pass
key={}; VI=[]; VU=[]; TR=[]
for p in ml.polygons:
    r=[]
    for l in p.loop_indices:
        k=(int(vi[l]),round(float(q[l,0]),5),round(float(q[l,1]),5))
        if k not in key: key[k]=len(VI); VI.append(vi[l]); VU.append([q[l,0],1-q[l,1]])
        r.append(key[k])
    TR+=[(r[0],r[j],r[j+1]) for j in range(1,len(r)-1)]
VI=np.array(VI); J_=dict(asset={'version':'2.0','generator':'bare.py'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':'bare_m','mesh':0,'extras':{'bones':BN}}],accessors=[],bufferViews=[],buffers=[{}],textures=[],images=[],samplers=[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}]); B=bytearray()
def view(b,**k):
    while len(B)%4: B.append(0)
    J_['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=len(b),**k)); B.extend(b); return len(J_['bufferViews'])-1
def acc(a,t,ct,vw={},**k): J_['accessors'].append(dict(bufferView=view(a.tobytes(),**vw),componentType=ct,count=len(a),type=t,**k)); return len(J_['accessors'])-1
for k,b in IMG.items(): J_['images'].append(dict(name=k,mimeType='image/webp',bufferView=view(b))); J_['textures'].append(dict(sampler=0,source=len(J_['images'])-1)); print('N img',k,len(b)//1024,'KB')
J_['materials']=[dict(name='Bare',pbrMetallicRoughness=dict(baseColorTexture={'index':0},metallicRoughnessTexture={'index':1},metallicFactor=0,roughnessFactor=1),normalTexture={'index':2})]
Wv=Wf[VI]; j=np.argsort(-Wv,1)[:,:4]; w=np.take_along_axis(Wv,j,1); w/=w.sum(1,keepdims=True); s=np.round(w*255).astype(int); s[:,0]+=255-s.sum(1); p=Zf[VI].astype(f4)
J_['meshes']=[dict(name='bare_m',primitives=[dict(material=0,attributes=dict(POSITION=acc(p,'VEC3',5126,min=p.min(0).tolist(),max=p.max(0).tolist()),NORMAL=acc(np.concatenate([np.round(NO[VI]*127).astype(np.int8),np.zeros((len(VI),1),np.int8)],1),'VEC3',5120,{'byteStride':4},normalized=True),TEXCOORD_0=acc(np.array(VU,f4),'VEC2',5126),JOINTS_0=acc(j.astype(np.uint8),'VEC4',5121),WEIGHTS_0=acc(s.astype(np.uint8),'VEC4',5121,normalized=True)),indices=acc(np.array(TR,np.uint16).ravel(),'SCALAR',5123))])]
# where the head's own neck lay before it was drawn in under a collar
qn=np.where((FX[:,1]<1.56)&(np.linalg.norm(FX-HD_,axis=1)>1e-5))[0]; J_['meshes'].append(dict(name='bare_neck',primitives=[dict(mode=0,attributes=dict(POSITION=acc(FX[qn].astype(f4),'VEC3',5126,min=FX[qn].min(0).tolist(),max=FX[qn].max(0).tolist()),TEXCOORD_0=acc(np.stack([qn,qn*0],1).astype(f4),'VEC2',5126)))])); J_['nodes'].append(dict(name='bare_neck',mesh=1)); J_['scenes'][0]['nodes'].append(1); print('N neck points',len(qn))
J_['meshes'].append(dict(name='bare_soft',primitives=[dict(mode=0,attributes=dict(POSITION=acc(Zs[VI].astype(f4),'VEC3',5126,min=Zs.min(0).tolist(),max=Zs.max(0).tolist()),NORMAL=acc(np.concatenate([np.round(Ns[VI]*127).astype(np.int8),np.zeros((len(VI),1),np.int8)],1),'VEC3',5120,{'byteStride':4},normalized=True)))])); J_['nodes'].append(dict(name='bare_soft',mesh=2)); J_['scenes'][0]['nodes'].append(2)
while len(B)%4: B.append(0)
J_['buffers'][0]['byteLength']=len(B); js=json.dumps(J_,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); open(S+'/bare.glb','wb').write(struct.pack('<III',0x46546C67,2,20+len(js)+8+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+bytes(B)); print('N glb',os.path.getsize(S+'/bare.glb')//1024,'KB',len(VI),len(TR))
