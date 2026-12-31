# The patch of hair in the common sheet of clothes (models/people.glb, picture "atlas"): fine strands along the lock instead of the old smears.
# python hair_patch.py in.glb out.glb
import sys,json,struct,numpy as np,cv2
IN,OUT=sys.argv[1:3]; d=open(IN,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; J=json.loads(d[20:20+n]); BIN=d[28+n:]; k=[i for i,m in enumerate(J['images']) if m.get('name')=='atlas'][0]; vi=J['images'][k]['bufferView']; v=J['bufferViews'][vi]; o=v.get('byteOffset',0)
im=cv2.imdecode(np.frombuffer(BIN[o:o+v['byteLength']],np.uint8),cv2.IMREAD_UNCHANGED); print(im.shape); x0,y0,w,h=1928,206,112,388; old=im[y0:y0+h,x0:x0+w,:3].astype(float); print('mean',old.mean(),'sd',old.std())
r=np.random.RandomState(8); W,H=w*3,h; g=np.zeros((H,W))
for sc,am in((1.0,.50),(2.6,.55),(9,.45),(26,.30)):   # single hairs, threads, small locks: all run along, wander a little and close round the edge
    c=r.normal(0,1,W); f=np.exp(-.5*(np.minimum(np.arange(W),W-np.arange(W))/sc)**2); c=np.real(np.fft.ifft(np.fft.fft(c)*np.fft.fft(f))); c=(c-c.mean())/c.std(); y=np.arange(H)
    b=sum(r.normal(0,1)*np.sin(2*np.pi*q*y/H+r.uniform(0,6)) for q in(1,2,3))*1.2*sc**.5
    e=r.normal(0,1,(H//24+3,W)); e=cv2.GaussianBlur(np.tile(e,(1,3)),(0,0),max(.8,sc))[:,W:2*W]; e=cv2.resize(e/e.std(),(W,H),interpolation=cv2.INTER_CUBIC)
    for i in range(H): g[i]+=am*(np.interp((np.arange(W)+b[i])%W,np.arange(W),c)*.8+e[i]*.35)
g=cv2.resize(g,(w,h),interpolation=cv2.INTER_AREA); g=(g-g.mean())/g.std(); new=np.clip(old.mean()*1.26+g*27,50,250); pad=6
P=np.pad(new,pad,mode='edge'); al=np.zeros((h+2*pad,w+2*pad)); al[1:-1,1:-1]=1
im[y0:y0+h,x0:x0+w,:3]=new[:,:,None]
b=cv2.imencode('.webp',im,[cv2.IMWRITE_WEBP_QUALITY,93])[1].tobytes(); B=bytearray()
for i,q in enumerate(J['bufferViews']):
    while len(B)%4: B.append(0)
    a=q.get('byteOffset',0); t=b if i==vi else BIN[a:a+q['byteLength']]; q['byteOffset']=len(B); q['byteLength']=len(t); B.extend(t)
while len(B)%4: B.append(0)
J['buffers'][0]['byteLength']=len(B); js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); open(OUT,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+B); print(len(d)//1024,'->',(28+len(js)+len(B))//1024,'KB'); cv2.imwrite(OUT+'.png',cv2.resize(im[y0-10:y0+h+10,x0-10:x0+w+8],None,fx=2,fy=2))
