import bpy,sys,math,numpy as np
from mathutils import Vector as V
import os; f=[os.path.join(r,x) for r,_,q in os.walk('/tmp/claude-0/s/902522923698/scratchpad/dl/hbm/x') for x in q if x.endswith('.blend')][0]
with bpy.data.libraries.load(f) as (a,b): 
    print([o for o in a.objects if 'body' in o.lower()]); b.objects=[o for o in a.objects if 'body_male_realistic' in o or 'realistic_body_male' in o or 'body_male' in o]
for o in bpy.data.objects:
    if o.type=='MESH' and 'body' in o.name: print(o.name,len(o.data.vertices),[(m.type,getattr(m,'total_levels',getattr(m,'levels',None))) for m in o.modifiers],[round(x,3) for x in o.dimensions],o.data.shape_keys)
