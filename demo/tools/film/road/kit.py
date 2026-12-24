# the strap under the chin and the hem of the collar, for the shots that look a man in the face
import bpy,math,numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from scipy.sparse import coo_matrix,diags
from scipy.sparse.csgraph import connected_components as cc
f4=np.float32
def tris(me): T=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',T); return T.reshape(-1,3)
def norod(c,q):
    """the two straight rods of the game model go"""
    o=c.OB[q][0]; me=o.data; T=tris(me); X=np.empty(len(me.vertices)*3,f4); me.vertices.foreach_get('co',X); X=X.reshape(-1,3); e=np.concatenate([T[:,:2],T[:,1:]]); N,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(X),)*2),False); hi=np.array([X[l==j][:,1].min() for j in range(N)]); bad=[j for j in range(N) if hi[j]<1.60]
    import bmesh; b=bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table(); bmesh.ops.delete(b,geom=[b.verts[i] for i in np.where(np.isin(l,bad))[0]],context='VERTS'); b.to_mesh(me); b.free(); print('rods gone',len(bad),flush=True)
def strap(c,k,deep=.0022,geo=None):
    """webbing laid round the jaw. Points in the resting pose: x, y up, z forward"""
    o,first,_=c.OB[k]; R=np.fromfile(f'{c.D}/{k}.rest',f4).reshape(-1,3)[first]; T=tris(o.data); G_=geo; mi=np.empty(len(T),np.int32); o.data.polygons.foreach_get('material_index',mi); T=T[mi<2]; z=R[T].mean(1); S=T[(z[:,1]>1.55)&(np.abs(z[:,0])<.12)]; bv=G_ if G_ is not None else BVHTree.FromPolygons([V(v) for v in R.tolist()],[tuple(x) for x in S.tolist()])
    VV=[];FF=[]
    def ribbon(Q,wd,w,th):
        Q=np.array(Q); d=np.gradient(Q,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; wd=np.array(wd)-d*(np.array(wd)*d).sum(1)[:,None]; wd/=np.linalg.norm(wd,axis=1)[:,None]; nn=np.cross(d,wd); ce=np.array([0,1.66,.0]); nn*=np.sign(((Q-ce)*nn).sum(1))[:,None]; b=len(VV); n=len(Q)
        for i in range(n):
            for a,h in((-1,0),(-.92,1),(.92,1),(1,0)): VV.append(Q[i]+wd[i]*a*w/2+nn[i]*h*th)
        for i in range(n-1):
            for j in range(4): FF.append((b+i*4+j,b+i*4+(j+1)%4,b+i*4+4+(j+1)%4,b+i*4+4+j))
        FF.append((b,b+1,b+2,b+3)); FF.append(tuple(b+(n-1)*4+j for j in(3,2,1,0)))
    # the plane through both temples and the underside of the chin
    A=np.array([0,1.665,.018]); B=np.array([0,1.578,.052]); dn=(B-A)/np.linalg.norm(B-A); out=np.array([0,dn[2],-dn[1]]); L=[]
    for a in np.linspace(-1.62,1.62,61):
        d=np.array([math.sin(a),0,0])+dn*math.cos(a); m=0
        for off in(-.008,-.004,0,.004,.008):
            g=bv.ray_cast(V((A+out*off+d*.16).tolist()),V((-d).tolist())); m=max(m,(np.array(g[0])-A-out*off)@d if g[0] else 0)
        L.append((a,m))
    L=np.array(L); P2=np.stack([np.sin(L[:,0]),np.cos(L[:,0])],1)*L[:,1:]; from scipy.spatial import ConvexHull; h=ConvexHull(P2).vertices; pa=np.arctan2(P2[h][:,0],P2[h][:,1]); s=np.argsort(pa); H=P2[h][s]; pa=pa[s]
    a=np.linspace(pa[0],pa[-1],70); q=[]
    for t in a: # the ray with the hull: a pulled strap goes straight between the points it touches
        i=min(max(np.searchsorted(pa,t),1),len(H)-1); p0,p1=H[i-1],H[i]; u=np.array([math.sin(t),math.cos(t)]); M_=np.array([u,-(p1-p0)]).T; q.append(u*np.linalg.solve(M_,p0)[0])
    q=np.array(q); r=np.linalg.norm(q,axis=1); q*=((r+deep)/r)[:,None]; C=A+np.array([1,0,0])*q[:,:1]+dn*q[:,1:]; keep=C[:,1]<1.628; C=C[keep]; ribbon(C,[out]*len(C),.017,.0016)
    for sg,E in((-1,C[0]),(1,C[-1])):
        for F,W in((np.array([sg*.104,1.735,.052]),np.array([0,.45,.9])),(np.array([sg*.098,1.700,-.050]),np.array([0,.6,-.8]))):
            n=16; Q=[]
            for i in range(n):
                p=E+(F-E)*i/(n-1); g=bv.ray_cast(V((sg*.3,p[1],p[2])),V((-sg,0,0))); x=abs(g[0].x)+.0024 if g[0] else 0; Q.append([sg*max(abs(p[0]),x),p[1],p[2]])
            Q=np.array(Q); 
            for _ in range(6): Q[1:-1]=(Q[:-2]+2*Q[1:-1]+Q[2:])/4
            ribbon(Q,[[0,.3,1.]]*n,.014,.0016)
        # the slider where the three meet
        d=np.array([sg,0,0]); b=len(VV); u=np.array([0,1.,.15]); v=np.array([0,-.15,1.])
        for w_ in(0,.0045):
            for s1,s2 in((-1,-1),(1,-1),(1,1),(-1,1)): VV.append(E+d*(.0012+w_)+u*s1*.013+v*s2*.012*(1-.12*(w_>0)))
        FF+= [(b+4,b+5,b+6,b+7)]+[(b+j,b+(j+1)%4,b+4+(j+1)%4,b+4+j) for j in range(4)]
    X=np.array(VV,f4); Y=np.stack([X[:,0],-X[:,2],X[:,1]],1); me=bpy.data.meshes.new('strap'); me.from_pydata(Y.tolist(),[],FF); me.shade_smooth(); me.set_sharp_from_angle(angle=.7); n=c.N('strap'); cc_,cn=c.g['cloth'](n,n.mixc((.105,.100,.068),(.085,.066,.046),n.ramp(n.noise(40,5),[(.45,0),(.7,.6)]))); n.k(cc_,n.b.inputs['Base Color']); n.k(cn,n.b.inputs['Normal']); me.materials.append(n.m); me.attributes.new('rest','FLOAT_VECTOR','POINT').data.foreach_set('vector',X.ravel()); ob=bpy.data.objects.new('strap',me); c.W.col.objects.link(ob); bz=ob.modifiers.new('b','BEVEL'); bz.width=.0006; bz.segments=2; bz.limit_method='ANGLE'; print('strap',len(X),C.min(0).round(3),C.max(0).round(3),flush=True); return ob,Y
def hem(c,k):
    """a smoother of the points of a collar: along the edge for the edge, between neighbours for the rest"""
    o,first,_=c.OB[k]; T=tris(o.data); n=len(o.data.vertices); e=np.sort(np.concatenate([T[:,:2],T[:,1:],T[:,[2,0]]]),1); u,ct=np.unique(e,axis=0,return_counts=True); bd=u[ct==1]; ib=np.zeros(n,bool); ib[bd.ravel()]=True
    keep=np.concatenate([bd,u[~(ib[u[:,0]]&ib[u[:,1]])]]); i,j=np.concatenate([keep,keep[:,::-1]]).T; ok=~ib[i]|(ib[i]&ib[j]); G=coo_matrix((np.ones(ok.sum()),(i[ok],j[ok])),(n,n)).tocsr(); dg=np.asarray(G.sum(1)).ravel(); G=diags(1/np.maximum(dg,1))@G; print('hem',n,ib.sum(),flush=True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.0035; m.offset=0; s=o.modifiers.new('s','SUBSURF'); s.levels=0; s.render_levels=2
    fr=dg==0
    def f(P,it=14):
        Q=P.copy()
        for a in range(it): N=.45*Q+.55*(G@Q); Q=N if a<3 else np.where(ib[:,None],N,Q); Q[fr]=P[fr]
        return Q.astype(f4)
    return f

def lids(c):
    """upper lids: caps of a ball a hair wider than the eye"""
    n=c.N('lid'); b,bn=c.g['skin'](n,(.43,.25,.17)); n.k(b,n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value=.55; L=[]
    for sg in(-1,1):
        VV=[];FF=[];nu,nv=24,14; r=.0165
        for j in range(nv+1):
            e=j/nv*math.radians(100)
            for i in range(nu+1): a=(i/nu-.5)*math.radians(176); VV.append((r*math.sin(a),r*math.cos(a)*math.sin(e),r*math.cos(a)*math.cos(e)))
        FF=[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)]
        me=bpy.data.meshes.new('lid'); me.from_pydata(VV,[],FF); me.shade_smooth(); me.materials.append(n.m); me.attributes.new('rest','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.array(VV,f4).ravel()); o=bpy.data.objects.new('lid',me); c.W.col.objects.link(o); L.append((o,V((sg*.0337,1.6985,.0659))))
    return L
def lidset(L,A,k,P,R):
    """k 0 open … 1 shut; the local axes are x, y up, z forward"""
    from mathutils import Matrix as M
    for o,p in L:
        d=np.linalg.norm(R-np.array(p),axis=1); i=np.where((d<.0157)&(d>.0145)&(R[:,2]<.0815))[0]; e=np.array(A@V(R[i].mean(0).tolist())); sh=P[i].mean(0)-e; print('lid off',np.round(sh*1000,1),len(i),flush=True) if k>.9 else 0
        o.matrix_world=M.Translation(V(sh.tolist()))@A@M.Translation(p)@M.Rotation(math.radians(-42+66*k),4,'X'); o.hide_render=k<=.02

def neckskin(c,k):
    """head and neck are skin all over, without the grey seam of the vertex colours"""
    o,first,_=c.OB[k]; R=np.fromfile(f'{c.D}/{k}.rest',f4).reshape(-1,3)[first]; y=np.clip((R[:,1]-1.505)/.02,0,1)*(np.abs(R[:,0])<.115); o.data.attributes.new('head','FLOAT','POINT').data.foreach_set('value',y.astype(f4))
