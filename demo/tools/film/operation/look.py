import bpy,sys,math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath='/home/user/repos/volyaukr/demo/models/hero.glb')
for o in bpy.data.objects: print(o.name,o.type,o.parent and o.parent.name,[round(x,3) for x in o.dimensions],[round(x,3) for x in o.location])
A=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
for n in ('Head','UpperArm.R','LowerArm.R','Fist.R','index_01_r','index_02_r','index_03_r','thumb_01_r','thumb_02_r','thumb_03_r','middle_01_r','pinky_01_r','Fist.L','index_01_l'):
    b=A.data.bones[n]; m=A.matrix_world@b.matrix_local; print(n,'head',[round(x,3) for x in m.translation],'X',[round(x,2) for x in m.col[0][:3]],'Y',[round(x,2) for x in m.col[1][:3]],'Z',[round(x,2) for x in m.col[2][:3]],'len',round(b.length,3))
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=12; sc.cycles.use_denoising=True; sc.render.resolution_x=700; sc.render.resolution_y=500
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.8,.85,1)
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera=c
P=(A.matrix_world@A.data.bones['index_01_r'].matrix_local).translation
for i,(d,L,t) in enumerate((((0,-3.4,0.2),50,Vector((0,0,1.0))),((-.25,-.35,.35),70,P),((.05,-.5,-.15),70,P))):
    c.data.lens=L; c.location=t+Vector(d); c.rotation_euler=(t-c.location).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'/tmp/claude-0/s/902522923698/scratchpad/film/op/l{i}.png'; bpy.ops.render.render(write_still=True)
