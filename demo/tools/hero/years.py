# Wind, sun and years on the faces of everyone else. python years.py m|f IN.glb OUT.glb   (IN = what heads.py makes)
# The colour gets sunburnt cheeks, nose and brow, warm ears, the shade of the sockets, dark edges of the lids, fuller lips and freckles of skin;
# its alpha gets the height of the lines of age (0.6 = flat): the game shows them on each person as deep as the years ask (src/06c2-heads.js).
import sys,json,struct,numpy as np,cv2
from scipy.spatial import cKDTree
from scipy.interpolate import make_interp_spline
sx,src,out=sys.argv[1:4]; F_=sx=='f'; f4=np.float32
b=open(src,'rb').read(); L=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+L]); B=b[28+L:]
def acc(i):
    a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; t={5126:np.float32,5123:np.uint16,5125:np.uint32,5120:np.int8,5121:np.uint8}[a['componentType']]; n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride') or n*np.dtype(t).itemsize; r=np.ndarray((a['count'],n),t,B,o,(st,np.dtype(t).itemsize)); return r.copy()
M={m['name']:m['primitives'][0] for m in J['meshes']}; fc,ey=M['head_face'],M['head_eyes']
SCL=.95 if F_ else 1.; E0=np.array([0,1.698,.065]); E1=np.array([0,1.656,.0588]) if F_ else E0; inn=lambda P:(P-E1)/SCL+E0
X=inn(acc(fc['attributes']['POSITION']).astype(float)); UV=acc(fc['attributes']['TEXCOORD_0']); T=acc(fc['indices']).reshape(-1,3).astype(int); EX=inn(acc(ey['attributes']['POSITION']).astype(float))
img=[i for i,q in enumerate(J['images']) if q['name']=='face'][0]; vw=J['images'][img]['bufferView']; v=J['bufferViews'][vw]; C=cv2.imdecode(np.frombuffer(B[v.get('byteOffset',0):][:v['byteLength']],np.uint8),1)[...,::-1].astype(f4)/255; N=C.shape[0]
wp=np.zeros((N,N,3),f4); mk=np.zeros((N,N),f4)
for t in T:
    p=UV[t]*N; x0,y0=np.floor(p.min(0)).astype(int)-2; x1,y1=np.ceil(p.max(0)).astype(int)+2; gx,gy=np.meshgrid(np.arange(max(0,x0),min(N,x1)),np.arange(max(0,y0),min(N,y1))); a,c,d=p; dt=(c[1]-d[1])*(a[0]-d[0])+(d[0]-c[0])*(a[1]-d[1])
    if abs(dt)<1e-9: continue
    l1=((c[1]-d[1])*(gx+.5-d[0])+(d[0]-c[0])*(gy+.5-d[1]))/dt; l2=((d[1]-a[1])*(gx+.5-d[0])+(a[0]-d[0])*(gy+.5-d[1]))/dt; l3=1-l1-l2; m=(l1>=-.12)&(l2>=-.12)&(l3>=-.12); wp[gy[m],gx[m]]=l1[m][:,None]*X[t[0]]+l2[m][:,None]*X[t[1]]+l3[m][:,None]*X[t[2]]; mk[gy[m],gx[m]]=1
x,y,z=wp[...,0],wp[...,1],wp[...,2]; ax=abs(x); ss=lambda a,b,q:np.clip((q-a)/(b-a),0,1)**2*(3-2*np.clip((q-a)/(b-a),0,1)); blob=lambda cx,cy,rx,ry:np.exp(-((ax-cx)/rx)**2-((y-cy)/ry)**2)*ss(.02,.05,z)
rng=np.random.default_rng(7); G=lambda s:cv2.GaussianBlur(rng.random((N,N)).astype(f4),(0,0),s); nz=lambda s:(lambda q:(q-q.mean())/q.std())(G(s))
# ---- lines of age, painted from the front (as in argis.py), then carried over to the sheet
PX=2048; H=np.zeros((PX,PX),f4)
def line(pts,w,dep,both=True):
    pts=np.array(pts); n=len(pts)*12; c=make_interp_spline(np.arange(len(pts)),pts,k=min(2,len(pts)-1))(np.linspace(0,len(pts)-1,n)); c+=rng.normal(0,.00018,c.shape); q=np.linspace(0,1,1200); cx,cy=[np.interp(q,np.linspace(0,1,n),c[:,i]) for i in(0,1)]; f=np.sin(np.pi*np.clip(q,.02,.98))**.6; pw=w/.2*PX*.5
    for s in((1,-1) if both else (1,)):
        ix,iy=(cx*s+.1)/.2*PX,(cy-1.59)/.2*PX; x0,x1=int(ix.min()-5*pw),int(ix.max()+5*pw)+1; y0,y1=int(iy.min()-5*pw),int(iy.max()+5*pw)+1; Y,X_=np.mgrid[y0:y1,x0:x1]; d,j=cKDTree(np.stack([ix,iy],1)).query(np.stack([X_.ravel(),Y.ravel()],1)); H[y0:y1,x0:x1]+=(np.exp(-(d/pw)**2)*f[j]).reshape(X_.shape)*dep
line([(.0075,1.7215),(.0066,1.714),(.0072,1.7055)],.0022,-1.0); line([(.0118,1.7235),(.0108,1.718)],.0011,-.45); line([(-.004,1.7035),(.004,1.7033)],.0012,-.45,False)
for a in(-.50,-.22,.05,.30,.55): line([(.0495,1.6985+.006*a),(.0565,1.6985+.0125*a),(.064,1.6975+.021*a)],.0009,-.65)
line([(.018,1.6885),(.028,1.6825),(.040,1.6835)],.0014,-.62); line([(.024,1.6795),(.035,1.6765),(.046,1.680)],.0010,-.38); line([(.0165,1.668),(.0235,1.659),(.0295,1.647)],.0036,-1.15); line([(.0275,1.641),(.0290,1.633),(.0275,1.625)],.0022,-.6)
for q in(-.014,-.006,.004,.012): line([(q,1.6560),(q*1.06,1.6595)],.0008,-.30,False)
for Y,d,a,c in((1.7385,.50,-.030,.026),(1.7465,.66,-.041,.036),(1.7555,.42,-.024,.040),(1.7630,.26,-.030,.022)): line([(a,Y+.0004),(a*.5,Y+.0032),(.002,Y+.0008),(c*.5,Y+.0036),(c,Y+.0010)],.0026,-d*.9,False); line([(a*.8,Y+.0016),(a*.35,Y+.0027),(c*.2,Y+.0014),(c*.7,Y+.0030)],.0010,-d*.35,False)
for q in range(9): a=rng.uniform(.044,.058); Y=rng.uniform(1.640,1.676); line([(a,Y),(a+rng.uniform(-.001,.004),Y-.007),(a+rng.uniform(-.002,.003),Y-.015)],.0009,-.22)
hg=cv2.remap(cv2.GaussianBlur(H,(0,0),1.5),((x+.1)/.2*PX).astype(f4),((y-1.59)/.2*PX).astype(f4),cv2.INTER_LINEAR,borderValue=0)*ss(.022,.045,z)*mk
hg+=-.40*(np.exp(-((y-1.585-.25*z)/.0016)**2)+np.exp(-((y-1.572-.25*z)/.0014)**2))*ss(-.02,.02,z)*mk      # rings of the neck
hg+=(.035*nz(5)+.030*nz(2))*mk
# ---- colour
A=lambda k,c:(1-k[...,None])+k[...,None]*np.array(c,f4); warm=1+.25*nz(26)
rud=np.clip((blob(.040,1.667,.021,.017)*.95+blob(0,1.672,.013,.012)*.95+blob(0,1.640,.03,.008)*.15+ss(.068,.076,ax)*ss(.02,-.01,z)*ss(-.06,-.03,z)*.85+blob(0,1.612,.014,.008)*.35)*warm,0,1.2)
sun=np.clip((blob(0,1.752,.05,.022)*.8+blob(.045,1.690,.02,.010)*.5+blob(0,1.690,.008,.018)*.8)*(1+.2*nz(18)),0,1.1)
C=C*A(rud*(.52 if not F_ else .42),(1.04,.79,.74))*A(sun*.6,(.97,.86,.76))
C*=A(np.clip(blob(.032,1.7005,.018,.0105)*.9,0,1)*(.55 if not F_ else .45),(.70,.58,.60)); C*=A(blob(.019,1.692,.007,.007)*.5,(.74,.64,.66))        # sockets, inner corners
C*=A(blob(.0105,1.6625,.0075,.0045)*.55,(.72,.52,.47)); C*=A(blob(0,1.6235,.02,.0035)*.45,(.76,.64,.60))                                       # wings of the nose, under the lip
if not F_: C*=A(np.clip(ss(1.648,1.632,y-.5*np.clip(ax-.03,0,1))*ss(-.01,.02,z)*ss(1.585,1.60,y),0,1)*.30,(.80,.82,.86))                       # shaved jaw
lip=np.clip((C[...,0]-C[...,1])-cv2.GaussianBlur(C[...,0]-C[...,1],(0,0),40),0,1); near=ss(.034,.028,ax)*ss(1.618,1.624,y)*ss(1.662,1.656,y)*ss(.06,.07,z); k=np.clip(cv2.GaussianBlur(lip*near,(0,0),2.2)*14,0,1); C*=A(k*(.55 if not F_ else .8),(.98,.70,.68))
d=cKDTree(EX).query(wp.reshape(-1,3),distance_upper_bound=.004)[0].reshape(N,N); d=np.where(np.isfinite(d),d,.004); lash=ss(.0030,.0006,d)*mk*np.where(y>1.697,1.,.55); C*=A(cv2.GaussianBlur(lash.astype(f4),(0,0),.8)*(.62 if not F_ else .85),(.22,.15,.13))
C*=(1+.020*nz(1.1)+.016*nz(4)+.014*nz(16))[...,None]; fr=np.clip(nz(1.6)-2.0,0,1)*np.clip(rud+sun,0,1); C*=A(np.clip(fr,0,1)*.55,(.78,.60,.48))
C=np.clip(C,0,1); al=np.clip(.6+hg*.22,.12,1)
im=(np.dstack([C[...,::-1],al])*255+.5).astype(np.uint8); im[mk<.5,3]=153; e=cv2.imencode('.webp',im,[cv2.IMWRITE_WEBP_QUALITY,90])[1].tobytes()
# ---- the same file with the new sheet in it
parts=[]; o=0
for i,w in enumerate(J['bufferViews']):
    q=e if i==vw else B[w.get('byteOffset',0):][:w['byteLength']]; w['byteOffset']=o; w['byteLength']=len(q); q+=b'\0'*(-len(q)%4); parts.append(q); o+=len(q)
B2=b''.join(parts); J['buffers'][0]['byteLength']=len(B2); j=json.dumps(J,separators=(',',':'),ensure_ascii=False).encode(); j+=b' '*(-len(j)%4)
open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(B2))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(B2),b'BIN\0')+B2); print(sx,len(b),'->',28+len(j)+len(B2),'sheet',len(e))
