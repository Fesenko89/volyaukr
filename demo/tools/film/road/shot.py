# shot.py CUT OUT W SPP frames|all|even [STEP] : one cut of the road film. Time in seconds of the cut, 24 frames a second
import sys; CUT,OUT,WW,SPP,FRS=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]; FINE=float(sys.argv[6]) if len(sys.argv)>6 else 1.
sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/rd'); from cast import *
import time; T0=time.time(); lerp=lambda a,b,k:a+(b-a)*k
def ss(a,b,x): t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
def nz(t,i,f=1): return NZ.noise(V((t*f+i*13.7,i*3.1,.5)))
# a blast: place in the game metres, size, moment in the cut, which simulation, turn
class B:
    def __init__(s,x,z,k,t,v='a',rot=0): s.x,s.z,s.k,s.t,s.v,s.rot=x,z,k,t,v,rot
CUTS={}
exec(open(RD+'/cuts.py').read()); K=CUTS[CUT]
w=World(RD+'/g%s'%K['g'],WW,SPP,K.get('zr',(-45,75))); w.crater=K.get('crater',[]); w.clear=K.get('clear',[]); w.road(.032*FINE); w.water(); w.ground(.075*FINE,*K.get('xr',(-15,26))); w.sky(K.get('sky',2.2),K.get('light',1.0)); w.grass(int(K.get('grass',26000))); w.stones(K.get('stones',8000)); w.trees()
c=Cast(w); c.gaze=K.get('gaze',(0,0)); m=w.J['meta']; on=set().union(*[set(f['L']) for f in c.F]); cs=[k for k in m if m[k]['who']=='car']; c.car(cs); burnt=['m9','m10','m11','m12','m13','m14','m15','m16','m17']; c.car(burnt,True); men=[k for k in m if '#' in m[k]['who'] and not any(q in m[k]['who'] for q in K.get('hide',[]))]; c.man(men)
for k in('m7','m8'): o,R,T=c.load(k); n=c.N(k); x=n.col().outputs['Color']; n.k(n.mixc(x,(.04,.035,.03),n.ramp(n.noise(5,6),[(.45,0),(.8,.7)])),n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value=.85; n.k(n.bump(n.noise(40,6),.5,.01),n.b.inputs['Normal']); o.data.materials.append(n.m); o.data.set_sharp_from_angle(angle=.6)
import lbuild
CB,CW=lbuild.build(w.g['N'],w.g['setp'],w.col.objects.link); BB,BW=lbuild.build(w.g['N'],w.g['setp'],w.col.objects.link,burnt=True,tag='b')
def hid(o,v): o.hide_render=v; [hid(q,v) for q in o.children]
for t_,p_ in BW: t_.hide_render=True; t_.parent=BB; t_.location=p_
_L=lambda k: (lambda P:(len(P),np.ptp(P[:,2])))(np.fromfile(f'{c.D}/{k}.pos',f4).reshape(-1,3)); BK=max(burnt,key=lambda k:_L(k)[1] if _L(k)[1]<5.35 else 0); print('wreck by',BK,flush=True); WK=[k for k in cs if _L(k)[0]==18787]; OFFC=[k for k in cs if k!='m22']+burnt
CI=C4.inverted()
def drop(t,p):
    """the spring lets each wheel down to its own patch of the road"""
    g=0
    for q in(-.05,-.025,0,.025,.05):
        a=extra(t+q)@interp(cs[0],pose(t+q))@CI@p; g+=a.z-lbuild.L.RW-float(w.sh(np.array([a.x]),np.array([-a.y]))[0])
    return -max(-.05,min(.12,g/5))
def cars(f):
    """the L200 in the place of the car of the game: body, wheels that turn as those did"""
    t=f/24; L=set(c.F[max(0,min(int(pose(t)),len(c.F)-1))]['L']); v=cs[0] in L; hid(CB,not v); [hid(q,not v) for q,_ in CW]
    if v:
        CB.rotation_mode='QUATERNION'; CB.animation_data_clear()
        for j in(-1,0,1):
            tj=(f+j)/24; i=pose(tj); A=extra(tj)@interp(cs[0],i)@CI; CB.matrix_world=A; CB.keyframe_insert('location',frame=f+j); CB.keyframe_insert('rotation_quaternion',frame=f+j)
            for n_,(o,p) in enumerate(CW):
                k=WK[n_]; r=interp(cs[0],i).inverted()@interp(k,i); o.rotation_mode='QUATERNION'; j==-1 and o.animation_data_clear(); o.matrix_world=M.Translation((0,0,drop(tj,p)))@extra(tj)@interp(cs[0],i)@CI@M.Translation(p)@C4@r.to_quaternion().to_matrix().to_4x4()@CI; o.keyframe_insert('location',frame=f+j); qk(o,f+j)
    if v and lbuild.DO: [lbuild.swing(sg,d) for sg,d in zip((1,-1),K['doors'](t) if 'doors' in K else (0,0))]
    b=BK in L; hid(BB,not b)
    if b: BB.matrix_world=interp(BK,pose(t))@CI@M.Translation((0,0,-.12)); [setattr(q,'hide_render',True) for q,_ in BW]
sc=w.sc; cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); w.col.objects.link(co); sc.camera=co; cam.clip_end=1500; cam.clip_start=.03; cam.sensor_fit='HORIZONTAL'; cam.dof.use_dof=True; co.rotation_mode='QUATERNION'
# ---- fire, dust and earth of the blasts ----
SIMN=120
def dustmat():
    n=w.g['N']('dust'); t=n.t; o=next(q for q in n.n if q.type=='OUTPUT_MATERIAL'); n.n.remove(n.b); p=n.add('ShaderNodeVolumePrincipled'); p.inputs['Density Attribute'].default_value='density' if 'Density Attribute' in p.inputs else ''; p.inputs['Color'].default_value=(.36,.30,.235,1); p.inputs['Anisotropy'].default_value=.25; p.inputs['Density'].default_value=2.6
    a=n.add('ShaderNodeAttribute',attribute_name='flame'); f=a.outputs['Fac']; em=w.math(n,'MULTIPLY',w.math(n,'POWER',f,1.3),n.add('ShaderNodeValue',name='FL').outputs[0]); n.k(em,p.inputs['Emission Strength']); n.k(n.ramp(f,[(.05,(1,.32,.05)),(.35,(1,.50,.14)),(.9,(1,.76,.42))]),p.inputs['Emission Color']); n.k(p.outputs[0],o.inputs['Volume']); return n
BS=[]
for i,b in enumerate(K.get('blasts',[])):
    n=dustmat(); vd=bpy.data.volumes.new('bl%d'%i); vd.materials.append(n.m); o=bpy.data.objects.new('bl%d'%i,vd); w.col.objects.link(o); y=float(w.h(np.array(b.x),np.array(b.z)))+.05; o.location=(b.x,-b.z,y); o.rotation_euler=(0,0,b.rot); o.scale=(b.k,)*3; vd.render.step_size=0 if hasattr(vd.render,'step_size') else 0
    l=bpy.data.lights.new('fl%d'%i,'POINT'); l.color=(1,.66,.36); l.shadow_soft_size=1.2*b.k; lo=bpy.data.objects.new('fl%d'%i,l); lo.location=(b.x,-b.z,y+1.6*b.k); w.col.objects.link(lo); C=np.load(RD+f'/sim/{b.v}/clods.npy'); N_=C.shape[1]; r=np.random.RandomState(i+4); sel=np.concatenate([np.arange(0,624,2),np.arange(624,774)]); sz=.018+r.rand(len(sel))**3*.13; co_=w.scatter('cl%d'%i,[q.copy() for q in w.clodO],np.zeros((len(sel),3)),r.rand(len(sel),3)*6.28,sz); BS.append((b,o,vd,n,l,C[:,sel],co_,r.rand(len(sel),3)*9))
    b.y=y
def blasts(t):
    for b,o,vd,n,l,C,cl,spin in BS:
        q=(t-b.t)*24; f=int(math.floor(q+1e-4)); vis=f>=0; o.hide_render=cl.hide_render=not vis; l.energy=0
        if getattr(b,'dry',0): cl.hide_render=True
        if not vis: continue
        g=f if f<SIMN else SIMN-1; vd.filepath=RD+f'/sim/{b.v}/b_{g:04d}.vdb'; late=max(0,f-SIMN)/24; p=next(x for x in n.n if x.type=='PRINCIPLED_VOLUME'); p.inputs['Density'].default_value=2.6/b.k*math.exp(-late*.25); n.n['FL'].outputs[0].default_value=0 if getattr(b,'dry',0) else 110*math.exp(-f/3.2); l.energy=0 if getattr(b,'dry',0) else 2.2e5*b.k**2*(1.0 if f==0 else .75 if f==1 else math.exp(-(f-1)/2.2)); dr=q/24; o.location=(b.x+.35*dr*dr/(1+dr),-b.z-.2*dr*dr/(1+dr),b.y); s_=b.k*(1+.10*late); o.scale=(s_,)*3
        P=C[min(g,len(C)-1)]*b.k; a=b.rot; X=P[:,0]*math.cos(a)-P[:,1]*math.sin(a)+b.x; Y=P[:,0]*math.sin(a)+P[:,1]*math.cos(a)-b.z; gz=w.sh(X,-Y); Z=np.maximum(P[:,2]+b.y,gz); cl.data.vertices.foreach_set('co',np.stack([X,Y,Z],1).astype(f4).ravel()); cl.data.attributes['rot'].data.foreach_set('vector',(spin*min(g/24,1.6)).astype(f4).ravel()); cl.data.update()
def shake(t,p):
    """the hand of the operator, and the blow of each blast when the wave reaches him"""
    a=V((nz(t,1,1.3),nz(t,2,1.3),nz(t,3,1.1)))*K.get('hand',.010)+V((nz(t,4,6),nz(t,5,6),nz(t,6,6)))*K.get('hand',.010)*.18; rot=0
    for b,*_ in BS:
        d=math.hypot(p.x-b.x,p.y+b.z); q=t-b.t-d/340
        if q>0: A=b.k*min(1.6,14/max(d,6))*math.exp(-q/.30); a+=V((nz(q,11,17),nz(q,12,17),nz(q,13,19)))*.085*A; rot+=nz(q,14,13)*.075*A
    return a,rot
def look(t):
    p,l,fov,foc=K['cam'](t); p,l=V(p),V(l); a,rot=shake(t,p); d=(l-p).length; p=p+a*.55; l=l+a*d*.42; q=(l-p).to_track_quat('-Z','Y')@Q((0,0,1),rot+K.get('roll',0)+.008*nz(t,9,.8)); return p,q,fov,(V(foc)-p).length if foc else d
# ---- the braking body of the car ----
def pose(t):
    i=K['time'](t)*24 if 'time' in K else t*24; return i
def pivot(i):
    """the place of the car, between two frames as well: the lens and the men must not follow it by steps"""
    n=len(c.F)-1; i=max(0,min(i,n)); a=int(i); b=min(a+1,n); k=cs[0]; q=[V(gm(c.F[j]['M'][k]).translation) for j in(a,b) if k in c.F[j]['L']]; return q[0].lerp(q[1],i-a) if len(q)==2 else q[0] if q else V()
_st={}
def seat(k,t):
    """the man in the bed turns over his hips; what he sits on stays where it is"""
    who=m[k]['who']; p=next(q for q in men if m[q]['who']==who and 'person' in m[q]['name'] and m[q]['skin'])
    if who not in _st: R=np.fromfile(f'{c.D}/{p}.rest',f4).reshape(-1,3)[c.OB[p][1]]; _st[who]=np.where((R[:,1]>.90)&(R[:,1]<1.0)&(np.abs(R[:,0])<.2))[0]
    h=V(vertsat(p,pose(t))[_st[who]].mean(0).tolist()); a,b=K['sway'](who,t); return M.Translation(h)@M.Rotation(a,4,'X')@M.Rotation(b,4,'Y')@M.Translation(-h)
_sw={}
def seated(k,P,t):
    if k not in _sw: R=np.fromfile(f'{c.D}/{k}.rest',f4).reshape(-1,3)[c.OB[k][1]]; q=np.clip((R[:,1]-.93)/.17,0,1); _sw[k]=(q*q*(3-2*q))[:,None]
    A=np.array(seat(k,t)); return (P*(1-_sw[k])+(P@A[:3,:3].T+A[:3,3])*_sw[k]).astype(f4)
def interp(k,i):
    if k in men and acts(k,i) and k in ACT[0].att: return gm(ACT[0].mat(k,(i-ACT[1])/24).T.ravel().tolist())
    n=len(c.F)-1; i=max(0,min(i,n)); a=int(i); b=min(a+1,n); A=gm(c.F[a]['M'][k]) if k in c.F[a].get('M',{}) else None; B_=gm(c.F[b]['M'][k]) if k in c.F[b].get('M',{}) else None
    X=(A or B_) if A is None or B_ is None else A.lerp(B_,i-a)
    return M.Translation(V((0,0,lift(k,i))))@X if X is not None and k in men else X
def extra(t):
    """nose down when he brakes; the bounce of the springs"""
    e=K['pitch'](t) if 'pitch' in K else 0; pv=pivot(pose(t)); return M.Translation(pv)@M.Rotation(e,4,'X')@M.Translation(-pv)
vc={}
# the game walks them through the bank of the road; here the feet stand on the ground: height to add, by man and frame
LIFT={}
if K.get('lift'):
    from scipy.ndimage import maximum_filter1d as mxf, gaussian_filter1d as gsf
    for k in men:
        if 'person' not in m[k]['name'] or not m[k]['skin']: continue
        a=[]
        for F_ in c.F:
            if k not in F_['L']: a.append(0.); continue
            P=np.fromfile(f"{c.D}/{k}.{F_['f']}.pos",f4).reshape(-1,3); a.append(max(0.,-.07-float(np.percentile(P[:,1]-w.h(P[:,0],P[:,2]),.4))))
        LIFT[m[k]['who']]=gsf(mxf(np.array(a),5),2.2); print('lift',m[k]['who'],np.round(LIFT[m[k]['who']][::8],2),flush=True)
def lift(k,i):
    L=LIFT.get(m[k]['who']); return 0. if L is None else float(np.interp(i,np.arange(len(L)),L))
ACT=None
def acts(k,i): return ACT is not None and i>=ACT[1] and 'Олесь' in m[k]['who']
def vertsat(k,i,raw=False):
    if acts(k,i): P=ACT[0].verts(k,(i-ACT[1])/24); return np.stack([P[:,0],-P[:,2],P[:,1]],1)[c.OB[k][1]]
    n=len(c.F)-1; i=max(0,min(i,n)); a=int(i); b=min(a+1,n); r=[]
    for q in(a,b):
        if k not in c.F[q]['L']: return None
        P=np.fromfile(f"{c.D}/{k}.{c.F[q]['f']}.pos",f4).reshape(-1,3)[c.OB[k][1]]; r.append(P)
    P=r[0]*(1-(i-a))+r[1]*(i-a); P=np.stack([P[:,0],-P[:,2],P[:,1]+lift(k,i)],1); return P if 'neck' not in K or raw else neck(k,i,P)
_nr={}
def neck(k,i,P):
    """when he lies the head comes to rest on the ground: the neck gives way"""
    g=K['neck'](i)
    if g<=0 or (k!=ol() and 'collar' not in m[k]['name']): return P
    if k not in _nr:
        R=np.fromfile(f'{c.D}/{k}.rest',f4).reshape(-1,3)[c.OB[k][1]]; q=np.clip((R[:,1]-1.42)/.13,0,1); x=np.clip((np.abs(R[:,0])-.09)/.08,0,1); _nr[k]=(R,q*q*(3-2*q)*(1-x*x*(3-2*x)))
    B0=P if k==ol() else vertsat(ol(),i,True)
    if ol() not in _nr: neck(ol(),i,B0)
    R=_nr[ol()][0]; p0=B0[(np.abs(R[:,0])<.06)&(R[:,1]>1.43)&(R[:,1]<1.49)].mean(0); ce=B0[(np.abs(R[:,0])<.12)&(R[:,1]>1.66)].mean(0); h=ce-p0; ax=np.cross(h,(0,0,-1.)); ax/=np.linalg.norm(ax)
    rot=lambda v,an: v*np.cos(an)[:,None]+np.cross(ax,v)*np.sin(an)[:,None]+ax*(v@ax)[:,None]*(1-np.cos(an))[:,None]
    aim=.128; an=0.
    for q in np.linspace(0,1.0,41):
        an=q; e=p0+rot(h[None],np.array([q]))[0]
        if e[2]-bh(e[0],-e[1])<aim: break
    w_=_nr[k][1]; return (p0+rot(P-p0,w_*an*g)).astype(f4)
ride=K.get('ride',False)
def sink(k,P):
    """the hand he lies on goes into the grass whole, not with the finger tips left out"""
    H,o_,R=headM(k,P); P=P.copy(); s_=-handside(P)[1]; x=R[:,0]*s_; i=np.where(x>.60)[0]; d=P[i,2]-w.h(P[i,0],-P[i,1]); q=float(np.median(d)); a=1-ss(-.005,.05,q)
    if a>0: P[:,2]-=np.clip((x-.45)/.15,0,1).astype(f4)*a*max(0.,float(d.max())+.012)
    return P
def spoken(k,P,t):
    if 'person' not in m[k]['name']: return P
    if K.get('sink'): P=sink(k,P)
    for who,L in K.get('say',[]):
        if who in m[k]['who']: return mouths(k,P,max(0,talk(t,L))+.0006,K.get('smile',lambda t:0)(t))
    return P
_q={}
def qk(o,fr):
    """a turn and its opposite number are the same turn: between two keys take the short way"""
    q=o.rotation_quaternion.copy(); p=_q.get(o.name)
    if p is not None and p.dot(q)<0: q.negate(); o.rotation_quaternion=q
    _q[o.name]=q; o.keyframe_insert('rotation_quaternion',frame=fr)
def bow(k,t):
    if 'bow' not in K: return M()
    who=m[k]['who']; r=K['bow'](who,t)
    if r is None: return M()
    piv,ax,an,dv=r; piv=V(piv); return M.Translation(piv+V(dv))@M.Rotation(an,4,V(ax))@M.Translation(-piv)
def place(f):
    t=f/24; i=pose(t); L=set(c.F[max(0,min(int(i),len(c.F)-1))]['L'])
    for k,(o,first,skin) in c.OB.items():
        vis=k in L and k not in OFFC and k not in K.get('off',[]); o.hide_render=not vis
        if not vis: continue
        o.rotation_mode='QUATERNION'; o.animation_data_clear(); car=k in cs or ride
        if skin:
            P=vertsat(k,i); P=HEM[k](P) if k in HEM else spoken(k,P,t); P=seated(k,P,t) if 'sway' in K and k in men else P; o.data.vertices.foreach_set('co',P.astype(f4).ravel()); o.data.update(); X0=(extra(t) if car else M())@bow(k,t)
            for j in(-1,0,1):
                if j==0: mm=X0
                else:
                    Pj=vertsat(k,pose((f+j)/24)); Pj=P if Pj is None else seated(k,Pj,(f+j)/24) if 'sway' in K and k in men else Pj; mm=M.Translation(V((Pj.mean(0)-P.mean(0)).tolist()))@X0
                o.matrix_world=mm; o.keyframe_insert('location',frame=f+j); qk(o,f+j)
        else:
            for j in(-1,0,1):
                tj=(f+j)/24; mm=onhead(HEADK[k],pose(tj)) if k in HEADK else interp(k,pose(tj)); mm=interp(k,i) if mm is None else mm; mm=(seat(k,tj) if 'sway' in K else bow(k,tj))@mm if k in men else mm; o.matrix_world=(extra(tj)@mm) if car else mm; o.keyframe_insert('location',frame=f+j); qk(o,f+j)
    co.animation_data_clear()
    for j in(-1,0,1): p,q,fov,fd=look((f+j)/24); co.location=p; co.rotation_quaternion=q; co.keyframe_insert('location',frame=f+j); qk(co,f+j)
    p,q,fov,fd=look(t); cam.lens=18/math.tan(math.radians(fov)/2); cam.dof.focus_distance=fd; cam.dof.aperture_fstop=K.get('stop',5.6); blasts(t)
    for k,h in HR:
        P=vertsat(k,i); H,o_,_r=headM(k,P); A=M(H.tolist()).to_4x4(); A.translation=V(o_.tolist()); h.matrix_world=A@M(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
    for k,L_ in LD: lidset(L_,onhead(k,i),K['lids'](t),vertsat(k,i),np.fromfile(f'{c.D}/{k}.rest',f4).reshape(-1,3)[c.OB[k][1]])
    for h_ in NH:
        k=h_.k; vis=k in L; h_.show(vis)
        if not vis: continue
        o=h_.H.ob; o.rotation_mode='QUATERNION'; o.animation_data_clear(); car=k in cs or ride
        for j in(-1,1,0):
            tj=(f+j)/24; P=vertsat(k,pose(tj)); P=vertsat(k,i) if P is None else P; P=seated(k,P,tj) if 'sway' in K else P; o.matrix_world=h_.set(P,(extra(tj) if car else M())@bow(k,tj),tj); o.keyframe_insert('location',frame=f+j); qk(o,f+j)
        for q,hh,h,Y in ST:
            if q!=k: continue
            h.hide_render=False; h.data.vertices.foreach_set('co',(Y+h_.shift(Y)).astype(f4).ravel()); h.data.update(); h.parent=o; h.matrix_parent_inverse=M(); h.matrix_basis=M()
    for q,hh,h,Y in ST:
        if q not in L: h.hide_render=True
    cars(f)
    if 'each' in K: K['each'](t,f)
HR=[]; ST=[]; HEM={}; HEADK={}; LD=[]
def onhead(k,i):
    P=vertsat(k,i)
    if P is None: return None
    H,o_,_r=headM(k,P); A=M(H.tolist()).to_4x4(); A.translation=V(o_.tolist()); return A@M(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
exec(open(RD+'/newhead.py').read())
if 1:
    from kit import norod,strap,hem
    for k in [q for q in men if 'person' in m[q]['name'] and m[q]['skin']]:
        who=m[k]['who']; near=any(f in who for f in K.get('faces',[])); h_=On(k,near); NH.append(h_); ST.append((k,h_)+strap(c,k,.0022,h_.H.bv))
        for q in men:
            a=m[q]
            if a['who']!=who: continue
            if 'collar' in a['name']: HEM[q]=hem(c,q)
            if a['m'].get('rough')==.9 and not a['skin'] and np.fromfile(f'{c.D}/{q}.pos',f4).reshape(-1,3)[:,1].max()>1.8: norod(c,q); HEADK[q]=k
            if a['m'].get('rough')==.58: K.setdefault('off',[]).append(q)
if 0 and K.get('faces'):
    from hair import hairs; from kit import norod,strap,hem,lids,lidset
    for who in K['faces']:
        k=okey(who); HR.append((k,hairs(c,k,who))); ST.append((k,who)+strap(c,k,.0022 if who=='Олесь' else .0045))
        if K.get('lids'): LD.append((k,lids(c)))
        for q in men: # the old moustache of plates
            a=m[q]
            if who in a['who'] and 'collar' in a['name']: HEM[q]=hem(c,q)
            if who in a['who'] and a['m'].get('rough')==.9 and not a['skin'] and np.fromfile(f'{c.D}/{q}.pos',f4).reshape(-1,3)[:,1].max()>1.8: norod(c,q); HEADK[q]=k
            if who in a['who'] and a['m'].get('rough')==.58 and np.fromfile(f'{c.D}/{q}.pos',f4).reshape(-1,3)[:,2].min()>0: K.setdefault('off',[]).append(q)
if 0:
    from kit import norod,strap,hem,neckskin
    for k in [q for q in men if 'person' in m[q]['name']]:
        who=m[k]['who']; neckskin(c,k); ST.append((k,who)+strap(c,k,.0035))
        for q in men:
            a=m[q]
            if a['who']!=who: continue
            if 'collar' in a['name']: HEM[q]=hem(c,q)
            if a['m'].get('rough')==.9 and not a['skin'] and np.fromfile(f'{c.D}/{q}.pos',f4).reshape(-1,3)[:,1].max()>1.8: norod(c,q); HEADK[q]=k
if 'slump' in K:
    from slump import Slump
    ACT=(Slump(lambda x,z:w.h(np.asarray(x),np.asarray(z)),c.F,[k for k in men if 'Олесь' in m[k]['who'] and not m[k]['skin'] and m[k]['m'].get('rough')!=.35 and m[k]['m'].get('rough')!=.58]),0)
if 'act' in K:
    from roll import Roll
    kd={k:(13 if m[k]['m'].get('rough')==.35 else None) for k in men if 'Олесь' in m[k]['who'] and not m[k]['skin']}
    ACT=(Roll(lambda x,z:w.h(np.asarray(x),np.asarray(z)),c.F,0,K['act'],kd,lift=lambda i:lift(ol(),i)),K['act'])
if 'init' in K: K['init']()
sc.cycles.max_bounces=5; sc.cycles.diffuse_bounces=2; sc.cycles.volume_bounces=1; sc.cycles.transparent_max_bounces=10; sc.cycles.adaptive_threshold=.05; sc.cycles.sample_clamp_indirect=3; sc.cycles.sample_clamp_direct=0
for a,v in(('volume_step_rate',float(os.environ.get('VSTEP','6'))),('volume_max_steps',int(os.environ.get('VMAX','48'))),('volume_biased',True)):
    try: setattr(sc.cycles,a,v)
    except Exception as e: print(a,e)
vl=sc.view_layers[0]; vl.use_pass_z=True; sc.render.use_motion_blur=True; sc.render.motion_blur_shutter=.42; im=sc.render.image_settings
try: im.media_type='MULTI_LAYER_IMAGE'
except Exception as e: print(e)
im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'; im.exr_codec='DWAA' if 'DWAA' in im.bl_rna.properties['exr_codec'].enum_items.keys() else 'ZIP'; sc.frame_start=-5; sc.frame_end=2000
n=int(round(K['d']*24)); L=range(n) if FRS=='all' else range(0,n,2) if FRS=='even' else [int(x) for x in FRS.split(',')]; os.makedirs(os.path.dirname(OUT) or '.',exist_ok=True); print('built',round(time.time()-T0,1),flush=True)
if os.environ.get('BORDER'): # only a strip of the picture: x0,x1,y0,y1 in parts, y from below
    sc.render.use_border=True; sc.render.use_crop_to_border=False; r_=sc.render; r_.border_min_x,r_.border_max_x,r_.border_min_y,r_.border_max_y=[float(x) for x in os.environ['BORDER'].split(',')]
DONE_=0   # Blender keeps memory from every frame and slows down: after a batch the queue starts it anew
for f in L:
    fn=f'{OUT}{f:04d}.exr'
    if os.path.exists(fn) and FRS in('all','even'): continue
    t1=time.time(); place(f); sc.frame_set(f); sc.render.filepath=fn; bpy.ops.render.render(write_still=True); print('done',CUT,f,round(time.time()-t1,1),flush=True); DONE_+=1
    if DONE_>=int(os.environ.get('BATCH','9999')): sys.exit(0)
