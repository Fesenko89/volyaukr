import bpy,bmesh
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath='/home/user/repos/volyaukr/demo/models/hero.glb'); o=next(o for o in bpy.data.objects if 'caftan' in o.name); print(o.name,len(o.data.vertices))
b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=2e-4); E=[e for e in b.edges if e.is_boundary]; seen=set()
for e in E:
    if e in seen: continue
    st=[e]; comp=[]; 
    while st:
        x=st.pop()
        if x in seen: continue
        seen.add(x); comp.append(x)
        for v in x.verts: st+=[q for q in v.link_edges if q.is_boundary and q not in seen]
    vs={v for x in comp for v in x.verts}; c=[v.co for v in vs]
    if len(vs)>8: print(len(vs),len(comp),[round(min(p[i] for p in c),3) for i in range(3)],[round(max(p[i] for p in c),3) for i in range(3)])
