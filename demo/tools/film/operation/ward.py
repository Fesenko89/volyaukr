# ward.py : the epilogue. The same man, some days later: a ward with a window on a field. exec'd by op.py after shots.py; the patient, his drawing and the hands are those of the operation
# head at -y, the window wall is at x=-2.2 (west), the door at +y. The floor stands at FL, so that the bed is as high as the table was
FL=.17; WX=-2.2; DX=2.2; Y0,Y1=-2.4,2.4; CH=FL+2.75
def bx(name,c,s,mat,b=.004,rot=None):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); 
    for v in bm.verts: v.co=V((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); col.objects.link(o); o.location=c; me.materials.append(mat)
    if rot: o.rotation_euler=rot
    if b: q=o.modifiers.new('b','BEVEL'); q.width=min(b,min(s)*.45); q.segments=3; [setattr(p,'use_smooth',True) for p in me.polygons]
    return o
def wmat(name,c,rough=.6,wear=.25,bump=(26,.25,.002),c2=None):
    n=N(name); f=n.noise(3.1,8,.62); a=n.mixc(c,c2 or [x*.62 for x in c],n.ramp(f,[(.42,0),(.80,wear)])); n.k(a,n.b.inputs['Base Color']); n.k(n.ramp(n.noise(7,6),[(.3,rough-.1),(.7,rough+.12)]),n.b.inputs['Roughness']); n.k(n.bump(n.noise(bump[0],7,.7),bump[1],bump[2],n.bump(n.noise(230,3),.14,.0006)),n.b.inputs['Normal']); return n.m
def floor_():
    n=N('lino'); geo=n.add('ShaderNodeNewGeometry',name='Geo'); br=n.add('ShaderNodeTexBrick',offset=0.0); n.k(geo.outputs['Position'],br.inputs['Vector'])
    for k,v in(('Color1',(.215,.150,.095,1)),('Color2',(.165,.112,.072,1)),('Mortar',(.05,.035,.025,1))): br.inputs[k].default_value=v
    for k,v in(('Scale',1),('Mortar Size',.0025),('Brick Width',.40),('Row Height',.40)): br.inputs[k].default_value=v
    n.k(n.mixc(br.outputs['Color'],(.08,.058,.04),n.ramp(n.noise(4,8,.7),[(.45,0),(.85,.5)])),n.b.inputs['Base Color']); n.k(n.ramp(n.noise(5,8,.7),[(.3,.20),(.75,.46)]),n.b.inputs['Roughness']); n.k(n.bump(n.noise(9,5),.25,.002),n.b.inputs['Normal']); return n.m
def picture(name,im,cs='sRGB',em=0,rough=.5):
    n=N(name); t=n.add('ShaderNodeTexImage',image=bpy.data.images.load(im)); t.image.colorspace_settings.name=cs; n.k(t.outputs[0],n.b.inputs['Base Color'] if not em else n.b.inputs['Emission Color']); n.b.inputs['Roughness'].default_value=rough
    if em: n.b.inputs['Base Color'].default_value=(.005,.005,.006,1); n.b.inputs['Emission Strength'].default_value=em
    return n.m
def quad(name,P,mat):
    o=mesh(name,P,[(0,1,2,3)],mat,False); u=o.data.uv_layers.new(name='UV').data
    for l,q in zip(u,((0,0),(1,0),(1,1),(0,1))): l.uv=q
    return o
def room():
    for k in('m0','m1','m2','m3'): hide(g['OB'][k][0]) if k in g['OB'] else None
    for o in list(bpy.data.objects):
        if o.type=='LIGHT': bpy.data.objects.remove(o,do_unlink=True)
    wall=wmat('wallw',(.62,.60,.53),.75,.22); low=wmat('walll',(.235,.335,.290),.42,.30); white=wmat('paintw',(.70,.68,.62),.38,.30,(60,.25,.0012)); fl=floor_(); ceil=wmat('ceil',(.72,.70,.65),.85,.2); pvc=wmat('pvc',(.76,.76,.74),.30,.08,(60,.05,.0004)); H0=1.25
    bx('fl',(0,0,FL-.05),(4.6,5.0,.1),fl,0); bx('ce',(0,0,CH+.05),(4.6,5.0,.1),ceil,0)
    def wal(c,s): # two paints with a thin line between them
        z0,z1=c[2]-s[2]/2,c[2]+s[2]/2; m_=FL+H0
        if z0<m_: bx('w',(c[0],c[1],(z0+min(z1,m_))/2),(s[0],s[1],min(z1,m_)-z0),low,0)
        if z1>m_: bx('w',(c[0],c[1],(max(z0,m_)+z1)/2),(s[0],s[1],z1-max(z0,m_)),wall,0)
    zc=(FL+CH)/2; h=CH-FL; wal((DX+.06,0,zc),(.12,5,h)); wal((0,Y0-.06,zc),(4.6,.12,h)); wal((0,Y1+.06,zc),(4.6,.12,h))
    a,b,s0,s1=-1.30,1.30,FL+.86,FL+2.28; x=WX-.12; wal((x,(Y0+a)/2,zc),(.24,a-Y0,h)); wal((x,(Y1+b)/2,zc),(.24,Y1-b,h)); wal((x,0,(FL+s0)/2),(.24,b-a,s0-FL)); wal((x,0,(s1+CH)/2),(.24,b-a,CH-s1))
    xf=WX-.13
    for z in(s0+.03,s1-.03): bx('fr',(xf,0,z),(.07,b-a,.065),pvc)
    for y in(a+.03,-.44,.44,b-.03): bx('fr',(xf,y,(s0+s1)/2),(.066,.065 if abs(y)>1 else .085,s1-s0-.05),pvc)
    for y in(-.44-.09,-.44+.09): pass
    bx('hnd',(xf+.05,-.44,s0+.62),(.025,.022,.12),pvc); bx('sill',(WX+.03,0,s0-.012),(.34,b-a+.12,.028),pvc,.008)
    gl=N('glass'); gl.b.inputs['Base Color'].default_value=(1,1,1,1); tr=gl.add('ShaderNodeBsdfTransparent'); gs=gl.add('ShaderNodeBsdfGlossy'); gs.inputs['Roughness'].default_value=.02; mx=gl.add('ShaderNodeMixShader'); mx.inputs[0].default_value=.05; gl.k(tr.outputs[0],mx.inputs[1]); gl.k(gs.outputs[0],mx.inputs[2]); gl.k(mx.outputs[0],next(q for q in gl.n if q.type=='OUTPUT_MATERIAL').inputs[0]); quad('gl',[(xf,a,s0),(xf,b,s0),(xf,b,s1),(xf,a,s1)],gl.m).visible_shadow=False
    # the radiator under the window: old cast iron, painted over many times
    for i in range(11): bx('rad',(WX+.10,-.50+i*.092,FL+.46),(.13,.062,.56),white,.026)
    for z in(FL+.24,FL+.68): rodmesh([(WX+.10,-.62,z),(WX+.10,.55,z)],.017,'rp',white)
    # the two risers stand in the wall's own strip beside the window, clear of the sill; branches go to the radiator below it
    for yr,zb in((-1.50,FL+.68),(-1.60,FL+.24)):
        rodmesh([(WX+.10,-.60,zb),(WX+.10,yr+.10,zb),(WX+.075,yr+.03,zb),(WX+.055,yr,zb)],.011,'rb',white); rodmesh([(WX+.055,yr,FL),(WX+.055,yr,CH)],.0135,'rp2',white)
        rodmesh([(WX+.055,yr,zb-.022),(WX+.055,yr,zb+.022)],.019,'rt',white)
        for zc_ in(FL+.012,CH-.012): rodmesh([(WX+.055,yr,zc_-.012),(WX+.055,yr,zc_+.012)],.027,'rc',white)
        for zc_ in(FL+1.25,FL+2.2): bx('rk',(WX+.022,yr,zc_),(.044,.012,.012),white,.003); rodmesh([(WX+.055,yr,zc_-.008),(WX+.055,yr,zc_+.008)],.0165,'rk',white)
    for c,s in(((DX-.008,0,FL+.05),(.016,4.8,.10)),((0,Y0+.008,FL+.05),(4.4,.016,.10)),((0,Y1-.008,FL+.05),(4.4,.016,.10)),((WX+.008,0,FL+.05),(.016,4.8,.10))): bx('sk',c,s,white,.004)
    # the door in the far corner
    bx('dr',(DX-.02,1.55,FL+1.02),(.05,.90,2.04),white,.006); [bx('dc',(DX-.03,1.55+q*.49,FL+1.05),(.07,.08,2.1),white,.006) for q in(-1,1)]; bx('dc',(DX-.03,1.55,FL+2.10),(.07,1.06,.08),white,.006); [bx('dp',(DX-.05,1.55,FL+z),(.012,.62,hh),white,.005) for z,hh in((.55,.72),(1.48,.86))]; rodmesh([(DX-.05,1.20,FL+1.0),(DX-.11,1.20,FL+1.0),(DX-.11,1.32,FL+1.0)],.010,'dh',steel)
    for i,(y,z,w_,hh,c) in enumerate(((-.35,FL+1.62,.30,.21,(.70,.66,.52)),(.06,FL+1.60,.21,.28,(.74,.72,.66)))): bx('pp%d'%i,(DX-.006,y,z),(.003,w_,hh),wmat('pp%d'%i,c,.8,.1),0)
def tubes(P,r,mat): return rodmesh(P,r,'tb',mat,14)
BZ=.865   # the top of the mattress
def bed():
    wh=wmat('bedp',(.62,.64,.62),.34,.30,(80,.2,.0008)); L0,L1=-1.02,1.10; W_=.45
    for y,h_ in((L0,BZ+.36),(L1,BZ+.22)):
        tubes([(-W_,y,FL),(-W_,y,h_-.06),(-W_+.02,y,h_-.015),(-W_+.07,y,h_),(W_-.07,y,h_),(W_-.02,y,h_-.015),(W_,y,h_-.06),(W_,y,FL)],.0165,wh); tubes([(-W_,y,BZ-.10),(W_,y,BZ-.10)],.012,wh); [tubes([(q*W_,y,BZ-.10),(q*W_,y,h_-.002)],.0085,wh) for q in(-.5,0,.5)]; tubes([(-W_,y,BZ+.12),(W_,y,BZ+.12)],.0085,wh)
    for q in(-1,1): bx('rl',(q*W_,(L0+L1)/2,BZ-.17),(.028,L1-L0,.045),wh,.006)
    n=N('sheetw'); cc,cn=g['cloth'](n,(.70,.72,.72),1.1); n.k(cc,n.b.inputs['Base Color']); n.k(n.bump(n.noise(9,5,.55),.5,.012,cn),n.b.inputs['Normal']); SW=n.m
    # the mattress with a sheet pulled over: a cushion, pressed under him
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=70,y_segments=140,size=1); P=[]
    for v in bm.verts:
        a,b=v.co.x,v.co.y; ex=max(0,(abs(a)-.90)/.10); ey=max(0,(abs(b)-.955)/.045); e=min(1,math.hypot(ex,ey)); x=a*.435; y=(L0+L1)/2+b*(L1-L0-.05)/2; z=BZ-(1-math.sqrt(max(0,1-e*e)))*.16+.0025*NZ.noise(V((x*9,y*5,3)))+.0035*NZ.noise(V((x*3+y*7,y*2,1)))*math.exp(-((y+.2)/.7)**2); v.co=V((x,y,z))
    me=bpy.data.meshes.new('mat'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('mat',me); col.objects.link(o); me.materials.append(SW); [setattr(p,'use_smooth',True) for p in me.polygons]
    global MAT; MAT=o; return SW
def drape(SW):
    """the blanket: let down on him by the cloth solver once, kept in a file"""
    fn=FILM+'/op/blanket.npz'; nx,ny=110,100; X0,X1,YA,YB=-.66,.66,-.10,1.24
    def top0(x,y): return max([.0]+[(TB.ray_cast(V((x*.9+a,y+b,2)),V((0,0,-1)))[0] or V((0,0,BZ))).z for a in(-.09,0,.09) for b in(-.05,0,.05)])+.03
    if not os.path.exists(fn):
        o=mesh('blk',[(lerp(X0,X1,i/nx),lerp(YA,YB,j/ny),top0(lerp(X0,X1,i/nx),lerp(YA,YB,j/ny))+.004*NZ.noise(V((i*.2,j*.2,1)))) for j in range(ny+1) for i in range(nx+1)],grid(nx,ny),SW); cl=o.modifiers.new('c','CLOTH'); s=cl.settings; s.quality=8; s.mass=.35; s.tension_stiffness=s.compression_stiffness=25; s.shear_stiffness=8; s.bending_stiffness=1.2; s.air_damping=5; cl.collision_settings.distance_min=.006; cl.collision_settings.use_self_collision=True; cl.collision_settings.self_distance_min=.004
        for b in(BODY,MAT): q=b.modifiers.new('col','COLLISION'); b.collision.thickness_outer=.006; b.collision.cloth_friction=20
        sc.frame_start=1; sc.frame_end=90; cl.point_cache.frame_end=70
        for f in range(1,71): sc.frame_set(f)
        ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); P=np.array([v.co for v in ev.data.vertices]); np.savez(fn,P=P); bpy.data.objects.remove(o,do_unlink=True); [b.modifiers.remove(b.modifiers['col']) for b in(BODY,MAT)]; sc.frame_set(1); print('blanket',P.min(0),P.max(0),flush=True)
    P=np.load(fn)['P']; n=N('wool'); cc,cn=g['cloth'](n,(.155,.225,.245),.45); geo=n.n['Geo']; n.k(cc,n.b.inputs['Base Color']); n.k(n.bump(n.noise(420,3),.6,.0014,cn),n.b.inputs['Normal']); g['setp'](n.b,Roughness=.95,Sheen_Weight=.45,Sheen_Roughness=.5)
    o=mesh('blanket',P.tolist(),grid(nx,ny),n.m); q=o.modifiers.new('t','SOLIDIFY'); q.thickness=.007; q.offset=1; q=o.modifiers.new('s','SUBSURF'); q.levels=0; q.render_levels=2
    # the sheet turned down over its edge
    R=P.reshape(ny+1,nx+1,3)[:15]; T=[(p[0],p[1]-.012*(1 if j==0 else 0),p[2]+.0105+.003*NZ.noise(V((p[0]*9,p[1]*9,4)))) for j,r in enumerate(R) for p in r]; o=mesh('fold',T,grid(nx,14),SW); q=o.modifiers.new('t','SOLIDIFY'); q.thickness=.003; q.offset=1; q=o.modifiers.new('s','SUBSURF'); q.render_levels=2; q.levels=0
def pillow(SW):
    """a flat pillow under his cheek, pressed by the head"""
    nu,nv=46,34; c=V((0,-.70,BZ)); P=[];F=[]
    for tp in(1,0):
        for j in range(nv+1):
            for i in range(nu+1):
                a,b=2*i/nu-1,2*j/nv-1; e=max(0,1-abs(a)**3.2)*max(0,1-abs(b)**3.2); x=c.x+a*.30*(1-.06*abs(b)**2); y=c.y+b*.21*(1-.06*abs(a)**2); h_=.088*e**.42*(1-.30*math.exp(-(a/.45)**2-((b-.05)/.6)**2)); P.append(V((x,y,BZ+(h_+.004*NZ.noise(V((x*14,y*14,2))) if tp else .002))))
    k=(nu+1)*(nv+1); F=grid(nu,nv); F=F+[tuple(q+k for q in f[::-1]) for f in F]; fl=min(v.co.z for v in BODY.data.vertices if v.co.y<-.60); print('head low',round(fl,3)); 
    for p in P[:k]:
        h=TB.ray_cast(V((p.x,p.y,.5)),V((0,0,1)))
        if h[0] and p.y<-.44 and p.z>h[0].z-.004: p.z=h[0].z-.004
    o=mesh('pillow',P,F,SW); q=o.modifiers.new('s','SUBSURF'); q.levels=0; q.render_levels=2; return o
def things():
    w=wmat('cab',(.56,.50,.40),.45,.25); x,y=-.86,-.95; bx('cab',(x,y,FL+.33),(.42,.40,.62),w,.008); bx('cabt',(x,y,FL+.66),(.46,.44,.028),w,.008); bx('cabd',(x+.215,y,FL+.45),(.012,.34,.28),w,.005); [tubes([(x+a*.17,y+b*.16,FL),(x+a*.17,y+b*.16,FL+.06)],.011,steel) for a in(-1,1) for b in(-1,1)]
    cu=N('cup'); cu.b.inputs['Base Color'].default_value=(.66,.66,.62,1); cu.b.inputs['Roughness'].default_value=.2; c=(x+.06,y+.05,FL+.674); n=40; pr=[(0,.002),(.030,.002),(.034,.008),(.037,.085),(.035,.086),(.032,.010),(0,.008)]; mesh('cup',[(c[0]+math.cos(k/n*math.tau)*r_,c[1]+math.sin(k/n*math.tau)*r_,c[2]+z) for r_,z in pr for k in range(n)],[(i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k) for i in range(len(pr)-1) for k in range(n)],cu.m); rodmesh([(c[0]+.035,c[1],c[2]+.070),(c[0]+.060,c[1],c[2]+.062),(c[0]+.060,c[1],c[2]+.032),(c[0]+.034,c[1],c[2]+.022)],.0045,'ch',cu.m)
    # the drip
    global DRIP; _b=set(bpy.data.objects); sx,sy=.70,-1.28; tubes([(sx,sy,FL+.10),(sx,sy,FL+1.95)],.011,steel); [tubes([(sx,sy,FL+.13),(sx+.27*math.cos(a),sy+.27*math.sin(a),FL+.045)],.010,steel) for a in np.linspace(0,math.tau,6)[:5]]; tubes([(sx-.12,sy,FL+1.93),(sx+.12,sy,FL+1.93)],.006,steel)
    bg=N('bag'); bg.b.inputs['Base Color'].default_value=(.80,.84,.84,1); g['setp'](bg.b,Roughness=.15,Transmission_Weight=.75,Subsurface_Weight=.1); b=bx('bag',(sx-.11,sy,FL+1.76),(.11,.035,.19),bg.m,.016); DRIP=[o for o in bpy.data.objects if o not in _b]
    # a chair at the wall
    cx,cy=1.65,-1.75; wd=wmat('chw',(.20,.10,.050),.42,.35); bx('cs',(cx,cy,FL+.45),(.40,.40,.018),wd,.008); bx('cb',(cx+.19,cy,FL+.78),(.018,.38,.20),wd,.008); [tubes([(cx+a*.17,cy+b*.17,FL),(cx+a*.17,cy+b*.17,FL+.44)],.010,steel) for a in(-1,1) for b in(-1,1)]; [tubes([(cx+.18,cy+b*.17,FL+.44),(cx+.20,cy+b*.17,FL+.88)],.010,steel) for b in(-1,1)]
def bun():
    """her own hair, combed back to a knot; no cap and no mask here"""
    for o in bpy.data.objects:
        if o.name.startswith(('Ncap','Nmask','Nst')): hide(o)
    H=nur.H; X=H.X; r=np.random.RandomState(5); bv=H.bv; T=np.array([(f[0],f[a],f[a+1]) for f in H.body for a in range(1,len(f)-1)]); A=X[T]; c=A.mean(1); nn=np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]); ar=np.linalg.norm(nn,axis=1); nn/=ar[:,None]+1e-12; ax=np.abs(c[:,0]); z=c[:,2]
    line=np.interp(z,[-.12,-.05,-.035,0,.02,.045,.075],[1.635,1.650,1.690,1.700,1.725,1.752,1.766])+.004*np.sin(ax*160); ok=(c[:,1]>line)&~((ax>.0765)&(z>-.042)&(z<.006)&(c[:,1]<1.722)); q=np.where(ok)[0]; t=q[r.choice(len(q),30000,p=ar[q]/ar[q].sum())]; u=r.rand(len(t),2); u=np.where((u.sum(1)>1)[:,None],1-u,u); P=(A[t]*np.stack([1-u.sum(1),u[:,0],u[:,1]],1)[:,:,None]).sum(1); N1=nn[t]
    h_=bv.ray_cast(V((0,1.728,-.4)),V((0,0,1))); B=np.array(h_[0]); print('knot',B.round(3),flush=True); C0=np.array([0,1.715,-.010]); n=14; out=[]
    for p,q in zip(P,N1):
        a=p-C0; b=B-C0; la,lb=np.linalg.norm(a),np.linalg.norm(b); a/=la; b=b/lb; om=math.acos(max(-1,min(1,a@b))); lay=.003+.0075*r.rand(); Q_=[p-q*.0005]; jit=r.normal(0,.010,3)
        for i in range(1,n):
            u_=i/(n-1); d=(math.sin((1-u_)*om)*a+math.sin(u_*om)*b)/max(1e-5,math.sin(om)) if om>.02 else b; d=d+jit*math.sin(u_*3.14); d/=np.linalg.norm(d); h=bv.ray_cast(V((C0+d*.3).tolist()),V((-d).tolist())); k=(np.array(h[0]) if h[0] else C0+d*.1); Q_.append(k+d*lay*min(1,u_*4)*(1+.35*math.sin(u_*3.14)))
        out.append(np.array(Q_))
    K=B+np.array([0,.002,.004])
    for i in range(9000): # the knot: turns of hair one over another
        R_=r.uniform(.012,.030); a0=r.rand()*6.28; h_=r.normal(0,.010); w=r.uniform(1.2,2.6); s=np.linspace(0,1,n); an=a0+w*s; rr=R_+.003*np.sin(s*5+i); z_=.020*np.sqrt(np.clip(1-(rr/.036)**2,0,1))*(1 if i%2 else .8)+h_*.35; out.append(np.stack([K[0]+np.cos(an)*rr*1.05,K[1]+np.sin(an)*rr,K[2]-z_],1))
    hc=bpy.data.hair_curves.new('bun'); hc.add_curves([n]*len(out)); hc.attributes['position'].data.foreach_set('vector',np.concatenate(out).astype(np.float32).ravel()); hc.attributes.new('radius','FLOAT','POINT').data.foreach_set('value',np.tile(.000075*np.linspace(1,.6,n),len(out)).astype(np.float32)); mt=bpy.data.materials.new('hairn'); mt.use_nodes=True; b=mt.node_tree.nodes.new('ShaderNodeBsdfHairPrincipled'); b.parametrization='MELANIN'; b.inputs['Melanin'].default_value=.62; b.inputs['Melanin Redness'].default_value=.45; b.inputs['Roughness'].default_value=.30; b.inputs['Random Color'].default_value=.35; mt.node_tree.links.new(b.outputs[0],next(q for q in mt.node_tree.nodes if q.type=='OUTPUT_MATERIAL').inputs[0]); hc.materials.append(mt); o=bpy.data.objects.new('bun',hc); col.objects.link(o); o.parent=nur.hair.ob; nur.parts.append(o); return o
# ---------- outside ----------
def field(detail=1):
    """ripe wheat to the horizon, a line of poles, a shelter belt; the plain is lower than the sill"""
    GZ_=-.55; sky=sc.world.node_tree; bgn=next(n for n in sky.nodes if n.type=='BACKGROUND'); [sky.links.remove(l) for l in list(bgn.inputs[0].links)]; tc=sky.nodes.new('ShaderNodeTexCoord'); sp=sky.nodes.new('ShaderNodeSeparateXYZ'); rp=sky.nodes.new('ShaderNodeValToRGB'); sky.links.new(tc.outputs['Generated'],sp.inputs[0]); sky.links.new(sp.outputs[2],rp.inputs[0]); e=rp.color_ramp.elements; e[0].position=0; e[0].color=(.93,.76,.55,1); e[1].position=.55; e[1].color=(.20,.36,.62,1); q=e.new(.10); q.color=(.72,.74,.72,1); q=e.new(.25); q.color=(.40,.55,.72,1)
    cn=sky.nodes.new('ShaderNodeTexNoise'); mp=sky.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,5); sky.links.new(tc.outputs['Generated'],mp.inputs[0]); sky.links.new(mp.outputs[0],cn.inputs['Vector']); cn.inputs['Scale'].default_value=2.6; cn.inputs['Detail'].default_value=9; cr=sky.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.52; cr.color_ramp.elements[1].position=.74; sky.links.new(cn.outputs[0],cr.inputs[0]); mx=sky.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; sky.links.new(cr.outputs[0],mx.inputs[0]); sky.links.new(rp.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(.95,.86,.76,1); sky.links.new(mx.outputs[2],bgn.inputs[0]); bgn.inputs[1].default_value=1.5
    n=N('soil'); n.k(n.mixc((.62,.44,.17),(.48,.32,.115),n.ramp(n.noise(.35,8,.7),[(.3,0),(.7,1)])),n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value=1; P=[(-3-900*(i/80)**3,(2*j/40-1)*(14+900*(i/80)**2.6),GZ_+(.62 if i>50 else .62*sm(6,50,i))+.0*j) for i in range(81) for j in range(41)]; mesh('plain',[P[i*41+j] for i in range(81) for j in range(41)],[(i*41+j,i*41+j+1,(i+1)*41+j+1,(i+1)*41+j) for i in range(80) for j in range(40)],n.m)
    # one tuft of wheat: stalks with heavy ears, bent a little to one side
    rr=random.Random(4); st=N('straw'); vc=st.add('ShaderNodeObjectInfo'); st.k(st.mixc((.78,.57,.25),(.60,.41,.155),vc.outputs['Random']),st.b.inputs['Base Color']); g['setp'](st.b,Roughness=.62,Subsurface_Weight=.0); tl=st.add('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value=(.80,.58,.24,1); mxs=st.add('ShaderNodeMixShader'); mxs.inputs[0].default_value=.30; out=next(q for q in st.n if q.type=='OUTPUT_MATERIAL'); st.k(st.b.outputs[0],mxs.inputs[1]); st.k(tl.outputs[0],mxs.inputs[2]); st.k(mxs.outputs[0],out.inputs[0]); TU=[]
    for t in range(5):
        VV=[];FF=[]
        def tube(P,r,k=4):
            b=len(VV)
            for i,p in enumerate(P):
                for a in range(k): an=a/k*math.tau+i*.4; VV.append((p[0]+math.cos(an)*r[i],p[1]+math.sin(an)*r[i],p[2]))
            for i in range(len(P)-1):
                for a in range(k): FF.append((b+i*k+a,b+i*k+(a+1)%k,b+(i+1)*k+(a+1)%k,b+(i+1)*k+a))
        for s in range(26):
            x,y=rr.gauss(0,.10),rr.gauss(0,.10); an=rr.gauss(1.2,.9); hh=rr.uniform(.78,.98); lx,ly=math.cos(an)*rr.uniform(.03,.10),math.sin(an)*rr.uniform(.03,.10); Q_=[V((x+lx*u*u,y+ly*u*u,hh*u)) for u in(0,.35,.7,1)]; tube(Q_,[.0022,.0020,.0017,.0014],3); d=V((lx*3.2,ly*3.2,.06)).normalized(); top_=Q_[-1]; L_=rr.uniform(.065,.09); tube([top_+d*L_*u for u in(0,.12,.35,.6,.85,1)],[.0018,.0055,.0075,.0072,.005,.001],5)
            for a in range(9): b0=top_+d*L_*(.2+.09*a); dd=(d+V((rr.gauss(0,.28),rr.gauss(0,.28),.35))).normalized(); tube([b0,b0+dd*.07],[.0006,.0002],3)
            if rr.random()<.6: z=rr.uniform(.25,.6); p=V((x,y,hh*z)); a=rr.uniform(0,6.28); q1=p+V((math.cos(a)*.09,math.sin(a)*.09,.06)); q2=q1+V((math.cos(a)*.08,math.sin(a)*.08,-.07)); w=V((-math.sin(a),math.cos(a),0))*.004; b=len(VV); VV.extend([tuple(p-w),tuple(p+w),tuple(q1+w),tuple(q1-w),tuple(q2)]); FF.extend([(b,b+1,b+2,b+3),(b+3,b+2,b+4)])
        TU.append(mesh('tuft%d'%t,VV,FF,st.m)); TU[-1].location=(0,0,-60)
    cl=bpy.data.collections.new('tufts'); [cl.objects.link(o) for o in TU]; [col.objects.unlink(o) for o in TU]
    # laid out by distance: thick near the window, thinner and larger far away
    P=[];S=[];r=np.random.default_rng(7); near=int(52000*detail)
    d=4.2+190*r.random(near)**2.35; a=(r.random(near)*2-1)*math.radians(64); X=-d*np.cos(a)+0; Y=d*np.sin(a); z=GZ_+.62*np.array([sm(6,50,80*((q)/900)**(1/3)) for q in d]); me=bpy.data.meshes.new('pts'); me.vertices.add(near); me.vertices.foreach_set('co',np.stack([X-1.0,Y,z],1).astype(np.float32).ravel()); me.attributes.new('sc','FLOAT','POINT').data.foreach_set('value',(1+np.clip(d-14,0,200)/42*.55*(r.random(near)*.4+.8)*1.).clip(1,2.4).astype(np.float32)); me.attributes.new('ro','FLOAT','POINT').data.foreach_set('value',(r.normal(0,.55,near)).astype(np.float32)); o=bpy.data.objects.new('wheat',me); col.objects.link(o)
    ng=bpy.data.node_groups.new('sow','GeometryNodeTree'); ng.interface.new_socket('G',in_out='INPUT',socket_type='NodeSocketGeometry'); ng.interface.new_socket('G',in_out='OUTPUT',socket_type='NodeSocketGeometry'); A=ng.nodes.new; i_=A('NodeGroupInput'); o_=A('NodeGroupOutput'); ip=A('GeometryNodeInstanceOnPoints'); ci=A('GeometryNodeCollectionInfo'); ci.inputs[0].default_value=cl; ci.inputs['Separate Children'].default_value=True; ci.inputs['Reset Children'].default_value=True; sa=A('GeometryNodeInputNamedAttribute'); sa.data_type='FLOAT'; sa.inputs[0].default_value='sc'; ra=A('GeometryNodeInputNamedAttribute'); ra.data_type='FLOAT'; ra.inputs[0].default_value='ro'; cx=A('ShaderNodeCombineXYZ'); L=ng.links.new; ip.inputs['Pick Instance'].default_value=True; L(i_.outputs[0],ip.inputs['Points']); L(ci.outputs[0],ip.inputs['Instance']); L(ra.outputs[0],cx.inputs[2]); L(cx.outputs[0],ip.inputs['Rotation']); L(sa.outputs[0],ip.inputs['Scale']); L(ip.outputs[0],o_.inputs[0]); q=o.modifiers.new('sow','NODES'); q.node_group=ng
    # poles with wires, the belt of trees at the end of the field
    con=wmat('con',(.42,.41,.38),.9,.3); wr=N('wire'); wr.b.inputs['Base Color'].default_value=(.02,.02,.02,1); pts=[]
    for i in range(7):
        y=-70+i*27; x=-46-2*math.sin(i*1.3)-i*1.5; z=GZ_+.45; tubes([(x,y,z),(x,y,z+8)],[.13,.08],con); bx('arm',(x,y,z+7.5),(.10,1.7,.09),con,.01,(0,0,math.radians(82))); pts.append(V((x,y,z+7.62)))
    for i in range(6):
        for s in(-.75,0,.75): p,q=pts[i]+V((s,0,0)),pts[i+1]+V((s,0,0)); rodmesh([p.lerp(q,t/10)+V((0,0,-.75*4*(t/10)*(1-t/10))) for t in range(11)],.012,'wire',wr.m,4)
    lf=N('belt'); lf.k(lf.mixc((.055,.075,.028),(.105,.105,.040),lf.ramp(lf.noise(.6,6),[(.3,0),(.7,1)])),lf.b.inputs['Base Color']); lf.b.inputs['Roughness'].default_value=1; rr=random.Random(9)
    for i in range(110):
        y=-190+i*3.6+rr.uniform(-1,1); x=-205+rr.uniform(-6,6)+y*.06; h_=rr.uniform(5,10)*(1 if rr.random()>.12 else .45); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=4,radius=1)
        for v in bm.verts: k=.72+.45*NZ.noise(v.co*2.1+V((i,0,0)))+.30*NZ.noise(v.co*5.5+V((i,3,0))); v.co=V((v.co.x*2.7*k,v.co.y*2.7*k,v.co.z*h_*.42*k))
        me=bpy.data.meshes.new('tr'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('tr',me); col.objects.link(o); o.location=(x,y,GZ_+.6+h_*.50); me.materials.append(lf.m); [setattr(p,'use_smooth',True) for p in me.polygons]
def daylight():
    s=bpy.data.lights.new('sun','SUN'); s.energy=4.2; s.angle=math.radians(1.1); s.color=(1,.84,.62); o=bpy.data.objects.new('sun',s); col.objects.link(o); o.rotation_euler=(V((.86,.30,-.46))).to_track_quat('-Z','Y').to_euler()
    a=g['light']('AREA',(WX-.34,0,FL+1.57),70,1.0,(.80,.90,1),(1,0,.9)); a.data.shape='RECTANGLE'; a.data.size=2.6; a.data.size_y=1.42; a.visible_camera=False; a.visible_glossy=False
    b=g['light']('AREA',(.4,.3,CH-.05),14,2.6,(1,.93,.84),(.4,.3,0)); b.visible_camera=False
# ---------- the telephone with the find ----------
def phone():
    o=bx('phone',(0,0,0),(.074,.0085,.158),plain('phb',(.012,.012,.014),.28),.006); s=quad('scr',[(-.0345,-.0045,-.0765),(.0345,-.0045,-.0765),(.0345,-.0045,.0765),(-.0345,-.0045,.0765)],picture('screen',FILM+'/op/phone.png',em=2.2,rough=.08)); s.parent=o; return o
def ward_init(near=False):
    global PH; sew_init(); hide(TH); hide(GZ.o); room(); SW=bed(); drape(SW); pillow(SW); things(); bun(); field(float(os.environ.get('WHEAT','1'))); daylight(); PH=phone(); slim(); WD.set(0,1.2); [stitchset(j,True) for j in range(len(ST_U))]; BL.a[:]=0; BL.push(); plaster(True); [hide(o) for o in alltools()]; [q.hide_set(False) for q in[]]
    doc.pose(dict(at=(1.9,60),yaw=0)); [hide(q) for q in doc.parts+doc.extra]
    for o in list(bpy.data.objects):
        if o.name.startswith('iv'): hide(o)
def nshow(on):
    nur.show(on); [hide(o) for o in nur.parts if o.name.startswith(('Ncap','Nmask','Nst'))]; L=[o for o,_ in nur.H.eyes]+[nur.hair.ob]; [hide(o,not on) for o in L+[c for p in L for c in p.children_recursive]]
def low(side,at,yaw):
    '''the free arm hangs by the side, bent a little in the elbow'''
    s=-1 if side=='R' else 1; c,n_=math.cos(yaw),math.sin(yaw); w=lambda x,y,z: V((at[0]+c*x-n_*y,at[1]+n_*x+c*y,FL+z)); d=lambda x,y,z: V((c*x-n_*y,n_*x+c*y,z))
    return dict(T=w(s*.275,-.10,.80),rot=frame(d(s*.03,-.22,-1),d(-s*1.,-.15,0),side),off=(0,0,0),g=dict(curl=[[20,26,14],[25,30,16],[30,34,18],[34,36,20]],spread=[1,0,-1,-3],thumb=[[16,0,-4],[14,0,0],[14,0,0]]),pole=tuple(d(s*.35,1,-.1)))
def slim():
    '''the body and the hands of the film are a man's: hers is narrower, the neck of the shirt closer, the hands smoother and thinner in the forearm'''
    ua=nur.rest['UpperArm.L'].to_translation(); nc=np.array([0,.022,0])
    for o in nur.parts:
        n0=o.name.split('.')[0]
        if o.type!='MESH' or n0 not in('hero_caftan','Nband','Nneck'): continue
        P=np.array([v.co for v in o.data.vertices]); x=np.abs(P[:,0]); S_=lambda a,b,q:(lambda t:t*t*(3-2*t))(np.clip((q-a)/(b-a),0,1))
        if n0=='hero_caftan':
            k=S_(.13,.24,x)*(1-.35*S_(.45,.6,x))*(P[:,2]>1.2); Q_=P.copy(); Q_[:,1]=ua.y+(P[:,1]-ua.y)*.76; Q_[:,2]=ua.z+(P[:,2]-ua.z)*.76; P=P+(Q_-P)*k[:,None]; b=(1-S_(.12,.22,x))*S_(1.0,1.15,P[:,2]); P[:,1]+=(ua.y-P[:,1])*.12*b
        k=(S_(1.34,1.49,P[:,2])*(1-S_(.09,.24,x)) if n0=='hero_caftan' else 1)*np.full(len(P),.08 if n0!='Nneck' else .05); P[:,:2]+=(nc[:2]-P[:,:2])*k[:,None]; setco(o,P)
    for o in nur.extra: # fingers and palm of a woman: thinner round their own bones
        if not o.name.startswith('glove'): continue
        P=np.array([v.co for v in o.data.vertices]); H4=np.c_[P,np.ones(len(P))]; A=np.zeros_like(P); ws=np.zeros(len(P)); vg={q.index:q.name for q in o.vertex_groups}; Wt={}
        for v in o.data.vertices:
            for q in v.groups: Wt.setdefault(vg[q.group],[]).append((v.index,q.weight))
        for n,L in Wt.items():
            if n not in nur.rest: continue
            i=np.array([a for a,_ in L]); w=np.array([b for _,b in L]); R0=np.array(nur.rest[n]); k=.87 if n[:5] in('index','middl','ring_','pinky','thumb') else .93; F=(R0@np.diag([k,1,k,1])@np.linalg.inv(R0))[:3]; A[i]+=(H4[i]@F.T)*w[:,None]; ws[i]+=w
        ok=ws>1e-4; P[ok]=A[ok]/ws[ok,None]; setco(o,P)
    for o in [q for q in nur.extra if q.name.startswith('knit')]: nur.extra.remove(o); nur.parts.remove(o); bpy.data.objects.remove(o)
    for o in nur.extra:
        if not o.name.startswith('glove'): continue
        P=np.array([v.co for v in o.data.vertices]); x=np.abs(P[:,0]); w=nur.rest['Fist.L'].to_translation(); k=1-np.clip((x-.60)/.10,0,1); c=P.copy(); c[:,1]=w.y; c[:,2]=w.z; setco(o,P+(c-P)*(.05+.09*k)[:,None])
        q=o.vertex_groups.new(name='sm'); [q.add([int(i)],float(.25+.75*k[i]),'REPLACE') for i in range(len(P))]; m_=o.modifiers.new('sm','SMOOTH'); m_.factor=.5; m_.iterations=30; m_.vertex_group='sm'; o.modifiers.move(len(o.modifiers)-1,0)
SGN=float(os.environ.get('SGN','1'))
GR=None; CLK=0.
def grasp():
    """the hand closes on the telephone: the back lies on the palm, every joint bends until the finger touches, the thumb holds the front edge. Worked out once, in the axes of the telephone"""
    global GR
    if GR: return GR
    o=next(o for o in nur.extra if o.name.startswith('gloveL')); vg={q.index:q.name for q in o.vertex_groups}; P=np.array([v.co for v in o.data.vertices]); dom=[max(((q.weight,vg[q.group]) for q in v.groups if vg[q.group] in nur.rest),default=(0,''))[1] for v in o.data.vertices]; dom=np.array(dom); H4=np.c_[P,np.ones(len(P))]
    B={n:(H4[dom==n]@np.array(nur.rest[n].inverted()).T)[:,:3] for n in set(dom) if n}; hx,hy,hz=.037,.0045,.079; side,front,up_=V((1,0,0)),V((0,-1,0)),V((0,0,1))
    al=math.radians(float(os.environ.get('AL','12'))); be=math.radians(float(os.environ.get('BE','44'))); fd=(-side*math.sin(be)+up_*math.cos(be))*math.cos(al)+front*math.sin(al); R=np.array(frame(fd,front*math.cos(al)+side*math.sin(al),'L').to_3x3()); sc_=nur.scale
    def sd(p): q=np.abs(p)-np.array([hx,hy,hz]); return np.linalg.norm(np.maximum(q,0),axis=1)+np.minimum(q.max(1),0)
    def world(g_,names,T):
        W={'Fist.L':M()}; nur.basis={}; nur.fingers(None,'L',g_,W); return {n:(B[n]@np.array(W[n])[:3,:3].T+np.array(W[n])[:3,3])*sc_@R.T+T for n in names if n in B}
    g_=copy.deepcopy(G['open']); g_['spread']=[-1,-1,1,3]; g_['curl']=[[0,0,0] for _ in range(4)]; g_['thumb']=[[0,0,-40],[0,0,0],[0,0,0]]
    c=np.array([0,float(os.environ.get('CY','.113'))*sc_,0]); T=-(R@c); T[2]-=.030; T[1]=.16; pw=['Fist.L']
    while min(sd(p).min() for p in world(g_,pw+['%s_01_l'%f for f in FN],T).values())>.0004: T=T-np.array([0,.0004,0])
    for i,f in enumerate(FN):
        for j in range(3):
            lim=(60,34,26)[j]; nm=['%s_0%d_l'%(f,q) for q in range(j+1,4)]; a=-12 if j==0 else 0
            while a<lim:
                g_['curl'][i][j]=a+1.5
                if min(sd(p).min() for p in world(g_,nm,T).values())<.0003: g_['curl'][i][j]=a; break
                a+=1.5
        print('grasp',f,g_['curl'][i],[round(float(sd(p).min())*1000,1) for p in world(g_,['%s_0%d_l'%(f,q) for q in(1,2,3)],T).values()],flush=True)
    rn=np.random.RandomState(3); best=1e9; bt=[[20,-20,-44],[50,0,0],[36,0,0]]; goal=(np.array([hx-.016,-hy-.0004,-.055]),np.array([hx-.005,-hy,.03])); st=7; nm=['thumb_01_l','thumb_02_l','thumb_03_l']
    for n in range(1400):
        t=[[a+rn.randn()*st for a in q] for q in bt]; t[0]=[np.clip(t[0][0],-25,60),np.clip(t[0][1],-45,45),np.clip(t[0][2],-70,20)]; t[1]=[np.clip(t[1][0],-5,55),0,0]; t[2]=[np.clip(t[2][0],-8,60),0,0]; g_['thumb']=[[float(a) for a in q] for q in t]; w=world(g_,nm,T); tip=w['thumb_03_l']; pen=sum(np.maximum(0,.0002-sd(p)).max() for p in w.values()); e=np.linalg.norm(tip-np.clip(tip,*goal),axis=1).min()+pen*14+.00002*(abs(t[1][0]-15)+abs(t[2][0]-20))
        if e<best: best=e; bt=t; bp=pen
        st=max(1.5,st*.997)
    g_['thumb']=[[float(a) for a in q] for q in bt]; print('grasp thumb',[[round(a) for a in q] for q in g_['thumb']],'err mm',round(best*1000,1),'in',round(bp*1000,1),flush=True); GR=dict(R=M(R.tolist()).to_3x3(),T=V(T.tolist()),g=g_); return GR
def nurse(T,lookat,at=(.88,-.72),yaw=-1.62,lean=.12,neck=(.30,0,0)):
    """she holds the telephone in the left hand before his eyes; the right one rests on the rail of the bed"""
    T=V(T)+V(hand(11,CLK,.0035)); f=(V(lookat)-T).normalized(); up_=V((0,0,1))-f*f.z; up_.normalize(); PH.matrix_world=M.Translation(T)@M((f.cross(up_)*-1,-f,up_)).transposed().to_4x4(); side=PH.matrix_world.to_3x3()@V((1,0,0)); T=V(T)
    gr=grasp(); Rl=PH.matrix_world.to_3x3()@gr['R']
    l=dict(T=T+PH.matrix_world.to_3x3()@gr['T'],rot=Rl,off=(0,0,0),g=gr['g'],pole=(.25,-.55,-1)); RR=low('R',at,yaw); pd=dict(at=at,yaw=yaw,z=FL,lean=lean+.012*math.sin(CLK*1.65),neck=(neck[0]+.012*math.sin(CLK*.9),neck[1]+.012*math.sin(CLK*.61),neck[2]),L=l,R=RR); nur.pose(pd)
    # the free hand goes on along the line of its forearm, a little bent in, the palm to the thigh
    q=lambda n: nur.W[n].to_translation(); fa=(q('Fist.R')-q('LowerArm.R')).normalized(); RR['rot']=frame(fa+V((-.10,0,0)),V((math.cos(yaw)-.35*math.sin(yaw),math.sin(yaw)+.35*math.cos(yaw),0)),'R'); RR['T']=q('Fist.R'); nur.pose(pd); Rh=nur.W['Fist.L'].to_quaternion().to_matrix(); Rp=Rh@gr['R'].to_3x3().transposed(); PH.matrix_world=M.Translation(nur.W['Fist.L'].to_translation()-Rp@gr['T'])@Rp.to_4x4()
EYE_=V((.10,-.615,1.05))
def ep1_at(t):
    m_=max(0,sum(a*math.exp(-((t-c)/.10)**2) for c,a in((.15,.7),(.42,.9),(.80,.8),(1.30,.7),(1.62,.8),(1.95,.7),(2.25,.9),(2.55,.7),(2.85,.8)))); nur.sayE=dict(open=.14*m_,part=.10*m_); k=t/7; VIS and VIS.set(.05,0,shutL=.35,shutR=.36,part=.05); nurse(V((.50,-.60,1.38)),EYE_); ho=hand(3,t,.002); shoot((lerp(1.72,1.50,k)+ho[0],lerp(1.95,1.62,k)+ho[1],FL+lerp(1.72,1.58,k)+ho[2]),(-.30,-.28,FL+1.06),60,(.1,-.4,1.1),stop=5.6)

def lid(t,b=.35): return min(1,max(b,max(max(0,1-abs(t-c)/.10) for c in(1.4,4.6,6.9))))
def ep2_at(t):
    """what he sees: the screen, the hand, and she behind it, out of focus"""
    nur.sayE={}; k=t/7.4; T=V((.50,-.60,1.38)); nurse(T,EYE_); ho=hand(4,t,.0012); e=EYE_.lerp(T,.10); shoot((e.x+ho[0],e.y+ho[1],e.z+ho[2]),tuple(T+V((0,0,-.004))),lerp(50,46,k),tuple(T),roll=.05,stop=3.2)
# ---------- the dressing: a wide plaster with a pad; the doctor takes it off, under it the seam in iodine ----------
class Plaster:
    HU,HW=.050,.041; NU,NV=56,48; r=.0065
    def __init__(s):
        mk=lambda nm: N(nm); a=mk('plT'); vc=a.add('ShaderNodeVertexColor',layer_name='p'); se=a.add('ShaderNodeSeparateColor'); a.k(vc.outputs[0],se.inputs[0]); wv=a.noise(900,3,.7); c=a.mixc((.70,.665,.60),(.80,.775,.72),wv); c=a.mixc(c,(.62,.47,.28),a.ramp(se.outputs[1],[(.55,0),(1,.50)])); a.k(c,a.b.inputs['Base Color']); g['setp'](a.b,Roughness=.85,Subsurface_Weight=.12,Subsurface_Scale=.002); a.k(a.bump(wv,.45,.0004),a.b.inputs['Normal'])
        b=mk('plU'); vc=b.add('ShaderNodeVertexColor',layer_name='p'); se=b.add('ShaderNodeSeparateColor'); b.k(vc.outputs[0],se.inputs[0]); c=b.mixc((.66,.60,.52),(.80,.79,.75),b.ramp(se.outputs[0],[(.45,0),(.55,1)])); c=b.mixc(c,(.50,.25,.055),b.ramp(se.outputs[1],[(.18,0),(.85,.85)])); c=b.mixc(c,(.17,.022,.012),se.outputs[2]); b.k(c,b.b.inputs['Base Color']); g['setp'](b.b,Roughness=.7); b.k(b.bump(b.noise(700,4,.6),.5,.0005),b.b.inputs['Normal'])
        s.G=[]; P=[]; C=[]
        for j in range(s.NV+1):
            for i in range(s.NU+1):
                v=lerp(-s.HW,s.HW,j/s.NV); rr=.010; e=s.HW-abs(v); hu=s.HU-(rr-math.sqrt(max(0,rr*rr-(rr-e)**2)) if e<rr else 0); u=lerp(-hu,hu,i/s.NU); s.G.append((u,v)); P.append((0,0,0))
                pad=1-sm(.90,1.02,max(abs(u)/.037,abs(v)/.024)); io=math.exp(-((u/.034)**2+(v/.013)**2)**1.6)*(.8+.5*NZ.noise(V((u*90,v*90,3)))); bl=0.
                for q in ST_U: bl=max(bl,.9*math.exp(-(((u-q*WD.L)/.0016)**2+((abs(v)-.0045)/.0020)**2)))
                bl=max(bl,.75*math.exp(-(v/.0013)**2)*(abs(u)<WD.L)*max(0,min(1,.35+1.6*NZ.noise(V((u*230,1,1)))))); C.append((pad,max(0,min(1,io)),bl,1))
        s.o=mesh('plaster',P,grid(s.NU,s.NV),a.m); s.o.data.materials.append(b.m); s.o.data.color_attributes.new('p','FLOAT_COLOR','POINT'); s.o.data.color_attributes['p'].data.foreach_set('color',np.array(C,np.float32).ravel()); so=s.o.modifiers.new('so','SOLIDIFY'); so.thickness=.0007; so.offset=-1; so.material_offset=1; s.o.modifiers.new('s','SUBSURF').render_levels=1
        s.b0=np.array([WD.ux*u+WD.vx*v+V((WC.x,WC.y,0)) for u,v in s.G]); pd=np.array([c[0] for c in C]); s.h=np.array([stop_(p[0],p[1])+.0024+.0060*k+.0009*NZ.noise(V((p[0]*60,p[1]*60,1))) for p,k in zip(s.b0,pd)]); s.b0[:,2]=s.h; s.base=lambda u,v:(lambda p:V((p.x,p.y,stop_(p.x,p.y)+.0024)))(WD.ux*u+WD.vx*v+V((WC.x,WC.y,0)))
        # iodine: a thin film that colours what is under it, painted from the wound outwards, uneven at the edge
        n=N('iod'); vc=n.add('ShaderNodeVertexColor',layer_name='p'); se=n.add('ShaderNodeSeparateColor'); n.k(vc.outputs[0],se.inputs[0]); tr=n.add('ShaderNodeBsdfTransparent'); n.k(n.mixc((1,1,1),(.82,.58,.31),se.outputs[0]),tr.inputs['Color']); n.k(tr.outputs[0],next(q for q in n.n if q.type=='OUTPUT_MATERIAL').inputs[0])
        T=[bvh(o) for o in [BODY,INK[0]]+list(WD.o)]; nu,nv=110,84; P=[];C=[]
        for j in range(nv+1):
            for i in range(nu+1):
                u,v=lerp(-.062,.062,i/nu),lerp(-.044,.044,j/nv); p=WD.ux*u+WD.vx*v+V((WC.x,WC.y,0)); z=max([q[0].z for q in(b_.ray_cast(V((p.x,p.y,2)),V((0,0,-1))) for b_ in T) if q[0] is not None]+[.9]); P.append((p.x,p.y,max(z,stop_(p.x,p.y)+.0014)+.0005))
                d=math.hypot(u/.047,v/.026)+.16*NZ.noise(V((u*45,v*45,7)))+.07*NZ.noise(V((u*150,v*60,2))); k=1-sm(.72,1.02,d); st=.70+.30*NZ.noise(V((u*24,v*210,5)))+.22*NZ.noise(V((u*60,v*60,9))); C.append((max(0,min(1,k*st+.22*math.exp(-(v/.006)**2)*k)),0,0,1))
        s.iod=mesh('iodine',P,grid(nu,nv),n.m); s.iod.data.color_attributes.new('p','FLOAT_COLOR','POINT'); s.iod.data.color_attributes['p'].data.foreach_set('color',np.array(C,np.float32).ravel()); s.iod.visible_shadow=False
    def path(s,l,th):
        """along the lifted part, l from the front: back over itself in a small bend, then almost straight. Returns the way along +v and up"""
        a=min(th,l/s.r); x,z=-0+s.r*math.sin(a),s.r*(1-math.cos(a)); q=max(0,l-th*s.r); return x+q*math.cos(th),z+q*math.sin(th)
    def put(s,f,th,off=V((0,0,0))):
        """f: how much is off, 0..1 of the way from the side of the feet; th: the bend"""
        P=s.b0.copy(); F=lerp(s.HW,-s.HW,min(1,f)); s.F=F
        if f>0:
            for i,(u,v) in enumerate(s.G):
                Fu=F-.10*(u-.02)*sm(0,.15,f)*(1-sm(.85,1,f)); l=v-Fu
                if l>0: b=s.base(u,Fu); x,z=s.path(l,th); p=b+WD.vx*x+V((0,0,z)); P[i]=(p.x,p.y,p.z)
        s.P=P+np.array(off); setco(s.o,s.P)
    def grip(s,f,th,u,back,off=V((0,0,0))):
        F=lerp(s.HW,-s.HW,min(1,f)); F=F-.10*(u-.02)*sm(0,.15,f)*(1-sm(.85,1,f)); x,z=s.path(max(0,s.HW-back-F),th); return s.base(u,F)+WD.vx*x+V((0,0,z))+off, (WD.vx*math.cos(th)+V((0,0,math.sin(th)))), (WD.vx*math.sin(th)-V((0,0,math.cos(th))))
PL=None
def plaster(on):
    global PL
    if PL is None: PL=Plaster(); PL.put(0,0)
    hide(PL.o,not on)
def ep3_at(t):
    """the back: the doctor takes the plaster off, under it the stag with the seam across its antler"""
    PH.hide_render=True; [hide(c) for c in PH.children]; nur.pose(dict(at=(1.9,60),yaw=0)); nshow(False); doc.show(t<5.6); hide(PL.o,t>5.6)
    k=sm(0,7.4,t); f=.16+.84*sm(.55,3.7,t); th=math.radians(lerp(75,122,sm(.3,1.4,t))-28*sm(3.6,4.4,t)); off=V(key(t,[(0,(0,0,0)),(3.55,(0,0,0)),(4.1,(.02,-.03,.045)),(5.6,(.42,-.30,.20))])); PL.put(f,th,off); b=(.5-.5*math.cos(t*1.55))*.011
    T,d_,m_=PL.grip(f,th,.030,.011,off); T=T+V((0,0,(T.z-.90)*b)); L=doc.local('L',G['pinch']); pal=V((1,0,0)); ax=(V((0,1,0))*.78+pal*.62).normalized(); a=(-d_*.80-WD.ux*.62).normalized(); l=handfor(doc,'L',G['pinch'],ax,L['thumb']-L['index'],(L['thumb']+L['index'])*.5,T,a,m_); l['pole']=(.6,-.8,-.6)
    rk=sm(3.7,4.7,t); q=(lerp(.190,.42,rk),lerp(-.135,.02,rk)); rr=restat(doc,'R',V((q[0],q[1],top(min(q[0],.2),q[1])+.0100+.10*rk)),(-.80,-.25,-.42),(-.1,.05,-1)); rr['pole']=(.6,.8,-.5)
    doc.pose(dict(at=(.55,-.30),yaw=-math.radians(88),z=FL-.06,lean=.42-.10*rk,neck=(.60,-.05,0),R=rr,L=l))
    ho=hand(5,t,.0012); shoot((lerp(-.30,-.08,k)+ho[0],lerp(.36,.13,k)+ho[1],lerp(1.86,1.68,k)+ho[2]),(lerp(.02,.06,k),lerp(-.23,-.275,k),1.15),lerp(42,36,k),(.075,-.275,1.17),stop=4)
def ep4_at(t):
    """his face on the pillow; then she, who did not understand"""
    sc.view_settings.exposure=.35+.60*(t<2.3); m_=math.exp(-((t-2.56)/.11)**2)+.8*math.exp(-((t-2.78)/.10)**2); nur.sayE=dict(open=.10*m_,part=.10*m_+.03,round=.45*math.exp(-((t-2.80)/.12)**2),worry=.45+.25*sm(2.3,3.0,t)); s_=say4(t); VIS and VIS.set(.05,-.05,open=.17*s_,part=.10*s_+.04,round=.2*s_*max(0,math.sin(t*9)),shutL=lid(t,.42),shutR=lid(t,.43),worry=.2); ho=hand(6,t,.0012)
    nurse(V((.54,-.24,1.30)),V((.9,-.5,1.7)),at=(.86,-.34),yaw=-1.95,lean=.08,neck=(.30,.10,0))
    if t<2.3: k=t/2.3; shoot((lerp(.64,.60,k)+ho[0],-.90+ho[1],1.09+ho[2]),(.04,-.70,1.02),lerp(38,35,k),(.12,-.70,1.02),stop=3.2)
    else: k=(t-2.3)/3.9; shoot((-.42+ho[0],-.95+ho[1],1.30+ho[2]),(.80,-.34,FL+lerp(1.56,1.55,k)),lerp(34,31,k),(.80,-.34,FL+1.5),stop=3.2)
def say4(t): return max(0,sum(a*math.exp(-((t-c)/w)**2) for c,w,a in((.12,.09,.7),(.40,.10,.8),(.72,.10,.7),(1.08,.13,.9))))
def ep6_at(t):
    """through the glass, on to the field"""
    k=sm(0,10.5,t); ho=hand(7,t,.0014); nshow(False); [hide(o) for o in DRIP]; shoot((lerp(.9,-1.70,k)+ho[0],lerp(.5,.0,k)+ho[1],FL+lerp(1.55,1.60,k)+ho[2]),(-12,0,FL+lerp(1.0,.95,k)),52,(-30,0,1),stop=11)
AT=dict(ep1=ep1_at,ep2=ep2_at,ep3=ep3_at,ep4=ep4_at,ep6=ep6_at)
for a_,d_ in(('ep1',7.),('ep2',7.4),('ep3',7.4),('ep4',6.2),('ep6',10.5)): SHOTS[a_]=dict(d=d_,init=ward_init,at=AT[a_])
SHOTS['epx']=dict(d=1,init=ward_init,at=lambda t: AT['ep%d'%(int(round(t*24))//1000)]((int(round(t*24))%1000)/24))   # 1060 = frame 60 of ep1: many shots in one run
def ep7_at(t): nurse(V((.5,-.74,1.2)),EYE_); nshow(False); hide(PH); q=int(round(t*24)); shoot(*{0:((0,-.3,3.0),(0,-.301,0),50),1:((2.0,-.6,1.5),(0,-.5,1),40),2:((-2.0,-.6,1.5),(0,-.5,1),40)}[q],stop=16)
AT['ep7']=ep7_at

def ep8_at(t):
    q=int(round(t*24)); nurse(V((.50,-.60,1.38)),EYE_); nshow(True); PH.hide_render=False
    if q==0: print('swing',round(math.degrees(nur.W['LowerArm.L'].col[1].to_3d().angle(nur.W['Fist.L'].col[1].to_3d()))),flush=True); 0 and print('CAF',nur.caftan.hide_render,[ (o.name,o.hide_render,len(o.data.vertices),[round(max(abs(v.co.x) for v in o.data.vertices),2)] if len(o.data.vertices) else 0) for o in nur.parts if o.type=='MESH'],flush=True)
    p=[((.05,-.60,1.12),(.50,-.60,1.25),40),((.45,.0,1.45),(.55,-.62,1.23),40),((.30,-1.15,1.40),(.54,-.62,1.23),40),((-.7,-.35,1.55),(.75,-.68,1.25),50)][q]; shoot(*p,stop=16)
AT['ep8']=ep8_at
_fill=None

# ---------- the fifth scene: he stands at the window ----------
class Stand:
    """the standing man of the game with the head of the film on his neck"""
    def __init__(s,at=(0,0)):
        import json; from scipy.spatial import cKDTree; from mathutils.interpolate import poly_3d_calc; HD=__import__('head'); f4=np.float32
        keep=(g['D'],g['J'],dict(g['OB']),dict(g['IM'])); g['D']='ep5d'; g['J']=json.load(open('ep5d/scene.json')); g['OB'].clear(); g['IM'].clear(); K={k:v for k,v in g['J']['meta'].items() if v['who']=='Олесь'}; s.o={}
        face=eyes=None
        for k,v in K.items():
            if v['name']=='head_face': face=g['verts'](k,0)
            elif v['name']=='head_eyes': eyes=g['verts'](k,0)
            elif v['name'] in('head_hair','head_beard') or (v['name']=='' and not v['m']['map']): pass
            else: s.o[v['name'] or k]=g['build'](k,0)
        g['D'],g['J']=keep[:2]; g['OB'].clear(); g['OB'].update(keep[2]); g['IM'].clear(); g['IM'].update(keep[3])
        off=np.array([at[0],at[1],FL]); face=face+off; eyes=eyes+off
        for o in s.o.values(): P=np.array([v.co for v in o.data.vertices])+off; setco(o,P)
        for k,o in s.o.items():
            if k.startswith('m'): N_=np.array([v.normal for v in o.data.vertices]); setco(o,np.array([v.co for v in o.data.vertices])+N_*.0014)
        B=s.o['head_bare']; n=N('stskin'); c,r=g['skin'](n,(.43,.235,.150)); n.k(c,n.b.inputs['Base Color']); n.k(r,n.b.inputs['Normal']); B.data.materials.clear(); B.data.materials.append(n.m)
        s.H=H=HD.Head('Олесь',col.objects.link,5.05,1.75); X=H.X
        # he looks to the window, -x. First guess by the eyes, then the nearest points of the face
        e0=eyes[eyes[:,1]<np.median(eyes[:,1])].mean(0); e1=eyes[eyes[:,1]>=np.median(eyes[:,1])].mean(0); eL,eR=H.eL,H.eR; f=X[:,2]>0; k=np.linalg.norm(e1-e0)/np.linalg.norm(eL-eR)
        R=np.array([[0,0,-1.],[-1,0,0],[0,1,0]])     # x of the head -> -y, y -> z, z (forward) -> -x
        if np.sign(((R@(eL-eR)))[1])!=np.sign((e1-e0)[1]): e0,e1=e1,e0
        k=min(k,1.12); t=(e0+e1)/2-R@((eL+eR)/2)*k; tr=cKDTree(face); src=X[(X[:,1]>1.60)&(X[:,1]<1.80)&(X[:,2]>.0)]
        for _ in range(40):
            Q=src@R.T*k+t; d,i=tr.query(Q); ok=d<max(.004,np.percentile(d,70)); A,Bp=src[ok],face[i[ok]]; ca,cb=A.mean(0),Bp.mean(0); U,_s,Vt=np.linalg.svd((A-ca).T@(Bp-cb)); D_=np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))]); R=Vt.T@D_@U.T; k=(_s*np.diag(D_)).sum()/((A-ca)**2).sum(); t=cb-R@ca*k
        print('stand: face fit',round(float(np.median(d))*1000,1),'mm, scale',round(float(k),3),flush=True); s.R,s.t=R,t; s.C=np.array([[1,0,0],[0,0,1],[0,-1,0.]]); W=X@R.T*k+t
        tb=bvh(B); L=W.copy(); w=np.clip((X[:,1]-1.500)/.085,0,1); s.w=(w*w*(3-2*w))[:,None]
        for i in np.where(X[:,1]<1.60)[0]:
            c_,n_,f_,d_=tb.find_nearest(V(W[i])); 
            if c_ is not None: L[i]=np.array(c_+n_*.0022)
        ec={}
        for q in H.body:
            for a,b in zip(q,q[1:]+q[:1]): ec[(min(a,b),max(a,b))]=ec.get((min(a,b),max(a,b)),0)+1
        bd=np.array(sorted({v for e,c in ec.items() if c==1 for v in e if X[v,1]<1.56})); dd=cKDTree(X[bd]).query(X)[0]; q=np.clip((dd-.006)/.050,0,1); fade=q*q*(3-2*q); q=np.clip((X[:,1]-1.472)/.040,0,1); fade=np.minimum(fade,q*q*(3-2*q)); H.dirt=.04; s.L=L
        m_=H.me; a=m_.attributes.new('fade','FLOAT','POINT'); a.data.foreach_set('value',fade.astype(f4)); sp=g['setp']; tm,to=HD.teeth(N,sp); sk=HD.skin(N,H,sp); [m_.materials.append(q) for q in(sk.m,sk.m,tm,to)]; HD.eyes(N,H,sp,col.objects.link); at_=sk.t.nodes.new('ShaderNodeAttribute'); at_.attribute_name='fade'; sk.t.links.new(at_.outputs['Fac'],sk.b.inputs['Alpha'])
        s.hair=HD.Hair(H,col.objects.link,helmet=False); s.HD=HD
        # what of the old neck stands above the new one goes in
        P=np.array([v.co for v in B.data.vertices]); Y=(P-t)@R/k; kk=np.clip((Y[:,1]-1.50)/.05,0,1)*(np.abs(Y[:,0])<.11); c0=np.stack([Y[:,0]*0,Y[:,1],np.full(len(Y),-.012)],1); setco(B,P+((c0-Y)*(kk*.22)[:,None])@R.T*k)
        s.Hb=R@s.C*k; s.Hi=np.linalg.inv(s.Hb); s.mw=M(s.Hb.tolist()).to_4x4(); s.mw.translation=V(t.tolist()); [setattr(o,'matrix_world',s.mw) for o in(H.ob,s.hair.ob) if o.parent is None]
    def set(s,yaw=0,pitch=0,**e):
        H=s.H; Q0=H.bl(H.pose(**e)); L=(s.L-s.t)@s.Hi.T; Q2=Q0*s.w+L*(1-s.w); H.me.vertices.foreach_set('co',Q2.astype(np.float32).ravel()); H.me.update(); ex=Q2-Q0; s.hair.set(e,np.stack([ex[:,0],ex[:,2],-ex[:,1]],1)); s.HD.gaze(H,yaw,pitch)
ST=None
def lying(on):
    L=[BODY]+INK+([VIS.H.ob,VIS.hair.ob] if VIS else [])+list(getattr(WD,'o',[]))+[WD.hole]
    for o in L+[c for p in L for c in p.children_recursive]: hide(o,not on)
def ep5_init():
    global ST; sc.view_settings.exposure-=.75; ward_init(); ST=Stand(); lying(False); nurse(V((.50,-.60,1.38)),EYE_); nshow(False); hide(PH); [hide(o) for o in DRIP]
def ep5_at(t):
    """he has got up and looks out: from one side of him to the other, slowly"""
    k=sm(0,8.5,t); ST.set(0,-.05,shutL=max(.12,1-abs(t-2.6)/.10,1-abs(t-6.3)/.10),shutR=max(.12,1-abs(t-2.6)/.10,1-abs(t-6.3)/.10)); ho=hand(8,t,.0012); shoot((lerp(-1.90,-2.02,k)+ho[0],lerp(1.1,-.55,k)+ho[1],FL+1.56+ho[2]),(-.92,0,FL+lerp(1.60,1.68,k)),lerp(50,42,k),(-1.0,0,FL+1.70),stop=3.6)
AT['ep5']=ep5_at; SHOTS['ep5']=dict(d=8.5,init=ep5_init,at=ep5_at)

if os.environ.get('WHO'):
    def ep5_at(t,_f=ep5_at):
        _f(t); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); w_,h_=480,240
        for px,py in((100,116),(97,126),(110,126),(92,112)):
            fr_=cam.data.view_frame(scene=sc); x0=min(v.x for v in fr_);x1=max(v.x for v in fr_);y0=min(v.y for v in fr_);y1=max(v.y for v in fr_); d=cam.matrix_world.to_3x3()@V((x0+(x1-x0)*px/w_,y1-(y1-y0)*py/h_,fr_[0].z)); o=cam.matrix_world.translation.copy(); d.normalize()
            for _ in range(6):
                ok,p,n_,i_,ob,mm=sc.ray_cast(dg,o,d)
                if not ok: break
                print('HIT',px,ob.name,ob.hide_render,tuple(round(v,2) for v in p),flush=True); o=p+d*.002
    SHOTS['ep5']['at']=ep5_at

def ep9_at(t):
    q=int(round(t*24)); nurse(V((.50,-.60,1.38)),EYE_); nshow(True); PH.hide_render=False; sc.view_settings.exposure=1.0
    h=nur.W['Fist.R'].to_translation() if q<4 else nur.W['Fist.L'].to_translation(); h=V(h)+V((0,0,-.03 if q<4 else 0)); d=[(-.6,.1,.15),(.1,.6,.1),(-.45,.45,.1),(.5,.4,.1),(-.5,.1,.0),(-.1,-.6,.1),(.1,.5,.35),(-.35,-.45,.1)][q]
    shoot(tuple(h+V(d)),tuple(h),44,stop=22)
AT['ep9']=ep9_at

# ---------- life: he and she breathe ----------
BR=[]
def breath(t):
    if not BR: [BR.append((o,o.matrix_world.copy())) for o in [BODY]+INK+list(WD.o)+[WD.hole]+[q for a in ST_O for q in a]+[PL.o,PL.iod]+([VIS.H.ob,VIS.hair.ob] if VIS else []) if o.parent is None]; print('breathing',len(BR),flush=True)
    b=(.5-.5*math.cos(t*1.55))*.011; m_=M.Translation((0,0,.90))@M.Diagonal((1,1,1+b,1))@M.Translation((0,0,-.90))
    for o,w in BR: o.matrix_world=m_@w
def alive(f):
    def at(t):
        global CLK; CLK=t; plaster(f in(ep1_at,ep2_at)); (doc.pose(dict(at=(1.9,60),yaw=0)),doc.show(False),PL.put(0,0),nshow(True),hide(PH,False),[hide(c,False) for c in PH.children]) if f is not ep3_at else None; f(t); cov=f in(ep1_at,ep2_at) or (f is ep3_at and PL.F>.003); [hide(q,cov) for a in ST_O for q in a]; breath(t)
    return at
SB=[]
def alive5(t):
    """standing: the chest rises and opens"""
    global CLK; CLK=t
    if not SB: [SB.append((o,np.array([v.co for v in o.data.vertices]))) for o in ST.o.values()]; SB.append((None,ST.mw.copy()))
    b=.5-.5*math.cos(t*1.5+.6); up=lambda z: np.clip((z-FL-1.0)/.42,0,1)
    for o,P in SB[:-1]: z=P[:,2]; g_=np.exp(-((z-FL-1.30)/.16)**2); Q_=P.copy(); Q_[:,0]-=.0055*b*g_*(P[:,0]<-.90); Q_[:,2]+=.0035*b*up(z); setco(o,Q_)
    m_=M.Translation((0,0,.0035*b)); [setattr(o,'matrix_world',m_@SB[-1][1]) for o in(ST.H.ob,ST.hair.ob) if o.parent is None]; ep5_at(t)
for a_ in(1,2,3,4): AT['ep%d'%a_]=alive(AT['ep%d'%a_]); SHOTS['ep%d'%a_]['at']=AT['ep%d'%a_]
SHOTS['ep5']['at']=alive5
