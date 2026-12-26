/* Plastid wiring workbench: local editor, no device control. */
(()=>{'use strict';
const KEY='plastid-wiring-plan-v1';
const groups=[
 ['TFT SPI + SD','TFT',['SCK','MOSI','MISO','CS','DC','RST','BL','SD_CS']],
 ['3x4 telephone keypad','KEY',['ROW1','ROW2','ROW3','ROW4','COL1','COL2','COL3']],
 ['LEFT joystick: screens, volume, call','LEFT',['VRx','VRy','SW']],
 ['RIGHT joystick: navigation, OK','RIGHT',['VRx','VRy','SW']],
 ['Optional 8-channel breakout','ADC',['SDA','SCL']]
];
const adc=new Set([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20]);
const caution={0:'boot strap',19:'USB D-',20:'USB D+',35:'octal PSRAM',36:'octal PSRAM',37:'octal PSRAM',45:'boot strap',46:'strap and input restrictions',48:'RGB LED'};
const available=[...Array(22).keys(),35,36,37,38,39,40,41,42,43,44,45,46,47,48];
function initial(){return {format:'PlastidWiringV1',rows:groups.flatMap(g=>g[2].map(sig=>({id:g[1]+':'+sig,group:g[1],signal:sig,gpio:'',color:'',status:'Planned',notes:''}))),supplies:{},comments:''};}
let state=initial();
try{const raw=JSON.parse(localStorage.getItem(KEY)||'null');if(raw?.format===state.format&&Array.isArray(raw.rows)){const m=new Map(raw.rows.map(x=>[x.id,x]));state.rows=state.rows.map(x=>{let p=m.get(x.id);return p?{...x,gpio:available.includes(Number(p.gpio))&&p.gpio!==''?String(p.gpio):'',color:String(p.color||'').slice(0,32),status:['Planned','Wired','Tested'].includes(p.status)?p.status:'Planned',notes:String(p.notes||'').slice(0,180)}:x});state.supplies=raw.supplies||{};state.comments=String(raw.comments||'').slice(0,4000)}}catch(e){}
const root=document.querySelector('#page-wiring');if(!root)return;
const escapeHTML=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const style=document.createElement('style');style.textContent='#page-wiring .wirebox{padding:12px;border:1px solid var(--line);border-radius:10px;margin-top:14px}#page-wiring .wire-scroll{overflow-x:auto}#page-wiring table{border-collapse:collapse;width:100%;min-width:850px}#page-wiring td,#page-wiring th{border-bottom:1px solid var(--line);padding:7px;text-align:left}#page-wiring input,#page-wiring select,#page-wiring textarea{background:var(--bg);border:1px solid var(--line);color:var(--text);padding:7px;border-radius:6px;font:inherit}#page-wiring input[type=text]{width:100%;min-width:100px}#page-wiring .wire-warn{border:1px solid #dca958;padding:12px;border-radius:8px;color:#ffe1ac;margin:12px 0}#page-wiring .wire-actions{display:flex;flex-wrap:wrap;gap:9px;margin:12px 0}#page-wiring .wire-actions button{min-height:42px;padding:9px;border:1px solid var(--line);background:var(--panel2);color:var(--text);border-radius:8px}#page-wiring textarea{width:100%;min-height:85px}#page-wiring .wire-note{color:var(--muted);font-size:.88em}';
document.head.append(style);
root.innerHTML='<div class="row between"><h2>Pinout & Wiring</h2><span class="tag">PHONE REV 0 · EDITABLE</span></div><p class="wire-note">Large ESP32-S3-WROOM-1 Phone controller (reported 16 MB flash / 8 MB PSRAM), 2.4 inch SPI 240x320 display, two analog joysticks, keypad, optional ADC breakout. Exact board variant and TFT controller still require verification.</p><div class="wire-warn">⚠ This is a planning register, NOT a verified schematic. GPIOs start unassigned. Check the actual board silkscreen, power rails, module voltage, and pin order before wiring. ESP32-S3 GPIO is 3.3 V only; 5 V inputs can damage it. The editor never flashes firmware or opens a COM port.</div><p><b>LEFT:</b> left/right changes screens; up/down volume; click calls. <b>RIGHT:</b> navigate and click OK. <b>KEYPAD:</b> 4 rows + 3 columns.</p><div id="wiring-sections"></div><div class="wirebox"><h3>Power & common ground notes</h3><div id="wiring-power"></div><h3>Assembly notes</h3><textarea id="wiring-comments" placeholder="Measured voltages, board silkscreen labels, wire routing, test observations..."></textarea></div><div class="wirebox"><h3>Assignment audit</h3><div id="wiring-audit" aria-live="polite"></div></div><div class="wirebox"><h3>Pin cautions</h3><p>GPIO 1–10: ADC1 analog candidates. GPIO 11–20: ADC2 (avoid using 19/20 while native USB is active). GPIO 0, 45, 46: boot-strapping. GPIO 35–37: avoid on 16 MB / 8 MB octal-PSRAM variants. GPIO 48: usually RGB LED. GPIO 43/44: may be UART.</p><p class="wire-note">GPIO number is NOT the physical pin position. SPI clock/data can be shared with microSD only after confirming the module pinout. All other duplicate assignments are flagged.</p></div><div class="wire-actions"><button id="wire-export">Export JSON</button><button id="wire-csv">Export CSV</button><button id="wire-import">Import JSON</button><button id="wire-reset">Reset plan</button><input id="wire-file" type="file" accept=".json,application/json" hidden></div><p class="wire-note" id="wire-save-state">Saved locally in this browser; export JSON for backup.</p>';
const $=s=>root.querySelector(s);
const save=()=>{localStorage.setItem(KEY,JSON.stringify(state));audit();$('#wire-save-state').textContent='Saved locally: '+new Date().toLocaleString()+' · No hardware changes.'};
function audit(){
 const warnings=[],seen=new Map();let count=0;
 for(const r of state.rows){if(r.gpio==='')continue;count++;const n=Number(r.gpio);
  if(!seen.has(n))seen.set(n,[]);seen.get(n).push(r.id);
  if((r.signal==='VRx'||r.signal==='VRy')&&!adc.has(n))warnings.push(r.id+': GPIO'+n+' is not an ADC-capable pin');
  if((r.signal==='VRx'||r.signal==='VRy')&&n>10&&n<=20)warnings.push(r.id+': GPIO'+n+' uses ADC2; prefer ADC1 GPIO1–10');
  if(caution[n])warnings.push('GPIO'+n+': '+caution[n]+' ('+r.id+')');
  if(n===43||n===44)warnings.push('GPIO'+n+' often serves UART, review '+r.id);
 }
 for(const [pin,signals] of seen)if(signals.length>1)warnings.push('GPIO'+pin+' duplicated: '+signals.join(', ')+' (share only if verified)');
 $('#wiring-audit').innerHTML='<p>'+count+' of '+state.rows.length+' signal GPIOs assigned.</p>'+(warnings.length?'<ul>'+warnings.map(x=>'<li style="color:#ffd28e">'+escapeHTML(x)+'</li>').join('')+'</ul>':'<p style="color:#9de17e">No automatic conflicts detected. Not an electrical verification.</p>');
}
function render(){
 const target=$('#wiring-sections');target.replaceChildren();
 for(const [label,group] of groups){
  const box=document.createElement('div');box.className='wirebox';const title=document.createElement('h3');title.textContent=label;box.append(title);
  const scroll=document.createElement('div');scroll.className='wire-scroll';const table=document.createElement('table');
  table.innerHTML='<thead><tr><th>Signal</th><th>ESP32 GPIO</th><th>Wire color</th><th>Status</th><th>Connector / test notes</th></tr></thead>';
  const body=document.createElement('tbody');
  for(const r of state.rows.filter(x=>x.group===group)){
   const tr=document.createElement('tr');const sig=document.createElement('td');sig.textContent=r.signal;
   const pin=document.createElement('select');pin.setAttribute('aria-label',r.id+' ESP32 GPIO');pin.innerHTML='<option value="">Unassigned</option>'+available.map(n=>'<option value="'+n+'">GPIO'+n+(caution[n]?' ⚠':'')+'</option>').join('');pin.value=r.gpio;pin.onchange=()=>{r.gpio=pin.value;save()};
   const col=document.createElement('input');col.type='text';col.maxLength=32;col.placeholder='blue, red…';col.value=r.color;col.onchange=()=>{r.color=col.value;save()};
   const status=document.createElement('select');status.innerHTML='<option>Planned</option><option>Wired</option><option>Tested</option>';status.value=r.status;status.onchange=()=>{r.status=status.value;save()};
   const notes=document.createElement('input');notes.type='text';notes.maxLength=180;notes.placeholder='actual pin label / measurement';notes.value=r.notes;notes.onchange=()=>{r.notes=notes.value;save()};
   for(const el of [sig,pin,col,status,notes]){const td=el===sig?sig:document.createElement('td');if(el!==sig)td.append(el);tr.append(td)}
   body.append(tr);
  }
  table.append(body);scroll.append(table);box.append(scroll);target.append(box);
 }
 const power=$('#wiring-power');power.replaceChildren();
 for(const [label,id] of groups){const line=document.createElement('label');line.style.display='block';line.style.margin='8px 0';line.textContent=label+' supply / GND: ';const entry=document.createElement('input');entry.type='text';entry.style.width='min(100%,450px)';entry.maxLength=250;entry.placeholder='Unverified voltage / common ground';entry.value=String(state.supplies[id]||'');entry.onchange=()=>{state.supplies[id]=entry.value;save()};line.append(entry);power.append(line)}
 $('#wiring-comments').value=state.comments;$('#wiring-comments').onchange=e=>{state.comments=e.target.value.slice(0,4000);save()};audit();
}
function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
$('#wire-export').onclick=()=>download('plastid-wiring-plan.json',JSON.stringify(state,null,2),'application/json');
$('#wire-csv').onclick=()=>{const lines=[['Component','Signal','GPIO','Wire color','Status','Notes'],...state.rows.map(r=>[r.group,r.signal,r.gpio,r.color,r.status,r.notes])];download('plastid-wiring-plan.csv',lines.map(arr=>arr.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n'),'text/csv')};
$('#wire-import').onclick=()=>$('#wire-file').click();
$('#wire-file').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>100000)throw Error('File too large');const v=JSON.parse(await file.text());if(v.format!==state.format||!Array.isArray(v.rows))throw Error('Not a Plastid wiring plan');const m=new Map(v.rows.map(x=>[x.id,x]));state.rows=state.rows.map(row=>{const item=m.get(row.id);if(!item)return row;return {...row,gpio:available.includes(Number(item.gpio))&&String(item.gpio)!==''?String(item.gpio):'',color:String(item.color||'').slice(0,32),status:['Planned','Wired','Tested'].includes(item.status)?item.status:'Planned',notes:String(item.notes||'').slice(0,180)}});state.supplies=v.supplies||{};state.comments=String(v.comments||'').slice(0,4000);save();render()}catch(error){alert('Import failed: '+error.message)}e.target.value=''};
$('#wire-reset').onclick=()=>{if(confirm('Reset pinout assignments? Export your current wiring plan first if needed.')){state=initial();save();render()}};
render();
})();