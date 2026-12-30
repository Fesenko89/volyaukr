from base import *
g=start('f8',640,12); m=mats(g); import bpy; from rig import *
d=Medic('D',m['doc']); names=list(G); sc=bpy.context.scene; sc.render.resolution_x=640; sc.render.resolution_y=520; cam=g['co']; cam.data.dof.use_dof=False
import copy
F={'pinch':d.fit('R',G['pinch'],'index',(0,0,.0)),'shear':d.fit('R',G['shear'],'mid2',(-.0,0,.02)),'holder':d.fit('R',G['holder'],'mid2',(0,0,.02))}
for k,v in F.items(): print(k,[[round(x) for x in q] for q in v['thumb']],round(v['err'],4)); G[k]=v
for i,n in enumerate(['open','flat','hook','pinch','shear','holder','fist']):
    d.pose(dict(at=(0,.3),yaw=0,lean=.25,neck=(.3,0,0),R=dict(T=(-.12,-.15,1.2),rot=frame((.1,-1,-.1),(.95,.1,-.25),'R'),g=G[n],pole=(-.5,.2,-1)),L=dict(T=(.16,-.15,1.2),rot=frame((-.1,-1,-.2),(-.2,-.1,-1),'L'),g=G[n],pole=(.5,.2,-1))))
    if i==0: print('miss',d.miss)
    for j,(p,t,L) in enumerate((((-.45,-.75,1.45),(0,-.2,1.2),42),)):
        cam.location=p; cam.rotation_euler=(V(t)-V(p)).to_track_quat('-Z','Y').to_euler(); cam.data.lens=L; cam.data.sensor_fit='HORIZONTAL'; cam.data.sensor_width=36; sc.render.filepath=f'{FILM}/op/g_{n}.png'; bpy.ops.render.render(write_still=True)
d.pose(dict(at=(0,.3),yaw=0,lean=.25,neck=(.3,0,0))); cam.location=(-.9,-1.6,1.75); cam.rotation_euler=(V((0,.1,1.35))-V(cam.location)).to_track_quat('-Z','Y').to_euler(); cam.data.lens=40; sc.render.filepath=f'{FILM}/op/g_body.png'; bpy.ops.render.render(write_still=True)
