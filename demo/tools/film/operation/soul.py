# the end of the prologue: what he sees when the light goes. vis: the room and the drawing as he imagines them; soul: his eye, with that picture in it; ink: the stag turns to living gold, and the way out leads through its eye
def sewn(): WD.set(.0040,1.4); [stitchset(j,True) for j in range(len(ST_U))]; cleaned(.45); BL.a*=.62; BL.push(); hide(TH); hide(ND); hide(GZ.o)
def deeruv(u,v):
    """the point of the skin under a point of the drawing"""
    me=INK[0].data; ul=me.uv_layers[0].data; best=None
    for p in me.polygons:
        q=[V((*ul[i].uv,0)) for i in p.loop_indices][:3]; 
        if min(a.x for a in q)>u or max(a.x for a in q)<u or min(a.y for a in q)>v or max(a.y for a in q)<v: continue
        from mathutils import geometry
        if geometry.intersect_point_tri_2d(V((u,v)),*[a.xy for a in q]): return geometry.barycentric_transform(V((u,v,0)),*q,*[me.vertices[i].co for i in list(p.vertices)[:3]])
class Gold:
    """over the ink of the stag: gold with the relief of a beaten plaque, let out from the wound; the drawing itself can breathe and move its head"""
    def __init__(s):
        s.on=[]; hi=bpy.data.images.load(FILM+'/op/deer_h.png'); hi.colorspace_settings.name='Non-Color'; w=uvw(WC); s.w=w
        for mt in list(INK[0].data.materials)+[WD.mat]:
            t=mt.node_tree; L=t.links.new; ad=t.nodes.new; tex=next(n for n in t.nodes if n.type=='TEX_IMAGE' and n.image and 'deer2' in n.image.filepath); out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL'); src=out.inputs[0].links[0].from_socket
            def M_(op,a,b=None,c=None):
                q=ad('ShaderNodeMath'); q.operation=op
                for i,x in enumerate((a,b,c)):
                    if x is None: continue
                    if isinstance(x,bpy.types.NodeSocket): L(x,q.inputs[i])
                    else: q.inputs[i].default_value=x
                return q.outputs[0]
            def val(k): q=ad('ShaderNodeValue'); s.on.append((k,q)); return q.outputs[0]
            uv=ad('ShaderNodeUVMap'); xy=ad('ShaderNodeSeparateXYZ'); L(uv.outputs[0],xy.inputs[0]); X,Y=xy.outputs[0],xy.outputs[1]
            # the head and the antlers turn about the withers
            m_=ad('ShaderNodeMapRange'); m_.interpolation_type='SMOOTHSTEP'; m_.inputs[1].default_value=.47; m_.inputs[2].default_value=.63; L(Y,m_.inputs[0]); an=M_('MULTIPLY',m_.outputs[0],val('nod')); px,py=.55,.50; dx,dy=M_('SUBTRACT',X,px),M_('SUBTRACT',Y,py); X2=M_('SUBTRACT',X,M_('MULTIPLY',dy,an)); Y2=M_('ADD',Y,M_('MULTIPLY',dx,an))
            # the ribs breathe
            bx,by=M_('SUBTRACT',X,.42),M_('SUBTRACT',Y,.41); r2=M_('ADD',M_('MULTIPLY',bx,bx),M_('MULTIPLY',by,by)); br=M_('MULTIPLY',M_('EXPONENT',M_('MULTIPLY',r2,-34.)),val('breath')); X2=M_('SUBTRACT',X2,M_('MULTIPLY',bx,br)); Y2=M_('SUBTRACT',Y2,M_('MULTIPLY',by,br))
            nz=ad('ShaderNodeTexNoise'); nz.noise_dimensions='4D'; nz.inputs['Scale'].default_value=7; nz.inputs['Detail'].default_value=2; L(uv.outputs[0],nz.inputs['Vector']); L(val('time'),nz.inputs['W']); sn=ad('ShaderNodeSeparateColor'); L(nz.outputs['Color'],sn.inputs[0]); fl=val('flow'); X2=M_('ADD',X2,M_('MULTIPLY',M_('SUBTRACT',sn.outputs[0],.5),fl)); Y2=M_('ADD',Y2,M_('MULTIPLY',M_('SUBTRACT',sn.outputs[1],.5),fl))
            cb=ad('ShaderNodeCombineXYZ'); L(X2,cb.inputs[0]); L(Y2,cb.inputs[1]); L(cb.outputs[0],tex.inputs[0]); hm=ad('ShaderNodeTexImage'); hm.image=hi; hm.extension='CLIP'; L(cb.outputs[0],hm.inputs[0])
            # the front runs along the lines out of the wound
            wx,wy=M_('SUBTRACT',X,w[0]),M_('SUBTRACT',Y,w[1]); d=M_('SQRT',M_('ADD',M_('MULTIPLY',wx,wx),M_('MULTIPLY',wy,wy))); n2=ad('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=9; n2.inputs['Detail'].default_value=5; L(uv.outputs[0],n2.inputs['Vector']); d=M_('ADD',d,M_('MULTIPLY',M_('SUBTRACT',n2.outputs[0],.5),.22)); q=M_('SUBTRACT',val('front'),d); mr=ad('ShaderNodeMapRange'); mr.interpolation_type='SMOOTHSTEP'; mr.inputs[1].default_value=0; mr.inputs[2].default_value=.05; L(q,mr.inputs[0]); go=mr.outputs[0]
            edge=M_('EXPONENT',M_('MULTIPLY',M_('MULTIPLY',M_('SUBTRACT',q,.035),M_('SUBTRACT',q,.035)),-900.)); nw=ad('ShaderNodeTexNoise'); nw.noise_dimensions='4D'; nw.inputs['Scale'].default_value=16; nw.inputs['Detail'].default_value=4; L(cb.outputs[0],nw.inputs['Vector']); L(val('time2'),nw.inputs['W']); ve=ad('ShaderNodeMapRange'); ve.interpolation_type='SMOOTHSTEP'; ve.inputs[1].default_value=.52; ve.inputs[2].default_value=.72; L(nw.outputs[0],ve.inputs[0])
            b=ad('ShaderNodeBsdfPrincipled'); b.inputs['Metallic'].default_value=1; b.inputs['Base Color'].default_value=(.83,.46,.13,1); b.inputs['Roughness'].default_value=.27; bu=ad('ShaderNodeBump'); bu.inputs['Distance'].default_value=.0034; bu.inputs['Strength'].default_value=1; L(hm.outputs[0],bu.inputs['Height']); fn=ad('ShaderNodeTexNoise'); fn.inputs['Scale'].default_value=95; fn.inputs['Detail'].default_value=5; L(cb.outputs[0],fn.inputs['Vector']); b2=ad('ShaderNodeBump'); b2.inputs['Distance'].default_value=.0006; b2.inputs['Strength'].default_value=.55; L(fn.outputs[0],b2.inputs['Height']); L(bu.outputs[0],b2.inputs['Normal']); L(b2.outputs[0],b.inputs['Normal']); b.inputs['Emission Color'].default_value=(1,.42,.09,1); L(M_('ADD',M_('MULTIPLY',edge,val('spark')),M_('MULTIPLY',ve.outputs[0],val('glow'))),b.inputs['Emission Strength'])
            fac=M_('MULTIPLY',tex.outputs['Alpha'],go)
            if mt==WD.mat: pb=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED' and n!=b and n.inputs['Alpha'].is_linked); fac=M_('MULTIPLY',fac,pb.inputs['Alpha'].links[0].from_socket)
            mx=ad('ShaderNodeMixShader'); L(fac,mx.inputs[0]); L(src,mx.inputs[1]); L(b.outputs[0],mx.inputs[2]); L(mx.outputs[0],out.inputs[0])
        # the skin round it goes into the night
        for mt in [q for q in BODY.data.materials if q]+[WD.mat]:
            if mt.get('night'): continue
            mt['night']=1; t=mt.node_tree; L=t.links.new; out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL')
            if not out.inputs[0].links: continue
            tgt=out.inputs[0]
            if mt==WD.mat: tgt=tgt.links[0].from_node.inputs[1]
            src=tgt.links[0].from_socket; k_=t.nodes.new('ShaderNodeValue'); s.on.append(('night',k_)); bk=t.nodes.new('ShaderNodeBsdfPrincipled'); bk.inputs['Base Color'].default_value=(.030,.012,.007,1); bk.inputs['Roughness'].default_value=.55; mx=t.nodes.new('ShaderNodeMixShader'); L(k_.outputs[0],mx.inputs[0]); L(src,mx.inputs[1]); L((bk if mt!=WD.mat else bk).outputs[0],mx.inputs[2]); L(mx.outputs[0],tgt)
            if mt==WD.mat: pb=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED' and n!=bk and n.inputs['Alpha'].is_linked); L(pb.inputs['Alpha'].links[0].from_socket,bk.inputs['Alpha'])
    def set(s,**k):
        for n,q in s.on: q.outputs[0].default_value=k[n]
def uvw(p):
    me=INK[0].data; h=bvh(INK[0]).ray_cast(V((p.x,p.y,2)),V((0,0,-1))); from mathutils import geometry; pl=me.polygons[h[2]]; ul=me.uv_layers[0].data; q=geometry.barycentric_transform(h[0],*[me.vertices[i].co for i in list(pl.vertices)[:3]],*[V((*ul[i].uv,0)) for i in list(pl.loop_indices)[:3]]); return q.x,q.y
def life(t):
    """the time of the change, the same for the picture in the eye and for the thing itself"""
    f=max(0,t); GD.set(night=.90*sm(.5,2.8,f),front=-.12+.95*sm(.3,3.7,f)**1.1,nod=.085*sm(1.7,2.4,f)*(1-sm(2.5,3.3,f))-.050*sm(3.0,3.5,f)*(1-sm(3.6,4.3,f)),breath=.075*sm(1.2,1.9,f)*(.5+.5*math.sin((f-1.3)*3.4))*(1-sm(4.6,5.2,f)),flow=.010*sm(.8,1.8,f)*(1-sm(3.6,4.6,f)),time=f*.55,time2=f*.45,spark=26.*(1-sm(3.0,3.6,f)),glow=.5+1.6*sm(1.,2.4,f)*(1-.55*sm(4,5.5,f)))
def dim(k):
    """the lamps of the room go down"""
    for o,e in LAMPS: o.data.energy=e*k
    for q,e in WLD: q.default_value=e*k
def lamps():
    global LAMPS,WLD; LAMPS=[(o,o.data.energy) for o in bpy.data.objects if o.type=='LIGHT']; WLD=[(n.inputs['Strength'],n.inputs['Strength'].default_value) for n in (sc.world.node_tree.nodes if sc.world and sc.world.node_tree else []) if n.type=='BACKGROUND']
    for mt in bpy.data.materials:
        if mt.node_tree:
            for n in mt.node_tree.nodes:
                if n.type=='EMISSION' and not n.inputs[1].is_linked and n.inputs[1].default_value>5: WLD.append((n.inputs[1],n.inputs[1].default_value))
def vis_init():
    global GD; sew_init(); sewn(); GD=Gold(); lamps()
def vis_at(t):
    sewn(); l=sm(1.3,2.6,t); r=restat(nur,'R',V((-.14,-.40,top(-.14,-.40)+.010)),(.75,-.35,-.45),(.1,.1,-1)); r['pole']=(-.6,.7,-.5); q=restat(doc,'L',V((.17,-.44,top(.17,-.44)+.010)),(-.80,.10,-.45),(-.1,.05,-1)); q['pole']=(.5,-.9,-.5)
    nur.pose(dict(at=(-.55,-.38),yaw=math.radians(84),lean=.34,neck=(.60,-.05+.05*math.sin(t),0),R=r)); doc.pose(dict(at=(.58,-.30),yaw=-math.radians(88),lean=.32,neck=(.60,.05*math.sin(t*1.2+1),0),L=q)); dim(1-.72*l); life((t-1.2)*1.0); h=hand(11,t,.004); shoot((.0+h[0],.62+h[1],2.18+h[2]),(.02,-.27,1.10),47,None,stop=8)
SHOTS['vis']=dict(d=4.8,init=vis_init,at=vis_at)
def away(): doc.pose(dict(at=(1.9,.9),yaw=-math.radians(88),lean=.2,neck=(.4,0,0))); nur.pose(dict(at=(-1.9,.9),yaw=math.radians(88),lean=.2,neck=(.4,0,0)))
def soul_init():
    """what stands in the eye is a picture laid on the cornea, clear at the middle and lost toward the rim, as a true reflection is"""
    global EYE_,EV; face_init(); sewn(); away(); lamps(); bpy.context.view_layer.update(); H=VIS.H; EYE_=max(H.eyes,key=lambda q:q[0].matrix_world.translation.z)[0]; mt=EYE_.data.materials[0]; t=mt.node_tree; L=t.links.new; ad=t.nodes.new; out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL'); src=out.inputs[0].links[0].from_socket; at=ad('ShaderNodeAttribute'); at.attribute_name='rest'
    ln=ad('ShaderNodeVectorMath'); ln.operation='MULTIPLY'; ln.inputs[1].default_value=(1,1,0); L(at.outputs['Vector'],ln.inputs[0]); le=ad('ShaderNodeVectorMath'); le.operation='LENGTH'; L(ln.outputs[0],le.inputs[0]); def_=lambda op,a,b: _mm(t,op,a,b)
    r=le.outputs['Value']; k=def_('MULTIPLY',def_('MULTIPLY',r,r),14000.); k=def_('ADD',k,1.); sx=def_('MULTIPLY',k,1/.0116); sc_=ad('ShaderNodeVectorMath'); sc_.operation='SCALE'; L(ln.outputs[0],sc_.inputs[0]); L(sx,sc_.inputs['Scale']); mp=ad('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.5,1,1); mp.inputs['Location'].default_value=(.5,.60,0); L(sc_.outputs[0],mp.inputs[0]); im=ad('ShaderNodeTexImage'); im.extension='CLIP'; L(mp.outputs[0],im.inputs[0]); fa=ad('ShaderNodeMapRange'); fa.interpolation_type='SMOOTHSTEP'; fa.inputs[1].default_value=.0072; fa.inputs[2].default_value=.0044; L(r,fa.inputs[0]); em=ad('ShaderNodeEmission'); L(im.outputs[0],em.inputs[0]); st=ad('ShaderNodeValue'); L(def_('MULTIPLY',fa.outputs[0],st.outputs[0]),em.inputs[1]); a=ad('ShaderNodeAddShader'); L(src,a.inputs[0]); L(em.outputs[0],a.inputs[1]); L(a.outputs[0],out.inputs[0]); EV=(im,st,out,src,L)
def _mm(t,op,a,b):
    q=t.nodes.new('ShaderNodeMath'); q.operation=op
    for i,x in enumerate((a,b)):
        if isinstance(x,bpy.types.NodeSocket): t.links.new(x,q.inputs[i])
        else: q.inputs[i].default_value=x
    return q.outputs[0]
def soul_at(t):
    bl=max(0,1-abs(t-.80)/.17); lid=min(1,max(lerp(.52,.20,sm(.8,1.5,t))+.03*math.sin(t*2.7),bl*1.1)); VIS.set(.0,-.03*(1-sm(1,2,t)),open=.03,part=.05,pain=.12*(1-sm(.8,2,t)),worry=.25,frown=.12,up=.25*sm(1.,2.,t),shutL=lid,shutR=lid); bpy.context.view_layer.update(); W=EYE_.matrix_world; c=W.translation.copy(); ax=(W.to_3x3()@V((0,-1,0))).normalized() if False else GZ_(W); dim(1-.60*sm(1.2,3.2,t))
    k=sm(0,1,min(1,t/4.6))**.85; dist=math.exp(lerp(math.log(.42),math.log(.062),k)); up=(W.to_3x3()@V((0,1,0))).normalized(); side=ax.cross(up); P=c+ax*(.0157+dist)+(V((0,-.05,.02))*(1-k)+side*.004*k); foc=c+ax*.0165; h=hand(12,t,.0009*(1-.85*k)); tar=c.lerp(MC,.55*(1-sm(0,.75,k)))+V(h); r0=0; shoot(tuple(P+V(h)),tuple(tar),lerp(34,30,k),tuple(foc),stop=lerp(5.6,16,k))
    q=(foc-P).to_track_quat('-Z','Y'); vu=q@V((0,1,0)); f=(foc-P).normalized(); uu=(up-f*up.dot(f)).normalized(); a=math.atan2(vu.cross(uu).dot(f),vu.dot(uu)); shoot(tuple(P+V(h)),tuple(tar),lerp(34,30,k),tuple(foc),roll=-a*sm(.12,.92,k),stop=lerp(5.6,16,k))
    im,st,out,src,L=EV; fn=FILM+'/op2/vis/f_%04d.png'%int(round(t*24)); 
    if os.path.exists(fn):
        o=im.image; im.image=bpy.data.images.load(fn); im.image.colorspace_settings.name='sRGB'; o and bpy.data.images.remove(o)
    st.outputs[0].default_value=.05+1.15*sm(1.0,2.3,t)
def GZ_(W): return (W.to_3x3()@V((0,0,1))).normalized()
SHOTS['soul']=dict(d=4.8,init=soul_init,at=soul_at)
ER,ESK,EA,EBU,EBL=.0058,.42,.0053,.0036,.0030   # the ball, how deep it sits, the half width of the slit, how far the upper and the lower lid stand from the middle
def up_(o,nr):
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if sum(f.normal.dot(nr)*f.calc_area() for f in bm.faces)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
def g_mat(): return next(m for m in bpy.data.materials if m.name.startswith('staggold')) if any(m.name.startswith('staggold') for m in bpy.data.materials) else _gm()
def _gm(): n=N('staggold'); n.m.name='staggold'; z=n.add('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=900; bp=n.add('ShaderNodeBump'); bp.inputs['Strength'].default_value=.10; bp.inputs['Distance'].default_value=.0002; n.k(z.outputs[0],bp.inputs['Height']); n.k(bp.outputs[0],n.b.inputs['Normal']); g['setp'](n.b,Base_Color=(.86,.50,.13,1),Metallic=1,Roughness=.24); return n.m
def stagiris():
    """a deer looks through a lying slit with round ends; the iris is dark amber, darker to the rim, and hardly any white shows"""
    S=1536; y,x=np.mgrid[0:S,0:S]; x=(x+.5)/S*2-1; y=(y+.5)/S*2-1; r=np.hypot(x,y); a=np.arctan2(y,x); rg=np.random.default_rng(4)
    dx=np.maximum(abs(x)-.17,0); pd=np.hypot(dx,y)-.185; k=np.clip(pd/.50,0,1)              # distance from the slit, 0..1 to the rim
    f=np.zeros_like(r); 
    for q in range(46): m=int(rg.integers(18,210)); f+=np.cos(a*m+rg.random()*6.28+rg.uniform(-9,9)*k+1.6*np.sin(a*rg.integers(2,9)+rg.random()*6)*(.4+k))/46**.5*(1 if m>60 else .6)
    f=np.clip(.5+.30*f,0,1); c0=np.array([.17,.060,.012]); c1=np.array([.62,.27,.055]); c2=np.array([.30,.105,.02]); K=k[...,None]; c=np.where(K<.38,c1*(K/.38)+c0*1.4*(1-K/.38),c1*(1-(K-.38)/.62)+c2*((K-.38)/.62)); c=c*(.20+.80*f[...,None]**1.4); fr=np.exp(-((pd-.035-.02*f)/.016)**2)[...,None]*.25; c=c*(1-fr)
    s_=lambda e0,e1,v: (lambda q:q*q*(3-2*q))(np.clip((v-e0)/(e1-e0),0,1)); c=c*(1-.93*s_(.60,.74,r+.012*f))[...,None]; w=s_(.76,.86,r)[...,None]; c=c*(1-w)+np.array([.16,.085,.05])*w; p=s_(-.012,.012,pd+.003*(f-.5))[...,None]; c=c*p+np.array([.004,.004,.006])*(1-p)
    im=bpy.data.images.new('stagiris',S,S,float_buffer=True); im.colorspace_settings.name='Non-Color'; o=np.ones((S,S,4),np.float32); o[...,:3]=c; im.pixels.foreach_set(o.ravel()); im.update(); im.pack(); return im
def edge(b,o):
    """the rim of the slit: a leaf with one long corner, the upper lid comes down over the ball"""
    x=math.cos(b); s=math.sin(b); h=abs(s)**.85; low=-EBL*(1-x*x)**.62*.93; y=EBU*h*(1-.12*x) if s>0 else -EBL*h*(1+.10*x); y=low+(y-low)*o if s>0 else y; return x*EA*(1.12 if x>0 else 1.),y+(-.0007 if x>0 else .0004)*abs(x)**3
def bh(x,y): q=ER*ER-x*x-y*y; return (math.sqrt(q) if q>0 else -.2*math.sqrt(-q))-ESK*ER
SL=(-.5,0,.02,.06,.12,.2,.3,.42,.55,.7,.85,1.); NL=112
def lids(o):
    ex,ey,nr=EYB; P=[]
    for s in SL:
        for i in range(NL):
            b=(i+.5)/NL*math.tau; x,y=edge(b,o); X,Y=math.cos(b)*EA*1.46,math.sin(b)*(EBU*1.75 if math.sin(b)>0 else EBL*1.75); 
            if s<0: z=bh(x*.985,y*.985)-.0005; p=(x,y)
            else:
                p=(x+(X-x)*s,y+(Y-y)*s); u=max(0,1-abs(s-.06)/.10); th=.00030+.00038*u*u*(3-2*u)-.00022*math.exp(-((s-.24)/.05)**2); z=bh(*p)+th; sk=.00012-.0009*s**3; d=z-sk; w=.0006; z=sk+(d+math.sqrt(d*d+w*w))/2
            P.append(DE+ex*p[0]+ey*p[1]+nr*z)
    return P,[(j*NL+i,(j+1)*NL+i,(j+1)*NL+(i+1)%NL,j*NL+(i+1)%NL) for j in range(len(SL)-1) for i in range(NL)]
def lash(o):
    ex,ey,nr=EYB; P=[];F=[]; r=random.Random(9); n=44; m=7
    for q in range(n):
        b=math.radians(16+148*(q+r.random()*.7)/n); x,y=edge(b,o); L_=r.uniform(.0020,.0029)*(.55+.45*math.sin(b)); z=bh(x,y)+.0006; a=-.55*math.cos(b)*-1+r.uniform(-.1,.1); w0=len(P)
        for j in range(m+1):
            k=j/m; f=L_*k; ry=.000055*(1-k)**.7; c=(x+a*f,y+(-.35*(1-o)+.10)*f+.55*L_*k*k*(2*o-1),z+f*(1-.35*k))
            for e in range(4): h=e/4*math.tau; P.append(DE+ex*(c[0]+ry*math.cos(h))+ey*(c[1]+ry*math.sin(h))+nr*c[2])
        F+=[(w0+j*4+e,w0+j*4+(e+1)%4,w0+j*4+4+(e+1)%4,w0+j*4+4+e) for j in range(m) for e in range(4)]
    return P,F
def ink_init():
    global GD,MOT,DE,KEYL; sew_init(); sewn(); away(); GD=Gold(); lamps(); DE=deeruv(.7435,1-.3915); lv=[(o_,q,q.levels) for o_ in(INK[0],BODY) for q in o_.modifiers if q.type=='SUBSURF']; [setattr(q,'levels',3) for _,q,_ in lv]; bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); hz=[]
    for o_ in(INK[0],BODY): e_=o_.evaluated_get(dg); h_=e_.ray_cast(V((DE.x,DE.y,2)),V((0,0,-1))); hz.append(h_[1].z if h_[0] else 0)
    [setattr(q,'levels',l) for _,q,l in lv]; print('skin at the eye',DE.z,hz); DE.z=max(hz)-.0002; print('eye of the stag',DE,'uv of the wound',GD.w,flush=True)
    from mathutils import geometry; r=random.Random(5); A_=cv_alpha(); me=INK[0].data; ul=me.uv_layers[0].data; MOT=[]; T=[p for p in me.polygons if all(0<ul[i].uv[0]<1 and 0<ul[i].uv[1]<1 for i in p.loop_indices)]; w=[p.area for p in T]
    while len(MOT)<420:
        p=r.choices(T,w)[0]; a,b=r.random(),r.random(); a,b=(1-a,1-b) if a+b>1 else (a,b); q=[ul[i].uv for i in p.loop_indices][:3]; u=q[0]*(1-a-b)+q[1]*a+q[2]*b
        if A_[int((1-u[1])*(A_.shape[0]-1)),int(u[0]*(A_.shape[1]-1))]<.5: continue
        P=[me.vertices[i].co for i in list(p.vertices)[:3]]; x=P[0]*(1-a-b)+P[1]*a+P[2]*b; d=math.hypot(u[0]-GD.w[0],u[1]-GD.w[1]); MOT.append((x,.45+2.7*d/.75+r.random()*2.6,r.uniform(.00012,.00034)*(1.6 if r.random()<.08 else 1),r.uniform(.010,.030),r.random()*50,r.uniform(1.4,2.8)))
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1); IV=[v.co.copy() for v in bm.verts]; IF=[tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); n=N('mote'); e=n.add('ShaderNodeEmission'); e.inputs[0].default_value=(1,.50,.14,1); e.inputs[1].default_value=9; n.k(e.outputs[0],next(x for x in n.n if x.type=='OUTPUT_MATERIAL').inputs[0]); o=mesh('motes',[(0,0,0)]*(len(MOT)*len(IV)),[tuple(j+i*len(IV) for j in f) for i in range(len(MOT)) for f in IF],n.m); MOT=(MOT,IV,o)
    # the living eye of the stag: amber, as his will be
    nr=topn(DE.x,DE.y); ex=V((1,0,0)); ex=(ex-nr*ex.dot(nr)).normalized(); ex=-ex; ey=nr.cross(ex); nu,nv=96,28; P=[];uv=[]
    global EYM,EYN,LID,LSH,EYB; EYB=(ex,ey,nr)
    for j in range(nv+1):
        a=.004+1.30*j/nv
        for i in range(nu): b=i/nu*math.tau; q=(math.sin(a)*math.cos(b),math.sin(a)*math.sin(b)); P.append(DE+(ex*q[0]+ey*q[1]+nr*(math.cos(a)-ESK))*ER); uv.append((.5+q[0]*.5,.5+q[1]*.5))
    F_=[tuple(range(nu))]+[(j*nu+i,(j+1)*nu+i,(j+1)*nu+(i+1)%nu,j*nu+(i+1)%nu) for j in range(nv) for i in range(nu)]; n=N('stageye'); EYM=mesh('stageye',P,F_,n.m); up_(EYM,nr); l=EYM.data.uv_layers.new(name='UV'); [setattr(l.data[lp.index],'uv',uv[lp.vertex_index]) for lp in EYM.data.loops]; t=n.add('ShaderNodeTexImage',image=stagiris()); n.k(t.outputs[0],n.b.inputs['Base Color']); g['setp'](n.b,Roughness=.55,Specular_IOR_Level=.2,Coat_Weight=.5,Coat_Roughness=.03); n.k(t.outputs[0],n.b.inputs['Emission Color']); EYN=(n.b,None); EYM.data.materials[0]=n.m
    P,F_=lids(1); LID=mesh('staglid',P,F_,g_mat()); up_(LID,nr); P,F_=lash(1); LSH=mesh('staglash',P,F_,g_mat())
    cam.data.clip_start=.002; KEYL=[]; 
    for p,e,s_,c_,tg in(((.55,-.75,1.75),5.5,.22,(1,.70,.38),(.02,-.26,1.1)),((-.60,.10,1.45),3,.16,(1,.55,.25),(.0,-.25,1.1))): g['light']('AREA',p,e,s_,c_,tg); o=[x for x in bpy.data.objects if x.type=='LIGHT'][-1]; KEYL.append((o,o.data.energy)); 
def cv_alpha():
    i=bpy.data.images.load(FILM+'/op/deer2.png'); a=np.empty(len(i.pixels),np.float32); i.pixels.foreach_get(a); return a.reshape(i.size[1],i.size[0],4)[::-1,:,3]
def ink_at(t):
    life(t); d=sm(.3,2.4,t); dim(1-.90*d); 
    for o,e in KEYL: o.data.energy=e*sm(.8,3.2,t)*(1-.25*sm(5.4,6.4,t))
    M_,IV,o=MOT; P=[]
    for x,t0,r,v,sd,lf in M_:
        a=t-t0; k=max(0,min(1,a/.15))*(1-sm(lf*.55,lf,a)) if a>0 else 0; c=x+V((.012*NZ.noise(V((sd,a*.8,1))),.012*NZ.noise(V((sd,a*.8,5))),.0015+v*a+.004*a*a))*(1 if a>0 else 0); P+=[c+q*r*k for q in IV]
    setco(o,P)
    k=sm(2.3,3.1,t); op_=sm(3.05,3.75,t)*(1-(sm(4.72,4.80,t)-sm(4.84,5.02,t))); hide(EYM,k<=0); hide(LID,k<=0); hide(LSH,k<=0); fl=lambda P: [p+EYB[2]*(-.0055*(1-k)) for p in P]; EYM.location=EYB[2]*(-.0055*(1-k)); setco(LID,fl(lids(op_)[0])); setco(LSH,fl(lash(op_)[0])); EYN[0].inputs['Emission Strength'].default_value=.30*op_
    c0=V((.045,-.275,top(.045,-.275))); w0=V((WC.x,WC.y,WD.zc)); n_=topn(DE.x,DE.y); k1=sm(0,3.3,t); k2=sm(3.5,6.3,t); h=V(hand(13,t,.0012*(1-.8*k2)))
    A0,A1=w0+V((.055,.150,.085)),c0+V((-.045,.200,.300)); L0,L1=w0+V((0,-.004,0)),c0+V((-.02,.0,0)); P_=A0.lerp(A1,k1); Q_=L0.lerp(L1,k1); E=DE+n_*.0033; e_=k2; dd=(A1-E); di=math.exp(lerp(math.log(dd.length),math.log(.0165),e_)); dr=dd.normalized().lerp(n_,sm(.2,1,e_)).normalized(); P2=E+dr*di; P_=P_.lerp(P2,1) if t>3.5 else P_; Q_=Q_.lerp(E,sm(3.0,4.7,t)); 
    if t>3.5: u=sm(3.5,4.6,t); P_=(A0.lerp(A1,k1)).lerp(P2,u)
    f=(Q_-P_).length; shoot(tuple(P_+h),tuple(Q_+h*.6),lerp(38,32,k1),tuple(Q_),roll=lerp(-.25,0,k1)+.30*k2,stop=lerp(2.8,16,sm(3.2,5.4,t)))
SHOTS['ink']=dict(d=6.4,init=ink_init,at=ink_at)
