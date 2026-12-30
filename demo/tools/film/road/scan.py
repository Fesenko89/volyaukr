import sys; A=sys.argv[:]; sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/rd'); import os,glob
from world import *
W=int(A[1]); w=World(RD+'/g4',W,12); w.sky(2.2,1.0); N,setp=w.g['N'],w.g['setp']; fn=glob.glob('/tmp/claude-0/s/902522923698/scratchpad/dl/hbm/x/*/*.blend')[0]
with bpy.data.libraries.load(fn) as (a,b): b.objects=['GEO-body_male_realistic']
o=bpy.data.objects['GEO-body_male_realistic']; w.col.objects.link(o); o.parent=None; o.matrix_world=M(); m=o.modifiers[0]; m.levels=m.render_levels=3; bpy.context.view_layer.update(); q=np.array([v.co[:] for v in o.data.vertices]); print('box',q.min(0).round(3),q.max(0).round(3)); H=q[:,2].max()
n=N('sk'); c,nr=w.g['skin'](n,(.53,.315,.215)); n.k(c,n.b.inputs['Base Color']); n.k(nr,n.b.inputs['Normal']); setp(n.b,Subsurface_Scale=.004); o.data.materials.clear(); o.data.materials.append(n.m)
sc=w.sc; sc.render.resolution_x=W; sc.render.resolution_y=int(W*1.2); cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); w.col.objects.link(co); sc.camera=co; sc.cycles.max_bounces=4; sc.view_settings.exposure=.2; l=bpy.data.lights.new('k','AREA'); l.energy=150; l.size=.6; lo=bpy.data.objects.new('k',l); w.col.objects.link(lo); cam.lens=140; sc.render.image_settings.file_format='PNG'
for i,az in enumerate((.5,3.6)):
    f=V((0,0,H*.80)); p=V((math.sin(az)*3.2,-math.cos(az)*3.2,H*.82)); co.location=p; co.rotation_euler=(f-p).to_track_quat('-Z','Y').to_euler(); lo.location=(-2.2*math.cos(az)+.6*math.sin(az),-2.2*math.sin(az)-.6*math.cos(az),H+.7); lo.rotation_euler=(f-lo.location).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{RD}/t/s{i}.png'; bpy.ops.render.render(write_still=True)
