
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
function angDiff(a,b){let d=(b-a)%TAU; if(d>Math.PI)d-=TAU; if(d<-Math.PI)d+=TAU; return d;}
function turnTo(cur,target,rate){return cur+clamp(angDiff(cur,target),-rate,rate);}
function smooth(e0,e1,x){const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t);}
const dist2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const isTouch=window.matchMedia&&window.matchMedia('(pointer: coarse)').matches;

