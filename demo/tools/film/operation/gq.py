import bpy,numpy as np; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath='/home/user/repos/volyaukr/demo/models/hero.glb')
for n in('hero_caftan','hero_trousers','hero_skin'):
    P=np.array([v.co for v in bpy.data.objects[n].data.vertices]); print(n)
    for z in np.arange(.4,1.6,.1):
        q=P[(abs(P[:,2]-z)<.05)&(abs(P[:,0])<.26 if z>1.2 else True)]
        if len(q): print(' z%.2f x %.3f y %.3f..%.3f n%d'%(z,abs(q[:,0]).max(),q[:,1].min(),q[:,1].max(),len(q)),end='')
    print()
    if n!='hero_trousers':
        for x in np.arange(.2,.72,.06):
            q=P[abs(P[:,0]-x)<.03]; q=q[q[:,2]>1.3]
            if len(q): print(' x%.2f y %.3f..%.3f z %.3f..%.3f'%(x,q[:,1].min(),q[:,1].max(),q[:,2].min(),q[:,2].max()),end='')
        print()
