import sys,numpy as np,bpy; bpy.utils.expose_bundled_modules(); import openvdb as vdb
from PIL import Image
N=sys.argv[1]; k=float(sys.argv[2]); L=[]
for f in sys.argv[4:]:
    G=vdb.readAllGridMetadata; g=vdb.read(f'sim/{N}/b_{int(f):04d}.vdb','density'); fl=vdb.read(f'sim/{N}/b_{int(f):04d}.vdb','flame'); H=g.transform.voxelSize()[0]; n=int(22/H)//4*4; a=np.zeros((n,n,n),np.float32); g.copyToArray(a); b=np.zeros_like(a); fl.copyToArray(b)
    s=np.exp(-np.cumsum(a[:,:,::-1],2)[:,:,::-1]*H*k*.35)*.8+.2; tr=np.exp(-np.cumsum(a,1)*H*k); al=1-np.exp(-a*H*k); w=al*np.concatenate([np.ones((n,1,n)),tr[:,:-1]],1); im=(w*s).sum(1); T=tr[:,-1]; fi=(w*b).sum(1)
    c=np.stack([im*.36+T*.62+fi*3,im*.30+T*.66+fi*1.5,im*.24+T*.70+fi*.4],2); L.append(np.clip(c,0,1)[:,::-1].transpose(1,0,2))
c=5; r=-(-len(L)//c); h,w_=L[0].shape[:2]; O=np.zeros((h*r,w_*c,3)); 
for i,x in enumerate(L): O[i//c*h:(i//c+1)*h,i%c*w_:(i%c+1)*w_]=x
q=Image.fromarray((O**(1/1.6)*255).astype(np.uint8)); q=q.resize((1500,1500*r//5)); q.save(sys.argv[3])
