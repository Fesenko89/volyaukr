# visage.py : the new head of Олесь (rd/head.py) on the bare man of the operation; its neck runs out into his own skin. exec'd by op.py
import head as HD
from mathutils.interpolate import poly_3d_calc
class Visage:
    def __init__(s):
        f4=np.float32; me=BODY.data; rest=np.fromfile(FILM+'/rd/g4/m35.rest',f4).reshape(-1,3); first=np.asarray(g['OB']['m7'][1]); inv={int(q):i for i,q in enumerate(first)}; prs=[(i,inv[i-553]) for i in range(3808,4002) if i-553 in inv]; A=rest[[p[0] for p in prs]].astype(float)
        def fit(P): B_=P[[p[1] for p in prs]]; ca,cb=A.mean(0),B_.mean(0); U,_s,Vt=np.linalg.svd((A-ca).T@(B_-cb)); d=np.sign(np.linalg.det(Vt.T@U.T)); k=math.sqrt(((B_-cb)**2).sum()/((A-ca)**2).sum()); H=Vt.T@np.diag([1,1,d])@U.T*k; return H,cb-H@ca,k
        P=np.array([v.co for v in me.vertices]); H0,o0,k0=fit(BODY0); H1,o1,k1=fit(P); R=(BODY0-o0)@H0/k0**2; s.C=np.array([[1,0,0],[0,0,1],[0,-1,0.]]); s.H1,s.o1=H1,o1
        s.H=H=HD.Head('Олесь',col.objects.link,float(os.environ.get('LOW','5.05')),1.75); X=H.X; print('new head',X.min(0).round(3),X.max(0).round(3),'scale',round(k1,3),flush=True)
        # where the neck of the new head lies on the old body: triangle, weights, height over it
        T=np.array([tuple(p.vertices) for p in me.polygons]); ct=R[T].mean(1); s.w=np.clip((X[:,1]-1.500)/.085,0,1); s.w=(s.w*s.w*(3-2*s.w))[:,None]; low=X[:,1]<1.60; tr=BVHTree.FromPolygons(R.tolist(),T.tolist()); L=np.zeros_like(X); s.at=[]; bnP=np.array([v.normal for v in me.vertices]); fade=np.ones(len(X))
        sb=[q for q in BODY.modifiers if q.type=='SUBSURF']; lv=[q.levels for q in sb]; [setattr(q,'levels',2) for q in sb]; bpy.context.view_layer.update(); ev=BODY.evaluated_get(bpy.context.evaluated_depsgraph_get()); em=ev.to_mesh(); t2=BVHTree.FromPolygons([v.co.copy() for v in em.vertices],[tuple(p.vertices) for p in em.polygons]); ev.to_mesh_clear(); [setattr(q,'levels',l) for q,l in zip(sb,lv)]
        for i in np.where(low)[0]:
            c,n_,f,d=tr.find_nearest(V(X[i])); t=T[f]; q=poly_3d_calc([V(R[a]) for a in t],c); up=(V(X[i])-c).dot(n_); s.at.append((i,t,q)); y=X[i,1]; b=max(0,min(1,(y-1.490)/.075)); s.w[i]=min(s.w[i],1); p=sum(P[a]*u for a,u in zip(t,q)); nn=sum(bnP[a]*u for a,u in zip(t,q)); nn=nn/np.linalg.norm(nn); h=t2.ray_cast(V(p+nn*.030),V(-nn),.06); p=np.array(h[0]) if h[0] is not None else p; L[i]=p+nn*(max(-.01,min(.012,up))*k1*b*b+.0032); fade[i]=max(0,min(1,(y-1.455)/.060))
        H.dirt=.07; s.L=L; m_=H.me; ec={}
        for f in H.body:
            for a,b in zip(f,f[1:]+f[:1]): ec[(min(a,b),max(a,b))]=ec.get((min(a,b),max(a,b)),0)+1
        bd=np.array(sorted({v for e,c in ec.items() if c==1 for v in e if X[v,1]<1.56})); from scipy.spatial import cKDTree; dd=cKDTree(X[bd]).query(X)[0]; q=np.clip((dd-.006)/.050,0,1); fade=np.minimum(fade*0+1,q*q*(3-2*q)); print('edge',len(bd),flush=True)
        # under the solid part of the new neck the old skin draws in, so that the two never cross
        lo=np.where(low&(fade>.02))[0]; ds,js=cKDTree(L[lo]).query(P,k=4); wt=1/(ds+1e-4); wt/=wt.sum(1)[:,None]; fk=(fade[lo][js]*wt).sum(1); q=np.clip((fk-.80)/.20,0,1)*np.clip((.022-ds[:,0])/.012,0,1); q=q*q*(3-2*q)*.0060; s.sink=(q[:,None]*bnP); print('sunk',int((q>.001).sum()),round(float(q.max()),4),flush=True)
        a=m_.attributes.new('fade','FLOAT','POINT'); a.data.foreach_set('value',fade.astype(f4)); N_,sp=g['N'],g['setp']; tm,to=HD.teeth(N_,sp); sk1=HD.skin(N_,H,sp); [m_.materials.append(q) for q in(sk1.m,sk1.m,tm,to)]; HD.eyes(N_,H,sp,col.objects.link)
        t=sk1.t; at=t.nodes.new('ShaderNodeAttribute'); at.attribute_name='fade'; t.links.new(at.outputs['Fac'],sk1.b.inputs['Alpha'])
        up=np.array([0,0,1.])@H1; up/=np.linalg.norm(up); hd_=X[X[:,1]>1.62]; lo_=hd_[np.argmin(hd_@up)]-up*.001; print('hair falls',(-up).round(2),flush=True); 
        def under(Q):
            W_=Q@H1.T+o1; a=(W_[:,0])/.30; b=(W_[:,1]+.70)/.21; e=np.clip(1-np.abs(a)**3.2,0,1)*np.clip(1-np.abs(b)**3.2,0,1); z=BZ+.088*e**.42*(1-.30*np.exp(-(a/.45)**2-((b-.05)/.6)**2))+.003; return (z-W_[:,2])/k1
        if SH.startswith('ep'): HD.TRESS=True; HD.PILLOW=under; HD.PUP=up; q=X@H1.T+o1; print('head in the world',q[X[:,1]>1.62].min(0).round(3),q.max(0).round(3),flush=True)
        s.hair=HD.Hair(H,col.objects.link,helmet=False,grav=-up,floor=(lo_,up)); z=R[T]; bad=(z[:,:,1].min(1)>1.512)&(np.abs(z[:,:,0]).max(1)<.115); k=np.clip((R[:,1]-1.500)/.06,0,1)*(np.abs(R[:,0])<.125); c0=np.stack([0*k,R[:,1]*0+1.665,np.interp(R[:,1],[1.50,1.60,1.68],[-.012,0,.004])],1); c0[:,1]=np.maximum(R[:,1].clip(None,1.60),1.0); R2=R+(c0-R)*(k*np.interp(R[:,1],[1.50,1.58,1.64],[.16,.22,.42]))[:,None]; P2=P-s.sink+(R2-R)@H1.T; me.vertices.foreach_set('co',P2.astype(f4).ravel()); me.update(); print('old face hidden',int(bad.sum()),flush=True); [setattr(h,'hide_render',True) for h in HAIR]
        Hb=H1@s.C; s.mw=M(Hb.tolist()).to_4x4(); s.mw.translation=V(o1.tolist()); s.Hb=np.linalg.inv(Hb); [setattr(o,'matrix_world',s.mw) for o in(H.ob,s.hair.ob) if o.parent is None]
        s.set(shutL=1,shutR=1,part=.06,open=.012)
    def set(s,yaw=0,pitch=0,**e):
        H=s.H; Y=H.pose(**e); Q0=H.bl(Y); L=(s.L-s.o1)@s.Hb.T; Q2=Q0*s.w+L*(1-s.w); H.me.vertices.foreach_set('co',Q2.astype(np.float32).ravel()); H.me.update(); ex=Q2-Q0; s.hair.set(e,np.stack([ex[:,0],ex[:,2],-ex[:,1]],1)); HD.gaze(H,yaw,pitch)
VIS=None
def hairdo():
    global VIS
    if SH!='turn' and os.environ.get('NOGOWN'): return
    sys.path.insert(0,FILM+'/rd'); VIS=Visage()
