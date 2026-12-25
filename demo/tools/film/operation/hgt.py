import numpy as np,cv2; from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
a=cv2.imread('op/deer2.png',-1)[...,3]/255.; d=edt(a>.5); h=np.sqrt(np.clip(1-(1-np.clip(d/26,0,1))**2,0,1)); h=gf(h.astype(np.float32),2.2); cv2.imwrite('op/deer_h.png',(h*65535).astype(np.uint16))
