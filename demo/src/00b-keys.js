/* ================= THE PLAYER'S OWN KEYS =================
   The game knows its keys by the standard places (KeyR: the horse, KeyE: the action...). Here a pressed key is given the name of the action
   that the player has put on it, before anyone else hears of it. The table is a permutation: when an action takes a key, the action that
   had it gets the old one, so two actions never fall on one key. The window for it is in 97-settings.js. */
const KMAP={by:{},of:{}};   /* by[pressed key]=standard key; of[standard key]=pressed key: only what differs */
const keyFix=t=>/^(INPUT|TEXTAREA|SELECT)$/.test((t&&t.tagName)||'');
const K_FREE=/^(Key[A-Z]|Digit\d|Space|Tab|CapsLock|Shift(Left|Right)|Control(Left|Right)|Alt(Left|Right)|Numpad\w+|Backquote|Minus|Equal|Bracket(Left|Right)|Semicolon|Quote|Comma|Period|Slash|Backslash|IntlBackslash|Insert|Delete|Home|End|Page(Up|Down))$/;
function keysSet(of){ KMAP.of={}; KMAP.by={}; for(const k in of){ const v=of[k]; if(k!==v&&K_FREE.test(k)&&K_FREE.test(v)&&!KMAP.by[v]){ KMAP.of[k]=v; KMAP.by[v]=k; } }
  for(const v in KMAP.by) if(!KMAP.of[v]){ KMAP.of={}; KMAP.by={}; break; } }   /* a broken table: the standard keys */
const keyFor=k=>KMAP.of[k]||k;
function keyBind(k,to){ const of=Object.assign({},KMAP.of), was=keyFor(k), o=KMAP.by[to]||to; if(was===to) return; of[k]=to; of[o]=was; keysSet(of); try{ localStorage.setItem('volya_keys',JSON.stringify(KMAP.of)); }catch(err){} }
function keysReset(){ keysSet({}); try{ localStorage.removeItem('volya_keys'); }catch(err){} }
try{ keysSet(JSON.parse(localStorage.getItem('volya_keys')||'{}')||{}); }catch(err){}
for(const n of ['keydown','keyup']) window.addEventListener(n,e=>{ const k=KMAP.by[e.code]; if(!k||keyFix(e.target)||KMAP.ask) return; try{ Object.defineProperty(e,'code',{value:k,configurable:true}); }catch(err){} },true);
const K_NAME={Space:'Пробіл',ShiftLeft:'Shift',ShiftRight:'Shift праворуч',ControlLeft:'Ctrl',ControlRight:'Ctrl праворуч',AltLeft:'Alt',AltRight:'Alt праворуч',CapsLock:'Caps Lock',Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:'\'',Comma:',',Period:'.',Slash:'/',Backslash:'\\',PageUp:'Page Up',PageDown:'Page Down'};
const keyName=c=>K_NAME[c]||c.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Цифр. ');

let keyWords=()=>{};
