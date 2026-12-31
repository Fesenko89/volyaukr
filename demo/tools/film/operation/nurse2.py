# the nurse seen close: her own thin brows, hair combed back from a real hairline, a white shirt under the suit
import bpy,math,numpy as np
from mathutils import Vector as V
f4=np.float32
def strands(h):
    n=h.n; s=np.concatenate([[0],np.cumsum(n)[:-1]]); return n,s,h.X0[s]
def face(nur):
    """in the hair of the head: the cropped scalp goes, the brows are laid anew, hair by hair"""
    h=nur.hair; H=nur.H; n,s,R=strands(h); B=np.array([0 if type(b) is int else 1 for b in h.B]); ra=h.hc.attributes['radius'].data; r=np.empty(len(ra),f4); ra.foreach_get('value',r); rn=np.random.RandomState(8); bv=H.bv
    ax=np.abs(R[:,0]); brow=(B==0)&(R[:,1]>1.699)&(R[:,1]<1.7365)&(R[:,2]>.05)&(ax<.067)&(n==6); scalp=(B==0)&~brow&(R[:,1]>1.60); kept=0
    for i in np.where(scalp)[0]: r[s[i]:s[i]+n[i]]=0
    for i in np.where(brow)[0]:
        p=R[i]; x=abs(p[0]); u=(x-.0135)/.0445; sd=np.sign(p[0]); cen=1.7122+.0062*math.sin(min(1,max(0,u*1.12))*math.pi*.62)-.0042*max(0,u-.72)/.28; th=.0034*(1-.62*max(0,u)**1.5)*min(1,max(.35,(u+.10)/.25)); e=(p[1]-cen)/th
        if not(0<u<1) or abs(e)>1 or rn.rand()>(1.0-.40*abs(e))*min(1,.35+u*2.6): r[s[i]:s[i]+6]=0; continue
        a=math.radians(58*max(0,1-u*2.3)-10-24*max(0,u-.45)/.55-e*16+rn.normal(0,6)); L=(.0072-.0026*u)*rn.uniform(.7,1.1); d=np.array([sd*math.cos(a),math.sin(a),0]); q=p.copy(); Q=[p-np.array([0,0,.0003])]
        for k in range(5):
            q=q+d*L/5; g=bv.find_nearest(V(q.tolist())); w=np.array(g[1]); w=w if w[2]>0 else -w; q=np.array(g[0])+w*(.0003+.0004*(k+1)/5); a-=math.radians(5)*1; d=np.array([sd*math.cos(a),math.sin(a),0]); Q.append(q)
        h.X0[s[i]:s[i]+6]=np.array(Q,f4); r[s[i]:s[i]+6]=.000066*np.linspace(1,.3,6); kept+=1
    ra.foreach_set('value',r); print('brow',kept,'scalp off',int(scalp.sum()),flush=True)
def lineY(z):
    """the lowest hair by how far to the front it stands: forehead, temple, the lock before the ear, over the ear, the nape"""
    return np.interp(z,[-.12,-.075,-.05,-.038,-.030,0,.006,.012,.020,.030,.042,.055,.066,.078],[1.618,1.630,1.655,1.690,1.716,1.716,1.690,1.676,1.684,1.712,1.738,1.761,1.772,1.779])
def bun(nur,col):
    H=nur.H; X=H.X; r=np.random.RandomState(5); bv=H.bv; T=np.array([(f[0],f[a],f[a+1]) for f in H.body for a in range(1,len(f)-1)]); A=X[T]; c=A.mean(1); nn=np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]); ar=np.linalg.norm(nn,axis=1); nn/=ar[:,None]+1e-12
    ok=(c[:,1]>1.60); q=np.where(ok)[0]; t=q[r.choice(len(q),110000,p=ar[q]/ar[q].sum())]; u=r.rand(len(t),2); u=np.where((u.sum(1)>1)[:,None],1-u,u); P=(A[t]*np.stack([1-u.sum(1),u[:,0],u[:,1]],1)[:,:,None]).sum(1); N1=nn[t]
    ax=np.abs(P[:,0]); ear=(ax>.0765)&(P[:,2]>-.044)&(P[:,2]<.0045)&(P[:,1]<1.722); e=P[:,1]-lineY(P[:,2])-.0012*np.sin(P[:,0]*160); dens=np.clip(e/np.where(P[:,2]>.045,.030,.018),0,1); ok=(e>0)&~ear&(r.rand(len(P))<.10+.9*dens); P,N1,e=P[ok],N1[ok],e[ok]
    if len(P)>46000: k=r.choice(len(P),46000,replace=False); P,N1,e=P[k],N1[k],e[k]
    h_=bv.ray_cast(V((0,1.768,-.4)),V((0,0,1))); B=np.array(h_[0]); C0=np.array([0,1.708,-.010]); n=18; out=[]; rad=[]
    # locks: neighbours go together, a shallow comb furrow between them
    from scipy.spatial import cKDTree; cl=P[r.choice(len(P),900,replace=False)]; lk=cKDTree(cl).query(P)[1]; lj=r.normal(0,.016,(900,3)); lh=r.rand(900)
    b=B-C0; b/=np.linalg.norm(b); uu=np.linspace(0,1,n)
    for i,(p,q) in enumerate(zip(P,N1)):
        a=p-C0; a/=np.linalg.norm(a); om=math.acos(max(-1,min(1,a@b))); sh=min(1,e[i]/.012); lay=.0010+sh*(.0016+.0042*lh[lk[i]]*.7+.0030*r.rand()); jit=lj[lk[i]]+r.normal(0,.005,3); Q=[p-q*.0005]; stray=(r.rand()<.012)*r.uniform(.002,.007)
        for w in uu[1:]:
            d=(math.sin((1-w)*om)*a+math.sin(w*om)*b)/max(1e-5,math.sin(om)) if om>.02 else b; d=d+jit*math.sin(w*3.14); d/=np.linalg.norm(d); g=bv.ray_cast(V((C0+d*.3).tolist()),V((-d).tolist())); k=(np.array(g[0]) if g[0] else C0+d*.1)
            if abs(k[0])>.074 and -.046<k[2]<.008 and k[1]<1.724: k=k*np.array([0,1,1])+np.array([np.sign(k[0])*.0745,0,0])  # behind the ear, not over its shell
            Q.append(k+d*(lay*min(1,w*5)+stray*math.sin(w*3.14)))
        out.append(np.array(Q)); rad.append((.000055+.000022*r.rand())*np.linspace(1,.7,n))
    # fine short hair at the edge of the forehead and before the ear
    q=np.where(e<.010)[0]
    for i in r.choice(q,min(len(q),1500),replace=False):
        p=P[i]; w=N1[i]; sd=np.sign(p[0]); d=np.array([sd*.5,.55 if p[2]>.04 else -.5,-.6])+r.normal(0,.25,3); d-=w*(d@w); d/=np.linalg.norm(d); L=r.uniform(.006,.016); s=np.linspace(0,1,n)[:,None]; out.append(p-w*.0004+d*L*s+w*(.0012*s+.0015*s*s)); rad.append(.000030*np.linspace(1,.3,n))
    # two loose locks at the temples, tucked away to the ear
    for sd in(1,-1):
        for i in range(0):
            z0=.040+r.normal(0,.002); y0=1.742+r.normal(0,.002); g=bv.ray_cast(V((sd*.2,y0,z0)),V((-sd,0,0))); p=np.array(g[0]); s=np.linspace(0,1,n)[:,None]; o=r.normal(0,.0012,3); E=np.array([sd*(.0835+.001*sd),1.655,.013]); M_=np.array([sd*.088,1.712,.036]); Q=(1-s)**2*p+2*s*(1-s)*(M_+o)+s*s*(E+o*2+np.array([0,r.uniform(-.012,.008),0])); out.append(Q); rad.append(.000050*np.linspace(1,.4,n))
    K=B+np.array([0,.002,-.002])
    for i in range(11000):
        R_=r.uniform(.006,.032); a0=r.rand()*6.28; w=r.uniform(1.2,2.8); s=np.linspace(0,1,n); an=a0+w*s; rr=R_+.0035*np.sin(s*5+i%7); z=.026*np.sqrt(np.clip(1-(rr/.037)**2,0,1))*(1 if i%3 else .75); tw=.004*np.sin(an*2+rr*160); out.append(np.stack([K[0]+np.cos(an)*rr*1.05,K[1]+np.sin(an)*rr,K[2]-z-tw],1)); rad.append(.000065*np.linspace(1,.7,n))
    hc=bpy.data.hair_curves.new('bun'); hc.add_curves([n]*len(out)); hc.attributes['position'].data.foreach_set('vector',np.concatenate(out).astype(f4).ravel()); hc.attributes.new('radius','FLOAT','POINT').data.foreach_set('value',np.concatenate(rad).astype(f4))
    mt=bpy.data.materials.new('hairn'); mt.use_nodes=True; b=mt.node_tree.nodes.new('ShaderNodeBsdfHairPrincipled'); b.parametrization='MELANIN'; b.inputs['Melanin'].default_value=.70; b.inputs['Melanin Redness'].default_value=.30; b.inputs['Roughness'].default_value=.32; b.inputs['Radial Roughness'].default_value=.45; b.inputs['Random Color'].default_value=.45; mt.node_tree.links.new(b.outputs[0],next(q for q in mt.node_tree.nodes if q.type=='OUTPUT_MATERIAL').inputs[0]); hc.materials.append(mt); o=bpy.data.objects.new('bun',hc); col.objects.link(o); o.parent=nur.hair.ob; nur.parts.append(o); print('bun',len(out),flush=True); return o
