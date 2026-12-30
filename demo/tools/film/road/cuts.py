# the cuts. Blender coordinates: x, -z, up. The road runs along z; the bank and the belt are at +x
def carp(t): return pivot(pose(t))
def G(x,z,h=0): return (x,-z,float(w.h(np.array(float(x)),np.array(float(z))))+h)
def sway(who,t,q=None):
    """he sits upright, rides the road a little; q: seconds since the brake. Thrown forward, then a hand's breadth back"""
    i={'Олесь':0,'Старший':1,'Боєць':2}.get(who.split('#')[0],3)
    if i==3: # belted into the cab: only the head and chest nod when he brakes
        q=-1 if q is None else q; return .10*ss(0,.28,q)*(1-.7*ss(.5,1.3,q)),0.
    sd=(-1,1,1)[i]; a=.012*nz(t,31+i,.9)+.006*nz(t,41+i,1.8); b=sd*(.27,.24,.30)[i]+.012*nz(t,51+i,.8)
    if q is not None:
        q-=.05*i; k=ss(0,.30,q)*(1-.62*ss(.55,1.5,q)); a+=(.24,.20,.27)[i]*k; b-=sd*.13*ss(.02,.34,q)*(1-.35*ss(1.2,2.2,q))
    return a,b
# 1. the pickup comes out of the grey morning, right past the lens
CUTS['pass']=dict(kitted=True,sway=sway,g=0,d=3.0,zr=(-44,58),ride=True,hand=.006,stop=7,time=lambda t:t+.55,grass=75000,cam=lambda t:((3.9,-(-3.2),.78),tuple(V((lerp(1.2,1.0,t/3),carp(t).y-1.2*(1-t/3)*0,1.05)) ),lerp(34,46,ss(1.0,2.6,t)),tuple(carp(t)+V((0,-2.2,.9)))))
# 2. in the bed, among them
CUTS['bed']=dict(sway=sway,kitted=True,g=0,d=1.8,zr=(-44,70),ride=True,hand=.009,stop=4,time=lambda t:t+3.0,cam=lambda t:(tuple(carp(t)+V((-.75,2.75,1.80))),tuple(carp(t)+V((.05,.6,1.55))),58,tuple(carp(t)+V((-.3,1.5,1.6)))))
def brk(t): # he sees it and stands on the brake
    a=4.75+t; q=max(0,t-.62); return min(a,4.75+.62+ (1-math.exp(-q/.62))*.72)
def dive(t): q=t-.70; return 0 if q<0 else -math.radians(3.0)*(math.exp(-q/1.0)*min(1,q/.14))*(1 if q<1.25 else max(0,1-(q-1.25)*2.5))+(math.radians(1.1)*math.exp(-(q-1.3)/.25)*math.sin((q-1.3)*13) if q>1.3 else 0)
# 3. the shell
CUTS['hit']=dict(kitted=True,g=0,d=3.8,zr=(-10,82),ride=True,hand=.012,stop=8,time=brk,pitch=dive,sway=lambda who,t:sway(who,t,t-.62),grass=75000,blasts=[B(-2.2,52,1.0,.35,'a',.4)],cam=lambda t:(tuple(carp(t)+V((1.45,lerp(6.6,5.6,ss(.7,1.8,t)),2.05))),tuple(carp(t)+V((-.9,-10,lerp(1.6,3.3,ss(.35,1.1,t))))),60,tuple(carp(t)+V((0,-2,1.6)))))
# 4. he goes over the bank; the second one lands behind the car
def ol(g=1):
    k=next(q for q in m if 'Олесь' in m[q]['who'] and 'person' in m[q]['name']); return k
def ctr(t):
    P=vertsat(ol(),pose(t)); return V(P.mean(0).tolist()) if P is not None else V((3,-11,.8))
def thrown(who,t):
    # the second shell throws him forward, off his feet
    q=t-1.60
    if 'Олесь' not in who or q<=0: return None
    P=vertsat(ol(),pose(t)); p=P[P[:,2]<np.percentile(P[:,2],4)].mean(0); return (tuple(p.tolist()),(0,1,0),1.25*(1-math.cos(min(1,q/.62)*math.pi/2)),(1.5*q,0,max(-.25,1.5*q-3.6*q*q)))
def dry(b): b.dry=True; return b
def low(t):
    # the lens follows the man, not every bounce of his body
    P=[ctr(max(0,t+q)) for q in(-.10,-.05,0,.05,.10)]; return sum(P,V((0,0,0)))/5
CUTS['roll']=dict(act=38.,time=lambda t:t+.5,lift=True,g=1,d=3.3,zr=(-20,60),hand=.024,stop=5.6,grass=70000,crater=[(-2.2,52,1.5)],blasts=[B(-3.6,3.5,.95,.12,'b',1.1),B(3.9,12.0,.62,1.04,'a',.7),dry(B(10.8,12.0,.13,1.90,'b',2.1))],cam=lambda t:(tuple(G(lerp(10.6,11.6,t/3.2),lerp(17.4,16.2,t/3.2),lerp(1.2,.75,t/3.2))),tuple(low(t).lerp(V((2.2,-9,1.7)),lerp(.60,0,ss(.1,.95,t)))+V((.35*ss(.9,1.4,t),0,.12))),lerp(54,46,ss(1.2,2.8,t)),tuple(ctr(t))))
# 5. the run to the belt
SIDE=json.loads(os.environ.get('SIDE','{"Боєць#2":1.35}'))
def apart(who,t):
    # in the game two of them run one behind the other: from here that is a man with two heads. One keeps to the side of the belt
    if who not in SIDE: return None
    k=okey(who); P=vertsat(k,pose(t)); 
    if P is None: return None
    x,y=float(P[:,0].mean()),float(P[:,1].mean()); d=SIDE[who]; h=lambda a: float(np.mean([w.h(np.array([a]),np.array([-y+q]))[0] for q in(-.3,0,.3)])); return ((x,y,0),(1,0,0),0.,(d,0,h(x+d)-h(x)))
CUTS['run']=dict(bow=apart,lift=True,grass=80000,g=2,d=5.2,zr=(-6,78),xr=(-12,34),hand=.045,stop=5.6,crater=[(-3.4,23,1.5),(1,21,1.3)],blasts=[B(-3.4,23,1.0,-4,'b',1.1),B(2.2,23.5,.85,1.04,'a',2.2),B(4.5,37,.95,3.2,'b',3.9)],cam=lambda t:(tuple(ctr(t)+V((1.45+.25*nz(t,21,.6),lerp(3.1,2.5,t/5.2),.50+.10*nz(t,22,2.2)))),tuple(ctr(t)+V((-.5,-3.2,.28))),58,tuple(ctr(t))))
# 6. in the belt
def okey(who): return next(q for q in m if who in m[q]['who'] and 'person' in m[q]['name'])
_kb={}
def headM(k,P):
    """turn and place of the head: rest -> now"""
    if k not in _kb: ey_=None; R=np.fromfile(f'{c.D}/{k}.rest',f4).reshape(-1,3)[c.OB[k][1]]; R=np.stack([R[:,0],-R[:,2],R[:,1]],1); ii=np.where((R[:,2]>1.63)&(np.abs(R[:,0])<.12))[0]; _kb[k]=(R,ii)
    R,ii=_kb[k]; a=R[ii]; b=P[ii]; ca,cb=a.mean(0),b.mean(0); U,S_,Vt=np.linalg.svd((a-ca).T@(b-cb)); d=np.sign(np.linalg.det(Vt.T@U.T)); H=Vt.T@np.diag([1,1,d])@U.T; return H,cb-H@ca,R
def face(R,op,smile=0):
    """the jaw goes down by op metres; corners of the lips by smile"""
    MZ=K.get('mz',1.6235); x,y,z=R.T; front=np.clip((-y-.035)/.03,0,1)*(z>1.50)*(z<1.75); jaw=front*np.exp(-(x/.045)**4)*(1-1/(1+np.exp(-(z-MZ)/.0012)))*np.exp(-np.clip(MZ-.055-z,0,1)/.02); up=front*np.exp(-(x/.022)**2)*np.exp(-((z-MZ-.005)/.007)**2)*(z>MZ); D=np.zeros_like(R); D[:,2]-=jaw*op; D[:,1]+=jaw*op*.30; D[:,2]+=up*op*.18; co=front*np.exp(-((np.abs(x)-.026)/.011)**2)*np.exp(-((z-MZ)/.012)**2); D[:,2]+=co*smile; D[:,0]+=co*smile*np.sign(x)*.8; 
    # the lids: not a stare
    ex=np.abs(x)-.0322; ey=z-1.6978; e_=front*np.exp(-(ex/.017)**4); sq=K.get('squint',.0021); D[:,2]-=e_*np.exp(-((ey-.0085)/.0050)**2)*sq; D[:,2]+=e_*np.exp(-((ey+.0085)/.0045)**2)*sq*.55
    return D
def mouths(k,P,op,smile=0,blink=0):
    H,o_,R=headM(k,P); return P+(face(R,op,smile)@H.T).astype(f4)
def talk(t,L): return sum(a*math.exp(-((t-c_)/w_)**2) for c_,w_,a in L)
SPEAK={}
def bh(x,z): return float(w.h(np.array(float(x)),np.array(float(z))))
CR=[(-3.4,23,1.5),(2.2,23.5,1.3),(4.5,37,1.4),(-2.2,52,1.5)]; OLDB=[B(4.5,37,.95,-3,'b',3.9)]
CUTS['alive']=dict(grass=70000,faces=['Старший'],g=3,d=3.4,zr=(0,76),xr=(-6,40),hand=.016,stop=3.2,crater=CR,blasts=OLDB+[B(-6,61,1.1,1.9,'a',5)],hide=['Боєць'],say=[('Старший',[(.35,.10,.011),(.62,.09,.007),(.86,.10,.010),(1.45,.10,.011),(1.75,.09,.009)])],cam=lambda t:(tuple(G(18.35,28.15,1.60)),tuple(G(19.02,30.0,1.58)),36-2*t/3.4,tuple(G(19,29.9,1.62))))
CUTS['ok']=dict(grass=70000,faces=['Олесь'],g=4,d=3.6,zr=(-6,62),xr=(-6,40),hand=.013,stop=2.8,crater=CR,blasts=[B(-3.4,16,1.0,-4,'b',1.1)],hide=['Старший','Боєць'],say=[('Олесь',[(.55,.09,.008),(.80,.09,.010),(1.10,.10,.009),(1.38,.09,.008),(1.68,.11,.009)])],cam=lambda t:(tuple(G(19.05,28.72-.10*t/3.6,1.60)),tuple(G(18.7,27.4,1.585)),31-2*t/3.6,tuple(G(18.7,27.5,1.62))))
def handside(P): # the raised hand of the shot
    k=ol(); R=np.fromfile(f'{c.D}/{k}.rest',f4).reshape(-1,3)[c.OB[k][1]]; b=None
    for s_ in(-1,1):
        ii=np.where(R[:,0]*s_>.62)[0]
        if s_!=K.get('bside',s_): continue
        if len(ii)>10: h=P[ii].mean(0); b=(h[2],s_,h,R) if b is None or h[2]>b[0] else b
    return b
def hand_init(k,s_):
    """the hand of the simple model is taken off at the wrist, under the sleeve, and a living one is put in its place"""
    global H3; import hand3; o=c.OB[k][0]; me=o.data; R=np.fromfile(f'{c.D}/{k}.rest',f4).reshape(-1,3)[c.OB[k][1]]; n=c.N('nohand'); t=n.add('ShaderNodeBsdfTransparent'); n.k(t.outputs[0],next(x for x in n.n if x.type=='OUTPUT_MATERIAL').inputs[0]); me.materials.append(n.m); far=R[:,0]*s_>.668
    mi=np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('material_index',mi); T=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',T); st=np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('loop_start',st); mi[np.logical_and.reduceat(far[T],st)]=len(me.materials)-1; me.polygons.foreach_set('material_index',mi); me.update(); H3=hand3.obj(bpy,hand3.material(c.N,w.g['setp']),w.col.objects.link,s_)
def blood_init():
    k=ol(); P=vertsat(k,K['d']*12); _,s_,h,R=handside(P); x=R[:,0]*s_; v=np.where(x>.44,.74-.36*np.clip((x-.62)/.24,0,1),0); c.OB[k][0].data.attributes.new('bld','FLOAT','POINT').data.foreach_set('value',v.astype(f4)); print('hand',s_,h.round(2),'x',x.max().round(2),flush=True)
    n=w.g['N']('drop'); n.b.inputs['Base Color'].default_value=(.16,.006,.005,1); w.g['setp'](n.b,Roughness=.12); global DR; DR=[]
    for q in range(5): bpy.ops.mesh.primitive_uv_sphere_add(radius=.0042,segments=14,ring_count=10); o=bpy.context.object; o.data.materials.append(n.m); o.data.shade_smooth(); DR.append(o)
    # the hem of the sleeve, soaked
    global CF; sd=s_; ii=np.where((x>.655)&(x<.72))[0]; q=R[ii]; cy,cz=q[:,1].mean(),q[:,2].mean(); ry,rz=np.ptp(q[:,1])/2,np.ptp(q[:,2])/2; VV=[];nn=40; prof=[(.600,1.42),(.640,1.36),(.668,1.27),(.6835,1.24),(.6865,1.17),(.683,1.11),(.660,1.10)]
    for a,kk in prof:
        for j in range(nn): t_=j/nn*math.tau; wv=1+.045*math.sin(t_*3+a*60)+.03*math.sin(t_*7+a*25); VV.append((sd*a,cy+math.cos(t_)*(ry+.004)*kk*wv,cz+math.sin(t_)*(rz+.004)*kk*wv))
    me=bpy.data.meshes.new('cuff'); me.from_pydata(VV,[],[(i*nn+j,i*nn+(j+1)%nn,(i+1)*nn+(j+1)%nn,(i+1)*nn+j) for i in range(len(prof)-1) for j in range(nn)]); me.shade_smooth(); n=c.N('cuffm'); cc,cn=w.g['cloth'](n,c.camo(n,(.08,.09,.05))); n.k(n.mixc(cc,(.055,.006,.004),n.ramp(n.noise(25,5),[(.40,0),(.62,.9)])),n.b.inputs['Base Color']); n.k(cn,n.b.inputs['Normal']); me.materials.append(n.m); hand_init(k,s_); me.attributes.new('rest','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.array(VV,f4).ravel()); me.attributes.new('green','FLOAT','POINT').data.foreach_set('value',np.ones(len(VV),f4)); o=bpy.data.objects.new('cuff',me); w.col.objects.link(o); so=o.modifiers.new('s','SUBSURF'); so.render_levels=2; so.levels=0; CF=(o,np.array(VV),np.where((x>.65)&(x<.76))[0],R)
def blood_each(t,f):
    P=vertsat(ol(),pose(t)); o,Vr,ii,R0=CF; a,b=R0[ii],P[ii]; ca,cb=a.mean(0),b.mean(0); U,_s,Vt=np.linalg.svd((a-ca).T@(b-cb)); d=np.sign(np.linalg.det(Vt.T@U.T)); H=Vt.T@np.diag([1,1,d])@U.T; A_=M(H.tolist()).to_4x4(); A_.translation=V((cb-H@ca).tolist()); H3[0].matrix_world=A_; HW=H3[1][::7]@H.T+(cb-H@ca); o.data.vertices.foreach_set('co',((Vr-ca)@H.T+cb).astype(f4).ravel()); o.data.update()
    _,s_,h,R=handside(P); ii=np.where(R[:,0]*s_>.70)[0]; tip=HW[np.argmin(HW[:,2])]
    for q,o in enumerate(DR): a=(t+q*.41)%1.0; o.hide_render=a<.45 and False; z=.5*9.8*max(0,a-.45)**2; o.location=(tip[0],tip[1],tip[2]-.004-z); s__=min(1,a/.45); o.scale=(s__*.9,s__*.9,s__*(1.15 if a<.45 else 1.5)); o.hide_render=z>1.3
def hc(t): P=vertsat(ol(),pose(t)); return V(handside(P)[2].tolist())
CUTS['blood']=dict(grass=70000,g=5,d=4.6,zr=(6,52),xr=(4,34),hand=.007,stop=2.8,crater=CR,hide=['Старший','Боєць'],init=blood_init,each=blood_each,cam=lambda t:(tuple(hc(t)+V((.42-.06*t/4.6,-.46+.04*t/4.6,.20))),tuple(hc(t)+V((0,0,-.02))),34,tuple(hc(t))))
# he steps back, meets a tree with his back and slides down along it; the wound leaves its mark on the bark
def trunk():
    from slump import TR,TRAD,F_,S_
    nu,nv=240,620; th=np.linspace(0,2*np.pi,nu,endpoint=False); hh=np.concatenate([np.linspace(-.25,2.4,nv-60),np.linspace(2.4,6,61)[1:]]); T_,H_=np.meshgrid(th,hh); rg=np.random.default_rng(3); wv=np.zeros_like(T_)
    for q in range(9): wv+=np.sin(T_*rg.integers(1,4)+H_*rg.uniform(2,9)+rg.random()*6.28)*rg.uniform(.05,.22)
    fu=np.zeros_like(T_)
    for q,(n_,a_) in enumerate(((13,1.),(19,.7),(31,.45))): fu+=a_*np.abs(np.sin((T_*n_/2+wv*(1.6+q*.7))+.55*np.sin(H_*(7+5*q)+T_*3+q)))
    fu/=2.15; pl=.5+.5*np.sin(H_*(21)+4*np.sin(T_*5+H_*2)+wv*9); r=TRAD*(1.03-.045*np.clip(H_,0,6)/1.)*(1+.55*np.exp(-np.clip(H_+.02,0,9)/.13)*(1+.45*np.sin(T_*5+1)))+.017*(fu-.62)*(.75+.25*pl)+.006*np.sin(T_*2+H_*1.7)
    lean=np.stack([.02*np.sin(H_*.9)*np.clip(H_-1.4,0,9),0*H_],-1); fx=np.cos(T_)*r; sx=np.sin(T_)*r; X=TR[0]+F_[0]*fx+S_[0]*sx+lean[...,0]; Z=TR[1]+F_[2]*fx+S_[2]*sx; g0=bh(TR[0],TR[1]); P=np.stack([X,-Z,g0+H_],-1).reshape(-1,3)
    I=np.arange(nu*nv).reshape(nv,nu); J=np.roll(I,-1,1); f=np.stack([I[:-1],J[:-1],J[1:],I[1:]],-1).reshape(-1,4); me=bpy.data.meshes.new('trunk'); me.from_pydata(P.tolist(),[],f.tolist()); me.shade_smooth()
    # the mark: begins where the back struck, a hand wide, thins out and breaks into streaks; the furrows stay dry
    t_=((T_+np.pi)%(2*np.pi)-np.pi)*TRAD-.045; w_=.034+.022*np.exp(-((H_-1.24)/.07)**2)+.012*np.sin(H_*13); a=np.exp(-(np.abs(t_)/w_)**3)*(1/(1+np.exp(-(1.33-H_)/.012)))*np.clip((H_-.30)/.25,0,1); st=.5+.5*np.sin(t_*430+3*np.sin(H_*5)+1.7*np.sin(H_*17)); a=a*(.50+.5*np.exp(-((H_-1.24)/.10)**2)+.42*st*np.clip((H_-.3)/.9,0,1))*np.clip(.25+1.5*(fu-.35),0,1.15)
    me.attributes.new('bld','FLOAT','POINT').data.foreach_set('value',a.astype(f4).ravel()); me.attributes.new('fu','FLOAT','POINT').data.foreach_set('value',fu.astype(f4).ravel())
    n=w.g['N']('bark2'); mt=w.math; fa=w.attr(n,'fu'); no=n.noise(24,7,.65); fi=n.noise(160,5,.6); base=n.mixc((.020,.016,.012),(.150,.122,.098),n.ramp(mt(n,'ADD',fa,mt(n,'MULTIPLY',mt(n,'SUBTRACT',no,.5),.9)),[(.30,0),(.78,1)])); base=n.mixc(base,(.235,.215,.180),n.ramp(n.noise(7,5),[(.56,0),(.74,.45)])); base=n.mixc(base,(.070,.085,.030),n.ramp(n.noise(4.5,6),[(.55,0),(.72,.50)])); b_=mt(n,'ADD',w.attr(n,'bld'),mt(n,'MULTIPLY',mt(n,'SUBTRACT',fi,.5),.55)); bm=n.ramp(b_,[(.34,0),(.58,1)]); n.k(n.mixc(base,(.085,.005,.004),bm),n.b.inputs['Base Color']); n.k(n.ramp(bm,[(0,.90),(1,.30)]),n.b.inputs['Roughness']); n.k(n.bump(fi,.6,.004,n.bump(no,.8,.010)),n.b.inputs['Normal']); me.materials.append(n.m); o=bpy.data.objects.new('trunk',me); w.col.objects.link(o); TK.append(o)
TK=[]
def fall_init(): trunk(); a=TK[0].data.attributes['bld'].data; q=np.empty(len(a),f4); a.foreach_get('value',q); TK.append(q); lap_init(); blood_init()
def lap_init():
    """whole trousers and the hem of the jacket in place of two pipes and a skirt, into which one looked from below"""
    from trous import Trousers,Hem; global LAP; k=ol(); o=c.OB[k][0]; me=o.data; R=np.fromfile(f'{c.D}/{k}.rest',f4).reshape(-1,3)[c.OB[k][1]]; T=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',T); st=np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('loop_start',st)
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc; u,inv=np.unique(R.round(4),axis=0,return_inverse=True); inv=inv.ravel(); L=inv[T]; nx=np.r_[L[1:],L[:1]]; e=np.r_[st[1:],len(T)]-1; nx[e]=L[st]; n_,l=cc(coo_matrix((np.ones(len(L)),(L,nx)),shape=(len(u),)*2),False); l=l[inv]
    lo=np.full(n_,9.); hi=np.full(n_,-9.); np.minimum.at(lo,l,R[:,1]); np.maximum.at(hi,l,R[:,1]); w_=np.zeros(n_); np.maximum.at(w_,l,abs(R[:,0])); off=(w_<.3)&(((lo<.27)&(lo>.18)&(hi>.7)&(hi<.85))|((lo>.65)&(lo<.75)&(hi>.95)&(hi<1.1))); print('taken off',off.sum(),flush=True)
    n=c.N('gone'); t=n.add('ShaderNodeBsdfTransparent'); n.k(t.outputs[0],next(x for x in n.n if x.type=='OUTPUT_MATERIAL').inputs[0]); me.materials.append(n.m); mi=np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('material_index',mi); mi[off[l[T[st]]]]=len(me.materials)-1; me.polygons.foreach_set('material_index',mi); me.update()
    A_=ACT[0]; tr=Trousers([b[0] for b in A_.bn],lambda x,z:np.ravel(A_.g(x,z))); hm=Hem(tr); Rb=A_.SK[A_.who][0]; I0=np.fromfile(f'{c.D}/{A_.who}.rest',f4).reshape(-1,3); bt={q:np.where((I0[:,1]>.27)&(I0[:,1]<.40)&(I0[:,0]*g_>0)&(abs(I0[:,0])<.25))[0] for q,g_ in(('L',1),('R',-1))}
    CL=c.N('trcloth'); cc_,cn_=w.g['cloth'](CL,CL.mixc(c.camo(CL,(.085,.10,.055)),(.085,.066,.046),CL.ramp(CL.noise(7,6),[(.50,0),(.75,.5)]))); CL.k(cc_,CL.b.inputs['Base Color']); CL.k(cn_,CL.b.inputs['Normal']); CL.b.inputs['Roughness'].default_value=.92
    def mk(nm,X,col):
        m_=bpy.data.meshes.new(nm); m_.from_pydata(np.stack([X.R[:,0],-X.R[:,2],X.R[:,1]],1).tolist(),[],X.F.tolist()); m_.shade_smooth(); m_.attributes.new('rest','FLOAT_VECTOR','POINT').data.foreach_set('vector',X.R.astype(f4).ravel()); m_.attributes.new('green','FLOAT','POINT').data.foreach_set('value',np.ones(len(X.R),f4)); m_.materials.append(CL.m); o_=bpy.data.objects.new(nm,m_); w.col.objects.link(o_); return o_
    LAP=(tr,hm,mk('trousers',tr,None),mk('hem',hm,None),bt); s_=LAP[3].modifiers.new('t','SOLIDIFY'); s_.thickness=.004; s_=LAP[3].modifiers.new('s','SUBSURF'); s_.levels=0; s_.render_levels=1
def lap_each(t):
    tr,hm,a,b,bt=LAP; B=ACT[0].world(t); V_=ACT[0].verts(ACT[0].who,t); P,j,R=tr.pose(B,{q:V_[i].mean(0) for q,i in bt.items()}); H=hm.pose(B,j,R)
    for o,X in((a,P),(b,H)): o.data.vertices.foreach_set('co',np.stack([X[:,0],-X[:,2],X[:,1]],1).astype(f4).ravel()); o.data.update()
def fall_each(t,f): lap_each(t); TK[0].data.attributes['bld'].data.foreach_set('value',TK[1]*(t>1.86)); TK[0].data.update(); blood_each(t,f)
def T3_(f,s,h): 
    from slump import TR,F_,S_
    return (TR[0]+F_[0]*f+S_[0]*s,-(TR[1]+F_[2]*f+S_[2]*s),bh(TR[0],TR[1])+h)
CUTS['fall']=dict(slump=True,clear=[(18.02+.6*q,26.55+.8*q,.42) for q in(.35,.7,1.05,1.4)]+[(18.02+.6*.55+.35,26.55+.8*.55-.26,.3)],bside=1,lids=lambda t:.10+.55*math.exp(-((t-1.92)/.16)**2)+.30*ss(2.6,4.0,t)+.60*ss(4.55,5.35,t)-.12*math.exp(-((t-4.3)/.2)**2),faces=['Олесь'],g=6,d=6.4,zr=(0,76),xr=(-6,40),grass=70000,hand=.010,stop=4,crater=CR,hide=['Старший','Боєць'],init=fall_init,each=fall_each,smile=lambda t:.0024*(1-ss(.5,1.0,t)),squint=.0034,say=[('Олесь',[(.35,.10,.004),(1.05,.12,.006),(1.86,.13,.013),(2.35,.20,.006),(3.1,.25,.007),(4.0,.22,.006),(4.9,.35,.006),(5.7,.6,.006),(6.6,.8,.006)])],
  cam=lambda t:(tuple(T3_(3.05-.10*t/6.4-.25*ss(2.4,4.4,t),1.18,1.30-.52*ss(2.3,4.2,t))),tuple(T3_(.80-.36*ss(1.0,1.9,t)+.12*ss(3.4,4.6,t),.06+.10*ss(3.4,4.6,t),1.49-.27*ss(.8,1.9,t)-.60*ss(2.35,4.05,t)+.03*ss(4.5,5.4,t))),44-3*ss(4.2,6.2,t),tuple(headpos(t))))
def headpos(t): H,o_,_r=headM(ol(),vertsat(ol(),pose(t))); return V((H@np.array([0,-.09,1.66])+o_).tolist())

# ---- the ride with the talk: 14 s, then the shell. The road repeats, no two shots look the same way
LN=lambda *a:[(c_,.075,s_) for c_,s_ in a]
CUTS['pass'].update(g='A')
CUTS['bed']=dict(sway=sway,kitted=True,faces=['Олесь'],g='A',d=3.0,zr=(-44,70),ride=True,hand=.008,stop=3.6,time=lambda t:t+1.0,smile=lambda t:.0016*ss(1.9,2.5,t),say=[('Олесь',LN((.30,.010),(.52,.008),(.95,.010),(1.12,.008),(1.40,.009),(1.60,.007),(1.80,.009)))],cam=lambda t:(tuple(carp(t)+V((.62,2.35,1.86))),tuple(carp(t)+V((-.18,1.52,1.72))),48,tuple(carp(t)+V((-.15,1.55,1.7)))))
CUTS['cab']=dict(sway=sway,kitted=True,faces=['Боєць'],g='A',d=4.0,zr=(-44,75),ride=True,hand=.006,stop=5,time=lambda t:t+.30,say=[('Водій',LN((.35,.009),(.60,.008),(1.05,.010),(1.30,.008),(1.55,.009),(1.85,.007),(2.30,.010),(2.60,.008),(2.85,.010),(3.15,.009)))],cam=lambda t:(tuple(carp(t)+V((.10+.10*t/4,-2.55,1.62))),tuple(carp(t)+V((.06,0,1.30))),40,tuple(carp(t)+V((.3,-.1,1.35)))))
CUTS['bed2']=dict(CUTS['bed'],d=1.9,time=lambda t:t+3.0,smile=lambda t:.0012,say=[('Олесь',LN((.22,.009),(.42,.010),(.70,.008),(.95,.010),(1.20,.008),(1.42,.010)))],cam=lambda t:(tuple(carp(t)+V((.50,2.05,1.80))),tuple(carp(t)+V((-.16,1.55,1.74))),36,tuple(carp(t)+V((-.15,1.57,1.72)))))
CUTS['cab2']=dict(CUTS['cab'],d=2.0,time=lambda t:t+2.6,say=[('Водій',LN((.25,.009),(.48,.008),(.80,.010),(1.05,.008),(1.35,.010),(1.60,.008),(1.85,.009)))],cam=lambda t:(tuple(carp(t)+V((1.75,-1.35,1.55))),tuple(carp(t)+V((.18,0,1.33))),36,tuple(carp(t)+V((.37,-.05,1.4)))))
CUTS['hit'].update(g='A')
def fill():
    l=bpy.data.lights.new('fill','AREA'); l.energy=11; l.size=1.0; l.color=(.86,.93,1.); o=bpy.data.objects.new('fill',l); w.col.objects.link(o); o.parent=CB; o.location=(0,-.98,1.42); o.rotation_euler=V((0,.95,-.12)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False
    hands()
def hands():
    for k in men:
        if 'person' in m[k]['name'] and m[k]['skin']:
            me=c.OB[k][0].data; R=np.fromfile(f'{c.D}/{k}.rest',f4).reshape(-1,3)[c.OB[k][1]]; L=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',L); a=me.color_attributes['Col'].data; q=np.empty(len(a)*4,f4); a.foreach_get('color',q); q=q.reshape(-1,4); h=np.abs(R[L][:,0])>.69; q[h,:3]*=np.array(HANDS.get(m[k]['who'].split('#')[0],(1,1,1)),f4); a.foreach_set('color',q.ravel())
HANDS=dict(Водій=(.42,.35,.30),Боєць=(.42,.35,.30),Старший=(.60,.5,.42),Стрілець=(.60,.5,.42),Олесь=(.7,.6,.52))
for q in('cab','cab2'): CUTS[q]['init']=fill
for q in('pass','hit','bed','bed2'): CUTS[q]['init']=hands
CUTS['bed']['cam']=lambda t:(tuple(carp(t)+V((.80,1.88,1.95))),tuple(carp(t)+V((-.28,1.96,1.76))),44,tuple(carp(t)+V((-.22,1.96,1.8))))
CUTS['bed2']['cam']=lambda t:(tuple(carp(t)+V((.42,3.05,1.96))),tuple(carp(t)+V((-.33,1.95,1.72))),36,tuple(carp(t)+V((-.22,2.0,1.8))))
# ---- the shell has fallen: five men, five ways, the pickup rolls on alone
FLASH=[]; GUN=dict(Олесь='m37',Старший='m42',Боєць='m47',Стрілець='m74')
def flash_init():
    hands(); n=w.g['N']('flash'); n.b.inputs['Base Color'].default_value=(0,0,0,1); n.b.inputs['Emission Color'].default_value=(1,.62,.25,1); n.b.inputs['Emission Strength'].default_value=38
    for who,S in K.get('fire',{}).items():
        VV=[(0,0,0)]; F_=[]; r=np.random.RandomState(5)
        for q in range(9): a=q/9*math.tau; L_=.05+.10*r.rand(); VV+=[(math.cos(a)*L_*.8,math.sin(a)*L_*.8,.05+.05*r.rand()),(math.cos(a+.25)*.018,math.sin(a+.25)*.018,.01),(0,0,.20+.08*r.rand())]; i=len(VV)-3; F_+=[(0,i,i+1),(0,i+1,i+2)]
        me=bpy.data.meshes.new('flash'); me.from_pydata(VV,[],F_); me.materials.append(n.m); o=bpy.data.objects.new('flash',me); w.col.objects.link(o); l=bpy.data.lights.new('fll','POINT'); l.color=(1,.66,.33); l.shadow_soft_size=.06; lo=bpy.data.objects.new('fll',l); w.col.objects.link(lo); g_=GUN[who]; FLASH.append((g_,S,o,lo))
def flash_each(t,f):
    for g_,S,o,lo in FLASH:
        on=any(f==int(round(s_*24)) for s_ in S) and g_ in set(c.F[max(0,min(int(pose(t)),len(c.F)-1))]['L']); o.hide_render=not on; lo.hide_render=not on
        if on: A=interp(g_,pose(t))@M.Translation((0,.012,.675)); o.matrix_world=A@M.Rotation(f*2.1,4,'Z')@M.Scale(.8+.5*((f*7)%5)/5,4); lo.location=A.translation; lo.data.energy=60
burst=lambda *a:[s_+q*.092 for s_,n_ in a for q in range(n_)]
def opened(t): return 62*ss(.22,.60,t)-9*ss(1.6,2.6,t)*math.exp(-max(0,t-2.6)),58*ss(.36,.74,t)-7*ss(1.7,2.7,t)
CUTS['jump']=dict(g='S',d=3.0,time=lambda t:t+.12,zr=(-14,42),xr=(-16,20),hand=.030,stop=8,grass=75000,ride=False,doors=lambda t:opened(t+.12),init=flash_init,each=flash_each,fire=dict(Стрілець=burst((1.55,4),(2.5,3))),crater=[(-2.2,52,1.5)],blasts=[B(5.4,-5.5,.95,1.02,'b',.7),B(-8.6,5.2,.8,2.30,'a',2.4)],
  cam=lambda t:(tuple(G(1.7-.2*t/3,21.6-.35*t,1.30-.20*t/3)),tuple(V((1.15,-lerp(8.5,11.5,t/3),1.15))),lerp(50,68,ss(.4,1.9,t)),tuple(V((1.3,-lerp(7,12,t/3),1.2)))))
CUTS['run'].update(g='R',d=4.2,bow=lambda who,t:None,doors=lambda t:(53,51),init=flash_init,each=flash_each,fire=dict(Стрілець=burst((.25,4),(1.15,3),(2.4,5),(3.6,4)),Старший=burst((2.42,4),(3.0,3))),cam=lambda t:(tuple(ctr(t)+V((1.55+.25*nz(t,21,.6),lerp(3.4,2.9,t/4.8),.56+.10*nz(t,22,2.2)))),tuple(ctr(t)+V((-.35,-3.2,.30))),64,tuple(ctr(t))))
CUTS['hit']['d']=2.6; CUTS['run']['d']=4.2
