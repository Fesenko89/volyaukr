import cv2; cv2.setNumThreads(1)
import cv2,glob,sys,numpy as np
# shake = how much the motion between frames changes direction from one frame to the next
for s in('pass','bed','hit','fall','alive','ok'):
    F=[cv2.resize(cv2.imread(f,0),(480,240)) for f in sorted(glob.glob('o/%s/*.png'%s))]
    v=[cv2.calcOpticalFlowFarneback(a,b,None,.5,3,21,3,5,1.1,0) for a,b in zip(F,F[1:])]
    j=[np.percentile(np.linalg.norm(a-2*b+c,axis=2),90) for a,b,c in zip(v,v[1:],v[2:])]; m=[np.percentile(np.linalg.norm(q,axis=2),90) for q in v]
    d=[float(np.abs(a.astype(int)-b).mean()) for a,b in zip(F,F[1:])]
    print(s,len(F),'motion %.1f shake %.2f'%(np.median(m),np.median(j)),'worst',np.argsort(j)[-4:]+1,np.round(np.sort(j)[-4:],1),'dup',sum(q<.05 for q in d))
