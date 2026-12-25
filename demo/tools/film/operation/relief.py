# relief.py : the sculpted torso (rd/body.py, rd/muscle.py) as a map of heights over the lying man: belly side and back side -> op/relief.npz
import sys,json; FILM='/tmp/claude-0/s/902522923698/scratchpad/film'; src=open(FILM+'/rd/body.py').read(); a=src.index("n=N('sk')"); sys.argv=['body.py','x','64','0','1']; exec(compile(src[:a],'body','exec'),globals())
S=json.load(open(mh.MH+'/rigs/default.mhskel')); R=mh.shape(muscle.MIX); lo=(R[np.unique(np.concatenate(keep))]*.105)[:,1].min(); J=lambda b:R[S['joints'][S['bones'][b]['head']]].mean(0)*.105-np.array([0,lo,0]); sh=J('upperarm01.L'); hp=J('upperleg01.L'); print('shoulder',sh.round(3),'hip',hp.round(3))
ky=(.089+.451)/(sh[1]-hp[1]); kx=.236/abs(sh[0]); print('scale',round(ky,3),round(kx,3)); T=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',T); T=T.reshape(-1,4)
from mathutils.bvhtree import BVHTree; from mathutils import Vector as V; from scipy.ndimage import gaussian_filter as gf
Yk=np.stack([Y[:,0]*kx,-.451-(Y[:,1]-sh[1])*ky,Y[:,2]*kx],1); tr=BVHTree.FromPolygons(Yk.tolist(),T.tolist()); n=640; W0,H0=(-.32,.32),(-.62,.16); xs=W0[0]+(np.arange(n)+.5)/n*(W0[1]-W0[0]); ys=H0[0]+(np.arange(n)+.5)/n*(H0[1]-H0[0]); out={}
for nm,s in(('front',1),('back',-1)):
    Z=np.full((n,n),np.nan); Nz=np.zeros((n,n))
    for j,y in enumerate(ys):
        for i,x in enumerate(xs):
            h=tr.ray_cast(V((x,y,s*2.)),V((0,0,-s)))
            if h[0] is not None: Z[j,i]=h[0].z*s; Nz[j,i]=abs(h[1].z)
    ok=~np.isnan(Z); q=np.where(ok,Z,0); wt=ok*np.clip((Nz-.25)/.35,0,1); px=n/(W0[1]-W0[0]); py=n/(H0[1]-H0[0]); sg=(.040*py,.040*px); low=gf(q*wt,sg)/np.maximum(gf(wt,sg),1e-3); d=(q-low)*wt; d=gf(d,1.2); ax=np.abs(xs)[None,:]; d*=np.clip((.215-ax)/.035,0,1); yy=ys[:,None]; d*=np.clip((yy+.535)/.05,0,1)*np.clip((.13-yy)/.05,0,1); d=np.clip(d,-.016,.016); out[nm]=d.astype(np.float32); print(nm,d.min().round(4),d.max().round(4),flush=True)
np.savez(FILM+'/op/relief.npz',**out); from PIL import Image; Image.fromarray(np.concatenate([np.clip(127+out[k]*9000,0,255).astype(np.uint8) for k in out],1)).save(FILM+'/rd/t/relief.png')
