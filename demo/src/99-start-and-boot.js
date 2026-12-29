requestAnimationFrame(frame);

}
// started by the module loader in index.html once three.js r187 is ready; models are separate, cacheable .glb files in models/
window.VOLYA_BOOT=function boot(){
  const LD=window.VOLYA_LOAD||{models(){},building(){},built(){},fail(){}};
  const failed=err=>{ console.error(err); const f=document.querySelector('#fail'); if(f){ f.hidden=false; f.append(' ['+(err&&err.message||err)+' · '+String(err&&err.stack||'').split('\n')[1]+']'); } LD.fail(); };
  // let the loading screen paint "building the steppe" before the long synchronous build; a background tab draws no frames,
  // so a timer starts the build there instead of waiting for the player to come back
  const start=m=>{ LD.building(); let go=false; const run=()=>{ if(go) return; go=true; try{ VOLYA_MAIN(m); LD.built(); }catch(err){ failed(err); } };
    requestAnimationFrame(()=>requestAnimationFrame(run)); setTimeout(run,150); };
  if(!window.THREE||!THREE.GLTFLoader||!THREE.SkeletonUtils){ start(null); return; }
  const L=new THREE.GLTFLoader(), out={}; let n=0, started=false;
  // dialogue language: ?lang=en (remembered), otherwise the last choice, otherwise Ukrainian; a missing file falls back to uk.json
  let lang='uk'; try{ const q=new URLSearchParams(location.search).get('lang'); if(q&&/^[a-z]{2,3}$/.test(q)){ lang=q; localStorage.setItem('volya_lang',q); } else lang=localStorage.getItem('volya_lang')||'uk'; }catch(err){}
  const getDlg=l=>fetch('dialogue/'+l+'.json').then(r=>r.ok?r.json():Promise.reject(new Error('dialogue/'+l+'.json: '+r.status)));
  const dlg=getDlg(lang).catch(err=>{ if(lang==='uk') throw err; console.warn(err); return getDlg('uk'); }).then(d=>{ window.VOLYA_DLG=d; if(d.lang) document.documentElement.lang=d.lang; });
  const keys=['char','hero','argis','wear','people','head_m','head_f','dress','bare','horse','fauna','wild','dog','sheep','rock','cow','grassS','grassT','path','archeryTarget','stoneHammer','hazel','gooseberry','moves','fight','legs'];
  const prog=new Array(keys.length).fill(0);
  const done=()=>{ if(++n<keys.length||started) return; started=true; expr.then(()=>dlg).then(()=>start(out.char&&out.horse?out:null),failed); };
  // the shapes of the face are a small file of numbers, not a model; without it the faces only blink and open the mouth
  const expr=fetch('models/expr.bin?v=1').then(r=>r.ok?r.arrayBuffer():null).then(b=>{ out.expr=b; }).catch(err=>console.warn('expr',err));
  keys.forEach((k,i)=>{ L.load('models/'+k+'.glb',
    g=>{ out[k]=g; prog[i]=1; LD.models(prog); done(); },
    e=>{ if(e&&e.total){ prog[i]=Math.min(0.99,e.loaded/e.total); LD.models(prog); } },
    err=>{ console.warn('GLB',k,err); prog[i]=1; LD.models(prog); done(); }); });
};
