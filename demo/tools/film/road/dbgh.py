import bpy,numpy as np
hc=bpy.data.hair_curves.new('x'); hc.add_curves([5,5,7,3]); print([a.name for a in hc.attributes],[ (c.first_point_index,c.points_length) for c in hc.curves]); 
