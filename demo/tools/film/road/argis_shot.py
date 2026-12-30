# argis_shot.py OUT_ W SPP frames|all : Argis's face as a part of the film. From the eye out to the face, then round behind him, along the path the camera of the game takes
import sys,os; A=sys.argv[:]; LIST=[f for f in range(160) if f>=84 or 56<=f<=68 or f%2==0]
if A[4]=='all' and all(os.path.exists(f'{A[1]}{f:04d}.png') for f in LIST): sys.exit(0)
sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/rd'); from cast import *; import head as HD,hand3,time,json; from scipy.spatial import cKDTree
OUT,W,SPP,FR=A[1],int(A[2]),min(7,int(A[3])),A[4]; T0=time.time(); w=World(RD+'/ka',W,SPP); c=Cast(w); J=w.J; D=w.D; sc=w.sc; N,setp=w.g['N'],w.g['setp']; TR=json.load(open(D+'/terrain.json')); CM=np.array([[q if q is not None else 0 for q in r] for r in json.load(open(D+'/cams.json'))]); FS=[q['f'] for q in J['frames']]; TT=[q['t'] for q in J['frames']]
AG='macrodetails/caucasian-male-%s'; src=open('/home/user/repos/volyaukr/demo/tools/hero/argis.py').read(); AGE=AG; exec(src[src.index("HD.WHO['Аргіс']"):src.index('import world as WL')]); link=w.col.objects.link
bl=lambda P:np.stack([P[...,0],-P[...,2],P[...,1]],-1).astype(f4)
def at(k,t):
    """points of a mesh of the game at time t, between the frames taken"""
    if not J['meta'][k]['skin']: return None
    i=int(np.clip(np.searchsorted(TT,t)-1,0,len(TT)-2)); u=float(np.clip((t-TT[i])/(TT[i+1]-TT[i]),0,1)); L=lambda f:np.fromfile(f'{D}/{k}.{f}.pos',f4).reshape(-1,3); return L(FS[i])*(1-u)+L(FS[i+1])*u
def cam(t): return np.array([np.interp(t,CM[:,0],CM[:,i]) for i in range(1,8)])
# ---- the head
H=HD.Head('Аргіс',link,5.05,1.75); H.dirt=.13; R0=np.array(H.brow); O_=HD.Head('Олесь',link,5.05,1.75); DB=float(np.polyval(H.brow,.034)-np.polyval(O_.brow,.034)); bpy.data.objects.remove(O_.ob); tm,to=HD.teeth(N,setp); sk=HD.skin(N,H,setp).m; [H.me.materials.append(m) for m in(sk,sk,tm,to)]; HD.eyes(N,H,setp,link)
hs=open(RD+'/head.py').read(); hs=hs[hs.index('class Hair:'):]; import re; hs=hs.replace('cen=1.7112','cen=1.7112+%f'%DB); exec(compile(hs,'hair','exec'),HD.__dict__); hair=HD.Hair(H,link,helmet=True); print('brow',DB)
q_=H.F; far_=np.array([(H.X[list(f),1].max()<1.462) or (np.abs(H.X[list(f),0]).max()>.098 and H.X[list(f),1].min()<1.53) for f in q_]); no_=N('none'); tr_=no_.add('ShaderNodeBsdfTransparent'); no_.k(tr_.outputs[0],next(x for x in no_.n if x.type=='OUTPUT_MATERIAL').inputs[0]); H.me.materials.append(no_.m); mi_=np.empty(len(q_),np.int32); H.me.polygons.foreach_get('material_index',mi_); mi_[far_]=4; H.me.polygons.foreach_set('material_index',mi_); print('cut',int(far_.sum()))
def neck(P): Q=P.copy(); t=np.clip((1.500-Q[:,1])/.05,0,1); Q[:,0]*=1-.22*t; Q[:,2]=-.03+(Q[:,2]+.03)*(1-.22*t); return Q
FC='m28'; RF=np.fromfile(f'{D}/{FC}.rest',f4).reshape(-1,3); HM=RF[:,1]>1.61; XN=neck(H.X); tr=cKDTree(RF); dn,jn=tr.query(XN,k=4); wn=1/(dn+1e-4); wn/=wn.sum(1)[:,None]; he=np.clip((XN[:,1]-1.545)/.05,0,1)[:,None]
def fit(P):
    a,b=RF[HM],P[HM]; ca,cb=a.mean(0),b.mean(0); U,S,Vt=np.linalg.svd((a-ca).T@(b-cb)); d=np.sign(np.linalg.det(Vt.T@U.T)); R=Vt.T@np.diag([1,1,d])@U.T; s=(S*[1,1,d]).sum()/((a-ca)**2).sum(); return R,s,cb-s*R@ca
def head(t):
    P=at(FC,t); R,s,o=fit(P); q=((t-1.0)%30); lid=max(0,1-abs(t-2.55)/.10); e={}
    if lid>0: e['shutL']=e['shutR']=min(1,lid*1.25)
    e['open']=.006+.005*math.sin(t*1.7); loc=(P-o)@R/s-RF; dl=(loc[jn]*wn[:,:,None]).sum(1)*(1-he); Y=H.pose(**e)+(XN-H.X)+dl; H.me.vertices.foreach_set('co',H.bl(Y).ravel()); H.me.update(); hair.set(e,(XN-H.X)+dl); g=.012*math.sin(t*.9); HD.gaze(H,g,.010*math.sin(t*1.3+1)); C=np.eye(4); C[:3,:3]=R*s; C[:3,3]=o; K=np.array(C4); H.ob.matrix_world=M((K@C@K.T).tolist()); return R,s,o
# ---- beard, moustache and the long hair: the locks of the game taken apart into single hairs
def locks():
    k='m30'; P=np.fromfile(f'{D}/{k}.rest',f4).reshape(-1,3); I=np.fromfile(f'{D}/{k}.idx',np.uint32).reshape(-1,3).astype(int); par=np.arange(len(P))
    def fd(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for t in I: a=fd(t[0]); par[fd(t[1])]=a; par[fd(t[2])]=a
    r=np.array([fd(i) for i in range(len(P))]); o=np.argsort(r,kind='stable'); _,st=np.unique(r[o],return_index=True); L=[]
    for g in np.split(o,st[1:]):
        g=np.sort(g)
        if len(g) in(8,14): L.append(g.reshape(-1,2))
    return L,P
LK,LP=locks(); rg=np.random.default_rng(4); SR=[]; NP=[]
def bez(C,n):
    """a smooth line through the points of a lock"""
    from scipy.interpolate import CubicSpline; u=np.linspace(0,1,len(C)); return CubicSpline(u,C,axis=0,bc_type='natural')(np.linspace(0,1,n))
for g in LK:
    a,b=LP[g[:,0]],LP[g[:,1]]; wd=np.linalg.norm(b[0]-a[0]); long=len(g)==7; n=(150 if long else (70 if wd<.0065 else 64)); SR.append(dict(g=g,n=n,long=long,u=rg.uniform(-.62,.62,n),v=rg.normal(0,.20 if long else .30,n),e=np.where(rg.random(n)<.85,rg.uniform(.80,1.05,n),rg.uniform(.45,.8,n)),ph=rg.uniform(0,6.3,(n,2)),am=rg.gamma(2,.0011 if long else .0005,n),fr=rg.uniform(5,11,n) if long else rg.uniform(3,7,n),cl=rg.uniform(.25,.8,n),foc=rg.integers(0,3,n)))
    NP+= [14 if long else 8]*n
hc=bpy.data.hair_curves.new('locks'); hc.add_curves(NP); rad=[]
for s in SR:
    m=14 if s['long'] else 8; t=np.linspace(0,1,m); rad.append(np.tile((.000052 if s['long'] else .000060)*(1-.65*t**2),s['n']))
hc.attributes.new('radius','FLOAT','POINT').data.foreach_set('value',np.concatenate(rad).astype(f4)); lo=bpy.data.objects.new('locks',hc); link(lo); hc.materials.append(hair.hc.materials[0])
def hm(m):
    b=next(x for x in m.node_tree.nodes if x.type=='BSDF_HAIR_PRINCIPLED'); b.inputs['Melanin'].default_value=.79; b.inputs['Melanin Redness'].default_value=.58; b.inputs['Roughness'].default_value=.36; b.inputs['Random Color'].default_value=.45
hm(hair.hc.materials[0])
tp=np.array([q[-1] for q in hair.P]); rt=np.array([q[0] for q in hair.P]); bad_=(np.minimum(tp[:,1],rt[:,1])<1.7068)&(rt[:,1]>1.700)&(rt[:,1]<1.725)&(np.abs(rt[:,0])<.052)&(rt[:,2]>.05)&(np.array([len(q) for q in hair.P])==6)&(np.array([b==0 for b in hair.B])); hair.R=[q*(0 if z else 1) for q,z in zip(hair.R,bad_)]; hair.hc.attributes['radius'].data.foreach_set('value',np.concatenate(hair.R).astype(f4)); print('stray',int(bad_.sum()))
def hairs(t):
    P=at('m30',t); out=[]; wind=math.sin(t*1.7)*.5+math.sin(t*2.9+1)*.3
    for s in SR:
        g=s['g']; m=14 if s['long'] else 8; a,b=bez(P[g[:,0]],m),bez(P[g[:,1]],m); C=(a+b)/2; S=b-a; T=np.gradient(C,axis=0); Nn=np.cross(T,S); Nn/=np.linalg.norm(Nn,axis=1)[:,None]+1e-9; w0=np.linalg.norm(S,axis=1)[0]; k=np.linspace(0,1,m); fo=(s['foc']-1)*.34; e=s['e']
        kk=k[None]*e[:,None]; i=np.minimum((kk*(m-1)).astype(int),m-2); f=kk*(m-1)-i; f=f[...,None]; Ci=C[i]*(1-f)+C[i+1]*f; Si=S[i]*(1-f)+S[i+1]*f; Ni=Nn[i]
        u=s['u'][:,None]*(1-s['cl'][:,None]*kk)+fo[:,None]*s['cl'][:,None]*kk; am=s['am'][:,None]*kk; x1=am*np.sin(kk*s['fr'][:,None]+s['ph'][:,:1]); x2=am*np.cos(kk*s['fr'][:,None]*.8+s['ph'][:,1:]); lift=(s['v'][:,None]*w0*.5*(1-.4*kk))+w0*.10+(.0008 if not s['long'] else .0015)
        Q=Ci+Si*u[...,None]+Ni*(lift+x2)[...,None]*sgn(Ni,C,i)+Si/(np.linalg.norm(Si,axis=2)[...,None]+1e-9)*x1[...,None]
        if s['long']: Q=Q+np.array([math.cos(.9),0,-math.sin(.9)])*(kk**2*.004*wind)[...,None]
        out.append(Q.reshape(-1,3))
    hc.attributes['position'].data.foreach_set('vector',bl(np.concatenate(out)).ravel()); hc.update_tag()
HC=[None]
def sgn(Ni,C,i): return np.sign(((C[i]-HC[0])*Ni).sum(2))[...,None]
# ---- clothes, horse, harness: the things of the game with threads, felt and hide
import bpy as B_
def pic(n,name,cs):
    i=B_.data.images.get(name+cs) or B_.data.images.load(f'{D}/{name}.png'); i.name=name+cs; i.colorspace_settings.name=cs; x=n.add('ShaderNodeTexImage',image=i); return x
def cloth(k):
    m=J['meta'][k]; q=m['m']; n=c.N('w'+k); b=n.b; P=n.n['Geo'].outputs['Position']; col=q['color']
    def nz(sc,de=4,st=None):
        t=n.add('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc; t.inputs['Detail'].default_value=de; v=P
        if st: mp=n.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=st; n.k(P,mp.inputs[0]); v=mp.outputs[0]
        n.k(v,t.inputs['Vector']); return t.outputs[0]
    if q['map']: base=n.mixc(tuple(0 for _ in range(3)),pic(n,q['map'],'sRGB').outputs[0],1.); mu=n.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mu.inputs[0].default_value=1; n.k(base,mu.inputs[6]); mu.inputs[7].default_value=(*col,1); base=mu.outputs[2]
    elif os.path.exists(f'{D}/{k}.col'): base=n.add('ShaderNodeAttribute',attribute_name='Col').outputs['Color']   # already with the colour of the material
    else: base=n.mixc(tuple(col),tuple(x*.75 for x in col),nz(40))
    nr=None
    if q['nrm']: nm=n.add('ShaderNodeNormalMap'); nm.inputs[0].default_value=1.; n.k(pic(n,q['nrm'],'Non-Color').outputs[0],nm.inputs[1]); nr=nm.outputs[0]
    nm_=m['name']; r=q['rough']; mt=q['metal']; b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=mt or 0
    if 'felt' in nm_: base=n.mixc(base,(.20,.17,.14),n.ramp(nz(55,6),[(.45,0),(.75,.45)])); nr=n.bump(nz(900,5),.6,.0010,n.bump(nz(120,6),.5,.0022)); setp(b,Sheen_Weight=.55,Sheen_Roughness=.5)
    elif 'caftan' in nm_ or 'trousers' in nm_: nr=n.bump(nz(1500,3),.45,.0005,n.bump(nz(230,6),.40,.0012,nr) if nr else n.bump(nz(230,6),.4,.0012)); base=n.mixc(base,(.07,.05,.035),n.ramp(nz(16,6),[(.52,0),(.8,.45)])); setp(b,Sheen_Weight=.22)
    elif 'gold' in nm_ or (mt or 0)>.4: b.inputs['Metallic'].default_value=1; base=n.mixc((.72,.45,.17),(.36,.19,.06),n.ramp(nz(70,6),[(.45,0),(.72,.8)])); b.inputs['Roughness'].default_value=.30; nr=n.bump(nz(240,4),.35,.0006)
    elif m['mat']=='coat': nr=n.bump(nz(420,4,(1,1,.25)),.5,.0012); b.inputs['Roughness'].default_value=.46; base=n.mixc(base,(.03,.015,.008),n.ramp(nz(9,5),[(.5,0),(.8,.35)]))
    elif 'skin' in nm_: setp(b,Subsurface_Weight=.15,Subsurface_Scale=.005); b.inputs['Roughness'].default_value=.5; nr=n.bump(nz(900,3),.3,.0004,nr) if nr else None
    else: nr=n.bump(nz(180,5),.4,.0010,nr) if nr else n.bump(nz(180,5),.4,.0010)
    if nm_=='hero_skin':   # what shows between the coat and its collar is the shirt under it
        x=n.add('ShaderNodeSeparateXYZ'); n.k(P,x.inputs[0]); mt_=w.math; X,Y,Z=x.outputs; q2=mt_(n,'SQRT',mt_(n,'ADD',mt_(n,'POWER',mt_(n,'ABSOLUTE',X),2.),mt_(n,'POWER',mt_(n,'ABSOLUTE',mt_(n,'ADD',Z,.03)),2.))); k_=mt_(n,'MULTIPLY',mt_(n,'GREATER_THAN',q2,.093),mt_(n,'LESS_THAN',mt_(n,'ABSOLUTE',X),.42)); base=n.mixc(base,(.105,.020,.018),k_); b.inputs['Subsurface Weight'].default_value=.05
    n.k(base,b.inputs['Base Color']); nr is not None and n.k(nr,b.inputs['Normal']); return n.m
SKIP={'m28','m29','m30','m31'}|set(os.environ.get('HIDE','').split(',')); OBJ={}
for k,m in J['meta'].items():
    if k in SKIP: continue
    if m['name']=='' and not m['skin'] and m['m'].get('inst'): # small plates: every copy its own
        pass
    o,R,T=c.load(k); me=o.data; me.materials.append(cloth(k)); OBJ[k]=(o,c.OB[k][1])
    if m['skin']: s=o.modifiers.new('s','SUBSURF'); s.levels=0; s.render_levels=(2 if m['name'].startswith('hero') else 1); s.boundary_smooth='PRESERVE_CORNERS' if hasattr(s,'boundary_smooth') else 'ALL'
    else:
        me.set_sharp_from_angle(angle=math.radians(40)); mx=J['frames'][0]['M'][k]; 
        if m['m'].get('inst'):
            im=np.fromfile(f'{D}/{k}.im',f4).reshape(-1,16); o.hide_render=True
            for z in im: q=o.copy(); link(q); q.hide_render=False; OBJ[k+str(id(q))]=(q,('i',k,z))
TIP=lambda n,v: w.math(n,'POWER',w.math(n,'SUBTRACT',1.,v) if MFLIP else v,1.6)
def mane():
    """the mane: the cards of the game cut into hairs, by the triangles they are made of"""
    global MFLIP; k='m1'; o=OBJ[k][0]; UVm=np.fromfile(f'{D}/{k}.uv',f4).reshape(-1,2); Rm=np.fromfile(f'{D}/{k}.rest',f4).reshape(-1,3); print('mane uv',UVm.min(0),UVm.max(0),'v~y',np.corrcoef(UVm[:,1],Rm[:,1])[0,1]); MFLIP=not ((np.corrcoef(UVm[:,1],Rm[:,1])[0,1]>0)==(not J['tex'].get('x',{}).get('flip',False))); o.data.materials.clear(); n=c.N('mane'); b=n.b; b.inputs['Base Color'].default_value=(.016,.009,.006,1); b.inputs['Roughness'].default_value=.6
    uv=n.add('ShaderNodeUVMap'); x=n.add('ShaderNodeSeparateXYZ'); n.k(uv.outputs[0],x.inputs[0]); mt=w.math; U_,V_=x.outputs[0],x.outputs[1]; mp=n.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,.035,1); n.k(uv.outputs[0],mp.inputs[0]); q=n.add('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=float(os.environ.get('MS','60')); q.inputs['Detail'].default_value=3; n.k(mp.outputs[0],q.inputs['Vector']); tip=TIP(n,V_); a=n.ramp(mt(n,'SUBTRACT',q.outputs[0],mt(n,'MULTIPLY',tip,.42)),[(.30,0),(.36,1)]); n.k(a,b.inputs['Alpha']); n.k(n.mixc((.010,.006,.004),(.045,.026,.016),q.outputs[0]),b.inputs['Base Color']); o.data.materials.append(n.m)
mane()
NOI={}
def things(t):
    fr=J['frames'][int(np.clip(round(np.interp(t,TT,range(len(TT)))),0,len(TT)-1))]
    for k,(o,first) in OBJ.items():
        if isinstance(first,tuple): _,k0,z=first; o.matrix_world=gm(fr['M'][k0])@M([[float(z[j*4+i]) for j in range(4)] for i in range(4)]); continue
        P=at(k,t)
        if P is None: o.matrix_world=gm(fr['M'][k]); continue
        X_=bl(P[first]); nm_=J['meta'][k]['name']
        if nm_ in('hero_skin','hero_caftan','hero_trim'): no=np.empty(len(X_)*3,f4); o.data.vertices.foreach_set('co',X_.ravel()); o.data.update(); no=np.array([v.normal[:] for v in o.data.vertices],f4) if NOI.get(k) is None else NOI[k]; NOI[k]=no; hi=(X_[:,2]>2.0)[:,None]; X_=X_+no*hi*{'hero_skin':-.012,'hero_caftan':.002,'hero_trim':.004}[nm_]
        o.data.vertices.foreach_set('co',X_.astype(f4).ravel()); o.data.update()
# ---- the steppe of September behind him
from scipy.interpolate import RectBivariateSpline as RB
Hn=np.array(TR['H'],f4).reshape(161,161); Hf=np.array(TR['F'],f4).reshape(101,101); gn=RB(np.linspace(-40,40,161),np.linspace(-40,40,161),Hn); gf=RB(np.linspace(-1000,1000,101),np.linspace(-1000,1000,101),Hf,kx=1,ky=1); ht=lambda x,z:np.where((abs(x)<40)&(abs(z)<40),gn.ev(np.clip(z,-40,40),np.clip(x,-40,40)),gf.ev(z,x)-.02)
def ground():
    g=np.linspace(-1,1,420); q=np.sign(g)*(np.abs(g)**3.2)*980+g*14; X,Z=np.meshgrid(q,q); Y=ht(X,Z)+.05*(fb(X,Z,.8)-.5)*(np.hypot(X,Z)<200); n=w.mat('steppe'); a,r,nm=w.scan(n,'farm_soil' if os.path.isdir(TX+'farm_soil') else 'brown_mud_02',2.4); mt=w.math; geo=n.n.get('Geo'); far=n.add('ShaderNodeCameraData').outputs['View Distance']
    dry=n.mixc((.26,.185,.085),(.40,.30,.145),n.ramp(n.noise(.35,6),[(.38,0),(.62,1)])); dry=n.mixc(dry,(.15,.14,.065),n.ramp(n.noise(.045,5),[(.48,0),(.66,.8)])); cc=n.mixc(a,dry,n.ramp(n.noise(5,6),[(.30,.45),(.55,.95)])); n.k(cc,n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value=1; n.k(n.bump(n.noise(14,7),.9,.05),n.b.inputs['Normal'])
    o=w.grid('steppe',X,Z,Y,[haze(n)]); return o
HZ=(.86,.60,.37)
def haze(n):
    """air: what is far fades into the light over the edge of the steppe"""
    out=next(x for x in n.n if x.type=='OUTPUT_MATERIAL'); e=n.add('ShaderNodeEmission'); e.inputs[0].default_value=(*HZ,1); e.inputs[1].default_value=1.05; mx=n.add('ShaderNodeMixShader'); d=n.add('ShaderNodeCameraData').outputs['View Distance']; k=_exp(n,d); n.k(k,mx.inputs[0]); n.k(n.b.outputs[0],mx.inputs[1]); n.k(e.outputs[0],mx.inputs[2]); n.k(mx.outputs[0],out.inputs[0]); return n.m
def _exp(n,d): mt=w.math; return mt(n,'SUBTRACT',1.,mt(n,'EXPONENT',mt(n,'MULTIPLY',d,-1/420.)))
ground()
def grass():
    N2=FD+'/cc0/polyhaven-models-nature-2/'; A_=w.gltf(N2+'grass_medium_02/1k/grass_medium_02_1k.gltf',1.0,1.15); r=np.random.RandomState(5); k=26000; a=r.rand(k)*6.283; q=2.2+r.rand(k)**.62*70; x=np.sin(a)*q; z=np.cos(a)*q; back=(x*-.867+z*-.497)>-8; ok=back&(r.rand(k)<.25+.9*fb(x,z,.18,4)); x,z=x[ok],z[ok]; y=ht(x,z)-.02; m=len(x); print('grass',m)
    for o in A_:
        for mt_ in o.data.materials:
            for nd in mt_.node_tree.nodes:
                if nd.type=='BSDF_PRINCIPLED' and nd.inputs['Base Color'].links:
                    s=nd.inputs['Base Color'].links[0].from_socket; h=mt_.node_tree.nodes.new('ShaderNodeMix'); h.data_type='RGBA'; h.blend_type='MIX'; h.inputs[0].default_value=.72; mt_.node_tree.links.new(s,h.inputs[6]); h.inputs[7].default_value=(.36,.25,.095,1); mt_.node_tree.links.new(h.outputs[2],nd.inputs['Base Color'])
    w.scatter('grass',A_,np.stack([x,-z,y],1),np.stack([r.normal(0,.12,m),r.normal(0,.12,m),r.rand(m)*6.28],1),(1.0+1.5*r.rand(m)**1.5),r.randint(0,len(A_),m))
if not os.environ.get('NOGRASS'): grass()
# the evening light of the game: the sun low behind his shoulder, the sky before his face
S=np.array(TR['sun']); sd=V((S[0],-S[2],S[1])); W_=bpy.data.worlds.new('w'); sc.world=W_; W_.use_nodes=True; t_=W_.node_tree; bg=next((n for n in t_.nodes if n.type=='BACKGROUND'),None) or t_.nodes.new('ShaderNodeBackground'); ow=next((n for n in t_.nodes if n.type=='OUTPUT_WORLD'),None) or t_.nodes.new('ShaderNodeOutputWorld'); t_.links.new(bg.outputs[0],ow.inputs[0]); tc=t_.nodes.new('ShaderNodeTexCoord'); sx=t_.nodes.new('ShaderNodeSeparateXYZ'); t_.links.new(tc.outputs['Generated'],sx.inputs[0]); rp=t_.nodes.new('ShaderNodeValToRGB'); t_.links.new(sx.outputs[2],rp.inputs[0]); E_=rp.color_ramp.elements; E_[0].position=.0; E_[0].color=(1.0,.68,.40,1); E_[1].position=.55; E_[1].color=(.20,.32,.52,1)
for p_,q_ in((.06,(.92,.68,.46,1)),(.20,(.50,.54,.60,1))): e=E_.new(p_); e.color=q_
nz_=t_.nodes.new('ShaderNodeTexNoise'); nz_.inputs['Scale'].default_value=2.2; nz_.inputs['Detail'].default_value=7; nz_.inputs['Roughness'].default_value=.58; mp=t_.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,3.6); t_.links.new(tc.outputs['Generated'],mp.inputs[0]); t_.links.new(mp.outputs[0],nz_.inputs['Vector']); cr=t_.nodes.new('ShaderNodeValToRGB'); t_.links.new(nz_.outputs[0],cr.inputs[0]); cr.color_ramp.elements[0].position=.50; cr.color_ramp.elements[0].color=(0,0,0,1); cr.color_ramp.elements[1].position=.72; cr.color_ramp.elements[1].color=(.55,.55,.55,1); mx=t_.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; t_.links.new(cr.outputs[0],mx.inputs[0]); t_.links.new(rp.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(1.0,.80,.62,1); t_.links.new(mx.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=float(os.environ.get('SKY','1.15'))
l=bpy.data.lights.new('sun','SUN'); l.energy=float(os.environ.get('SUN','8')); l.angle=math.radians(1.2); l.color=(1,.70,.40); o=bpy.data.objects.new('sun',l); o.rotation_euler=sd.to_track_quat('Z','Y').to_euler(); link(o)
hd=TR['heading']; fw=V((math.sin(hd),-math.cos(hd),0)); lf=V((math.cos(hd),math.sin(hd),0)); fl=bpy.data.lights.new('fill','AREA'); fl.energy=float(os.environ.get('FILL','36')); fl.size=2.6; fl.color=(1,.86,.72); fo=bpy.data.objects.new('fill',fl); link(fo); p_=V((0,0,2.65))+fw*2.4+lf*1.5+V((0,0,1.3)); fo.location=p_; fo.rotation_euler=(p_-V((0,0,2.6))).to_track_quat('Z','Y').to_euler(); fo.visible_camera=False
q_=V((0,0,2.65))+fw*1.6+lf*.72+V((0,0,.05)); bpy.ops.mesh.primitive_plane_add(size=.62); cto=bpy.context.object; cn=N('catch'); ce=cn.add('ShaderNodeEmission'); ce.inputs[0].default_value=(1,.92,.82,1); ce.inputs[1].default_value=float(os.environ.get('CATCH','30')); cn.k(ce.outputs[0],next(x for x in cn.n if x.type=='OUTPUT_MATERIAL').inputs[0]); cto.data.materials.append(cn.m); cto.location=q_; cto.rotation_euler=(q_-V((.3,-.12,2.64))).to_track_quat('Z','Y').to_euler(); cto.visible_camera=cto.visible_diffuse=cto.visible_shadow=cto.visible_transmission=False; lc=bpy.data.collections.new('eyes_only'); [lc.objects.link(e[0]) for e in H.eyes]; cto.light_linking.receiver_collection=lc; cm=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cm); link(co); sc.camera=co; cm.sensor_fit='VERTICAL'; cm.sensor_height=24; cm.clip_start=.003; cm.clip_end=4000; cm.dof.use_dof=True; co.rotation_mode='QUATERNION'
def view(t,f):
    for j in(-1,0,1):
        q=cam(t+j/24); p=V((q[0],-q[2],q[1])); L=V((q[3],-q[5],q[4])); co.location=p; r=(p-L).to_track_quat('Z','Y'); co.rotation_quaternion=r if j==-1 or r.dot(co.rotation_quaternion)>0 else -r; co.keyframe_insert('location',frame=f+j); co.keyframe_insert('rotation_quaternion',frame=f+j); 
    q=cam(t); cm.lens=12/math.tan(math.radians(q[6])/2); d=float(np.linalg.norm(q[:3]-q[3:6])); e=np.array(H.ob.matrix_world@V((float(H.eL[0]),-float(H.eL[2]+.016),float(H.eL[1])))); p=np.array([q[0],-q[2],q[1]]); L=np.array([q[3],-q[5],q[4]]); a=(L-p)/np.linalg.norm(L-p); fd=float((e-p)@a) if t<4.9 else d; k=float(np.clip((t-3.4)/1.5,0,1)); fd=float((e-p)@a)*(1-k)+max(.2,d-.05)*k; cm.dof.focus_distance=max(.012,fd)+.0045*float(np.clip((2.6-t)/1.2,0,1)); rm=min(.0065,max(.0005,d*.016)); cm.dof.aperture_fstop=max(.4,cm.lens/(2000*rm))
sc.render.resolution_x=W; sc.render.resolution_y=W//2; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=float(os.environ.get('EXP','.55')); sc.render.use_motion_blur=True; sc.render.motion_blur_shutter=.42; sc.render.image_settings.file_format='PNG'; sc.cycles.max_bounces=5; sc.cycles.transparent_max_bounces=12; sc.cycles.adaptive_threshold=.08; sc.cycles.sample_clamp_indirect=3; sc.frame_start=-5; sc.frame_end=400; os.makedirs(os.path.dirname(OUT) or '.',exist_ok=True); [print('eye',round(sum(float(p.normal.dot(p.center.normalized())) for p in e[0].data.polygons)/len(e[0].data.polygons),2),e[0].matrix_world.translation[:]) for e in H.eyes]; print('built',round(time.time()-T0,1),flush=True)
n_=0
for f in(LIST if FR=='all' else [int(x) for x in FR.split(',')]):
    fn=f'{OUT}{f:04d}.png'
    if os.path.exists(fn) and FR=='all': continue
    t1=time.time(); t=f/24; R,s,o_=head(t); HC[0]=R@np.array([0,1.66,-.01])*s+o_; hairs(t); things(t); view(t,f); sc.frame_set(f); sc.render.filepath=fn; bpy.ops.render.render(write_still=True); print('done',f,round(time.time()-t1,1),flush=True); n_+=1
    if n_>=int(os.environ.get('BATCH','999')): break
