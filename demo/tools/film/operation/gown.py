import bpy
# gown.py : a surgical gown, sewn as one loose piece in the resting pose and laid on the body by a cloth simulation
import numpy as np, math, os
FILM='/tmp/claude-0/s/902522923698/scratchpad/film'
def body(z):
    """half width, front and back of the gown at a height: loose on the chest, straight down from it"""
    Z=[.40,.60,.80,.95,1.10,1.25,1.38,1.46,1.50,1.535,1.56,1.60]; hx=np.interp(z,Z,[.350,.325,.295,.275,.255,.248,.240,.205,.150,.106,.092,.090]); f=np.interp(z,Z,[-.300,-.280,-.250,-.225,-.205,-.190,-.165,-.122,-.092,-.072,-.064,-.062]); b=np.interp(z,Z,[.320,.305,.275,.250,.225,.215,.215,.200,.165,.135,.122,.120]); return hx,f,b
def pattern(bpy,wide=1.0,cell=.0125):
    wide=1.0
    """points and quads, resting pose, armature space"""
    fn=f'{FILM}/op/sim/pattern_{wide:.2f}_{cell}.npz'; os.makedirs(FILM+'/op/sim',exist_ok=True)
    if os.path.exists(fn): d=np.load(fn); return d['P'],d['Q']
    from skimage.measure import marching_cubes as mc
    h=.010; x=np.arange(-.80,.80,h); y=np.arange(-.36,.38,h); z=np.arange(.34,1.66,h); X,Y,Z=np.meshgrid(x,y,z,indexing='ij'); hx,f,b=body(Z); hx=hx*wide; cy=(f+b)/2; hy=(b-f)/2; r=((np.abs(X)/hx)**2.4+(np.abs(Y-cy)/hy)**2.4)**(1/2.4); t=(r-1)*np.minimum(hx,hy)
    ax=np.abs(X); ra=np.interp(ax,[0,.20,.32,.46,.58,.64,.80],[.080,.094,.086,.080,.066,.043,.040])*(.5+.5*wide); yc=np.interp(ax,[.2,.45,.70],[.070,.078,.066]); s=np.hypot(Y-yc,Z-(1.442-.0*ax))-ra; s=np.where(ax<.05,.2,s); k=.05; q=np.clip(.5+.5*(t-s)/k,0,1); d=t*(1-q)+s*q-k*q*(1-q); d=np.maximum(np.maximum(d,.38-Z),np.maximum(Z-1.60,np.abs(X)-.76)); V,F,_,_=mc(d,0,spacing=(h,)*3); V+=[x[0],y[0],z[0]]
    me=bpy.data.meshes.new('p'); me.from_pydata(V.tolist(),[],F.tolist()); o=bpy.data.objects.new('p',me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=cell; dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg).to_mesh(); P=np.array([v.co for v in e.vertices]); Q=np.array([tuple(p.vertices) if len(p.vertices)==4 else (*p.vertices,p.vertices[-1]) for p in e.polygons]); bpy.data.objects.remove(o,do_unlink=True)
    ok=(P[:,2]>.46)&(np.abs(P[:,0])<.642)&~((P[:,2]>1.546-.022*np.clip((.03-P[:,1])/.09,0,1))&(np.abs(P[:,0])<.125)); Q=Q[ok[Q].all(1)]; u=np.unique(Q); inv=np.full(len(P),-1); inv[u]=np.arange(len(u)); P,Q=P[u],inv[Q]; np.savez(fn,P=P,Q=Q); print('gown',len(P),len(Q),flush=True); return P,Q
def weights(med,P):
    """every point goes with the nearest places of the old coat"""
    from scipy.spatial import cKDTree; o=med.caftan; C=np.array([v.co for v in o.data.vertices]); n=len(o.vertex_groups); A=np.zeros((len(C),n))
    for v in o.data.vertices:
        for g in v.groups: A[v.index,g.group]+=g.weight
    d,i=cKDTree(C).query(P,8); w=1/(d+.01)**2; W=(A[i]*w[...,None]).sum(1); W/=W.sum(1,keepdims=True)+1e-9; return W,[g.name for g in o.vertex_groups]
def pins(P):
    x=np.abs(P[:,0]); r=np.hypot(P[:,0],P[:,1]-.03); p=np.maximum(np.clip((P[:,2]-1.500)/.022,0,1)*(x<.13),.25*np.clip((P[:,2]-1.455)/.03,0,1)*np.clip((.26-x)/.06,0,1)); c=np.clip((x-.618)/.018,0,1); return np.clip(np.maximum(p,c),0,1)
def obj(bpy,name,P,Q,mat):
    me=bpy.data.meshes.new(name); me.from_pydata(P.tolist(),[],[tuple(dict.fromkeys(f)) for f in Q.tolist()]); me.materials.append(mat); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); a=me.attributes.new('ref','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',P.astype(np.float32).ravel()); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); return o
def refpos(mt):
    """the grain of the stuff belongs to the stuff, not to the room: the noise reads the resting place of each point"""
    t=mt.node_tree; at=t.nodes.new('ShaderNodeAttribute'); at.attribute_name='ref'
    for l in list(t.links):
        if l.from_node.type=='NEW_GEOMETRY' and l.from_socket.name=='Position' and l.from_socket.name=='Position': s=l.to_socket; t.links.remove(l); t.links.new(at.outputs['Vector'],s)
def knit(bpy,med,mat):
    """the knitted cuff that comes out of the sleeve and goes under the glove"""
    n=132; X=np.linspace(.612,.662,22); w=med.rest['Fist.L'].to_translation()
    gl=next(o for o in med.parts+med.extra+list(bpy.data.objects) if o.name.startswith('gloveL') and o.parent==med.arm); g_=np.array([v.co for v in gl.data.vertices]); g_=g_[g_[:,0]<.70]; ga=np.arctan2((g_[:,2]-w.z+.002)/.90,(g_[:,1]-w.y)/1.02); gr=np.hypot((g_[:,2]-w.z+.002)/.90,(g_[:,1]-w.y)/1.02); gx=g_[:,0]
    def under(x,a,q):   # the glove is drawn over the cuff: the knit never comes out through it
        m=(np.abs(gx-x)<.005)&(np.abs((ga-a+math.pi)%math.tau-math.pi)<.16); return min(q,gr[m].min()-.0026) if m.any() else q
    for sg in(1,-1):
        P=[];Q=[]
        for i,x in enumerate(X):
            t=i/21; ry=np.interp(x,[.612,.63,.65,.662],[.0395,.0375,.0345,.0320]); 
            for k in range(n): a=k/n*math.tau; q=ry+.0011*math.cos(a*44)*(1-.5*(t>.95)); q=under(x,a,q); P.append((sg*x,w.y+math.cos(a)*q*1.02,w.z-.002+math.sin(a)*q*.90))
        Q=[(i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k) for i in range(21) for k in range(n)]; o=obj(bpy,'knit',np.array(P),np.array(Q),mat); sd='L' if sg>0 else 'R'; g=o.vertex_groups.new(name='LowerArm.'+sd); g.add(range(len(P)),1,'REPLACE'); m=o.modifiers.new('a','ARMATURE'); m.object=med.arm; o.parent=med.arm; med.extra.append(o); med.parts.append(o)
def rim(P,Q):
    """the open edge round the neck, in order"""
    c={}
    for f in Q.tolist():
        f=list(dict.fromkeys(f)); [c.__setitem__((a,b),1) for a,b in zip(f,f[1:]+f[:1])]
    nx={a:b for a,b in c if (b,a) not in c}; s=max(nx,key=lambda a:P[a,2]-10*(abs(P[a,0])>.14)); r=[s]
    while nx.get(r[-1],s)!=s and len(r)<900: r.append(nx[r[-1]])
    return np.array(r)
def binding(med,P):
    """the sewn band of the neck: a flat tube along the edge"""
    L=P[med.rimi]; 
    for _ in range(5): L=L*.5+(np.roll(L,1,0)+np.roll(L,-1,0))*.25
    c=L.mean(0); t=np.roll(L,-1,0)-np.roll(L,1,0); t/=np.linalg.norm(t,axis=1,keepdims=True); o=L-c; up=np.cross(t,o); up=up.mean(0); up/=np.linalg.norm(up); up*=1 if up[2]>0 else -1; o-=np.outer(o@up,up); o/=np.linalg.norm(o,axis=1,keepdims=True); return np.concatenate([L+o*(math.cos(a)*.0034+.0005)+up*(math.sin(a)*.0085-.003) for a in np.arange(8)/8*math.tau])
def scrub(bpy,med,mt):
    """the shirt of the ward under the gown: seen only in the opening of the neck"""
    import bmesh; o=med.caftan
    for q in list(o.modifiers):
        if q.type not in('ARMATURE','SUBSURF'): o.modifiers.remove(q)
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<.95 or abs(v.co.x)>.30],context='VERTS'); bm.normal_update()
    for v in bm.verts: k=min(1,max(0,(abs(v.co.x)-.15)/.1)); v.co=v.co-v.normal*(.006+.018*k)
    bm.to_mesh(o.data); bm.free(); o.data.materials.clear(); o.data.materials.append(mt)
    for q in med.extra:
        if q.name.split('.')[0].endswith(('neck','band')): q.data.materials.clear(); q.data.materials.append(mt)
def dress(bpy,med,shot,mat,cream,inner):
    """in the picture: the gown of the simulation instead of the coat"""
    scrub(bpy,med,inner); P,Q=pattern(bpy,med.wide); med.ref=P.copy(); o=obj(bpy,'gown',P,Q,mat); refpos(mat); m=o.modifiers.new('s','SUBSURF'); m.levels=0; m.render_levels=2; t=o.modifiers.new('t','SOLIDIFY'); t.thickness=.0012; t.offset=1; knit(bpy,med,cream); refpos(cream); med.gown=o; med.rimi=rim(P,Q); n_=len(med.rimi); B=binding(med,P); med.bind=obj(bpy,'bind',B,np.array([(i*n_+k,i*n_+(k+1)%n_,((i+1)%8)*n_+(k+1)%n_,((i+1)%8)*n_+k) for i in range(8) for k in range(n_)]),mat); print('rim',n_,flush=True); med.sim=np.load(f'{FILM}/op/sim/{shot}_{med.name}.npy',mmap_mode='r')
def tucked(med,P):
    """the end of the sleeve goes under the glove, as a nurse draws it on: what lies past the edge of the glove is held inside it"""
    if not hasattr(med,'gcuf'):
        w=med.rest['Fist.L'].to_translation(); gl=next(o for o in med.parts+med.extra+list(bpy.data.objects) if o.name.startswith('gloveL') and o.parent==med.arm); g=np.array([v.co for v in gl.data.vertices]); x0=g[:,0].min(); g=g[g[:,0]<x0+.12]; med.gcuf=(g[:,0],np.arctan2(g[:,2]-w.z,g[:,1]-w.y),np.hypot(g[:,2]-w.z,g[:,1]-w.y),x0,w); print('glove edge',x0,'wrist',tuple(w),flush=True)
    gx,ga,gr,x0,w=med.gcuf; P=np.array(P,float); n=0
    for sg,sd in((1,'L'),(-1,'R')):
        b='LowerArm.'+sd; M=np.array(med.W[b]@med.rest[b].inverted()); I=np.linalg.inv(M); q=P@I[:3,:3].T+I[:3,3]; q[:,0]*=sg; r=np.hypot(q[:,2]-w.z,q[:,1]-w.y); J=np.where((q[:,0]>x0-.012)&(q[:,0]<x0+.12)&(r<.11))[0]
        for j in J:
            x=max(q[j,0],x0+.002); a=math.atan2(q[j,2]-w.z,q[j,1]-w.y); m=(np.abs(gx-x)<.007)&(np.abs((ga-a+math.pi)%math.tau-math.pi)<.35)
            if not m.any(): continue
            R=gr[m].min()-.0055; k=min(1,max(0,(q[j,0]-x0+.012)/.012))
            if r[j]>R: f=(r[j]+(R-r[j])*k)/r[j]; q[j,1]=w.y+(q[j,1]-w.y)*f; q[j,2]=w.z+(q[j,2]-w.z)*f; n+=1
        q[J,0]*=sg; P[J]=q[J]@M[:3,:3].T+M[:3,3]
    med.ntuck=n; return P
RX=[-.30,-.04,.0,.05,.12,.20,.27,.31,.36,.42,.48,.52]
def limb(med,P):
    """the arm in the sleeve: the stuff lies round the arm itself, close above, hanging a little below, gathered in folds at the elbow and over the glove; of the simulation the small creases stay"""
    from scipy.ndimage import gaussian_filter1d as gf; from mathutils import noise as NZ, Vector as V
    if not hasattr(med,'lmb'):
        R=med.ref; s,e,w=[np.array(med.rest[n].to_translation()) for n in('UpperArm.L','LowerArm.L','Fist.L')]; L=[]
        for sg in(1,-1):
            J=np.where((R[:,0]*sg>s[0]+.015))[0]; ax=np.abs(R[J,0]); yc=np.interp(ax,[s[0],e[0],w[0]],[s[1],e[1],w[1]]); zc=np.interp(ax,[s[0],e[0],w[0]],[s[2],e[2],w[2]]); d=np.stack([0*ax,R[J,1]-yc,R[J,2]-zc],1); d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; an=np.arctan2(d[:,2],d[:,1])
            n1=np.array([NZ.noise(V((x*9,math.cos(a)*1.1+sg*5,math.sin(a)*1.1))) for x,a in zip(ax,an)]); n2=np.array([NZ.noise(V((x*34,math.cos(a)*1.6+sg*9,math.sin(a)*1.6+3))) for x,a in zip(ax,an)]); n3=np.array([NZ.noise(V((x*70+math.sin(a)*2.,math.cos(a)*2.+sg*3,math.sin(a)*2.+7))) for x,a in zip(ax,an)]); L.append((J,ax,d,n1,n2,n3))
        med.lmb=(s,e,w,L)
    s,e,w,LL=med.lmb; P=np.array(P,float)
    for (J,ax,d,n1,n2,n3),sd in zip(LL,'LR'):
        a_,b_,c_=(np.array(med.W[n+sd].to_translation()) for n in('UpperArm.','LowerArm.','Fist.')); Rm=[]
        for n in('UpperArm.','LowerArm.'):
            m=np.array((med.W[n+sd]@med.rest[n+sd].inverted()).to_3x3()); m/=np.linalg.norm(m,axis=0,keepdims=True); Rm.append(m)
        T=np.linspace(0,1,80); x=np.concatenate([s[0]+(e[0]-s[0])*T,e[0]+(w[0]-e[0])*T[1:]]); pts=np.concatenate([a_+(b_-a_)*T[:,None],b_+(c_-b_)*T[1:,None]]); pts=gf(pts,5,axis=0,mode='nearest'); tg=np.gradient(pts,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True)
        I=lambda A:np.stack([np.interp(ax,x,A[:,q]) for q in range(3)],1); c=I(pts); t=I(tg); t/=np.linalg.norm(t,axis=1,keepdims=True); mir=np.array([1 if sd=='L' else -1,1,1.]); D=d*1.
        q=np.clip((ax-(e[0]-.06))/.12,0,1); q=(q*q*(3-2*q))[:,None]; u=(D@Rm[0].T)*(1-q)+(D@Rm[1].T)*q; u-=t*(u*t).sum(1)[:,None]; u/=np.linalg.norm(u,axis=1,keepdims=True)+1e-9
        l=(ax-s[0])/(w[0]-s[0]); bend=math.acos(max(-1,min(1,float((b_-a_)@(c_-b_)/np.linalg.norm(b_-a_)/np.linalg.norm(c_-b_))))); inn=(c_-b_)/np.linalg.norm(c_-b_)-(b_-a_)/np.linalg.norm(b_-a_); inn/=np.linalg.norm(inn)+1e-6; nr_=np.exp(-((l-.507)/.15)**2)*min(1,bend/1.2)
        rad=np.interp(l,[0,.10,.25,.42,.52,.60,.72,.86,1.],[.072,.068,.062,.056,.056,.058,.053,.044,.036]); dn=np.clip(-u[:,2],0,1); f=(u@inn)
        r=rad+.007+.013*dn*np.interp(l,[0,.3,.8,1],[.6,1,.8,.2])+.0075*n1+.0075*n2*(1+1.2*nr_)+.0040*n3*(1+1.5*nr_)+.004*nr_*f
        old=P[J]-c; old-=t*(old*t).sum(1)[:,None]; ro=np.linalg.norm(old,axis=1); r+=np.clip(ro-rad-.02,-.006,.010)*.35
        k=np.clip((ax-(s[0]+.015))/.10,0,1); k=(k*k*(3-2*k))[:,None]; P[J]=P[J]*(1-k)+(c+u*r[:,None])*k
    return P
def put(med,t):
    S=med.sim; x=max(0,min(len(S)-1.001,t*24)); i=int(x); k=x-i; P=np.asarray(S[i]*(1-k)+S[i+1]*k); P=limb(med,P); P=tucked(med,P); med.gown.data.vertices.foreach_set('co',P.astype(np.float32).ravel()); med.gown.data.update(); med.bind.data.vertices.foreach_set('co',binding(med,P.astype(float)).astype(np.float32).ravel()); med.bind.data.update()
