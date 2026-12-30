# quick look at a laid gown without the renderer
import numpy as np,sys; from PIL import Image,ImageDraw; F='/tmp/claude-0/s/902522923698/scratchpad/film/op/sim/'; im=Image.new('RGB',(1500,760),'white'); d=ImageDraw.Draw(im); n=0
for who,wd in(('D','1.00'),('N','1.00')):
    S=np.load(F+f'{sys.argv[1]}_{who}.npy'); q=np.load(F+f'pattern_{wd}_0.0125.npz')['Q']; P=S[int(sys.argv[2])]
    for az,fi in(((0,6),) if who=='D' else ((90,4),(90,6),(-60,6))):
        P=S[fi]
        a=np.radians(az); R=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]); X=(P-P.mean(0))@R.T; t=X[q]; nn=np.cross(t[:,2]-t[:,0],t[:,3]-t[:,1]); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9; nn*=np.sign(-nn[:,1:2]+1e-9); s=np.clip(nn@np.array([.55,-.45,.70]),0,1)*.85+.12
        for i in np.argsort(-t[:,:,1].mean(1)): c=int(255*s[i]); d.polygon([(190+n*372+x*520,400-z*520) for x,_,z in t[i]],fill=(c//2,c,int(c*.95)))
        n+=1
im.save('/tmp/claude-0/s/902522923698/scratchpad/film/rd/t/gown.png')
