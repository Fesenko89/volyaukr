/* ================= Particles ================= */
function PSys(max,size,additive,opacity){
  const g=new T3.BufferGeometry(), pos=new Float32Array(max*3), col=new Float32Array(max*3);
  for(let i=0;i<max;i++) pos[i*3+1]=-999;
  g.setAttribute('position',new T3.BufferAttribute(pos,3)); g.setAttribute('color',new T3.BufferAttribute(col,3));
  const m=new T3.PointsMaterial({size,map:dotTex,vertexColors:true,transparent:true,depthWrite:false,opacity:opacity||1,blending:additive?T3.AdditiveBlending:T3.NormalBlending});
  const pts=new T3.Points(g,m); pts.frustumCulled=false; scene.add(pts);
  const P={x:new Float32Array(max),y:new Float32Array(max),z:new Float32Array(max),vx:new Float32Array(max),vy:new Float32Array(max),vz:new Float32Array(max),life:new Float32Array(max),max:new Float32Array(max),r:new Float32Array(max),g:new Float32Array(max),b:new Float32Array(max),grav:new Float32Array(max)};
  let next=0;
  return { mat:m,
    emit(x,y,z,vx,vy,vz,life,r,gg,b,grav){const i=next; next=(next+1)%max; P.x[i]=x;P.y[i]=y;P.z[i]=z;P.vx[i]=vx;P.vy[i]=vy;P.vz[i]=vz;P.life[i]=life;P.max[i]=life;P.r[i]=r;P.g[i]=gg;P.b[i]=b;P.grav[i]=grav||0;},
    update(dt){
      for(let i=0;i<max;i++){
        if(P.life[i]<=0){ pos[i*3+1]=-999; continue; }
        P.life[i]-=dt; P.vy[i]-=P.grav[i]*dt; P.x[i]+=P.vx[i]*dt; P.y[i]+=P.vy[i]*dt; P.z[i]+=P.vz[i]*dt;
        const f=clamp(P.life[i]/P.max[i],0,1);
        pos[i*3]=P.x[i]; pos[i*3+1]=P.y[i]; pos[i*3+2]=P.z[i];
        if(additive){ col[i*3]=P.r[i]*f; col[i*3+1]=P.g[i]*f; col[i*3+2]=P.b[i]*f; }
        else { col[i*3]=lerp(FOG.r,P.r[i],f); col[i*3+1]=lerp(FOG.g,P.g[i],f); col[i*3+2]=lerp(FOG.b,P.b[i],f); }
      }
      g.attributes.position.needsUpdate=true; g.attributes.color.needsUpdate=true;
    }
  };
}
const sparks=PSys(700,0.35,true);
const embers=PSys(isTouch?160:320,0.075,true);
const smoke=PSys(isTouch?320:520,6.5,false,0.38);

/* fires: distant scorched pastures + camp fire + burning wagons */
const fires=[];
const FIRE_T={value:0};
const FIRE_WIND={value:new T3.Vector2(0.4,0.2)};
const logMat=new T3.MeshStandardMaterial({color:'#2a1a10',roughness:1,emissive:new T3.Color('#4a1a04'),emissiveIntensity:0.6});
let fireLights=0;
const lightPool=[]; for(let i=0;i<4;i++){ const l=mkPointLight(0xff7a2a,0,22,2); l.position.set(0,-50,0); scene.add(l); lightPool.push(l); }
const glowMat=new T3.SpriteMaterial({map:radialTex([[0,'rgba(255,190,90,.75)'],[0.4,'rgba(255,120,40,.25)'],[1,'rgba(255,90,20,0)']]),blending:T3.AdditiveBlending,transparent:true,depthWrite:false});
const FIRE_GLOW=glowMat.clone();
function addFire(x,z,scale,opts){
  opts=opts||{};
  const g=new T3.Group(); let gy0=groundH(x,z); if(!opts.lift){ for(let i=0;i<6;i++){ const a=i/6*TAU; gy0=Math.max(gy0,groundH(x+Math.sin(a)*1.4*Math.max(1,scale*2),z+Math.cos(a)*1.4*Math.max(1,scale*2))); } gy0+=0.05; } g.position.set(x,gy0+(opts.lift||0),z);
  const flames=[];
  const glow=new T3.Sprite(FIRE_GLOW); glow.scale.setScalar(5*scale); glow.position.y=1.4*scale; g.add(glow);
  const fl=new T3.Group(); g.add(fl);   // the flames, the coals and the smoke are drawn for all fires together in 61-water-fire.js
  scene.add(g);
  let light=null;
  if(opts.light && opts.fear && lightPool.length){ light=lightPool.shift(); light.position.set(x,g.position.y+2.5,z); }
  else if(opts.light && fireLights<1){ fireLights++; light=mkPointLight(0xff7a2a,2,24*scale,2); light.position.set(0,2.5,0); g.add(light); }
  const ember=null;
  const f={g,fl,flames,light,ember,x,z,y:g.position.y,scale,acc:0,sacc:0,smoke:opts.smoke!==false,kind:opts.pit?'pit':opts.small?'logs':'',glow,fear:!!opts.fear,born:-99};
  fires.push(f); return f;
}
const SCORCH_F=SCORCH.filter(s=>s[1]<300).map(s=>addFire(s[0],s[1],1.3,{}));
// lost boy's spot: a few rocks and a bush on the western steppe
{ const st=mat('#8f887b'), rk=ROCK_GEO||new T3.DodecahedronGeometry(1,0); for(let i=0;i<5;i++){ const x=LOSTK.x+rand(-4,4), z=LOSTK.z+rand(-4,4); const r=new T3.Mesh(rk,st); r.scale.set(rand(0.6,1.3),rand(0.4,0.9),rand(0.6,1.2)); r.position.set(x,groundH(x,z),z); r.castShadow=true; scene.add(r); } }
const EMBER_N={v:0};   // 0 by day, 1 at night: sparks are rare, and rarer still in the sun
function updateFires(dt,time){
  embers.update(dt); FIRE_T.value=time; FIRE_WIND.value.set(WIND_DIR.x,WIND_DIR.z).multiplyScalar(0.45+0.6*(STORM_U?STORM_U.value:0)); logMat.emissiveIntensity=0.55+0.25*Math.sin(time*3.1)+0.12*Math.sin(time*11.3);
  for(const f of fires){ if(!f.g.visible) continue;
    f.fl.rotation.y=Math.atan2(camera.position.x-f.x,camera.position.z-f.z);
    if(f.light) setGlow(f.light,Math.min(1,(G.time-f.born)/0.6)*(1.9+0.6*Math.sin(time*13+f.x)+0.4*Math.sin(time*29)));
    const cd=Math.hypot(f.x-camera.position.x,f.z-camera.position.z); if(cd>140) continue; const near=cd<60, gust=1+0.6*Math.max(0,Math.sin(time*0.37+f.x*0.1))+0.3*Math.sin(time*1.7);
    if(f.ember){ f.ember.material.opacity=0.7+0.2*Math.sin(time*2.3+f.z)+0.1*Math.sin(time*7.7+f.x); f.ember.rotation.y+=dt*0.02; }
    f.acc+=dt*(near?1.6+2.2*EMBER_N.v:0.5+EMBER_N.v)*f.scale; while(f.acc>1){f.acc--; const w=rand(0.6,1.6)*gust; embers.emit(f.x+rand(-1.0,1.0)*f.scale,f.y+rand(0.4,1.8)*f.scale,f.z+rand(-1.0,1.0)*f.scale,WIND_DIR.x*w+rand(-0.5,0.5),rand(1.6,3.6),WIND_DIR.z*w+rand(-0.5,0.5),rand(0.5,1.3),1,rand(0.45,0.7),0.15,-0.25);}
    if(near&&Math.random()<dt*(0.10+0.22*EMBER_N.v)*f.scale){ for(let i=0;i<4;i++) embers.emit(f.x,f.y+0.4*f.scale,f.z,rand(-1.5,1.5)+WIND_DIR.x*gust,rand(3,6),rand(-1.5,1.5)+WIND_DIR.z*gust,rand(0.4,0.9),1,0.75,0.3,-0.3); }
    if(f.smoke&&cd>75){ f.sacc+=dt*(near?2.6:1.2)*f.scale; while(f.sacc>1){f.sacc--; const w=rand(1.2,2.4)*gust; smoke.emit(f.x+rand(-0.6,0.6),f.y+2.2*f.scale,f.z+rand(-0.6,0.6),WIND_DIR.x*w+rand(-0.3,0.3),rand(1.4,2.4),WIND_DIR.z*w+rand(-0.3,0.3),rand(5,8.5),0.19,0.15,0.13,0);} }
  }
}

