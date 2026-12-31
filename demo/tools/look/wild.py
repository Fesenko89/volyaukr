"""Beasts and birds that can be hunted: wild boar, saiga, great bustard, grey partridge. The same distance fields and feathers as in fauna.py.
   python3 tools/look/wild.py models/wild.glb     (numpy only)   z forward, y up, metres
   Every part stands at its own joint; the node's place is the joint, so the game only turns the nodes."""
import os, re, sys
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fauna.py')).read()
exec(src[src.index('import json'):src.index('# ---------- the cat')])
i=src.index('BR,DK,GOLD,GREY='); exec(src[i:src.index('def ehead')]); i=src.index('def featherscale'); exec(src[i:src.index('V,N,F=nets(body_f')])
AT={}
def part(name,at,*L): add(name,*join(list(L))); AT[name]=at
def skin(f,lo,hi,h,col): V,N,F=nets(f,lo,hi,h); return V,N,F,np.clip(col(V,N),0,1)
def sx(P): return np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1)
E=lambda P,L,k: (lambda d: d)(__import__('functools').reduce(lambda a,b: smin(a,b,k),L))

# ---------- the wild boar: high in the shoulder, narrow, a long wedge of a head, bristles along the spine ----------
B0,B1,B2=map(hexc,('#3a2f26','#5d4d3c','#171210'))
def bcol(V,N): n=noise(V,34); C=mix(B0,B1,0.45+0.5*n); C=mix(C,B1*1.5,sm(0.0,0.7,-N[:,1])*0.25); return mix(C,B2,sm(0.5,0.95,N[:,1])*0.5)
def boar(P):
    Q=sx(P); d=ell(P,(0,0.555,-0.05),(0.175,0.215,0.47)); d=smin(d,ell(P,(0,0.60,0.20),(0.185,0.255,0.25)),0.08); d=smin(d,ell(Q,(0.055,0.555,-0.36),(0.115,0.205,0.17)),0.07)
    d=smin(d,cap(P,(0,0.795,0.16),(0,0.695,-0.38),0.050,0.040),0.07); d=smin(d,cap(P,(0,0.63,0.30),(0,0.625,0.44),0.185,0.150),0.08); return smin(d,chain(P,[(0,0.64,-0.50),(0,0.52,-0.565),(0.01,0.41,-0.56)],[0.018,0.012,0.016]),0.02)
def bristle(y0,z0,z1,n,L):
    r=[]
    for i in range(n):
        a=i/(n-1); z=z0+(z1-z0)*a; y=y0(z); r.append(feather((rng.uniform(-.018,.018),y,z),(rng.uniform(-.25,.25),0.75,-1),(1,0.15,0.1),L*(0.7+0.5*np.sin(np.pi*min(1,a*1.3)))*rng.uniform(.8,1.15),0.030,-0.1,B2*1.3,B1*1.15,0,4,0.2))
    return r
part('boar_body',(0,0,0),skin(boar,(-0.24,0.28,-0.62),(0.24,0.92,0.62),0.0135,bcol),*bristle(lambda z:0.80-0.25*np.clip(0.18-z,0,1)-1.0*np.clip(z-0.2,0,1)**2,0.42,-0.42,46,0.105))
def bhead(P):
    Q=sx(P); d=ell(P,(0,0.015,0.05),(0.125,0.155,0.165)); d=smin(d,cap(P,(0,-0.020,0.14),(0,-0.150,0.42),0.092,0.050),0.05); d=smin(d,ell(Q,(0.055,-0.085,0.12),(0.055,0.060,0.10)),0.04); d=smin(d,cap(P,(0,-0.155,0.415),(0,-0.166,0.437),0.047,0.043),0.008)
    d=smin(d,cap(P,(0,-0.135,0.20),(0,-0.205,0.355),0.050,0.026),0.025); d=-smin(-d,cap(Q,(0.016,-0.165,0.480),(0.017,-0.160,0.45),0.0085,0.005),0.004)
    ear=np.maximum(cap(Q,(0.080,0.105,0.030),(0.125,0.215,-0.005),0.045,0.010),-cap(Q,(0.092,0.115,0.070),(0.130,0.210,0.030),0.036,0.008)); return smin(d,ear,0.015)
def bhcol(V,N):
    C=bcol(V,N); C=mix(C,B2,sm(0.10,0.34,V[:,2])*0.45); s=(V[:,2]>0.452)&(N[:,2]>0.35); C[s]=hexc('#4a3530'); x=np.abs(V[:,0]); C[(np.hypot(x-0.016,V[:,1]+0.166)<0.009)&(V[:,2]>0.44)]=hexc('#0c0706'); C[np.hypot(V[:,1]-0.030,V[:,2]-0.165)<0.014]=hexc('#0d0907'); m=(np.abs(V[:,1]+0.105+0.36*(V[:,2]-0.14)+0.045)<0.0045)&(V[:,2]>0.22); C[m]=hexc('#0d0907'); return C
def tusk(P): return chain(sx(P),[(0.036,-0.190,0.350),(0.058,-0.165,0.372),(0.064,-0.118,0.362)],[0.0095,0.0080,0.0015],0.004)
part('boar_head',(0,0.645,0.43),skin(bhead,(-0.18,-0.25,-0.12),(0.18,0.24,0.50),0.0098,bhcol),skin(tusk,(-0.08,-0.21,0.33),(0.08,-0.10,0.39),0.0055,lambda V,N:np.tile(hexc('#d9cba6'),(len(V),1))),*[ball((s*0.083,0.030,0.163),0.0125,(s*0.9,0.1,0.5),'#2a1810',pr=0.5) for s in(-1,1)])
def lcol(dark): return lambda V,N: mix(bcol(V,N),B2,sm(dark,dark-0.16,V[:,1])*0.8)
def hoof(P,y,z,r=0.026):
    Q=sx(P); return smin(cap(Q,(0.013,y+0.035,z),(0.017,y+0.012,z+0.028),r*0.80,r*0.62),ell(Q,(0.014,y+0.055,z-0.030),(0.010,0.014,0.010)),0.006)
def hcol(V,N,y,c,h=0.034): C=c(V,N); C[V[:,1]<y+h]=hexc('#1a1512'); return C
part('boar_fu',(0.105,0.46,0.24),skin(lambda P:chain(P,[(0,0.06,-0.01),(0,-0.09,-0.02),(0,-0.215,0)],[0.092,0.066,0.040],0.04),(-0.12,-0.28,-0.13),(0.12,0.17,0.12),0.0125,lcol(-0.05)))
part('boar_fl',(0,-0.215,0),skin(lambda P:smin(chain(P,[(0,0.01,0),(0,-0.10,0.004),(0,-0.185,0.0)],[0.040,0.026,0.0255],0.015),hoof(P,-0.245,0.004),0.012),(-0.06,-0.25,-0.06),(0.06,0.06,0.08),0.0085,lambda V,N:hcol(V,N,-0.245,lcol(0.10))))
part('boar_hu',(0.100,0.50,-0.36),skin(lambda P:chain(P,[(0,0.04,0),(0.0,-0.11,0.035),(0,-0.245,-0.075)],[0.115,0.080,0.036],0.05),(-0.14,-0.30,-0.17),(0.14,0.18,0.17),0.0125,lcol(-0.10)))
part('boar_hl',(0,-0.245,-0.075),skin(lambda P:smin(chain(P,[(0,0.012,-0.008),(0,-0.10,0.018),(0,-0.195,0.028)],[0.038,0.026,0.0255],0.015),hoof(P,-0.255,0.030),0.012),(-0.06,-0.26,-0.06),(0.06,0.07,0.11),0.0085,lambda V,N:hcol(V,N,-0.255,lcol(0.12))))

# ---------- the saiga: sandy, thin legs, a swollen nose that hangs over the mouth; the buck has ringed horns like amber ----------
S0,S1,SW=map(hexc,('#8d7049','#a98d62','#d8ccb2'))
def scol(V,N): n=noise(V,30); C=mix(S0,S1,0.5+0.16*n); return mix(C,SW,sm(0.25,0.85,-N[:,1])*0.9)
def saiga(P):
    Q=sx(P); d=ell(P,(0,0.625,-0.02),(0.118,0.150,0.35)); d=smin(d,ell(P,(0,0.635,0.21),(0.108,0.158,0.17)),0.06); d=smin(d,ell(Q,(0.035,0.640,-0.27),(0.080,0.145,0.13)),0.05); d=smin(d,cap(P,(0,0.69,0.29),(0,0.745,0.355),0.090,0.075),0.05); return smin(d,cap(P,(0,0.72,-0.39),(0,0.64,-0.435),0.020,0.012),0.02)
def scol2(V,N): C=scol(V,N); return mix(C,SW,sm(-0.355,-0.39,V[:,2])*sm(0.4,0.0,np.abs(V[:,0])*4)*sm(0.76,0.70,V[:,1]))
part('saiga_body',(0,0,0),skin(saiga,(-0.16,0.44,-0.47),(0.16,0.85,0.45),0.0115,scol2))
def shead(P):
    Q=sx(P); d=cap(P,(0,-0.02,-0.01),(0,0.215,0.155),0.076,0.050); d=smin(d,ell(P,(0,0.255,0.200),(0.047,0.056,0.075)),0.03); d=smin(d,cap(P,(0,0.240,0.255),(0,0.195,0.335),0.046,0.048),0.025); d=smin(d,cap(P,(0,0.180,0.340),(0,0.145,0.352),0.040,0.030),0.02); d=smin(d,cap(P,(0,0.195,0.23),(0,0.140,0.300),0.030,0.018),0.02)
    d=-smin(-d,cap(Q,(0.013,0.128,0.392),(0.012,0.150,0.365),0.0105,0.008),0.005); ear=np.maximum(cap(Q,(0.040,0.285,0.165),(0.092,0.325,0.135),0.022,0.007),-cap(Q,(0.050,0.292,0.185),(0.094,0.326,0.150),0.016,0.005)); return smin(d,ear,0.01)
def shcol(V,N): C=scol(V,N); x=np.abs(V[:,0]); C=mix(C,S0*0.75,sm(0.26,0.30,V[:,2])*sm(0.17,0.21,V[:,1])*0.5); C[(np.hypot(x-0.013,V[:,1]-0.135)<0.012)&(V[:,2]>0.35)]=hexc('#1c1210'); C[np.hypot(V[:,1]-0.262,V[:,2]-0.235)<0.0115]=hexc('#140d09'); return C
part('saiga_head',(0,0.735,0.33),skin(shead,(-0.11,-0.11,-0.10),(0.11,0.35,0.41),0.0078,shcol),*[ball((s*0.0405,0.262,0.234),0.0115,(s,0.05,0.25),'#3a2414',pr=0.5) for s in(-1,1)])
def horns(P):
    Q=sx(P); L=[(0.022,0.295,0.185),(0.036,0.37,0.165),(0.050,0.44,0.150),(0.052,0.50,0.155),(0.045,0.55,0.172)]; y=P[...,1]; return chain(Q,L,[0.0135,0.0120,0.0100,0.0075,0.0020],0.01)-0.0016*np.maximum(0,np.sin(y*300))*(y<0.49)
AM,AD=hexc('#c89a58'),hexc('#3c2a1a')
part('saiga_horns',(0,0.735,0.33),skin(horns,(-0.08,0.27,0.13),(0.08,0.565,0.205),0.0050,lambda V,N:mix(mix(AM,AM*0.62,0.5+0.5*np.sin(V[:,1]*300)),AD,sm(0.49,0.55,V[:,1])*0.8)))
sl=lambda V,N: mix(scol(V,N),S0*0.8,0.25)
part('saiga_fu',(0.066,0.55,0.225),skin(lambda P:chain(P,[(0,0.05,0),(0,-0.08,-0.015),(0,-0.235,0.005)],[0.060,0.040,0.0215],0.03),(-0.08,-0.28,-0.09),(0.08,0.13,0.08),0.0092,sl))
part('saiga_fl',(0,-0.235,0.005),skin(lambda P:smin(chain(P,[(0,0.005,0),(0,-0.13,0.0),(0,-0.265,0.0)],[0.0215,0.0130,0.0145],0.01),hoof(P,-0.32,0.0,0.021),0.010),(-0.045,-0.325,-0.045),(0.045,0.035,0.065),0.0068,lambda V,N:hcol(V,N,-0.32,sl,0.026)))
part('saiga_hu',(0.062,0.605,-0.27),skin(lambda P:chain(P,[(0,0.02,0),(0,-0.11,0.045),(0,-0.285,-0.075)],[0.082,0.052,0.0205],0.04),(-0.10,-0.33,-0.13),(0.10,0.12,0.12),0.0100,sl))
part('saiga_hl',(0,-0.285,-0.075),skin(lambda P:smin(chain(P,[(0,0.010,-0.008),(0,-0.13,0.014),(0,-0.265,0.030)],[0.0215,0.0135,0.0145],0.01),hoof(P,-0.32,0.032,0.021),0.010),(-0.045,-0.325,-0.045),(0.045,0.040,0.095),0.0068,lambda V,N:hcol(V,N,-0.32,sl,0.026)))

# ---------- birds: the trunk for the ground (wings folded) and for the air (neck out, legs back), a wing in two parts, a leg ----------
def wing(name,span,ch,c_in,c_tip,cover,n_in,n_out,at,tip):
    a=span*0.46; b=span-a
    f=lambda P: smin(cap(P*np.array([1,1.5,1]),(0,0,0.02*span),(a*0.5,0,0.09*span),0.075*span*0.9,0.045*span),cap(P*np.array([1,1.5,1]),(a*0.5,0,0.09*span),(a,0,0.02*span),0.045*span,0.032*span),0.03*span)
    L=[skin(f,(-0.10*span,-0.08*span,-0.10*span),(a+0.05*span,0.08*span,0.18*span),span*0.018,lambda V,N:featherscale(V,N,mix(cover*0.8,cover*1.15,0.5+0.4*noise(V,20/span)),0.6/span))]
    for i in range(n_in): x=a*(0.02+0.96*i/(n_in-1)); L.append(feather((x,-0.004,(0.03+0.06*np.sin(x/a*3))*span),(0.05+0.02*i,-0.03,-1),(0,1,0),ch*rng.uniform(.97,1.03),a/n_in*2.1,0.05,c_in,c_tip,0,7,0.72))
    for r in range(3):
        for i in range(n_in): x=a*i/(n_in-1); L.append(feather((x,0.030*span-r*0.008*span,(0.075-r*0.06+0.05*np.sin(x/a*3))*span),(0.1,-0.04,-1),(0,1,0),ch*(0.36+0.06*r),a/n_in*1.8,0.09,cover*(1.15-0.1*r),cover*0.62,1,6,0.55))
    part(name+'_wi',at,*L); f2=lambda P: cap(P*np.array([1,1.6,1]),(0,0,0.02*span),(b*0.5,0,-0.01),0.032*span,0.014*span); L=[skin(f2,(-0.05*span,-0.05*span,-0.06*span),(b*0.5+0.04*span,0.05*span,0.09*span),span*0.017,lambda V,N:cover*np.ones((len(V),1)))]
    for i in range(n_out):
        q=i/(n_out-1); g=np.radians(82-88*q); x=b*(0.03+0.42*q); L.append(feather((x,0.003*q,(0.02-0.03*q)*span),(np.cos(g),0.05*q,-np.sin(g)),(0,1,0),ch*(0.95+0.28*np.sin(np.pi*q*0.75)),b/n_out*1.55,-0.08*q+0.03,c_in*(1-q)+c_tip*q,tip,0,8,0.6))
    for i in range(n_out): q=i/(n_out-1); g=np.radians(80-70*q); L.append(feather((b*0.42*q,0.018*span,(0.05-0.05*q)*span),(np.cos(g),-0.03,-np.sin(g)),(0,1,0),ch*0.42,b/n_out*1.4,0.08,cover,cover*0.7,1,5,0.55))
    part(name+'_wo',(a,0,0),*L)
def bleg(name,at,up,low,r,col,toe):
    part(name+'_leg',at,skin(lambda P:smin(chain(P,[(0,0.03,0),(0,-up,-0.02)],[r*2.6,r*1.1],0.01),smin(chain(P,[(0,-up,-0.02),(0,-up-low,0.0)],[r,r*0.85],0.004),E(P,[chain(P,[(0,-up-low,0),(q[0]*toe,-up-low-r*0.2,q[1]*toe)],[r*0.9,r*0.5],0.003) for q in((-0.45,0.85),(0,1),(0.45,0.85))],0.004),0.004),0.006),(-toe*0.6-r,-up-low-r*1.5,-0.05-r*2),(toe*0.6+r,0.03+r*3,toe+r*2),r*0.62,lambda V,N:np.where((V[:,1]<-up*0.75)[:,None],hexc('#8a7a58')*(0.8+0.3*noise(V,90))[:,None],col*np.ones((len(V),1)))))
RU,RD,BL,WH,GR=map(hexc,('#86613e','#5f3f25','#1d1512','#ece4d4','#84827d'))
# the bustard cock: the heaviest bird that flies; a grey neck, a rusty barred back, a white belly
def bu_col(o):
    def c(V,N):
        n=noise(V,40); bar=sm(0.1,0.5,np.sin(V[:,2]*120+3*noise(V,22)+np.round(V[:,0]*50)*1.7)); C=mix(RU*(0.85+0.3*n)[:,None],BL,bar*0.75); C=mix(C,WH,sm(0.05,-0.45,N[:,1])); return C
    return c
def neckc(base):
    def c(V,N): C=GR*(0.85+0.2*noise(V,60))[:,None]; return mix(C,RU*0.95,sm(base+0.12,base,V[:,1]))
    return c
def bhd(P,o,s=1.0,L=0.062):
    Q=(P-np.array(o))/s; Q=sx(Q); d=ell(Q,(0,0,0),(0.026,0.029,0.044)); return smin(d,chain(Q,[(0,-0.003,0.036),(0,-0.006,0.036+L*0.6),(0,-0.012,0.036+L)],[0.014,0.009,0.0025],0.006),0.008)*s
def bhc(o,base,bill):
    def c(V,N): C=base*(0.88+0.2*noise(V,60))[:,None]; q=V-np.array(o); C[q[:,2]>0.043]=bill; return C
    return c
def bird_ground(name,k,body,neck,rn,hd,colb,colh,wingc,wingt,tailc,tailt,at_eye,bill,extra=()):
    y,ry,rz,rx=body; f=lambda P: smin(ell(P,(0,y,0),(rx,ry,rz),0.10),chain(P,neck,rn,0.03*k),0.05*k); hi=max(q[1] for q in neck)
    L=[skin(f,(-rx-0.04*k,y-ry-0.04*k,-rz-0.05*k),(rx+0.04*k,hi+0.04*k,max(rz,neck[-1][2])+0.07*k),0.0145*k,colb),skin(lambda P:bhd(P,hd,k),(-0.05*k,hd[1]-0.05*k,hd[2]-0.06*k),(0.05*k,hd[1]+0.05*k,hd[2]+0.12*k),0.0062*k,colh)]+eyes(hd,(0.0215*k,0.006*k,0.016*k),0.0068*k,(1,0.05,0.25),'#5a3414',pr=0.55)
    for s in(-1,1):
        for r in range(4):
            for i in range(7): a=i/6; L.append(feather((s*(rx*(1.02-0.10*a)),y+ry*(0.62-0.30*r-0.10*a),rz*(0.52-0.30*r*0.9-0.42*a*0.6)),(-s*0.10,-0.28,-1),(s,0.55,0.0),rz*0.62,rx*0.62,0.06,wingc[r%len(wingc)],wingt[r%len(wingt)],1,6,0.6))
        for i in range(5): a=i/4; L.append(feather((s*rx*0.92,y-ry*(0.05+0.18*a),rz*(-0.05-0.22*a)),(-s*0.14,-0.08,-1),(s,0.35,0),rz*0.85,rx*0.5,0.03,WH*0.9 if k>0.8 else tailc,tailt,0,7,0.7))
    for i in range(9): a=(i-4)/4; L.append(feather((a*rx*0.42,y+ry*0.20,-rz*0.86),(a*0.42,0.05 if k>0.8 else -0.10,-1),(0,1,0),rz*0.62,rx*0.52,0.05,tailc,tailt,1,7,0.7))
    part(name,(0,0,0),*L,*extra)
def bird_air(name,k,r3,neck,rn,hd,colb,colh,tailc,tailt,bill,legc):
    rx,ry,rz=r3; f=lambda P: smin(ell(P,(0,0,-0.02*k),(rx,ry,rz),0.04),chain(P,neck,rn,0.03*k),0.05*k); L=[skin(f,(-rx-0.04*k,-ry-0.05*k,-rz-0.08*k),(rx+0.04*k,max(ry,neck[-1][1])+0.06*k,neck[-1][2]+0.05*k),0.0145*k,colb),skin(lambda P:bhd(P,hd,k),(-0.05*k,hd[1]-0.05*k,hd[2]-0.06*k),(0.05*k,hd[1]+0.05*k,hd[2]+0.12*k),0.0062*k,colh)]+eyes(hd,(0.0215*k,0.006*k,0.016*k),0.0068*k,(1,0.05,0.25),'#5a3414',pr=0.55)
    for i in range(11): a=(i-5)/5; L.append(feather((a*rx*0.40,0.0,-rz*0.82),(a*0.50,0,-1),(0,1,0),rz*(0.70-0.10*abs(a)),rx*0.52,0.02,tailc,tailt,1,7,0.7))
    for s in(-1,1): L.append(skin(lambda P:chain(P,[(s*rx*0.35,-ry*0.62,-rz*0.45),(s*rx*0.30,-ry*0.60,-rz*1.25)],[0.020*k,0.011*k],0.01),(s*rx*0.33-0.05*k,-ry*0.6-0.05*k,-rz*1.25-0.04*k),(s*rx*0.33+0.05*k,-ry*0.6+0.05*k,-rz*0.45+0.05*k),0.0085*k,lambda V,N:legc*np.ones((len(V),1))))
    part(name,(0,0,0),*L)
o=(0,0.930,0.300); bird_ground('bustard',1.0,(0.505,0.135,0.265,0.128),[(0,0.56,0.17),(0,0.70,0.255),(0,0.90,0.285)],[0.080,0.044,0.029],o,lambda V,N:np.where((V[:,1]>0.655)[:,None],neckc(0.655)(V,N),bu_col(0)(V,N)),bhc(o,GR*1.05,hexc('#6e6a60')),[RU,RU*0.9,RU*0.8,WH*0.9],[BL,BL,BL,WH*0.8],RU,WH*0.9,0,0)
bird_air('bustard_air',1.0,(0.120,0.112,0.270),[(0,0.02,0.20),(0,0.03,0.36),(0,0.045,0.50)],[0.076,0.044,0.030],(0,0.052,0.535),lambda V,N:np.where((V[:,2]>0.30)[:,None],GR*(0.85+0.2*noise(V,60))[:,None],bu_col(0)(V,N)),bhc((0,0.052,0.535),GR*1.05,hexc('#6e6a60')),RU,WH*0.9,0,hexc('#8a7a58'))
wing('bustard',1.05,0.36,WH*0.92,BL*1.3,RU*0.85,9,9,(0.075,0.045,0.07),BL); bleg('bustard',(0.055,0.425,-0.01),0.16,0.245,0.0105,WH*0.75,0.075)
# the partridge: small, round, a rusty face, grey breast, streaked back
PB,PG,PR=map(hexc,('#7d6446','#8f8c84','#b0652e'))
def pcol(yb):
    def c(V,N): n=noise(V,90); C=mix(PB*(0.8+0.4*n)[:,None],BL,sm(0.35,0.8,np.sin(V[:,2]*260+np.round(V[:,0]*120)*2))*0.45); return mix(C,mix(PG*0.95,PG*0.65,0.5+0.5*np.sin(V[:,1]*500)),sm(0.15,-0.30,N[:,1]-0.6*N[:,2]))
    return c
o=(0,0.252,0.088); bird_ground('partridge',0.52,(0.150,0.066,0.112,0.064),[(0,0.180,0.055),(0,0.235,0.080)],[0.036,0.021],o,pcol(0),bhc(o,PR,hexc('#7a7668')),[PB,PB*0.85,PB*0.75],[PB*0.5,BL,PB*0.4],PR*0.9,PR*0.6,0,0)
bird_air('partridge_air',0.52,(0.060,0.057,0.112),[(0,0.012,0.08),(0,0.030,0.135)],[0.036,0.022],(0,0.036,0.152),pcol(0),bhc((0,0.036,0.152),PR,hexc('#7a7668')),PR*0.9,PR*0.6,0,hexc('#8a7a68'))
wing('partridge',0.27,0.105,PB*0.9,PB*0.6,PB,8,8,(0.036,0.022,0.030),PB*0.45); bleg('partridge',(0.026,0.105,-0.005),0.035,0.066,0.0044,PB*0.8,0.026)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'small.py')).read())
w=src[src.index('def write(path):'):src.rindex('write(sys.argv[1])')].replace("nodes.append(dict(name=n,","nodes.append(dict(name=n,translation=[float(v) for v in AT[n]],").replace("generator='fauna.py'","generator='wild.py'"); exec(w); write(sys.argv[1])
