# fast.py : where neighbours of a 12-a-second shot differ too much to be interpolated; prints the odd frames to shoot
import glob,sys,re,numpy as np
from PIL import Image
tot=0
for s in sys.argv[1:]:
    F=sorted(glob.glob(f'op/{s}/f_*.png')); F=[f for f in F if int(re.findall(r'(\d+)\.png',f)[0])%2==0]; P=[np.asarray(Image.open(f).convert('L').resize((96,48),Image.BOX),float) for f in F]; L=[]; D=[]
    for a,b,f in zip(P,P[1:],F):
        d=np.abs(a-b); m=np.percentile(d,97); D.append(round(m)); n=int(re.findall(r'(\d+)\.png',f)[0])+1
        if m>18 and not(s=="pull" and n>84): L.append(n)
    tot+=len(L); print(s,len(L),D); open(f'op/odd_{s}.txt','w').write(','.join(map(str,L)))
print('total',tot)
