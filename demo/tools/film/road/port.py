# port.py WHO OUT W AZ "expr" : a portrait by daylight
import sys; A=sys.argv[:]; sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/rd'); import os,time
from world import *
import head as HD
who,out,W,az=A[1],A[2],int(A[3]),float(A[4]); ex=eval('dict(%s)'%(A[5] if len(A)>5 else '')); T0=time.time()
w=World(RD+'/g4',W,int(os.environ.get('SPP','24'))); w.sky(2.2,1.0); H=HD.Head(who,w.col.objects.link); N,setp=w.g['N'],w.g['setp']; tm,to=HD.teeth(N,setp)
for m in(HD.skin(N,H,setp).m,HD.skin(N,H,setp).m,tm,to): H.me.materials.append(m)
HD.eyes(N,H,setp,w.col.objects.link); HD.gaze(H,*ex.pop('gaze',(0,0))); Y=H.pose(**ex); H.me.vertices.foreach_set('co',H.bl(Y).ravel()); H.me.update()
if not os.environ.get('NOHAIR') and 1: HD.Hair(H,w.col.objects.link,helmet=bool(os.environ.get('HELM'))).set(ex)
sc=w.sc; sc.render.resolution_x=W; sc.render.resolution_y=int(W*1.15); cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); w.col.objects.link(co); sc.camera=co; cam.clip_start=.02; f=V((0,-.02,float(os.environ.get('FY','1.675')))); d=float(os.environ.get('DIST','.95')); p=V((math.sin(az)*d,-math.cos(az)*d,1.69)); co.location=p; co.rotation_euler=(f-p).to_track_quat('-Z','Y').to_euler(); cam.lens=float(os.environ.get('LENS','95')); sc.view_settings.exposure=float(os.environ.get('EXP','.4')); sc.cycles.max_bounces=5; sc.render.filepath=out; sc.render.image_settings.file_format='PNG'
bpy.ops.render.render(write_still=True); print('ok',round(time.time()-T0,1))
