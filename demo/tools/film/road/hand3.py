# hand3.py : a living bare hand. The MakeHuman base mesh (CC0), bent joint by joint as a tired hand hangs, with nails, folds, sinews and veins.
# Left hand in the resting axes of the people of the game: x to the finger tips, y up (the back of the hand), z forward (the thumb)
import json,math,sys,numpy as np
sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/rd'); sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/op'); import mh; from glove import sub,normals,_n,FI
BEND=dict(thumb=(0,6,8),index=(2,9,6),middle=(6,14,8),ring=(10,18,10),pinky=(10,17,10))
def rot(a,u):
    u=_n(u); K=np.array([[0,-u[2],u[1]],[u[2],0,-u[0]],[-u[1],u[0],0]]); return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
def make(wrist=(.7065,1.4555,-.0654),size=.206,fine=3,bend=BEND):
    S=json.load(open(mh.MH+'/rigs/default.mhskel')); W=json.load(open(mh.MH+'/rigs/default_weights.mhw'))['weights']
    P=mh.shape({'macrodetails/caucasian-male-young':1,'macrodetails/universal-male-young-averagemuscle-averageweight':1}); J=lambda n:P[S['joints'][n]].mean(0); B=S['bones']; h=lambda b:J(B[b]['head']); t=lambda b:J(B[b]['tail'])
    V,U,F,FT,G=mh.base(); body=[f for f,g in zip(F,G) if g=='body']; wr=h('wrist.L'); names=['palm','arm']+[f+str(j) for f in FI for j in(1,2,3)]; seg={'palm':['wrist.L']+['metacarpal%d.L'%i for i in(1,2,3,4)],'arm':['lowerarm02.L','lowerarm01.L']}
    for i,f in enumerate(FI,1):
        for j in(1,2,3): seg[f+str(j)]=[f'finger{i}-{j}.L']
    w=np.zeros((len(P),len(names)))
    for c,n in enumerate(names):
        for b in seg[n]:
            if b in W: a=np.array(W[b]); w[a[:,0].astype(int),c]+=a[:,1]
    tot=w.sum(1); mb=np.mean([h(f'finger{i}-1.L') for i in(2,3,4,5)],0); ax=_n(h('finger3-1.L')-wr); nd=np.cross(ax,h('finger2-1.L')-h('finger5-1.L')); nd=_n(nd); nd=nd if nd[1]>0 else -nd   # up, the back of the hand
    sd=_n(np.cross(ax,nd)); sd=sd if (h('finger2-1.L')-h('finger5-1.L'))@sd>0 else -sd; nd=_n(np.cross(sd,ax)); nd=nd if nd[1]>0 else -nd
    keep=(tot>.5)&((P-wr)@ax>-.55); q=[f for f in body if all(keep[i] for i in f)]; idx=np.unique(np.array([i for f in q for i in f])); inv={int(a):k for k,a in enumerate(idx)}; Q=[tuple(inv[i] for i in f) for f in q]; X=P[idx]-wr; w=w[idx]/np.maximum(tot[idx,None],1e-9); A=np.stack([ax,nd,sd],1); X=X@A   # columns: along, up, thumb
    H=lambda b:(h(b)-wr)@A; T_=lambda b:(t(b)-wr)@A; k=size/np.linalg.norm(T_('finger3-3.L')); X*=k; T={'palm':(np.eye(3),np.zeros(3)),'arm':(np.eye(3),np.zeros(3))}; al=np.zeros((len(X),3)); JP={}
    for f in FI:
        i=FI.index(f)+1; R,o=np.eye(3),np.zeros(3); js=[H(f'finger{i}-{j}.L')*k for j in(1,2,3)]+[T_(f'finger{i}-3.L')*k]; JP[f]=js; L0=0; tot_=sum(np.linalg.norm(js[a+1]-js[a]) for a in(0,1,2))
        for j in(1,2,3):
            d=_n(js[j]-js[j-1]); up=np.array([0,1.,0]) if f!='thumb' else _n(np.array([-.15,.62,.78])); up=_n(up-d*(up@d)); hin=np.cross(d,up); n=f+str(j); c=js[j-1]; Rj=rot(-math.radians(bend[f][j-1])*(1),hin) ; Rn=R@Rj; on=R@c+o-Rn@c; R,o=Rn,on; T[n]=(R,o)
            g=w[:,names.index(n)]; m=g>.45; D=X[m]-c; al[m,0]=L0+D@d; al[m,1]=np.arctan2(D@hin,D@up); al[m,2]=tot_; L0+=np.linalg.norm(js[j]-js[j-1])
    # around the fingers and along them, before anything is bent; then the bend itself
    who=np.array([int(np.argmax([sum(w[i,names.index(f+str(j))] for j in(1,2,3)) for f in FI])) for i in range(len(X))]); fin=w[:,2:].sum(1); onehot=np.eye(5)[who]; X0,Qf,(wf,)=sub(X,Q,[w],fine); Xb=np.zeros_like(X0)
    for c,n in enumerate(names): R,o=T[n]; Xb+=wf[:,c:c+1]*(X0@R.T+o)
    N0=normals(X0,Qf); s_=1 if ((X0-X0.mean(0))*N0).sum()>0 else -1; N0*=s_
    if s_<0: Qf=[f[::-1] for f in Qf]
    fw=np.stack([sum(wf[:,names.index(f+str(j))] for j in(1,2,3)) for f in FI],1); wh=fw.argmax(1); fi=fw.max(1); E={k_:np.zeros(len(X0)) for k_ in('nail','lun','fold','red','sin')}; D=np.zeros(len(X0)); rg=np.random.default_rng(2); ph=rg.random(40)*6.28; x,y,z=X0.T
    for a,f in enumerate(FI):
        js=JP[f]; m=(wh==a)&(fi>.25); up=np.array([0,1.,0]) if f!='thumb' else _n(np.array([-.15,.62,.78]))
        for j in(1,2,3):   # the skin gathers over each joint behind, and is creased by one or two lines before it
            d=_n(js[j]-js[j-1]) if j<3 else _n(js[3]-js[2]); d=_n(js[min(j,3)]-js[min(j,3)-1]); c=js[j-1]; r=X0-c; u=r@d; nn=N0@_n(up-d*(up@d)); back=np.clip(nn*1.5,0,1); palm=np.clip(-nn*1.5,0,1); v=r@np.cross(d,up)
            if j>1: g=np.exp(-(u/.0062)**2)*fi*m; q=np.sin(u*2300+1.2*np.sin(v*420+ph[j+a*3])+ph[a]); am=.35+.65*(np.sin(v*300+ph[j*5+a])*.5+.5); D+=back*g*(.00030*q*am-.00014); E['fold']+=back*g*np.clip(-q,0,1)*.55*am; E['red']+=np.exp(-(u/.010)**2)*fi*m*back*.8
            for o_ in((0,.0032) if j==2 else (0,)): g=np.exp(-((u-o_+.0006*np.sin(v*500))/.00085)**2)*fi*m*palm; D-=g*.0007; E['fold']+=g*.9
        # the nail: a plate laid into the last joint; its root under a fold of skin
        d=_n(js[3]-js[2]); c=js[2]; L=np.linalg.norm(js[3]-js[2]); r=X0-c; u=(r@d)/L; e2=_n(up-d*(up@d)); hin=np.cross(d,e2); v=r@hin; hh=r@e2; mm=m&(u>.2)&(N0@e2>.05); W=(np.abs(v[m&(u>.5)&(u<.9)]).max() if m.any() else .008)*.74; tp=u[m].max(); a0,a1=tp-.66*(1.0),tp-.075; uc,hu=(a0+a1)/2,(a1-a0)/2
        pr=np.where(u<uc,(np.abs((u-uc)/hu))**2.6,(np.abs((u-uc)/hu))**4); q=(pr+np.abs(v/W)**3.2)**(1/2.6); nail=np.clip((1-q)/.10,0,1)*mm; nail=nail*nail*(3-2*nail); rim=np.exp(-((q-1.04)/.075)**2)*mm*(u<a1-.02); E['nail']=np.maximum(E['nail'],nail); E['lun']=np.maximum(E['lun'],nail*np.clip(1-((u-a0)/.13)**2-(v/(W*.7))**2,0,1)); E['fold']+=rim*.6
        top=hh[mm&(q<1)].mean() if (mm&(q<1)).any() else 0; D+=-.00075*nail*(u<a1)+.00050*np.exp(-((q-1.16)/.10)**2)*mm*(u<a1-.05)+nail*.00045*smooth(uc+.1,a1,u); E['red']+=.6*np.clip((u-.35)/.5,0,1)*m*(1-nail)
    # the back of the hand: sinews to each finger, hollows between, veins across them
    back=np.clip(N0[:,1]*1.4,0,1)*(1-np.clip(fi*2,0,1)); 
    for a,f in enumerate(FI[1:]):
        p=JP[f][0]; b=np.array([.010,0,p[2]*.28]); d=p-b; k_=np.clip(((x-b[0])/d[0]),0,1.1); zz=b[2]+k_*d[2]; g=np.exp(-((z-zz)/.0026)**2)*back*smooth(.12,.45,k_); D+=g*.0011; E['sin']+=g; D+=np.exp(-(((x-p[0])/.0095)**2+((z-p[2])/.0085)**2))*np.clip(N0[:,1],0,1)*.0013; E['red']+=np.exp(-(((x-p[0])/.010)**2+((z-p[2])/.009)**2))*back*.9
    for q,(a,b,c_) in enumerate(((-.006,.012,14),(.014,-.006,11),(.004,.020,17),(-.020,-.006,13))): zz=a+(x/.09)*(b-a)+.0032*np.sin(x*75+ph[q+20])+.0015*np.sin(x*190+ph[q+24]); g=np.exp(-((z-zz)/.0019)**2)*back*smooth(-.03,.01,x)*smooth(.088,.070,x); D+=g*.00075; E['sin']+=g*.4; E.setdefault('vein',np.zeros(len(x))); E['vein']+=g
    wrk=np.exp(-((x-.002)/.012)**2)*(1-fi); D+=wrk*.00035*np.sin(x*1500+2*np.sin(z*160))
    N=normals(Xb,Qf); N=N if ((Xb-Xb.mean(0))*N).sum()>0 else -N; Y=Xb+N*D[:,None]; OUT=np.stack([Y[:,0]+wrist[0],Y[:,1]+wrist[1],Y[:,2]+wrist[2]],1); ref=X0
    return OUT,Qf,{**{k_:np.clip(v,0,1) for k_,v in E.items()}},ref
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def material(N,setp,blood=True):
    n=N('hand3'); mt=lambda op,a,b=None,c=None: _m(n,op,a,b,c); A=lambda k:n.add('ShaderNodeAttribute',attribute_name=k).outputs['Fac']; rf=n.add('ShaderNodeAttribute',attribute_name='ref').outputs['Vector']
    def noi(sc,de=5,ro=.55,st=None):
        q=n.add('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=sc; q.inputs['Detail'].default_value=de; q.inputs['Roughness'].default_value=ro; v=rf
        if st: mp=n.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=st; n.k(rf,mp.inputs[0]); v=mp.outputs[0]
        n.k(v,q.inputs['Vector']); return q.outputs['Fac']
    def vor(sc): q=n.add('ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE'); q.inputs['Scale'].default_value=sc; n.k(rf,q.inputs['Vector']); return q.outputs[0]
    base=n.mixc((.40,.235,.165),(.50,.300,.215),n.ramp(noi(38,5),[(.35,0),(.65,1)])); base=n.mixc(base,(.42,.155,.110),mt('MULTIPLY',A('red'),.55)); base=n.mixc(base,(.30,.185,.165),mt('MULTIPLY',A('vein'),.42)); base=n.mixc(base,(.24,.105,.075),mt('MULTIPLY',A('fold'),.55)); base=n.mixc(base,(.22,.150,.105),n.ramp(noi(150,3),[(.62,0),(.76,.30)])); dirt=n.ramp(noi(22,6,.65),[(.50,0),(.74,.42)]); base=n.mixc(base,(.100,.080,.058),dirt)
    nail=A('nail'); nc=n.mixc((.52,.30,.235),(.62,.47,.40),A('lun')); nc=n.mixc(nc,(.15,.11,.08),n.ramp(noi(90,4),[(.52,0),(.8,.45)])); base=n.mixc(base,nc,nail); bump=n.bump(noi(1400,2),.20,.00012,n.bump(n.ramp(vor(780),[(0,0),(.10,1)]),.28,.00016)); rough=n.mixc((.50,)*3,(.30,)*3,nail)
    if blood:   # it ran down from the sleeve and was smeared: thick streaks along the hand, a thin film between, dark where it dried, and it stays in the folds and round the nails
        s=n.add('ShaderNodeSeparateXYZ'); n.k(rf,s.inputs[0]); x_=s.outputs[0]; st=noi(1,6,.62,(16,62,62)); big=noi(1,4,.6,(9,26,26)); fall=mt('MULTIPLY_ADD',x_,-1.5,.36); lv=mt('ADD',mt('ADD',mt('MULTIPLY',mt('SUBTRACT',st,.5),1.5),mt('MULTIPLY',mt('SUBTRACT',big,.5),1.5)),fall); lv=mt('ADD',lv,mt('MULTIPLY',A('fold'),.24)); lv=mt('SUBTRACT',lv,mt('MULTIPLY',mt('SUBTRACT',nail,mt('MULTIPLY',nail,A('fold'))),.05)); lv=mt('ADD',lv,mt('MULTIPLY',mt('SUBTRACT',noi(420,4),.5),.22))
        film=n.ramp(lv,[(.02,0),(.16,.45),(.27,.62)]); thick=n.ramp(lv,[(.24,0),(.31,1)]); base=n.mixc(base,(.205,.022,.014),film); base=n.mixc(base,n.mixc((.105,.0055,.0045),(.042,.004,.004),n.ramp(noi(60,5),[(.42,0),(.7,1)])),thick); rough=n.mixc(rough,n.mixc((.10,)*3,(.42,)*3,n.ramp(noi(34,4),[(.45,0),(.62,1)])),thick); bump=n.bump(thick,.5,.0006,bump); WT=thick
    n.k(base,n.b.inputs['Base Color']); n.k(rough,n.b.inputs['Roughness']); n.k(bump,n.b.inputs['Normal']); setp(n.b,Subsurface_Weight=.16,Subsurface_Scale=.004,Specular_IOR_Level=.45); n.b.inputs['Subsurface Radius'].default_value=(1,.32,.16); return n.m
def _m(n,op,a,b=None,c=None):
    q=n.add('ShaderNodeMath',operation=op)
    for i,v in enumerate((a,b,c)):
        if v is None: continue
        n.k(v,q.inputs[i]) if hasattr(v,'node') else setattr(q.inputs[i],'default_value',v)
    return q.outputs[0]
def obj(bpy,mat,link,side=1,**k):
    P,Q,E,ref=make(**k); S=np.array([side,1,1.]); me=bpy.data.meshes.new('hand3'); me.from_pydata((P*S).tolist(),[],[tuple(int(i) for i in (f if side>0 else f[::-1])) for f in Q]); me.shade_smooth(); me.materials.append(mat)
    for n_,v in E.items(): me.attributes.new(n_,'FLOAT','POINT').data.foreach_set('value',v.astype(np.float32))
    me.attributes.new('ref','FLOAT_VECTOR','POINT').data.foreach_set('vector',ref.astype(np.float32).ravel()); o=bpy.data.objects.new('hand3',me); link(o); print('hand3',len(P),P.min(0).round(3),P.max(0).round(3),flush=True); return o,P*S
