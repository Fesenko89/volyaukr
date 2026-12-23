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
  // an old steppe well: a kerb of field stones, a forked post and a sweep with a stone for weight
  const k=new Kit(), rs=new Kit(), rw=mulberry(77); for(let y=0;y<4;y++) for(let i=0;i<17;i++){ const a=(i+(y%2)*0.5)/17*TAU+(rw()-0.5)*0.06, R=1.24-y*0.02+(rw()-0.5)*0.05; rs.add(new T3.DodecahedronGeometry(0.2,0),['#7d7566','#8a8272','#6f6a5e','#938a78'][(rw()*4)|0],Math.sin(a)*R,0.04+y*0.17,Math.cos(a)*R,rw()*0.5,a+rw()*0.4,rw()*0.4,1.2+rw()*0.25,0.55+rw()*0.15,0.95+rw()*0.3); }
  k.rod(new V(2.1,-0.3,0),new V(2.1,2.05,0),0.09,'#5a4632',8); for(const q of [-1,1]) k.rod(new V(2.1,2.0,0),new V(2.1,2.45,q*0.17),0.05,'#5a4632',6); k.rod(new V(0.05,3.15,0),new V(4.1,1.35,0),0.055,'#6b5540',7); k.rod(new V(0.05,3.13,0),new V(0.05,0.98,0),0.012,'#a08a64',4); k.add(new T3.CylinderGeometry(0.17,0.12,0.26,10,1,true),'#5a3a22',0.05,0.86,0); k.add(new T3.TorusGeometry(0.17,0.014,5,12).rotateX(Math.PI/2),'#7a5636',0.05,0.99,0); for(let i=0;i<5;i++) k.add(new T3.TorusGeometry(0.075,0.014,4,9),'#a08a64',3.72+i*0.03,1.52-i*0.013,0,0,Math.PI/2,0); rs.add(new T3.DodecahedronGeometry(0.24,0),'#7d7566',3.8,1.24,0,0.3,0.5,0.2,1.1,0.8,0.9);
  const w=kitGroup([[k.geo(),'wood']]), sg=new T3.Mesh(rs.geo(),new T3.MeshStandardMaterial({vertexColors:true,roughness:0.95,flatShading:true})); sg.castShadow=sg.receiveShadow=true; w.add(sg);
  const water=new T3.Mesh(new T3.CircleGeometry(1.15,18).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:'#1c2a2c',roughness:0.12,metalness:0.1})); water.position.y=0.16; w.add(water);
  // the spearmen's wicker shields stand propped in a row by the tents, spears beside them (Herodotus VII.61, IX.61)
  for(let i=0;i<7;i++){ const x=PCAMP.x-9+i*1.15, z=PCAMP.z-13.2, q=shield(['#6a4a34','#7a5638','#5e4430'][i%3],true), st=new T3.Mesh(new T3.CylinderGeometry(0.018,0.022,1.15,5),mat('#5a4632')); st.position.set(x,groundH(x,z)+0.5,z-0.42); st.rotation.x=0.42; scene.add(st); q.position.set(x,groundH(x,z)+0.53,z); q.rotation.x=-0.22; scene.add(q); }
  w.position.set(WELL.x,groundH(WELL.x,WELL.z),WELL.z); scene.add(w); obstacles.push({x:WELL.x,z:WELL.z,r:1.4});
  G.wellWater=water;
}
buildCamp(); buildPersians();

