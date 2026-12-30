dg=bpy.context.evaluated_depsgraph_get(); R=[]; import time
S['at'](60/24)
for o in bpy.data.objects:
    if o.type in('MESH','CURVE'):
        try: e=o.evaluated_get(dg); m=e.to_mesh(); R.append((len(m.polygons),o.name,[x.type for x in o.modifiers],o.hide_render))
        except Exception as ex: pass
print(sorted(R,key=lambda r:-r[0])[:16]); t=time.time(); bpy.context.view_layer.update(); print('dg',time.time()-t); sys.stdout.flush()
