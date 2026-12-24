# the hero's build: a trained man. The CC0 shapes pushed up, then the borders of the muscles cut in on a finer mesh
import numpy as np, mh
u='macrodetails/universal-male-young-'
MIX={'macrodetails/caucasian-male-young':1,u+'maxmuscle-averageweight':.75,u+'maxmuscle-minweight':.25,'torso/torso-muscle-dorsi-incr':.8,'torso/torso-muscle-pectoral-incr':.75,'torso/torso-vshape-incr':.55,'stomach/stomach-tone-incr':1.}
for s in'lr':
    for n,v in(('upperarm-muscle',.75),('upperarm-shoulder-muscle',.85),('lowerarm-muscle',.6),('upperleg-muscle',.4),('lowerleg-muscle',.4)): MIX[f'armslegs/{s}-{n}-incr']=v
def seg(P,a,b):
    """distance to a line through points a..b (each x,y) and how far along"""
    a=np.array(a);b=np.array(b);d=b-a;t=np.clip(((P-a)@d)/(d@d),0,1);return np.linalg.norm(P-a-t[:,None]*d,axis=1),t
def groove(P,L,w):
    d=np.full(len(P),9.)
    for a,b in zip(L[:-1],L[1:]): d=np.minimum(d,seg(P,a,b)[0])
    return np.exp(-(d/w)**2)
def bump(P,c,r,p=2): return np.exp(-(((P-np.array(c))/np.array(r))**2).sum(1)**(p/2))
def sd(P,poly):
    """signed distance to a closed outline, + inside"""
    a=np.array(poly,float); b=np.roll(a,-1,0); d=np.full(len(P),9.); ins=np.zeros(len(P),bool)
    for u,v in zip(a,b):
        d=np.minimum(d,seg(P,u,v)[0]); c=((u[1]>P[:,1])!=(v[1]>P[:,1])); ins^=c&(P[:,0]<(v[0]-u[0])*(P[:,1]-u[1])/((v[1]-u[1]) or 1e-9)+u[0])
    return np.where(ins,d,-d)
def plate(P,poly,h,soft=.016,cut=1.1,cw=.0055):
    """a muscle as a body: rises from its border, a furrow round it"""
    q=sd(P,poly); t=np.clip((q+.004)/soft,0,1); return h*(t*t*(3-2*t))-cut*np.exp(-(q/cw)**2)
def sculpt(X,N,Z=1.):
    """X points (x, y up, z forward; feet at 0; 1.836 m tall), N normals; gives the points with muscles cut in"""
    ax=np.abs(X[:,0]); y=X[:,1]; P=np.stack([ax,y],1); fr=np.clip((N[:,2]+.10)/.45,0,1); bk=np.clip((-N[:,2]+.05)/.45,0,1); d=np.zeros(len(X)); mm=.001*Z
    S0=np.array([.213,1.469,.023]);E0=np.array([.388,1.268,.02]);H0=np.array([.528,1.136,.217]); Q=X.copy(); Q[:,0]=ax; Na=N.copy(); Na[:,0]*=np.sign(X[:,0]+1e-9)
    def limb(a,b):
        L=np.linalg.norm(b-a); e=(b-a)/L; t=(Q-a)@e/L; r=Q-a-np.outer((Q-a)@e,e); f=np.array([0,0,1.])-e*e[2]; f/=np.linalg.norm(f); l=np.cross(e,f); l*=np.sign(l[0]*1+l[1]*1); return t,np.linalg.norm(r,axis=1),np.arctan2(r@l,r@f)
    t,r,an=limb(S0,E0); arm=np.clip((ax-.195)/.03,0,1)*(r<.10)*np.clip((1.05-t)/.08,0,1); trunk=(1-np.clip((ax-.185)/.03,0,1))*(y<1.56)*(y>.90)
    # chest: the two plates, the deep line between them and the fold beneath
    PE=[(.012,1.322),(.050,1.303),(.095,1.300),(.140,1.322),(.172,1.365)]; f=fr*np.clip((.215-ax)/.02,0,1)
    d+=f*(bump(P,(.090,1.372),(.082,.062),3)*5.5-groove(P,PE,.0085)*5.5-groove(P,[(0,1.325),(0,1.45)],.0085)*4.5-groove(P,[(.172,1.365),(.195,1.42),(.185,1.468)],.009)*4.0+groove(P,[(.025,1.468),(.085,1.482),(.165,1.490)],.0075)*3.0-groove(P,[(.03,1.450),(.10,1.458),(.165,1.466)],.010)*2.0)*mm
    # belly: eight cushions, the white line, the outer borders
    f=fr*trunk; rows=[(1.278,.021),(1.228,.021),(1.178,.021),(1.085,.042)]
    for cy,h in rows: d+=f*bump(P,(.036,cy),(.030,h),4)*4.6*mm
    d-=f*(groove(P,[(0,1.300),(0,1.145)],.0060)*4.2+groove(P,[(0,1.11),(0,.985)],.006)*1.8+groove(P,[(.079,1.285),(.077,1.18),(.071,1.09),(.050,.985)],.0085)*4.2+groove(P,[(.012,1.309),(.055,1.292),(.092,1.250),(.122,1.215)],.008)*2.2)*mm
    for cy in(1.253,1.203,1.152): d-=f*groove(P,[(.004,cy-.003),(.036,cy+.002),(.070,cy-.004)],.0050)*3.4*mm
    d-=f*groove(P,[(.165,1.075),(.125,1.010),(.080,.955),(.055,.925)],.0095)*5.0*mm; d+=f*bump(P,(.120,1.075),(.036,.055),3)*3.2*mm
    side=np.clip((ax-.095)/.03,0,1)*np.clip((N[:,2]+.45)/.4,0,1)*np.clip((.200-ax)/.02,0,1)
    for i in range(4): cy=1.318-.034*i; c=(.158-.010*i,cy); q=np.stack([(ax-c[0])*.80+(y-cy)*.60,-(ax-c[0])*.60+(y-cy)*.80],1); d+=side*(np.exp(-(q[:,0]/.024)**4-(q[:,1]/.0095)**2)*4.2-np.exp(-(q[:,0]/.024)**4-((q[:,1]+.0155)/.0055)**2)*2.2)*mm
    # back: the furrow of the spine, the long columns, blades, wings and the kite of the trapezius
    f=bk*np.clip((.235-ax)/.02,0,1)*(y<1.60)*(y>.92)
    TR=[(-.02,1.60),(.045,1.555),(.105,1.515),(.195,1.478),(.150,1.452),(.092,1.428),(.066,1.375),(.040,1.290),(.012,1.205),(-.02,1.195)]
    IN=[(.080,1.412),(.120,1.436),(.180,1.448),(.205,1.425),(.150,1.372),(.100,1.322),(.084,1.350)]
    TE=[(.092,1.300),(.108,1.318),(.158,1.364),(.212,1.412),(.222,1.385),(.170,1.330),(.125,1.288)]
    LA=[(.020,1.200),(.046,1.285),(.082,1.292),(.120,1.278),(.170,1.318),(.215,1.370),(.215,1.300),(.180,1.215),(.140,1.150),(.090,1.100),(.045,1.055),(.052,1.130)]
    ER=[(.007,.985),(.007,1.200),(.018,1.215),(.040,1.175),(.050,1.110),(.046,1.040),(.030,.985)]
    d+=f*(plate(P,TR,3.6,.026)+plate(P,IN,5.6,.022,1.5)+plate(P,TE,5.2,.016,1.5)+plate(P,LA,5.4,.034,1.2)+plate(P,ER,5.6,.020,1.2)-groove(P,[(0,.99),(0,1.50)],.0075)*4.6-bump(P,(.034,.985),(.014,.014))*2.2+plate(P,[(.050,1.300),(.070,1.300),(.078,1.345),(.080,1.405),(.068,1.375)],2.6,.012,.5)+plate(P,[(.070,.985),(.090,1.085),(.150,1.140),(.175,1.06),(.140,.985)],2.4,.03,.6))*mm
    # shoulder cap and arm: the wedge of the deltoid, biceps before, triceps behind
    dl=.24+.27*np.exp(-((an-1.45)/.75)**2); A=arm*mm
    d+=A*(np.exp(-((t-.10)/.23)**2)*np.exp(-((an-1.3)/1.25)**2)*5.0-np.exp(-((t-dl)/.045)**2)*np.exp(-((an-1.35)/1.5)**4)*4.2)
    d+=A*(np.exp(-((t-.63)/.21)**2)*np.exp(-((an+.12)/.72)**2)*7.0+np.exp(-((t-.50)/.24)**2)*np.exp(-((np.abs(an)-2.55)/.60)**2)*6.0-np.exp(-((an-1.45)/.17)**2)*np.clip((t-.42)/.1,0,1)*4.0-np.exp(-((an+1.35)/.20)**2)*np.clip((t-.25)/.1,0,1)*3.6-np.exp(-((np.abs(an)-3.05)/.16)**2)*np.exp(-((t-.72)/.16)**2)*3.0)
    t2,r2,a2=limb(E0,H0); fa=(ax>.36)*(r2<.075)*np.clip((t2+.12)/.12,0,1)*np.clip((.8-t2)/.2,0,1)*mm; d+=fa*(np.exp(-((t2-.18)/.20)**2)*(np.exp(-((a2-1.1)/.6)**2)*4.5+np.exp(-((a2+1.2)/.7)**2)*3.5)-np.exp(-((a2-.25)/.18)**2)*np.exp(-((t2-.25)/.25)**2)*3.0-np.exp(-((a2-2.1)/.18)**2)*np.exp(-((t2-.3)/.25)**2)*2.5)
    return X+N*d[:,None]
