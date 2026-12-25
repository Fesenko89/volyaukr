# post.py CUT files… : air, glow, colour. EXR -> PNG
import sys,os,glob,json,numpy as np,bpy,math
bpy.utils.expose_bundled_modules(); import OpenImageIO as oiio
from scipy.ndimage import gaussian_filter as gf,zoom
sc=bpy.context.scene; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
CFG=dict(hit=dict(haze=.0045),); 
def rd(src):
    b=oiio.ImageBuf(src); a=None; z=None
    for s in range(b.nsubimages):
        b.reset(src,s); n=b.spec().channelnames; p=b.get_pixels(oiio.FLOAT)
        i=[k for k,x in enumerate(n) if x.endswith(('Combined.R','Combined.G','Combined.B')) and 'Noisy' not in x]
        if len(i)==3: d={n[k][-1]:p[:,:,k] for k in i}; a=np.stack([d['R'],d['G'],d['B']],2)
        for k,x in enumerate(n):
            if x.endswith(('Depth.V','Depth.Z','Depth.Y')) or ('Depth' in x and z is None): z=p[:,:,k]
    return a,z
def one(src,dst,haze=.0026,ev=.45,grain=.010,seed=0):
    a,z=rd(src)
    if os.environ.get('STRIP'): # a strip shot anew is laid over the old frame, with soft edges inside it
        s_=os.environ['STRIP']+'/'+os.path.basename(src); A,Z=rd(s_); h,w=z.shape; x0,x1,y0,y1=[float(q) for q in os.environ['BORDER'].split(',')]; X=(np.arange(w)+.5)/w; Y=1-(np.arange(h)+.5)/h; e=lambda v,a_,b_: (np.clip((v-a_-.002)/.03,0,1) if a_>0 else 1.)*(np.clip((b_-.002-v)/.03,0,1) if b_<1 else 1.)
        k=(e(Y,y0,y1)*np.ones(h))[:,None]*(e(X,x0,x1)*np.ones(w))[None]; a=a*(1-k[...,None])+A*k[...,None]; z=np.where(k>.5,Z,z)
    h,w=a.shape[:2]; a=np.nan_to_num(np.clip(a,0,400)); sky=z>1e4; k=np.where(sky,0,1-np.exp(-np.clip(z-6,0,900)*haze)); hz=sky&(np.abs(np.arange(h)[:,None]-(h*.45))<h*.45); air=(a[sky].mean(0)*.92 if sky.sum()>400 else np.array([.42,.43,.445])); y=np.linspace(1,0,h)[:,None]; ns=(~sky).astype(np.float32); kb=gf(np.where(sky,0,k),1.6)/np.maximum(gf(ns,1.6),.02); k=np.where(sky,0,k)*.0+np.clip(kb,0,1)*np.clip(gf(ns,.7),0,1); a=a*(1-k[...,None])+air*k[...,None]
    # glow of what burns, a breath of light in the glass
    br=np.clip(a-1.1,0,30); br=7*(1-np.exp(-br/7)); g=sum(np.stack([gf(br[...,c],s*w/960) for c in range(3)],2)*q for s,q in((3,.25),(12,.22),(45,.30))); a=a+g*np.array([1,.86,.7])
    a=a*.97+.03*np.stack([gf(a[...,c],22*w/960) for c in range(3)],2)
    lum=(a@np.array([.25,.65,.10]))[...,None]; a=lum+(a-lum)*.88; a=a*np.array([.985,1.0,1.03]); yy,xx=np.mgrid[-1:1:h*1j,-1:1:w*1j]; a*= (1-.30*np.clip((xx**2*.8+yy**2*.55),0,1.4)**1.5)[...,None]
    r=np.random.RandomState(seed); q=gf(r.randn(h,w),.55); a=a*(2**ev)*(1+q[...,None]*grain*2)+q[...,None]*grain*.05; a=np.clip(a,0,None)
    im=bpy.data.images.new('p',w,h,float_buffer=True,alpha=False); im.colorspace_settings.name='Linear Rec.709'; o=np.ones((h,w,4),np.float32); o[...,:3]=a[::-1]; im.pixels.foreach_set(o.ravel()); im.update(); sc.render.image_settings.file_format='PNG'; im.save_render(dst,scene=sc); bpy.data.images.remove(im)
if __name__=='__main__':
    ev=float(os.environ.get('EV','.45'))
    for i,f in enumerate(sys.argv[1:]): d=f[:-4]+'.png'; (os.path.exists(d) and os.path.getmtime(d)>os.path.getmtime(f)) or one(f,d,ev=ev,seed=i)
