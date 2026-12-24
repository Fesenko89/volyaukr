# single hairs that grow from the skin of the face, in the resting pose; the head carries them
import bpy,math,os,numpy as np
from mathutils import Vector as V
f4=np.float32
from mathutils.bvhtree import BVHTree
def hairs(c,k,who):
    o,first,_=c.OB[k]; R=np.fromfile(f'{c.D}/{k}.rest',f4).reshape(-1,3)[first]; me=o.data; T=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',T); T=T.reshape(-1,3); a=np.empty(len(me.loops)*4,f4); me.color_attributes['Col'].data.foreach_get('color',a); col=a.reshape(-1,3,4)[:,:,:3]
    cz=R[T].mean(1); head=(cz[:,1]>1.47)&(np.abs(cz[:,0])<.12)
    # which pieces are plates of hair: brows, beard — small loose parts that are not eyes
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    e=np.concatenate([T[:,:2],T[:,1:]]); N,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(R),)*2),False); ft=l[T[:,0]]; hide=np.zeros(len(T),bool); skin=np.zeros(len(T),bool); brow=[]
    for q in range(N):
        i=np.where(l==q)[0]
        if len(i)<8: continue
        lo,hi=R[i].min(0),R[i].max(0); f=ft==q
        if lo[1]>1.69 and hi[1]<1.735 and np.ptp(R[i][:,0])<.07 and col[f].min()<.9 and hi[1]-lo[1]>.013: hide|=f; brow.append(R[i])
        if lo[1]>1.69 and hi[1]<1.712 and np.ptp(R[i][:,0])<.05 and col[f].min()<.9: hide|=f
        if 1.45<lo[1]<1.6 and hi[1]<1.70 and lo[0]>-.1 and hi[0]<.1 and hi[2]>.09 and len(i)<400: hide|=f
        if lo[1]<1.50 and hi[1]>1.75 and hi[0]<.12: skin|=f
    hv=np.zeros(len(R),f4); hv[np.unique(T[skin])]=1; me.attributes.new('head','FLOAT','POINT').data.foreach_set('value',hv); print(who,'plates',hide.sum(),'skin',skin.sum(),flush=True); mi=np.empty(len(T),np.int32); me.polygons.foreach_get('material_index',mi); tr=c.N('none'); t=tr.add('ShaderNodeBsdfTransparent'); tr.k(t.outputs[0],next(x for x in tr.n if x.type=='OUTPUT_MATERIAL').inputs[0]); me.materials.append(tr.m); mi[hide]=len(me.materials)-1; me.polygons.foreach_set('material_index',mi); me.update()
    return grow(R,T[skin],brow,who,c.W.col.objects.link)
def grow(R,S,brow,who,link,crop=0):
    bv=BVHTree.FromPolygons([V(v) for v in R.tolist()],[tuple(x) for x in S.tolist()]); r=np.random.RandomState(7); P=[];RD_=[]
    def root(x,y): h=bv.ray_cast(V((x,y,.4)),V((0,0,-1))); return (h[0],h[1] if h[1].z>0 else -h[1]) if h[0] else (None,None)
    def strand(x,y,d,L,cu,lift,rad,n=7,off=0.):
        p,nn=root(x,y)
        if p is None or p.z<.0: return
        Q=[p+nn*(off-.0008)]; dd=(V(d).normalized()+nn*lift).normalized()
        for i in range(n-1):
            dd=(dd+V(cu)/n+V(r.normal(0,.05,3).tolist())).normalized(); q=Q[-1]+dd*L/(n-1); g=bv.find_nearest(q)
            if g[0]: w=g[1] if g[1].z>-.2 else -g[1]; s_=(q-g[0]).dot(w); q=q+w*max(0,off+.0007+.0014*i/n-s_)
            Q.append(q)
        P.append(np.array([list(q) for q in Q],f4)); RD_.append(rad*np.linspace(1,.25,n))
    for B_ in brow:
        sd=np.sign(B_[:,0].mean()); x0,x1=np.abs(B_[:,0]).min(),np.abs(B_[:,0]).max()
        for i in range(1500):
            u=r.rand()**.9; x=x0+.003+(x1-x0-.005)*u; cen=1.7104+.0034*math.sin(min(1,u*1.25)*math.pi*.62)-.0045*max(0,u-.72)/.28; th=.0060*(1-.62*u**2)*(.75 if u<.06 else 1); y=cen+max(-.75,min(.8,r.normal(0,.42)))*th; strand(sd*x,y,(sd*(.35+.65*u),(.85-1.25*u)-(y-cen)*90,0),(.0085-.002*u)*r.uniform(.7,1.15),(sd*.35,-.25,0),.22,.00008,5,.0038)
    ms=dict(Олесь=(3000,.0135),Старший=(2700,.012))[who]
    for i in range(ms[0]):
        # tufts: hairs of one tuft lean together, so light falls between them
        u=r.rand()**1.1; tf=int(u*13); tr_=np.random.RandomState(tf+50*int(r.rand()<.5)); sg=1 if tr_.rand()<2 and r.rand()<.5 else -1; j1,j2,j3=tr_.normal(0,.13),tr_.uniform(.72,1.22),tr_.uniform(0,.28)
        x=sg*(.0016+.0300*u); y=1.6412-.0070*u*u-.0105*r.rand()**.8*(1.05-.5*u)+r.normal(0,.0007); strand(x,y,(sg*(.20+.62*math.sin(u*2.3)+j1)+r.normal(0,.13),-1+r.normal(0,.12),.10),ms[1]*r.uniform(.45,1.15)*j2*(.62+.85*u*u),(sg*(.12+r.normal(0,.25)),-.85*u,-.20),.34+j3+.22*r.rand(),.000075,7,.0008+.0022*r.rand())
    if who=='Старший':
        for i in range(12000):
            a=r.uniform(-1,1); x=a*.078; y=1.545+.078*r.rand()+.05*max(0,abs(a)-.55); 
            if abs(x)<.029 and y>1.612-.9*max(0,.026-abs(x))*0+r.normal(0,.003)-.25*max(0,abs(x)-.020)*0 and abs(x)<.0265+r.normal(0,.0035): continue
            if y>1.625+.10*(abs(a)-.35): continue
            strand(x,y,(a*.35,-1,.35),r.uniform(.010,.021)*(1-.35*abs(a)),(-a*.3,-.2,.15),.30,.00009,6,.0010)
    else: # three days without a razor
        for i in range(9000):
            a=r.uniform(-1,1); x=a*.080; y=r.uniform(1.535,1.640)+.045*max(0,abs(a)-.6); 
            if abs(x)<.027 and y>1.6115 and y<1.633: continue
            if y>1.622+.085*(abs(a)-.30): continue
            strand(x,y,(a*.2,-1,.2),r.uniform(.0010,.0024),(0,0,0),.55,.00005,3,.0018)
    if crop: # the whole head: long on top and swept back, the sides cut short
        c0=np.array([0,1.700,-.012])
        def cast_(p,d): h=bv.ray_cast(V(p.tolist()),V(d.tolist())); return h
        for i in range(crop):
            d=r.normal(0,1,3); d[1]=abs(d[1])*.9+(.0 if r.rand()<.5 else -.55*r.rand()); d/=np.linalg.norm(d); h=bv.ray_cast(V((c0+d*.4).tolist()),V((-d).tolist()))
            if not h[0]: continue
            p,nn=h[0],h[1]; nn=nn if nn.dot(V(d.tolist()))>0 else -nn; x,y,z=p; ax=abs(x); ed=r.normal(0,.0022)
            line=1.767+.004*math.cos(x*60)+ed if z>.045 else 1.767-.075*min(1,(.045-z)/.030)+ed if z>.012 else 1.692+ed if z>-.040 else 1.692-min(.075,(-.040-z)*1.6)+ed
            if y<line or (ax>.072 and -.045<z<.012 and y<1.722): continue
            top=max(0,min(1,(y-1.752)/.018)); L=(.0042+.0018*r.rand())*(1-top)+(.020+.016*r.rand())*top; dd=V((x*2.2*top+math.copysign(.15,x)*(1-top),-.55*(1-top)+.25*top,-1.0+.35*(z<-.05)))
            dd=(dd-nn*dd.dot(nn)); dd=(dd.normalized()+nn*(.42*top+.55*(1-top))).normalized(); Q=[p-nn*.0005]; n=7 if top>.3 else 4
            for j in range(n-1):
                dd=(dd+V((0,-.55*top/n,-.10/n))+V(r.normal(0,.055,3).tolist())).normalized(); q=Q[-1]+dd*L/(n-1); g=bv.find_nearest(q)
                if g[0]: w=g[1] if g[1].dot(q-V(c0.tolist()))>0 else -g[1]; s_=(q-g[0]).dot(w); q=q+w*max(0,.0008+.0050*top*j/n*r.rand()-s_)
                Q.append(q)
            P.append(np.array([list(q) for q in Q],f4)); RD_.append(.000095*np.linspace(1,.35,n))
    if os.environ.get('DBGH'): b=[p for p in P[:1240]]; print('brow',np.array([p[0] for p in b]).min(0),np.array([p[0] for p in b]).max(0),'sd root,tip',np.mean([ (V(p[-1].tolist())-bv.find_nearest(V(p[-1].tolist()))[0]).dot(bv.find_nearest(V(p[-1].tolist()))[1]) for p in b[:200]]),[bv.find_nearest(V(p[-1].tolist()))[1][2] for p in b[:5]],b[3])
    n=[len(p) for p in P]; hc=bpy.data.hair_curves.new('hair_'+who); hc.add_curves(n); X=np.concatenate(P); hc.attributes['position'].data.foreach_set('vector',X.ravel()); ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',np.concatenate(RD_).astype(f4)); h=bpy.data.materials.new('hr'+who); h.use_nodes=True; t=h.node_tree; hb=t.nodes.new('ShaderNodeBsdfHairPrincipled'); hb.parametrization='MELANIN'; hb.inputs['Melanin'].default_value=.76 if who=='Олесь' else .55; hb.inputs['Melanin Redness'].default_value=.38 if who=='Олесь' else .3; hb.inputs['Roughness'].default_value=.35; hb.inputs['Random Color'].default_value=.35 if who=='Олесь' else .8; t.links.new(hb.outputs[0],next(q for q in t.nodes if q.type=='OUTPUT_MATERIAL').inputs[0]); hc.materials.append(h); ob=bpy.data.objects.new('hair_'+who,hc); link(ob); print(who,'hairs',len(P),flush=True); return ob
