# the maps: the country painted in water colour and ink from the heights of the game, with its real wagons, houses and trees laid on (shot.js)
import json,sys,math,random,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
S='/tmp/claude-0/s/902522923698/scratchpad/map/'; d=json.load(open(S+'d.json')); T=json.load(open(S+'tiles.json')); K=.9
OUT={'home':3,'camp':14,'land':3,'selo':18,'fore':14,'dan':5}
def fbm(h,w,s,seed,o=5):
    r=np.random.default_rng(seed); out=np.zeros((h,w),np.float32); a=1;t=0
    for i in range(o):
        q=max(2,s/2**i); n=r.random((int(h/q)+3,int(w/q)+3)).astype(np.float32); z=nd.zoom(n,(q,q),order=1 if q<3 else 3)[:h,:w]
        if z.shape!=(h,w): z=np.pad(z,((0,h-z.shape[0]),(0,w-z.shape[1])),'edge')
        out+=a*z; t+=a; a*=.5
    return out/t
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
hexc=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)],np.float32)
lerp_=lambda a,b,t:a+(b-a)*t
def paint(k):
    cx,cv,w,pm,lim=T['A'][k]; s=OUT[k]; W=round(w*s); Hh=round(w*758/860*s); src={'camp':'home','selo':'land'}.get(k,k); D=d[src]
    H=np.array(D['H'],np.float32).reshape(D['h'],D['w'])/100; dep=np.array(D['D'],np.float32).reshape(D['h'],D['w'])/50; B=np.array(D['B'],np.float32).reshape(D['h'],D['w'])
    x1=cx+w/2; hz=w*758/860; pad=34; vt=cv+hz/2+pad*0; 
    # plan grid (north up, west left): rows z from top, a little more than the sheet
    zt=cv+hz/2+4; zb=cv-hz/2-(30 if k in('land','selo','fore') else 12); nz=round((zt-zb)*s); X=x1-(np.arange(W)+.5)/s; Z=zt-(np.arange(nz)+.5)/s
    ii=(D['x1']-X)/D['st']; jj=(D['z1']-Z)/D['st']; J,I=np.meshgrid(jj,ii,indexing='ij'); g=lambda a,o=3:nd.map_coordinates(a,[J,I],order=o,mode='nearest')
    h=g(H); dp=g(dep,1); b=g(B,1 if src!='land' else 0) if k!='selo' else g(np.where(B>1.5,2,B),1)
    XX=X[None,:]; ZZ=Z[:,None]
    # beyond the walked country the steppe goes on: low swells
    if src in('home','land'):
        far=sm(195,250,np.abs(XX-(0 if src=='home' else 8192)))*np.ones_like(h); nn=fbm(nz,W,60*s,7,4); rol=(nn-.5)*26
        if src=='home':
            rz=np.interp(X,[q[0] for q in d['river']],[q[1] for q in d['river']])[None,:]; vd=np.abs(ZZ-rz); dp=np.where(far>0,np.where(vd<9.5,lerp_(dp,np.minimum(1.9,(9.5-vd)*.35),np.maximum(far,(np.abs(XX)>222)*1.)),-1),dp); h=h+far*rol*sm(12,40,vd)
        else: h=h+far*rol*(XX>8192)
    water=dp>0; hz_=h.copy()
    gx=nd.gaussian_filter(np.gradient(h,axis=1)*s,1.2); gy=nd.gaussian_filter(np.gradient(h,axis=0)*s,1.2)
    lit=(gx*.75+gy*.65); big=nd.gaussian_filter(h,14*s if s<8 else 5*s); rel=h-big
    n1=fbm(nz,W,34*s if s<8 else 16*s,1); n2=fbm(nz,W,9*s if s<8 else 3*s,2); n3=np.random.default_rng(3).normal(0,1,(nz,W)).astype(np.float32); n3=nd.gaussian_filter(n3,.8); n3/=n3.std()
    straw,green,olive,earth=hexc('#dcc386'),hexc('#b0ab6c'),hexc('#8d9057'),hexc('#c3a06c')
    wet=np.exp(-np.maximum(0,nd.distance_transform_edt(~water)/s)/(16 if s<8 else 9)) if water.any() else np.zeros_like(h)
    t=np.clip(sm(.40,.62,n1*.7+n2*.3)+wet*.9-rel*.10,0,1)[...,None]; c=straw*(1-t)+green*t; t=np.clip(sm(.60,.80,n1*.5+n2*.5)+wet*.55*n2*2,0,1)[...,None]*.75; c=c*(1-t)+olive*t
    if k in('fore',): t=(.55+.3*n2)[...,None]; c=c*(1-t)+hexc('#7f8a4e')*t; clear=(1-sm(20,34,np.hypot(XX-d['fc']['x'],ZZ-d['fc']['z'])))[...,None]*.7; c=c*(1-clear)+hexc('#c9bd78')*clear
    if src=='land':
        e=np.clip(np.where(b>1.5,0,b),0,1); e=nd.gaussian_filter(e,1)[...,None]*.8; c=c*(1-e)+earth*e; wh=nd.gaussian_filter((b>1.5).astype(np.float32),.8)[...,None]; rows=(np.sin(ZZ*2*np.pi/(2.6 if s<8 else 1.3)+n2*2)*.5+.5)[...,None]; c=c*(1-wh)+(hexc('#e2b646')*(1-.22*rows))*wh
        cw=nd.gaussian_filter((h>-0.2)&(h<8.3)&(np.hypot(gx,gy)>.33),1.0*s*.5)[...,None]*.6; c=c*(1-cw)+hexc('#c9a36a')*cw
    if k=='camp' or src=='home':
        r=np.hypot(XX+10,ZZ-430); e=((1-sm(38,58,r))*(.35+.6*n2)*(1. if s>8 else .8)+np.exp(-((r-50)/6)**2)*.25)[...,None]; c=c*(1-e)+earth*e
    # roads, worn into the ground
    def road(P,wd,a):
        nonlocal c
        im=Image.new('L',(W,nz),0); ImageDraw.Draw(im).line([((x1-p[0])*s,(zt-p[1])*s) for p in P],fill=255,width=max(2,round(wd*s)),joint='curve'); m=nd.gaussian_filter(np.asarray(im,np.float32)/255,wd*s*.35); m=np.clip(m*(1.1+(n2-.5)*1.6),0,1)[...,None]*a; c=c*(1-m)+hexc('#e6d2a0')*m
        em=np.clip(nd.gaussian_filter(np.asarray(im,np.float32)/255,wd*s*.8)-m[...,0],0,1)[...,None]*.35; c=c*(1-em)+hexc('#8d6c41')*em
    def curve(P): 
        P=np.array(P,float); t=np.arange(len(P)); from scipy.interpolate import PchipInterpolator as C; u=np.linspace(0,len(P)-1,len(P)*14); return np.c_[C(t,P[:,0])(u)+np.sin(u*3.1)*1.0,C(t,P[:,1])(u)]
    if src=='home' : 
        f=d['pts']['FORD']; road(curve([(q['x'],q['z']) for q in d['trail']]),3.2,.75); wr=[(q['x'],q['z']) for q in d['wroad']]+[(300,398),(440,386)]; road(curve(wr),3.2,.75)
    if src=='land': road(curve([(q['x']+8192,q['z']) for q in d['lroad']]),3.2,.75); road(curve([(q['x']+8192,q['z']) for q in d['ldown']]),2.6,.75)
    # light: warm on the north-west, cool violet in the shade; hollows gather the wash
    amp=1.7 if s<8 else 1.0; L=np.clip(lit*amp,-1,1); up=np.clip(-L,0,1)[...,None]; dn=np.clip(L,0,1)[...,None]; up,dn=dn,up
    # gx>0: rises to the east, so the slope looks west: lit
    c=c*(1-dn**.8*.62)+hexc('#5b4a52')*(dn**.8*.62*.85); c=c+(hexc('#fff3cf')-c)*np.clip(up*1.0,0,.62); hol=np.clip(-rel/3.2,0,1)[...,None]*.22; c=c*(1-hol)+hexc('#6e6a48')*hol
    # water: washes laid one over another, darker to the deep, a dark edge, and thin lines that follow the bank
    if water.any():
        di=nd.distance_transform_edt(water)/s; q=np.clip(dp/2.6,0,1)[...,None]; wc=hexc('#9dbdaa')*(1-q)+hexc('#3f7580')*q; q2=np.clip((dp-2.6)/5,0,1)[...,None]; wc=wc*(1-q2)+hexc('#25525f')*q2; wc=wc*(.90+.22*n1[...,None])+(n2[...,None]-.5)*14
        lw=1.0 if s<8 else 2.0
        for i,r in enumerate([1.6,3.7,6.6,10.6,16,23] if s<8 else [.7,1.6,2.8,4.4,6.6,9.6]):
            m=np.exp(-((di*s-(r*s+(n2-.5)*2.4*s*.4))/lw)**2)*(.42*.8**i); m=(m*(.5+n2))[...,None]; wc=wc*(1-m)+hexc('#d5e4d2')*m
        if k=='dan' or k=='land':
            rip=np.sin((ZZ if k=='dan' else XX)*.9+n1*26+n2*5); m=(sm(.93,1,rip)*sm(.52,.7,n2)*.3)[...,None]; wc=wc*(1-m)+hexc('#d5e4d2')*m
        a=nd.gaussian_filter(water.astype(np.float32),.7)[...,None]; c=c*(1-a)+wc*a
        ds=nd.distance_transform_edt(~water)/s; edge=np.where(water,di,ds); m=np.exp(-(edge*s/(1.5 if s<8 else 2.6))**2)[...,None]*.8; c=c*(1-m)+hexc('#33302a')*m
        m=(np.exp(-np.maximum(0,ds-.4)/(1.6 if s<8 else 1))*(~water)*.5)[...,None]; c=c*(1-m)+hexc('#8a7547')*m
    # ink hatching down the steep slopes
    st_=np.hypot(gx,gy); ang=np.arctan2(gy,gx); u=(-np.sin(ang)*np.arange(W)[None,:]*0+0)
    # slant: land rises on the sheet by K for a metre of height
    ys=np.arange(Hh); R=np.zeros((Hh,W,3),np.float32); vt=cv+hz/2; V=(Z[:,None]+K*h); surf=np.where(water,-0.55,h); V=Z[:,None]+K*surf; V=np.minimum.accumulate(V,axis=0) if False else V
    want=vt-(ys+.5)/s; idx=np.zeros((Hh,W),np.float32); rows=np.arange(nz,dtype=np.float32)
    for x in range(W):
        v=V[:,x]; # from the south up: a point is hidden by what stands in front (south) and reaches higher
        m=np.maximum.accumulate(v[::-1])[::-1]; vis=v>=m-1e-6; vv=v[vis]; rr=rows[vis]; idx[:,x]=np.interp(want,vv[::-1],rr[::-1])
    CC=np.arange(W)[None,:].repeat(Hh,0); 
    for q in range(3): R[...,q]=nd.map_coordinates(c[...,q],[idx,CC],order=1,mode='nearest')
    wm=nd.map_coordinates(water.astype(np.float32),[idx,CC],order=1,mode='nearest')
    # pen work: grass, and strokes down the slopes as on old maps
    q4=2; pen=Image.new('L',(W*q4,Hh*q4),0); P4=ImageDraw.Draw(pen); rr_=random.Random(k); sc=s if s<8 else s*.62; u=1/s
    def at(a,b): i=int((x1-a)*s); j=int((zt-b)*s); return (i,j) if 2<=i<W-2 and 2<=j<nz-2 else None
    def pt(i,j): return (i*q4,(vt-V[j,i])*s*q4)
    grav=np.stack([nd.gaussian_filter(gx,1.5),nd.gaussian_filter(gy,1.5)],-1); sl=np.hypot(grav[...,0],grav[...,1]); rough=nd.maximum_filter(1-c.mean(-1)/255,3)
    for _ in range(int(W*nz/(26 if s<8 else 90))):
        i=rr_.randrange(4,W-4); j=rr_.randrange(4,nz-4); q=sl[j,i]
        if water[j,i] or q<.20 or rr_.random()>min(1,(q-.16)*2.4): continue
        g_=grav[j,i]/q; n_=(5+7*min(1,q))*(s/3 if s<8 else 2.0); a,b9=pt(i,j); i2=int(i-g_[0]*n_); j2=int(j-g_[1]*n_)
        if not(0<=i2<W and 0<=j2<nz) or water[j2,i2]: continue
        e_=pt(i2,j2); shade=float(np.clip((-g_[0]*.7-g_[1]*.7)*.5+.55,.25,1)); P4.line([(a,b9),e_],fill=int(150*shade),width=2 if s<8 else 3)
    step=11 if s<8 else 3.2
    for _ in range(int(w*(zt-zb)/step**2)):
        a_=x1-rr_.random()*w; b_=zt-rr_.random()*(zt-zb); o=at(a_,b_)
        if not o or water[o[1],o[0]] or sl[o[1],o[0]]>.3 or n1[o[1],o[0]]+rr_.random()*.3<.52: continue
        if src=='home' and (math.hypot(a_+10,b_-430)<56 or math.hypot(a_-32,b_+80)<30): continue
        if src=='land' and (math.hypot(a_-8267,b_-190)<46 or b[o[1],o[0]]>1.2): continue
        X0,Y0=pt(*o); hgt=(8+rr_.random()*6)*(1 if s<8 else 2.1); m_=rr_.randrange(3,6)
        for z_ in range(m_): d_=(z_-(m_-1)/2)/m_; P4.line([(X0+d_*hgt*.7,Y0),(X0+d_*hgt*1.1,Y0-hgt*.6),(X0+d_*hgt*2.0+hgt*.15,Y0-hgt*(1-abs(d_)*.5))],fill=135,width=2 if s<8 else 4)
    pm_=np.asarray(pen.resize((W,Hh),Image.BOX),np.float32)[...,None]/255; R=R*(1-pm_)+hexc('#4a3420')*pm_
    # silhouettes of hills and banks
    jump=np.clip((np.abs(np.gradient(idx,axis=0))-1.55)/1.2,0,1); jump=nd.gaussian_filter(jump,.7)*(1-wm); m=np.clip(jump*1.1,0,.45)[...,None]; R=R*(1-m)+hexc('#4a3826')*m
    # the things of the country
    O=np.zeros((Hh,W,4),np.float32)
    for (kk,i,j,X_,V_,hw,hh,Wt,z) in T['T']:
        if kk!=k: continue
        try: im=Image.open(S+f'v_{k}_{i}_{j}.png').convert('RGBA')
        except Exception as e: print('no',k,i,j); continue
        a=np.asarray(im,np.float32); a[...,:3]*=a[...,3:]/255; im2=[np.asarray(Image.fromarray(a[...,q]).resize((round(hw*2*s),round(hh*2*s)),Image.BOX),np.float32) for q in range(4)]; a=np.stack(im2,-1); l=round((x1-X_-hw)*s); t=round((vt-V_-hh)*s)
        y0,y1,x0_,x1_=max(0,t),min(Hh,t+a.shape[0]),max(0,l),min(W,l+a.shape[1]); O[y0:y1,x0_:x1_]=a[y0-t:y1-t,x0_-l:x1_-l]
    if k=='home':
        i0,i1=int((x1-32-34)*s),int((x1-32+34)*s); j0,j1=int((vt+80-26)*s),int((vt+80+30)*s); global PER; PER=(i0,j0,i1,j1); NOP=O.copy(); NOP[j0:j1,i0:i1]=0; return R,(O,NOP),wm,(cx,cv,w,s,W,Hh,vt,x1)
    return R,O,wm,(cx,cv,w,s,W,Hh,vt,x1)
def finish(k,R,O,wm,M):
    cx,cv,w,s,W,Hh,vt,x1=M; A=O[...,3]/255; col=O[...,:3]/np.maximum(A,.02)[...,None]
    solid=A.copy(); f=s/3 if s<8 else 1
    # shadow on the ground to the south-east
    sh=np.zeros_like(A); L=(2.2 if s<8 else 3.2)*s
    for q in np.linspace(.15,1,9): sh=np.maximum(sh,nd.shift(A,(L*q*.42,L*q),order=1)*1.0)
    sh=nd.gaussian_filter(sh,.5*s*.5)*(1-wm*.4); m=(np.clip(sh,0,1)*.42)[...,None]; R=R*(1-m)+hexc('#4a3b3a')*m
    # colour: lifted and washed, as paint; ink where the form turns
    g=col.mean(-1,keepdims=True); col=g+(col-g)*1.35; col=255*np.clip(col/255,0,1)**.72; lum=col.mean(-1)*A; lb=nd.gaussian_filter(lum,1.0); e=np.hypot(nd.sobel(lb,0),nd.sobel(lb,1))/4; ea=np.hypot(nd.sobel(nd.gaussian_filter(A,.6),0),nd.sobel(nd.gaussian_filter(A,.6),1))/4
    ink=np.clip(np.clip((e-9)/36,0,1)*.6*(A>.4)+np.clip(ea*3.6,0,1)*.85,0,1); a=A[...,None]; R=R*(1-a)+(col*.90+hexc('#e8d3a0')*.10)*a; m=(ink*.8)[...,None]; R=R*(1-m)+hexc('#2f2117')*m
    # paper: fibre, pigment that settles in the grain, old stains, darker rim
    n=fbm(Hh,W,5,11,3); fi=nd.gaussian_filter1d(np.random.default_rng(5).normal(0,1,(Hh,W)).astype(np.float32),7,axis=1); fi/=fi.std(); gr=np.random.default_rng(9).normal(0,1,(Hh,W)).astype(np.float32); st=fbm(Hh,W,W/5,21,4)
    R*=(1+(n-.5)*.17+fi*.014+gr*.018+(st-.5)*.22)[...,None]; R=R*hexc('#fff6e0')/255; m=sm(.62,.8,st)[...,None]*.12; R=R*(1-m)+hexc('#8f6a3c')*m
    y,x=np.mgrid[0:Hh,0:W]; e=np.minimum(np.minimum(x,W-1-x),np.minimum(y,Hh-1-y))/(W*.5); m=((1-sm(0,.16,e+(n-.5)*.05))*.34)[...,None]; R=R*(1-m)+hexc('#6b4a2a')*m
    return Image.fromarray(np.clip(R,0,255).astype(np.uint8))
if __name__=='__main__':
    for k in sys.argv[1:]:
        r=paint(k)
        if k=='home':
            a=finish(k,r[0].copy(),r[1][0],*r[2:]); a.crop(PER).save(S+'m_per.png'); print('per',PER,[q/3 for q in PER]); r=(r[0],r[1][1],*r[2:])
        im=finish(k,*r); im.save(S+f'm_{k}.png'); print(k,im.size)
