import sys; A=sys.argv[:]; sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/rd'); from cast import *; from hair import hairs
W,G_,who,fr,out=int(A[1]),A[2],A[3],int(A[4]),A[5]; w=World(RD+'/'+G_,W,16); w.sky(2.2,1.0); c=Cast(w); m=w.J['meta']; men=[k for k in m if who in m[k]['who']]; c.man(men); K={'mz':1.6235}
def okey(q): return next(k for k in m if q in m[k]['who'] and 'person' in m[k]['name'])
def vertsat(k,i): P=np.fromfile(f"{c.D}/{k}.{fr}.pos",f4).reshape(-1,3)[c.OB[k][1]]; return np.stack([P[:,0],-P[:,2],P[:,1]],1)
src=open(RD+'/cuts.py').read(); exec(src[src.index('_kb={}'):src.index('def talk')]); c.set(fr); k=okey(who); P=vertsat(k,0); H,o_,R=headM(k,P); P2=mouths(k,P,.004); c.OB[k][0].data.vertices.foreach_set('co',P2.astype(f4).ravel()); h=hairs(c,k,who); T=M(H.tolist()).to_4x4(); T.translation=V(o_.tolist()); h.matrix_world=T@C4
for q in men:
    if m[q]['m'].get('rough')==.58: c.OB[q][0].hide_render=bool(np.fromfile(f"{c.D}/{q}.pos",f4).reshape(-1,3)[:,2].min()>0)
sc=w.sc; sc.render.resolution_y=W; cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); w.col.objects.link(co); sc.camera=co; cam.clip_start=.02; f=T@V((0,0,float(os.environ.get("FY","1.665")))); 
az=float(A[6]) if len(A)>6 else .5; p=T@V((math.sin(az)*.55,-math.cos(az)*.55,1.68)); co.location=p; co.rotation_euler=(f-p).to_track_quat('-Z','Y').to_euler(); cam.lens=float(os.environ.get("LENS","62")); sc.view_settings.exposure=.5; sc.cycles.max_bounces=5; sc.render.filepath=RD+'/'+out; bpy.ops.render.render(write_still=True)
