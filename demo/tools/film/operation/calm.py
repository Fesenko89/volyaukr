# calm.py : the gowns lie quietly. The cloth of the simulation trembles; here it keeps only the slow part of its motion, the sleeves follow the arms a little sooner
import numpy as np,glob,sys; from scipy.ndimage import gaussian_filter1d as gf
FILM='/tmp/claude-0/s/902522923698/scratchpad/film'; R=np.load(glob.glob(FILM+'/op/sim/pattern_1.00_*.npz')[0])['P']; x=np.abs(R[:,0]); s=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
arm=s(.20,.46,x); cuff=np.maximum(s(.52,.61,x),s(1.44,1.52,R[:,2])*(x<.16)*.8)
for f in sorted(glob.glob(FILM+'/op/sim/raw/*_[DN].npy')):
    a=np.load(f).astype(float); assert a.shape[1]==len(R); body,sl,near=[gf(a,k,axis=0,mode='nearest') for k in(26,9,2.2)]
    b=body*(1-arm)[None,:,None]+sl*arm[None,:,None]; b=b*(1-cuff)[None,:,None]+near*cuff[None,:,None]; d=lambda q:round(float(np.linalg.norm(np.diff(q,axis=0),axis=2).mean()*1e3),2)
    np.save(f.replace('/raw/','/'),b.astype(np.float32)); print(f.split('/')[-1],'mm a frame',d(a),'->',d(b),'off by p99',round(float(np.percentile(np.linalg.norm(a-b,axis=2),99)*1e3),1),'mm')
