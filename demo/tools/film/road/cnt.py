import bpy,sys,numpy as np; sys.argv=['x']; import head as HD
bpy.ops.wm.read_factory_settings(use_empty=True); H=HD.Head('Старший',bpy.context.scene.collection.objects.link,5.05,1.75)
P,U,F,FT,G=HD.mh.base(); print('N',len(H.X),len(H.body),H.X.min(0),H.X.max(0),U.shape,type(FT),len(FT),FT[0])
