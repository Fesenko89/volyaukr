# the new faces. Everything in the resting pose of the game head: metres; x, y up, z forward; Blender gets x,-z,y
import bpy,math,os,sys,numpy as np
from mathutils import Vector as V, Matrix as M
from mathutils.bvhtree import BVHTree
import mh; f4=np.float32
SC=.105; EYE=np.array([0,1.698,.0650]); E=mh.E
AGE='macrodetails/caucasian-male-%s'
WHO={
 'Олесь':dict(mix={AGE%'young':.95,AGE%'old':.05,'macrodetails/universal-male-young-averagemuscle-averageweight':1,'head/head-fat-decr':.45,'head/head-oval':.30,'chin/chin-jaw-drop-decr':.10,'chin/chin-width-decr':.10,'chin/chin-prominent-incr':.25,'cheek/*-cheek-bones-incr':.30,'cheek/*-cheek-inner-decr':.25,'nose/nose-hump-incr':.12,'nose/nose-scale-horiz-decr':.15,'nose/nose-point-width-decr':.2,'mouth/mouth-scale-horiz-incr':.10,'mouth/mouth-upperlip-volume-decr':.15,'eyes/*-eye-height2-incr':.50,'eyes/*-eye-bag-incr':.15,'forehead/forehead-temple-decr':.1,'eyebrows/eyebrows-trans-down':.10},skin=(.53,.315,.215),iris=((.16,.205,.215),(.34,.40,.38)),age=.12,mel=1.0,red=.22),
 'Старший':dict(mix={AGE%'young':.52,AGE%'old':.48,'macrodetails/universal-male-young-averagemuscle-averageweight':1,'head/head-square':.35,'chin/chin-width-incr':.20,'chin/chin-prominent-incr':.2,'nose/nose-hump-incr':.35,'nose/nose-scale-vert-incr':.15,'nose/nose-width2-incr':.2,'nose/nose-point-down':.2,'cheek/*-cheek-bones-incr':.25,'eyes/*-eye-bag-incr':.45,'eyes/*-eye-height2-incr':.55,'eyebrows/eyebrows-trans-down':.20,'mouth/mouth-laugh-lines-in':.35,'mouth/mouth-scale-horiz-incr':.12},skin=(.47,.262,.172),iris=((.115,.070,.035),(.26,.17,.085)),age=.75,mel=.72,red=.32)}
WHO['Боєць']=dict(WHO['Олесь'],mix={**WHO['Олесь']['mix'],'head/head-round':.45,'head/head-oval':0,'nose/nose-hump-incr':0,'nose/nose-scale-vert-decr':.3,'cheek/*-cheek-bones-incr':.05,'chin/chin-width-incr':.3,'chin/chin-width-decr':0},skin=(.55,.33,.23),iris=((.115,.070,.035),(.26,.17,.085)),age=.15,mel=.80)
WHO['інший']=dict(WHO['Старший'],mix={**WHO['Старший']['mix'],AGE%'young':.75,AGE%'old':.25,'head/head-square':0,'head/head-rectangular':.4,'nose/nose-hump-incr':.1},age=.45,mel=.95)
WHO['Водій']=dict(WHO['Старший'],mix={**WHO['Старший']['mix'],AGE%'young':.62,AGE%'old':.38,'head/head-square':0,'head/head-round':.5,'nose/nose-hump-incr':0,'chin/chin-width-incr':.45,'cheek/*-cheek-bones-incr':.05},skin=(.50,.285,.19),iris=((.16,.205,.215),(.34,.40,.38)),age=.55,mel=.85)
WHO['Стрілець']=dict(WHO['Олесь'],mix={**WHO['Олесь']['mix'],'head/head-oval':0,'head/head-rectangular':.5,'nose/nose-scale-vert-incr':.35,'nose/nose-hump-incr':.4,'cheek/*-cheek-bones-incr':.45},skin=(.50,.29,.195),iris=((.115,.085,.05),(.27,.20,.11)),age=.28,mel=.93)
WHO['Лікар']=dict(WHO['Старший'],mix={**WHO['Старший']['mix'],AGE%'young':.62,AGE%'old':.38,'head/head-square':0,'head/head-oval':.3,'nose/nose-hump-incr':.15,'eyebrows/eyebrows-trans-down':.05},skin=(.52,.30,.205),iris=((.115,.085,.05),(.27,.20,.11)),age=.6,mel=.78)
# Олесь as on the site: heavy jaw, low straight brows, brown eyes, long moustache, the shaven head with an oseledets
WHO['Олесь']=dict(mix={AGE%'young':.86,AGE%'old':.14,'macrodetails/universal-male-young-averagemuscle-averageweight':1,'head/head-fat-decr':.62,'head/head-square':.30,'head/head-rectangular':.22,'chin/chin-width-incr':.28,'chin/chin-prominent-incr':.45,'chin/chin-bones-incr':.25,'chin/chin-height-incr':.10,'chin/chin-cleft-incr':.25,'cheek/*-cheek-bones-incr':.26,'cheek/*-cheek-inner-decr':.42,'cheek/*-cheek-volume-decr':.26,'nose/nose-hump-incr':.16,'nose/nose-scale-vert-decr':.18,'nose/nose-scale-horiz-decr':.45,'nose/nose-scale-depth-decr':.40,'nose/nose-volume-decr':.42,'nose/nose-point-width-decr':.30,'nose/nose-nostrils-width-decr':.25,'mouth/mouth-scale-horiz-incr':.12,'mouth/mouth-upperlip-volume-decr':.20,'mouth/mouth-laugh-lines-in':.10,'eyes/*-eye-height2-incr':.12,'eyes/*-eye-bag-incr':.12,'eyes/*-eye-eyefold-down':.45,'forehead/forehead-temple-decr':.15,'eyebrows/eyebrows-trans-down':.42,'eyebrows/eyebrows-trans-forward':.30,'neck/neck-scale-horiz-incr':.35},skin=(.445,.238,.145),iris=((.055,.030,.015),(.135,.072,.034)),age=.20,mel=.97,red=.12,cossack=True)
FA='macrodetails/caucasian-female-%s'
WHO['Лікарка']=dict(mix={FA%'young':.80,FA%'old':.20,'macrodetails/universal-female-young-averagemuscle-averageweight':1,'head/head-oval':.4,'eyes/*-eye-height2-incr':.35,'cheek/*-cheek-bones-incr':.2},skin=(.58,.355,.255),iris=((.10,.15,.11),(.27,.33,.22)),age=.25,mel=.62,red=.35,bare=True)
def spread(mix):
    o={}
    for n,w in mix.items():
        for q in ((n.replace('*','l'),n.replace('*','r')) if '*' in n else (n,)):
            if os.path.exists(f'{mh.MH}/targets/{q}.target'): o[q]=w
            else: print('no shape',q,flush=True)
    return o
EXP={'open':{E+'mouth-open':1},'shutL':{E+'eye-left-closure':1},'shutR':{E+'eye-right-closure':1},'smile':{E+'mouth-corner-puller':1},'part':{E+'mouth-part-later':1},'round':{E+'mouth-pursing':1},'frown':{E+'eyebrows-left-down':1,E+'eyebrows-right-down':1},'worry':{E+'eyebrows-left-inner-up':1,E+'eyebrows-right-inner-up':1},'slit':{E+'eye-left-slit':1,E+'eye-right-slit':1},'up':{E+'eyebrows-left-up':1,E+'eyebrows-right-up':1},'press':{E+'mouth-compression':1},'pain':{E+'mouth-retraction':1}}
def hairline(P):
    x=np.abs(P[:,0]); z=P[:,2]; l=np.where(z>.035,1.768-.004*np.clip((x-.03)/.02,0,1),np.where(z>.008,1.768-.052*np.clip((.035-z)/.020,0,1),np.where(z>-.030,1.716,np.clip(1.716-(-.030-z)*1.4,1.625,9)))); return np.where((x>.066)&(z>.002)&(z<.020),1.672,l)
class Head:
    def __init__(s,who,link,low=5.75,wide=1.9):
        s.who=who; s.W=WHO.get(who,WHO['інший']); P,U,F,FT,G=mh.base(); X=mh.shape(spread(s.W['mix'])); jl=np.unique(np.concatenate([F[i] for i in np.where(G=='joint-l-eye')[0]])); jr=np.unique(np.concatenate([F[i] for i in np.where(G=='joint-r-eye')[0]])); s.o=(X[jl].mean(0)+X[jr].mean(0))/2; s.to=lambda x:(x-s.o)*SC+EYE
        s.eL,s.eR=s.to(X[jl].mean(0)),s.to(X[jr].mean(0)); keep=[i for i in np.where((G=='body')|(G=='helper-lower-teeth')|(G=='helper-upper-teeth')|(G=='helper-tongue'))[0] if min(X[F[i]][:,1])>low and max(abs(X[F[i]][:,0]))<wide]
        idx=np.unique(np.concatenate([F[i] for i in keep])); mp=-np.ones(len(X),int); mp[idx]=np.arange(len(idx)); s.idx=idx; s.X=s.to(X[idx]); s.F=[tuple(int(mp[a]) for a in dict.fromkeys(F[i])) for i in keep]; gi=np.array([{'body':0,'helper-lower-teeth':2,'helper-upper-teeth':2,'helper-tongue':3}[G[i]] for i in keep]); s.D={}
        for n,mix in EXP.items():
            d=np.zeros_like(X)
            for q,w in mix.items(): i,v=mh.target(q); d[i]+=v*w
            s.D[n]=(d[idx]*SC).astype(f4)
        lip=np.zeros(len(X))
        for q in('mouth/mouth-lowerlip-volume-incr','mouth/mouth-upperlip-volume-incr'): i,v=mh.target(q); a=np.linalg.norm(v,axis=1); lip[i]=np.maximum(lip[i],np.clip(a/np.percentile(a,80),0,1))
        me=bpy.data.meshes.new('face_'+who); me.from_pydata(s.bl(s.X).tolist(),[],s.F); me.shade_smooth(); s.me=me; at=lambda n,v: me.attributes.new(n,'FLOAT','POINT').data.foreach_set('value',v.astype(f4)); at('lip',lip[idx]); at('crop',np.clip((s.X[:,1]-hairline(s.X))/.010+.3,0,1)*~((np.abs(s.X[:,0])>.0765)&(s.X[:,2]>-.042)&(s.X[:,2]<.006)&(s.X[:,1]<1.722))); me.attributes.new('rest','FLOAT_VECTOR','POINT').data.foreach_set('vector',s.X.astype(f4).ravel()); inn=np.zeros(len(idx)); 
        # the inside of the mouth: what no ray from outside meets
        body=[f for f,g in zip(s.F,gi) if g==0]; s.bv=BVHTree.FromPolygons([V(v) for v in s.X.tolist()],body)
        me.polygons.foreach_set('material_index',gi.astype(np.int32)); s.ob=bpy.data.objects.new('face_'+who,me); link(s.ob); s.lip=lip[idx]; s.LS={}
        for q,e in(('low','helper-l-eyelashes-1'),('up','helper-l-eyelashes-2')): i=np.unique(np.concatenate([F[a] for a in np.where(G==e)[0]])); Y=s.to(X[i]); r_=np.linalg.norm(Y-s.eL,axis=1); j=r_<np.percentile(r_,38); i=i[j]; s.LS[q]=(Y[j],{n:0 for n in EXP})
        for q,e in(('low','helper-l-eyelashes-1'),('up','helper-l-eyelashes-2')):
            i=np.unique(np.concatenate([F[a] for a in np.where(G==e)[0]])); Y=s.to(X[i]); r_=np.linalg.norm(Y-s.eL,axis=1); i=i[r_<np.percentile(r_,38)]
            for n,mix in EXP.items():
                d=np.zeros_like(X)
                for a,w in mix.items(): u,v=mh.target(a); d[u]+=v*w
                s.LS[q][1][n]=d[i]*SC
        i,v=mh.target(E+'eyebrows-left-up'); a=np.linalg.norm(v,axis=1)**2; Y=s.to(X[i]); k=(Y[:,0]>.010)&(Y[:,2]>.075); s.brow=np.polyfit(Y[k][:,0],Y[k][:,1],2,w=np.sqrt(a[k])+1e-6); print('brow',np.polyval(s.brow,[.015,.03,.045,.055]).round(4),flush=True); b=s.ob.modifiers.new('s','SUBSURF'); b.levels=0; b.render_levels=3; s.body=body
        mth=(np.abs(s.X[:,0])<.03)&(s.X[:,1]>1.60)&(s.X[:,1]<1.645); vis=np.ones(len(s.X)); no=np.empty(len(s.X)*3,f4); me.vertices.foreach_get('normal',no) if hasattr(me.vertices[0],'normal') else None; no=no.reshape(-1,3); no=np.stack([no[:,0],no[:,2],-no[:,1]],1)
        for i in np.where((np.abs(s.X[:,0])<.045)&(s.X[:,1]>1.585)&(s.X[:,1]<1.668)&(s.X[:,2]>.035))[0]:
            h=0
            for d in((0,0,1),(0,.3,1),(0,-.35,1),(.45,0,1),(-.45,0,1)): h+=s.bv.ray_cast(V((s.X[i]+no[i]*.0004).tolist()),V(d).normalized())[0] is None
            vis[i]=h/5
        at('inside',1-np.clip(vis*3,0,1)); s.eyes=[]
    def bl(s,X): return np.stack([X[:,0],-X[:,2],X[:,1]],1).astype(f4)
    def pose(s,**k):
        Y=s.X.copy()
        for n,w in k.items(): Y=Y+s.D[n]*w
        return Y
def skin(N,H,setp):
    """living skin: red where the blood is near, darker lids, blue where he shaves, pores and lines"""
    W=H.W; n=N('face'+H.who); b=n.b; mt=lambda op,a,c=0.,d=None: _m(n,op,a,c,d); g=n.add('ShaderNodeAttribute'); g.attribute_name='rest'; P=g.outputs['Vector']; x=n.add('ShaderNodeSeparateXYZ'); n.k(P,x.inputs[0]); X,Y,Z=x.outputs; ax=mt('ABSOLUTE',X)
    def nz(sc,de=4,ro=.55):
        t=n.add('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc; t.inputs['Detail'].default_value=de; t.inputs['Roughness'].default_value=ro; n.k(P,t.inputs['Vector']); return t.outputs[0]
    def spot(cx,cy,rx,ry,soft=1.):
        a=mt('DIVIDE',mt('SUBTRACT',ax,cx),rx); c=mt('DIVIDE',mt('SUBTRACT',Y,cy),ry); return mt('EXPONENT',mt('MULTIPLY',mt('ADD',mt('MULTIPLY',a,a),mt('MULTIPLY',c,c)),-soft))
    front=n.ramp(Z,[(.02,0),(.055,1)]); m1=nz(38,6,.6); m2=nz(260,4,.6); c=n.mixc(W['skin'],tuple(q*f for q,f in zip(W['skin'],(1.10,1.16,1.18))),n.ramp(m1,[(.35,0),(.68,1)])); red=(W['skin'][0]*.92,W['skin'][1]*.60,W['skin'][2]*.56)
    r=mt('ADD',mt('MULTIPLY',spot(.040,1.655,.020,.016),.50),mt('MULTIPLY',spot(0,1.660,.013,.013),.70)); r=mt('ADD',r,mt('MULTIPLY',spot(.034,1.697,.019,.012),.45)); r=mt('ADD',r,mt('MULTIPLY',spot(0,1.590,.018,.012),.28)); r=mt('ADD',r,mt('MULTIPLY',spot(.085,1.69,.012,.03),.5)); r=mt('MULTIPLY',r,mt('ADD',.55,mt('MULTIPLY',m1,.9))); c=n.mixc(c,red,mt('MINIMUM',r,.85))
    c=n.mixc(c,(W['skin'][0]*.55,W['skin'][1]*.45,W['skin'][2]*.52),mt('MULTIPLY',spot(.029,1.6825,.016,.006),.40)); c=n.mixc(c,(.30,.13,.085),mt('MULTIPLY',n.ramp(m2,[(.56,0),(.70,1)]),.42))
    # the shadow of the razor
    ln=mt('ADD',1.6215,mt('MULTIPLY',mt('SUBTRACT',ax,.026),.95)); sh=n.ramp(mt('MULTIPLY',mt('SUBTRACT',ln,Y),100),[(0,0),(.9,1)]); mu=mt('MULTIPLY',spot(0,1.6455,.027,.006),1.); sh=mt('MINIMUM',mt('ADD',sh,mu),1.); sh=mt('MULTIPLY',mt('MULTIPLY',sh,front if not W.get('bare') else 0.),n.ramp(Y,[(1.535,0),(1.565,1)])); st=n.ramp(nz(1500,1),[(.45,0),(.62,1)]); c=n.mixc(c,(.205,.150,.125),mt('MULTIPLY',sh,mt('ADD',.22,mt('MULTIPLY',st,.22))))
    if W.get('cossack'): cr=n.add('ShaderNodeAttribute'); cr.attribute_name='crop'; c=n.mixc(c,(.155,.118,.100),mt('MULTIPLY',cr.outputs['Fac'],mt('ADD',.42,mt('MULTIPLY',st,.28))))
    lp=n.add('ShaderNodeAttribute'); lp.attribute_name='lip'; lm=mt('MULTIPLY',n.ramp(lp.outputs['Fac'],[(.25,0),(.85,1)]),.52); c=n.mixc(c,(.40,.155,.125) if W['age']<.5 else (.33,.135,.11),lm)
    dirt=mt('MULTIPLY',n.ramp(nz(24,7,.65),[(.50,0),(.72,1)]),getattr(H,'dirt',.34)); c=n.mixc(c,(.085,.062,.045),dirt); n.n_dirt=dirt
    ao=n.add('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=.006; ao.samples=4; ao.only_local=True; c=n.mixc(n.mixc((.17,.055,.035),c,n.ramp(ao.outputs['AO'],[(.15,.35),(.65,1)])),c,.35); ins=n.add('ShaderNodeAttribute'); ins.attribute_name='inside'; c=n.mixc(c,(.16,.035,.028),ins.outputs['Fac']); n.k(c,b.inputs['Base Color'])
    ro=n.ramp(m1,[(.3,.42),(.7,.54)]); oil=mt('ADD',spot(0,1.675,.012,.030),spot(0,1.745,.040,.018)); ro=mt('SUBTRACT',ro,mt('MULTIPLY',oil,.10)); ro=mt('SUBTRACT',ro,mt('MULTIPLY',lm,.10)); ro=mt('ADD',ro,mt('MULTIPLY',dirt,.5)); n.k(ro,b.inputs['Roughness']); setp(b,Subsurface_Weight=.22,Subsurface_Scale=.0050,Subsurface_Radius=(1,.30,.14),Specular_IOR_Level=.46,Coat_Weight=.07,Coat_Roughness=.30)
    # pores; fine net of the skin; lines of the forehead and at the corners of the eyes
    v=n.add('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=1350; v.feature='SMOOTH_F1'; n.k(P,v.inputs['Vector']); po=n.ramp(v.outputs[0],[(.05,0),(.42,1)]); wh=mt('ADD',.35,mt('MULTIPLY',mt('ADD',spot(.022,1.662,.024,.020),spot(0,1.665,.012,.02)),.8)); nr=n.bump(mt('MULTIPLY',po,wh),.55,.00030); nr=n.bump(nz(1100,3),.45,.00035,nr); nr=n.bump(nz(150,6,.65),.50,.0013,nr)
    w=mt('SINE',mt('ADD',mt('MULTIPLY',Y,760),mt('ADD',mt('MULTIPLY',nz(16,3),9),mt('MULTIPLY',mt('COSINE',mt('MULTIPLY',X,60)),1.5)))); w=mt('POWER',mt('ADD',mt('MULTIPLY',w,.5),.5),3.); lnf=mt('MULTIPLY',mt('MULTIPLY',mt('SUBTRACT',1,w),spot(0,1.752,.046,.017,1.2)),W['age']); nr=n.bump(lnf,.75,.0011,nr)
    if W.get('cossack'):
        ca,sa=math.cos(-.95),math.sin(-.95); dx=mt('SUBTRACT',X,-.0490); dy=mt('SUBTRACT',Y,1.6735); al=mt('ADD',mt('MULTIPLY',dx,ca),mt('MULTIPLY',dy,sa)); pe=mt('ADD',mt('SUBTRACT',mt('MULTIPLY',dy,ca),mt('MULTIPLY',dx,sa)),mt('MULTIPLY',mt('SUBTRACT',nz(120,2),.5),.0022)); q=mt('DIVIDE',pe,.00085); sc_=mt('MULTIPLY',mt('EXPONENT',mt('MULTIPLY',mt('MULTIPLY',q,q),-1)),mt('SUBTRACT',1,n.ramp(mt('MULTIPLY',mt('ABSOLUTE',al),100),[(.75,0),(1.0,1)]))); sc_=mt('MULTIPLY',sc_,front)
        fu=mt('DIVIDE',mt('SUBTRACT',ax,mt('ADD',.0052,mt('MULTIPLY',mt('SUBTRACT',Y,1.705),.10))),.0011); fr_=mt('MULTIPLY',mt('EXPONENT',mt('MULTIPLY',mt('MULTIPLY',fu,fu),-1)),spot(0,1.7125,.012,.0085)); nr=n.bump(mt('SUBTRACT',1,mt('ADD',mt('MULTIPLY',sc_,.55),mt('MULTIPLY',fr_,.9))),.8,.0010,nr); cc=b.inputs['Base Color'].links[0].from_socket; cc=n.mixc(cc,(.60,.30,.235),mt('MULTIPLY',sc_,.75)); cc=n.mixc(cc,(.16,.07,.048),mt('MULTIPLY',fr_,.45)); w_=mt('MULTIPLY',mt('ADD',spot(.050,1.668,.022,.013),spot(0,1.672,.010,.022)),mt('MULTIPLY',m1,.42)); cc=n.mixc(cc,(.36,.135,.085),w_); n.k(cc,b.inputs['Base Color'])
    n.k(nr,b.inputs['Normal']); return n
def _m(n,op,a,c=0.,d=None):
    q=n.add('ShaderNodeMath',operation=op)
    for i,v in enumerate((a,c,d)):
        if v is None: continue
        if hasattr(v,'links') or hasattr(v,'node'): n.k(v,q.inputs[i])
        else: q.inputs[i].default_value=float(v)
    return q.outputs[0]
def eyes(N,H,setp,link):
    """the ball with a bulging cornea; iris with its fibres and the dark ring; the wet line"""
    n=N('eye'+H.who); b=n.b; g=n.add('ShaderNodeAttribute'); g.attribute_name='rest'; P=g.outputs['Vector']; x=n.add('ShaderNodeSeparateXYZ'); n.k(P,x.inputs[0]); X,Y,Z=x.outputs; mt=lambda *a:_m(n,*a); r=mt('SQRT',mt('ADD',mt('MULTIPLY',X,X),mt('MULTIPLY',Y,Y))); R=mt('MULTIPLY',r,50.); an=mt('ARCTAN2',Y,X); cb=n.add('ShaderNodeCombineXYZ'); n.k(mt('MULTIPLY',mt('COSINE',an),9),cb.inputs[0]); n.k(mt('MULTIPLY',mt('SINE',an),9),cb.inputs[1]); n.k(mt('MULTIPLY',R,5.6),cb.inputs[2]); t=n.add('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1.6; t.inputs['Detail'].default_value=5; n.k(cb.outputs[0],t.inputs['Vector']); d,l=H.W['iris']
    ir=n.mixc(d,l,n.ramp(t.outputs[0],[(.36,0),(.64,1)])); ir=n.mixc(tuple(q*.9+.03 for q in (d[0]*1.5,d[1]*1.15,d[2]*.7)),ir,n.ramp(R,[(0.1100,0),(0.1800,1)])); ir=n.mixc(ir,(.018,.020,.022),n.ramp(R,[(0.2450,0),(0.2950,.88)])); ir=n.mixc((.002,.002,.002),ir,n.ramp(R,[(0.0975,0),(0.1100,1)])); ve=n.add('ShaderNodeTexNoise'); ve.inputs['Scale'].default_value=330; ve.inputs['Detail'].default_value=6; ve.inputs['Distortion'].default_value=2.2; n.k(P,ve.inputs['Vector']); vs=n.ramp(ve.outputs[0],[(.475,0),(.50,1),(.525,0)]); wh=n.mixc((.56,.50,.455),(.50,.17,.13),mt('MULTIPLY',vs,n.ramp(R,[(0.3250,.05),(0.6000,.55)]))); wh=n.mixc(wh,(.42,.21,.17),n.ramp(R,[(0.4000,0),(0.7000,.55)])); n.k(n.mixc(ir,wh,n.ramp(R,[(0.2825,0),(0.3125,1)])),b.inputs['Base Color']); setp(b,Roughness=.32,Coat_Weight=1,Coat_Roughness=.015,Coat_IOR=1.376,Subsurface_Weight=.12,Subsurface_Scale=.002)
    for e in(H.eL,H.eR):
        nu,nv=48,40; rr=.0157; VV=[];
        for j in range(nv+1):
            a=math.pi*(j/nv)**1.35
            for i in range(nu): f=2*math.pi*i/nu; q=rr+.0011*max(0,1-(a/.46)**2)**1.2; VV.append((q*math.sin(a)*math.cos(f),q*math.sin(a)*math.sin(f),q*math.cos(a)))
        FF=[(j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i)[::-1] for j in range(nv) for i in range(nu)]; me=bpy.data.meshes.new('eye'); me.from_pydata(VV,[],FF); me.shade_smooth(); me.materials.append(n.m); me.attributes.new('rest','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.array(VV,f4).ravel()); o=bpy.data.objects.new('eye',me); link(o); o.parent=H.ob; H.eyes.append((o,e)); 
C4=M(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def gaze(H,yaw=0.,pitch=0.):
    # the ball of the model sits nearer the nose than the middle of the lids: moved out, and the axis a few degrees outward as in life
    for o,e in H.eyes: sg=1 if e[0]>0 else -1; o.matrix_parent_inverse=M(); o.matrix_basis=C4@M.Translation(V((e[0]+sg*.0014,e[1],e[2])))@M.Rotation(yaw+sg*float(os.environ.get('OUT_','.045')),4,'Y')@M.Rotation(.075-pitch,4,'X')
def teeth(N,setp):
    a=N('teeth'); setp(a.b,Roughness=.25,Coat_Weight=.6,Subsurface_Weight=.2,Subsurface_Scale=.002); a.b.inputs['Base Color'].default_value=(.52,.44,.34,1); t=N('tongue'); setp(t.b,Roughness=.35,Subsurface_Weight=.2,Subsurface_Scale=.004); t.b.inputs['Base Color'].default_value=(.32,.085,.07,1); return a.m,t.m

class Hair:
    """every hair on its own: brows, lashes, moustache, stubble or beard, the cropped head. Grown at rest, carried by the skin under the root"""
    def __init__(h,H,link,helmet=True,k=1.,grav=(0,-1,0),floor=None):
        h.H=H; r=h.r=np.random.RandomState(11); h.P=[];h.R=[];h.B=[]; X=H.X; W=H.W; old=W['age']>.5; from scipy.spatial import cKDTree; h.tree=cKDTree(X); bv=H.bv
        T=[]; 
        for f in H.body:
            for a in range(1,len(f)-1): T.append((f[0],f[a],f[a+1]))
        T=np.array(T); A=X[T]; ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1)/2; ce=A.mean(1); nrm=np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]); nrm/=np.linalg.norm(nrm,axis=1)[:,None]+1e-12
        def sample(n,box):
            q=np.where(box(ce))[0]; p=ar[q]/ar[q].sum(); t=q[r.choice(len(q),n,p=p)]; u=r.rand(n,2); u=np.where((u.sum(1)>1)[:,None],1-u,u); b=np.stack([1-u.sum(1),u[:,0],u[:,1]],1); return (A[t]*b[:,:,None]).sum(1),nrm[t],(H.lip[T[t]]*b).sum(1)
        def strand(p,nn,d,L,cu,lift,rad,n=6,off=.0004):
            """a hair keeps to the skin but never goes under it"""
            p=V(p.tolist()); nn=V(nn.tolist()); dd=V(d); dd=(dd-nn*dd.dot(nn)); dd=(dd.normalized()+nn*lift).normalized(); Q=[p-nn*.0004]
            for i in range(n-1):
                dd=(dd+V(cu)/n+V(r.normal(0,.05,3).tolist())).normalized(); q=Q[-1]+dd*L/(n-1); g=bv.find_nearest(q)
                if g[0]: w=g[1]; w=w if w.dot(nn)>0 else -w; q=q+w*max(0,off*(i+1)/n-(q-g[0]).dot(w))
                Q.append(q)
            h.add(np.array([list(q) for q in Q],f4),rad*np.linspace(1,.25,n),0)
        # brows
        P,Nn,_=sample(int((27000 if W.get('cossack') else 16000)*k),lambda c:(np.abs(c[:,0])>.006)&(np.abs(c[:,0])<.066)&(c[:,1]>1.700)&(c[:,1]<1.735)&(c[:,2]>.05)); x=np.abs(P[:,0]); u=(x-.0125)/.0445; cen=1.7112+.0050*np.sin(np.clip(u*1.15,0,1)*math.pi*.60)-.0036*np.clip(u-.76,0,1)/.24; cen=cen-(.0022+.0020*np.clip(1-u*1.6,0,1) if W.get('cossack') else 0); th=(.0066 if not old else .0072)*(1.30 if W.get('cossack') else 1)*(1-.40*np.clip(u,0,1)**2)*np.clip((u+.06)/.12,.35,1); g=np.exp(-((P[:,1]-cen)/th/.62)**2*1.); ok=(u>0)&(u<1)&(r.rand(len(P))<g*.85+(.0 if W.get('cossack') else .02))&((g>.12)|(not W.get('cossack')))
        for p,nn,uu,c0 in zip(P[ok],Nn[ok],u[ok],cen[ok]): sd=np.sign(p[0]); strand(p,nn,(sd*(.25+.85*uu),(.95-1.35*uu)*(.45 if W.get('cossack') else 1)-(p[1]-c0)*110*min(1,uu*3),0),(.0088-.0025*uu)*r.uniform(.6,1.1)*(1.25 if old else 1),(sd*.4,-.28,0),.20,.00006,6,.0005)
        # lashes, on the edge of the lid
        for q,n,L,upw in(('up',150,.0078,1),('low',85,.0045,-1)):
            Y,D=H.LS[q]; o=np.argsort(Y[:,0]); x0,x1=Y[:,0].min()+.0015,Y[:,0].max()-.0006; py=np.polyfit(Y[:,0]-H.eL[0],Y[:,1],4); pz=np.polyfit(Y[:,0]-H.eL[0],Y[:,2],4)
            for sg in(1,-1):
                for i in range(int(n)):
                    x=x0+(x1-x0)*(i+r.rand())/n; a=np.array([x,np.polyval(py,x-H.eL[0]),np.polyval(pz,x-H.eL[0])+.0002]); f=(x-H.eL[0])/.014; l=L*r.uniform(.65,1.1)*(.7+.3*min(1,max(0,f+.8))); t=np.linspace(0,1,6)[:,None]; out=np.array([.38*f+r.normal(0,.07),0,.85]); C=a+t*l*out+t**1.8*l*np.array([0,.62*upw,-.12])+(t*(1-t))*l*np.array([0,-.35*upw,0]); C[:,0]*=sg; w=np.linalg.norm(Y-a,axis=1); j=np.argsort(w)[:3]; wt=1/(w[j]+1e-4); wt/=wt.sum(); h.add(C.astype(f4),(.000055 if upw>0 else .000035)*np.linspace(1,.2,6),(q,sg,j,wt))
        # moustache
        mp,mn,ml=sample(int((15000 if not old else 15000)*k),lambda c:(np.abs(c[:,0])<.036)&(c[:,1]>1.622)&(c[:,1]<1.658)&(c[:,2]>.05)); x=np.abs(mp[:,0]); u=x/.031; top=1.6525-.0125*u**1.6; bot=1.6385-.0125*np.clip(u-.35,0,1)**1.2-.004*(u>1); g=np.clip((top-mp[:,1])/.0025,0,1)*np.clip((mp[:,1]-bot)/.0015,0,1)*np.clip((1.05-u)/.12,0,1)*np.where(x<.0022,.45,1); g=g*(0 if W.get('bare') or W.get('cossack') else 1); ok=(r.rand(len(mp))<g*(.62 if not old else .8))&(ml<.45)
        for p,nn in zip(mp[ok],mn[ok]): sd=np.sign(p[0]); uu=abs(p[0])/.031; tf=np.random.RandomState(int(uu*11)+20*int(sd>0)+40*int(p[1]*400)); strand(p,nn,(sd*(.25+.75*uu)+tf.normal(0,.12),-1,.05),r.uniform(.0050,.0098)*(1.15 if old else .95),(sd*.15,-.30,-.25),.30+.16*r.rand(),.000058,6,.0008)
        # jaw: three days without a razor, or a beard of a week cut close
        bp,bn,bl=sample(int(((34000 if W.get('cossack') else 20000) if not old else 34000)*k),lambda c:(c[:,1]>1.535)&(c[:,1]<1.70)&(c[:,2]>-.012)&(np.abs(c[:,0])<.095)); x=np.abs(bp[:,0]); line=1.634+1.05*np.clip(x-.040,0,1)+.0028*np.sin(x*300); g=np.clip((line-bp[:,1])/.007,0,1)*np.clip((bp[:,1]-1.545)/.012,0,1); near=np.clip((np.abs(x)-.0265)/.004,0,1); mth=(bp[:,1]>1.612)&(x<.032); g=np.where(mth,g*near*.8,g); g=np.where((bp[:,1]>1.600)&(bp[:,1]<=1.612)&(x>.008)&(x<.024),g*.45,g); g=g*(0 if W.get('bare') else 1); ok=(r.rand(len(bp))<g)&(bl<.12)
        for p,nn in zip(bp[ok],bn[ok]):
            ax=abs(p[0]); L=(r.uniform(.0014,.0034) if W.get('cossack') else r.uniform(.0009,.0019)) if not old else r.uniform(.0045,.0085)*(1-.45*min(1,ax/.075)); strand(p,nn,(p[0]*3,-1,.18),L,(-p[0]*2,-.15,.1),.65 if not old else .42,.000036 if not old else .000055,3 if not old else 5,.0003)
        # the head: cut short, a little longer on top
        sp,sn,_=sample(int((34000 if helmet else 110000)*k),lambda c:(c[:,1]>1.655)&((c[:,1]<1.765) if helmet else (c[:,1]<9))); x=np.abs(sp[:,0]); z=sp[:,2]; line=np.where(z>.035,1.768-.004*np.clip((x-.03)/.02,0,1),np.where(z>.008,1.768-.052*np.clip((.035-z)/.020,0,1),np.where(z>-.030,1.716,np.clip(1.716-(-.030-z)*1.4,1.625,9)))); line=np.where((x>.066)&(z>.002)&(z<.020),1.672,line); ear=(x>.0765)&(z>-.042)&(z<.006)&(sp[:,1]<1.722); g=np.clip((sp[:,1]-line)/.006+.35,0,1); ok=(r.rand(len(sp))<g)&~ear&(not W.get('cossack'))
        for p,nn in zip(sp[ok],sn[ok]):
            top=max(0,min(1,(p[1]-1.758)/.02)); strand(p,nn,(p[0]*2*top,-.7*(1-top)+.2*top,(-1.+.5*(1-top)) if p[2]>-.05 or top>.3 else -.1),(.0040+.0028*r.rand())*(1-top)+(.012+.010*r.rand())*top,(0,-.5*top,0),.55*(1-top)+.45*top,.00006,4 if top<.4 else 6,.0006+.003*top*r.rand())
        if W.get('cossack'): cossack(h,sample,strand,bv,r,helmet,k,np.array(grav,float),floor)
        n=[len(p) for p in h.P]; hc=bpy.data.hair_curves.new('hair_'+H.who); hc.add_curves(n); h.X0=np.concatenate(h.P); ra=hc.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',np.concatenate(h.R).astype(f4)); m=bpy.data.materials.new('hr'+H.who); m.use_nodes=True; t=m.node_tree; b=t.nodes.new('ShaderNodeBsdfHairPrincipled'); b.parametrization='MELANIN'; b.inputs['Melanin'].default_value=W['mel']; ma=None;
        if hasattr(h,'M0'):
            q=np.full(len(n),W['mel'],f4); q[h.M0:h.M1]=(.74 if os.environ.get('OL_ST',W.get('style','B'))=='A' else .86)+np.random.RandomState(3).normal(0,.05,h.M1-h.M0); q[slice(*(h.T0[:2] if hasattr(h,'T0') else (0,0)))]=h.T0[2]+np.random.RandomState(4).normal(0,.045,h.T0[1]-h.T0[0]) if hasattr(h,'T0') else 0; hc.attributes.new('mel','FLOAT','CURVE').data.foreach_set('value',q); ma=t.nodes.new('ShaderNodeAttribute'); ma.attribute_name='mel'; t.links.new(ma.outputs['Fac'],b.inputs['Melanin'])
        b.inputs['Melanin Redness'].default_value=W['red']; b.inputs['Roughness'].default_value=.34; b.inputs['Radial Roughness'].default_value=.45; b.inputs['Random Color'].default_value=.30 if not old else .75; t.links.new(b.outputs[0],next(q for q in t.nodes if q.type=='OUTPUT_MATERIAL').inputs[0]); hc.materials.append(m); h.ob=bpy.data.objects.new('hair_'+H.who,hc); link(h.ob); h.hc=hc; h.ob.parent=H.ob; h.ob.matrix_parent_inverse=M(); h.ob.matrix_basis=C4
        root=np.array([p[0] for p in h.P]); d,j=h.tree.query(root,k=4); w=1/(d+1e-4); h.j=j; h.w=(w/w.sum(1)[:,None])[:,:,None]; h.n=np.array(n); h.set({}); print(H.who,'hairs',len(n),flush=True)
    def add(h,Q,r,b): h.P.append(Q); h.R.append(r); h.B.append(b)
    def set(h,k,extra=None):
        """k: strengths of the expressions; extra: the shift of the points of the mesh besides them"""
        d=np.zeros_like(h.H.X)
        for n,w in k.items(): d=d+h.H.D[n]*w
        if extra is not None: d=d+extra
        dr=(d[h.j]*h.w).sum(1)
        for i,b in enumerate(h.B):
            if b==0: continue
            q,sg,j,wt=b; e=np.zeros(3)
            for n,w in k.items():
                m=n if sg>0 else {'shutL':'shutR','shutR':'shutL'}.get(n,n); m={'shutR':'shutL','shutL':'shutR'}.get(n,n) if sg<0 else n; e=e+(h.H.LS[q][1][m][j]*wt[:,None]).sum(0)*w
            e[0]*=sg; dr[i]=e
        Y=h.X0+np.repeat(dr,h.n,0); h.hc.attributes['position'].data.foreach_set('vector',Y.astype(f4).ravel()); h.hc.update_tag()

PILLOW=None   # how far a point of the head's space lies under the pillow, along its up; set by the film
PUP=None
TRESS=False
def tress(h,roots,skin_,r,K,nrm,W0,D0,N=26000,S=34,tg=.34,floor=None,mel=.80,draw=.22):
    """a long lock, hair by hair, after the way of Humanoit's lock recipes (github.com/azakhary/humanoit, MIT): a middle line with a width and a depth, small locks inside it with a bend and an end of their own, and in them single hairs, each with its own root, wave and length.
    roots: points of the scalp it grows from; K: the middle line from where it is gathered; nrm: the outward side along it"""
    from scipy.interpolate import CubicSpline
    n=40; K=np.array(K,float); K[0]=skin_(K[:1])[0][0]; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(K,axis=0),axis=1))]; cs=CubicSpline(d/d[-1],K); nr=CubicSpline(d/d[-1],np.array(nrm,float)); un=lambda a: a/(np.linalg.norm(a,axis=1,keepdims=True)+1e-9); L=d[-1]
    i=r.randint(0,len(roots),N); R0,_=skin_(roots[i]+r.normal(0,.0030,(N,3))); mz=roots[:,2].mean(); zz=(R0[:,2]-mz)/.075; xx=(R0[:,0]-roots[:,0].mean())/.036
    # the small locks: by the place of the root, so that they do not cross on the head
    key=np.clip(zz*.5+.5+r.normal(0,.035,N),0,.999); s_=(key*S).astype(int); q=np.random.RandomState(29); sa=(np.arange(S)+.5)/S-.5+q.normal(0,.05,S); sb=q.uniform(-.5,.5,S); sp=q.uniform(0,6.28,S); sl=q.uniform(.76,1.,S); sx=q.normal(0,.0048,S); sy=q.uniform(0,.006,S); sf=q.uniform(5.,9.,S)
    ra=r.normal(0,.036,N); rb=r.uniform(-.17,.17,N); a=sa[s_]+ra; b=sb[s_]*.7+rb-.18*xx; mi=r.uniform(0,6.28,N); fr=5+mi*1.55; Lk=sl[s_]*np.where(r.rand(N)<.62,r.uniform(.84,1.,N),r.uniform(.50,.92,N)); fly=(r.rand(N)<.022)*r.uniform(.4,1.,N)
    def at(v):
        c=cs(v); tn=un(cs(v,1)); m=nr(v); m=un(m-tn*(m*tn).sum(1)[:,None]); ax=np.cross(tn,m); v2=v*v; free=np.clip(v*4,0,1); tp=1-.62*np.clip((v-.45)/.55,0,1)**1.4; cl=1-draw*np.clip((v-.35)/.65,0,1)   # towards the end every small lock draws together
        A=(sa[s_]*tp+ra*cl)+free*(.055*np.sin(sf[s_]*v+sp[s_])+.018*np.sin(21*v+mi)); B=(sb[s_]*.7*tp+rb*cl-.18*xx*(1-free))+free*(.10*np.cos(sf[s_]*1.3*v+sp[s_])-.03*np.sin(19*v+mi))
        o=ax*(W0*A+sx[s_]*(.35*free+v2*1.6)+fly*free*.004*np.sin(fr*v+mi))[:,None]+m*(D0*(B+.55)+sy[s_]*v2*.6+fly*free*.005*np.abs(np.sin(fr*v*.7+mi)))[:,None]; return c+o,m
    P=np.zeros((N,n,3)); t=np.linspace(0,1,n); T0,_=at(np.zeros(N)); lay=.0004+np.clip(.35+b,0,1)*.0042
    for k,u in enumerate(t):
        if u<=tg:
            v=u/tg; e=.45*v+.55*v*v*(3-2*v); Q=R0*(1-e)+T0*e; bow=np.sin(math.pi*v)*(.0022*np.sin(sp[s_]+v*4)+.0009*np.sin(mi+v*9)); Q[:,2]+=bow; C,Nn=skin_(Q); P[:,k]=C+Nn*(-.0004*(k==0)+lay*min(1,v*3.0)*(k>0))[:,None]
        else:
            v=(u-tg)/(1-tg)*Lk; Q,m=at(v); C,Nn=skin_(Q); s=((Q-C)*Nn).sum(1); s=np.where(np.linalg.norm(Q-C,axis=1)>.03,1.,s); P[:,k]=Q+Nn*np.maximum(0,.0006+lay-s)[:,None]
    if floor is not None:   # what hangs free comes to rest on the pillow, the upper hairs on the lower
        up=PUP; kk=np.clip((t-tg-.08)/.20,0,1); kk=(kk*kk*(3-2*kk))[None]; dp=floor(P.reshape(-1,3)).reshape(N,n); hgt=(.0010+D0*np.clip(b+.55,0,1.1)*.75)[:,None]*(1-.55*t[None])+fly[:,None]*.003; P-=np.maximum(0,-dp-hgt)[:,:,None]*kk[:,:,None]*up; dp=floor(P.reshape(-1,3)).reshape(N,n); P+=np.maximum(0,dp+.0006+hgt*.35)[:,:,None]*up
    for _ in range(3): P[:,2:-1]=(P[:,1:-2]+P[:,2:-1]*2+P[:,3:])/4
    for k in range(1,16): C,Nn=skin_(P[:,k]); s=((P[:,k]-C)*Nn).sum(1); s=np.where(np.linalg.norm(P[:,k]-C,axis=1)>.03,1.,s); P[:,k]+=Nn*np.maximum(0,.0003+lay*min(1,k/5)-s)[:,None]
    rd=.000050*np.linspace(1,.40,n)**.8; m0=len(h.P); P=P.astype('f4'); [h.add(P[k],rd*w,0) for k,w in enumerate(r.uniform(.75,1.2,N))]; h.T0=(m0,len(h.P),mel)
LYING=[(-.062,1.770,-.016),(-.084,1.782,-.002),(-.101,1.789,.022),(-.112,1.792,.056),(-.112,1.785,.092),(-.112,1.771,.124),(-.112,1.763,.156)]
STANDING=[(.062,1.772,-.004),(.080,1.735,.010),(.0865,1.690,.022),(.0850,1.640,.030),(.0790,1.585,.040),(.0740,1.530,.052),(.0720,1.475,.062)]
def cossack(h,sample,strand,bv,r,helmet,k,G,floor):
    """the shaven head: a shadow of stubble; an oseledets from the brow to the crown, combed over to the left, its back part hanging down the neck; the long moustache"""
    H_X=h.H.X; ST=os.environ.get('OL_ST',h.H.W.get('style','B')); G=G/np.linalg.norm(G); vn=lambda a: a/(np.linalg.norm(a,axis=1,keepdims=True)+1e-9)
    def skin_(P):
        N=np.zeros_like(P); C=np.zeros_like(P)
        for i,p in enumerate(P):
            c,n,_,_=bv.find_nearest(V(p)); C[i]=c; N[i]=n
        return C,N
    def lock(roots,nrm,d0,L,lay,n,turn,wav,rad,hug=.0,keep=1.):
        """guides grow together; each step bends to its pull and keeps its own height over the skin"""
        m=len(roots); P=roots-nrm*.0005; D=vn(d0+nrm*.35); Q=[P]; st=(L/(n-1))[:,None]
        for i in range(1,n):
            u=i/(n-1); pull=G[None]*(turn*u**1.1+.05); D=vn(D+pull+wav*np.sin(u*7+roots[:,:1]*300)*.05); q=P+D*st; C,N=skin_(q); s_=((q-C)*N).sum(1); s_=np.where(np.linalg.norm(q-C,axis=1)>.03,1.,s_); need=lay*min(1,u*4); up=np.maximum(0,need-s_)[:,None]; q=q+N*up; pl=np.clip((s_-need)/1.,0,.05)*hug*(s_<.045)*max(0,1-max(0,u-.62)/.3); q=q-N*pl[:,None]; on=(s_<need+.004)[:,None]; D=np.where(on,vn(D-N*np.minimum(0,(D*N).sum(1,keepdims=True))),D)
            if floor is not None: a=np.maximum(0,.0015+lay*.6-((q-floor[0])@floor[1])); q=q+a[:,None]*floor[1]; D=np.where((a>0)[:,None],vn(D-floor[1]*np.minimum(0,D@floor[1])[:,None]),D)
            P=q; Q.append(P)
        return np.stack(Q,1)
    def grow(roots,nrm,g,per,spread,rad,tip):
        """round every guide a tuft of single hairs, drawn together towards the tip"""
        m,n,_=g.shape; u=np.linspace(0,1,n)
        for a in range(m):
            for _ in range(per):
                o=r.normal(0,1,3)*spread; w=1-(1-tip)*u; w=w*(1+.25*np.sin(u*9+r.rand()*6)*u); Lk=r.uniform(.78,1.0) if r.rand()<.8 else r.uniform(.45,.8); t=u*Lk*(n-1); i=np.minimum(t.astype(int),n-2); f=(t-i)[:,None]; q=g[a][i]*(1-f)+g[a][i+1]*f+o*w[:,None]+r.normal(0,.0009,3)*(u**2)[:,None]*2; h.add(q.astype(f4),rad*r.uniform(.75,1.15)*np.linspace(1,.35,n)**.7,0)
    # stubble of the head
    P,N,_=sample(int((26000 if helmet else 60000)*k),lambda c:(c[:,1]>1.625)&((c[:,1]<1.775) if helmet else (c[:,1]<9))); ear=(np.abs(P[:,0])>.0765)&(P[:,2]>-.042)&(P[:,2]<.006)&(P[:,1]<1.722); ok=(r.rand(len(P))<np.clip((P[:,1]-hairline(P))/.008+.3,0,1))&~ear
    for p,nn in zip(P[ok],N[ok]): strand(p,nn,(p[0]*2,-.5,-.6),r.uniform(.0009,.0018),(0,0,0),.75,.000040,3,.0004)
    # the oseledets
    P,N,_=sample(9000,lambda c:(c[:,1]>1.70)&(np.abs(c[:,0]-.004)<.040)&(c[:,2]<.080)); z=P[:,2]; wd=np.interp(z,[-.085,-.06,-.01,.035,.062,.070],[.010,.021,.027,.029,.022,.0]); top=(P[:,1]>np.interp(z,[-.1,-.06,.0,.05],[1.755,1.775,1.79,1.765])); ok=(np.abs(P[:,0]-.004)<wd)&top; P,N=P[ok],N[ok]
    fr=P[:,2]>-.030+r.normal(0,.012,len(P)); n=20
    if ST=='B':
        P2,N2,_=sample(9000,lambda c:(c[:,1]>1.71)&(c[:,0]>-.03)&(c[:,0]<.062)&(c[:,2]<.080)); z=P2[:,2]; lo=np.interp(z,[-.085,-.05,.04,.066],[-.004,-.016,-.020,-.012]); hi=np.interp(z,[-.085,-.05,.0,.04,.066],[.030,.050,.056,.044,.020]); ok=(P2[:,0]>lo)&(P2[:,0]<hi)&(P2[:,1]>np.interp(z,[-.1,-.06,.0,.05,.07],[1.745,1.755,1.765,1.765,1.768])); p,q=P2[ok][:int(520*min(1,max(k,.6)))],N2[ok][:int(520*min(1,max(k,.6)))]; i=np.arange(len(p)); f=np.clip((p[:,2]+.085)/.155,0,1); n=34; d=np.stack([1.+0*f,.25+0*f,.55-1.0*f],1)+r.normal(0,.04,(len(i),3)); L=(.375 if not helmet else .285)+(.07 if not helmet else .03)*r.rand(len(i))-(p[:,0]+.02)*.8; g=lock(p,q,d,L,.0008+.0045*r.rand(len(i)),n,.60,np.ones((1,3)),0,.60)
        lie=G[1]>-.6
        if lie and PILLOW is not None: tress(h,P2[ok],skin_,r,LYING,[(-.70,.70,0)]+[(-.8,.55,0)]+[tuple(PUP)]*5,.052,.014,floor=PILLOW); fr=fr|True
        elif not lie and not helmet and TRESS: tress(h,P2[ok],skin_,r,STANDING,[(.72,.70,0),(.97,.25,0)]+[(1,.05,.1)]*5,.038,.013,S=24,mel=.73,draw=.42); fr=fr|True
        elif lie: # he lies: the lock slides off the crown and stays on the pillow
            # he is on his side: it slides over the crown along the skin, down to the pillow, and lies there in one long lock going back
            up=-G; L=.33+.06*r.rand(len(i)); P_=p-q*.0005; D=vn(np.stack([-1+0*f,.16+0*f,-.55-.25*f],1)+q*.25+r.normal(0,.03,(len(i),3))); lay_=.0008+.0050*r.rand(len(i)); st=(L/(n-1))[:,None]; g=[P_]
            for a in range(1,n):
                u_=a/(n-1); C,N1=skin_(P_); near=np.linalg.norm(P_-C,axis=1)<.02; D=np.where(near[:,None],D-N1*((D*N1).sum(1)*.85)[:,None],D); D=vn(D+G[None]*.16+np.array([0,.135,-.20])[None]*min(1,u_*2.2)); P_=P_+D*st; C,N1=skin_(P_); s_=((P_-C)*N1).sum(1); s_=np.where(np.linalg.norm(P_-C,axis=1)>.03,1.,s_); P_=P_+N1*np.maximum(0,lay_*min(1,u_*5)-s_)[:,None]
                if floor is not None: a_=np.maximum(0,.0012+lay_*1.6-((P_-floor[0])@floor[1])); P_=P_+a_[:,None]*up; D=np.where((a_>0)[:,None],vn(D-up*np.minimum(0,D@up)[:,None]),D)
                g.append(P_)
            g=np.stack(g,1); t=np.linspace(0,1,n); w=np.interp(t,[0,.15,.5,1],[0,.05,.55,.72])[None,:,None]; g=g*(1-w)+g.mean(0)[None]*w
            if floor is not None: a_=np.maximum(0,.0012+.009*r.rand(len(g))[:,None]-((g-floor[0])@floor[1])); g=g+a_[:,:,None]*floor[1]
        if not((lie and PILLOW is not None) or (not lie and not helmet and TRESS)):
            if lie:
                for a in range(10): g[:,2:-1]=(g[:,1:-2]+g[:,2:-1]*2+g[:,3:])/4
            t=np.linspace(0,1,n); w=np.interp(t,[0,.10,.42,1],[0,.05,.78,.90])[None,:]*(0 if lie else 1); zz=np.interp(t,[0,.3,.6,1],[.0,.010,.018,.034]); xs=g[:,:,0].mean(0)
            g[:,:,2]=g[:,:,2]*(1-w)+w*(zz[None]+(g[:,:,2]-g[:,:,2].mean(0)[None])*.12); w2=np.interp(t,[0,.38,.6,1],[0,.0,.8,.9])[None,:]*(0 if lie else 1); g[:,:,0]=g[:,:,0]*(1-w2)+w2*(xs[None]+(g[:,:,0]-xs[None])*.3)
            ly=.0010+.0050*r.rand(len(g))
            for a in range(1,n): C,N1=skin_(g[:,a]); s_=((g[:,a]-C)*N1).sum(1); s_=np.where(np.linalg.norm(g[:,a]-C,axis=1)>.03,1.,s_); g[:,a]+=N1*np.maximum(0,ly-s_)[:,None]
            for a in range(8): g[:,2:-1]=(g[:,1:-2]+g[:,2:-1]*2+g[:,3:])/4
            grow(p,q,g,44 if not lie else 60,.0019 if not lie else .0046,.000056 if not lie else .000050,.45 if not lie else .30); fr=fr|True
    if not helmet and ST!='B':
        i=np.where(fr)[0][:int(300*min(1,k))]; p,q=P[i],N[i]; f=np.clip((p[:,2]+.022)/.09,0,1); c_=np.floor(r.rand(len(i))*3); d=np.stack([.95+0*f,.30+0*f,.05+.80*f],1)+r.normal(0,.04,(len(i),3)); L=(.142+.026*r.rand(len(i)))*(1-.10*f); g=lock(p,q,d,L,.0010+.0080*r.rand(len(i))**1.3,n,.62,np.ones((1,3)),0,.55); w=np.clip((np.linspace(0,1,n)-.25)/.75,0,1)[None,:]**1.3*.62; md=g.mean(0)[None]; md=md+np.array([0,0,.012])*w[:,:,None]; g[:,:,2]=g[:,:,2]*(1-w)+w*md[:,:,2]
        for a in range(1,n): C,N1=skin_(g[:,a]); s_=((g[:,a]-C)*N1).sum(1); g[:,a]+=N1*np.maximum(0,.0010+.0065*r.rand(len(g))*0+.0045*np.linspace(0,1,len(g))-s_)[:,None]
        g[:,:,1]-=.020*w*(r.rand(len(g))[:,None]); grow(p,q,g,46,.0019,.000055,.30)
    i=np.where(~fr)[0][:int(170*max(.6,min(1,k)))] if ST!='B' else np.arange(2); p,q=P[i],N[i]; d=np.stack([-p[:,0]*6,.05+0*p[:,0],-1+0*p[:,0]],1)+r.normal(0,.04,(len(i),3)); L=.255+.045*r.rand(len(i)); g=lock(p,q,d,L,.0010+.0065*r.rand(len(i)),26,.55,np.ones((1,3)),0,.60)
    u=np.linspace(0,1,26)[None,:]; w=np.clip((u-.30)/.4,0,1); g[:,:,0]=g[:,:,0]*(1-.35*w)+.35*w*g[:,:,0].mean(0)[None]; ST!='B' and grow(p,q,g,42 if not helmet else 30,.0021,.000056,.38)
    # the moustache: thick and loose, every hair falls by itself over the lip, longer to the sides
    P,N,ml=sample(16000,lambda c:(np.abs(c[:,0])<.036)&(c[:,1]>1.622)&(c[:,1]<1.660)&(c[:,2]>.05)); x=np.abs(P[:,0]); lz=np.array([bv.ray_cast(V((0,y_,.3)),V((0,0,-1)))[0].z for y_ in np.linspace(1.634,1.672,39)]); st_=np.diff(lz)>.0012; sn=np.linspace(1.634,1.672,39)[np.argmax(st_)] if st_.any() else 1.655
    long=ST=='A'; wide=.032 if long else .030; u=x/wide; top=sn+.0030-.0080*u**1.7-.0014*np.clip(1-u*5,0,1); bot=sn-.0105-.0060*np.clip(u-.4,0,1); g=np.clip((top-P[:,1])/.0022,0,1)*np.clip((P[:,1]-bot)/.002,0,1)*np.clip((1.04-u)/.10,0,1); ok=(r.rand(len(P))<g)&(ml<.55); P,N,u=P[ok],N[ok],u[ok]; h.M0=len(h.P); fl=floor; floor=None
    for rep in range(3 if long else 3):
        m=len(P); sd=np.sign(P[:,0]); tf=np.floor(u*9)+20*(sd>0)+60*r.randint(0,4,m); tn=np.random.RandomState(5+rep).normal(0,1,(400,2))[tf.astype(int)]
        if long: d=np.stack([sd*(.22+.80*u)+tn[:,0]*.16,-1+.28*u,.18+0*u],1); L=(.0165+.0230*np.clip(u*1.1,0,1)**1.1)*(1+.13*tn[:,1]).clip(.6,1.3)*r.uniform(.62,1.12,m); lay=.0012+.0052*r.rand(m)*(1.1-.4*u); t_=.42
        else: d=np.stack([sd*(.30+1.05*u)+tn[:,0]*.13,-1+.42*u,.14+0*u],1); L=(.0125+.0105*np.clip(u*1.1,0,1)**1.2)*(1+.10*tn[:,1]).clip(.6,1.3)*r.uniform(.70,1.10,m); lay=.0010+.0040*r.rand(m)*(1.1-.3*u); t_=.22
        Q0=P+r.normal(0,.0005,P.shape); q=lock(Q0,N,d+r.normal(0,.10,(m,3)),L,lay,9,t_,np.ones((1,3)),0)
        for a in range(m): h.add((q[a]+np.cumsum(r.normal(0,.00016,(9,3)),0)).astype(f4),(.000050 if long else .000048)*r.uniform(.7,1.15)*np.linspace(1,.30,9),0)
    h.M1=len(h.P); floor=fl
