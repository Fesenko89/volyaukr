/* node tools/dupes.js : all parts share one scope, so a function named twice silently replaces the first one.
   Inside a block of strict code the parser refuses that, so the body of VOLYA_MAIN is checked as such a block. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const s=fs.readFileSync(path.join(__dirname,'../game.js'),'utf8'), a="function VOLYA_MAIN(MODELS){\n'use strict';", i=s.indexOf(a);
if(i<0){ console.log('no VOLYA_MAIN'); process.exit(2); }
const from=i+a.length, end=s.lastIndexOf('\n}\n'); let e=end, ok=false, msg='';
while(e>from){ const t=s.slice(0,from)+'{'+s.slice(from,e)+'\n}'+s.slice(e); try{ new vm.Script(t); ok=true; break; }catch(x){ msg=x.message; if(/already been declared/.test(msg)){ console.log('DUPLICATE:',msg); process.exit(1); } } e=s.lastIndexOf('\n}\n',e-1); }
console.log(ok?'names ok':'not checked: '+msg); process.exit(ok?0:2);
