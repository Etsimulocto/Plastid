/* Plastid multi-tap composer: browser-only text input, works with physical USB keypad or virtual keypad. */
(()=>{'use strict';
const field=document.querySelector('#messageText');
const status=document.querySelector('#multiTapStatus');
const startBtn=document.querySelector('#multiTapStart');
const backBtn=document.querySelector('#multiTapBackspace');
const doneBtn=document.querySelector('#multiTapDone');
if(!field||!status||!startBtn||!backBtn||!doneBtn)return;
const GROUPS={'2':'abc','3':'def','4':'ghi','5':'jkl','6':'mno','7':'pqrs','8':'tuv','9':'wxyz','1':'.,?!','*':".,?!'@-"};
const MODES=['abc','ABC','123'];
const WINDOW_MS=1050;
let active=false,mode=0,pending=null,internal=false;
function commit(){pending=null;show();}
function show(detail=''){
 const m=MODES[mode];
 status.textContent=active?('KEYPAD TEXT ON · '+m+(detail?' · '+detail:'')+' · tap same key repeatedly to cycle letters; pause to accept'):('KEYPAD TEXT OFF · use Start keypad typing to compose');
 startBtn.disabled=active;doneBtn.disabled=!active;backBtn.disabled=!active;
 const preview=document.querySelector('#multiTapPreview');if(preview)preview.textContent=field.value||'Your typed message will appear here.';
}
function insert(s){
 internal=true;
 const start=field.selectionStart??field.value.length,end=field.selectionEnd??field.value.length;
 field.setRangeText(s,start,end,'end');
 field.dispatchEvent(new Event('input',{bubbles:true}));
 internal=false;
 return start;
}
function replacePending(s){
 if(!pending)return insert(s);
 internal=true;
 field.setRangeText(s,pending.pos,pending.pos+1,'end');
 field.dispatchEvent(new Event('input',{bubbles:true}));
 internal=false;
 return pending.pos;
}
function cycleGroup(k,group){
 const stamp=Date.now();
 const reuse=pending&&pending.key===k&&stamp-pending.time<WINDOW_MS&&field.selectionStart===pending.pos+1&&field.selectionEnd===pending.pos+1;
 const index=reuse?(pending.index+1)%group.length:0;
 const ch=group[index];
 const pos=reuse?replacePending(ch):insert(ch);
 pending={key:k,index,pos,time:stamp};
 show('last '+ch);
}
function handle(key){
 if(!active)return false;
 if(!/^[0-9*#]$/.test(key))return false;
 if(key==='#'){commit();mode=(mode+1)%MODES.length;show('mode '+MODES[mode]);return true;}
 if(mode===2){commit();insert(key==='0'?' ':key);show('last '+(key==='0'?'space':key));return true;}
 if(key==='0'){commit();insert(' ');show('space');return true;}
 let group=GROUPS[key];if(!group)return true;
 if(mode===1)group=group.toUpperCase();
 cycleGroup(key,group);return true;
}
function activate(){
 active=true;pending=null;mode=0;
 const tab=document.querySelector('.tab[data-tab="messages"]');
 if(tab&&!tab.classList.contains('active'))tab.click();
 field.focus();show('ready to type');
}
function deactivate(){active=false;pending=null;show();}
function backspace(){
 if(!active)return;
 commit();const start=field.selectionStart??field.value.length,end=field.selectionEnd??field.value.length;
 if(start===end&&start===0)return;
 internal=true;
 field.setRangeText('',start===end?start-1:start,end,'end');
 field.dispatchEvent(new Event('input',{bubbles:true}));internal=false;
 show('deleted');
}
field.addEventListener('input',()=>{if(!internal)pending=null;show();});
field.addEventListener('click',()=>{pending=null;});
field.addEventListener('keydown',()=>{pending=null;});
startBtn.addEventListener('click',activate);
doneBtn.addEventListener('click',deactivate);
backBtn.addEventListener('click',backspace);
window.plastidMultiTap={handle,activate,deactivate,backspace,reset:()=>{pending=null;show();},isActive:()=>active};
show();
})();