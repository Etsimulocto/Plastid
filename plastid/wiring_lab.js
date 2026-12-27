/* Plastid wiring workbench: local editor, no device control. */
(()=>{'use strict';
const KEY='plastid-wiring-plan-v1';
const groups=[
 ['TFT SPI display + microSD','TFT',['SCK','MOSI','MISO','CS','DC','RST','BL','SD_CS']],
 ['Touchscreen — not wired','TOUCH',['T_IRQ','T_DO','T_DIN','T_CS','T_CLK']],
 ['3x4 telephone keypad','KEY',['ROW1','ROW2','ROW3','ROW4','COL1','COL2','COL3']],
 ['LEFT joystick: screens, volume, call','LEFT',['VRx','VRy','SW']],
 ['RIGHT joystick: navigation, OK','RIGHT',['VRx','VRy','SW']],
 ['Optional 8-channel breakout','ADC',['SDA','SCL']]
];
const verifiedPins={'TFT:SCK':12,'TFT:MOSI':11,'TFT:MISO':13,'TFT:CS':14,'TFT:DC':15,'TFT:RST':16,'KEY:COL1':4,'KEY:COL2':5,'KEY:COL3':6,'KEY:ROW1':7,'KEY:ROW2':8,'KEY:ROW3':9,'KEY:ROW4':10};
const tftPins=[['T_IRQ','Touch interrupt','Not wired'],['T_DO','Touch SPI out','Not wired'],['T_DIN','Touch SPI in','Not wired'],['T_CS','Touch select','Not wired'],['T_CLK','Touch clock','Not wired'],['SDO (MISO)','TFT SPI output','GPIO13 · tested'],['LED','Backlight','3V3 · working'],['SCK','TFT SPI clock','GPIO12 · tested'],['SDI (MOSI)','TFT SPI input','GPIO11 · tested'],['DC','Data / command','GPIO15 · tested'],['RESET','Display reset','GPIO16 · tested'],['CS','Display select','GPIO14 · tested'],['GND','Ground','GND'],['VCC','Display power','3V3']];
const keypadPins=[['COL1',1,4],['COL2',2,5],['COL3',3,6],['ROW1',4,7],['ROW2',5,8],['ROW3',6,9],['ROW4',7,10]];
const keypadKeys=[['1',1,4],['2',2,4],['3',3,4],['4',1,5],['5',2,5],['6',3,5],['7',1,6],['8',2,6],['9',3,6],['*',1,7],['0',2,7],['#',3,7]];
const measuredKeys=new Set(['1','2','3','4','7','*','#']);
const adc=new Set([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20]);
const caution={0:'boot strap',19:'USB D-',20:'USB D+',35:'octal PSRAM',36:'octal PSRAM',37:'octal PSRAM',45:'boot strap',46:'strap and input restrictions',48:'RGB LED'};
const available=[...Array(22).keys(),35,36,37,38,39,40,41,42,43,44,45,46,47,48];
function initial(){return {format:'PlastidWiringV1',rows:groups.flatMap(g=>g[2].map(sig=>{const id=g[1]+':'+sig,v=verifiedPins[id];return {id,group:g[1],signal:sig,gpio:v===undefined?'':String(v),color:'',status:v===undefined?'Planned':'Tested',notes:v===undefined?'':'Bench-tested 2026-12-27'};})),supplies:{TFT:'VCC→3V3, LED→3V3, GND→GND (tested on this module)'},comments:''};}
let state=initial();
try{const raw=JSON.parse(localStorage.getItem(KEY)||'null');if(raw?.format===state.format&&Array.isArray(raw.rows)){const m=new Map(raw.rows.map(x=>[x.id,x]));state.rows=state.rows.map(x=>{let p=m.get(x.id);return p?{...x,gpio:available.includes(Number(p.gpio))&&p.gpio!==''?String(p.gpio):'',color:String(p.color||'').slice(0,32),status:['Planned','Wired','Tested'].includes(p.status)?p.status:'Planned',notes:String(p.notes||'').slice(0,180)}:x});state.supplies=raw.supplies||{};state.comments=String(raw.comments||'').slice(0,4000)}}catch(e){}
// Keep every saved note/assignment. Only fill formerly blank confirmed GPIOs.
for(const r of state.rows){if(r.gpio===''&&verifiedPins[r.id]!==undefined){r.gpio=String(verifiedPins[r.id]);r.status='Tested';if(!r.notes)r.notes='Bench-tested 2026-12-27';}}
const root=document.querySelector('#page-wiring');if(!root)return;
const escapeHTML=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const style=document.createElement('style');style.textContent='#page-wiring .wirebox{padding:12px;border:1px solid var(--line);border-radius:10px;margin-top:14px}#page-wiring .wire-scroll{overflow-x:auto}#page-wiring table{border-collapse:collapse;width:100%;min-width:850px}#page-wiring td,#page-wiring th{border-bottom:1px solid var(--line);padding:7px;text-align:left}#page-wiring input,#page-wiring select,#page-wiring textarea{background:var(--bg);border:1px solid var(--line);color:var(--text);padding:7px;border-radius:6px;font:inherit}#page-wiring input[type=text]{width:100%;min-width:100px}#page-wiring .wire-warn{border:1px solid #dca958;padding:12px;border-radius:8px;color:#ffe1ac;margin:12px 0}#page-wiring .wire-actions{display:flex;flex-wrap:wrap;gap:9px;margin:12px 0}#page-wiring .wire-actions button{min-height:42px;padding:9px;border:1px solid var(--line);background:var(--panel2);color:var(--text);border-radius:8px}#page-wiring textarea{width:100%;min-height:85px}#page-wiring .wire-note{color:var(--muted);font-size:.88em}';
document.head.append(style);
root.innerHTML=`<div class="row between"><h2>Pinout & Wiring</h2><span class="tag">PHONE REV 0 · VERIFIED BENCH</span></div>
<p class="wire-note">ESP32-S3 N16R8 Phone, physical 3×4 keypad and red 2.4-inch TFT. The display's PCB is labeled 240×320 and operates as 320×240 landscape with the ILI9341 driver. The controller's exact chip marking was not inspected.</p>
<div class="wirebox"><h3>Hardware milestone · December 27, 2026</h3>
<p>✅ Physical keypad: all 12 keys. ✅ TFT: backlight, SPI graphics and USB text-page synchronization. ✅ Firmware v0.6 tested on the Phone. ⚠ v0.7 visual-theme firmware committed but not physically verified.</p>
<p><b>Tomorrow (Dec 28):</b> wire/test TFT touch. <b>December 30:</b> mini joysticks expected; their pins and interface remain unassigned until inspection.</p>
<p class="wire-note">Touch, navigation switches, microSD, modem and battery remain unverified. This record does not flash firmware or test the physical circuit.</p></div>
<div class="wirebox"><h3>Actual 14-pin TFT header · rear photo, top to bottom</h3>
<p class="wire-note">T_IRQ, T_DO, T_DIN, T_CS, T_CLK currently disconnected. SPI signal sharing for touch is possible but not yet confirmed.</p>
<div class="wire-scroll"><table style="min-width:650px"><thead><tr><th>PCB pin</th><th>Signal</th><th>Current wiring</th></tr></thead><tbody id="tft-pin-body"></tbody></table></div>
<div class="wire-actions"><button id="wire-apply-verified">Restore verified TFT + keypad GPIO map</button></div>
<p class="wire-note">Restores only bench-tested signal assignments to this browser's wiring plan, never changing the ESP32. Existing conflicting assignments require confirmation.</p></div>
<div class="wire-warn">⚠ <b>ESP32-S3 GPIO labels are NOT physically sequential.</b> Follow the board silkscreen, not adjacent header positions. TFT VCC and LED connect to 3V3 on the tested module; BL is not an ESP32 GPIO. Touch and SD_CS are unassigned. Use 3.3V logic, never 5V GPIO inputs.</div>
<p><b>LEFT:</b> screens / volume / call. <b>RIGHT:</b> menu / OK. Both physical mini joysticks arrive December 30; keep GPIO assignments open.</p>
<div class="wirebox"><h3>Physical 8-pin telephone keypad · tested connector map</h3><p class="wire-note">Rear connector left-to-right in the tested orientation. Passive matrix; no VCC/GND. Contact 8 unused. All twelve keys pressed successfully.</p>
<div class="wire-scroll"><table style="min-width:650px"><thead><tr><th>Contact</th><th>Signal</th><th>ESP32 GPIO</th></tr></thead><tbody id="keypad-pin-body"></tbody></table></div><h4>Continuity map</h4>
<div class="wire-scroll"><table style="min-width:650px"><thead><tr><th>Key</th><th>Contacts shorted</th><th>Evidence</th></tr></thead><tbody id="keypad-key-body"></tbody></table></div><div class="wire-actions"><button id="keypad-apply">Restore tested keypad GPIO4–10</button></div></div>
<div id="wiring-sections"></div><div class="wirebox"><h3>Power and common ground</h3><div id="wiring-power"></div><h3>Assembly notes</h3><textarea id="wiring-comments" placeholder="Measurements and future touch / mini joystick wiring..."></textarea></div>
<div class="wirebox"><h3>Assignment audit</h3><div id="wiring-audit" aria-live="polite"></div></div>
<div class="wirebox"><h3>Pin cautions</h3><p>GPIO1–10 are ADC1-capable but 4–10 are currently taken by the keypad. GPIO19/20 native USB; GPIO0/45/46 boot straps; GPIO35–37 octal PSRAM; GPIO48 often RGB LED; GPIO43/44 possible UART.</p><p class="wire-note">Touch SPI clock/data could share TFT SPI after verification; duplicate GPIO warnings may be legitimate for SPI bus pins but CS must be distinct.</p></div>
<div class="wire-actions"><button id="wire-export">Export JSON</button><button id="wire-csv">Export CSV</button><button id="wire-import">Import JSON</button><button id="wire-reset">Reset plan</button><input id="wire-file" type="file" accept=".json,application/json" hidden></div><p class="wire-note" id="wire-save-state">Browser-local wiring plan; export JSON for backup.</p>`;
const $=s=>root.querySelector(s);
$('#tft-pin-body').innerHTML=tftPins.map(([a,b,c])=>'<tr><td>'+escapeHTML(a)+'</td><td>'+escapeHTML(b)+'</td><td>'+escapeHTML(c)+'</td></tr>').join('');
function restorePins(ids){
 const desired=new Set(ids);
 const outsiders=state.rows.filter(r=>!desired.has(r.id)&&r.gpio!==''&&ids.some(id=>String(verifiedPins[id])===r.gpio));
 if(outsiders.length){alert('Resolve existing conflicts before restoring: '+outsiders.map(r=>r.id+' GPIO'+r.gpio).join(', '));return;}
 const changes=state.rows.filter(r=>desired.has(r.id)&&r.gpio!==''&&r.gpio!==String(verifiedPins[r.id]));
 if(changes.length&&!confirm('Replace '+changes.length+' saved GPIO assignments with bench-tested wiring?'))return;
 for(const r of state.rows.filter(r=>desired.has(r.id))){r.gpio=String(verifiedPins[r.id]);r.status='Tested';if(!r.notes)r.notes='Bench-tested 2026-12-27';}
 save();render();
}
$('#wire-apply-verified').onclick=()=>restorePins(Object.keys(verifiedPins));
$('#keypad-pin-body').innerHTML=keypadPins.map(([signal,pin,gpio])=>'<tr><td>'+pin+'</td><td>'+signal+'</td><td>GPIO'+gpio+' (tested)</td></tr>').join('')+'<tr><td>8</td><td>Likely NC; unverified</td><td>Leave disconnected</td></tr>';
$('#keypad-key-body').innerHTML=keypadKeys.map(([key,a,b])=>'<tr><td>'+key+'</td><td>'+a+' ↔ '+b+'</td><td>'+(measuredKeys.has(key)?'Measured':'Inferred from matrix')+'</td></tr>').join('');
$('#keypad-apply').onclick=()=>restorePins(Object.keys(verifiedPins).filter(id=>id.startsWith('KEY:')));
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
   if(group==='KEY'){const p=keypadPins.find(p=>p[0]===r.signal);if(p)sig.textContent=r.signal+' · contact '+p[1];}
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