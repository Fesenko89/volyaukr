import sys; A=sys.argv[:]; sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/rd')
from cast import *
import time; t0=time.time(); D=RD+'/g0'; w=World(D,int(A[2]),int(A[3]),(-42,40)); w.crater=[]; w.road(.045); print('road',round(time.time()-t0,1)); w.water(); w.ground(.10); print('ground',round(time.time()-t0,1)); w.sky(float(A[4]) if len(A)>4 else 0); w.grass(16000); print('grass',round(time.time()-t0,1)); w.stones(5000); w.trees(); print('trees',round(time.time()-t0,1))
c=Cast(w); m=w.J['meta']; cs=[k for k in m if m[k]['who']=='car']; c.car(cs); c.car(['m9','m10','m11','m12','m13','m14','m15','m16','m17'],True); c.man([k for k in m if '#' in m[k]['who']])
for k in('m7','m8'): o,R,T=c.load(k); n=c.N(k); x=n.col().outputs['Color']; n.k(n.mixc(x,(.04,.035,.03),n.ramp(n.noise(5,6),[(.45,0),(.8,.7)])),n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value=.85; n.k(n.bump(n.noise(40,6),.5,.01),n.b.inputs['Normal']); o.data.materials.append(n.m); o.data.set_sharp_from_angle(angle=.6)
sc=w.sc; f=int(A[5]) if len(A)>5 else 40; c.set(f); cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); w.col.objects.link(co); sc.camera=co; cam.clip_end=1500
P=c.F[f]['M'][cs[0]]; cx,cy,cz=P[12],P[13],P[14]; print('car',P[12:15],'t',round(time.time()-t0,1),flush=True)
V_={'road':((4.0,-(cz+7.5),cy+.75),(1.0,-cz,cy+.8),42),'chase':((3.6,-(cz-7.5),cy+1.9),(.8,-(cz+4),cy+1.2),50),'bed':((2.9,-(cz-3.4),cy+2.3),(.9,-(cz-1.2),cy+1.35),45)}
sc.view_settings.exposure=float(os.environ.get('EV','0')); sc.cycles.max_bounces=4; sc.cycles.adaptive_threshold=.05
for v in A[1].split(','): p,l,fv=V_[v]; co.location=p; co.rotation_euler=(V(l)-V(p)).to_track_quat('-Z','Y').to_euler(); cam.sensor_fit='HORIZONTAL'; cam.lens=18/math.tan(math.radians(fv)/2); t1=time.time(); sc.render.filepath=RD+f'/pv_{v}.png'; bpy.ops.render.render(write_still=True); print(v,round(time.time()-t1,1),flush=True)
