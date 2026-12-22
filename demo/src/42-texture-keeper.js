/* ================= Painted textures survive a graphics driver reset =================
   When the graphics card resets, the browser wipes every canvas, and all the textures the game painted itself came back empty:
   black ground, black yurts, no grass. Small PNG copies are kept in ordinary memory and painted back when the picture returns. */
const TEXKEEP={list:[],seen:new WeakSet(),busy:false};
function texScan(){ const slots=['map','alphaMap','normalMap','roughnessMap','bumpMap','emissiveMap','aoMap'];
  const look=t=>{ if(!t||!t.isTexture||TEXKEEP.seen.has(t)||!(t.image instanceof HTMLCanvasElement)) return; TEXKEEP.seen.add(t); TEXKEEP.list.push({t,blob:null,v:-1}); };
  scene.traverse(o=>{ if(!o.material) return; for(const m of Array.isArray(o.material)?o.material:[o.material]){ for(const k of slots) look(m[k]); if(m.uniforms) for(const k in m.uniforms) look(m.uniforms[k]&&m.uniforms[k].value); } }); look(CLOUD_TEX); }
// copied right after loading, a few at a time while the title is on the screen; a texture repainted since its copy is copied again
function texSave(e){ return new Promise(done=>{ const v=e.t.version, lost=CTX_T; if(CTX_T&&blankCanvas(e.t.image)) return done();   // never put a wiped canvas over a good copy
  const end=b=>{ if(lost===CTX_T&&!CTX_LOST){ if(b) e.blob=b; e.v=v; } done(); }; try{ e.t.image.toBlob(end,'image/webp',0.92); }catch(err){ end(null); } }); }
async function texPass(){ if(TEXKEEP.busy) return; TEXKEEP.busy=true; try{ texScan(); const L=TEXKEEP.list.filter(q=>q.v!==q.t.version).sort((a,b)=>b.t.image.width*b.t.image.height-a.t.image.width*a.t.image.height); for(let i=0;i<L.length&&!CTX_LOST;i+=4){ await Promise.all(L.slice(i,i+4).map(texSave)); await new Promise(r=>setTimeout(r,G.state==='play'?60:5)); } }catch(err){ console.warn('texture copies',err); } TEXKEEP.busy=false; }
const blankCanvas=c=>{ try{ const s=document.createElement('canvas'); s.width=s.height=8; const x=s.getContext('2d'); x.drawImage(c,0,0,8,8); return !x.getImageData(0,0,8,8).data.some(v=>v); }catch(err){ return true; } };
async function texRestore(){ let n=0; for(const e of TEXKEEP.list){ if(!e.blob||!blankCanvas(e.t.image)) continue; try{ const bm=await createImageBitmap(e.blob), old=e.t.image;
      const paint=c=>{ const x=c.getContext('2d'); x.save(); x.setTransform(1,0,0,1,0,0); x.globalAlpha=1; x.globalCompositeOperation='source-over'; x.drawImage(bm,0,0); x.restore(); };
      paint(old); if(blankCanvas(old)){ const c=document.createElement('canvas'); c.width=old.width; c.height=old.height; paint(c); e.t.image=c; }   // the old canvas may stay dead for good: hand the texture a new one
      bm.close(); e.t.needsUpdate=true; e.v=e.t.version; n++; }catch(err){ console.warn('texture restore',err); } }
  TEXKEEP.restored=(TEXKEEP.restored||0)+n; return n; }
setTimeout(texPass,50); setInterval(()=>{ if(!document.hidden&&!CTX_LOST) texPass(); },20000);
{ const _r=window.__volyaRestored; window.__volyaRestored=()=>{ if(_r) _r(); for(const ms of [60,1500,5000]) setTimeout(texRestore,ms); }; }
