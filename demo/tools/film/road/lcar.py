import sys; A=sys.argv[:]; sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/rd'); import os
from world import *
import l200
W=int(A[1]); clay=len(A)>2 and A[2]=='clay'; views=A[3].split(',') if len(A)>3 else ['fq','rq','side']; w=World(RD+'/g4',W,int(os.environ.get('SPP','10'))); w.sky(2.2,1.0); N,setp=w.g['N'],w.g['setp']
import lbuild; body,WH=lbuild.build(N,setp,w.col.objects.link,burnt=clay)
for t,p in WH: t.location=p
bpy.ops.mesh.primitive_plane_add(size=60); g=bpy.context.object; q=N('g'); q.b.inputs['Base Color'].default_value=(.12,.11,.10,1); g.data.materials.append(q.m)
sc=w.sc; sc.render.resolution_x=W; sc.render.resolution_y=int(W*.56); cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); w.col.objects.link(co); sc.camera=co; sc.view_settings.exposure=.4; sc.render.image_settings.file_format='PNG'
VV=dict(fq=((3.6,1.35,5.6),(0,.90,.35),45),rq=((3.5,1.75,-5.6),(0,.90,-.5),45),side=((11,1.2,0),(0,.95,0),62),front=((0,1.1,9),(0,.9,0),75),rear=((0,1.3,-9),(0,.9,0),75))
for v in views:
    p,f,l=VV[v]; p=V((p[0],-p[2],p[1])); f=V((f[0],-f[2],f[1])); co.location=p; co.rotation_euler=(f-p).to_track_quat('-Z','Y').to_euler(); cam.lens=l; sc.render.filepath=f'{RD}/t/car_{v}.png'; bpy.ops.render.render(write_still=True)
