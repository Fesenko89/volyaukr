# argis_new.py OUT_ W SPP frames|all : the last shot of the prologue with the face of the portrait (made from portrait.py by film_from_portrait)
import sys,os; OUT_,W_P,S_P=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); FR_=sys.argv[4]; T_=4.6; os.environ.setdefault('ANG','-18')
SRC=open('/home/user/repos/volyaukr/demo/tools/film/road/argis_shot.py').read(); os.environ['HIDE']='m27'
i=SRC.index('\nn_=0\nfor f in'); SRC=SRC[:i]; 
def sr(a,b):
    global SRC
    assert SRC.count(a)==1,a; SRC=SRC.replace(a,b)
sr("HD.eyes(N,H,setp,link)","H.W['iris']=((.026,.014,.007),(.125,.066,.026)); HD.eyes(N,H,setp,link)")
sr("hs=hs.replace('cen=1.7112',","hs=hs.replace('g*.85+.02)','g*.95)').replace('int(16000*k),lambda c:(np.abs(c[:,0])>.006)','int(26000*k),lambda c:(np.abs(c[:,0])>.004)'); hs=hs.replace('cen=1.7112',")
sr("nr=nm.outputs[0]\n","nr=nm.outputs[0]; nm.inputs[0].default_value=.10 if m['name']=='hero_caftan' else 1.\n")
sr("setp(b,Sheen_Weight=.22)","setp(b,Sheen_Weight=.30); nr=n.bump(nz(620,3,(1,1,.10)),.55,.0009,n.bump(nz(620,3,(.10,.6,1)),.55,.0009,n.bump(nz(13,3,(1.,1.,.55)),.55,.022,nr)))")
sys.argv=['x','/tmp/x_',str(W_P),'7','0']; exec(compile(SRC,'shot','exec'))
print('morphs',list(H.D)); lo.hide_render=True; t=T_; R,s,o_=head(t); EX={k:v for k,v in (('frown',float(os.environ.get('FROWN','1.10'))),('slit',float(os.environ.get('SLIT','.0'))),('press',.30),('shutL',float(os.environ.get('LID','-.16'))),('shutR',float(os.environ.get('LID','-.16')))) if k in H.D}; EX['open']=.0; P_=at(FC,t); loc_=(P_-o_)@R/s-RF; dl_=(loc_[jn]*wn[:,:,None]).sum(1)*(1-he)
BASE_=dl_.copy()
def _g(cx,cy,rx,ry): return np.exp(-((np.abs(H.X[:,0])-cx)/rx)**2-((H.X[:,1]-cy)/ry)**2)*np.clip((H.X[:,2]-.0)/.03,0,1)
_n=np.stack([np.sign(H.X[:,0])*.75,0*H.X[:,0],0*H.X[:,0]+.66],1); dl_=dl_-_n*(.0042*_g(.056,1.648,.017,.020))[:,None]+_n*(.0020*_g(.060,1.678,.015,.009))[:,None]; dl_[:,1]-=.0048*_g(.018,1.7135,.020,.0085)+.0018*_g(.045,1.7145,.014,.007)+.0034*_g(.0255,1.632,.010,.008); dl_[:,2]+=.0042*_g(.026,1.7135,.024,.0065)-.0012*_g(0,1.706,.007,.006)
SCULPT=dl_-BASE_
Y_=H.pose(**EX)+(XN-H.X)+dl_; H.me.vertices.foreach_set('co',H.bl(Y_).ravel()); H.me.update(); hair.set(EX,(XN-H.X)+dl_); HD.gaze(H,float(os.environ.get('GX','.0')),.0); HC[0]=R@np.array([0,1.66,-.01])*s+o_; things(t); from mathutils.bvhtree import BVHTree
# the cap goes with its edging
k='m25'; o,first=OBJ[k]; RT=np.fromfile(f'{D}/{k}.rest',f4).reshape(-1,3)[first]; o.data.materials.append(no_.m)
_par=list(range(len(RT)))
def _f(a):
    while _par[a]!=a: _par[a]=_par[_par[a]]; a=_par[a]
    return a
for p in o.data.polygons:
    v=list(p.vertices)
    for a in v[1:]: _par[_f(a)]=_f(v[0])
_c=np.array([_f(i) for i in range(len(RT))]); CAPV=np.zeros(len(RT),bool)
for g in np.unique(_c):
    if RT[_c==g,1].max()>1.60: CAPV[_c==g]=True
print('cap',CAPV.sum(),len(CAPV)); mi=np.zeros(len(o.data.polygons),np.int32); 
for p in o.data.polygons:
    if CAPV[list(p.vertices)].any(): mi[p.index]=len(o.data.materials)-1
o.data.polygons.foreach_set('material_index',mi); o.data.update()
def rest(P): return (P-o_)@R/s
def bvh(keys):
    P=[];F=[];n=0
    for k in keys:
        ob,first=OBJ[k]; X_=rest(at(k,t)[first]); 
        for p in ob.data.polygons:
            v=list(p.vertices)
            if k=='m25' and CAPV[v].any(): continue
            F.append([a+n for a in v])
        P+=X_.tolist(); n+=len(X_)
    return BVHTree.FromPolygons([V(p) for p in P],F)
WEAR=bvh(['m21','m25','m26']); SK=H.bv; rng=np.random.default_rng(7); X=H.X; print('scale',s,'eye',H.eL,'top',X[:,1].max(),flush=True)
Tt=[]; 
for f in H.body:
    for a in range(1,len(f)-1): Tt.append((f[0],f[a],f[a+1]))
Tt=np.array(Tt); A3=X[Tt]; nr_=np.cross(A3[:,1]-A3[:,0],A3[:,2]-A3[:,0]); ar_=np.linalg.norm(nr_,axis=1)/2; nr_/=ar_[:,None]*2+1e-12; ce_=A3.mean(1)
def samp(n,box):
    q=np.where(box(ce_))[0]; j=q[rng.choice(len(q),n,p=ar_[q]/ar_[q].sum())]; u=rng.random((n,2)); u=np.where((u.sum(1)>1)[:,None],1-u,u); b=np.stack([1-u.sum(1),u[:,0],u[:,1]],1); return (A3[j]*b[:,:,None]).sum(1),nr_[j],(H.lip[Tt[j]]*b).sum(1)
def grow(p,nn,d0,L,step,force,off,wear=True):
    """one guiding lock: stiff at the root, then heavy, never inside the head or the coat"""
    n=int(L/step)+1; Q=[np.array(p)]; d=d0/np.linalg.norm(d0)
    for i in range(1,n):
        f=force(Q[-1],i*step,d); d=d+f; d/=np.linalg.norm(d); q=Q[-1]+d*step
        for tr,of in((SK,off(i*step)),(WEAR,.005))[:2 if wear else 1]:
            g=tr.find_nearest(V(q.tolist()),.09)
            if g[0] is None: continue
            c_=np.array(g[0]); no=np.array(g[1]); 
            if tr is SK:
                if no@(q-np.array([0,max(1.52,min(q[1],1.72)),-.02]))<0: no=-no
            h=(q-c_)@no
            if h<of and (tr is SK or h>-.05): q=q+no*(of-h)
        d=q-Q[-1]; d/=np.linalg.norm(d)+1e-9; Q.append(q)
    return np.array(Q)
def resample(Q,m): a=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; u=np.linspace(0,a[-1],m); return np.stack([np.interp(u,a,Q[:,j]) for j in range(3)],1)
def smoo(Q,k):
    for _ in range(k): Q=Q.copy(); Q[1:-1]=.25*Q[:-2]+.5*Q[1:-1]+.25*Q[2:]
    return Q
PART=.008
def scalp(P):
    x=np.abs(P[:,0]); z=P[:,2]+rng.normal(0,.0035,len(P)); line=np.where(z>.035,1.765+.005*np.cos(np.clip(x/.05,0,1)*3.14)*0-.004*np.clip((x-.03)/.02,0,1),np.where(z>.008,1.768-.052*np.clip((.035-z)/.020,0,1),np.where(z>-.030,1.716,np.clip(1.716-(-.030-z)*1.4,1.622,9)))); line=np.where((x>.056)&(z>.004),np.minimum(line,1.766-.052*np.clip((.056-z)/.024,0,1)),line); line=np.where((x>.066)&(z>.002)&(z<.022),1.672,line); ear=(x>.0765)&(z>-.042)&(z<.006)&(P[:,1]<1.722); return np.clip((P[:,1]-line+.006*(rng.random(len(P))-.5))/.011+.05,0,1)*(~ear)
def curves(name,Pn,rad,mat):
    hc_=bpy.data.hair_curves.new(name); hc_.add_curves([Pn.shape[1]]*len(Pn)); hc_.attributes['position'].data.foreach_set('vector',Pn.astype(f4).ravel()); hc_.attributes.new('radius','FLOAT','POINT').data.foreach_set('value',rad.astype(f4).ravel()); ob=bpy.data.objects.new(name,hc_); link(ob); ob.parent=H.ob; ob.matrix_parent_inverse=M(); ob.matrix_basis=hair.ob.matrix_basis; hc_.materials.append(mat); return ob
def field(GR,GC,side,P,sd):
    """hairs between the guides: three nearest of the same side of the parting"""
    m=GC.shape[1]; out=np.empty((len(P),m,3),f4)
    for q in(-1,1):
        a=np.where(side==q)[0]; b=np.where(sd==q)[0]
        if not len(b): continue
        d,j=cKDTree(GR[a]).query(P[b],k=4); w=1/(d+.0015)**2; w/=w.sum(1)[:,None]; g=a[j]; C=(GC[g]*w[:,:,None,None]).sum(1); out[b]=C+(P[b]-C[:,0])[:,None]*np.linspace(1,.55,m)[None,:,None]
    return out
def fibre(P,sd,GR,GC,gs,ncl,cl0,cl1,wave,wl,fray,cut):
    """locks: hairs gather round the middle of their lock towards the tip, wave with it, and each is a little on its own"""
    n=len(P); m=GC.shape[1]; k=np.linspace(0,1,m)[None,:,None]; Y=field(GR,GC,gs,P,sd); ci=rng.choice(n,ncl,replace=False); cen=field(GR,GC,gs,P[ci],sd[ci]); j=np.empty(n,int)
    for q in(-1,1):
        b=np.where(sd==q)[0]; a=np.where(sd[ci]==q)[0]
        if len(b): j[b]=a[cKDTree(P[ci][a]).query(P[b])[1]]
    st=(cl0+(cl1-cl0)*rng.random(ncl))[j][:,None,None]; Y=Y*(1-st*k**.8)+cen[j]*st*k**.8
    ph=rng.random((ncl,3))*6.283; f=(1/wl*rng.uniform(.75,1.3,ncl))[:,None]; Ls=np.linalg.norm(np.diff(cen,axis=1),axis=2).sum(1)[:,None]; a_=k[...,0]*Ls*f*6.283; Wv=np.stack([np.sin(a_+ph[:,:1]),.35*np.sin(a_*.8+ph[:,1:2]),np.cos(a_+ph[:,2:])],2)*wave*rng.uniform(.4,1.4,ncl)[:,None,None]*np.minimum(1,k*2.2); Y=Y+Wv[j]
    nf=max(20,n//9); cf=rng.choice(n,nf,replace=False); jf=cKDTree(P[cf]).query(P)[1]; s2_=(rng.uniform(.25,.75,nf)[jf])[:,None,None]*k**.6; Y=Y*(1-s2_)+Y[cf][jf]*s2_
    a2=rng.random((n,3))*6.283; fr=rng.uniform(5,17,(n,1)); am=fray*np.where(rng.random(n)<.88,rng.uniform(.2,1,n),rng.uniform(1.5,4.5,n))[:,None,None]; Y=Y+np.stack([np.sin(k[...,0]*fr+a2[:,:1]),.4*np.sin(k[...,0]*fr*.7+a2[:,1:2]),np.cos(k[...,0]*fr+a2[:,2:])],2)*am*np.minimum(1,k*1.8)
    e=np.clip(rng.uniform(cut,1,n)*rng.uniform(.93,1,ncl)[j],.1,1)[:,None]*k[...,0]; i=np.minimum((e*(m-1)).astype(int),m-2); fq=(e*(m-1)-i)[...,None]; r_=np.arange(n)[:,None]; return Y[r_,i]*(1-fq)+Y[r_,i+1]*fq
def clear(Y,wear=True,of=.0012):
    """no hair inside skin or cloth"""
    S_=Y.shape; Q=Y.reshape(-1,3); 
    for i in range(0,len(Q)):
        if i%S_[1]<2: continue
        q=Q[i]; vq=V(q.tolist())
        for tr in((SK,WEAR) if wear and q[1]<1.60 else (SK,)):
            g=tr.find_nearest(vq,.02)
            if g[0] is None: continue
            no=g[1]
            if tr is SK and no.dot(vq-V((0,max(1.52,min(q[1],1.72)),-.02)))<0: no=-no
            h=(vq-g[0]).dot(no)
            if h<of: vq=vq+no*(of-h); Q[i]=vq[:]
    return Q.reshape(S_)
HM_=bpy.data.materials.new('hairA'); HM_.use_nodes=True; tt=HM_.node_tree; hb=tt.nodes.new('ShaderNodeBsdfHairPrincipled'); hb.parametrization='MELANIN'
for a_,b_ in(('Melanin',.90),('Melanin Redness',.45),('Roughness',.27),('Radial Roughness',.42),('Random Color',.42),('Random Roughness',.25),('Coat',.05)):
    if a_ in hb.inputs: hb.inputs[a_].default_value=b_
tt.links.new(hb.outputs[0],next(q for q in tt.nodes if q.type=='OUTPUT_MATERIAL').inputs[0])
# ---- the head: parted near the middle, thrown back from the brow, down to the shoulders
MS=30
def longhair(n,ng):
    P,Nn,_=samp(ng*3,lambda c:c[:,1]>1.61); ok=rng.random(len(P))<scalp(P); P,Nn=P[ok][:ng],Nn[ok][:ng]; GC=[]; sd=np.where(P[:,0]>PART,1,-1)
    for p,nn,q in zip(P,Nn,sd):
        h=np.clip((p[1]-1.64)/.15,0,1); fr=np.clip((p[2]-.0)/.09,0,1); lay=.0022+.0060*h+.0025*rng.random(); d0=np.array([q*(.55+.5*h),.15*fr,-.75-.3*fr])+nn*(.38+.38*fr); yend=rng.normal(1.475,.012)
        def F(x,a,d,q=q,fr=fr,h=h):
            back=np.exp(-a/.075); side=np.exp(-a/.05); low=x[1]<1.60; keep=-.10*np.clip((x[2]-(-.012))/.03,0,1.5) if x[1]<1.74 else 0.
            return np.array([q*.05*side+(q*.03 if x[1]>1.69 and abs(x[0])<.08 else 0)-(q*.075*np.clip((abs(x[0])-.066)/.02,0,1) if x[1]<1.70 else 0),-.11-.12*(1-back),-.10*back*(.5+fr)+keep])
        Q=grow(p,nn,d0,.42,.0065,F,lambda a,lay=lay:lay*min(1,a/.022)); e=np.where(Q[:,1]<yend)[0]; Q=Q[:max(6,e[0]+1)] if len(e) else Q; GC.append(resample(smoo(Q,3),MS))
    GC=np.array(GC); P2,_,_=samp(int(n*2.6),lambda c:c[:,1]>1.61); P2=P2[rng.random(len(P2))<scalp(P2)][:n]; s2=np.where(P2[:,0]>PART+.0022*np.sin(P2[:,2]*190)+rng.normal(0,.0012,len(P2)),1,-1); Y=fibre(P2,s2,P,GC,sd,max(20,n//45),.40,.90,.0036,.070,.0013,.74); return clear(Y)
STY=os.environ.get('STY','mid'); KN=np.array([0,1.676,-.128])
def styled(n,ng):
    P,Nn,_=samp(ng*3,lambda c:c[:,1]>1.61); ok=rng.random(len(P))<scalp(P); P,Nn=P[ok][:ng],Nn[ok][:ng]; GC=[]
    for p,nn in zip(P,Nn):
        h=np.clip((p[1]-1.70)/.09,0,1); fr=np.clip(p[2]/.09,0,1); x0=p[0]
        if STY=='back':   # drawn back tight and tied at the nape
            lay=.0016+.0040*h+.0012*rng.random(); d0=np.array([0,.25*fr,-1.])+nn*.22
            def F(x,a,d): v=KN-x; l=np.linalg.norm(v); return np.array([0,-.35,-.04]) if x[2]<-.118 and l<.03 or a>.24 else v/l*(.10+.012/max(l,.02))
            L=.34; e=1.52
        elif STY=='mid':  # thrown back from the brow with the hand, down to the neck
            lay=.0025+.0095*h+.0045*rng.random(); d0=np.array([x0*3.,.50*fr,-1.])+nn*(.30+.50*fr)+rng.normal(0,.05,3); L=.36; e=rng.normal(1.528,.014)
            def F(x,a,d): b_=np.exp(-a/.09); return np.array([-np.sign(x[0])*.06*np.clip((abs(x[0])-.070)/.02,0,1),-.07-.11*(1-b_),-.13*b_-.045*(x[2]>-.05)])
        else:             # cut with a knife a hand's breadth long
            lay=.0025+.0085*h+.003*rng.random(); L=(.030+.040*h)*rng.uniform(.8,1.15); e=0; d0=np.array([x0*5,.25-.5*(1-h),-.75*fr-.35])+nn*(.30+.42*h)+rng.normal(0,.10,3)
            def F(x,a,d): return np.array([0,-.20,-.05])
        Q=grow(p,nn,d0,L,.005,F,lambda a,lay=lay:lay*min(1,a/.02)); c_=np.where(Q[:,1]<e)[0]; Q=Q[:max(6,c_[0]+1)] if len(c_) else Q; GC.append(resample(smoo(Q,3),MS))
    GC=np.array(GC); P2,_,_=samp(int(n*2.6),lambda c:c[:,1]>1.61); P2=P2[rng.random(len(P2))<scalp(P2)][:n]; one=np.ones(len(P2),int); cl,c0,c1,wv,wl,fr_,cu={'back':(60,.15,.5,.0007,.09,.0007,.9),'mid':(70,.25,.72,.0030,.075,.0012,.74),'short':(26,.35,.8,.0022,.035,.0013,.6)}[STY]
    return clear(fibre(P2,one,P,GC,np.ones(len(P),int),max(20,n//cl),c0,c1,wv,wl,fr_,cu))
def beard(n,ng):
    def dens(P,l):
        x=np.abs(P[:,0]); line=1.632+1.05*np.clip(x-.040,0,1); g=np.clip((line-P[:,1])/.008,0,1)*np.clip((P[:,1]-1.548)/.012,0,1); mth=(P[:,1]>1.612)&(x<.030); g=np.where(mth,0,g); return g*(l<.12)
    bx=lambda c:(c[:,1]>1.535)&(c[:,1]<1.70)&(c[:,2]>-.012)&(np.abs(c[:,0])<.095); P,Nn,l=samp(ng*4,bx); ok=rng.random(len(P))<dens(P,l); P,Nn=P[ok][:ng],Nn[ok][:ng]; sd=np.where(P[:,0]>0,1,-1); GC=[]
    for p,nn in zip(P,Nn):
        x=abs(p[0]); c_=np.exp(-(x/.034)**2); L=.014+.040*c_+.012*np.clip((1.62-p[1])/.05,0,1); lay=.002+.007*np.clip((p[1]-1.56)/.08,0,1); d0=nn*.8+np.array([0,-1.,.15])
        GC.append(resample(smoo(grow(p,nn,d0,L,.004,lambda q,a,d:np.array([-q[0]*2.2*min(1,a/.02),-.16,-.02 if a>.03 else .03]),lambda a,lay=lay:lay*min(1,a/.012)),2),14))
    GC=np.array(GC); P2,_,l=samp(int(n*4),bx); P2=P2[rng.random(len(P2))<dens(P2,l)][:n]; return clear(fibre(P2,np.where(P2[:,0]>0,1,-1),P,GC,sd,max(20,n//24),.25,.75,.0016,.030,.0010,.62))
def mous(n):
    P,Nn,l=samp(n*5,lambda c:(np.abs(c[:,0])<.034)&(c[:,1]>1.625)&(c[:,1]<1.658)&(c[:,2]>.05)); x=np.abs(P[:,0]); u=x/.031; top=1.6510-.0125*u**1.6; bot=1.6400-.0125*np.clip(u-.35,0,1)**1.2; g=np.clip((top-P[:,1])/.0025,0,1)*np.clip((P[:,1]-bot)/.0015,0,1)*np.where(x<.002,.4,1); ok=(rng.random(len(P))<g)&(l<.4); P,Nn=P[ok][:n],Nn[ok][:n]; Y=[]
    for p,nn in zip(P,Nn):
        q=np.sign(p[0]); uu=abs(p[0])/.031; L=rng.uniform(.007,.013)+.009*uu; d0=nn*.25+np.array([q*(.35+.55*uu),-.95,.05])+rng.normal(0,.10,3); Y.append(resample(grow(p,nn,d0,L,.0022,lambda x_,a,d:np.array([q*.02,-.12,-.06]),lambda a:min(.0035,.25*a),False),8))
    return np.array(Y)
T1=time.time(); n=int(os.environ.get('NH','70000')); CUR=[]; Yh=styled(n,900); print('hair',Yh.shape,round(time.time()-T1),flush=True); Yb=beard(int(n*.36),600); Ym=mous(n//16); print('beard',Yb.shape,Ym.shape,round(time.time()-T1),flush=True)
for nm,Y,r_ in(('long',Yh,.000050),('beard',Yb,.000055),('mous',Ym,.000055)): m=Y.shape[1]; CUR.append((nm,Y.copy(),curves(nm,Y,np.tile(r_*(1-.7*np.linspace(0,1,m)**3),(len(Y),1)),HM_)))
hair.ob.data.materials.clear(); hair.ob.data.materials.append(HM_)
# ---- years, wind and war: lines and an old scar, painted from the front over the rest shape
from scipy.ndimage import gaussian_filter; blur=lambda a,q: gaussian_filter(a,q).astype(f4); PX=2048; xs=np.linspace(-.1,.1,PX); ys=np.linspace(1.59,1.79,PX); GXx,GYy=np.meshgrid(xs,ys); hgt=np.zeros((PX,PX),f4); red=np.zeros((PX,PX),f4)
def line_(pts,w,dep,both=True,img=None):
    pts=np.array(pts); n=max(2,len(pts)*12); u=np.linspace(0,len(pts)-1,n); k_=np.arange(len(pts)); from scipy.interpolate import make_interp_spline as sp_; c=sp_(k_,pts,k=min(2,len(pts)-1))(u); c=c+rng.normal(0,.00018,c.shape)
    tt_=np.linspace(0,1,1200); cx_=np.interp(tt_,np.linspace(0,1,n),c[:,0]); cy_=np.interp(tt_,np.linspace(0,1,n),c[:,1]); f_=np.sin(np.pi*np.clip(tt_,.02,.98))**.6; pw=w/.2*PX*.5
    for q in((1,-1) if both else (1,)):
        ix=((cx_*q+.1)/.2*PX); iy=((cy_-1.59)/.2*PX); x0_,x1_=int(ix.min()-6*pw),int(ix.max()+6*pw)+1; y0_,y1_=int(iy.min()-6*pw),int(iy.max()+6*pw)+1; yy_,xx_=np.mgrid[y0_:y1_,x0_:x1_]; d_,j_=cKDTree(np.stack([ix,iy],1)).query(np.stack([xx_.ravel(),yy_.ravel()],1)); (hgt if img is None else img)[y0_:y1_,x0_:x1_]+=(np.exp(-(d_/pw)**2)*f_[j_]).reshape(xx_.shape)*dep
line_([(.0075,1.7215),(.0066,1.714),(.0072,1.7055)],.0022,-1.15); line_([(.0118,1.7235),(.0108,1.718)],.0010,-.45); line_([(-.004,1.7035),(.004,1.7033)],.0011,-.45,False)
for a_ in(-.32,-.05,.24,.52): line_([(.0495,1.6985+.006*a_),(.0565,1.6985+.0125*a_),(.063,1.6975+.020*a_)],.0008,-.60)
line_([(.018,1.6885),(.028,1.6825),(.040,1.6835)],.0012,-.50); line_([(.024,1.6795),(.035,1.6765),(.046,1.680)],.0009,-.32); line_([(.0165,1.668),(.0235,1.659),(.0295,1.647)],.0036,-1.05)
for y_,d_,a0,b0 in((1.7385,.50,-.030,.026),(1.7465,.62,-.041,.036),(1.7555,.36,-.024,.040)): line_([(a0,y_+.0004),(a0*.5,y_+.0032),(.002,y_+.0008),(b0*.5,y_+.0036),(b0,y_+.0010)],.0026,-d_*.9,False); line_([(a0*.8,y_+.0016),(a0*.35,y_+.0027),(b0*.2,y_+.0014),(b0*.7,y_+.0030)],.0010,-d_*.35,False)
_cs=fw*math.cos(math.radians(float(os.environ['ANG'])))+lf*math.sin(math.radians(float(os.environ['ANG']))); SS=1. if (H.ob.matrix_world.to_3x3()@V((1,0,0))).dot(_cs)>0 else -1.; print('scar side',SS); sc_=[(.0375,1.7345),(.0400,1.7225),(.0445,1.7100)]; sc2=[(.0505,1.6880),(.0535,1.6760),(.0525,1.6620)]
for q_ in(sc_,sc2): P__=[(a*SS,b) for a,b in q_]; line_(P__,.0044,1.1,False); line_(P__,.0016,-2.6,False); line_(P__,.0040,1.5,False,red)
v_=rng.random((PX,PX)).astype(f4); po_=blur(v_,1.6); po_=(po_-po_.mean())/po_.std(); fo_=blur(rng.random((PX,PX)).astype(f4),5.); fo_=(fo_-fo_.mean())/fo_.std(); PORE=-.11*np.clip(-po_-.2,0,2.5)+.045*fo_
IM_=bpy.data.images.new('lines',PX,PX,float_buffer=True); IM_.colorspace_settings.name='Non-Color'; px_=np.ones((PX,PX,4),f4); px_[...,0]=.5+hgt*.2; px_[...,1]=np.clip(red,0,1); px_[...,2]=np.clip(-hgt,0,1); IM_.pixels.foreach_set(px_.ravel()); IM_.update()
ft=sk.node_tree; bs=next(q for q in ft.nodes if q.type=='BSDF_PRINCIPLED'); L_=ft.links.new; at_=ft.nodes.new('ShaderNodeAttribute'); at_.attribute_name='rest'; mp=ft.nodes.new('ShaderNodeMapping'); mp.vector_type='POINT'; mp.inputs['Scale'].default_value=(5,5,0); mp.inputs['Location'].default_value=(.5,-1.59*5,0); L_(at_.outputs['Vector'],mp.inputs['Vector']); im=ft.nodes.new('ShaderNodeTexImage'); im.image=IM_; im.extension='EXTEND'; im.interpolation='Cubic'; L_(mp.outputs[0],im.inputs[0]); se=ft.nodes.new('ShaderNodeSeparateColor'); L_(im.outputs[0],se.inputs[0]); sz=ft.nodes.new('ShaderNodeSeparateXYZ'); L_(at_.outputs['Vector'],sz.inputs[0]); fr_=ft.nodes.new('ShaderNodeMapRange'); L_(sz.outputs[2],fr_.inputs[0]); fr_.inputs[1].default_value=.022; fr_.inputs[2].default_value=.045
bu=ft.nodes.new('ShaderNodeBump'); bu.inputs['Distance'].default_value=.0055; L_(fr_.outputs[0],bu.inputs['Strength']); L_(se.outputs[0],bu.inputs['Height']); L_(bs.inputs['Normal'].links[0].from_socket,bu.inputs['Normal']); L_(bu.outputs[0],bs.inputs['Normal'])
IP=bpy.data.images.new('pores',PX,PX,float_buffer=True); IP.colorspace_settings.name='Non-Color'; px_[...,0]=.5+PORE*.2; IP.pixels.foreach_set(px_.ravel()); IP.update(); ip=ft.nodes.new('ShaderNodeTexImage'); ip.image=IP; ip.interpolation='Cubic'; L_(mp.outputs[0],ip.inputs[0]); mk=ft.nodes.new('ShaderNodeMath'); mk.operation='MULTIPLY'; L_(fr_.outputs[0],mk.inputs[0]); PK=mk.inputs[1]; PK.default_value=1.; bp=ft.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value=.0055; L_(mk.outputs[0],bp.inputs['Strength']); L_(ip.outputs[0],bp.inputs['Height']); L_(bu.outputs[0],bp.inputs['Normal']); L_(bp.outputs[0],bs.inputs['Normal'])
def mixc_(fac_sock,k_,col):
    mu=ft.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L_(fac_sock,mu.inputs[0]); mu.inputs[1].default_value=k_; m2_=ft.nodes.new('ShaderNodeMath'); m2_.operation='MULTIPLY'; L_(mu.outputs[0],m2_.inputs[0]); L_(fr_.outputs[0],m2_.inputs[1]); mx=ft.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; L_(m2_.outputs[0],mx.inputs[0]); L_(bs.inputs['Base Color'].links[0].from_socket,mx.inputs[6]); mx.inputs[7].default_value=(*col,1); L_(mx.outputs[2],bs.inputs['Base Color'])
mixc_(se.outputs[2],.55,(.12,.050,.030)); mixc_(se.outputs[1],.85,(.56,.31,.23)); bs.inputs['Subsurface Scale'].default_value=.0032
hb_=hair.ob.data; cp=np.empty(len(hb_.points)*3,f4); hb_.attributes['position'].data.foreach_get('vector',cp); cp=cp.reshape(-1,3); X0=hair.X0; st_=np.r_[0,np.cumsum(hair.n)[:-1]]; rt=X0[st_]; dx=np.abs(rt[:,0]*SS-np.interp(-rt[:,1],[-1.7345,-1.7225,-1.7100],[.0375,.0400,.0445])); kill=(dx<.0016)&(rt[:,1]>1.703)&(rt[:,1]<1.735); rd=np.empty(len(hb_.points),f4); hb_.attributes['radius'].data.foreach_get('value',rd); rd[np.repeat(kill,hair.n)]=0; hb_.attributes['radius'].data.foreach_set('value',rd); print('brow cut',int(kill.sum()))
# the skin of the neck lies under the coat, and is not cut
COAT=bvh(['m21']); Y2=Y_.copy(); mv=0
for i_ in np.where((X[:,1]<1.575)&(X[:,1]>1.40))[0]:
    p_=V(Y2[i_].tolist()); g_=COAT.find_nearest(p_,.06)
    if g_[0]:
        n_v=np.array(g_[1]); n_v=n_v if n_v@(np.array(g_[0])-np.array([0,1.44,-.03]))>0 else -n_v; h_=(np.array(p_)-np.array(g_[0]))@n_v; la=abs(p_[0])
        if h_>-.006 and la>.060: Y2[i_]+=n_v*(-.006-h_)*min(1,(la-.060)/.018); mv+=1
H.me.vertices.foreach_set('co',H.bl(Y2).ravel()); H.me.update(); me_=H.me; mi_=np.empty(len(me_.polygons),np.int32); me_.polygons.foreach_get('material_index',mi_)
for i_,f_ in enumerate(H.F):
    if mi_[i_]==4 and np.abs(X[list(f_),0]).max()<.17 and X[list(f_),1].min()>1.43: mi_[i_]=0
me_.polygons.foreach_set('material_index',mi_); print('neck laid',mv)
sk_o,sk_f=OBJ['m24']; RS=np.fromfile(D+'/m24.rest',f4).reshape(-1,3)[sk_f]; sk_o.data.materials.append(no_.m); ms_=np.zeros(len(sk_o.data.polygons),np.int32)
for p in sk_o.data.polygons:
    v=list(p.vertices); ms_[p.index]=len(sk_o.data.materials)-1 if RS[v,1].min()>1.40 and np.abs(RS[v,0]).max()<.30 else p.material_index
sk_o.data.polygons.foreach_set('material_index',ms_)

# ---- every frame: the head turns, the hair goes with it, its ends lie on the shoulders and stir in the wind
ex0=hair.hc.materials; WK=['m21','m25','m26']; o21,f21=OBJ['m21']; R21=np.fromfile(D+'/m21.rest',f4).reshape(-1,3)[f21]; SH=(R21[:,1]>1.44)&(np.abs(R21[:,0])<.20); C0=rest(at('m21',T_)[f21])[SH]; TC=cKDTree(C0)
prep=[]
for nm,Y,ob in CUR:
    lo_=np.clip((1.605-Y[...,1])/.075,0,1)*(1. if nm=='long' else .35 if nm=='beard' else 0.); lo_=lo_*lo_*(3-2*lo_); k_=np.linspace(0,1,Y.shape[1])[None,:,None]; d_,j_=TC.query(Y.reshape(-1,3),k=6); w_=1/(d_+.01)**2; w_/=w_.sum(1)[:,None]; ph_=np.random.default_rng(3).normal(0,.5,(len(Y),1,1)); prep.append((nm,Y,ob,lo_[...,None],k_,j_,w_,ph_))
XW=np.array([math.cos(.9),0,-math.sin(.9)])
def pose(t):
    R,s,o_=head(t); globals().update(R=R,s=s,o_=o_); lid=max(0,1-abs(t-2.55)/.10); E_=dict(EX); L0=E_.pop('shutL',0); E_.pop('shutR',0); E_['shutL']=E_['shutR']=L0*(1-lid)+min(1,lid*1.25); E_['open']=.003+.003*math.sin(t*1.7)
    P_=at(FC,t); loc_=(P_-o_)@R/s-RF; dl_=(loc_[jn]*wn[:,:,None]).sum(1)*(1-he)+SCULPT; Y_=H.pose(**E_)+(XN-H.X)+dl_; HC[0]=R@np.array([0,1.66,-.01])*s+o_; things(t)
    CT=bvh(['m21']); Y2=Y_.copy()
    for i_ in np.where((X[:,1]<1.575)&(X[:,1]>1.40))[0]:
        p_=V(Y2[i_].tolist()); g_=CT.find_nearest(p_,.06)
        if g_[0]:
            n_v=np.array(g_[1]); n_v=n_v if n_v@(np.array(g_[0])-np.array([0,1.44,-.03]))>0 else -n_v; h_=(np.array(p_)-np.array(g_[0]))@n_v; la=abs(p_[0])
            if h_>-.006 and la>.060: Y2[i_]+=n_v*(-.006-h_)*min(1,(la-.060)/.018)
    H.me.vertices.foreach_set('co',H.bl(Y2).ravel()); H.me.update(); hair.set(E_,(XN-H.X)+dl_); HD.gaze(H,.010*math.sin(t*.9),.008*math.sin(t*1.3+1))
    dC=rest(at('m21',t)[f21])[SH]-C0; wd=math.sin(t*1.7)*.5+math.sin(t*2.9+1)*.3
    for nm,Y,ob,lo_,k_,j_,w_,ph_ in prep:
        Q=Y+(dC[j_]*w_[...,None]).sum(1).reshape(Y.shape)*lo_
        if nm=='long': Q=Q+XW*(k_**2*(.0035*wd+.0022*np.sin(t*4.1+ph_*5+k_*3)))*(.35+.65*(1-lo_))
        ob.data.attributes['position'].data.foreach_set('vector',Q.astype(f4).ravel()); ob.data.update_tag()
bpy.data.lights['fill'].energy=float(os.environ.get('FL','20')); so_=next(o for o in sc.objects if o.type=='LIGHT' and o.data.name=='sun'); so_.rotation_mode='XYZ'; so_.rotation_euler.z+=math.radians(float(os.environ.get('SROT','16')))
sc.cycles.samples=S_P; bpy.data.lights['sun'].energy=float(os.environ.get('SUN2','6.5'))
bm_=__import__('bmesh').new(); __import__('bmesh').ops.create_circle(bm_,cap_ends=True,segments=40,radius=.26); mt9=cto.data.materials[0]; bm_.to_mesh(cto.data); bm_.free(); cto.data.materials.clear(); cto.data.materials.append(mt9); sc.cycles.use_denoising=True; sc.cycles.adaptive_threshold=.04; sc.cycles.max_bounces=7; sc.cycles.transparent_max_bounces=20
print('ready',round(time.time()-T0,1),flush=True); n_=0
for f in(LIST if FR_=='all' else [int(x) for x in FR_.split(',')]):
    fn=f'{OUT_}{f:04d}.png'
    if os.path.exists(fn) and FR_=='all': continue
    t1=time.time(); t=f/24; pose(t); bu.inputs["Distance"].default_value=.0055*(.25+.75*float(np.clip((t-.9)/1.2,0,1))); PK.default_value=.12+.88*float(np.clip((t-1.6)/1.4,0,1)); a_=time.time()-t1; view(t,f); sc.frame_set(f); sc.render.filepath=fn+'.tmp.png'; bpy.ops.render.render(write_still=True); os.replace(fn+'.tmp.png',fn); print('done',f,round(a_,1),round(time.time()-t1,1),flush=True); n_+=1
    if n_>=int(os.environ.get('BATCH','999')): break
