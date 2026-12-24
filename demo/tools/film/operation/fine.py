# the same stag, drawn with a finer needle: thinner lines, clean black and bare skin
import numpy as np, cv2; from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
im=cv2.imread('op/deer.png',-1); a=im[...,3]>90; n=a.shape[0]; k=np.ones((3,3),np.uint8); A=cv2.morphologyEx(a.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
# the little holes of the worn ink are filled, the drawn gaps stay
c,l,st,_=cv2.connectedComponentsWithStats(1-A); 
for i in range(1,c):
    if st[i,4]<420: A[l==i]=1
S=2; B=cv2.resize(A*255,(n*S,n*S),interpolation=cv2.INTER_CUBIC)>127; d=gf(edt(B).astype(np.float32),2.2*S)/S; th=1.2+np.minimum(11.5,.38*cv2.dilate(d,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)))); D=d-th; wide=np.clip((cv2.dilate(d,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(81,81)))-24)/10,0,1)
ink=np.clip(D*S+.5,0,1); out=ink.astype(np.float32); rr=np.random.RandomState(2); st_=6.4*S; m=int(n*S/st_); gy,gx=np.mgrid[0:m,0:m]; x=((gx+.5*(gy%2)+rr.uniform(-.4,.4,gx.shape))*st_).astype(int).clip(0,n*S-1); y=((gy+rr.uniform(-.4,.4,gx.shape))*st_).astype(int).clip(0,n*S-1); p=np.clip(1.02-np.clip(D[y,x]-7,0,200)/58,.16,1)*(D[y,x]>5)*(wide[y,x]>.05); ok=rr.rand(*p.shape)<p; dd=np.zeros_like(out,np.float32)
for u,v,q in (): cv2.circle(dd,(int(u),int(v)),int(round(S*(1.7+1.5*q))),1.,-1,cv2.LINE_AA)
out=np.maximum(out,dd*(D>4)); age=gf(rr.rand(n*S,n*S).astype(np.float32),2.2); age=(age-age.mean())/age.std(); out*=1.
o=cv2.resize(out.astype(np.float32),(n,n),interpolation=cv2.INTER_AREA); im2=im.copy(); 
for q in range(3): im2[...,q]=(12,10,10)[q]
im2[...,3]=(o*255).astype(np.uint8); cv2.imwrite('op/deer2.png',im2)
