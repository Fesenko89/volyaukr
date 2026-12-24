# the cuts. Blender coordinates: x, -z, up. The road runs along z; the bank and the belt are at +x
def carp(t): return pivot(pose(t))
def G(x,z,h=0): return (x,-z,float(w.h(np.array(float(x)),np.array(float(z))))+h)
def sway(who,t,q=None):
    """he sits upright, rides the road a little; q: seconds since the brake. Thrown forward, then a hand's breadth back"""
    i={'Олесь':0,'Старший':1,'Боєць':2}[who.split('#')[0]]; sd=(-1,1,1)[i]; a=.012*nz(t,31+i,.9)+.006*nz(t,41+i,1.8); b=sd*(.27,.24,.30)[i]+.012*nz(t,51+i,.8)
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
        if len(ii)>10: h=P[ii].mean(0); b=(h[2],s_,h,R) if b is None or h[2]>b[0] else b
    return b
def blood_init():
    k=ol(); P=vertsat(k,K['d']*12); _,s_,h,R=handside(P); x=R[:,0]*s_; v=np.where(x>.44,.74-.36*np.clip((x-.62)/.24,0,1),0); c.OB[k][0].data.attributes.new('bld','FLOAT','POINT').data.foreach_set('value',v.astype(f4)); print('hand',s_,h.round(2),'x',x.max().round(2),flush=True)
    n=w.g['N']('drop'); n.b.inputs['Base Color'].default_value=(.16,.006,.005,1); w.g['setp'](n.b,Roughness=.12); global DR; DR=[]
    for q in range(5): bpy.ops.mesh.primitive_uv_sphere_add(radius=.0042,segments=14,ring_count=10); o=bpy.context.object; o.data.materials.append(n.m); o.data.shade_smooth(); DR.append(o)
    # the hem of the sleeve, soaked
    global CF; sd=s_; ii=np.where((x>.655)&(x<.72))[0]; q=R[ii]; cy,cz=q[:,1].mean(),q[:,2].mean(); ry,rz=np.ptp(q[:,1])/2,np.ptp(q[:,2])/2; VV=[];nn=40; prof=[(.600,1.42),(.640,1.36),(.668,1.27),(.6835,1.24),(.6865,1.17),(.683,1.11),(.660,1.10)]
    for a,kk in prof:
        for j in range(nn): t_=j/nn*math.tau; wv=1+.045*math.sin(t_*3+a*60)+.03*math.sin(t_*7+a*25); VV.append((sd*a,cy+math.cos(t_)*(ry+.004)*kk*wv,cz+math.sin(t_)*(rz+.004)*kk*wv))
    me=bpy.data.meshes.new('cuff'); me.from_pydata(VV,[],[(i*nn+j,i*nn+(j+1)%nn,(i+1)*nn+(j+1)%nn,(i+1)*nn+j) for i in range(len(prof)-1) for j in range(nn)]); me.shade_smooth(); n=c.N('cuffm'); cc,cn=w.g['cloth'](n,c.camo(n,(.08,.09,.05))); n.k(n.mixc(cc,(.055,.006,.004),n.ramp(n.noise(25,5),[(.40,0),(.62,.9)])),n.b.inputs['Base Color']); n.k(cn,n.b.inputs['Normal']); me.materials.append(n.m); me.attributes.new('rest','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.array(VV,f4).ravel()); me.attributes.new('green','FLOAT','POINT').data.foreach_set('value',np.ones(len(VV),f4)); o=bpy.data.objects.new('cuff',me); w.col.objects.link(o); so=o.modifiers.new('s','SUBSURF'); so.render_levels=2; so.levels=0; CF=(o,np.array(VV),np.where((x>.65)&(x<.76))[0],R)
def blood_each(t,f):
    P=vertsat(ol(),pose(t)); o,Vr,ii,R0=CF; a,b=R0[ii],P[ii]; ca,cb=a.mean(0),b.mean(0); U,_s,Vt=np.linalg.svd((a-ca).T@(b-cb)); d=np.sign(np.linalg.det(Vt.T@U.T)); H=Vt.T@np.diag([1,1,d])@U.T; o.data.vertices.foreach_set('co',((Vr-ca)@H.T+cb).astype(f4).ravel()); o.data.update()
    _,s_,h,R=handside(P); ii=np.where(R[:,0]*s_>.70)[0]; tip=P[ii[np.argmin(P[ii][:,2])]]
    for q,o in enumerate(DR): a=(t+q*.41)%1.0; o.hide_render=a<.45 and False; z=.5*9.8*max(0,a-.45)**2; o.location=(tip[0],tip[1],tip[2]-.004-z); s__=min(1,a/.45); o.scale=(s__*.9,s__*.9,s__*(1.15 if a<.45 else 1.5)); o.hide_render=z>1.3
def hc(t): P=vertsat(ol(),pose(t)); return V(handside(P)[2].tolist())
CUTS['blood']=dict(grass=70000,g=5,d=4.6,zr=(6,52),xr=(4,34),hand=.007,stop=2.8,crater=CR,hide=['Старший','Боєць'],init=blood_init,each=blood_each,cam=lambda t:(tuple(hc(t)+V((.42-.06*t/4.6,-.46+.04*t/4.6,.20))),tuple(hc(t)+V((0,0,-.02))),34,tuple(hc(t))))
CUTS['fall']=dict(sink=True,time=lambda t:t if t<4.6 else 4.6+.045*(1-math.cos((t-4.6)*2.4)),neck=lambda i:ss(90,108,i),lids=lambda t:.32*ss(3.6,4.3,t)+.68*ss(5.15,5.75,t)-.25*math.exp(-((t-4.95)/.14)**2)*0,faces=['Олесь'],g=6,d=6.4,zr=(0,76),xr=(-6,40),grass=70000,hand=.010,stop=4,crater=CR,hide=['Старший','Боєць'],init=blood_init,smile=lambda t:.0030*ss(.5,1.1,t)*(1-ss(3.3,3.8,t)),squint=.0034,say=[('Олесь',[(1.0+.27*i,.09,.007) for i in range(9)])],cam=lambda t:(tuple(G(20.15-.15*t/6.4,29.25,.66-.20*ss(3.4,5,t))),tuple(G(18.72-.42*ss(3.6,4.7,t),27.5+.40*ss(3.6,4.7,t),.86-.62*ss(3.5,4.6,t))),42-6*ss(3.6,5.5,t),tuple(headpos(t))))
def headpos(t): H,o_,_r=headM(ol(),vertsat(ol(),pose(t))); return V((H@np.array([0,-.09,1.66])+o_).tolist())
