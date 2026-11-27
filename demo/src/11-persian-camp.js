/* --- Persian camp --- */
const pWagons=[];
function buildPersians(){
  tent(PCAMP.x-14,PCAMP.z-12,'#e8dcc0','#30508f'); tent(PCAMP.x+2,PCAMP.z-18,'#e8dcc0','#b8443a'); tent(PCAMP.x+16,PCAMP.z-10,'#e8dcc0','#30508f');
  for(let i=0;i<6;i++){ const a=i/6*TAU; const x=PCAMP.x+Math.sin(a)*8, z=PCAMP.z+2+Math.cos(a)*8; const w=wagon(x,z,a,'#e8dcc0',true); pWagons.push({g:w,x,z,burned:false}); }
  for(let i=0;i<5;i++){ const c=cow(PCAMP.x-6+i*3,PCAMP.z-4,'#7a6a5a'); c.g.rotation.y=Math.PI/2; }
  addFire(PCAMP.x+5,PCAMP.z-6,0.45,{light:false,small:true,smoke:true});
  for(let i=0;i<5;i++) mkEnt('spear',PCAMP.x-10+i*5,PCAMP.z+16,0,{hostile:true,hp:45,camp:true});
  for(let i=0;i<4;i++) mkEnt('spear',PCAMP.x+17,PCAMP.z-6+i*4.5,Math.PI/2,{hostile:true,hp:45,camp:true});
  for(let i=0;i<4;i++) mkEnt('archer',PCAMP.x-7+i*4.5,PCAMP.z+11,0,{hostile:true,hp:25,camp:true,look:Object.assign({},PERS_LOOK,{tunic:'#4d6a3a',hat:'wrap',hatC:'#d6c39a'})});
  for(let i=0;i<3;i++) mkEnt('rider',PCAMP.x-16+i*3,PCAMP.z-2,0,{hostile:true,hp:40,camp:true});
  for(let i=0;i<4;i++) mkEnt('forager',FIELD.x+rand(-8,8),FIELD.z+rand(-8,8),rand(0,TAU),{hostile:true,hp:15,look:Object.assign({},PERS_LOOK,{tunic:'#8a7a5a',hat:'wrap',hatC:'#e6dcc4'})});
  const w=new T3.Group(); const ring=new T3.Mesh(new T3.CylinderGeometry(1.2,1.3,0.8,10,1,true),matU('#8f887b')); ring.material.side=T3.DoubleSide; ring.position.y=0.4; w.add(ring);
  const water=new T3.Mesh(new T3.CircleGeometry(1.15,12).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:'#3b5a6a',roughness:0.2,metalness:0.2})); water.position.y=0.5; w.add(water);
  const sweep=new T3.Mesh(new T3.CylinderGeometry(0.06,0.06,4,5),mat('#5a3e26')); sweep.position.set(1.4,1.6,0); sweep.rotation.z=0.9; w.add(sweep);
  w.position.set(WELL.x,groundH(WELL.x,WELL.z),WELL.z); scene.add(w); obstacles.push({x:WELL.x,z:WELL.z,r:1.4});
  G.wellWater=water;
}
buildCamp(); buildPersians();

