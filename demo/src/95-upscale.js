/* ---- fewer pixels, the same clear picture ----
   A weak computer draws the world smaller, and the browser used to stretch it: stairs on every edge and a dark line along them from the
   sharpening. Now the small picture first has its stairs smoothed (after FXAA by T. Lottes) and is then enlarged along the edges to the
   full size of the screen (after EASU from AMD FidelityFX Super Resolution 1.0, MIT licence). */
const UPS={on:false,aa:null,up:null,pr:1,cpr:1,use:true};
if(composer&&renderer.capabilities.isWebGL2!==false){ const V0='varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }';
  UPS.aa=new T3.ShaderPass({uniforms:{tDiffuse:{value:null},uRes:{value:new T3.Vector2(1,1)}},vertexShader:V0,fragmentShader:`uniform sampler2D tDiffuse; uniform vec2 uRes; varying vec2 vUv; float L(vec3 c){ return dot(c,vec3(0.299,0.587,0.114)); }
    void main(){ vec2 p=1.0/uRes; vec3 m=texture2D(tDiffuse,vUv).rgb; float lm=L(m), a=L(texture2D(tDiffuse,vUv+vec2(-p.x,-p.y)).rgb), b=L(texture2D(tDiffuse,vUv+vec2(p.x,-p.y)).rgb), c=L(texture2D(tDiffuse,vUv+vec2(-p.x,p.y)).rgb), d=L(texture2D(tDiffuse,vUv+p).rgb);
      float lo=min(lm,min(min(a,b),min(c,d))), hi=max(lm,max(max(a,b),max(c,d))); if(hi-lo<max(0.035,hi*0.09)){ gl_FragColor=vec4(m,1.0); return; }
      vec2 v=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float q=max((a+b+c+d)*0.03125,0.0078125), r=1.0/(min(abs(v.x),abs(v.y))+q); v=clamp(v*r,-6.0,6.0)*p;
      vec3 A=0.5*(texture2D(tDiffuse,vUv-v*0.16667).rgb+texture2D(tDiffuse,vUv+v*0.16667).rgb), B=A*0.5+0.25*(texture2D(tDiffuse,vUv-v*0.5).rgb+texture2D(tDiffuse,vUv+v*0.5).rgb); float lb=L(B); gl_FragColor=vec4(lb<lo||lb>hi?A:B,1.0); }`});
  UPS.up=new T3.ShaderPass({uniforms:{tDiffuse:{value:null},uRes:{value:new T3.Vector2(1,1)},uK:{value:0.3}},vertexShader:V0,fragmentShader:`uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uK; varying vec2 vUv;
    ivec2 lim; vec3 T(ivec2 p){ return texelFetch(tDiffuse,clamp(p,ivec2(0),lim),0).rgb; } float L(vec3 c){ return c.g+0.5*(c.r+c.b); }
    void E(inout vec2 dir,inout float len,float w,float a,float b,float c,float d,float e){ float x=d-b, lx=clamp(abs(x)/max(max(abs(d-c),abs(c-b)),1e-5),0.0,1.0), y=e-a, ly=clamp(abs(y)/max(max(abs(e-c),abs(c-a)),1e-5),0.0,1.0); dir+=vec2(x,y)*w; len+=(lx*lx+ly*ly)*w; }
    void S(inout vec3 C,inout float W,vec2 o,vec2 dir,vec2 k,float lob,float clp,vec3 c){ vec2 v=vec2(dot(o,dir),dot(o,vec2(-dir.y,dir.x)))*k; float d=min(dot(v,v),clp), B=0.4*d-1.0, A=lob*d-1.0; B*=B; A*=A; B=1.5625*B-0.5625; float w=A*B; C+=c*w; W+=w; }
    void main(){ lim=ivec2(uRes)-1; vec2 P=vUv*uRes-0.5, F=floor(P), p=P-F; ivec2 f0=ivec2(F);
      vec3 b=T(f0+ivec2(0,-1)),c=T(f0+ivec2(1,-1)),e=T(f0+ivec2(-1,0)),f=T(f0),g=T(f0+ivec2(1,0)),h=T(f0+ivec2(2,0)),i=T(f0+ivec2(-1,1)),j=T(f0+ivec2(0,1)),k=T(f0+ivec2(1,1)),l=T(f0+ivec2(2,1)),n=T(f0+ivec2(0,2)),o=T(f0+ivec2(1,2));
      float lb=L(b),lc=L(c),le=L(e),lf=L(f),lg=L(g),lh=L(h),li=L(i),lj=L(j),lk=L(k),ll=L(l),ln=L(n),lo=L(o); vec2 D=vec2(0.0); float len=0.0;
      E(D,len,(1.0-p.x)*(1.0-p.y),lb,le,lf,lg,lj); E(D,len,p.x*(1.0-p.y),lc,lf,lg,lh,lk); E(D,len,(1.0-p.x)*p.y,lf,li,lj,lk,ln); E(D,len,p.x*p.y,lg,lj,lk,ll,lo);
      float r=dot(D,D); D=r<3e-5?vec2(1.0,0.0):D/sqrt(r); len*=0.5; len*=len; float st=1.0/max(abs(D.x),abs(D.y)), lob=0.5-0.29*len, clp=1.0/lob; vec2 K=vec2(1.0+(st-1.0)*len,1.0-0.5*len);
      vec3 C=vec3(0.0); float W=0.0;
      S(C,W,vec2(0.,-1.)-p,D,K,lob,clp,b); S(C,W,vec2(1.,-1.)-p,D,K,lob,clp,c); S(C,W,vec2(-1.,0.)-p,D,K,lob,clp,e); S(C,W,-p,D,K,lob,clp,f); S(C,W,vec2(1.,0.)-p,D,K,lob,clp,g); S(C,W,vec2(2.,0.)-p,D,K,lob,clp,h);
      S(C,W,vec2(-1.,1.)-p,D,K,lob,clp,i); S(C,W,vec2(0.,1.)-p,D,K,lob,clp,j); S(C,W,vec2(1.,1.)-p,D,K,lob,clp,k); S(C,W,vec2(2.,1.)-p,D,K,lob,clp,l); S(C,W,vec2(0.,2.)-p,D,K,lob,clp,n); S(C,W,vec2(1.,2.)-p,D,K,lob,clp,o);
      vec3 lo4=min(min(f,g),min(j,k)), hi4=max(max(f,g),max(j,k)); C=clamp(C/W,lo4,hi4); C=clamp(C+(C-(b+c+e+h+i+l+n+o)*0.125)*uK,lo4,hi4); gl_FragColor=vec4(C,1.0); }`});
  composer.addPass(UPS.aa); composer.addPass(UPS.up); UPS.aa.enabled=UPS.up.enabled=false;
  const PT=new Set();   /* dots of a fixed size are measured in the pixels of the screen: in a smaller picture they are smaller too */
  const dots=()=>{ const k=UPS.on?UPS.pr/UPS.cpr:1; if(!PT.size||UPS.k!==k) scene.traverse(o=>{ if(o.isPoints&&o.material.isPointsMaterial) PT.add(o.material); }); UPS.k=k; for(const m of PT){ if(m.userData.sz===undefined) m.userData.sz=m.size; m.size=m.userData.sz*k; } };
  const _aq=applyQuality; applyQuality=function(level){ _aq(level); const pr=TOPK.pr, px=Math.max(1,W*H), full=Math.min(window.devicePixelRatio||1,2,Math.sqrt(4.4e6/px)), weak=typeof DIET!=='undefined'&&DIET.weak; UPS.on=UPS.use&&!weak&&pr<full*0.97; UPS.pr=pr; UPS.cpr=UPS.on?full:pr;
    if(renderer.getPixelRatio()!==UPS.cpr) renderer.setPixelRatio(UPS.cpr); composer.setPixelRatio(pr); UPS.up.enabled=UPS.on; UPS.aa.enabled=UPS.on&&(QUAL.level>=2||!!TOP()&&TOPK.k<0.99); const w=composer.renderTarget1.width, h=composer.renderTarget1.height; UPS.aa.uniforms.uRes.value.set(w,h); UPS.up.uniforms.uRes.value.set(w,h);
    if(FIN){ FIN.uniforms.uRes.value.set(w,h); if(UPS.on&&FIN.uniforms.uSharp) FIN.uniforms.uSharp.value=0.12; } dots(); };
  finRes=function(){ if(FIN) FIN.uniforms.uRes.value.set(composer.renderTarget1.width,composer.renderTarget1.height); };
  const _da=dietApply; let was=DIET.weak; dietApply=function(){ _da(); if(DIET.weak!==was){ was=DIET.weak; applyQuality(QUAL.level); } };
  setTimeout(()=>{ try{ applyQuality(QUAL.level); }catch(err){} },0); }
