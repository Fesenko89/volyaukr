
function VOLYA_MAIN(MODELS){
'use strict';
const $=s=>document.querySelector(s);
if(!window.THREE){ $('#fail').hidden=false; $('#fail').append(' [three.js не завантажився]'); $('#title').hidden=true; return; }
const T3=THREE, V=T3.Vector3;
const rand=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const TAU=Math.PI*2;
// spoken lines live in dialogue/<lang>.json, loaded by boot before the world is built: LINE('id', ...args) fills {0}, {1}...
const DLG=window.VOLYA_DLG||{names:{},lines:{}};
function LINE(id,...a){ const t=DLG.lines&&DLG.lines[id]; if(typeof t!=='string'){ console.warn('dialogue: no line',id); return '…'; }
  return a.length?t.replace(/\{(\d+)\}/g,(m,i)=>a[+i]!==undefined?String(a[+i]):m):t; }
const nameOf=who=>(DLG.names&&DLG.names[who])||who;
/* Lights in physical units (three.js r155+). The scene was tuned when three.js multiplied every light by π and point lights
   faded linearly to their range. LUX turns those tuned numbers into today's units; a point light uses decay 0.5 with a
   strength fitted to its old curve over 8–75 % of its range. Decay 2, the textbook inverse square, burned out the ground
   under each fire and left the camp dark a few steps away; decay 1 fitted as well but blew a torch-bearer's own body to
   white, since a torch's light sits in his hand and the falloff has no floor. Write point-light brightness with setGlow(). */
const LUX=Math.PI, POINT_DECAY=0.5;
function pointGlowK(range,oldDecay){ let s=0; const fs=[0.08,0.15,0.25,0.35,0.45,0.55,0.65,0.75];
  for(const f of fs) s+=Math.log(Math.pow(1-f,oldDecay)*Math.pow(range*f,POINT_DECAY)/Math.pow(1-f*f*f*f,2)); return Math.exp(s/fs.length)*Math.PI; }
function mkPointLight(color,glow,range,oldDecay){ const l=new T3.PointLight(color,0,range,POINT_DECAY); l.userData.k=pointGlowK(range,oldDecay); l.intensity=glow*l.userData.k; return l; }
function setGlow(l,glow){ l.intensity=glow*(l.userData.k||LUX); }
function angDiff(a,b){let d=(b-a)%TAU; if(d>Math.PI)d-=TAU; if(d<-Math.PI)d+=TAU; return d;}
function turnTo(cur,target,rate){return cur+clamp(angDiff(cur,target),-rate,rate);}
function smooth(e0,e1,x){const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t);}
const dist2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const isTouch=window.matchMedia&&window.matchMedia('(pointer: coarse)').matches;

