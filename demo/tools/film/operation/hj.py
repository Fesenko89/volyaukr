import bpy,numpy as np; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath='/home/user/repos/volyaukr/demo/models/hero.glb'); a=next(o for o in bpy.data.objects if o.type=='ARMATURE')
for b in a.data.bones:
    n=b.name
    if n.startswith(('LowerArm.L','Fist.L')) or n.endswith('_l'): print(n,b.parent.name,[round(x,4) for x in b.head_local],[round(x,2) for x in b.matrix_local.to_3x3().col[1]],[round(x,2) for x in b.matrix_local.to_3x3().col[2]])
for o in bpy.data.objects:
    if o.type=='MESH': print(o.name,len(o.data.vertices),[round(x,2) for x in o.dimensions])
