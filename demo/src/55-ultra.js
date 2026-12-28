/* ================= «Ультра»: a physical sky, clouds with volume, air between the eye and the horizon, contact shade ================= */
// Everything here works only while the player has chosen the «ультра» graphics. The lighter levels keep their own sky, fog and final pass
// untouched, and nothing of this is even created until the mode is switched on.
Object.assign(ULTRA,{ready:false,skyDir:new V(0,1,0)});
QLEVEL.ultra=QLEVEL.max=0; QNAMES.ultra='ультра'; QNAMES.max='максимальна';
{ const sel=document.querySelector('select[data-k="q"]'); if(sel&&!isTouch){ const o=document.createElement('option'); o.value='ultra'; o.textContent='ультра'; sel.insertBefore(o,sel.options[1]); const m=document.createElement('option'); m.value='max'; m.textContent='максимальна (для RTX, RX, Apple M)'; sel.insertBefore(m,sel.options[1]); } }

const U_ATMO=`
  const float RE=6371.0, RA=6431.0; const vec3 BR=vec3(5.8e-3,13.5e-3,33.1e-3); const float BM=4.2e-3; const vec3 BO=vec3(0.65e-3,1.88e-3,0.085e-3);
  vec2 sph(vec3 o,vec3 d,float r){ float b=dot(o,d), c=dot(o,o)-r*r, q=b*b-c; if(q<0.0) return vec2(1e5,-1e5); q=sqrt(q); return vec2(-b-q,-b+q); }
  vec3 dens(float h){ return vec3(exp(-h/8.0),exp(-h/1.2),max(0.0,1.0-abs(h-25.0)/15.0)); }`;
const U_VERT='varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
// the panoramas: x is the azimuth, y the square root of the height, so that most of the picture goes to the band above the horizon
const U_PANO=`vec2 panoUv(vec3 d){ return vec2(atan(d.x,d.z)/6.2831853+0.5,sqrt(clamp(asin(clamp(d.y,0.0,1.0))/1.5707963,0.0,1.0))); }
  vec3 panoDir(vec2 u){ float a=(u.x-0.5)*6.2831853, e=u.y*u.y*1.5707963; return vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e)); }`;

function ultraBuild(){
  const quad=new T3.Mesh(new T3.PlaneGeometry(2,2)), qs=new T3.Scene(), qc=new T3.Camera(); quad.frustumCulled=false; qs.add(quad);
  const mat=(fs,u)=>new T3.ShaderMaterial({uniforms:u,vertexShader:U_VERT,fragmentShader:fs,depthTest:false,depthWrite:false,fog:false,toneMapped:false});
  const draw=(m,rt)=>{ const old=renderer.getRenderTarget(), ac=renderer.autoClear; renderer.autoClear=false; quad.material=m; renderer.setRenderTarget(rt); renderer.render(qs,qc); renderer.setRenderTarget(old); renderer.autoClear=ac; };
  const target=(w,h,o)=>new T3.WebGLRenderTarget(w,h,Object.assign({type:T3.HalfFloatType,depthBuffer:false,wrapS:T3.RepeatWrapping,minFilter:T3.LinearFilter,magFilter:T3.LinearFilter},o||{}));

  // ---- the colour of the clear sky: sunlight scattered by air, dust and ozone, summed along each direction into a small picture
  const SK={uSun:{value:ULTRA.skyDir},uGrey:{value:new T3.Color()},uK:{value:0},uNightC:{value:new T3.Color()},uNight:{value:0}};
  const skyRT=target(256,128), skyM=mat(U_ATMO+U_PANO+`varying vec2 vUv; uniform vec3 uSun,uGrey,uNightC; uniform float uK,uNight;
    void main(){ vec3 d=panoDir(vUv), o=vec3(0.0,RE+0.15,0.0); float t1=sph(o,d,RA).y; const int N=20; vec3 od=vec3(0.0), sR=vec3(0.0), sM=vec3(0.0); float tp=0.0, mu=dot(d,uSun);
      for(int i=0;i<N;i++){ float a=(float(i)+1.0)/float(N); float t=t1*a*a, ds=t-tp; vec3 p=o+d*(tp+ds*0.5); tp=t; vec3 q=dens(length(p)-RE)*ds; od+=q*0.5;
        vec3 ol=vec3(0.0); float l1=sph(p,uSun,RA).y, dl=l1/6.0; for(int j=0;j<6;j++) ol+=dens(max(0.0,length(p+uSun*dl*(float(j)+0.5))-RE))*dl;
        float up=dot(normalize(p),uSun), vis=smoothstep(-0.12,0.02,up); vec3 T=exp(-(BR*(od.x+ol.x)+BM*1.1*(od.y+ol.y)+BO*(od.z+ol.z)))*vis; sR+=T*q.x; sM+=T*q.y; od+=q*0.5; }
      float g=0.76, pr=0.0596831*(1.0+mu*mu), pm=0.1193662*((1.0-g*g)*(1.0+mu*mu))/((2.0+g*g)*pow(1.0+g*g-2.0*g*mu,1.5)); vec3 ms=(sR*BR+sM*BM)*0.045;
      vec3 c=(sR*BR*pr+sM*BM*min(pm,1.6)+ms)*15.0; c=mix(c,uNightC*(1.25-0.75*sqrt(max(d.y,0.0))),uNight); c=mix(c,uGrey*(1.0-0.35*d.y),uK); gl_FragColor=vec4(c,1.0); }`,SK);

  // ---- clouds: a real layer of vapour 1.2 km thick, marched slowly, a strip of the panorama every frame
  const N3=64, d3=new Uint8Array(N3*N3*N3*4); { let s=20250513; const R=()=>((s=(Math.imul(s,1664525)+1013904223)|0)>>>0)/4294967296;
    const cells=f=>{ const a=new Float32Array(f*f*f*3); for(let i=0;i<a.length;i++) a[i]=R(); return a; }, C=[4,8,16].map(f=>[f,cells(f)]), G=[4,8,16].map(f=>[f,cells(f)]);
    const worley=(f,c,x,y,z)=>{ const X=x*f, Y=y*f, Z=z*f, i=X|0, j=Y|0, k=Z|0; let m=9; for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) for(let e=-1;e<2;e++){ const q=(((k+e+f)%f)*f*f+((j+b+f)%f)*f+((i+a+f)%f))*3, u=i+a+c[q]-X, v=j+b+c[q+1]-Y, w=k+e+c[q+2]-Z, D=u*u+v*v+w*w; if(D<m) m=D; } return 1-Math.min(1,Math.sqrt(m)); };
    const val=(f,c,x,y,z)=>{ const X=x*f, Y=y*f, Z=z*f, i=X|0, j=Y|0, k=Z|0, S=t=>t*t*(3-2*t), u=S(X-i), v=S(Y-j), w=S(Z-k), g=(a,b,e)=>c[(((k+e)%f)*f*f+((j+b)%f)*f+((i+a)%f))*3], L=(a,b,t)=>a+(b-a)*t; return L(L(L(g(0,0,0),g(1,0,0),u),L(g(0,1,0),g(1,1,0),u),v),L(L(g(0,0,1),g(1,0,1),u),L(g(0,1,1),g(1,1,1),u),v),w); };
    let q=0; for(let z=0;z<N3;z++) for(let y=0;y<N3;y++) for(let x=0;x<N3;x++){ const a=x/N3, b=y/N3, c=z/N3; const w=C.map(e=>worley(e[0],e[1],a,b,c)), p=G.map(e=>val(e[0],e[1],a,b,c)); d3[q++]=255*(p[0]*0.55+p[1]*0.3+p[2]*0.15); d3[q++]=255*w[0]; d3[q++]=255*w[1]; d3[q++]=255*w[2]; } }
  const n3=new T3.Data3DTexture(d3,N3,N3,N3); n3.format=T3.RGBAFormat; n3.minFilter=n3.magFilter=T3.LinearFilter; n3.wrapS=n3.wrapT=n3.wrapR=T3.RepeatWrapping; n3.unpackAlignment=1; n3.needsUpdate=true;
  const PW=window.__ULTRA_PANO||(TOP()===2?3072:2304), PH=PW/4, clRT=[target(PW,PH),target(PW,PH),target(PW,PH)], TX=12, TY=8;
  const CL={uN:{value:n3},uSun:{value:new V(0,1,0)},uT:{value:0},uCov:{value:0.5}};
  const clM=mat(U_PANO+`precision highp sampler3D; varying vec2 vUv; uniform sampler3D uN; uniform vec3 uSun; uniform float uT,uCov; const float RE=6371.0, H0=1.35, H1=2.75;
    float rm(float v,float a,float b,float c,float d){ return c+(clamp(v,a,b)-a)/(b-a)*(d-c); }
    float cl(vec3 p,bool fine){ float h=(length(p)-RE-H0)/(H1-H0); if(h<0.0||h>1.0) return 0.0; vec3 w=vec3(p.x+uT*0.006,h*1.4,p.z+uT*0.0035);
      float big=texture(uN,vec3(w.x*0.021,0.3,w.z*0.021)).r*0.65+texture(uN,vec3(w.x*0.055,0.7,w.z*0.055)).r*0.35; float cov=smoothstep(0.62-uCov*0.42,0.86-uCov*0.34,big);
      vec4 n=texture(uN,w*0.115); float s=n.g*0.55+n.b*0.3+n.a*0.15; s=rm(n.r*0.45+s*0.55,1.0-cov,1.0,0.0,1.0)*cov; s*=smoothstep(0.0,0.09,h)*(1.0-smoothstep(0.35+cov*0.35,1.0,h)); if(s<=0.0) return 0.0;
      if(fine){ vec4 e=texture(uN,w*0.62+0.17); float k=e.g*0.5+e.b*0.32+e.a*0.18; s=rm(s,(1.0-k)*0.34*(1.0-s*0.6),1.0,0.0,1.0); } return max(0.0,s); }
    float hg(float m,float g){ return (1.0-g*g)/pow(1.0+g*g-2.0*g*m,1.5)*0.25; }
    void main(){ vec3 d=panoDir(vUv); d.y=max(d.y,0.004); d=normalize(d); vec3 o=vec3(0.0,RE,0.0); float b=dot(o,d), c0=dot(o,o), q0=sqrt(b*b-c0+(RE+H0)*(RE+H0))-b, q1=sqrt(b*b-c0+(RE+H1)*(RE+H1))-b;
      if(q0>75.0){ gl_FragColor=vec4(0.0,0.0,1.0,75.0); return; } q1=min(q1,q0+16.0); const int N=56; float ds=(q1-q0)/float(N), j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))), T=1.0, L=0.0, A=0.0, D=0.0, W=0.0, mu=dot(d,uSun);
      float ph=mix(hg(mu,0.72),hg(mu,-0.18),0.42)*1.9+0.35;
      for(int i=0;i<N;i++){ vec3 p=o+d*(q0+ds*(float(i)+j)); float s=cl(p,true); if(s>0.001){ float od=0.0, st=0.07; vec3 lp=p; for(int k=0;k<5;k++){ lp+=uSun*st; od+=cl(lp,k<2)*st; st*=1.75; }
          float ex=s*15.0, li=(exp(-od*15.0)+0.32*exp(-od*4.2))*(1.0-exp(-s*9.0)*0.55)*ph, h=clamp((length(p)-RE-H0)/(H1-H0),0.0,1.0), a=1.0-exp(-ex*ds); L+=T*a*li; A+=T*a*(0.42+0.58*sqrt(h)); D+=T*a*length(p-o); W+=T*a; T*=1.0-a; if(T<0.015) break; } }
      gl_FragColor=vec4(L,A,T,W>0.001?D/W:75.0); }`,CL);
  const strip=(rt,i)=>{ const w=PW/TX, h=PH/TY; rt.scissorTest=i>=0; if(i>=0) rt.scissor.set((i%TX)*w,Math.floor(i/TX)*h,w,h); draw(clM,rt); };

  // ---- the dome itself: air, sun, clouds, thin high streaks
  const SU=ULTRA.SU={uSky:{value:skyRT.texture},uA:{value:clRT[0].texture},uB:{value:clRT[1].texture},uMix:{value:0},uSun:{value:ULTRA.skyDir},uSunC:{value:new T3.Color()},uAmb:{value:new T3.Color()},uNight:{value:0},uK:{value:0},uGlow:{value:0},uN:{value:SKYFX.U?SKYFX.U.uN.value:null},uT:{value:0}};
  const dome=new T3.ShaderMaterial({uniforms:SU,side:T3.BackSide,depthWrite:false,fog:false,toneMapped:false,vertexShader:'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:U_PANO+`varying vec3 vD; uniform sampler2D uSky,uA,uB,uN; uniform vec3 uSun,uSunC,uAmb; uniform float uMix,uNight,uK,uT,uGlow;
      void main(){ vec3 d=normalize(vD); vec2 u=panoUv(d); vec3 sky=textureGrad(uSky,u,vec2(0.0),vec2(0.0)).rgb, c=sky; float mu=dot(d,uSun), day=(1.0-uNight)*(1.0-uK);
        c+=uSunC*day*(smoothstep(0.99990,0.99996,mu)*26.0+pow(max(mu,0.0),900.0)*0.9+pow(max(mu,0.0),90.0)*0.10); { float w=pow(max(dot(normalize(d.xz+1e-4),normalize(uSun.xz+1e-4))*0.5+0.5,0.0),3.0); c+=day*uGlow*(vec3(1.0,0.33,0.07)*0.34*w*exp(-max(d.y,0.0)*7.0)+vec3(0.55,0.16,0.20)*0.13*exp(-max(d.y-0.12,0.0)*4.5)*(0.4+0.6*w)); }
        if(d.y>0.0){ vec2 p=d.xz/(d.y+0.10); float s=texture2D(uN,vec2(p.x*0.030+p.y*0.012+uT*0.0002,p.y*0.10)).r*0.6+texture2D(uN,vec2(p.x*0.09+p.y*0.05,p.y*0.36)).r*0.4; s=smoothstep(0.52,0.86,s)*smoothstep(0.03,0.3,d.y)*0.34*(1.0-uK); c=mix(c,uSunC*0.42*(1.0-uNight*0.9)+uAmb*0.7,s);
          vec4 q=mix(textureGrad(uA,u,vec2(0.0),vec2(0.0)),textureGrad(uB,u,vec2(0.0),vec2(0.0)),uMix); float a=1.0-q.b, hz=exp(-q.a/34.0); vec3 cc=uSunC*q.r*1.7+uAmb*q.g*0.9; if(a>0.001){ cc/=max(a,0.05); c=mix(c,mix(sky,cc,hz),a*mix(0.35,1.0,hz)); } }
        gl_FragColor=vec4(c,1.0); }`});

  // ---- the far steppe: hills beyond the edge of the map, out to the true horizon
  const cx=0, cz=160, hx=240, hz=400, NA=288, NR=44, P0=[], C0=[], UV=[], I0=[], n2=(x,z)=>Math.sin(x*0.0041+Math.sin(z*0.0033)*1.7)*Math.cos(z*0.0047-x*0.0012)*0.55+Math.sin(x*0.0113+z*0.0071)*0.28+Math.sin(z*0.021-x*0.017)*0.12, cA=new T3.Color('#a08a58'), cB=new T3.Color('#6e7a44'), t=new T3.Color();
  for(let r=0;r<=NR;r++) for(let a=0;a<NA;a++){ const th=a/NA*TAU, s=Math.sin(th), c=Math.cos(th), k=1/Math.max(Math.abs(s)/hx,Math.abs(c)/hz), D=2600*Math.pow(r/NR,2.1), x=cx+s*(k-1.5+D), z=cz+c*(k-1.5+D), rise=smooth(10,420,D);
    const y=r?rise*((n2(x,z)+0.32)*(9+26*smooth(300,1700,D))+Math.pow(Math.max(0,n2(x*0.6+900,z*0.6)),2)*46*smooth(700,2200,D)):0; P0.push(x,y-0.03,z); const n=0.5+0.5*Math.sin(x*0.031-z*0.027+Math.sin(z*0.05)*1.5); t.copy(cA).lerp(cB,n*0.45); C0.push(t.r,t.g,t.b); UV.push((x+240)/480,1-(z+240)/800); }
  for(let r=0;r<NR;r++) for(let a=0;a<NA;a++){ const b=(a+1)%NA, i=r*NA+a, j=r*NA+b; I0.push(i,i+NA,j,j,i+NA,j+NA); }
  const fg=new T3.BufferGeometry(); fg.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); fg.setAttribute('color',new T3.Float32BufferAttribute(C0,3)); fg.setAttribute('uv',new T3.Float32BufferAttribute(UV,2)); fg.setIndex(I0); fg.computeVertexNormals();
  let far=null; if(GROUND_MESH){ const fm=GROUND_MESH.material.clone(); fm.onBeforeCompile=GROUND_MESH.material.onBeforeCompile; fm.side=T3.DoubleSide; far=new T3.Mesh(fg,fm); far.frustumCulled=false; far.receiveShadow=false; far.renderOrder=-5; far.visible=false; scene.add(far); }

  // ---- depth of the frame, contact shade at half size, then the air
  const depthOn=()=>{ for(const rt of [composer.renderTarget1,composer.renderTarget2]) if(!rt.depthTexture){ rt.depthTexture=new T3.DepthTexture(rt.width,rt.height,T3.UnsignedIntType); rt.dispose(); } };
  const depthOff=()=>{ for(const rt of [composer.renderTarget1,composer.renderTarget2]) if(rt.depthTexture){ rt.depthTexture.dispose(); rt.depthTexture=null; rt.dispose(); } };
  const aoRT=target(4,4,{type:T3.UnsignedByteType,wrapS:T3.ClampToEdgeWrapping,minFilter:T3.NearestFilter,magFilter:T3.NearestFilter});
  const AU={tD:{value:null},uIP:{value:camera.projectionMatrixInverse},uPj:{value:new T3.Vector2()},uPx:{value:new T3.Vector2()}};
  const VPOS='vec3 vp(vec2 u){ float z=texture2D(tD,u).r; vec4 q=uIP*vec4(vec3(u,z)*2.0-1.0,1.0); return q.xyz/q.w; }';
  const aoM=mat(`varying vec2 vUv; uniform sampler2D tD; uniform mat4 uIP; uniform vec2 uPj,uPx; ${VPOS}
    void main(){ float z0=texture2D(tD,vUv).r; if(z0>=0.99999){ gl_FragColor=vec4(1.0,1.0,1.0,1.0); return; } vec3 p=vp(vUv); float far=-p.z; vec2 e=uPx;
      vec3 r=vp(vUv+vec2(e.x,0.0)), l=vp(vUv-vec2(e.x,0.0)), u=vp(vUv+vec2(0.0,e.y)), b=vp(vUv-vec2(0.0,e.y)); vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l, dy=abs(u.z-p.z)<abs(p.z-b.z)?u-p:p-b, n=normalize(cross(dx,dy));
      float R=0.55+far*0.012, a0=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))), occ=0.0; const int N=12;
      for(int i=0;i<N;i++){ float f=(float(i)+0.5)/float(N), a=a0+float(i)*2.3999632; vec2 o=vec2(cos(a),sin(a))*sqrt(f)*min(R*uPj/far,vec2(0.12)); vec3 v=vp(vUv+o)-p; float D=dot(v,v); occ+=max(0.0,dot(v,n)-0.012*far*0.35-0.02)/(D+0.06)*max(0.0,1.0-D/(R*R*2.6)); }
      float ao=clamp(1.0-occ*1.55*R/float(N),0.0,1.0); ao=mix(ao,1.0,smoothstep(70.0,140.0,far)); float zz=clamp(far/160.0,0.0,1.0); gl_FragColor=vec4(ao,floor(zz*255.0)/255.0,fract(zz*255.0),1.0); }`,AU);
  const FU=ULTRA.FU={tC:{value:null},tD:{value:null},tA:{value:aoRT.texture},uSky:{value:skyRT.texture},uIP:{value:camera.projectionMatrixInverse},uCW:{value:camera.matrixWorld},uSun:{value:ULTRA.skyDir},uSunC:SU.uSunC,uS:{value:0.0005},uM:{value:0},uNight:{value:0},uHalf:{value:new T3.Vector2()},uAO:{value:1}};
  const airM=mat(U_PANO+`varying vec2 vUv; uniform sampler2D tC,tD,tA,uSky; uniform mat4 uIP,uCW; uniform vec3 uSun,uSunC; uniform float uS,uM,uNight,uAO; uniform vec2 uHalf; ${VPOS}
    void main(){ vec4 c=texture2D(tC,vUv); float z0=texture2D(tD,vUv).r; if(z0>=0.99999){ gl_FragColor=c; return; } vec3 p=vp(vUv); float far=-p.z;
      float s=0.0, w=0.0; if(far<140.0&&uAO>0.0){ for(int y=-2;y<=1;y++) for(int x=-2;x<=1;x++){ vec3 q=texture2D(tA,(floor(vUv*uHalf-0.5)+vec2(float(x),float(y))+1.0)/uHalf).rgb; float z=(q.g+q.b/255.0)*160.0, k=max(0.0001,1.0-abs(z-far)/(0.25+far*0.05)); s+=q.r*k; w+=k; } float ao=s/w; float lum=dot(c.rgb,vec3(0.3,0.59,0.11)); ao=mix(1.0,ao,uAO*(1.0-0.45*smoothstep(0.5,2.0,lum))); c.rgb*=mix(vec3(ao),vec3(1.0),(1.0-ao)*vec3(0.10,0.06,0.0)); }
      vec3 W=mat3(uCW)*p, o=uCW[3].xyz; float D=length(W); vec3 d=W/D; float mu=max(dot(d,uSun),0.0);
      /* clean air thins out slowly with height; the morning mist lies in the hollows */
      float a=uS*D, hy=max(o.y,0.0), dy=d.y*D, HM=7.0, m=uM*exp(-hy/HM)*(abs(dy)>0.01?(1.0-exp(-clamp(dy,-hy-6.0,200.0)/HM))*HM/dy:1.0)*max(D-40.0,0.0);
      vec3 ext=exp(-(a*vec3(0.62,1.0,1.75)+max(m,0.0))); vec3 hd=normalize(vec3(d.x,0.018+max(d.y,0.0),d.z)), air=textureLod(uSky,panoUv(hd),0.0).rgb+uSunC*(1.0-uNight)*(pow(mu,10.0)*0.07+pow(mu,80.0)*0.10);
      gl_FragColor=vec4(c.rgb*ext+air*(1.0-ext),c.a); }`,FU);
  const _db=new T3.Vector2(), air={enabled:false,needsSwap:true,clear:false,renderToScreen:false,isPass:true,setSize(){},dispose(){},render(r,write,read){ const w=Math.max(1,read.width>>1), h=Math.max(1,read.height>>1); if(aoRT.width!==w||aoRT.height!==h) aoRT.setSize(w,h);
      AU.tD.value=FU.tD.value=read.depthTexture; AU.uPx.value.set(1/read.width,1/read.height); const e=camera.projectionMatrix.elements; AU.uPj.value.set(e[0]*0.5,e[5]*0.5); FU.uHalf.value.set(w,h); FU.tC.value=read.texture;
      draw(aoM,aoRT); draw(airM,this.renderToScreen?null:write); }};

  // ---- the film: a neutral photographic curve instead of the warm painted one
  const FF=ULTRA.FF={tDiffuse:{value:null},uExp:FIN.uniforms.uExp,uE:{value:1},uSat:{value:1},uTint:{value:new T3.Vector3(1,1,1)},uRes:FIN.uniforms.uRes,uT:{value:0},uN:{value:0}};
  const film=new T3.ShaderPass({uniforms:FF,vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',fragmentShader:`uniform sampler2D tDiffuse; uniform float uExp,uE,uSat,uT,uN; uniform vec3 uTint; uniform vec2 uRes; varying vec2 vUv;
      vec3 agx(vec3 c){ const mat3 M=mat3(0.842479062253094,0.0423282422610123,0.0423756549057051,0.0784335999999992,0.878468636469772,0.0784336,0.0792237451477643,0.0791661274605434,0.879142973793104);
        const mat3 I=mat3(1.19687900512017,-0.0528968517574562,-0.0529716355144438,-0.0980208811401368,1.15190312990417,-0.0980434501171241,-0.0990297440797205,-0.0989611768448433,1.15107367264116);
        c=clamp((log2(max(M*c,vec3(1e-6)))+12.47393)/16.5,0.0,1.0); vec3 x2=c*c, x4=x2*x2; c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+0.4298*x2+0.1191*c-0.00232;
        c=pow(max(c,vec3(0.0)),vec3(1.46)); float l=dot(c,vec3(0.2126,0.7152,0.0722)); c=l+(c-l)*uSat*1.28; return clamp(I*c,0.0,1.0); }
      void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; vec2 e=1.0/uRes; vec3 n=texture2D(tDiffuse,vUv+vec2(e.x,0.0)).rgb+texture2D(tDiffuse,vUv-vec2(e.x,0.0)).rgb+texture2D(tDiffuse,vUv+vec2(0.0,e.y)).rgb+texture2D(tDiffuse,vUv-vec2(0.0,e.y)).rgb; c=max(c+clamp((c-n*0.25)*0.16,-0.12*c,0.12*c),vec3(0.0));
        vec2 d=vUv-0.5; c*=uTint*uExp*uE*(1.0-dot(d,d)*0.26);
        /* by night the eye sees with its rods: in the dark red goes black and all else is blue-grey, only what a fire lights keeps its colour */
        if(uN>0.01){ float rod=dot(c,vec3(0.07,0.55,0.38)), lum=dot(c,vec3(0.2126,0.7152,0.0722)), warm=smoothstep(1.6,3.4,c.r/max(c.b,1e-4))*smoothstep(0.16,0.5,lum); c=mix(c,rod*vec3(0.74,0.93,1.24),uN*0.56*(1.0-smoothstep(0.10,0.9,lum))*(1.0-warm)); } c=agx(c); float g=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.0,vec2(12.9898,78.233)))*43758.5453)-0.5; c+=g*0.012*(1.0-c.g*0.6); gl_FragColor=vec4(c,1.0); }`});
  film.uniforms=FF; film.material.uniforms=FF; film.enabled=false; composer.insertPass(air,1); composer.addPass(film);

  Object.assign(ULTRA,{ready:true,sky0:sky.material,dome,far,air,film,depthOn,depthOff,CL,SK,strip,clRT,skyM,skyRT,draw,tiles:TX*TY,i:0,a:0,first:true});
}

// the light of the sun after its way through the air: white at noon, amber near the horizon
const _ut=new T3.Color(), _uw=new T3.Color(), _u3=new T3.Color('#ffffff');
function sunThrough(el,out){ const m=1/(Math.sin(Math.max(el,0.01))+0.15*Math.pow(Math.max(el,0.01)*57.3+3.885,-1.253)); return out.setRGB(Math.exp(-0.075*m),Math.exp(-0.145*m),Math.exp(-0.30*m)); }

function ultraSwitch(on){ on=!!on&&!!composer&&!!FIN&&!DIET.weak&&!CTX_FLOOR&&!RENDER_FB&&renderer.capabilities.isWebGL2!==false;   /* after a lost context the lighter picture stays */ if(on===ULTRA.on) return;
  if(on&&!ULTRA.ready){ try{ ultraBuild(); }catch(err){ console.warn('ultra',err); return; } }
  ULTRA.on=on; ULTRA.first=true; ULTRA.slowT=0; if(on) ULTRA.depthOn(); else ULTRA.depthOff();
  ULTRA.air.enabled=ULTRA.film.enabled=on; FIN.enabled=!on; sky.material=on?ULTRA.dome:ULTRA.sky0; if(ULTRA.far) ULTRA.far.visible=on; if(RIDGE) RIDGE.visible=!on; if(MOON) MOON.scale.setScalar(70);
  camera.far=on?3200:600; camera.updateProjectionMatrix(); STARS.scale.setScalar(1); DIET.entFar=on?[260,260,420][TOP()]:(DIET.weak?80:140); if(!on) sunSprite.visible=true;
  const q=on?74:42, ms=on?Math.min(TOP()===2?8192:4096,renderer.capabilities.maxTextureSize):(QUAL.level>=2?1024:2048); Object.assign(sun.shadow.camera,{left:-q,right:q,top:q,bottom:-q,far:on?260:150}); sun.shadow.camera.updateProjectionMatrix(); if(sun.shadow.mapSize.x!==ms){ sun.shadow.mapSize.set(ms,ms); if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; } } renderer.shadowMap.needsUpdate=true; }
{ const _aq=applyQuality; applyQuality=function(level){ _aq(level); if(ULTRA.on){ ULTRA.on=false; ultraSwitch(TOP()>0); if(!ULTRA.on){ ULTRA.on=true; ultraSwitch(false); } } else if(TOP()>0) ultraSwitch(true); }; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); HORSE_LIFT.value=ULTRA.on?1:3.2; }; }
{ const _da=dietApply; dietApply=function(){ _da(); ultraSwitch(TOP()>0); if(ULTRA.on){ DIET.entFar=TOP()===2?420:260; DIET.view=TOP()===2?2.4:1.5; } }; }

function ultraTick(real){ if(!ULTRA.on) return; const S=todSample(TOD.cur), n=S.night, el=S.el, U=ULTRA, ce=Math.cos(el);
  U.skyDir.set(Math.sin(S.az)*ce,Math.sin(el),Math.cos(S.az)*ce).normalize(); SUN_DIR.copy(U.skyDir);
  // the older code asks for bad weather and smoke by pulling the fog nearer: read that wish and turn it into thicker air
  const near=Math.max(1,S.ff/Math.max(20,scene.fog.far)), K=clamp((near-1)*0.9,0,1); U.near=near;
  U.FU.uS.value=lerp(0.00030,0.0005,n)*Math.pow(near,3.4); U.FU.uM.value=(S.mist||0)*0.0016+n*0.0009; U.FU.uNight.value=n; scene.fog.near=1e5; scene.fog.far=1e6;
  const sk=U.SK; sk.uGrey.value.copy(FOG); sk.uK.value=Math.max(K,STORM_U.value*0.9); sk.uNight.value=n; sk.uNightC.value.copy(S.mid).multiplyScalar(0.8); U.draw(U.skyM,U.skyRT);
  sunThrough(el,_ut); _uw.copy(S.sun); _ut.lerp(_uw,n); const top=Math.max(_ut.r,_ut.g,_ut.b)||1;
  const su=U.SU; su.uSunC.value.copy(_ut).multiplyScalar(2.6*(1-n)+0.10*n); su.uNight.value=n; su.uK.value=sk.uK.value; su.uT.value+=real; su.uAmb.value.copy(S.hs).lerp(_uw.set('#9db4d6'),0.6*(1-n)).multiplyScalar(lerp(0.62,0.05,n)*lerp(0.55,1,clamp(el/0.4,0,1)));
  // light on the ground: a stronger sun, a cooler and weaker sky, so that shade is shade
  sun.color.copy(_ut).multiplyScalar(1/top).lerp(_u3,0.05); sun.intensity*=lerp(1.6,1,n); hemi.color.lerp(_uw.set('#a9c0e6'),0.55*(1-n)); hemi.groundColor.lerp(_uw.set('#6d6554'),0.6*(1-n)); hemi.intensity*=lerp(0.52,0.9,n); rim.intensity*=lerp(0.35,1,n);
  // clouds: one strip a frame into the spare picture; when it is full the sky starts to blend towards it
  U.CL.uT.value+=real*6; U.CL.uSun.value.copy(n>0.5?SUN_OFF:U.skyDir).normalize(); if(U.CL.uSun.value.y<0.05) U.CL.uSun.value.y=0.05; U.CL.uCov.value=lerp(0.5,0.95,STORM_U.value);
  if(U.first){ U.first=false; U.strip(U.clRT[0],-1); U.strip(U.clRT[1],-1); } else { U.strip(U.clRT[(U.a+2)%3],U.i++); su.uMix.value=U.i/U.tiles; if(U.i>=U.tiles){ U.i=0; U.a=(U.a+1)%3; su.uA.value=U.clRT[U.a].texture; su.uB.value=U.clRT[(U.a+1)%3].texture; su.uMix.value=0; } }
  if(n<0.02) sunSprite.visible=false; else sunSprite.visible=false; STARS.scale.setScalar(6); MOON.position.sub(camera.position).multiplyScalar(6).add(camera.position); MOON.scale.setScalar(240);
  U.FF.uE.value=lerp(lerp(2.0,1.5,clamp((el-0.3)/0.5,0,1)),1.3,n); const low=(1-n)*clamp((0.26-el)/0.18,0,1); U.FF.uE.value*=1-0.24*low; U.FF.uTint.value.set(1+0.10*low,1-0.05*low,1-0.13*low); U.FF.uSat.value=lerp(0.86+0.42*low,0.8,n); su.uGlow.value=low; U.FF.uT.value=G.clock; U.FF.uN.value=n; if(bloomPass){ bloomPass.strength=0.22+0.2*n; } }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); ultraTick(real);
    if(ULTRA.on&&!ULTRA.told&&G.state==='play'&&!G.cine){ ULTRA.slowT=Math.max(0,ULTRA.slowT+(real>1/22?real:-real)); if(ULTRA.slowT>12){ ULTRA.told=true; toast('«Ультра» заважка для цієї відеокарти. Легшу графіку можна обрати в налаштуваннях'); } } }; }
if(TOP()>0) ultraSwitch(true);
