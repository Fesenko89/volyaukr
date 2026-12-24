# the pickup and the three men: points from the game, materials of their own
from world import *
C4=M(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def gm(L): return C4@M([[L[j*4+i] for j in range(4)] for i in range(4)])
def geogroup():
    """an own 'Position': the resting place of a point, so the cloth keeps its weave while the man moves"""
    t=bpy.data.node_groups.get('REST')
    if t: return t
    t=bpy.data.node_groups.new('REST','ShaderNodeTree'); t.interface.new_socket('Position',in_out='OUTPUT',socket_type='NodeSocketVector'); a=t.nodes.new('ShaderNodeAttribute'); a.attribute_name='rest'; o=t.nodes.new('NodeGroupOutput'); t.links.new(a.outputs['Vector'],o.inputs[0]); return t
class Cast:
    def __init__(s,W): s.W=W; s.D=W.D; s.J=W.J; s.OB={}; s.g=W.g; s.F=s.J['frames']
    def N(s,name): n=s.g['N'](name); a=n.add('ShaderNodeGroup'); a.node_tree=geogroup(); a.name='Geo'; return n
    def load(s,k):
        m=s.J['meta'][k]; D=s.D; skin=m['skin']; f0=s.F[0]['f']; P=np.fromfile(f'{D}/{k}.{f0}.pos' if skin else f'{D}/{k}.pos',f4).reshape(-1,3); R=np.fromfile(f'{D}/{k}.rest',f4).reshape(-1,3) if skin else P; I=np.fromfile(f'{D}/{k}.idx',np.uint32).reshape(-1,3).astype(np.int64)
        q=np.round(R/2e-4).astype(np.int64); _,first,inv=np.unique(q,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); T=inv[I]; ok=(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2]); T=T[ok]; I0=I[ok]; ts=np.sort(T,1); _,u=np.unique(ts,axis=0,return_index=True); u.sort(); T=T[u]; I0=I0[u]
        me=bpy.data.meshes.new(k); X=P[first]; X=np.stack([X[:,0],-X[:,2],X[:,1]],1) if skin else X; me.vertices.add(len(X)); me.vertices.foreach_set('co',X.astype(f4).ravel()); me.loops.add(T.size); me.loops.foreach_set('vertex_index',T.ravel().astype(np.int32)); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start',np.arange(0,T.size,3,dtype=np.int32))
        if os.path.exists(f'{D}/{k}.uv'):
            uv=np.fromfile(f'{D}/{k}.uv',f4).reshape(-1,2)[I0.ravel()].copy(); mp=m['m']['map']
            if mp and not s.J['tex'][mp]['flip']: uv[:,1]=1-uv[:,1]
            me.uv_layers.new(name='UV').data.foreach_set('uv',uv.ravel())
        C=None
        if os.path.exists(f'{D}/{k}.col'):
            C=np.fromfile(f'{D}/{k}.col',f4).reshape(-1,3)*np.array(m['m']['color'],f4); L=C[I0.ravel()]; me.color_attributes.new('Col','FLOAT_COLOR','CORNER').data.foreach_set('color',np.concatenate([L,np.ones((len(L),1),f4)],1).astype(f4).ravel()); gmask=(C[:,0]*1.03<=C[:,1]).astype(f4); me.attributes.new('green','FLOAT','CORNER').data.foreach_set('value',gmask[I0.ravel()])
        me.attributes.new('rest','FLOAT_VECTOR','POINT').data.foreach_set('vector',R[first].astype(f4).ravel()); me.update(calc_edges=True); o=bpy.data.objects.new(k,me); s.W.col.objects.link(o); s.OB[k]=(o,first,skin); me.shade_smooth(); return o,R[first],T
    def paint(s,burnt,cut):
        n=s.N('paint%d%s'%(burnt,cut)); c=n.col().outputs['Color']; p=n.n['Geo'].outputs['Position']; x=n.add('ShaderNodeSeparateXYZ'); n.k(p,x.inputs[0]); y=x.outputs[1]; A=n.noise(3.1,5); B=n.noise(14,6); mt=s.W.math
        if burnt:
            rs=n.mixc(n.mixc((.022,.019,.017),(.21,.085,.038),n.ramp(A,[(.42,0),(.62,1)])),(.30,.27,.24),n.ramp(n.noise(26,6),[(.60,0),(.70,.55)])); n.k(rs,n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value=.95; n.k(n.bump(B,.6,.01),n.b.inputs['Normal'])
        else:
            # thrown from below: thick at the sill, drops above, dust on what looks up
            d=mt(n,'ADD',mt(n,'MULTIPLY',mt(n,'SUBTRACT',1.02,y),1.75),mt(n,'MULTIPLY',mt(n,'SUBTRACT',A,.5),1.7)); d=mt(n,'ADD',d,mt(n,'MULTIPLY',mt(n,'SUBTRACT',B,.5),1.5)); dm=n.ramp(d,[(.18,0),(.72,1)]); sp=n.ramp(n.noise(85,3),[(.635,0),(.67,1)]); spk=mt(n,'MULTIPLY',sp,n.ramp(y,[(.75,1),(1.35,0)])); dm=mt(n,'MAXIMUM',dm,mt(n,'MULTIPLY',spk,.85)); film=n.ramp(mt(n,'ADD',mt(n,'MULTIPLY',A,.6),mt(n,'MULTIPLY',B,.4)),[(.36,.18),(.62,.62)])
            base=n.mixc(c,(.012,.012,.010),n.ramp(n.noise(48,6,.7),[(.62,0),(.66,.0)])); base=n.mixc(base,(.105,.090,.068),film); mud=n.mixc((.052,.038,.026),(.155,.120,.082),n.ramp(n.noise(22,6),[(.35,0),(.68,1)])); n.k(n.mixc(base,mud,dm),n.b.inputs['Base Color']); n.k(n.ramp(dm,[(0,.36),(.5,.88)]),n.b.inputs['Roughness']); s.g['setp'](n.b,Coat_Weight=.0); n.k(n.bump(dm,.55,.006,n.bump(n.noise(60,5),.18,.004)),n.b.inputs['Normal'])
        if cut:
            tr=n.add('ShaderNodeBsdfTransparent'); mx=n.add('ShaderNodeMixShader'); a=s.W.attr(n,'cut'); n.k(mt(n,'LESS_THAN',a,0.),mx.inputs[0]); o=next(q for q in n.n if q.type=='OUTPUT_MATERIAL'); n.k(n.b.outputs[0],mx.inputs[1]); n.k(tr.outputs[0],mx.inputs[2]); n.k(mx.outputs[0],o.inputs[0])
        return n.m
    def car(s,ks,burnt=False):
        """body, cabin, trims, tyres; the holes of the windows and arches come from a distance kept in the points"""
        S=s.W; mt=S.math
        for k in ks:
            o,R,T=s.load(k); n_=len(R); me=o.data; no=np.empty(n_*3,f4); me.vertices.foreach_get('normal',no) if hasattr(me.vertices[0],'normal') else None; no=no.reshape(-1,3); x,y,z=R.T; r=s.J['meta'][k]['m'].get('rough'); zr=z.max()-z.min(); body=abs(y.max()-1.32)<.06 and zr>5 and n_>5000; cab=1.0<y.min()<1.2 and y.max()<1.83 and y.max()>1.7 and .7<x.max()<.9 and zr>1.5
            if cab and r==.09:
                q=s.N('glass'); q.b.inputs['Base Color'].default_value=(.008,.010,.010,1); q.k(q.ramp(q.noise(9,6),[(.4,.03),(.75,.22)]),q.b.inputs['Roughness']); me.materials.append(q.m); continue
            if body:
                d=np.where(np.abs(x)>.40,np.minimum(np.hypot(y-.42,z-1.6),np.hypot(y-.42,z+1.55))-.470,.05); me.attributes.new('cut','FLOAT','POINT').data.foreach_set('value',d.astype(f4)); me.materials.append(s.paint(burnt,'b')); continue
            if cab:
                q=np.clip((y-1.12)/.6,0,1); ax=np.abs(x); side=np.maximum.reduce([1.18-y,y-1.62,np.minimum(np.maximum(.06-z,z-((.93+(.35-.93)*q)-.13)),np.maximum(z+.02,-.47-z))]); fr=np.maximum.reduce([ax-(.75+(.61-.75)*q),1.16-y,y-1.69]); bk=np.maximum.reduce([ax-.58,1.26-y,y-1.64]); nx=np.abs(no[:,0]); d=np.where(nx>.7,side,np.where(z>.30,fr,np.where(z<-.5,bk,.04))); me.attributes.new('cut','FLOAT','POINT').data.foreach_set('value',d.astype(f4)); me.materials.append(s.paint(burnt,'c')); continue
            if n_ and r==.82 and abs(x.max())<.2 and .35<y.max()<.45:
                q=s.N('tyre'); c=q.col().outputs['Color']; mu=q.ramp(q.noise(16,6),[(.40,0),(.62,1)]); q.k(q.mixc(c,(.085,.064,.045),mu),q.b.inputs['Base Color']); q.b.inputs['Roughness'].default_value=.86; q.k(q.bump(q.noise(70,5),.5,.006),q.b.inputs['Normal']); me.materials.append(q.m); me.set_sharp_from_angle(angle=math.radians(35)); continue
            if r==.35 and not burnt:
                q=s.N('lamp'); c=q.col().outputs['Color']; q.k(q.mixc(c,(.10,.08,.055),q.ramp(q.noise(18,6),[(.45,0),(.65,.8)])),q.b.inputs['Base Color']); q.b.inputs['Roughness'].default_value=.12; s.g['setp'](q.b,Coat_Weight=1); me.materials.append(q.m); me.set_sharp_from_angle(angle=math.radians(35)); continue
            me.materials.append(s.paint(burnt,'')); me.set_sharp_from_angle(angle=math.radians(35))
    def camo(s,n,c):
        """squares of three tones, as printed on the field uniform"""
        mt=s.W.math; p=n.n['Geo'].outputs['Position']; v=n.add('ShaderNodeVectorMath',operation='SCALE'); v.inputs['Scale'].default_value=130; n.k(p,v.inputs[0]); fl=n.add('ShaderNodeVectorMath',operation='FLOOR'); n.k(v.outputs[0],fl.inputs[0]); wn=n.add('ShaderNodeTexWhiteNoise'); n.k(fl.outputs[0],wn.inputs[0]); dv=n.add('ShaderNodeVectorMath',operation='SCALE'); dv.inputs['Scale'].default_value=1/130; n.k(fl.outputs[0],dv.inputs[0])
        def nz(sc,o): t=n.add('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc; t.inputs['Detail'].default_value=3; a=n.add('ShaderNodeVectorMath',operation='ADD'); a.inputs[1].default_value=(o,o,o); n.k(dv.outputs[0],a.inputs[0]); n.k(a.outputs[0],t.inputs['Vector']); return mt(n,'ADD',t.outputs[0],mt(n,'MULTIPLY',mt(n,'SUBTRACT',wn.outputs[0],.5),.07))
        a=nz(12,0); b=nz(17,9); d=nz(9,21); q=n.mixc((.165,.160,.108),(.088,.100,.056),mt(n,'GREATER_THAN',a,.50)); q=n.mixc(q,(.046,.040,.028),mt(n,'GREATER_THAN',b,.565)); q=n.mixc(q,(.235,.225,.165),mt(n,'GREATER_THAN',d,.60)); return n.mixc(c,q,s.W.attr(n,'green'))
    def eye(s):
        """white, iris and pupil by the distance from the axis of the eye"""
        n=s.N('eye'); mt=s.W.math; x=n.add('ShaderNodeSeparateXYZ'); n.k(n.n['Geo'].outputs['Position'],x.inputs[0]); gz=getattr(s,'gaze',(0,0)); ax=mt(n,'SUBTRACT',mt(n,'ABSOLUTE',mt(n,'SUBTRACT',x.outputs[0],gz[0])),.0337); ay=mt(n,'SUBTRACT',x.outputs[1],1.6978+gz[1]); r=mt(n,'SQRT',mt(n,'ADD',mt(n,'MULTIPLY',ax,ax),mt(n,'MULTIPLY',ay,ay))); r=mt(n,'MULTIPLY',r,100.); c=n.mixc(n.mixc((.30,.21,.12),(.10,.065,.035),n.ramp(n.noise(900,3),[(.4,0),(.6,1)])),(.50,.44,.39),n.ramp(r,[(.60,0),(.68,1)])); c=n.mixc((.004,.004,.004),c,n.ramp(r,[(.25,0),(.30,1)])); n.k(c,n.b.inputs['Base Color']); s.g['setp'](n.b,Roughness=.25,Coat_Weight=1,Coat_Roughness=.02,Subsurface_Weight=.05,Subsurface_Scale=.002); return n.m
    def man(s,ks):
        g=s.g
        for k in ks:
            o,R,T=s.load(k); m=s.J['meta'][k]; q=m['m']; who=m['who'].split('#')[0]; me=o.data; r=q.get('rough')
            if m['skin'] and 'person' in m['name']:
                n=s.N('man'+k); colr=n.col().outputs['Color']; sp=n.add('ShaderNodeSeparateColor'); n.k(colr,sp.inputs[0]); isk=n.ramp(sp.outputs[2],[(.68,0),(.76,1)]); t=n.add('ShaderNodeTexImage',image=g['img'](q['map'])); cb=n.mixc(colr,t.outputs['Color'],1,'MULTIPLY'); cam=s.camo(n,cb); cam=n.mixc(cam,(.085,.066,.046),n.ramp(n.noise(6,6),[(.50,0),(.75,.55)])); cc,cn=g['cloth'](n,cam); keep=n.b; out=next(x for x in n.n if x.type=='OUTPUT_MATERIAL'); n.k(cc,keep.inputs['Base Color']); cn=n.bump(n.noise(26,4,.5),.55,.012,cn); n.k(cn,keep.inputs['Normal']); n2=n.add('ShaderNodeBsdfPrincipled'); n.b=n2; base={'Олесь':(.52,.31,.21),'Старший':(.47,.27,.18)}.get(who,(.54,.33,.23)); sc_,sn=g['skin'](n,n.mixc(colr,base,1,'MULTIPLY')); sc_=n.mixc(sc_,(.075,.055,.040),n.ramp(n.noise(17,6),[(.50,0),(.74,.60)])); mt=s.W.math; vm=n.add('ShaderNodeMapping'); vm.inputs['Scale'].default_value=(9,70,70); n.k(n.n['Geo'].outputs['Position'],vm.inputs[0]); ns=n.add('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=1; ns.inputs['Detail'].default_value=5; n.k(vm.outputs[0],ns.inputs['Vector']); bm=n.ramp(mt(n,'ADD',s.W.attr(n,'bld'),mt(n,'MULTIPLY',mt(n,'SUBTRACT',ns.outputs[0],.5),1.5)),[(.50,0),(.60,1)]); sc_=n.mixc(sc_,n.mixc((.26,.012,.008),(.085,.004,.003),n.ramp(ns.outputs[0],[(.45,0),(.62,1)])),bm); n.k(n.mixc((.52,.52,.52),(.20,.20,.20),bm),n2.inputs['Roughness']); n.k(sc_,n2.inputs['Base Color']); n.k(n.bump(bm,.4,.0012,sn),n2.inputs['Normal'])
                for l_ in list(cc.node.inputs[6].links): pass
                cs_=n.mixc(cc,(.060,.006,.004),n.ramp(mt(n,'ADD',s.W.attr(n,'bld'),mt(n,'MULTIPLY',mt(n,'SUBTRACT',n.noise(18,5),.5),1.0)),[(.45,0),(.7,.9)])); n.k(cs_,keep.inputs['Base Color']); isk=mt(n,'MAXIMUM',isk,s.W.attr(n,'head')); mx=n.add('ShaderNodeMixShader'); n.k(isk,mx.inputs[0]); n.k(keep.outputs[0],mx.inputs[1]); n.k(n2.outputs[0],mx.inputs[2]); n.k(mx.outputs[0],out.inputs[0]); me.materials.append(n.m); me.materials.append(s.eye()); a=np.empty(len(me.loops)*4,f4); me.color_attributes['Col'].data.foreach_get('color',a); a=a.reshape(-1,3,4)[:,:,:3].min((1,2)); cz=R[T].mean(1); me.polygons.foreach_set('material_index',((a>.985)&(cz[:,1]>1.67)&(np.abs(cz[:,0])<.055)).astype(np.int32)); me.update(); sb=o.modifiers.new('s','SUBSURF'); sb.levels=0; sb.render_levels=2; continue
            n=s.N('kit'+k); c=n.col().outputs['Color'] if os.path.exists(f'{s.D}/{k}.col') else (.02,.013,.009)
            if r==.35: # the rifle
                n.k(n.mixc(c,(.10,.085,.065),n.ramp(n.noise(28,6),[(.55,0),(.75,.45)])),n.b.inputs['Base Color']); n.k(n.ramp(n.noise(60,4),[(.3,.30),(.7,.52)]),n.b.inputs['Roughness']); g['setp'](n.b,Metallic=.45); me.materials.append(n.m); me.set_sharp_from_angle(angle=math.radians(35)); b=o.modifiers.new('b','BEVEL'); b.width=.0025; b.segments=2; b.limit_method='ANGLE'; continue
            if r==.58:
                h=bpy.data.materials.new('hair'+k); h.use_nodes=True; t=h.node_tree; hb=t.nodes.new('ShaderNodeBsdfHairPrincipled'); hb.parametrization='MELANIN'; hb.inputs['Melanin'].default_value=.86; hb.inputs['Melanin Redness'].default_value=.5; hb.inputs['Roughness'].default_value=.38; hb.inputs['Random Roughness'].default_value=.3; ou=next(q for q in t.nodes if q.type=='OUTPUT_MATERIAL'); t.links.new(hb.outputs[0],ou.inputs[0]); me.materials.append(h); continue
            if False: n.k(n.mixc(c,(.02,.012,.008),.4) if not isinstance(c,tuple) else n.mixc(c,c,0),n.b.inputs['Base Color']); g['setp'](n.b,Roughness=.45); me.materials.append(n.m); continue
            cc,cn=g['cloth'](n,n.mixc(s.camo(n,c),(.085,.066,.046),n.ramp(n.noise(7,6),[(.50,0),(.75,.5)]))); n.k(cc,n.b.inputs['Base Color']); n.k(cn,n.b.inputs['Normal']); me.materials.append(n.m); me.set_sharp_from_angle(angle=math.radians(40)); 
            if len(T)<14000: sb=o.modifiers.new('b','BEVEL'); sb.width=.003; sb.segments=2; sb.limit_method='ANGLE'; sb.angle_limit=math.radians(40)
    def set(s,i,hidecar=False):
        """pose of frame number i of the list"""
        F=s.F[min(i,len(s.F)-1)]; f=F['f']; on=set(F['L'])
        for k,(o,first,skin) in s.OB.items():
            o.hide_render=k not in on
            if k not in on: continue
            if skin: P=np.fromfile(f'{s.D}/{k}.{f}.pos',f4).reshape(-1,3)[first]; o.data.vertices.foreach_set('co',np.stack([P[:,0],-P[:,2],P[:,1]],1).astype(f4).ravel()); o.data.update()
            else: o.matrix_world=gm(F['M'][k])
    def keymove(s,i,ks,fr):
        """places of hard things a frame before and after: real motion blur"""
        for k in ks:
            o=s.OB[k][0]
            for j in(-1,0,1):
                F=s.F[max(0,min(i+j,len(s.F)-1))]
                if k not in F['L']: continue
                o.rotation_mode='QUATERNION'; o.matrix_world=gm(F['M'][k]); o.keyframe_insert('location',frame=fr+j); o.keyframe_insert('rotation_quaternion',frame=fr+j)
