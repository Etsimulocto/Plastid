/* Plastid screen order and physical control simulator v0.2. Local only; no actual telephone or audio control. */
(()=>{'use strict';
const KEY='plastid-screen-layout-v2';
const DEFAULT_IDS=['Home','Dialer','Contacts','Messages','Recent Calls','Display','Sound','Settings'];
const OPTIONAL_IDS=['Diagnostics','Gallery'];
const ALL=[...DEFAULT_IDS,...OPTIONAL_IDS];
const DEFAULTS={screens:[...DEFAULT_IDS],labels:{},volume:60,brightness:70,ringtone:1,textSize:18,quickScreens:true};
const TONES=['Classic Ring','Soft Chime','Gentle Bell','Silent'];
let config={...DEFAULTS, screens:[...DEFAULT_IDS],labels:{}};
try {
 const parsed=JSON.parse(localStorage.getItem(KEY)||'null');
 if(parsed&&typeof parsed==='object'){
  config.screens=Array.isArray(parsed.screens)?[...new Set(parsed.screens.filter(x=>ALL.includes(x)))]:[...DEFAULT_IDS];
  config.labels=parsed.labels&&typeof parsed.labels==='object'?parsed.labels:{};
  for(const k of ['volume','brightness','ringtone','textSize'])if(Number.isFinite(Number(parsed[k])))config[k]=Number(parsed[k]);
 }
}catch(_){}
if(!config.screens.includes('Home'))config.screens.unshift('Home');
config.volume=Math.max(0,Math.min(100,config.volume));
config.brightness=Math.max(10,Math.min(100,config.brightness));
config.ringtone=Math.max(0,Math.min(TONES.length-1,config.ringtone|0));
config.textSize=Math.max(12,Math.min(28,config.textSize));
const host=window.plastidHost;
if(!host){console.warn('Plastid Screen Editor needs host bridge');return;}
let focus={},incoming=false,active=false,hangupConfirmUntil=0;
const safeName=id=>String(config.labels[id]||id).slice(0,28);
const save=()=>localStorage.setItem(KEY,JSON.stringify(config));
const notify=s=>{const live=document.querySelector('#plastid-screen-status');if(live)live.textContent=s;if(typeof host.toast==='function')host.toast(s)};
const current=()=>host.getPage();
const redraw=()=>host.redraw();
function screens(){return config.screens.slice()}
function show(id){
 if(!ALL.includes(id))return;
 host.showPage(id);redraw();const header=document.querySelector('#plastid-screen-current');if(header)header.textContent=safeName(id);
}
function cycle(step){
 const a=screens(),currentIndex=a.indexOf(current());
 const idx=currentIndex<0?0:currentIndex;
 show(a[(idx+step+a.length)%a.length]);
}
function adjust(k,delta){
 if(k==='ringtone')config.ringtone=(config.ringtone+delta+TONES.length)%TONES.length;
 else if(k==='textSize')config.textSize=Math.max(12,Math.min(28,config.textSize+delta));
 else config[k]=Math.max(k==='brightness'?10:0,Math.min(100,config[k]+delta));
 save();redraw();renderEditor();
 const value=k==='ringtone'?TONES[config.ringtone]:(config[k]+(k==='textSize'?' px':'%'));
 notify(k+' '+value+' (preview only)');
}
function left(dir){
 if(dir==='left')cycle(-1);
 else if(dir==='right')cycle(1);
 else if(dir==='up')adjust('volume',5);
 else if(dir==='down')adjust('volume',-5);
 else if(dir==='select'){
  if(incoming){incoming=false;active=true;hangupConfirmUntil=0;notify('Simulated call answered');}
  else if(active){
   if(Date.now()<hangupConfirmUntil){active=false;hangupConfirmUntil=0;notify('Simulated call ended')}
   else {hangupConfirmUntil=Date.now()+3500;notify('Click again to hang up (simulation)')}
  }else show('Dialer');
  redraw();
 }
}
function options(id){
 switch(id){
  case 'Home':return screens().filter(s=>s!=='Home');
  case 'Dialer':return ['Open dialer on PC','Demo incoming call'];
  case 'Contacts':return (host.getContacts()||[]).slice(0,10).map(x=>x.name||'Contact').concat(['Open contacts']);
  case 'Messages':return ['Open messages'];
  case 'Recent Calls':return ['Open call history'];
  case 'Display':return ['Brightness','Text size'];
  case 'Sound':return ['Volume','Ringtone'];
  case 'Settings':return ['Display','Sound','Open GUI editor'];
  case 'Diagnostics':return ['Open diagnostics'];
  default:return ['Open screen'];
 }
}
function right(dir){
 const page=current(),items=options(page);
 if(!items.length){if(dir==='select')show('Home');return;}
 let i=Math.min(focus[page]||0,items.length-1);
 if(dir==='up')focus[page]=(i-1+items.length)%items.length;
 else if(dir==='down')focus[page]=(i+1)%items.length;
 else if(dir==='left'||dir==='right'){
  const delta=dir==='right'?1:-1,chosen=items[i];
  if(page==='Display')adjust(chosen==='Text size'?'textSize':'brightness',delta*(chosen==='Text size'?1:5));
  else if(page==='Sound')adjust(chosen==='Ringtone'?'ringtone':'volume',delta*(chosen==='Ringtone'?1:5));
  else if(page==='Home')focus[page]=(i+delta+items.length)%items.length;
  else notify('Use Up/Down to choose, click to open');
 }
 else if(dir==='select'){
  const chosen=items[i];
  if(page==='Home')show(chosen);
  else if(page==='Settings'){
   if(chosen==='Open GUI editor')document.getElementById('plastid-screen-editor')?.scrollIntoView({behavior:'smooth'});
   else show(chosen);
  }else if(page==='Dialer'&&chosen==='Demo incoming call'){
   incoming=true;active=false;notify('Demo incoming call (not a real telephone call)');
  }else if(page==='Display'||page==='Sound')notify('Use Right joystick left/right to change '+chosen.toLowerCase());
  else {
   const tab={Dialer:'phone',Contacts:'phone',Messages:'messages','Recent Calls':'phone',Diagnostics:'diagnostics',Gallery:'overview'}[page];
   if(tab)host.switchTab(tab);
   notify('Open '+safeName(page)+' on PC');
  }
 }
 redraw();
}
function draw(ctx,w,h,page){
 if(!ALL.includes(page))return false;
 // A compact phone preview driven by the same saved order and labels as the editor.
 ctx.fillStyle=window.plastidScreenTheme?.bg||'#071724';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#12364b';ctx.fillRect(0,0,w,24);
 ctx.fillStyle=window.plastidScreenTheme?.color||'#e6f6ff';ctx.font='bold 11px sans-serif';
 ctx.fillText('PLASTID',9,16);
 ctx.fillStyle='#78d8d0';ctx.font='10px sans-serif';ctx.fillText('◀ screens ▶',w-92,16);
 ctx.fillStyle='#e9f6fa';ctx.font='bold '+Math.min(config.textSize+2,24)+'px sans-serif';ctx.fillText(safeName(page),9,55);
 const items=options(page),selected=focus[page]||0;
 const rows=Math.min(items.length,Math.max(1,Math.floor((h-101)/31)));
 let start=Math.max(0,selected-rows+1);
 for(let n=0;n<rows;n++){
  const j=start+n;if(j>=items.length)break;
  const y=68+n*31;
  ctx.fillStyle=j===selected?'#226d6c':'#193441';ctx.fillRect(8,y,w-16,27);
  ctx.strokeStyle=j===selected?'#8ae7dc':'#355469';ctx.strokeRect(8.5,y+.5,w-17,26);
  ctx.fillStyle='#e9f6fa';ctx.font='12px sans-serif';
  let name=items[j];
  if(page==='Home')name=safeName(name);
  if(page==='Display')name+=': '+(name==='Brightness'?config.brightness+'%':config.textSize+' px');
  if(page==='Sound')name+=': '+(name==='Volume'?config.volume+'%':TONES[config.ringtone]);
  while(ctx.measureText(name).width>w-37&&name.length>3)name=name.slice(0,-2)+'…';
  ctx.fillText(name,17,y+18);
 }
 if(page==='Dialer'&&(active||incoming)){
  ctx.fillStyle=active?'#7be0bc':'#f4bc64';ctx.font='bold 11px sans-serif';
  ctx.fillText(active?'DEMO CALL ACTIVE':'DEMO INCOMING CALL',9,h-43);
 }
 ctx.fillStyle='#9cbdc8';ctx.font='10px sans-serif';
 ctx.fillText('L: Screens/Volume     R: Choose',9,h-14);
 return true;
}
const style=document.createElement('style');
style.textContent='#plastid-screen-editor{margin:16px 0;padding:20px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}#plastid-screen-editor h2{margin:0 0 8px;font-size:1.2em}#plastid-screen-editor .screen-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px;border-bottom:1px solid var(--line)}#plastid-screen-editor .screen-row input[type=text]{min-width:120px;flex:1 1 130px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:7px;padding:8px;font:inherit}#plastid-screen-editor button{border:1px solid var(--line);background:#183544;color:#efffff;border-radius:7px;min-height:40px;padding:8px 11px}#plastid-screen-editor button:disabled{opacity:.38}#plastid-screen-editor .screen-row label{display:flex;align-items:center;gap:6px}#plastid-screen-editor .screen-row input[type=checkbox]{width:20px;height:20px}#plastid-screen-editor .screen-tools{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}#plastid-screen-editor .screen-help{color:var(--muted);margin:7px 0}';
document.head.appendChild(style);
const panel=document.createElement('section');
panel.id='plastid-screen-editor';panel.setAttribute('aria-label','Plastid screen and control editor');
panel.innerHTML='<h2>Screen & Controls Editor</h2><p class="screen-help">Pick the screens Mom sees with LEFT left/right. Rename, show/hide, or reorder below. RIGHT selects options within the open screen. All changes are local to this browser, and the telephone hardware is still simulated.</p><div class="screen-tools"><button data-act="back">◀ Previous screen</button><button data-act="forward">Next screen ▶</button><button data-act="incoming">Demo incoming call</button><button data-act="home">Go Home</button></div><div id="plastid-screen-rows"></div><div class="screen-tools"><button data-act="export">Export layout JSON</button><button data-act="import">Import layout JSON</button><button data-act="reset">Reset screen layout</button></div><input id="plastid-screen-import" type="file" accept=".json,application/json" hidden><p id="plastid-screen-status" role="status" aria-live="polite">Layout is saved automatically. No firmware flashing.</p>';
(document.querySelector('#plastid-editor')||document.querySelector('.shell')||document.body).insertAdjacentElement('afterend',panel);
function renderEditor(){
 const rows=panel.querySelector('#plastid-screen-rows');rows.replaceChildren();
 const ordered=[...config.screens,...ALL.filter(x=>!config.screens.includes(x))];
 for(const id of ordered){
  const row=document.createElement('div');row.className='screen-row';
  const cb=document.createElement('input');cb.type='checkbox';cb.checked=config.screens.includes(id);cb.disabled=id==='Home';
  cb.setAttribute('aria-label','Show '+id);
  cb.onchange=()=>{if(cb.checked){config.screens.push(id)}else {config.screens=config.screens.filter(x=>x!==id);if(current()===id)show('Home')}save();renderEditor();redraw()};
  const label=document.createElement('label');label.append(cb,document.createTextNode(' Show '));label.style.minWidth='70px';
  const name=document.createElement('input');name.type='text';name.maxLength=28;name.value=config.labels[id]||id;name.setAttribute('aria-label','Screen title for '+id);
  name.onchange=()=>{const t=name.value.trim();config.labels[id]=t||id;save();redraw()};
  const up=document.createElement('button');up.textContent='↑';up.title='Move earlier';up.disabled=!config.screens.includes(id)||config.screens.indexOf(id)===0;
  up.onclick=()=>{let i=config.screens.indexOf(id);if(i>0){[config.screens[i-1],config.screens[i]]=[config.screens[i],config.screens[i-1]];save();renderEditor();redraw()}};
  const down=document.createElement('button');down.textContent='↓';down.title='Move later';down.disabled=!config.screens.includes(id)||config.screens.indexOf(id)===config.screens.length-1;
  down.onclick=()=>{let i=config.screens.indexOf(id);if(i>=0&&i<config.screens.length-1){[config.screens[i+1],config.screens[i]]=[config.screens[i],config.screens[i+1]];save();renderEditor();redraw()}};
  const open=document.createElement('button');open.textContent='Preview';open.onclick=()=>show(id);
  row.append(label,name,up,down,open);rows.appendChild(row);
 }
}
function downloadLayout(){
 const a=document.createElement('a'),blob=new Blob([JSON.stringify({format:'PlastidScreensV2',...config},null,2)],{type:'application/json'});
 const u=URL.createObjectURL(blob);a.href=u;a.download='plastid-screen-layout.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),500);
}
panel.addEventListener('click',e=>{
 const button=e.target.closest('button[data-act]');if(!button)return;
 switch(button.dataset.act){
 case 'back':cycle(-1);break;case 'forward':cycle(1);break;
 case 'home':show('Home');break;
 case 'incoming':incoming=true;active=false;hangupConfirmUntil=0;notify('Demo incoming call — LEFT click answers');redraw();break;
 case 'export':downloadLayout();break;
 case 'import':panel.querySelector('#plastid-screen-import').click();break;
 case 'reset':if(confirm('Reset screen layout and quick-settings preview? Contacts and messages are unchanged.')){config={...DEFAULTS,screens:[...DEFAULT_IDS],labels:{}};save();show('Home');renderEditor()}break;
 }
});
panel.querySelector('#plastid-screen-import').addEventListener('change',async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try {
  if(file.size>30000)throw Error('Layout file is too large');
  const data=JSON.parse(await file.text());
  if(data.format!=='PlastidScreensV2'||!Array.isArray(data.screens))throw Error('Not a Plastid screen layout');
  const ids=[...new Set(data.screens.filter(x=>ALL.includes(x)))];
  if(!ids.includes('Home'))ids.unshift('Home');
  if(ids.length<1)throw Error('No valid screens');
  config.screens=ids;
  config.labels={};
  for(const id of ALL)if(typeof data.labels?.[id]==='string')config.labels[id]=data.labels[id].slice(0,28);
  for(const k of ['volume','brightness','ringtone','textSize'])if(Number.isFinite(Number(data[k])))config[k]=Number(data[k]);
  config.volume=Math.max(0,Math.min(100,config.volume));
  config.brightness=Math.max(10,Math.min(100,config.brightness));
  config.ringtone=Math.max(0,Math.min(TONES.length-1,config.ringtone|0));
  config.textSize=Math.max(12,Math.min(28,config.textSize));
  save();renderEditor();show('Home');notify('Screen layout imported');
 }catch(err){alert('Import failed: '+err.message)}finally{e.target.value=''}
});
window.plastidScreenEditor={left,right,draw,cycle,show,screens,config};
renderEditor();redraw();
})();