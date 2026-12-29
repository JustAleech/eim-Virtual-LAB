/* --- script-block-7 --- */
(()=>{
const $=id=>document.getElementById(id);
// terminal: [label, wire type]
const W={fire:{P:['Positive +','#d93b3b'],M:['Negative −','#222'],L:['AC line','#b8651b'],N:['AC neutral','#1f7bdc']},
cctv:{E:['Ethernet','#1f7bdc'],A:['AC power','#e07b12'],V:['HDMI','#8b3fd1'],S:['SATA','#555']}};
const pm=(...p)=>p.flatMap(x=>[[x+'+','P'],[x+'−','M']]);
const D={fire:{ac:['AC supply 230 V',[['L','L'],['N','N']]],panel:['Fire alarm panel',[['L','L'],['N','N'],...pm('IDC','NAC','BAT')]],batt:['Backup battery',pm('')],smoke:['Smoke detector',pm('IN','OUT')],heat:['Heat detector',pm('IN','OUT')],mcp:['Manual call point',pm('IN','OUT')],horn:['Horn / sounder',pm('IN','OUT')],strobe:['Strobe light',pm('IN','OUT')],eol:['End-of-line resistor',pm('')]},
cctv:{ac:['AC supply 230 V',[['AC OUT','A']]],ups:['UPS',[['AC IN','A'],['AC OUT','A']]],sw:['PoE switch',[['AC','A'],['P1','E'],['P2','E'],['P3','E'],['P4','E'],['UPLINK','E'],['LAN','E']]],cam:['IP camera',[['PoE LAN','E']]],nvr:['NVR',[['AC','A'],['LAN','E'],['HDMI','V'],['SATA','S']]],hdd:['Hard drive',[['SATA','S']]],mon:['Monitor',[['AC','A'],['HDMI','V']]],router:['Router',[['AC','A'],['LAN','E']]]}};
const SAMPLE={fire:['ac panel batt smoke heat mcp eol horn strobe eol','0.0-1.0 0.1-1.1 1.6-2.0 1.7-2.1 1.2-3.0 1.3-3.1 3.2-4.0 3.3-4.1 4.2-5.0 4.3-5.1 5.2-6.0 5.3-6.1 1.4-7.0 1.5-7.1 7.2-8.0 7.3-8.1 8.2-9.0 8.3-9.1'],
cctv:['ac ups sw cam cam nvr hdd mon router','0.0-1.0 1.1-2.0 1.1-5.0 1.1-7.0 1.1-8.0 3.0-2.1 4.0-2.2 2.5-5.1 2.6-8.1 5.2-7.1 5.3-6.0']};
let bends=[];let k='fire',dev=[],wires=[],wire='P',start=null,sel=null,zoom=1,alarm=null,silenced=false,acOff=false,night=false,motion=0,pan={},seq=1;
let real=true;
const T=(t,y=26,z=13)=>'<text x="30" y="'+y+'" font-size="'+z+'" font-weight="bold" text-anchor="middle" stroke="none" fill="#142f43">'+t+'</text>';
const BOX='<rect x="8" y="6" width="44" height="32"/>',CIR='<circle cx="30" cy="22" r="17"/>';
const SYM={ac:CIR+'<path d="M19 22q5-11 11 0t11 0"/>',panel:BOX+T('FACP'),batt:'<path d="M5 22h16M21 8v28M28 15v14M35 8v28M42 15v14M42 22h13"/>',smoke:CIR+T('S'),heat:CIR+T('H'),mcp:BOX+T('F'),horn:'<path d="M10 16h12l18-11v34L22 28H10z"/>',strobe:CIR+T('V'),eol:'<path d="M3 22h9l4-9 7 18 7-18 7 18 7-18 4 9h9"/>'+T('EOL',43,9),
ups:BOX+T('UPS'),sw:BOX+T('PoE'),cam:'<path d="M6 12h32v20H6zM38 18l16-8v24l-16-8"/>',nvr:BOX+T('NVR'),hdd:'<ellipse cx="30" cy="11" rx="18" ry="6"/><path d="M12 11v22c0 8 36 8 36 0V11"/>',mon:'<path d="M8 6h44v28H8zM30 34v7M18 41h24"/>',router:CIR+T('R')};
const led=x=>'<circle cx="'+x+'" cy="32" r="2.5" fill="#35e07a"/>',body=(c,h='')=>'<rect x="5" y="7" width="50" height="31" rx="5" fill="'+c+'" stroke="#1b2b38" stroke-width="2"/>'+h;
const REAL={ac:body('#eee','<path d="M22 17v9M38 17v9" stroke="#222" stroke-width="4"/>'),panel:body('#c62828','<rect x="12" y="12" width="36" height="12" fill="#9ff0b0"/>'+led(14)),batt:body('#263238','<path d="M14 7V3h7v4M39 7V3h7v4" stroke="#d93b3b" stroke-width="3"/>'+T('12V',28,12).replace('#142f43','#fff')),
smoke:'<ellipse cx="30" cy="24" rx="26" ry="15" fill="#f4f4ee" stroke="#777"/><ellipse cx="30" cy="20" rx="14" ry="7" fill="#d5d5cd"/><circle cx="46" cy="27" r="2" fill="#e22"/>',heat:'<ellipse cx="30" cy="24" rx="26" ry="15" fill="#eee" stroke="#777"/><circle cx="30" cy="22" r="7" fill="#b8792f"/>',mcp:body('#d32f2f','<rect x="19" y="13" width="22" height="18" fill="#fff"/>'),horn:body('#c62828','<circle cx="30" cy="22" r="11" fill="#3a0d0d"/>'),strobe:body('#c62828','<ellipse cx="30" cy="22" rx="14" ry="10" fill="#fff8d0"/>'),eol:'<path d="M2 22h56" stroke="#999" stroke-width="2"/><rect x="17" y="15" width="26" height="14" rx="6" fill="#d9b98a"/><path d="M23 15v14M29 15v14M35 15v14" stroke="#7a3b10" stroke-width="3"/>',
ups:body('#222',led(14)+led(23)),sw:body('#37474f','<path d="M11 20h6M21 20h6M31 20h6M41 20h6" stroke="#ddd" stroke-width="7"/>'+led(12)),cam:'<rect x="8" y="12" width="34" height="20" rx="8" fill="#eceff1" stroke="#555"/><circle cx="44" cy="22" r="11" fill="#222"/><circle cx="44" cy="22" r="5" fill="#4aa3df"/><path d="M20 32l-6 10" stroke="#777" stroke-width="4"/>',nvr:body('#1c1c1c','<path d="M12 17h24" stroke="#666" stroke-width="3"/>'+led(46)),hdd:body('#9aa4ab','<circle cx="27" cy="22" r="12" fill="#dde3e7"/><circle cx="27" cy="22" r="3" fill="#555"/>'),mon:'<rect x="6" y="3" width="48" height="31" fill="#1565a8" stroke="#111" stroke-width="3"/><path d="M30 34v6M18 41h24" stroke="#111" stroke-width="3"/>',router:body('#263238',led(14)+led(24)+'<path d="M15 7L9 0M45 7l6-7" stroke="#111" stroke-width="3"/>')};
const icon=t=>'<svg viewBox="0 0 60 46" width="72" height="55" style="pointer-events:none" aria-hidden="true" '+(real?'>'+REAL[t]:'fill="none" stroke="#142f43" stroke-width="2">'+SYM[t])+'</svg>';
const multi=d=>d.t==='ac'||d.t==='ups';
const key=(d,i)=>d.id+':'+i;
function add(t,x,y){const n=dev.length;dev.push({id:seq++,t,x:x??20+(n%5)*220,y:y??20+(Math.floor(n/5)%2)*330});draw();}
function nets(extra){ // union-find over wires plus internal links
 const p={},f=a=>p[a]&&p[a]!==a?p[a]=f(p[a]):a,u=(a,b)=>{p[f(a)]=f(b)};
 wires.forEach(w=>u(w.a,w.b));extra&&extra(u);return(a,b)=>f(a)===f(b);}
const of=t=>dev.filter(d=>d.t===t);
function fire(){
 const c=nets(u=>dev.forEach(d=>{if(['smoke','heat','mcp','horn','strobe'].includes(d.t)){u(key(d,0),key(d,2));u(key(d,1),key(d,3));}}));
 const P=of('panel')[0],s={faults:[],on:new Set(),ac:false,bat:false,power:false};
 if(!P){s.faults.push('Add a fire alarm panel.');return s;}
 const link=(d,a,i,j)=>c(key(d,a),key(P,i))&&c(key(d,a+1),key(P,j));
 s.ac=!acOff&&of('ac').some(d=>c(key(d,0),key(P,0))&&c(key(d,1),key(P,1)));
 s.bat=of('batt').some(d=>link(d,0,6,7));s.power=s.ac||s.bat;
 if(!s.ac)s.faults.push('AC power failure: wire AC supply L and N to the panel.');
 if(!s.bat)s.faults.push('No standby battery on BAT+ and BAT−.');
 if([[2,4],[2,6],[4,6],[3,5],[3,7],[5,7]].some(([x,y])=>c(key(P,x),key(P,y))))s.faults.push('Circuits are joined: keep IDC, NAC and battery wiring separate.');
 const loop=(name,types,i)=>{
  const list=dev.filter(d=>types.includes(d.t));let good=0;
  list.forEach(d=>{if(link(d,0,i,i+1)){s.on.add(d.id);good++;}
   else s.faults.push(D.fire[d.t][0]+' is not wired to '+name+' + and −.');});
  if(!list.length)s.faults.push('No device on the '+name+' circuit.');
  const e=of('eol').find(d=>link(d,0,i,i+1));
  const open=list.some(d=>[2,3].some(n=>!wires.some(w=>w.a===key(d,n)||w.b===key(d,n))));
  const atPanel=wires.some(w=>e&&[w.a,w.b].some(x=>x.startsWith(e.id+':'))&&[w.a,w.b].some(x=>x.startsWith(P.id+':')));
  if(!e||open||(atPanel&&good))s.faults.push(name+' open circuit: daisy-chain IN to OUT and put the end-of-line resistor after the last device.');};
 loop('IDC',['smoke','heat','mcp'],2);loop('NAC',['horn','strobe'],4);
 return s;}
function cctv(){
 const c=nets(),has=(a,i,b,j)=>c(key(a,i),key(b,j));
 const mains=of('ac').map(d=>key(d,0)),src=acOff?[]:[...mains];
 const ups=of('ups')[0];if(ups&&mains.some(x=>c(x,key(ups,0))))src.push(key(ups,1));
 const pw=(d,i=0)=>d&&src.some(x=>c(x,key(d,i)));
 const nvr=of('nvr')[0],sw=of('sw').find(d=>pw(d)),mon=of('mon')[0];
 const up=sw&&nvr&&[1,2,3,4,5,6].some(i=>has(sw,i,nvr,1));
 const cams=of('cam').map(d=>({d,ok:!!(sw&&[1,2,3,4].some(i=>has(sw,i,d,0)))}));
 const s={faults:[],cams,view:!!(up&&pw(nvr)&&mon&&pw(mon,0)&&has(nvr,2,mon,1)),rec:!!(up&&pw(nvr)&&of('hdd').some(h=>has(nvr,3,h,0))),
  remote:!!(up&&of('router').some(r=>pw(r)&&[1,2,3,4,5,6].some(i=>has(sw,i,r,1))))};
 const f=s.faults;
 if(!sw)f.push('PoE switch is missing or has no AC power.');
 if(!cams.length)f.push('Add at least one IP camera.');
 cams.forEach((x,n)=>x.ok||f.push('Camera '+(n+1)+' has no link: connect it to PoE port P1 to P4.'));
 if(!pw(nvr))f.push('NVR is missing or has no AC power.');
 if(!up)f.push('Connect the PoE switch to the NVR LAN port.');
 if(!s.view)f.push('No live view: connect NVR HDMI to a powered monitor.');
 if(!s.rec)f.push('Not recording: connect a hard drive to NVR SATA.');
 return s;}
// Strict check: the cable must match both terminals it touches
function state(){
 const s=k==='fire'?fire():cctv();
 wires.forEach(w=>[w.a,w.b].forEach(a=>{const[id,p]=a.split(':'),d=dev.find(x=>x.id==id);if(!d)return;
  const pin=D[k][d.t][1][p];
  if(pin[1]!==w.c)s.faults.push('Wrong cable: '+W[k][w.c][0]+' on '+D[k][d.t][0]+' terminal '+pin[0]+', which needs '+W[k][pin[1]][0]+'.');}));
 return s;
}
function draw(){$('sysLab').dataset.alarm=k==='fire'?(dev.find(d=>d.id===alarm)||{}).t||'':'';
 const b=$('sBoard'),s=state();b.style.zoom=zoom;
 b.innerHTML='<svg></svg>';
 dev.forEach(d=>{const e=document.createElement('div');e.className='s-dev';e.dataset.id=d.id;e.dataset.type=d.t;e.style.left=d.x+'px';e.style.top=d.y+'px';
  if(sel===d.id)e.style.outline='3px solid #168fe0';
  if(alarm&&s.power){if(d.id===alarm)e.classList.add('alarm');if(s.on.has(d.id)&&(d.t==='strobe'||(d.t==='horn'&&!silenced)))e.classList.add('flash');}
  const same=of(d.t);e.innerHTML='<b>'+D[k][d.t][0]+(same.length>1?' '+(same.indexOf(d)+1):'')+'</b>'+icon(d.t)+'<div class="s-pins">'+D[k][d.t][1].map((p,i)=>{const a=key(d,i);return'<button class="s-pin'+(wires.some(w=>w.a===a||w.b===a)?' used':'')+(start===a?' start':'')+'" data-p="'+a+'" data-t="'+p[1]+'" style="border:3px solid '+W[k][p[1]][1]+'">'+p[0]+'</button>'}).join('')+'</div>';
  b.appendChild(e);});
 lines();panel(s);
 if(k==='fire'&&!acOff){const ok=!s.faults.length;if(ok&&!wasOk){buzzer();say('All connections are correct. Buzzer test sounding.');}wasOk=ok;}}
function lines(){
 const b=$('sBoard'),at=a=>{const q=b.querySelector('[data-p="'+a+'"]'),e=q.parentElement.closest('.s-dev');return[e.offsetLeft+e.clientLeft+q.offsetLeft+q.offsetWidth/2,e.offsetTop+e.clientTop+q.offsetTop+q.offsetHeight/2]};
 const low=[...b.querySelectorAll('.s-dev')].filter(e=>e.offsetTop<250),duct=Math.max(40,...low.map(e=>e.offsetTop+e.offsetHeight))+12;
 const uses=t=>wires.filter(w=>w.a===t||w.b===t).length,group=w=>w.c+'|'+(uses(w.a)>=uses(w.b)?w.a:w.b);
 const order=Object.keys(W[k]),rails=[...new Set([...wires].sort((p,q)=>order.indexOf(p.c)-order.indexOf(q.c)).map(group))];
 const high=[...b.querySelectorAll('.s-dev')].filter(e=>e.offsetTop>=250),mid=high.length?(duct+Math.min(...high.map(e=>e.offsetTop))-12)/2:duct+rails.length*4;
 const col=t=>(+t.split(':')[1]%6-2.5)*6;
 b.firstElementChild.innerHTML=wires.map((w,i)=>{const[x,y]=at(w.a),[X,Y]=at(w.b),m=mid+(rails.indexOf(group(w))-(rails.length-1)/2)*7,o=col(w.a),O=col(w.b),p=w.bends?'M'+x+' '+y+[...w.bends,[X,Y]].map(q=>'H'+q[0]+'V'+q[1]).join(''):'M'+x+' '+y+'h'+o+'V'+m+'H'+(X+O)+'V'+Y+'h'+(-O);return'<path d="'+p+'" fill="none" stroke="'+W[k][w.c][1]+'" stroke-width="2"/><path data-w="'+i+'" d="'+p+'" fill="none" stroke="transparent" stroke-width="7"/>'}).join('');}
function corners(){ // corner points of the cable being drawn
 const sv=$('sBoard').firstElementChild;sv.querySelectorAll('circle').forEach(c=>c.remove());
 if(start)bends.forEach(q=>{const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',q[0]);c.setAttribute('cy',q[1]);c.setAttribute('r',6);c.setAttribute('fill',W[k][wire][1]);sv.appendChild(c);});}
function panel(s){
 const l=$('sLcd'),act=$('sAct');act.innerHTML='';
 const btn=(t,fn)=>{const x=document.createElement('button');x.textContent=t;x.onclick=fn;act.appendChild(x);};
 btn(acOff?'Restore AC power':'Simulate power outage',()=>{acOff=!acOff;draw()});
 if(k==='fire'){
  l.className=alarm&&s.power?'alarm':s.faults.length?'trouble':'';
  l.textContent=!s.power?'PANEL OFF':alarm?'FIRE ALARM: '+D.fire[dev.find(d=>d.id===alarm).t][0]+(silenced?' (silenced)':''):s.faults.length?'TROUBLE':'SYSTEM NORMAL';
  dev.filter(d=>['smoke','heat','mcp'].includes(d.t)).forEach(d=>btn({smoke:'Add smoke',heat:'Apply heat',mcp:'Pull call point'}[d.t]+' #'+(of(d.t).indexOf(d)+1),()=>{if(s.on.has(d.id)&&s.power){alarm=d.id;silenced=false;sound();draw()}else $('sOut').textContent='No alarm: that device or the panel is not wired and powered.'}));
  btn('Silence',()=>{stopBuzz();silenced=true;draw()});btn('Reset panel',()=>{alarm=null;silenced=false;draw()});
  $('sCams').innerHTML='';
 }else{
  l.className=s.view?'':'trouble';
  l.textContent=(s.view?'LIVE VIEW':'NO VIDEO ON MONITOR')+(s.rec?' | RECORDING':' | NOT RECORDING')+(s.remote?' | REMOTE VIEW READY':'');
  btn(night?'Day mode':'Night (IR) mode',()=>{night=!night;draw()});btn('Trigger motion',()=>{motion=Date.now()+6000});
  s.cams.forEach((x,n)=>{btn('Cam '+(n+1)+' ◀',()=>pan[x.d.id]=(pan[x.d.id]||0)-30);btn('Cam '+(n+1)+' ▶',()=>pan[x.d.id]=(pan[x.d.id]||0)+30)});
  $('sCams').innerHTML=s.view?s.cams.map((x,n)=>'<canvas width="320" height="180" data-n="'+n+'" data-id="'+x.d.id+'" data-ok="'+(x.ok?1:'')+'"></canvas>').join(''):'';
 }}
function video(s){
 const t=Date.now(),moving=motion>t;
 document.querySelectorAll('#sCams canvas').forEach(c=>{const g=c.getContext('2d'),n=+c.dataset.n,o=-(pan[c.dataset.id]||0),R=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  g.filter='none';R('#000',0,0,320,180);g.fillStyle='#fff';g.font='12px monospace';
  if(!c.dataset.ok){g.fillText('CAM '+(n+1)+': NO SIGNAL',90,92);return;}
  g.filter=night?'grayscale(1) brightness(.75)':'none';
  R(n%2?'#b9c7d2':'#8fc3e8',0,0,320,110);R(n%2?'#77675a':'#777',0,110,320,70);
  R('#a5563f',40+o,40,90,80);R('#3b2a20',70+o,75,28,45);R('#356b3a',220+o,55,45,45);R('#5a4030',238+o,100,9,25);
  if(moving){const x=(t/12+n*90)%360-20+o;R('#1c2c4c',x,100,18,40);R('#d9a57e',x+3,86,12,14);g.filter='none';g.strokeStyle='#ff3030';g.strokeRect(x-6,80,30,66);}
  g.filter='none';g.fillStyle='#fff';g.fillText('CAM '+(n+1)+'  '+new Date().toLocaleTimeString(),8,16);
  if(moving)g.fillText('MOTION',8,170);
  if(s.rec){R('#e33',262,7,9,9);g.fillStyle='#fff';g.fillText('REC',276,16);}});}
let ctx,tick=0,cache;
function sound(){try{ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();ctx.resume()}catch(e){}}
setInterval(()=>{if(!$('sysLab').classList.contains('open'))return;tick++;
 if(k==='cctv'){cache=state();video(cache);return;}
 // temporal-three horn pattern
 if(alarm&&!silenced&&ctx&&tick%10===0){const s=fire();if(s.power&&dev.some(d=>d.t==='horn'&&s.on.has(d.id)))horn(ctx.currentTime,.85);}},100);
const say=m=>$('sOut').textContent=m;
let wasOk=false,buzz=[];
function stopBuzz(){buzz.forEach(o=>{try{o.stop()}catch(e){}});buzz=[];}
// Electromechanical alarm buzzer: two rough, detuned low tones chopped 50 times a second
function horn(at,len){
 const out=ctx.createGain(),chop=ctx.createOscillator(),depth=ctx.createGain(),am=ctx.createGain();
 out.gain.setValueAtTime(0,at);out.gain.linearRampToValueAtTime(.22,at+.02);out.gain.setValueAtTime(.22,at+len-.04);out.gain.linearRampToValueAtTime(0,at+len);
 chop.type='square';chop.frequency.value=50;depth.gain.value=.45;am.gain.value=.55;chop.connect(depth);depth.connect(am.gain);
 am.connect(out);out.connect(ctx.destination);
 [['sawtooth',430],['square',457]].forEach(([type,f])=>{const o=ctx.createOscillator();o.type=type;o.frequency.value=f;o.connect(am);o.start(at);o.stop(at+len);buzz.push(o);});
 chop.start(at);chop.stop(at+len);buzz.push(chop);
}
function buzzer(){ // two long buzzes when the wiring is correct
 sound();if(!ctx)return;stopBuzz();const t=ctx.currentTime;horn(t,1.2);horn(t+1.6,1.2);}
function defaults(){SAMPLE[k][0].split(' ').forEach((x,i)=>add(x,20+(i%5)*220,20+Math.floor(i/5)*330));}
function reset(bare){stopBuzz();wasOk=false;dev=[];wires=[];seq=1;start=sel=alarm=null;acOff=night=false;pan={};say(!bare?'Components are ready. Pick a cable, then tap two terminals.'+(k==='fire'?' The buzzer sounds when all connections are correct.':' Tap Live view to watch the cameras.'):'Add components, pick a cable, then tap two terminals. One cable per terminal, except power outputs.');draw();if(!bare)defaults();}
const MORE={
 fire:[['1. Basic: smoke detector and horn','ac panel batt smoke eol horn eol','0.0-1.0 0.1-1.1 1.6-2.0 1.7-2.1 1.2-3.0 1.3-3.1 3.2-4.0 3.3-4.1 1.4-5.0 1.5-5.1 5.2-6.0 5.3-6.1'],
  ['2. Smoke detector, call point, horn and strobe','ac panel batt smoke mcp eol horn strobe eol','0.0-1.0 0.1-1.1 1.6-2.0 1.7-2.1 1.2-3.0 1.3-3.1 3.2-4.0 3.3-4.1 4.2-5.0 4.3-5.1 1.4-6.0 1.5-6.1 6.2-7.0 6.3-7.1 7.2-8.0 7.3-8.1'],
  ['3. Complete fire alarm system',...SAMPLE.fire]],
 cctv:[['1. Basic: one camera','ac sw cam nvr hdd mon','0.0-1.0 0.0-3.0 0.0-5.0 2.0-1.1 1.5-3.1 3.2-5.1 3.3-4.0'],
  ['2. Two cameras with remote viewing','ac sw cam cam nvr hdd mon router','0.0-1.0 0.0-4.0 0.0-6.0 0.0-7.0 2.0-1.1 3.0-1.2 1.5-4.1 1.6-7.1 4.2-6.1 4.3-5.0'],
  ['3. Complete system with UPS backup',...SAMPLE.cctv]]};
function sampleMenu(){
 const old=$('labSamples');if(old){old.remove();return;}
 const box=document.createElement('div');box.id='labSamples';box.innerHTML='<strong>Sample diagrams</strong>';
 MORE[k].forEach(([name,t,w])=>{const x=document.createElement('button');x.type='button';x.textContent=name;x.onclick=e=>{e.stopPropagation();box.remove();sample(t,w);};box.appendChild(x);});
 const c=document.createElement('button');c.type='button';c.textContent='✕ Close';c.onclick=e=>{e.stopPropagation();box.remove();};box.appendChild(c);
 $('sysLab').appendChild(box);
}
function sample(t,w){reset(true);t.split(' ').forEach((x,i)=>add(x,20+(i%5)*220,20+Math.floor(i/5)*330));
 wires=w.split(' ').map(x=>{const[a,b]=x.split('-').map(y=>{const[d,p]=y.split('.').map(Number);return key(dev[d],p)});const[id,p]=a.split(':');return{a,b,c:D[k][dev.find(d=>d.id==id).t][1][p][1]}});draw();say('Working sample loaded.');if(matchMedia('(max-height:520px)').matches)fitLabAll();}
function open(m){k=m;zoom=innerWidth<700?.7:1;$('sTitle').textContent=m==='fire'?'FDAS simulator':'CCTV simulator';
 $('sPal').innerHTML=Object.entries(D[m]).map(([t,v])=>'<button data-add="'+t+'">＋ '+v[0]+'</button>').join('');
 wire=Object.keys(W[m])[0];$('sWire').innerHTML=Object.entries(W[m]).map(([t,v])=>'<button class="w'+(t===wire?' on':'')+'" data-w="'+t+'" style="background:'+v[1]+'">'+v[0]+'</button>').join('');
 $('sysLab').classList.add('open');reset();}
$('sysLab').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;sound();
 if(t.dataset.add)add(t.dataset.add);
 else if(t.dataset.w){wire=t.dataset.w;start=null;document.querySelectorAll('#sWire .w').forEach(x=>x.classList.toggle('on',x===t));draw();}
 else if(t.dataset.p){const a=t.dataset.p;sel=null;
  if(!$('sysLab').classList.contains('free-lab')&&t.dataset.t!==wire){say('Wrong cable: this terminal needs '+W[k][t.dataset.t][0]+'.');return;}
  if(wires.some(w=>w.a===a||w.b===a)&&!multi(dev.find(d=>d.id==a.split(':')[0]))){wires=wires.filter(w=>w.a!==a&&w.b!==a);start=null;say('Cable removed from that terminal.');}
  else if(!start){start=a;bends=[];say('Tap the board to add corners, then tap the second terminal.');}
  else{if(start.split(':')[0]!==a.split(':')[0]&&($('sysLab').classList.contains('free-lab')||$('sBoard').querySelector('[data-p="'+start+'"]').dataset.t===wire)){wires.push(bends.length?{a:start,b:a,c:wire,bends}:{a:start,b:a,c:wire});bends=[];say('Connected.');}else say('Connect two different devices with the same cable type.');start=null;}
  draw();}});
$('sBoard').addEventListener('click',e=>{if(start){if(!e.target.closest('.s-dev')){const q=$('sBoard').getBoundingClientRect();bends.push([Math.round((e.clientX-q.left)/zoom/10)*10,Math.round((e.clientY-q.top)/zoom/10)*10]);corners();}return;}
const i=e.target.getAttribute&&e.target.getAttribute('data-w');if(i!==null&&e.target.tagName==='path'){wires.splice(+i,1);draw();}});
$('sBoard').addEventListener('pointerdown',e=>{const el=e.target.closest('.s-dev');if(!el)return;
 if(window.removeMode){e.preventDefault();sel=+el.dataset.id;$('sDel').onclick();say('Component removed.');return;}
 if(e.target.closest('button'))return;e.preventDefault();
 const d=dev.find(x=>x.id==el.dataset.id),x=e.clientX,y=e.clientY,X=d.x,Y=d.y;sel=d.id;
 document.querySelectorAll('.s-dev').forEach(n=>n.style.outline=n===el?'3px solid #168fe0':'');
 const mv=v=>{d.x=Math.max(0,Math.min(1050,X+(v.clientX-x)/zoom));d.y=Math.max(0,Math.min(520,Y+(v.clientY-y)/zoom));el.style.left=d.x+'px';el.style.top=d.y+'px';lines()},up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up)};
 addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);});
$('sTest').onclick=()=>{const f=state().faults;if(k==='fire'){f.length?stopBuzz():buzzer();}$('sOut').innerHTML=f.length?'<b>FAILED</b><br>✖ '+f.join('<br>✖ '):'<b>PASSED</b>: all required connections are complete.';$('sOut').scrollIntoView({block:'nearest'});};
$('sSample').onclick=sampleMenu;$('sSample').textContent='▤ Samples';$('sTitle').after($('sSample'));$('sBack').addEventListener('click',()=>$('labSamples')?.remove());$('sReset').onclick=()=>confirm('Reset the board?')&&reset();
$('sDel').onclick=()=>{if(!sel)return say('Tap a device first.');dev=dev.filter(d=>d.id!==sel);wires=wires.filter(w=>![w.a,w.b].some(a=>a.startsWith(sel+':')));if(alarm===sel)alarm=null;sel=start=null;draw();};
$('sView2').onclick=e=>{real=!real;e.target.textContent=real?'Schematic view':'Realistic view';draw()};
$('sZi').onclick=()=>{zoom=Math.min(1.6,zoom+.1);draw()};$('sZo').onclick=()=>{zoom=Math.max(.4,zoom-.1);draw()};
$('sBack').onclick=()=>{stopBuzz();alarm=null;$('sysLab').classList.remove('open')};
$('sExp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({k,dev,wires,seq})]));a.download=k+'-project.json';a.click();};
$('sImp').onclick=()=>{const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=()=>i.files[0].text().then(t=>{try{const o=JSON.parse(t);if(o.k!==k)throw 0;({dev,wires,seq}=o);start=sel=alarm=null;draw()}catch(e){say('That file is not a project for this simulator.')}});i.click();};
window.scrollToBasicSimulator=()=>open(window.currentLearningKey);
window.labFree=()=>reset(true);
window.fitLabAll=()=>{const v=$('sView'),all=[...document.querySelectorAll('#sBoard .s-dev')];if(!v.clientWidth||!all.length)return;
 const X=Math.max(...all.map(e=>e.offsetLeft+e.offsetWidth))+16,Y=Math.max(...all.map(e=>e.offsetTop+e.offsetHeight))+16;
 zoom=Math.max(.45,Math.min(2.2,v.clientWidth/X,v.clientHeight/Y));draw();v.scrollLeft=v.scrollTop=0;};
})();
