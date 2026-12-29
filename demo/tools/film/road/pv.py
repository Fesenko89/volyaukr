# pv.py g OUT.jpg "ex,ey,ez" "lx,ly,lz" fov cols frames… : a quick sketch of a baked scene (game axes)
import sys,json,numpy as np; from PIL import Image,ImageDraw
import five5 as five; g,out=sys.argv[1:3]; e=np.array(eval('['+sys.argv[3]+']'),float); l=np.array(eval('['+sys.argv[4]+']'),float); fov=float(sys.argv[5]); cols=int(sys.argv[6]); FR=[int(x) for x in sys.argv[7:]]
J=json.load(open(g+'/scene.json')); m=J['meta']; W,H=480,240; gr=five.ground(g); f=(l-e)/np.linalg.norm(l-e); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f); fl=W/2/np.tan(np.radians(fov/2)); COL={'О':(220,90,70),'С':(80,140,230),'Б':(90,200,90),'В':(230,200,70)}; ims=[]
X,Z=np.meshgrid(np.arange(-16,24,1.),np.arange(-8,60,1.)); GY=gr(X.ravel(),Z.ravel()).reshape(X.shape)
def pr(P): d=P-e; z=d@f; return np.stack([W/2+d@r/np.maximum(z,.05)*fl,H/2-d@u/np.maximum(z,.05)*fl],-1),z
for i in FR:
    im=Image.new('RGB',(W,H),(200,205,210)); D=ImageDraw.Draw(im); F=J['frames'][i]; T=[]
    P=np.stack([X,GY,Z],-1); p,z=pr(P.reshape(-1,3)); p=p.reshape(P.shape[:2]+(2,)); z=z.reshape(P.shape[:2])
    for a in range(P.shape[0]-1):
        for b in range(P.shape[1]-1):
            q=[(a,b),(a,b+1),(a+1,b+1),(a+1,b)]
            if min(z[x] for x in q)>.3: c=120+((a+b)%2)*12; c=(c+20,c+20,c+20) if abs(X[a,b])<3.5 else (c-10,c,c-25); T.append((np.mean([z[x] for x in q])+1.5,[tuple(p[x]) for x in q],c))
    for k in F['L']:
        w=m[k]['who']
        if '#' not in w and k not in('m19','m20','m9'): continue
        if m[k]['skin']: V=np.fromfile(f"{g}/{k}.{F['f']}.pos",'f4').reshape(-1,3)
        else: V=np.fromfile(f"{g}/{k}.pos",'f4').reshape(-1,3); M=np.array(F['M'].get(k,np.eye(4).ravel())).reshape(4,4).T; V=V@M[:3,:3].T+M[:3,3]
        I=np.fromfile(f"{g}/{k}.idx",'u4').reshape(-1,3); I=I[::1 if '#' in w else 9]; p_,z_=pr(V); n=np.cross(V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; s=.55+.45*np.abs(n@np.array([.4,.8,.45])); b=np.array(COL.get(w[0],(120,125,90)) if '#' in w else (120,125,90)); b=b*(.6 if m[k]['m'].get('rough')==.35 and '#' in w else 1)
        for t,sh in zip(I,s):
            if z_[t].min()>.2: T.append((z_[t].mean(),[tuple(x) for x in p_[t]],tuple((b*sh).astype(int))))
    T.sort(key=lambda a:-a[0]); [D.polygon(q,fill=c) for _,q,c in T]; D.text((4,4),str(i),fill=(0,0,0)); ims.append(im)
R=(len(ims)+cols-1)//cols; S=Image.new('RGB',(W*cols,H*R)); [S.paste(q,((n%cols)*W,(n//cols)*H)) for n,q in enumerate(ims)]; S.save(out)
