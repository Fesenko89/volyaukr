/* ================= The donkeys of the Persian camp =================
   Herodotus IV.129: there were neither donkeys nor mules in Scythia, and the Scythian horses shied at their smell and voices, so that the
   riders often turned back in the middle of an attack. The body of the horse, a smaller frame, a big head and long ears. */
const DNK=[];
function makeDonkey(coat){ const H=makeHorse(coat,'#4a4037',null), m=H.model, _c=m.traverse(o=>{ if(o.material&&o.material.userData.dap) o.material.userData.dap.value=0.06; }), S=(n,x,y,z)=>{ const b=findBone(m,n); if(b) b.scale.set(x,y,z); };
  H.root.scale.setScalar(0.7); S('Head',1.2,1.2,1.2); for(const s of ['L','R']) S('Ear1.'+s,1.45,2.3,1.45); return H; }
if(typeof PCAMP!=='undefined'&&SKEL) [[9.5,-9.5,0.4],[11.4,-10.2,-0.3],[13.2,-9.2,0.9],[10.2,-12.6,2.6],[12.6,-12.9,3.4]].forEach((q,i)=>{ const x=PCAMP.x+q[0], z=PCAMP.z+q[1], H=makeDonkey(['#5e5246','#51463c','#665848','#483c31','#584c40'][i]);
  H.root.position.set(x,groundH(x,z),z); H.root.rotation.y=q[2]; scene.add(H.root); obstacles.push({x,z,r:0.7}); DNK.push({H,x,z,graze:i%2===0,t:rand(1,6)}); });
/* how much a Scythian horse dislikes them here, 0..1 */
function donkeyFear(p){ let d=99; for(const q of DNK) d=Math.min(d,Math.hypot(q.x-p.x,q.z-p.z)); return d<12?1-d/12:0; }
if(DNK.length){ const _dp=FEAT.post; let told=false; FEAT.post=function(real){ _dp(real); if(Math.hypot(DNK[0].x-camera.position.x,DNK[0].z-camera.position.z)>110) return;
    for(const q of DNK){ q.t-=real; if(q.t<=0){ q.t=rand(4,10); q.graze=!q.graze; } animHorse(q.H,real,0,q.graze); }
    if(!told&&G.state==='play'&&Math.hypot(DNK[0].x-P.pos.x,DNK[0].z-P.pos.z)<14){ told=true; codexOpen('donkeys'); } }; }
CODEX.push({id:'donkeys',t:'Віслюки проти кінноти',s:'Геродот, IV.129',x:'У Скіфії не було ні віслюків, ні мулів: Геродот пояснює це холодом. Скіфські коні ніколи не бачили таких звірів і не чули їхнього голосу. Щойно віслюк ревів, вершники посеред атаки завертали назад, бо коні ставали дибки й нашорошували вуха. Перси навіть лишили віслюків у покинутому таборі, щоб скіфи чули їх і думали, що військо на місці.'});
CODEX.push({id:'cats',t:'Коти: художня вільність',s:'Примітка авторів гри',x:'Свійських котів у скіфському таборі VI ст. до н. е., найімовірніше, не було: генетики вважають, що до Європи вони потрапили близько двох тисяч років тому. Кицьки біля возів тут заради затишку. А от собаки кочували зі степовими народами здавна.'});
{ const _cp=typeof catPet==='function'?catPet:null; if(_cp) catPet=function(c){ codexOpen('cats'); return _cp(c); }; }
