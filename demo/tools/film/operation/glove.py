# glove.py : a thin nitrile glove on an anatomical hand. The hand is the MakeHuman base mesh (CC0), laid on the finger joints of the hero's skeleton, so every grip stays as it was
import sys,json,math,numpy as np
sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/rd'); import mh
FI=('thumb','index','middle','ring','pinky')
def _n(v): return v/np.linalg.norm(v,axis=-1,keepdims=True)
def hand(rest,female=False):
    """rest: name -> 4x4 of the bones of the hero (armature space). Left hand: points, quads, weights by bone, coordinates along and around the fingers"""
    S=json.load(open(mh.MH+'/rigs/default.mhskel')); W=json.load(open(mh.MH+'/rigs/default_weights.mhw'))['weights']; sx='female' if female else 'male'
    P=mh.shape({f'macrodetails/caucasian-{sx}-young':1,f'macrodetails/universal-{sx}-young-averagemuscle-averageweight':1}); J=lambda n:P[S['joints'][n]].mean(0); B=S['bones']; h=lambda b:J(B[b]['head']); t=lambda b:J(B[b]['tail'])
    V,U,F,FT,G=mh.base(); body=[f for f,g in zip(F,G) if g=='body']
    seg={}; seg['palm']=['wrist.L']+['metacarpal%d.L'%i for i in(1,2,3,4)]; seg['arm']=['lowerarm02.L','lowerarm01.L']
    for i,f in enumerate(FI,1):
        for j in(1,2,3): seg[f'{f}{j}']=[f'finger{i}-{j}.L']
    names=list(seg); w=np.zeros((len(P),len(names)))
    for c,n in enumerate(names):
        for b in seg[n]:
            if b in W: a=np.array(W[b]); w[a[:,0].astype(int),c]+=a[:,1]
    tot=w.sum(1); R=lambda n:np.array(rest[n],float); hp=lambda n:R(n)[:3,3]
    # keep the hand and a piece of the wrist
    wr=h('wrist.L'); ad=_n(wr-h('lowerarm02.L')); along=(P-wr)@ad; keep=(tot>.5)&(along>-.42); q=[f for f in body if all(keep[i] for i in f)]; idx=np.unique(np.array([i for f in q for i in f])); inv={int(a):k for k,a in enumerate(idx)}; Q=[tuple(inv[i] for i in f) for f in q]; X=P[idx]; w=w[idx]/np.maximum(tot[idx,None],1e-9)
    k0=['index','middle','ring','pinky','thumb']; src=[wr]+[h(f'finger{FI.index(f)+1}-1.L') for f in k0]; dst=[hp('Fist.L')]+[hp(f'{f}_01_l') for f in k0]
    ns=_n(np.cross(src[1]-wr,src[4]-wr)); nd=_n(np.cross(dst[1]-dst[0],dst[4]-dst[0])); sc=np.mean([np.linalg.norm(b-dst[0])/np.linalg.norm(a-wr) for a,b in zip(src[1:5],dst[1:5])]); print('hand scale',round(float(sc),4),'width',round(float(np.linalg.norm(src[1]-src[4])*sc),4),round(float(np.linalg.norm(dst[1]-dst[4])),4))
    th=.98*sc
    A=np.c_[np.array(src+[s_+ns for s_ in src]),np.ones(12)]; M_,*_=np.linalg.lstsq(A,np.array(dst+[d+nd*th for d in dst]),rcond=None); out=np.zeros_like(X); H=np.c_[X,np.ones(len(X))]; T={}
    T['palm']=H@M_
    ya=_n(hp('Fist.L')-hp('LowerArm.L')); T['arm']=hp('Fist.L')+np.outer((X-wr)@ad,ya)*sc+np.einsum('i,j->ij',(X-wr)@_n(np.cross(ns,ad)),_n(np.cross(nd,ya)))*sc+np.outer((X-wr)@_n(np.cross(ad,np.cross(ns,ad))),_n(np.cross(ya,np.cross(nd,ya))))*sc
    al=np.full((len(X),2),0.); jw=np.zeros(len(X)); fin=np.zeros(len(X))
    for f in FI:
        i=FI.index(f)+1; L0=0; nn=ns if f!='thumb' else _n(np.cross(t('finger1-3.L')-h('finger1-1.L'),src[1]-h('finger1-1.L'))); dd=nd if f!='thumb' else _n(np.cross(hp('thumb_04_leaf_l')-hp('thumb_01_l'),dst[1]-hp('thumb_01_l')))
        for j in(1,2,3):
            n=f'{f}{j}'; a,b=h(f'finger{i}-{j}.L'),t(f'finger{i}-{j}.L'); c,d=hp(f'{f}_0{j}_l'),hp(f'{f}_0{j+1}_l' if j<3 else f'{f}_04_leaf_l'); y0,y1=_n(b-a),_n(d-c); l0,l1=np.linalg.norm(b-a),np.linalg.norm(d-c); l1=max(l1,l0*sc*.86) if j==3 else l1
            x0=_n(np.cross(y0,nn)); z0=np.cross(x0,y0); x1=_n(np.cross(y1,dd)); z1=np.cross(x1,y1); D=X-a; k=sc*(1.0 if f!='thumb' else 1.02); T[n]=c+np.outer(D@y0,y1)*l1/l0+np.outer(D@x0,x1)*k+np.outer(D@z0,z1)*k
            c_=names.index(n); g=w[:,c_]; m=g>.45; al[m,0]=L0+(D[m]@y0)*l1/l0; al[m,1]=np.arctan2(D[m]@x0,D[m]@z0); fin=np.maximum(fin,g); L0+=l1
    for c,n in enumerate(names): out+=w[:,c:c+1]*T[n]
    return out,Q,w,names,al,fin
def sub(P,Q,data,n=1):
    """Catmull-Clark without Blender, so that the folds may be laid on fine points; data goes along linearly"""
    for _ in range(n):
        Fq=np.array([f if len(f)==4 else (*f,f[-1]) for f in Q]); N=len(P); fc=P[Fq].mean(1); fd=[d[Fq].mean(1) for d in data]; E={}; ef=[]
        for i,f in enumerate(Fq):
            for a,b in zip(f,np.roll(f,-1)):
                if a==b: continue
                k=(min(a,b),max(a,b)); E.setdefault(k,[]).append(i)
        K=list(E); ei={k:i for i,k in enumerate(K)}; ea=np.array(K); mid=P[ea].mean(1); bd=np.array([len(E[k])<2 for k in K]); ep=mid.copy()
        f2=np.array([E[k] if len(E[k])>1 else [E[k][0]]*2 for k in K])[:,:2]; ep[~bd]=(mid[~bd]*2+fc[f2[~bd]].sum(1))/4; ed=[d[ea].mean(1) for d in data]
        val=np.zeros(N); sm=np.zeros((N,3)); np.add.at(val,ea.ravel(),1); np.add.at(sm,ea[:,0],mid); np.add.at(sm,ea[:,1],mid); fv=np.zeros(N); fs=np.zeros((N,3)); np.add.at(fv,Fq.ravel(),1); np.add.at(fs,Fq.ravel(),np.repeat(fc,4,0)); vp=(fs/np.maximum(fv,1)[:,None]+2*sm/np.maximum(val,1)[:,None]+(val-3)[:,None]*P)/np.maximum(val,1)[:,None]
        bv=np.zeros(N,bool); bv[ea[bd].ravel()]=True; bs=np.zeros((N,3)); np.add.at(bs,ea[bd][:,0],mid[bd]); np.add.at(bs,ea[bd][:,1],mid[bd]); vp[bv]=P[bv]*.5+bs[bv]*.25
        Q=[]; 
        for i,f in enumerate(Fq):
            f_=[x for q,x in enumerate(f) if x!=f[q-1]]; n_=len(f_)
            for q in range(n_): a,b,c=f_[q],f_[(q+1)%n_],f_[q-1]; Q.append((a,N+ei[(min(a,b),max(a,b))],N+len(K)+i,N+ei[(min(a,c),max(a,c))]))
        P=np.r_[vp,ep,fc]; data=[np.r_[d,e,f_] for d,e,f_ in zip(data,ed,fd)]
    return P,Q,data
def normals(P,Q):
    q=np.array(Q); n=np.cross(P[q[:,2]]-P[q[:,0]],P[q[:,3]]-P[q[:,1]]); N=np.zeros_like(P); [np.add.at(N,q[:,k],n) for k in range(4)]; return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def loop(Q):
    """the open edge at the wrist, in order"""
    c={}; 
    for f in Q:
        for a,b in zip(f,(*f[1:],f[0])): c[(a,b)]=c.get((a,b),0)+1
    nx={a:b for (a,b) in c if (b,a) not in c}; s=max(nx,key=lambda a:0*a+1); r=[s]
    while nx[r[-1]]!=s: r.append(nx[r[-1]])
    return r
def build(bpy,rest,seed=0,female=False,fine=2):
    from mathutils import noise as NZ, Vector as V
    P,Q,w,names,al,fin=hand(rest,female); Q=[tuple(f) for f in Q]; R=loop(Q); wr=np.array(rest['Fist.L'])[:3,3]; ax=_n(wr-np.array(rest['LowerArm.L'])[:3,3]); C=P[R]; ce=C.mean(0); n=len(R); cu=np.zeros(len(P))
    # the cuff goes up over the sleeve; its edge is rolled into a bead
    rg=[(.012,.0030,.12),(.024,.0055,.35),(.037,.0072,.62),(.049,.0080,.85),(.056,.0080,1.),(.0575,.0092,1.),(.0560,.0102,1.),(.0545,.0092,1.)]; prev=R; add=[]; aw=[]; ac=[]
    for d,o,cc in rg:
        r=C-ce; r=r-np.outer(r@ax,ax); rr=np.linalg.norm(r,axis=1); u=_n(r); m=rr.mean(); r2=u*((rr*(1-cc*.7)+m*1.03*cc*.7)+o)[:,None]; add.append(ce-ax*d+r2); s=len(P)+len(add)*n-n; cur=list(range(s,s+n)); Q+=[(prev[(k+1)%n],prev[k],cur[k],cur[(k+1)%n]) for k in range(n)]; prev=cur; aw.append(np.tile(w[R].mean(0),(n,1))*0+np.eye(len(names))[names.index('arm')]); ac+=[cc]*n
    # the turn of the faces must be the same as on the hand
    f=Q[-1]; P=np.r_[P,np.concatenate(add)]; w=np.r_[w,np.concatenate(aw)]; al=np.r_[al,np.zeros((len(ac),2))]; fin=np.r_[fin,np.zeros(len(ac))]; cu=np.r_[cu,ac]
    # the fingers stand a little in the glove: slack at the tips
    P,Q,(w,al,fin,cu)=sub(P,Q,[w,al,fin[:,None],cu[:,None]],fine); fin=fin[:,0]; cu=cu[:,0]; N=normals(P,Q); 
    if ((P-P.mean(0))*N).sum()<0: Q=[f[::-1] for f in Q]; N=-N
    d=np.zeros(len(P)); st=np.zeros(len(P)); tip=np.zeros(len(P)); JN={}
    for f in FI: p=[np.array(rest[f'{f}_0{j}_l'])[:3,3] for j in(1,2,3)]+[np.array(rest[f'{f}_04_leaf_l'])[:3,3]]; JN[f]=p
    who=np.array([max(range(5),key=lambda k:sum(w[i,names.index(f'{FI[k]}{j}')] for j in(1,2,3))) for i in range(len(P))])
    def rid(x,y,z): return 1-min(1,abs(NZ.noise(V((x,y,z))))*2.6)
    for i,p in enumerate(P):
        x=float((p-wr)@ax); r=p-wr-ax*x; ph=math.atan2(r[1],r[2]); q=0.
        if fin[i]>.02:
            f=FI[who[i]]; js=JN[f]; k=1e9
            for j in(0,1,2): k=min(k,abs(float((p-js[j])@_n(js[j+1]-js[j]))))
            tp=float((p-js[3])@_n(js[3]-js[2])); tip[i]=max(0,min(1,(tp+.030)/.028)); pal=1 if (N[i][2]<.1) else 0; g=math.exp(-(k/.0075)**2); st[i]=g*(1-pal)*fin[i]; u=al[i,0]; a=al[i,1]
            q+=fin[i]*((.00062*g*(1.25 if pal else .55)+.00016)*(rid(u*230,math.sin(a)*1.3,seed+who[i]*7+math.cos(a)*1.2)-.45)+.00055*tip[i]*NZ.noise(V((p[0]*160,p[1]*160,p[2]*160+seed)))+.00035*NZ.noise(V((u*60,a*1.2,seed+who[i])))) + (tip[i]**3)*.0009
        pm=(1-fin[i])*(1-min(1,cu[i]*4))
        if pm>0: # tension from the thumb across the palm and over the back
            s_=p[0]*.75+p[1]*.65; c_=-p[0]*.65+p[1]*.75; q+=pm*(.00075*(rid(s_*75,c_*16,seed+(3 if N[i][2]<0 else 9))-.5)+.0004*NZ.noise(V((p[0]*70,p[1]*70,seed+p[2]*50))))
        wv=math.exp(-((x+.004)/.020)**2)*(1-fin[i])
        q+=wv*.0021*(rid(x*85+.5*math.sin(ph*2+seed),math.sin(ph)*1.1,seed+math.cos(ph)*1.1)-.45)
        if cu[i]>0 or x<-.02: e=min(1,max(cu[i],(-x-.02)/.03)); q+=e*(.0024*NZ.noise(V((x*34+seed,math.sin(ph)*1.5,math.cos(ph)*1.5)))+.0017*(rid(x*22+math.sin(ph*3+seed)*.35,math.sin(ph)*2.1,seed+5+math.cos(ph)*2.1)-.5))
        d[i]=q
    P=P+N*(d*2.3+.0005)[:,None]
    e=np.clip((cu-.5)/.5,0,1); ph=np.arctan2(P[:,1]-wr[1],P[:,2]-wr[2]); P-=np.outer(e*(.0035*np.sin(ph*2+seed)+.0018*np.sin(ph*5+seed*2)),ax)
    G={}; mp={'palm':'Fist.L','arm':'LowerArm.L'}
    for c,nm in enumerate(names): G[mp.get(nm,f'{nm[:-1]}_0{nm[-1]}_l')]=w[:,c]
    # the bend of the wrist is spread over two centimetres
    x=(P-wr)@ax; t=np.clip((x+.026)/.036,0,1); t=t*t*(3-2*t); s=G['Fist.L']+G['LowerArm.L']; G['Fist.L'],G['LowerArm.L']=s*t,s*(1-t); return P,Q,G,st,tip,cu
def attach(bpy,med,mat,seed=0,female=False):
    rest={k:np.array(m) for k,m in med.rest.items()}; P,Q,G,st,tip,cu=build(bpy,rest,seed,female); R=[]
    for sd in 'LR':
        p=P*(1 if sd=='L' else [-1,1,1]); me=bpy.data.meshes.new('glove'); me.from_pydata(p.tolist(),[],[f if sd=='L' else f[::-1] for f in Q]); me.materials.append(mat); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); a=me.color_attributes.new('gl','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.stack([st,tip,cu,np.ones(len(P))],1).astype(np.float32).ravel()); rf=me.attributes.new('ref','FLOAT_VECTOR','POINT'); rf.data.foreach_set('vector',p.astype(np.float32).ravel()); o=bpy.data.objects.new('glove'+sd,me); bpy.context.scene.collection.objects.link(o)
        for n,w in G.items():
            g=o.vertex_groups.new(name=n if sd=='L' else n.replace('.L','.R').replace('_l','_r')); lv=np.round(w,3)
            for v in np.unique(lv[lv>0]): g.add(np.where(lv==v)[0].tolist(),float(v),'REPLACE')
        m=o.modifiers.new('a','ARMATURE'); m.object=med.arm; o.parent=med.arm; so=o.modifiers.new('t','SOLIDIFY'); so.thickness=.0004; so.offset=-1; R.append(o)
    return R
def material(g,name='nitrile',col=(.032,.066,.215),blood=0.):
    N=g['N']; n=N(name); vc=n.add('ShaderNodeVertexColor',layer_name='gl'); s=n.add('ShaderNodeSeparateColor'); n.k(vc.outputs[0],s.inputs[0]); thin=n.mixc(col,(.085,.135,.32),n.ramp(s.outputs[0],[(.05,0),(1,.75)])); c=n.mixc(thin,[x*.62 for x in col],n.ramp(n.noise(26,4,.55),[(.38,.55),(.72,0)]))
    if blood>0:
        mu=n.add('ShaderNodeMath',operation='MULTIPLY_ADD'); n.k(n.noise(95,5,.6),mu.inputs[0]); mu.inputs[1].default_value=1.5; mu.inputs[2].default_value=-1.05+blood*.5; ad=n.add('ShaderNodeMath',operation='ADD'); n.k(mu.outputs[0],ad.inputs[0]); tm=n.add('ShaderNodeMath',operation='MULTIPLY'); tm.inputs[1].default_value=.62; n.k(s.outputs[1],tm.inputs[0]); n.k(tm.outputs[0],ad.inputs[1]); f=n.ramp(ad.outputs[0],[(.46,0),(.60,.62),(.95,.95)]); c=n.mixc(c,(.085,.004,.004),f)
    n.k(c,n.b.inputs['Base Color']); g['setp'](n.b,Subsurface_Weight=.10,Subsurface_Scale=.003,Specular_IOR_Level=.5,Coat_Weight=.0); n.k(n.ramp(n.noise(120,4,.6),[(.28,.34),(.75,.54)]),n.b.inputs['Roughness']); nr=n.bump(n.noise(330,3,.6),.35,.00035); nr=n.bump(n.noise(1500,2,.5),.22,.00008,nr); n.k(nr,n.b.inputs['Normal']); import gown; gown.refpos(n.m); return n.m
