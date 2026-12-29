/* --- script-block-0 --- */
const board=document.getElementById('board');
const boardWrap=document.getElementById('boardWrap');
const svg=document.getElementById('wires');

let components=[],wires=[],mode='schematic',wireColor=null,wireStart=null,selected=null,drag=null;
let idCounter=1,boardZoom=1,activePointers=new Map(),gesture=null,previewPoint=null;
let selectedWireIndex=null,selectedWireIndices=new Set(),wireDrag=null,wireGroupCounter=1,wireGroupingActive=false;
let cbSymbolStandard='IEC';

const definitions={
 source:{name:'AC Supply',w:100,h:90,pins:['L','N']},
 meter:{name:'Meter Base',w:130,h:115,pins:['IN_L','IN_N','OUT_L','OUT_N','G']},
 panel:{name:'Panel Board',w:260,h:350,pins:['MAIN_L1','MAIN_L2','G1','G2','CB40_L1','CB40_L2','CB30_L1','CB30_L2','CB20_L1','CB20_L2','CB15_L1','CB15_L2','CB20B_L1','CB20B_L2']},
 switch1:{name:'1-Gang Switch',w:105,h:90,pins:['R','','','']},
 switch3:{name:'3-Way Switch',w:115,h:100,pins:['COM','1','3','J']},
 lamp:{name:'Lamp',w:90,h:75,pins:['L','N']},
 co:{name:'Convenience Outlet',w:115,h:100,pins:['L','N','G']},
 spo:{name:'Special Purpose Outlet',w:125,h:105,pins:['L','N','G']},
 ground:{name:'Grounding System',w:105,h:100,pins:['G']},
};

const breakerInfo={
 b40:{label:'40A',livePin:4,neutralPin:5},
 b30:{label:'30A',livePin:6,neutralPin:7},
 b20:{label:'20A',livePin:8,neutralPin:9},
 b15:{label:'15A',livePin:10,neutralPin:11},
 b20b:{label:'20A',livePin:12,neutralPin:13}
};

function log(s){
 let d=document.createElement('div');
 d.textContent='• '+new Date().toLocaleTimeString()+' '+s;
 document.getElementById('log').prepend(d);
}

function addComponent(type,x,y){
 let d=definitions[type];if(!d)return;
 let c={id:'C'+idCounter++,type,x:x??300+Math.random()*500,y:y??300+Math.random()*400,w:d.w,h:d.h,on:true,main:true,rotation:0,out:{b20b:true},branches:{b40:true,b30:true,b20:true,b15:true,b20b:true}};
 components.push(c);selected=c.id;
 render();log(d.name+' added.');return c;
}

function label(c,i){return definitions[c.type].pins[i]||''}

function terminalRole(c,index){
 const t=label(c,index);
 // Explicit terminal functions for the physical switch layouts.
 // The 1-gang switch has four physical holes; its R terminal and
 // switched-output terminal are both Line conductors.
 if(c.type==='switch1'&&(index===0||index===1))return 'L';
 if(['N','IN_N','OUT_N','MAIN_L2','CB40_L2','CB30_L2','CB20_L2','CB15_L2','CB20B_L2'].includes(t))return 'N';
 if(['L','IN_L','OUT_L','MAIN_L1','CB40_L1','CB30_L1','CB20_L1','CB15_L1','CB20B_L1','COM','LOAD','LINE','RETURN','R','COM','0','1','3','J','COM_LINK'].includes(t))return 'L';
 if(['G','G1','G2'].includes(t))return 'G';
 return null;
}

function pinPositions(c){
 let x=c.x,y=c.y,w=c.w,h=c.h;
 if(c.type==='source')return[{x:x+w,y:y+32},{x:x+w,y:y+65}];
 if(c.type==='meter')return[{x,y:y+32},{x,y:y+68},{x:x+w,y:y+32},{x:x+w,y:y+68},{x:x+w/2,y:y+h}];
 if(c.type==='panel')return[
  {x,y:y+65},{x,y:y+82},{x:x+65,y:y+h},{x:x+w-65,y:y+h},
  {x:x+w,y:y+65},{x:x+w,y:y+82},{x,y:y+155},{x,y:y+172},
  {x:x+w,y:y+155},{x:x+w,y:y+172},{x:x+w,y:y+245},{x:x+w,y:y+262},{x,y:y+245},{x,y:y+262}
 ];
 if(c.type==='switch1')return[{x,y:y+28},{x:x+w,y:y+28},{x,y:y+62},{x:x+w,y:y+62}];
 if(c.type==='switch3')return[{x,y:y+50},{x:x+w,y:y+28},{x:x+w,y:y+72},{x,y:y+88}];
 if(c.type==='lamp')return[{x,y:y+37},{x:x+w,y:y+37}];
 if(c.type==='co'||c.type==='spo')return[{x,y:y+30},{x,y:y+60},{x,y:y+85}];
 if(c.type==='ground')return[{x:x+w,y:y+50}];
 return[];
}

function breakerRow(text,key,c,extraClass=''){
 let on=key==='main'?c.main:c.branches[key];
 return `<div class="panel-slot ${extraClass}">
  <b>${text}</b><div class="panel-pair"><span>L1</span><span>L2 / N</span></div>
  <button class="breaker-toggle ${on?'':'off'}" data-id="${c.id}" data-key="${key}">${on?'ON':'OFF'}</button>
 </div>`;
}

function cbSymbol(x,y,rating,standard,orientation='vertical'){
 if(orientation==='horizontal'){
  if(standard==='ANSI'){
   return `<g class="cb-symbol cb-ansi">
     <circle cx="${x-22}" cy="${y}" r="3" class="symbol-fill"/>
     <circle cx="${x+22}" cy="${y}" r="3" class="symbol-fill"/>
     <line x1="${x-22}" y1="${y}" x2="${x-8}" y2="${y}"/>
     <path d="M${x-8} ${y} Q${x} ${y-17} ${x+8} ${y}"/>
     <line x1="${x+8}" y1="${y}" x2="${x+22}" y2="${y}"/>
     <text x="${x}" y="${y+22}">${rating}</text>
    </g>`;
  }
  return `<g class="cb-symbol cb-iec">
    <circle cx="${x-22}" cy="${y}" r="3" class="symbol-fill"/>
    <circle cx="${x+22}" cy="${y}" r="3" class="symbol-fill"/>
    <rect x="${x-13}" y="${y-11}" width="26" height="22" rx="1"/>
    <line x1="${x-22}" y1="${y}" x2="${x-13}" y2="${y}"/>
    <line x1="${x-13}" y1="${y}" x2="${x+8}" y2="${y-8}"/>
    <line x1="${x+13}" y1="${y}" x2="${x+22}" y2="${y}"/>
    <text x="${x}" y="${y+23}">${rating}</text>
   </g>`;
 }
 if(standard==='ANSI'){
  return `<g class="cb-symbol cb-ansi">
    <circle cx="${x}" cy="${y-22}" r="3" class="symbol-fill"/>
    <circle cx="${x}" cy="${y+22}" r="3" class="symbol-fill"/>
    <line x1="${x}" y1="${y-22}" x2="${x}" y2="${y-8}"/>
    <path d="M${x} ${y-8} Q${x+17} ${y} ${x} ${y+8}"/>
    <line x1="${x}" y1="${y+8}" x2="${x}" y2="${y+22}"/>
    <text x="${x+27}" y="${y+4}">${rating}</text>
   </g>`;
 }
 return `<g class="cb-symbol cb-iec">
   <circle cx="${x}" cy="${y-22}" r="3" class="symbol-fill"/>
   <circle cx="${x}" cy="${y+22}" r="3" class="symbol-fill"/>
   <line x1="${x}" y1="${y-22}" x2="${x}" y2="${y-13}"/>
   <rect x="${x-12}" y="${y-13}" width="24" height="26" rx="1"/>
   <line x1="${x}" y1="${y-13}" x2="${x+7}" y2="${y+8}"/>
   <line x1="${x}" y1="${y+13}" x2="${x}" y2="${y+22}"/>
   <text x="${x+30}" y="${y+4}">${rating}</text>
  </g>`;
}

function lampBranchFeeds(lamp){
 const p=comp('panel');
 if(!p||!lamp)return [];
 const wiringL=graph({color:'L',ignorePanelBus:true,ignoreSwitchState:true});
 const wiringN=graph({color:'N',ignorePanelBus:true,ignoreSwitchState:true});
 return Object.entries(breakerInfo)
  .filter(([key,b])=>{
   const liveConnected=path(wiringL,node(p.id,b.livePin),node(lamp.id,0));
   const neutralConnected=path(wiringN,node(p.id,b.neutralPin),node(lamp.id,1));
   return liveConnected&&neutralConnected;
  })
  .map(([key,b])=>({key,b}));
}

function lampIsOn(lamp){
 const s=comp('source');
 const p=comp('panel');
 if(!s||!p||!p.main||!lamp)return false;
 const feeds=lampBranchFeeds(lamp);
 if(!feeds.length)return false;
 const gL=graph({color:'L'});
 const gN=graph({color:'N'});
 return feeds.some(({key,b})=>{
  if(!p.branches[key])return false;
  const liveSupply=
   path(gL,node(s.id,0),node(p.id,b.livePin))&&
   path(gL,node(p.id,b.livePin),node(lamp.id,0));
  const neutralSupply=
   path(gN,node(s.id,1),node(p.id,b.neutralPin))&&
   path(gN,node(p.id,b.neutralPin),node(lamp.id,1));
  return liveSupply&&neutralSupply;
 });
}

function schematicSymbol(c){
 const common=`class="pec-symbol" viewBox="0 0 ${c.w} ${c.h}" preserveAspectRatio="none"`;
 if(c.type==='source')return `<svg ${common}>
  <circle cx="50" cy="38" r="24"/>
  <path d="M34 38 Q40 23 46 38 T58 38 T66 38"/>
  <text x="50" y="76">AC 230V</text><text x="50" y="88">1Ø / 60Hz</text>
 </svg>`;
 if(c.type==='meter')return `<svg ${common}>
  <rect x="22" y="12" width="86" height="80" rx="3"/>
  <circle cx="65" cy="43" r="22"/><text x="65" y="47">kWh</text>
  <text x="65" y="77">METER</text>
  <line x1="22" y1="31" x2="5" y2="31"/><line x1="22" y1="66" x2="5" y2="66"/>
  <line x1="108" y1="31" x2="125" y2="31"/><line x1="108" y1="66" x2="125" y2="66"/>
  <line x1="65" y1="92" x2="65" y2="108"/>
 </svg>`;
 if(c.type==='panel')return `<svg ${common}>
  <rect x="15" y="8" width="230" height="330" rx="3"/>
  <text x="130" y="25">PANEL BOARD</text>
  <line x1="25" y1="34" x2="235" y2="34"/>
  <text x="130" y="53">60A MAIN BREAKER</text>
  ${cbSymbol(95,77,'60A',cbSymbolStandard,'vertical')}
  <line x1="25" y1="110" x2="235" y2="110"/>
  <text x="130" y="125">BRANCH CIRCUIT BREAKERS</text>
  ${c.out?.b40?'':cbSymbol(57,160,'40A',cbSymbolStandard,'horizontal')}
  ${c.out?.b30?'':cbSymbol(165,160,'30A',cbSymbolStandard,'horizontal')}
  ${c.out?.b20?'':cbSymbol(57,213,'20A',cbSymbolStandard,'horizontal')}
  ${c.out?.b15?'':cbSymbol(165,213,'15A',cbSymbolStandard,'horizontal')}
  ${c.out?.b20b?'':cbSymbol(111,188,'20A',cbSymbolStandard,'horizontal')}
  <line x1="25" y1="246" x2="235" y2="246"/>
  <text x="130" y="262">L1 / L2 (NEUTRAL) DISTRIBUTION</text>
  <line x1="45" y1="276" x2="215" y2="276"/>
  <line x1="45" y1="289" x2="215" y2="289"/>
  <text x="130" y="307">GROUNDING TERMINALS</text>
  <line x1="65" y1="313" x2="65" y2="323" class="symbol-earth"/>
  <line x1="52" y1="323" x2="78" y2="323" class="symbol-earth"/>
  <line x1="56" y1="328" x2="74" y2="328" class="symbol-earth"/>
  <line x1="60" y1="333" x2="70" y2="333" class="symbol-earth"/>
  <text x="65" y="310">G1</text>
  <line x1="195" y1="313" x2="195" y2="323" class="symbol-earth"/>
  <line x1="182" y1="323" x2="208" y2="323" class="symbol-earth"/>
  <line x1="186" y1="328" x2="204" y2="328" class="symbol-earth"/>
  <line x1="190" y1="333" x2="200" y2="333" class="symbol-earth"/>
  <text x="195" y="310">G2</text>
 </svg>`;
 if(c.type==='switch1')return `<svg ${common}>
  <circle cx="5" cy="28" r="4" class="symbol-fill"/>
  <circle cx="100" cy="28" r="4" class="symbol-fill"/>
  <line x1="5" y1="28" x2="39" y2="28"/>
  <line x1="66" y1="28" x2="100" y2="28"/>
  ${c.on?'<line x1="39" y1="28" x2="66" y2="28"/>':'<line x1="39" y1="28" x2="63" y2="12"/>'}
  <circle cx="5" cy="62" r="4" class="symbol-fill"/>
  <circle cx="100" cy="62" r="4" class="symbol-fill"/>
  <text x="52" y="84">${c.on?'CLOSED':'OPEN'}</text>
 </svg>`;
 if(c.type==='switch3')return `<svg ${common}>
  <circle cx="5" cy="50" r="4" class="symbol-fill"/>
  <circle cx="110" cy="28" r="4" class="symbol-fill"/>
  <circle cx="110" cy="72" r="4" class="symbol-fill"/>
  <line x1="5" y1="50" x2="38" y2="50"/>
  <line x1="77" y1="28" x2="110" y2="28"/>
  <line x1="77" y1="72" x2="110" y2="72"/>
  <circle cx="38" cy="50" r="2.5" class="symbol-fill"/>
  <line x1="38" y1="50" x2="77" y2="${c.on?28:72}"/>
  <circle cx="5" cy="88" r="4" class="symbol-fill"/>
  <line x1="5" y1="50" x2="5" y2="88"/>
  <text x="57" y="98">${c.on?'COM → 1':'COM → 3'}</text>
 </svg>`;
 if(c.type==='lamp'){
  let lit=lampIsOn(c);
  return `<svg ${common}>
   <circle cx="45" cy="30" r="22" style="${lit?'fill:#fff2a6;filter:drop-shadow(0 0 8px #e5b72f)':''}"/>
   <line x1="29" y1="14" x2="61" y2="46"/><line x1="61" y1="14" x2="29" y2="46"/>
   <text x="45" y="64">LAMP</text><text x="45" y="75">${lit?'ON':'OFF'}</text>
  </svg>`;
 }
 if(c.type==='co'||c.type==='spo')return `<svg ${common}>
  <rect x="20" y="10" width="${c.w-40}" height="${c.h-20}" rx="5"/>
  <line x1="39" y1="30" x2="39" y2="55"/><line x1="57" y1="30" x2="57" y2="55"/>
  <path d="M48 61 L42 69 L54 69 Z"/>
  <text x="${c.w/2}" y="${c.h-4}">${c.type==='co'?'CO':'SPO'}</text>
 </svg>`;
 if(c.type==='ground')return `<svg ${common}>
  <line x1="52" y1="20" x2="52" y2="55" class="symbol-earth"/>
  <line x1="25" y1="55" x2="79" y2="55" class="symbol-earth"/>
  <line x1="32" y1="64" x2="72" y2="64" class="symbol-earth"/>
  <line x1="40" y1="73" x2="64" y2="73" class="symbol-earth"/>
  <text x="52" y="91">EARTH</text>
 </svg>`;
 return '';
}

const breakerGone=(c,i)=>Object.entries(breakerInfo).some(([k,v])=>c.out?.[k]&&(v.livePin===i||v.neutralPin===i));
function panelFace(c){
 const slot=(key,col,row)=>{
  const pos='left:'+(col?136:14)+'px;top:'+(42+row*90)+'px';
  if(c.out?.[key])return '<button type="button" class="rp-slot rp-add" style="'+pos+'" data-add-brk="'+key+'">＋<span>Add '+breakerInfo[key].label+'</span></button>';
  const main=key==='main',on=main?c.main:c.branches[key],name=main?'60A MAIN':breakerInfo[key].label;
  return '<div class="rp-slot rp-brk" style="'+pos+'">'+(main?'':'<button type="button" class="rp-x" data-del-brk="'+key+'" aria-label="Remove '+name+' breaker">✕</button>')+
   '<button type="button" class="breaker-toggle rp-lever '+(on?'':'off')+'" data-id="'+c.id+'" data-key="'+key+'" aria-label="'+name+' breaker '+(on?'on':'off')+'"></button><b>'+name+'</b><small>'+(on?'ON':'OFF')+'</small></div>';
 };
 return '<div class="rp-box"><div class="rp-title">PANEL BOARD</div>'+slot('main',0,0)+slot('b30',0,1)+slot('b20b',0,2)+slot('b40',1,0)+slot('b20',1,1)+slot('b15',1,2)+
  '<div class="rp-gnd" style="left:30px">⏚ G1</div><div class="rp-gnd" style="right:30px">⏚ G2</div></div>';
}
function body(c){
 if(mode==='schematic')return schematicSymbol(c);
 if(c.type==='panel')return panelFace(c);
 if(c.type==='source')return '<b>AC SUPPLY<br>230 V<br>1Ø / 60 Hz</b>';
 if(c.type==='meter')return '<b>METER BASE<br><span style="font-size:25px">◉</span><br>kWh Meter<br><small>L1 · L2 (N) · G</small></b>';
 if(c.type==='panel')return `<div class="panel-face">
  <div class="panel-title">DISTRIBUTION PANEL BOARD</div>
  <div class="panel-breaker-layout">
   <div class="panel-column">
    ${breakerRow('60A MAIN','main',c,'main-slot')}
    ${breakerRow('30A','b30',c)}
    <div class="panel-slot empty"></div>
   </div>
   <div class="panel-column">
    ${breakerRow('40A','b40',c)}
    ${breakerRow('20A','b20',c)}
    ${breakerRow('15A','b15',c)}
   </div>
  </div>
  <div class="panel-grounding"><div class="ground-terminal">⏚ G1</div><div class="ground-terminal">⏚ G2</div></div>
 </div>`;
 if(c.type==='switch1')return `<div class="real-switch"><div class="real-switch-plate">
  <span class="real-switch-label top">ON</span><button type="button" class="real-switch-button device-toggle ${c.on?'on':'off'}" data-device="${c.id}">${c.on?'I':'O'}</button><span class="real-switch-label bottom">OFF</span>
 </div></div>`;
 if(c.type==='switch3')return `<div class="real-switch"><div class="real-switch-plate">
  <span class="real-switch-label top">POSITION 1</span><button type="button" class="real-switch-button device-toggle ${c.on?'on':'off'}" data-device="${c.id}">${c.on?'I':'O'}</button><span class="real-switch-label bottom">POSITION 3</span>
 </div></div>`;
 if(c.type==='lamp'){
  let lit=lampIsOn(c);
  return `<div class="lamp-face ${lit?'lit':''}"><span class="lamp-bulb">💡</span><b>LAMP</b><span class="lamp-state">${lit?'ENERGIZED / ON':'NOT ENERGIZED / OFF'}</span></div>`;
 }
 if(c.type==='co'||c.type==='spo')return '<div class="outlet-face"><div class="socket"></div><div class="socket"></div><b>⏚</b></div>';
 if(c.type==='ground')return '<b>⏚<br>GROUNDING<br>EARTH ELECTRODE</b>';
}

function simplifyRoute(points){
 const out=[];
 points.forEach(p=>{
  if(!out.length){out.push({...p});return}
  let last=out[out.length-1];
  if(Math.abs(last.x-p.x)<1&&Math.abs(last.y-p.y)<1)return;
  if(out.length>=2){
   let a=out[out.length-2],b=out[out.length-1];
   if((Math.abs(a.x-b.x)<1&&Math.abs(b.x-p.x)<1)||
      (Math.abs(a.y-b.y)<1&&Math.abs(b.y-p.y)<1)){
    out[out.length-1]={...p};return;
   }
  }
  out.push({...p});
 });
 return out;
}

function segmentBlocked(a,b,obs){
 for(let o of obs){
  const horizontal=Math.abs(a.y-b.y)<1;
  if(o.wire){
   if((horizontal&&o.orientation==='v')||(!horizontal&&o.orientation==='h'))continue;
  }
  if(horizontal){
   if(a.y>o.y1&&a.y<o.y2&&
      Math.max(Math.min(a.x,b.x),o.x1)<Math.min(Math.max(a.x,b.x),o.x2))return true;
  }else if(Math.abs(a.x-b.x)<1){
   if(a.x>o.x1&&a.x<o.x2&&
      Math.max(Math.min(a.y,b.y),o.y1)<Math.min(Math.max(a.y,b.y),o.y2))return true;
  }
 }
 return false;
}

function routeClear(points,obs){
 for(let i=0;i<points.length-1;i++)
  if(segmentBlocked(points[i],points[i+1],obs))return false;
 return true;
}

function makeObstacles(a,b,reservedRoutes=[],wireClearance=11){
 const obstacles=components.map(c=>{
  const pad=(c.id===a||c.id===b)?0:24;
  return{x1:c.x-pad,y1:c.y-pad,x2:c.x+c.w+pad,y2:c.y+c.h+pad};
 });
 const clearance=wireClearance;
 reservedRoutes.forEach(route=>{
  for(let i=0;i<route.length-1;i++){
   const p=route[i],q=route[i+1];
   if(Math.abs(p.y-q.y)<1){
    obstacles.push({x1:Math.min(p.x,q.x)-clearance,y1:p.y-clearance,
                    x2:Math.max(p.x,q.x)+clearance,y2:p.y+clearance,
                    wire:true,orientation:'h'});
   }else if(Math.abs(p.x-q.x)<1){
    obstacles.push({x1:p.x-clearance,y1:Math.min(p.y,q.y)-clearance,
                    x2:p.x+clearance,y2:Math.max(p.y,q.y)+clearance,
                    wire:true,orientation:'v'});
   }
  }
 });
 return obstacles;
}

function gridRoute(start,end,obs){
 const step=20;
 const sx=Math.round(start.x/step),sy=Math.round(start.y/step);
 const ex=Math.round(end.x/step),ey=Math.round(end.y/step);
 const key=(x,y)=>x+','+y;
 const blocked=(x,y)=>{
  const px=x*step,py=y*step;
  return obs.some(o=>!o.wire&&px>o.x1&&px<o.x2&&py>o.y1&&py<o.y2);
 };
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 const open=[{x:sx,y:sy,g:0,f:Math.abs(ex-sx)+Math.abs(ey-sy),parent:null}];
 const best=new Map([[key(sx,sy),0]]);
 const closed=new Set();
 let found=null,iterations=0;
 while(open.length&&iterations++<18000){
  open.sort((a,b)=>a.f-b.f);
  const cur=open.shift(),ck=key(cur.x,cur.y);
  if(closed.has(ck))continue;
  closed.add(ck);
  if(cur.x===ex&&cur.y===ey){found=cur;break}
  for(const [dx,dy] of dirs){
   const x=cur.x+dx,y=cur.y+dy,k=key(x,y);
   if(x<0||y<0||x>120||y>80||closed.has(k)||blocked(x,y))continue;
   const g=cur.g+1;
   if(g>=(best.get(k)??Infinity))continue;
   best.set(k,g);
   open.push({x,y,g,f:g+Math.abs(ex-x)+Math.abs(ey-y),parent:cur});
  }
 }
 if(!found)return null;
 const cells=[];
 for(let n=found;n;n=n.parent)cells.push({x:n.x*step,y:n.y*step});
 cells.reverse();
 return simplifyRoute([start,...cells,end]);
}

function findRoute(start,end,obs){
 const gap=55,mx=(start.x+end.x)/2,my=(start.y+end.y)/2;
 const candidates=[
  [start,{x:mx,y:start.y},{x:mx,y:end.y},end],
  [start,{x:start.x+gap,y:start.y},{x:start.x+gap,y:my},{x:end.x-gap,y:my},{x:end.x-gap,y:end.y},end],
  [start,{x:start.x-gap,y:start.y},{x:start.x-gap,y:my},{x:end.x+gap,y:my},{x:end.x+gap,y:end.y},end],
  [start,{x:start.x+gap,y:start.y},{x:start.x+gap,y:start.y-gap},{x:end.x+gap,y:start.y-gap},{x:end.x+gap,y:end.y},end],
  [start,{x:start.x-gap,y:start.y},{x:start.x-gap,y:start.y+gap},{x:end.x-gap,y:start.y+gap},{x:end.x-gap,y:end.y},end]
 ];
 for(const r of candidates){
  const clean=simplifyRoute(r);
  if(routeClear(clean,obs))return clean;
 }
 for(let offset=100;offset<=700;offset+=40){
  const candidatesAtOffset=[
   [start,{x:start.x+offset,y:start.y},{x:start.x+offset,y:end.y},end],
   [start,{x:start.x-offset,y:start.y},{x:start.x-offset,y:end.y},end],
   [start,{x:start.x+gap,y:start.y},{x:start.x+gap,y:start.y-offset},{x:end.x-gap,y:start.y-offset},{x:end.x-gap,y:end.y},end],
   [start,{x:start.x+gap,y:start.y},{x:start.x+gap,y:start.y+offset},{x:end.x-gap,y:start.y+offset},{x:end.x-gap,y:end.y},end]
  ];
  for(const r of candidatesAtOffset){
   const clean=simplifyRoute(r);
   if(routeClear(clean,obs))return clean;
  }
 }
 return gridRoute(start,end,obs)||[];
}

function horizontalEscape(pin,c){
 const center=c.x+c.w/2;
 return{x:pin.x+(pin.x<center?-52:52),y:pin.y};
}

let tidyWires=true;
function ductRoute(w){
 const a=findPin(w.a,w.ap),b=findPin(w.b,w.bp),ca=components.find(c=>c.id===w.a),cb=components.find(c=>c.id===w.b);
 if(!a||!b||!ca||!cb)return[];
 const uses=k=>wires.filter(q=>q.a+':'+q.ap===k||q.b+':'+q.bp===k).length;
 const group=q=>{const x=q.a+':'+q.ap,y=q.b+':'+q.bp;return q.color+'|'+(uses(x)>=uses(y)?x:y)};
 const top=q=>q.color==='N'&&[q.a,q.b].some(id=>components.find(c=>c.id===id)?.type==='lamp');
 const service=c=>['source','meter','panel'].includes(c.type);
 const rank={N:0,L:1,G:2};
 // wires sharing a terminal share one rail, as on a formal wiring drawing
 const rails=[...new Set(wires.filter(q=>top(q)===top(w)).sort((p,q)=>rank[p.color]-rank[q.color]).map(group))];
 const lane=rails.indexOf(group(w));
 const out=(p,c,i,y)=>{
  const left=p.x<c.x+c.w/2,gap=14+(i%6)*8,lo=Math.min(p.y,y),hi=Math.max(p.y,y);
  let x=p.x+(left?-gap:gap),o;
  while((o=components.find(q=>x>q.x-6&&x<q.x+q.w+6&&hi>q.y&&lo<q.y+q.h)))x=left?o.x-gap:o.x+o.w+gap;
  return x;
 };
 const join=y=>{const x1=out(a,ca,w.ap,y),x2=out(b,cb,w.bp,y);return simplifyRoute([a,{x:x1,y:a.y},{x:x1,y},{x:x2,y},{x:x2,y:b.y},b]);};
 // every wire runs through one trunk across the middle, between the two rows of components
 const all=[...new Set([...wires].sort((p,q)=>rank[p.color]-rank[q.color]).map(group))];
 const upper=components.filter(c=>c.y<500);
 return join(Math.max(0,...(upper.length?upper:components).map(c=>c.y+c.h))+34+all.indexOf(group(w))*8);
}
function toggleTidy(btn){tidyWires=!tidyWires;wires.forEach(w=>{delete w.route;delete w.manual;delete w.user});btn.textContent='Tidy wires: '+(tidyWires?'On':'Off');render();}
function routeWire(w,reservedRoutes=[]){
 if(w.bends){const p=findPin(w.a,w.ap),q=findPin(w.b,w.bp);return p&&q?simplifyRoute(orthogonalizeRoute([p,...w.bends,q])):[];}
 if(tidyWires&&!w.user)return ductRoute(w);
 const a=findPin(w.a,w.ap),b=findPin(w.b,w.bp);
 const ca=components.find(c=>c.id===w.a),cb=components.find(c=>c.id===w.b);
 if(!a||!b||!ca||!cb)return[];
 const start=horizontalEscape(a,ca),end=horizontalEscape(b,cb);

 if(w.route&&w.route.length>=2&&(w.manual||w.route.length>=4)){
  const old=w.route;
  const dxA=a.x-old[0].x,dyA=a.y-old[0].y;
  const dxB=b.x-old.at(-1).x,dyB=b.y-old.at(-1).y;
  const adjusted=old.map((p,i)=>
   i===0?{...a}:
   i===old.length-1?{...b}:
   i===1?{x:p.x+dxA,y:p.y+dyA}:
   i===old.length-2?{x:p.x+dxB,y:p.y+dyB}:{...p}
  );
  const clean=simplifyRoute(w.manual?orthogonalizeRoute(adjusted):adjusted);
  if(w.manual||routeClear(clean,makeObstacles(ca.id,cb.id,reservedRoutes,11)))return clean;
  delete w.route;
 }
 for(const clearance of [11,6,2,0]){
  const obstacles=makeObstacles(ca.id,cb.id,reservedRoutes,clearance);
  const middle=findRoute(start,end,obstacles);
  if(!middle||middle.length<2)continue;
  const result=simplifyRoute([a,start,...middle,end,b]);
  if(routeClear(result,obstacles))return result;
 }
 return[];
}

function shiftWholeRoute(base,dx,dy){
 if(base.length<2)return base.map(p=>({...p}));
 const s={...base[0]},e={...base.at(-1)};
 if(base.length===2){
  const midX=(s.x+e.x)/2+dx;
  const midY=(s.y+e.y)/2+dy;
  return simplifyRoute([s,{x:midX,y:s.y},{x:midX,y:midY},{x:midX,y:e.y},e]);
 }
 if(base.length===3){
  const midX=(s.x+e.x)/2+dx;
  const midY=(s.y+e.y)/2+dy;
  return simplifyRoute([s,{x:midX,y:s.y},{x:midX,y:midY},{x:midX,y:e.y},e]);
 }
 const se={...base[1]},ee={...base.at(-2)};
 let inner=base.slice(2,-2).map(p=>({x:p.x+dx,y:p.y+dy}));
 if(!inner.length)inner=[{x:(se.x+ee.x)/2+dx,y:(se.y+ee.y)/2+dy}];
 return simplifyRoute([s,se,{x:inner[0].x,y:se.y},...inner,{x:ee.x,y:inner.at(-1).y},ee,e]);
}

function pathForRoute(p){return p.length?'M '+p.map(v=>v.x+' '+v.y).join(' L '):''}
function svgPath(d,cls){
 let p=document.createElementNS('http://www.w3.org/2000/svg','path');
 p.setAttribute('d',d);p.setAttribute('class',cls);return p;
}
function findPin(id,index){
 let c=components.find(v=>v.id===id);
 if(!c)return null;
 return pinPositions(c)[index]||null;
}

function startWireGrouping(index){
 if(!wires[index])return;
 wireGroupingActive=true;
 selectedWireIndices.clear();
 selectedWireIndices.add(index);
 selectedWireIndex=index;
 const help=document.getElementById('wireGroupHelp');
 if(help)help.textContent='GROUPING MODE: tap/click any number of additional wires to add them. Press Finish Grouping when you are done.';
 log('Wire grouping started. Select other wires; there is no selection limit.');
 render();
}
function finishWireGrouping(){
 if(!wireGroupingActive){
  log('Double-tap/double-click a wire first to start grouping.');
  return;
 }
 const indices=[...selectedWireIndices].filter(i=>wires[i]);
 wireGroupingActive=false;
 if(indices.length<2){
  log('Select at least one more wire. Grouping cancelled.');
  const help=document.getElementById('wireGroupHelp');
  if(help)help.textContent='Double-tap/double-click a wire to start grouping, then tap/click as many other wires as needed. Press Finish Grouping when done.';
  render();return;
 }
 const id=wireGroupCounter++;
 indices.forEach(i=>{
  wires[i].groupId=id;
  delete wires[i].route;
 });
 const help=document.getElementById('wireGroupHelp');
 if(help)help.textContent='Double-tap/double-click another wire to create a new group, or select grouped wires to ungroup them.';
 log(indices.length+' wires added to Group '+id+'. Routes automatically rearranged.');
 render();
}
function ungroupSelectedWires(){
 const indices=[...selectedWireIndices].filter(i=>wires[i]);
 if(!indices.length){log('Select one or more grouped wires first.');return}
 indices.forEach(i=>{delete wires[i].groupId;delete wires[i].route});
 log('Selected wires removed from their groups and automatically re-routed.');
 render();
}
function deselectWire(){selectedWireIndex=null;selectedWireIndices.clear();wireDrag=null;render()}
function resetSelectedWire(){
 if(selectedWireIndex===null||!wires[selectedWireIndex])return;
 delete wires[selectedWireIndex].route;delete wires[selectedWireIndex].manual;
 wireDrag=null;render();log('Wire restored to automatic routing.');
}
function deleteSelectedWire(){
 if(selectedWireIndex===null||!wires[selectedWireIndex])return;
 wires.splice(selectedWireIndex,1);
 selectedWireIndex=null;selectedWireIndices.clear();wireDrag=null;
 render();log('Selected wire deleted.');
}

/* FIX: Capture the pointer on the stable board wrapper.
   Do not render on pointer-down; that would destroy the hit target
   before the user's drag movement begins. */
function orthogonalizeRoute(pts){
 const out=[{...pts[0]}];
 for(let i=1;i<pts.length;i++){
  const p=out[out.length-1],q=pts[i];
  if(Math.abs(p.x-q.x)>1&&Math.abs(p.y-q.y)>1){
   // last link enters the terminal vertically-first so it never cuts back through the part
   out.push(i===pts.length-1?{x:p.x,y:q.y}:{x:q.x,y:p.y});
  }
  out.push({...q});
 }
 return out;
}
function translateWireRoute(base,dx,dy){
 let r=base.map(p=>({...p}));
 const a=r[0],b=r[r.length-1];
 if(r.length<4){r=[a,{x:a.x+(b.x-a.x)/3,y:a.y},{x:a.x+(b.x-a.x)*2/3,y:b.y},b];}
 const inner=r.slice(1,-1).map(p=>({x:p.x+dx,y:p.y+dy}));
 return simplifyRoute(orthogonalizeRoute([{...a},...inner,{...b}]));
}
function beginWholeWireDrag(e,index){
 e.preventDefault();e.stopPropagation();
 const w=wires[index];
 if(!w)return;
 // While grouping (or Ctrl/Cmd-selecting) a tap only selects; it must not start a drag.
 if(wireGroupingActive||e.ctrlKey||e.metaKey)return;
 selectedWireIndex=index;
 selectedWireIndices.clear();
 selectedWireIndices.add(index);
 wireDrag={
  index,mode:'whole',pointerId:e.pointerId,
  startPoint:boardPoint(e.clientX,e.clientY),
  original:routeWire(w).map(p=>({...p})),
  blockedAttempt:false,moved:false
 };
 try{boardWrap.setPointerCapture(e.pointerId)}catch(err){}
}
function beginHandleDrag(e,index,segment,axis){
 e.preventDefault();e.stopPropagation();
 let w=wires[index];if(!w)return;
 selectedWireIndex=index;
 selectedWireIndices.clear();
 selectedWireIndices.add(index);
 wireDrag={
  index,mode:'segment',segment,axis,pointerId:e.pointerId,
  startPoint:boardPoint(e.clientX,e.clientY),
  original:routeWire(w).map(p=>({...p})),
  blockedAttempt:false
 };
 try{boardWrap.setPointerCapture(e.pointerId)}catch(err){}
}
function routeIntersections(a,b){
 const hits=[];
 const seen=new Set();
 const EPS=0.75;
 const BRIDGE_RADIUS=12;
 for(let i=0;i<a.length-1;i++){
  const p=a[i],q=a[i+1];
  const aHorizontal=Math.abs(p.y-q.y)<EPS;
  const aVertical=Math.abs(p.x-q.x)<EPS;
  if(!aHorizontal&&!aVertical)continue;
  for(let j=0;j<b.length-1;j++){
   const r=b[j],t=b[j+1];
   const bHorizontal=Math.abs(r.y-t.y)<EPS;
   const bVertical=Math.abs(r.x-t.x)<EPS;
   if((aHorizontal&&bHorizontal)||(aVertical&&bVertical)||(!bHorizontal&&!bVertical))continue;

   // The later route (b) is rendered above the earlier route (a).
   // Store the orientation of that overpassing segment (route b).
   const horizontal=bHorizontal;
   const h=horizontal?{p:r,q:t}:{p,q};
   const v=horizontal?{p,q}:{p:r,q:t};
   const x=v.p.x;
   const y=h.p.y;
   const hMin=Math.min(h.p.x,h.q.x),hMax=Math.max(h.p.x,h.q.x);
   const vMin=Math.min(v.p.y,v.q.y),vMax=Math.max(v.p.y,v.q.y);

   // Keep the bridge away from corners, endpoints and component terminals.
   if(x<=hMin+BRIDGE_RADIUS||x>=hMax-BRIDGE_RADIUS||
      y<=vMin+BRIDGE_RADIUS||y>=vMax-BRIDGE_RADIUS)continue;
   const key=`${Math.round(x*10)/10}:${Math.round(y*10)/10}:${horizontal?'H':'V'}`;
   if(seen.has(key))continue;
   seen.add(key);
   hits.push({x,y,horizontal});
  }
 }
 return hits;
}
function teeDots(){
 const seen={};
 wires.forEach(w=>{const p=routeWire(w);for(let i=1;i<p.length-1;i++){
  const v=p[i],k=w.color+':'+Math.round(v.x)+','+Math.round(v.y),near=[p[i-1],p[i+1]].map(n=>Math.sign(n.x-v.x)+','+Math.sign(n.y-v.y));
  const set=seen[k]||(seen[k]={x:v.x,y:v.y,d:new Set()});near.forEach(d=>set.d.add(d));}});
 return Object.values(seen).filter(t=>t.d.size>2);
}
function drawTeeDots(){
 teeDots().forEach(t=>{const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
  dot.setAttribute('cx',t.x);dot.setAttribute('cy',t.y);dot.setAttribute('r','4.5');dot.setAttribute('class','wire-junction');svg.appendChild(dot);});
}
function drawWireJunctions(){
 if(tidyWires)drawTeeDots();
 const terminalCounts=new Map();
 wires.forEach(w=>{
  for(const key of [w.a+':'+w.ap,w.b+':'+w.bp])
   terminalCounts.set(key,(terminalCounts.get(key)||0)+1);
 });
 terminalCounts.forEach((count,key)=>{
  if(count<2)return;
  const [id,pin]=key.split(':');
  const p=findPin(id,Number(pin));if(!p)return;
  const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
  dot.setAttribute('cx',p.x);dot.setAttribute('cy',p.y);
  dot.setAttribute('r','5');dot.setAttribute('class','wire-junction');
  svg.appendChild(dot);
 });
}

function drawWireJumps(routes){
 const NS='http://www.w3.org/2000/svg';
 const colorFor=code=>code==='L'?'var(--red)':code==='N'?'var(--blue)':'var(--green)';
 const BRIDGE_HALF=12;
 const BRIDGE_RISE=13;

 // Routes are kept in their wire-array order. The later wire is the
 // overpass; masking is visual only and never adds a circuit connection.
 for(let over=1;over<routes.length;over++){
  for(let under=0;under<over;under++){
   const crossings=routeIntersections(routes[under].route,routes[over].route);
   crossings.forEach(c=>{
    const mask=document.createElementNS(NS,'path');
    const arc=document.createElementNS(NS,'path');
    let maskPath,arcPath;

    if(c.horizontal){
     // Horizontal wire jumps over a vertical wire.
     maskPath=`M ${c.x} ${c.y-BRIDGE_HALF} L ${c.x} ${c.y+BRIDGE_HALF}`;
     arcPath=`M ${c.x-BRIDGE_HALF} ${c.y} C ${c.x-BRIDGE_HALF*0.55} ${c.y-BRIDGE_RISE}, ${c.x+BRIDGE_HALF*0.55} ${c.y-BRIDGE_RISE}, ${c.x+BRIDGE_HALF} ${c.y}`;
    }else{
     // Vertical wire jumps over a horizontal wire.
     maskPath=`M ${c.x-BRIDGE_HALF} ${c.y} L ${c.x+BRIDGE_HALF} ${c.y}`;
     arcPath=`M ${c.x} ${c.y-BRIDGE_HALF} C ${c.x+BRIDGE_RISE} ${c.y-BRIDGE_HALF*0.55}, ${c.x+BRIDGE_RISE} ${c.y+BRIDGE_HALF*0.55}, ${c.x} ${c.y+BRIDGE_HALF}`;
    }

    mask.setAttribute('d',maskPath);
    mask.setAttribute('class','wire-jump-mask');
    mask.setAttribute('aria-hidden','true');
    arc.setAttribute('d',arcPath);
    arc.setAttribute('class','wire-jump-arc');
    arc.style.stroke=colorFor(routes[over].color);
    arc.setAttribute('aria-hidden','true');

    // The board surface is the masking color; this keeps the crossing
    // clean while preserving the actual route and electrical connectivity.
    const board=document.getElementById('board');
    const surface=board?getComputedStyle(board).backgroundColor:'#e9eef1';
    mask.style.stroke=surface;
    svg.appendChild(mask);
    svg.appendChild(arc);
   });
  }
 }
}
function render(){
 queueMicrotask(updateWireLogicMenu);
 document.querySelectorAll('.component').forEach(e=>e.remove());
 svg.innerHTML='';

 const reservedWireRoutes=[];
 const renderedWireRoutes=[];

 wires.forEach((w,index)=>{
  let route=routeWire(w,reservedWireRoutes);
  if(route.length>=2){
   reservedWireRoutes.push(route);
   renderedWireRoutes.push({route,color:w.color});
  }
  if(route.length<2)return;

  let d=pathForRoute(route);
  let hit=svgPath(d,'wire-hit');

  hit.addEventListener('pointerdown',e=>beginWholeWireDrag(e,index));

  hit.addEventListener('click',e=>{
   e.stopPropagation();
   if(wireGroupingActive){
    selectedWireIndices.add(index);
    selectedWireIndex=index;
    log('Added wire '+selectedWireIndices.size+' to the current group. Keep selecting wires or press Finish Grouping.');
   }else if(e.ctrlKey||e.metaKey){
    if(selectedWireIndices.has(index))selectedWireIndices.delete(index);
    else selectedWireIndices.add(index);
    selectedWireIndex=index;
   }else{
    selectedWireIndices.clear();
    selectedWireIndices.add(index);
    selectedWireIndex=index;
   }
   render();
  });


  svg.appendChild(hit);

  let visible=svgPath(
   d,
   'wire '+w.color+
   (selectedWireIndices.has(index)||selectedWireIndex===index?' selected':'')
  );
  visible.style.pointerEvents='none';
  svg.appendChild(visible);

 });

 if(!tidyWires)drawWireJumps(renderedWireRoutes);
 drawWireJunctions();

 if(wireStart&&previewPoint){
  let s=findPin(wireStart.id,wireStart.pin);
  let c=components.find(v=>v.id===wireStart.id);
  if(s&&c){
   let ex=horizontalEscape(s,c);
   svg.appendChild(svgPath(
    pathForRoute(simplifyRoute([s,ex,{x:previewPoint.x,y:ex.y},previewPoint])),
    'wire-preview'
   ));
  }
 }

 let nameBoxes=[];

 components.forEach(c=>{
  let el=document.createElement('div');
  el.className='component'+
   (selected===c.id?' selected':'')+
   (mode==='schematic'?' schematic-component':'');
  el.dataset.id=c.id;
  el.dataset.type=c.type;
  el.style.cssText=`left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;transform:rotate(${c.rotation||0}deg);transform-origin:center center`;

  let name=document.createElement('div');
  name.className='name';
  name.textContent=definitions[c.type].name;

  let nameTop=-19;
  for(let box of nameBoxes){
   let overlap=!(c.x+c.w<box.x||c.x>box.x+box.w);
   if(overlap&&Math.abs(c.y-box.y)<35)
    nameTop=Math.min(nameTop,box.top-22);
  }
  name.style.top=nameTop+'px';
  nameBoxes.push({x:c.x,y:c.y,w:c.w,top:nameTop});
  el.appendChild(name);

  let b=document.createElement('div');
  b.className='body';
  b.innerHTML=body(c);
  el.appendChild(b);

  if(c.type==='panel'&&mode==='schematic'){
   let control=document.createElement('div');
   control.className='cb-standard-control';
   control.innerHTML=`
    <span>CB SYMBOL:</span>
    <button type="button" data-cb-standard="IEC" class="${cbSymbolStandard==='IEC'?'active':''}">IEC</button>
    <button type="button" data-cb-standard="ANSI" class="${cbSymbolStandard==='ANSI'?'active':''}">ANSI</button>
   `;
   el.appendChild(control);
  }

  pinPositions(c).forEach((p,i)=>{
   if(c.type==='panel'&&breakerGone(c,i))return;
   let pin=document.createElement('div');
   pin.className='pin'+(wires.some(w=>
    (w.a===c.id&&w.ap===i)||(w.b===c.id&&w.bp===i)
   )?' connected':'');
   if(wireStart&&wireStart.id===c.id&&wireStart.pin===i)
    pin.classList.add('wire-start');

   pin.dataset.pin='true';
   pin.dataset.component=c.id;
   pin.dataset.index=i;
   pin.style.left=(p.x-c.x)+'px';
   pin.style.top=(p.y-c.y)+'px';
   pin.title=label(c,i)||'Terminal';

   pin.addEventListener('click',e=>{
    e.stopPropagation();
    pinClick(c.id,i);
   });
   el.appendChild(pin);

   if((mode==='schematic'||c.type==='panel')&&label(c,i)){
    let t=document.createElement('div');
    t.className='pin-label';
    t.textContent=label(c,i);

    const leftSide=p.x<=c.x;
    const rightSide=p.x>=c.x+c.w;
    const switchComponent=c.type==='switch1'||c.type==='switch3';

    if(switchComponent){
     t.style.top=(p.y-c.y-9)+'px';
     if(leftSide){
      t.style.left='-7px';
      t.style.transform='translate(-100%,-50%)';
      t.style.textAlign='right';
     }else{
      t.style.left=(c.w+7)+'px';
      t.style.transform='translate(0,-50%)';
     }
    }else{
     if(rightSide)t.style.left=(p.x-c.x+9)+'px';
     else if(leftSide)t.style.left=(p.x-c.x-55)+'px';
     else t.style.left=(p.x-c.x+8)+'px';
     t.style.top=(p.y-c.y-13)+'px';
    }

    if(c.type==='panel'){
     if(i===2||i===3){
      t.style.top=(p.y-c.y+3)+'px';
      t.style.left=(p.x-c.x-12)+'px';
     }
     if(i===0||i===1||i===6||i===7){
      t.style.left=(p.x-c.x-58)+'px';
     }
    }
    el.appendChild(t);
   }
  });

  board.appendChild(el);
 });
}

/* Wire dragging: retain the last valid route when an attempted movement
   would pass through a component. Pointer capture is on boardWrap. */
document.addEventListener('pointermove',e=>{
 if(!wireDrag||e.pointerId!==wireDrag.pointerId)return;

 let w=wires[wireDrag.index];
 if(!w)return;

 let now=boardPoint(e.clientX,e.clientY);
 let dx=now.x-wireDrag.startPoint.x;
 let dy=now.y-wireDrag.startPoint.y;
 let route=wireDrag.original.map(p=>({...p}));

 if(wireDrag.mode==='whole'){
  if(!wireDrag.moved&&Math.hypot(dx,dy)<4)return;
  wireDrag.moved=true;
  route=translateWireRoute(route,dx,dy);
 }else{
  let i=wireDrag.segment;
  if(!route[i]||!route[i+1])return;

  if(wireDrag.axis==='horizontal'){
   route[i].y+=dy;
   route[i+1].y+=dy;
  }else{
   route[i].x+=dx;
   route[i+1].x+=dx;
  }
  route=simplifyRoute(route);
 }

 const dragObstacles=makeObstacles(w.a,w.b,[],0);
 const safe=wireDrag.mode==='whole'?route.length>=2:(route.length>=2&&routeClear(route,dragObstacles));

 if(safe){
  w.route=route;
  w.user=true;
  delete w.bends;
  if(wireDrag.mode==='whole')w.manual=true;
  wireDrag.blockedAttempt=false;
 }else{
  wireDrag.blockedAttempt=true;
 }

 render();
});

document.addEventListener('pointerup',e=>{
 if(wireDrag&&e.pointerId===wireDrag.pointerId){
  const blocked=wireDrag.blockedAttempt;
  const didMove=wireDrag.moved;
  wireDrag=null;
  if(!didMove&&!blocked){render();return;}
  if(blocked)
   log('Drag stopped: wires cannot pass through component bodies. Route kept at the last clear position.');
  else
   log('Wire route arrangement updated.');
 }
});

document.addEventListener('pointercancel',e=>{
 if(wireDrag&&e.pointerId===wireDrag.pointerId){
  wireDrag=null;
  render();
 }
});

function completeWire(id,i){
 if(!wireStart)return;
 if(wireStart.id===id&&wireStart.pin===i){
  cancelWire();return;
 }

 let a=components.find(c=>c.id===wireStart.id);
 let b=components.find(c=>c.id===id);
 if(!a||!b)return;

 if(a.type==='switch3'&&b.type==='switch3'){
  let x=label(a,wireStart.pin),y=label(b,i);
  if((x==='1'||x==='3')&&(y==='1'||y==='3')&&x!==y){
   alert('Incorrect traveler wiring. Terminal 1 must connect to 1, and terminal 3 must connect to 3.');
   log('Crossed 3-way traveler connection rejected.');
   wireStart=null;previewPoint=null;render();return;
  }
 }

 const roleA=terminalRole(a,wireStart.pin);
 const roleB=terminalRole(b,i);

 if(!document.body.classList.contains('free-eim')&&roleA&&roleB&&roleA!==roleB){
  alert('Terminal mismatch: '+label(a,wireStart.pin)+' is '+roleA+
        ', while '+label(b,i)+' is '+roleB+'. Choose the correct wire color and terminals.');
  log('Incompatible terminal connection rejected: '+roleA+' to '+roleB+'.');
  wireStart=null;previewPoint=null;render();return;
 }

 if(!document.body.classList.contains('free-eim')&&roleA&&roleA!==wireColor){
  alert('Wire color mismatch. '+label(a,wireStart.pin)+' must use '+roleA+' wiring.');
  log('Incorrect wire color rejected at '+label(a,wireStart.pin)+'.');
  wireStart=null;previewPoint=null;render();return;
 }

 if(!document.body.classList.contains('free-eim')&&roleB&&roleB!==wireColor){
  alert('Wire color mismatch. '+label(b,i)+' must use '+roleB+' wiring.');
  log('Incorrect wire color rejected at '+label(b,i)+'.');
  wireStart=null;previewPoint=null;render();return;
 }

 let dup=wires.some(w=>
  (w.a===wireStart.id&&w.ap===wireStart.pin&&w.b===id&&w.bp===i)||
  (w.b===wireStart.id&&w.bp===wireStart.pin&&w.a===id&&w.ap===i)
 );

 if(!dup){
  wires.push({a:wireStart.id,ap:wireStart.pin,b:id,bp:i,color:wireColor});
 }

 wireStart=null;
 previewPoint=null;
 selectedWireIndex=null;
 render();
 log(wireColor+' wire connected.');
 document.getElementById('wireHint').textContent='Selected '+wireColor+' wire. Connect another pair.';
}

function pinClick(id,i){
 if(!wireColor){
  log('Choose a wire color in the TOOLS menu first.');
  const info=document.getElementById('wireLogicInfo');
  if(info)info.textContent='No wire selected. Open TOOLS and choose Line, Neutral or Ground, then tap two terminals.';
  return;
 }
 if(!wireStart){
  wireStart={id,pin:i};
  document.getElementById('wireHint').textContent='Select the second terminal.';
  render();
  return;
 }
 completeWire(id,i);
}


/* The EIM tools now live directly in the persistent taskbar. */
let boardToolbarAutoHide=false;
let boardToolbarTimer=null;
function boardToolbar(){return document.querySelector('.eim-taskbar')}
function revealBoardToolbar(){const bar=boardToolbar();if(bar)bar.classList.remove('toolbar-auto-hidden')}
function scheduleBoardToolbarHide(){/* Taskbar stays visible for immediate access. */}
function toggleToolbarAutoHide(){boardToolbarAutoHide=false;revealBoardToolbar();}
function initBoardToolbarAutoHide(){revealBoardToolbar();}
function syncWireQuickToolbar(){
 const label=document.getElementById('dockWireLabel');
 const status=document.getElementById('dockWireStatus');
 if(label)label.textContent=wireColor==='L'?'Line Selected':wireColor==='N'?'Neutral Selected':wireColor==='G'?'Ground Selected':'No Wire';
 if(status)status.classList.toggle('active',!!wireColor);
 document.querySelectorAll('.wire-tool').forEach(b=>b.classList.toggle('active',b.classList.contains(wireColor==='L'?'line':wireColor==='N'?'neutral':wireColor==='G'?'ground':'__none')));
 updateWireLogicMenu();
}

const WIRE_NAMES={L:'Line (red)',N:'Neutral (blue)',G:'Ground (green)'};
function wireLogicRole(){
 if(!wireStart)return null;
 const c=components.find(v=>v.id===wireStart.id);
 return c?terminalRole(c,wireStart.pin):null;
}
function updateWireLogicMenu(){
 const role=wireLogicRole();
 document.querySelectorAll('.wire-tool').forEach(b=>{b.classList.remove('recommended');b.style.opacity='';});
 const info=document.getElementById('wireLogicInfo');
 if(!info)return;
 if(wireStart){
  const c=components.find(v=>v.id===wireStart.id);
  const t=c?label(c,wireStart.pin)||'terminal':'terminal';
  info.textContent=role?('Start terminal '+t+' is a '+role+' terminal. Tap the second terminal with '+WIRE_NAMES[wireColor]+' selected.'):('Start terminal '+t+' has no fixed function. Tap the second terminal with '+(wireColor?WIRE_NAMES[wireColor]:'no color')+' selected.');
 }else if(wireColor){
  info.textContent='Selected '+WIRE_NAMES[wireColor]+'. Tap two terminals to connect them. Change the color above at any time.';
 }else{
  info.textContent='Choose Line, Neutral or Ground above, then tap two terminals.';
 }
}
function setWire(c){
 if(!['L','N','G'].includes(c))return;
 wireColor=c;
 wireStart=null;
 previewPoint=null;
 document.getElementById('wireHint').textContent='Selected '+(c==='L'?'Line (red)':c==='N'?'Neutral (blue)':'Ground (green)')+' wire. Click two terminals.';
 syncWireQuickToolbar();
 render();
}
function cancelWire(){
 wireColor=null;
 wireStart=null;
 previewPoint=null;
 document.getElementById('wireHint').textContent='Choose a wire color.';
 syncWireQuickToolbar();
 render();
}
function setMode(m){
 mode=m;
 document.getElementById('schematicBtn').classList.toggle('active',m==='schematic');
 document.getElementById('realBtn').classList.toggle('active',m==='real');
 render();
}

/* Zoom controls */
function updateZoom(){
 board.style.zoom=boardZoom;
 const zl=document.getElementById('zoomLabel');if(zl)zl.textContent=Math.round(boardZoom*100)+'%';
}
function changeZoom(a){
 window.__userBoardZoom=true;
 let r=boardWrap.getBoundingClientRect();
 setZoomAt(Math.max(.25,Math.min(2,boardZoom+a)),r.left+r.width/2,r.top+r.height/2);
}
function resetZoom(){
 window.__userBoardZoom=true;
 let r=boardWrap.getBoundingClientRect();
 setZoomAt(1,r.left+r.width/2,r.top+r.height/2);
}
function setZoomAt(next,x,y){
 let r=board.getBoundingClientRect();
 let bx=(x-r.left)/boardZoom,by=(y-r.top)/boardZoom;
 boardZoom=next;
 updateZoom();
 let nr=board.getBoundingClientRect();
 boardWrap.scrollLeft+=nr.left+bx*boardZoom-x;
 boardWrap.scrollTop+=nr.top+by*boardZoom-y;
}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function midpoint(a,b){return{x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
function boardPoint(x,y){
 let r=board.getBoundingClientRect();
 return{x:(x-r.left)/boardZoom,y:(y-r.top)/boardZoom};
}

/* Board gestures and component dragging */
boardWrap.addEventListener('pointerdown',e=>{
 activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});

 if(activePointers.size>=2){
  drag=null;
  let pts=[...activePointers.values()];
  gesture={
   distance:distance(pts[0],pts[1]),
   midpoint:midpoint(pts[0],pts[1]),
   zoom:boardZoom
  };
  e.preventDefault();
  return;
 }

 if(e.target.closest('.pin,.breaker-toggle,.device-toggle,.cb-standard-control,.wire-handle,.wire-hit,.resize-handle,.rotate-handle'))return;

 let el=e.target.closest('.component');
 if(!el||wireColor&&wireStart)return;

 let c=components.find(v=>v.id===el.dataset.id);
 if(!c)return;

 let pt=boardPoint(e.clientX,e.clientY);
 drag={id:c.id,ox:pt.x-c.x,oy:pt.y-c.y,pointerId:e.pointerId};
 selected=c.id;
 selectedWireIndex=null;
 e.preventDefault();
 render();
});

boardWrap.addEventListener('pointermove',e=>{
 if(activePointers.has(e.pointerId))
  activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});

 if(activePointers.size>=2){
  e.preventDefault();
  drag=null;
  let pts=[...activePointers.values()];
  let mid=midpoint(pts[0],pts[1]);
  let dist=distance(pts[0],pts[1]);

  if(gesture){
   let z=Math.max(.25,Math.min(2,gesture.zoom*dist/(gesture.distance||1)));
   setZoomAt(z,mid.x,mid.y);
   boardWrap.scrollLeft-=mid.x-gesture.midpoint.x;
   boardWrap.scrollTop-=mid.y-gesture.midpoint.y;
  }
  return;
 }

 if(!drag||drag.pointerId!==e.pointerId)return;

 let c=components.find(v=>v.id===drag.id);
 if(!c)return;

 e.preventDefault();
 let p=boardPoint(e.clientX,e.clientY);
 c.x=Math.max(0,p.x-drag.ox);
 c.y=Math.max(0,p.y-drag.oy);
 render();
});

function finishPointer(e){
 activePointers.delete(e.pointerId);
 if(drag&&drag.pointerId===e.pointerId){
  drag=null;
  render();
 }
 if(activePointers.size<2)gesture=null;
}
boardWrap.addEventListener('pointerup',finishPointer);
boardWrap.addEventListener('pointercancel',finishPointer);

/* Breaker and device buttons */
document.addEventListener('click',e=>{
 let standardButton=e.target.closest('[data-cb-standard]');
 if(standardButton){
  cbSymbolStandard=standardButton.dataset.cbStandard;
  log('Circuit-breaker symbols changed to '+cbSymbolStandard+' style.');
  render();
  return;
 }

 let btn=e.target.closest('.breaker-toggle');
 if(btn){
  let c=components.find(v=>v.id===btn.dataset.id);
  if(!c)return;
  let k=btn.dataset.key;
  if(k==='main')c.main=!c.main;
  else c.branches[k]=!c.branches[k];
  log(k+' breaker '+((k==='main'?c.main:c.branches[k])?'ON':'OFF'));
  render();
  return;
 }

 let device=e.target.closest('.device-toggle');
 if(device){
  let c=components.find(v=>v.id===device.dataset.device);
  if(!c)return;
  c.on=!c.on;
  log(definitions[c.type].name+' switched '+(c.on?'ON':'OFF'));
  render();
 }
});

/* Project defaults and layout */
function addDefaults(){
 components=[];
 wires=[];
 idCounter=1;
 selected=null;
 selectedWireIndex=null;
 selectedWireIndices.clear();
 wireStart=null;
 wireColor=null;
 previewPoint=null;
 wireDrag=null;
 wireGroupingActive=false;
 cbSymbolStandard='IEC';

[['source',80,170],['meter',300,150],['panel',560,40],['lamp',980,180],['lamp',1230,180],['lamp',1480,180],['switch3',940,660],['switch1',940,830],['switch3',1180,660],['switch1',1180,830],['ground',100,660],['spo',360,660],['co',650,660]].forEach(p=>addComponent(...p));
 // Start with all components placed but no wires connected.
 // Learners must create every connection using the floating wire tools.
 wires=[];
 render();
}

function autoLayout(){
 let pos={
  source:[80,170],meter:[300,150],panel:[560,40],
  ground:[100,660],spo:[360,660],co:[650,660]
 };
 let n=0, switch3n=0, switch1n=0;
 components.forEach(c=>{
  if(c.type==='lamp'){
   c.x=980+n++*250;
   c.y=180;
  }else if(c.type==='switch3'){
   c.x=940+switch3n++*240;
   c.y=660;
  }else if(c.type==='switch1'){
   c.x=940+switch1n++*240;
   c.y=830;
  }else if(pos[c.type]){
   c.x=pos[c.type][0];
   c.y=pos[c.type][1];
  }
 });
 wires.forEach(w=>delete w.route);
 render();
 log('Default installation layout arranged.');
}

function clearWires(){
 wires=[];
 selectedWireIndex=null;
 selectedWireIndices.clear();
 wireDrag=null;
 wireGroupingActive=false;
 render();
 log('All wires cleared.');
}

function deleteSelected(){
 if(!selected)return;
 components=components.filter(c=>c.id!==selected);
 wires=wires.filter(w=>w.a!==selected&&w.b!==selected);
 selected=null;
 selectedWireIndex=null;
 render();
 log('Component deleted.');
}

function resetBoard(){
 if(confirm('Reset board?')){
  addDefaults();
  log('Board reset.');
 }
}

function saveProject(){
 let data={components,wires,idCounter,mode,cbSymbolStandard,wireGroupCounter};
 let blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
 let a=document.createElement('a');
 let url=URL.createObjectURL(blob);
 a.href=url;
 a.download='EIM-Lab-Project.json';
 a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function loadProject(){
 let input=document.createElement('input');
 input.type='file';
 input.accept='.json';

 input.onchange=()=>{
  let f=input.files[0];
  if(!f)return;

  let r=new FileReader();
  r.onload=()=>{
   try{
    let d=JSON.parse(r.result);
    components=(d.components||[]).filter(c=>c.type!=='trunking');
    wires=d.wires||[];

    /* Keep the current four-terminal switch arrangement.
       Older project files are migrated to the current terminal layout. */
    components.forEach(c=>{
     if(c.type==='switch1'){
      wires.forEach(w=>{
       if(w.a===c.id&&w.ap>3)w.ap=0;
       if(w.b===c.id&&w.bp>3)w.bp=0;
      });
     }
     if(c.type==='switch3'){
      wires.forEach(w=>{
       if(w.a===c.id&&w.ap>3)w.ap=0;
       if(w.b===c.id&&w.bp>3)w.bp=0;
      });
     }
    });

    idCounter=d.idCounter||1;
    mode=d.mode||'schematic';
    wireGroupCounter=d.wireGroupCounter||1;
    cbSymbolStandard=d.cbSymbolStandard==='ANSI'?'ANSI':'IEC';

    components.forEach(c=>{
     if(c.type==='panel'){
      c.w=definitions.panel.w;
      c.h=definitions.panel.h;
      c.branches=c.branches||{b40:true,b30:true,b20:true,b15:true};
      if(c.main===undefined)c.main=true;
     }
     if(c.on===undefined)c.on=true;
    });

    selected=null;
    selectedWireIndex=null;
    selectedWireIndices.clear();
    wireDrag=null;
    wireGroupingActive=false;
    setMode(mode);
    render();
    log('Project loaded. CB symbol standard: '+cbSymbolStandard+'.');
   }catch(e){
    alert('Invalid project file.');
   }
  };
  r.readAsText(f);
 };
 input.click();
}

/* ==========================================================
   ELECTRICAL CONNECTION GRAPH
   ========================================================== */
function graph(options={}){
 let adj={};
 let gn=(id,p)=>id+':'+p;
 let edge=(a,b)=>{
  (adj[a]??=[]).push(b);
  (adj[b]??=[]).push(a);
 };

 components.forEach(c=>
  definitions[c.type].pins.forEach((_,i)=>{
   adj[gn(c.id,i)]=[];
  })
 );

 wires.forEach(w=>{
  if(!options.color||w.color===options.color){
   edge(gn(w.a,w.ap),gn(w.b,w.bp));
  }
 });

 components.filter(c=>c.type==='meter').forEach(c=>{
  edge(gn(c.id,0),gn(c.id,2));
  edge(gn(c.id,1),gn(c.id,3));
 });

 components.filter(c=>c.type==='panel').forEach(c=>{
  edge(gn(c.id,2),gn(c.id,3));
  if(options.ignorePanelBus)return;

  if(c.main||options.ignoreBreakerState){
   Object.entries(breakerInfo).forEach(([key,v])=>{
    if(!c.out?.[key]&&(c.branches[key]||options.ignoreBreakerState)){
     edge(gn(c.id,0),gn(c.id,v.livePin));
     edge(gn(c.id,1),gn(c.id,v.neutralPin));
    }
   });
  }
 });

 /* 1-gang switch: physical terminal 0 (R) connects to terminal 1.
    The two lower terminals remain spare physical terminals. */
 components.filter(c=>c.type==='switch1').forEach(c=>{
  if(c.on||options.ignoreSwitchState)
   edge(gn(c.id,0),gn(c.id,1));
 });

 /* 3-way switch terminal logic:
    - terminal 0 is COM;
    - terminals 1 and 2 are traveler terminals marked 1 and 3;
    - COM connects to exactly one traveler according to switch position.
    - Line jumpers for the 1-gang switches are wired externally to the
      first 3-way switch COM; they are not simulated as an internal contact. */
 components.filter(c=>c.type==='switch3').forEach(c=>{
  edge(gn(c.id,0),gn(c.id,3)); // J is the second hole of COM: a live jumper point
  if(options.ignoreSwitchState){
   edge(gn(c.id,0),gn(c.id,1));
   edge(gn(c.id,0),gn(c.id,2));
  }else{
   edge(gn(c.id,0),gn(c.id,c.on?1:2));
  }
 });

 return adj;
}

function path(adj,start,end){
 if(!adj[start]||!adj[end])return false;
 let q=[start],seen=new Set(q);
 while(q.length){
  let n=q.shift();
  if(n===end)return true;
  for(let x of adj[n]||[]){
   if(!seen.has(x)){
    seen.add(x);
    q.push(x);
   }
  }
 }
 return false;
}

function comp(t){return components.find(c=>c.type===t)}
function node(id,p){return id+':'+p}

/* ==========================================================
   SUPPLY AND MAIN BREAKER TEST
   ========================================================== */
function checkSupply(faults,warnings=[]){
 let s=comp('source'),m=comp('meter'),p=comp('panel');

 if(!s)faults.push('AC SUPPLY MISSING: Add an AC supply.');
 if(!m)faults.push('METER BASE MISSING: Add a meter base.');
 if(!p)faults.push('PANEL BOARD MISSING: Add a panel board.');
 if(!s||!m||!p)return null;

 let gL=graph({color:'L'});
 let gN=graph({color:'N'});
 let gG=graph({color:'G'});

 if(!path(gL,node(s.id,0),node(m.id,0)))
  faults.push('LIVE SUPPLY MISSING: Connect AC Supply L to Meter Base IN_L.');

 if(!path(gN,node(s.id,1),node(m.id,1)))
  faults.push('NEUTRAL SUPPLY MISSING: Connect AC Supply N to Meter Base IN_N.');

 if(!path(gL,node(m.id,2),node(p.id,0)))
  faults.push('MAIN L1 MISSING: Connect Meter Base OUT_L to Panel MAIN_L1.');

 if(!path(gN,node(m.id,3),node(p.id,1)))
  faults.push('MAIN L2 / NEUTRAL MISSING: Connect Meter Base OUT_N to Panel MAIN_L2 (Neutral).');

 if(!path(gG,node(m.id,4),node(p.id,2)))
  faults.push('GROUND MISSING: Connect Meter Base G to Panel G1.');

 if(!p.main)
  warnings.push('60A MAIN BREAKER IS OFF: All branch circuits are de-energized.');

 return{s,m,p,gL,gN,gG};
}
/* ==========================================================
   LIGHTING CIRCUIT TEST
   ========================================================== */
function testLighting(info,faults,warnings=[]){
 const p=info.p;
 const wiringL=graph({color:'L',ignorePanelBus:true,ignoreSwitchState:true});
 const wiringN=graph({color:'N',ignorePanelBus:true,ignoreSwitchState:true});

 components.filter(c=>c.type==='lamp').forEach((lamp,index)=>{
  const lampName='LAMP '+String.fromCharCode(65+index);
  const liveBranches=[];
  const neutralBranches=[];
  const validBranches=[];

  Object.entries(breakerInfo).forEach(([key,b])=>{
   const liveConnected=path(wiringL,node(p.id,b.livePin),node(lamp.id,0));
   const neutralConnected=path(wiringN,node(p.id,b.neutralPin),node(lamp.id,1));

   if(liveConnected)liveBranches.push(key);
   if(neutralConnected)neutralBranches.push(key);
   if(liveConnected&&neutralConnected)validBranches.push(key);
  });

  if(!liveBranches.length){
   faults.push(lampName+' LIVE WIRING FAILED: Connect the lamp L terminal to the live terminal of any branch circuit breaker.');
  }

  if(!neutralBranches.length){
   faults.push(lampName+' NEUTRAL WIRING FAILED: Connect the lamp N terminal to the neutral terminal of its branch circuit breaker.');
  }

  if(liveBranches.length&&neutralBranches.length&&!validBranches.length){
   faults.push(lampName+' BRANCH MISMATCH: The lamp Line and Neutral must come from the same branch circuit breaker.');
  }

  if(!validBranches.length)return;

  if(!p.main){
   warnings.push(lampName+' NOT ENERGIZED: Turn ON the 60A MAIN breaker.');
   return;
  }

  if(!validBranches.some(k=>p.branches[k])){
   warnings.push(lampName+' NOT ENERGIZED: Turn ON its connected branch breaker ('+validBranches.map(k=>breakerInfo[k].label).join(' / ')+').');
   return;
  }

  if(!lampIsOn(lamp)){
   warnings.push(lampName+' IS NOT LIT: Check the switch position and switching connections.');
  }
 });
}

/* ==========================================================
   OUTLET TEST (ANY BRANCH BREAKER ALLOWED)
   ========================================================== */
function testOutlets(info,faults,warnings=[]){
 let p=info.p;
 const wiringL=graph({color:'L',ignorePanelBus:true,ignoreSwitchState:true});
 const wiringN=graph({color:'N',ignorePanelBus:true,ignoreSwitchState:true});

 components.filter(c=>c.type==='co'||c.type==='spo').forEach(o=>{
  const name=o.type.toUpperCase();
  const liveKeys=[],neutralKeys=[],validKeys=[];

  // No breaker assignment: any branch circuit breaker may feed any outlet.
  Object.entries(breakerInfo).forEach(([key,b])=>{
   const l=path(wiringL,node(p.id,b.livePin),node(o.id,0));
   const n=path(wiringN,node(p.id,b.neutralPin),node(o.id,1));
   if(l)liveKeys.push(key);
   if(n)neutralKeys.push(key);
   if(l&&n)validKeys.push(key);
  });

  if(!liveKeys.length)
   faults.push(name+' LIVE WIRING FAILED: Connect the outlet L terminal to the live terminal of any branch circuit breaker.');

  if(!neutralKeys.length)
   faults.push(name+' NEUTRAL WIRING FAILED: Connect the outlet N terminal to the neutral terminal (L2/N) of a branch circuit breaker.');

  if(liveKeys.length&&neutralKeys.length&&!validKeys.length)
   faults.push(name+' BRANCH MISMATCH: The outlet Line and Neutral must come from the same branch circuit breaker.');

  if(!p.main)
   warnings.push(name+' NOT ENERGIZED: The 60A MAIN breaker is OFF.');
  else if(validKeys.length&&!validKeys.some(k=>p.branches[k]))
   warnings.push(name+' NOT ENERGIZED: Turn ON its connected branch breaker ('+validKeys.map(k=>breakerInfo[k].label).join(' / ')+').');

  if(!path(info.gG,node(p.id,3),node(o.id,2)))
   faults.push(name+' GROUNDING FAILED: Connect outlet G to Panel G2.');
 });
}

/* ==========================================================
   GROUNDING TEST
   ========================================================== */
function testGrounding(info,faults){
 let g=comp('ground');

 if(!g){
  faults.push('GROUNDING SYSTEM MISSING: Install a grounding system.');
  return;
 }

 if(!path(info.gG,node(info.m.id,4),node(g.id,0)))
  faults.push('GROUND ELECTRODE CONNECTION MISSING: Meter Base G is not connected to the grounding system.');

 if(!path(info.gG,node(info.p.id,3),node(g.id,0)))
  faults.push('PANEL GROUNDING MISSING: Panel G2 must connect to the grounding system.');
}

/* ==========================================================
   SHORT CIRCUIT AND WIRING FAULT CHECK
   ========================================================== */
function testThreeWay(info,faults){
 const sw=components.filter(c=>c.type==='switch3'),adj={};
 const link=(a,b)=>{(adj[a]??=[]).push(b);(adj[b]??=[]).push(a);};
 components.forEach(c=>definitions[c.type].pins.forEach((_,i)=>adj[node(c.id,i)]??=[]));
 wires.filter(w=>w.color==='L').forEach(w=>link(node(w.a,w.ap),node(w.b,w.bp)));
 sw.forEach(c=>link(node(c.id,0),node(c.id,3)));
 const fed=c=>Object.values(breakerInfo).some(b=>path(adj,node(info.p.id,b.livePin),node(c.id,0)));
 const toLamp=c=>components.some(l=>l.type==='lamp'&&path(adj,node(c.id,0),node(l.id,0)));
 const done=new Set();
 sw.forEach(a=>{
  if(done.has(a.id)||!wires.some(w=>w.a===a.id||w.b===a.id))return;
  const b=sw.find(x=>x!==a&&!done.has(x.id)&&[1,2].some(i=>path(adj,node(a.id,i),node(x.id,i))));
  if(!b){faults.push('3-WAY SWITCH: Connect the travelers between the two switches, 1 to 1 and 3 to 3.');done.add(a.id);return;}
  done.add(a.id);done.add(b.id);
  if(![1,2].every(i=>path(adj,node(a.id,i),node(b.id,i))))faults.push('3-WAY SWITCH: Both travelers are needed, 1 to 1 and 3 to 3.');
  if(fed(a)&&fed(b)){faults.push('3-WAY SWITCH: Live must go to the COM of the first switch only. The second COM goes to the bulb.');return;}
  const first=fed(a)?a:fed(b)?b:null;
  if(!first){faults.push('3-WAY SWITCH: Connect Line from a branch breaker to the COM of the first switch.');return;}
  const second=first===a?b:a;
  if(!toLamp(second))faults.push('3-WAY SWITCH: Connect the COM of the second switch to the bulb L terminal.');
  if(components.some(g=>g.type==='switch1'&&path(adj,node(second.id,0),node(g.id,0))))faults.push('1-GANG SWITCH: Take its live jumper from the first 3-way switch (J), not from the second switch.');
 });
}

function testShorts(faults){
 wires.forEach(w=>{
  let a=components.find(c=>c.id===w.a);
  let b=components.find(c=>c.id===w.b);
  if(!a||!b)return;

  const roleA=terminalRole(a,w.ap);
  const roleB=terminalRole(b,w.bp);

  if((roleA==='L'&&roleB==='N')||(roleA==='N'&&roleB==='L'))
   faults.push('SHORT CIRCUIT: Line-to-Neutral connection detected.');

  if((roleA==='L'&&roleB==='G')||(roleA==='G'&&roleB==='L'))
   faults.push('GROUND FAULT: Line-to-Ground connection detected.');

  if((roleA&&roleA!==w.color)||(roleB&&roleB!==w.color))
   faults.push('WIRE COLOR ERROR: A conductor color does not match its connected terminal function.');
 });

 checkSwitchTerminalFaults(faults);
}

function checkSwitchTerminalFaults(faults){
 let sw=components.filter(c=>c.type==='switch3');

 for(let i=0;i<sw.length;i++){
  for(let j=i+1;j<sw.length;j++){
   let a=sw[i],b=sw[j];

   let cross=wires.some(w=>
    (w.a===a.id&&w.ap===1&&w.b===b.id&&w.bp===2)||
    (w.a===a.id&&w.ap===2&&w.b===b.id&&w.bp===1)||
    (w.b===a.id&&w.bp===1&&w.a===b.id&&w.ap===2)||
    (w.b===a.id&&w.bp===2&&w.a===b.id&&w.ap===1)
   );

   if(cross)
    faults.push('3-WAY TRAVELER FAULT: '+a.id+' and '+b.id+' must connect terminal 1 to 1 and terminal 3 to 3.');
  }
 }
}

/* ==========================================================
   MAIN CIRCUIT TEST
   ========================================================== */
// Strict check: each wire colour must match both terminals it touches
function checkWireRoles(faults){
 const names={L:'Line',N:'Neutral',G:'Ground'};
 wires.forEach(w=>[[w.a,w.ap],[w.b,w.bp]].forEach(([id,pin])=>{
  const c=components.find(x=>x.id===id);if(!c)return;
  const role=terminalRole(c,pin);
  if(role&&role!==w.color)faults.push('WRONG WIRE: '+names[w.color]+' wire on '+c.id+' terminal '+label(c,pin)+', which is a '+names[role]+' terminal.');
 }));
}
function runTest(){
 let faults=[],warnings=[];
 let info=checkSupply(faults,warnings);

 if(info){
  if(!info.p.branches.b40&&!info.p.branches.b30&&!info.p.branches.b20&&!info.p.branches.b15)
   warnings.push('ALL BRANCH BREAKERS ARE OFF: No branch circuit is energized.');

  testLighting(info,faults,warnings);
  testOutlets(info,faults,warnings);
  testGrounding(info,faults);
  testThreeWay(info,faults);
 }

 testShorts(faults);
 checkWireRoles(faults);
 faults=[...new Set(faults)];
 warnings=[...new Set(warnings)];

 let status=document.getElementById('testStatus');
 let list=document.getElementById('faultList');
 list.innerHTML='';

 if(faults.length){
  status.className='status fail';
  status.textContent='FAILED – '+faults.length+' wiring fault(s) detected.';

  faults.forEach(f=>{
   let p=document.createElement('p');
   p.textContent='✖ '+f;
   list.appendChild(p);
  });

  warnings.forEach(w=>{
   let p=document.createElement('p');
   p.textContent='⚠ '+w;
   list.appendChild(p);
  });

  showAlert(false,faults,warnings);
  log('Circuit FAILED: '+faults.length+' fault(s).');

 }else if(warnings.length){
  status.className='status warn';
  status.textContent='INCOMPLETE – Warnings detected.';

  warnings.forEach(w=>{
   let p=document.createElement('p');
   p.textContent='⚠ '+w;
   list.appendChild(p);
  });

  showAlert(false,[],warnings);
  log('Circuit test completed with warnings.');

 }else{
  status.className='status pass';
  status.textContent='PASSED – Required wiring paths are complete.';

  let p=document.createElement('p');
  p.textContent='✓ Supply, branch wiring, lighting, outlets, and grounding paths checked.';
  list.appendChild(p);

  showAlert(true,[],[]);
  log('Circuit test PASSED.');
 }

 render();
}

/* ==========================================================
   CIRCUIT RESULT SOUND FEEDBACK (Web Audio; no external files)
   Sounds are started by the user's Run Test action.
   ========================================================== */
let circuitAudioContext=null;
function getCircuitAudioContext(){
 const AudioCtx=window.AudioContext||window.webkitAudioContext;
 if(!AudioCtx)return null;
 try{if(!circuitAudioContext)circuitAudioContext=new AudioCtx();if(circuitAudioContext.state==='suspended')circuitAudioContext.resume();return circuitAudioContext;}catch(e){return null;}
}
let circuitAlarm=null;
function stopCircuitAlarm(){
 if(!circuitAlarm)return;
 const {ctx,master,oscs}=circuitAlarm;circuitAlarm=null;
 try{
  const t=ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(Math.max(.0001,master.gain.value),t);
  master.gain.exponentialRampToValueAtTime(.0001,t+.06);
  oscs.forEach(o=>{try{o.stop(t+.08)}catch(e){}});
 }catch(e){}
}
function playCircuitFailSound(){
 const ctx=getCircuitAudioContext();if(!ctx)return;
 stopCircuitAlarm();
 const now=ctx.currentTime,DURATION=6;   // long alarm: 6 seconds (stops early when the dialog is closed)

 // Loudness: hard limiter-style compressor after a full-scale master gain.
 const comp=ctx.createDynamicsCompressor();
 comp.threshold.value=-20;comp.knee.value=10;comp.ratio.value=20;comp.attack.value=.002;comp.release.value=.08;
 const master=ctx.createGain();
 master.gain.setValueAtTime(.0001,now);
 master.gain.exponentialRampToValueAtTime(1,now+.02);
 master.gain.setValueAtTime(1,now+DURATION-.35);
 master.gain.exponentialRampToValueAtTime(.0001,now+DURATION);
 master.connect(comp);comp.connect(ctx.destination);

 // Opening electric-arc crackle burst.
 const length=Math.floor(ctx.sampleRate*.3),buffer=ctx.createBuffer(1,length,ctx.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<length;i++){const decay=1-i/length;data[i]=(Math.random()*2-1)*decay;}
 const noise=ctx.createBufferSource();noise.buffer=buffer;
 const nf=ctx.createBiquadFilter();nf.type='bandpass';nf.frequency.setValueAtTime(2800,now);nf.frequency.exponentialRampToValueAtTime(500,now+.28);nf.Q.value=.7;
 const ng=ctx.createGain();ng.gain.value=.9;
 noise.connect(nf);nf.connect(ng);ng.connect(master);noise.start(now);noise.stop(now+.3);

 // Two-tone siren: alternating high/low pitch, square + sawtooth for a harsh, piercing alarm.
 const o1=ctx.createOscillator(),o2=ctx.createOscillator(),g1=ctx.createGain(),g2=ctx.createGain();
 o1.type='square';o2.type='sawtooth';g1.gain.value=.55;g2.gain.value=.4;
 for(let t=0,i=0;t<DURATION;t+=.35,i++){
  const f=i%2?740:1046;
  o1.frequency.setValueAtTime(f,now+t);
  o2.frequency.setValueAtTime(f*1.005,now+t);
 }
 o1.connect(g1);g1.connect(master);o2.connect(g2);g2.connect(master);
 o1.start(now);o2.start(now);o1.stop(now+DURATION);o2.stop(now+DURATION);
 circuitAlarm={ctx,master,oscs:[o1,o2]};
 o1.onended=()=>{if(circuitAlarm&&circuitAlarm.oscs[0]===o1)circuitAlarm=null;};
}
function playCircuitPassSound(){
 const ctx=getCircuitAudioContext();if(!ctx)return;
 const now=ctx.currentTime;
 // Bright two-note green-check chime.
 [[784,0],[1174.66,.13]].forEach(([freq,delay])=>{
  const osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type='sine';osc.frequency.setValueAtTime(freq,now+delay);
  gain.gain.setValueAtTime(.0001,now+delay);gain.gain.exponentialRampToValueAtTime(.16,now+delay+.018);gain.gain.exponentialRampToValueAtTime(.0001,now+delay+.42);
  osc.connect(gain);gain.connect(ctx.destination);osc.start(now+delay);osc.stop(now+delay+.44);
 });
}
function playCircuitWarningSound(){
 const ctx=getCircuitAudioContext();if(!ctx)return;const now=ctx.currentTime;
 const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.setValueAtTime(440,now);
 gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.09,now+.02);gain.gain.exponentialRampToValueAtTime(.0001,now+.2);
 osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+.21);
}

/* ==========================================================
   TEST RESULT ALERT
   ========================================================== */
function showAlert(pass,faults,warnings=[]){
 const alertLayer=document.getElementById('alert');
 alertLayer.classList.remove('arc-fail','chime-pass');
 if(pass){alertLayer.classList.add('chime-pass');playCircuitPassSound();}
 else if(faults.length){alertLayer.classList.add('arc-fail');playCircuitFailSound();}
 else{playCircuitWarningSound();}
 let box=document.getElementById('alertBox');
 let details=document.getElementById('alertDetails');
 box.className='alert-box'+(pass?' pass':'');
 details.innerHTML='';

 let title=document.getElementById('alertTitle');
 let message=document.getElementById('alertMessage');
 let icon=document.getElementById('alertIcon');

 if(pass){
  icon.textContent='✓';
  title.textContent='Circuit Passed!';
  message.textContent='Required wiring paths are complete in this simulator.';

 }else if(faults.length){
  icon.textContent='✖';
  title.textContent='Circuit Failed';
  message.textContent='Incorrect or missing wiring connections have been detected.';

 }else{
  icon.textContent='⚠';
  title.textContent='Circuit Incomplete';
  message.textContent='The wiring may be complete, but one or more breakers or switches are not in the required operating position.';
 }

 if(faults.length){
  let heading=document.createElement('li');
  heading.style.fontWeight='bold';
  heading.textContent='WIRING FAULTS';
  details.appendChild(heading);

  faults.forEach(f=>{
   let li=document.createElement('li');
   li.textContent=f;
   details.appendChild(li);
  });
 }

 if(warnings.length){
  let heading=document.createElement('li');
  heading.style.fontWeight='bold';
  heading.textContent='WARNINGS';
  details.appendChild(heading);

  warnings.forEach(w=>{
   let li=document.createElement('li');
   li.textContent=w;
   details.appendChild(li);
  });
 }

 if(pass){
  let li=document.createElement('li');
  li.textContent='No missing required wiring paths detected.';
  details.appendChild(li);
 }

 document.getElementById('alert').classList.add('show');
}

function closeAlert(){stopCircuitAlarm();document.getElementById('alert').classList.remove('arc-fail','chime-pass');
 document.getElementById('alert').classList.remove('show');
}


/* ==========================================================
   WELCOME MENU AND TECHNICAL LEARNING CENTER
   ========================================================== */

/* ==========================================================
   SAMPLE WIRING DIAGRAMS (top menu)
   Each sample is built with the same component and terminal
   indices the simulator already uses, so Run Test can verify it.
   ========================================================== */
const SAMPLE_DIAGRAMS=[
 {id:'service',title:'1. Service entrance & grounding',desc:'AC supply → meter base → panel board, with the grounding electrode.',
  build:({base})=>{base();}},
 {id:'lamp1',title:'2. One lamp with a 1-gang switch',desc:'15A branch → 1-gang switch → lamp, neutral returned to the panel.',
  build:({add,wire,base})=>{
   const {p}=base();const sw=add('switch1',940,660),lp=add('lamp',980,180);
   wire(p,10,sw,0,'L');wire(sw,1,lp,0,'L');wire(p,11,lp,1,'N');}},
 {id:'threeway',title:'3. Lamp controlled from two places (3-way)',desc:'Red line: 15A branch → first 3-way COM; travelers 1–1 and 3–3; second 3-way COM → first lamp L. Blue neutral → lamp N.',
  build:({add,wire,base})=>{
   const {p}=base();const a=add('switch3',940,660),b=add('switch3',1180,660),lp=add('lamp',980,180);
   // RED LINE: panel branch → first switch COM; second switch COM → FIRST LAMP L.
   wire(p,10,a,0,'L');wire(a,1,b,1,'L');wire(a,2,b,2,'L');wire(b,0,lp,0,'L');
   // BLUE NEUTRAL: panel neutral → first lamp N.
   wire(p,11,lp,1,'N');}},
 {id:'co',title:'4. Convenience outlet with ground',desc:'30A branch live and neutral to the outlet; outlet ground to the panel.',
  build:({add,wire,base})=>{
   const {p}=base();const o=add('co',650,660);
   wire(p,6,o,0,'L');wire(p,7,o,1,'N');wire(o,2,p,3,'G');}},
 {id:'spo',title:'5. Special purpose outlet with ground',desc:'20A branch live and neutral to the outlet; outlet ground to the panel.',
  build:({add,wire,base})=>{
   const {p}=base();const o=add('spo',650,660);
   wire(p,8,o,0,'L');wire(p,9,o,1,'N');wire(o,2,p,3,'G');}},
 {id:'full',title:'6. Complete installation (all circuits)',desc:'Red line from the second 3-way COM goes directly to the first lamp L; travelers connect 1–1 and 3–3. Includes two 1-gang lamp circuits and grounded outlets.',
  build:({add,wire,base})=>{
   const {p}=base();
   const l1=add('lamp',980,180),l2=add('lamp',1230,180),l3=add('lamp',1480,180);
   const a=add('switch3',940,660),sw1=add('switch1',940,830),b=add('switch3',1180,660),sw2=add('switch1',1180,830);
   const spo=add('spo',360,660),co=add('co',650,660);
   // LAMP 1 (A): RED line from the SECOND 3-way switch COM directly to lamp L.
   wire(p,10,a,0,'L');wire(a,1,b,1,'L');wire(a,2,b,2,'L');
   wire(b,0,l1,0,'L');
   // BLUE neutral from panel neutral directly to lamp N.
   wire(p,11,l1,1,'N');
   // Lamps B and C: 1-gang switches fed by line jumpers from the first 3-way COM
   wire(a,3,sw1,0,'L');wire(sw1,1,l2,0,'L');wire(p,11,l2,1,'N');
   wire(sw1,0,sw2,0,'L');wire(sw2,1,l3,0,'L');wire(p,11,l3,1,'N');
   // Outlets
   wire(p,6,co,0,'L');wire(p,7,co,1,'N');wire(co,2,p,3,'G');
   wire(p,8,spo,0,'L');wire(p,9,spo,1,'N');wire(spo,2,p,3,'G');}}
];

function buildSampleData(def){
 const comps=[],ws=[];let n=1;
 const add=(type,x,y)=>{
  const d=definitions[type];
  const c={id:'C'+n++,type,x,y,w:d.w,h:d.h,on:true,main:true,rotation:0,out:{b20b:true},branches:{b40:true,b30:true,b20:true,b15:true,b20b:true}};
  comps.push(c);return c.id;
 };
 const wire=(a,ap,b,bp,color,route=null)=>ws.push({a,ap,b,bp,color,...(route?{route,manual:true}:{})});
 const base=()=>{
  const s=add('source',80,170),m=add('meter',300,150),p=add('panel',560,40),g=add('ground',100,660);
  wire(s,0,m,0,'L');wire(m,2,p,0,'L');
  wire(s,1,m,1,'N');wire(m,3,p,1,'N');
  wire(m,4,p,2,'G');wire(p,3,g,0,'G');
  return {s,m,p,g};
 };
 def.build({add,wire,base});
 return {components:comps,wires:ws,nextId:n};
}
function buildSample(def){
 const d=buildSampleData(def);
 components=d.components;wires=d.wires;idCounter=d.nextId;
}

/* Draws a sample as a wiring diagram (SVG) using the board's own symbols and wire routing. */
function renderSampleDiagramSVG(def){
 const saved={components,wires};
 try{
  const d=buildSampleData(def);
  components=d.components;wires=d.wires;
  const reserved=[],routes=[];
  wires.forEach(w=>{const r=routeWire(w,reserved);if(r.length>=2){reserved.push(r);routes.push({r,color:w.color});}});
  let x1=Infinity,y1=Infinity,x2=-Infinity,y2=-Infinity;
  const grow=(x,y)=>{x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);};
  components.forEach(c=>{grow(c.x-70,c.y-30);grow(c.x+c.w+70,c.y+c.h+30);});
  routes.forEach(o=>o.r.forEach(p=>grow(p.x,p.y)));
  const pad=30;x1-=pad;y1-=pad;x2+=pad;y2+=pad;
  const col={L:'#d93b3b',N:'#1f7bdc',G:'#17995f'};
  let out='';
  routes.forEach(o=>{out+='<path d="'+pathForRoute(o.r)+'" fill="none" stroke="'+col[o.color]+'" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>';});
  if(tidyWires)teeDots().forEach(t=>{out+='<circle cx="'+t.x+'" cy="'+t.y+'" r="4.5" fill="#172d3e"/>';});
  components.forEach(c=>{
   const sym=schematicSymbol(c).replace('<svg ','<svg x="'+c.x+'" y="'+c.y+'" width="'+c.w+'" height="'+c.h+'" ');
   out+=sym;
   out+='<text x="'+c.x+'" y="'+(c.y-8)+'" font-size="12" font-weight="700" fill="#10283a" font-family="Arial,sans-serif">'+definitions[c.type].name+'</text>';
  });
  components.forEach(c=>pinPositions(c).forEach((p,i)=>{
   out+='<circle cx="'+p.x+'" cy="'+p.y+'" r="4.5" fill="#f5c84d" stroke="#142f43" stroke-width="1.5"/>';
   const t=label(c,i);
   if(t){
    const left=p.x<=c.x,right=p.x>=c.x+c.w;
    const tx=left?p.x-8:right?p.x+8:p.x+8,ty=(left||right)?p.y-7:p.y-7,anchor=left?'end':'start';
    out+='<text x="'+tx+'" y="'+ty+'" font-size="9" font-weight="700" fill="#10283a" text-anchor="'+anchor+'" stroke="#f4f6f7" stroke-width="3" paint-order="stroke" font-family="Arial,sans-serif">'+t+'</text>';
   }
  }));
  const vw=x2-x1,vh=y2-y1;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+x1+' '+y1+' '+vw+' '+vh+'" width="100%" style="display:block;min-width:'+Math.min(1100,Math.round(vw*.6))+'px;background:#f4f6f7;border-radius:8px" role="img" aria-label="Wiring diagram: '+def.title+'">'+out+'</svg>';
 }finally{
  components=saved.components;wires=saved.wires;
 }
}

function showSamplePreview(id){
 const def=SAMPLE_DIAGRAMS.find(d=>d.id===id);
 if(!def)return;
 toggleSamplesMenu(false);
 const m=document.getElementById('samplePreview');if(!m)return;
 m.querySelector('.sp-title').textContent=def.title;
 m.querySelector('.sp-desc').textContent=def.desc;
 m.querySelector('.sp-diagram').innerHTML=renderSampleDiagramSVG(def);
 m.querySelector('.sp-load').onclick=()=>loadSampleDiagram(id);
 m.classList.add('open');
 m.querySelector('.sp-diagram').scrollTop=0;m.querySelector('.sp-diagram').scrollLeft=0;
}
function closeSamplePreview(){const m=document.getElementById('samplePreview');if(m)m.classList.remove('open');}

function toggleSamplesMenu(force){
 const list=document.getElementById('samplesList');let btn=document.getElementById('samplesBtn');
 const top=document.getElementById('eimSamples');if(top&&btn&&!btn.offsetParent)btn=top;
 if(!list||!btn)return;
 const open=force===undefined?!list.classList.contains('open'):force;
 if(open){
  const r=btn.getBoundingClientRect(),w=Math.min(320,window.innerWidth-16);
  list.style.width=w+'px';
  list.style.left=Math.max(8,Math.min(r.left,window.innerWidth-w-8))+'px';
  list.style.top=(r.bottom+6)+'px';
  list.style.maxHeight=Math.max(200,window.innerHeight-r.bottom-20)+'px';
 }
 list.classList.toggle('open',open);
 btn.setAttribute('aria-expanded',String(open));
}

function loadSampleDiagram(id){
 const def=SAMPLE_DIAGRAMS.find(d=>d.id===id);
 if(!def)return;
 toggleSamplesMenu(false);
 closeSamplePreview();
 buildSample(def);
 selected=null;selectedWireIndex=null;selectedWireIndices.clear();
 wireStart=null;wireColor=null;previewPoint=null;wireDrag=null;wireGroupingActive=false;
 syncWireQuickToolbar();
 render();
 const st=document.getElementById('testStatus');
 if(st){st.className='status';st.textContent='Sample loaded: '+def.title+'. Press Run Test to check it.';}
 const fl=document.getElementById('faultList');if(fl)fl.textContent='No test performed.';
 const wrap=document.getElementById('boardWrap');if(wrap){wrap.scrollTop=0;wrap.scrollLeft=0;}
 log('Sample diagram loaded: '+def.title+'.');
}

function initSamplesMenu(){
 if(document.getElementById('samplesList'))return;
 const list=document.createElement('div');
 list.id='samplesList';list.setAttribute('role','menu');
 list.innerHTML='<div class="samples-heading">SAMPLE WIRING DIAGRAMS · TAP TO VIEW</div>';
 SAMPLE_DIAGRAMS.forEach(d=>{
  const b=document.createElement('button');
  b.type='button';b.setAttribute('role','menuitem');
  const t=document.createElement('strong');t.textContent=d.title;
  const sm=document.createElement('small');sm.textContent=d.desc;
  b.append(t,sm);
  b.addEventListener('click',()=>showSamplePreview(d.id));
  list.appendChild(b);
 });
 document.body.appendChild(list);
 const modal=document.createElement('div');
 modal.id='samplePreview';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');
 modal.innerHTML='<div class="sp-box"><div class="sp-head"><div><h2 class="sp-title"></h2><p class="sp-desc"></p></div><button type="button" class="sp-x" aria-label="Close">✕</button></div>'+
  '<div class="sp-legend"><span><i style="background:#d93b3b"></i>Line</span><span><i style="background:#1f7bdc"></i>Neutral</span><span><i style="background:#17995f"></i>Ground</span><em>Scroll or pan the diagram to see all of it.</em></div>'+
  '<div class="sp-diagram"></div>'+
  '<div class="sp-actions"><button type="button" class="success sp-load">Load on board (replaces wiring)</button><button type="button" class="sp-close">Close</button></div></div>';
 document.body.appendChild(modal);
 modal.querySelector('.sp-x').addEventListener('click',closeSamplePreview);
 modal.querySelector('.sp-close').addEventListener('click',closeSamplePreview);
 modal.addEventListener('click',e=>{if(e.target===modal)closeSamplePreview();});
 document.addEventListener('click',e=>{if(!e.target.closest('#samplesList,#samplesBtn,#eimSamples'))toggleSamplesMenu(false);});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){toggleSamplesMenu(false);closeSamplePreview();}});
 window.addEventListener('resize',()=>toggleSamplesMenu(false),{passive:true});
}
initSamplesMenu();

const learningModules={
 eim:{title:'EIM Installation',subtitle:'Electrical Installation and Maintenance',intro:'Learn how electrical installations are planned, wired, inspected and tested. The existing EIM Virtual Installation Lab is available for hands-on circuit layout and wiring practice.',sections:[['Core learning areas','<ul><li>Electrical supply, service entrance, meter base and panelboard functions</li><li>Line, neutral and equipment grounding conductors</li><li>Branch circuits for lighting, convenience outlets and special-purpose outlets</li><li>Switching circuits, including one-way and two-way/three-way control</li><li>Overcurrent protection, conductor ampacity and grounding/bonding</li></ul>'],['Common EIM tools','<ul><li><b>Combination pliers:</b> gripping, twisting and cutting conductors</li><li><b>Long-nose pliers:</b> reaching and bending wires in tight spaces</li><li><b>Side-cutting pliers:</b> cutting conductors</li><li><b>Wire stripper:</b> removing insulation without damaging the conductor</li><li><b>Insulated screwdrivers:</b> tightening terminal screws using properly rated tools</li><li><b>Fish tape:</b> pulling conductors through raceways</li><li><b>Conduit bender and hacksaw:</b> shaping and preparing raceways</li></ul>'],['Testing instruments','<ul><li><b>Digital multimeter:</b> measures voltage, resistance and current when used with correct settings and terminals</li><li><b>Clamp meter:</b> measures current around a conductor without opening the circuit</li><li><b>Insulation resistance tester:</b> checks insulation condition</li><li><b>Continuity tester:</b> checks whether a conductive path exists</li><li><b>Non-contact voltage detector:</b> preliminary indication only; not a substitute for proving de-energization with an appropriately rated tester</li></ul>']]},
 fire:{title:'Fire Detection and Alarm System',subtitle:'Fire alarm fundamentals',intro:'A fire detection and alarm system detects signs of fire and alerts occupants. System design and installation must follow the applicable fire code, approved plans, equipment listing and manufacturer instructions.',sections:[['Main system components','<ul><li><b>Fire alarm control panel (FACP):</b> supervises devices and controls alarm functions</li><li><b>Smoke detector:</b> detects smoke particles</li><li><b>Heat detector:</b> responds to a specified temperature or rate of temperature rise</li><li><b>Manual call point / pull station:</b> allows a person to initiate an alarm</li><li><b>Notification appliances:</b> horns, bells, speakers and visual strobes</li><li><b>Power supply and batteries:</b> provide normal and standby power</li><li><b>Modules:</b> monitor inputs or control compatible external equipment</li></ul>'],['Common system types','<p><b>Conventional:</b> devices are grouped by zones; the panel indicates the zone in alarm. <b>Addressable:</b> compatible devices have individual addresses, allowing more precise identification and system diagnostics.</p>'],['Installation and testing concepts','<ul><li>Study approved plans and device coverage before installation.</li><li>Use the cable type, circuit class and wiring method specified for the system.</li><li>Separate and protect circuits as required by the applicable code and manufacturer.</li><li>Test initiating devices, notification appliances, supervision, trouble signals and standby power.</li></ul>']]},
 cctv:{title:'CCTV Installation',subtitle:'Video surveillance fundamentals',intro:'A CCTV system captures, transmits, records and displays video for security monitoring. Good installation considers coverage, lighting, storage, network capacity, privacy and electrical safety.',sections:[['Main components','<ul><li><b>Camera:</b> fixed, varifocal, dome, bullet, PTZ or panoramic</li><li><b>DVR:</b> commonly records analog camera systems</li><li><b>NVR:</b> records IP camera video over a network</li><li><b>PoE switch:</b> can carry data and compatible camera power over Ethernet</li><li><b>Hard drive:</b> stores recorded footage</li><li><b>Monitor/router:</b> viewing and network access</li><li><b>Power supply/UPS:</b> provides suitable power and backup</li></ul>'],['Cabling and layout','<p>Coaxial cable is common in many analog systems. Ethernet cable such as Cat5e/Cat6 is common for IP cameras. Plan cable routes, maximum supported distances, weather protection, grounding/surge protection and service access according to equipment specifications.</p>'],['Installation checklist','<ul><li>Position cameras to cover the intended area while avoiding unnecessary privacy intrusion.</li><li>Check backlight, night lighting, focus and field of view.</li><li>Set recording schedule, time/date, retention and user access.</li><li>Test live view, playback, motion events, remote access and backup power.</li></ul>']]},
 electrical:{title:'Electrical Learning Center',subtitle:'Electrical fundamentals, formulas and tools',intro:'Build a foundation in electrical quantities, circuit behavior, measuring instruments, hand tools and safe work practices.',sections:[['Electrical quantities','<ul><li><b>Voltage (V):</b> electrical potential difference; measured in volts</li><li><b>Current (I):</b> rate of electric charge flow; measured in amperes</li><li><b>Resistance (R):</b> opposition to current; measured in ohms (Ω)</li><li><b>Power (P):</b> rate of electrical energy transfer; measured in watts</li><li><b>Energy:</b> power used over time; commonly measured in watt-hours or kilowatt-hours</li><li><b>Frequency:</b> cycles per second in AC; measured in hertz (Hz)</li></ul>'],['Ohm’s law','<p>For a simple resistive circuit, Ohm’s law relates voltage, current and resistance. If voltage increases while resistance stays constant, current increases. If resistance increases while voltage stays constant, current decreases.</p><div class="formula">V = I × R</div><div class="formula">I = V ÷ R &nbsp; · &nbsp; R = V ÷ I</div>'],['Power formulas','<div class="formula">P = V × I</div><p>For a resistive DC circuit, useful forms include P = I²R and P = V²/R. For AC circuits with reactive loads, real power also depends on power factor; do not apply the simple DC formula blindly.</p>'],['Series and parallel circuits','<p><b>Series:</b> the same current flows through each component; resistances add. <b>Parallel:</b> each branch has the same voltage; branch currents add. An open component in a simple series path interrupts the whole path, while an open branch in a parallel circuit does not necessarily stop other branches.</p>'],['Electrical tools and instruments','<ul><li><b>Multimeter:</b> voltage, resistance and current (correct jack and range are essential)</li><li><b>Clamp meter:</b> current measurement around one conductor</li><li><b>Insulation tester:</b> insulation resistance</li><li><b>Continuity tester:</b> continuity of a de-energized circuit</li><li><b>Wire stripper, pliers, screwdrivers, crimping tool:</b> conductor preparation and termination</li><li><b>Fish tape, conduit bender, level and tape measure:</b> installation and layout tools</li></ul>'],['Electrical safety','<ul><li>De-energize, isolate and apply lockout/tagout before work.</li><li>Verify absence of voltage with an appropriately rated tester; prove the tester before and after use.</li><li>Use tools and PPE suitable for the task and hazard.</li><li>Never measure resistance on an energized circuit.</li><li>Never place a meter in current mode directly across a voltage source.</li><li>Follow PEC, applicable regulations and equipment instructions.</li></ul>']]}
};
function showWelcome(){document.body.classList.add('app-hidden');document.getElementById('welcomeScreen').style.display='block';document.getElementById('learningScreen').style.display='none';}
function launchEIMLab(){document.body.classList.remove('app-hidden');document.getElementById('welcomeScreen').style.display='none';document.getElementById('learningScreen').style.display='none';window.scrollTo(0,0);const wrap=document.getElementById('boardWrap');if(wrap){wrap.scrollTop=0;wrap.scrollLeft=0;requestAnimationFrame(()=>{wrap.scrollTop=0;wrap.scrollLeft=0;});}}
function openLearning(key){window.currentLearningKey=key;
 const m=learningModules[key];if(!m)return;
 let html=`<div class="learning-hero"><div class="welcome-kicker">${m.subtitle}</div><h1>${m.title}</h1><p>${m.intro}</p><div class="learning-actions">${key==='eim'?'<button class="success" onclick="launchEIMLab()">Open EIM Installation Simulator →</button>':(['fire','cctv'].includes(key)?'<button class="success" onclick="scrollToBasicSimulator()">Open Practice Simulator →</button>':'')}<button onclick="showWelcome()">Choose another module</button></div></div>`;
 m.sections.forEach((sec,i)=>{html+=`<section class="learning-section"><h2>${i+1}. ${sec[0]}</h2>${sec[1]}</section>`;});
 if(key==='electrical')html+=`<section class="learning-section"><h2>Ohm’s Law Quick Calculator</h2><p>Enter voltage and resistance to calculate current and power for a simple resistive circuit.</p><div class="calc-row"><label>Voltage (V)<input id="ohmV" type="number" min="0" step="any" value="12"></label><label>Resistance (Ω)<input id="ohmR" type="number" min="0.001" step="any" value="6"></label><button class="success" onclick="calculateOhms()">Calculate</button></div><div id="ohmResult" class="calc-result">Current: 2 A · Power: 24 W</div></section>`;
 html+=`<div class="learning-note">Educational reference only. Actual electrical work, fire alarm systems and CCTV must be designed, installed, tested and maintained by competent persons using applicable codes, approved plans and manufacturer instructions.</div>`;
 document.getElementById('learningContent').innerHTML=html;
 document.getElementById('welcomeScreen').style.display='none';document.getElementById('learningScreen').style.display='block';document.body.classList.add('app-hidden');window.scrollTo(0,0);
}

function calculateOhms(){
 const v=Number(document.getElementById('ohmV').value),r=Number(document.getElementById('ohmR').value),out=document.getElementById('ohmResult');
 if(!Number.isFinite(v)||!Number.isFinite(r)||v<0||r<=0){out.textContent='Enter a voltage of 0 or more and a resistance greater than 0 Ω.';return;}
 const i=v/r,p=v*i;out.textContent=`Current: ${i.toPrecision(5)} A · Power: ${p.toPrecision(5)} W`;
}

/* ==========================================================
   INITIALIZE SIMULATOR
   ========================================================== */
addDefaults();
updateZoom();
render();
syncWireQuickToolbar();


/* ==========================================================
   INTEGRATED ANIMATION CONTROLLER — ALL MODULES
   Wraps existing functions; does not replace simulator logic.
   ========================================================== */
(function(){
 const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let overlayTimer=null;
 function ensureOverlay(){
  if(document.getElementById('hubLoadingOverlay'))return;
  const el=document.createElement('div');el.id='hubLoadingOverlay';
  el.innerHTML='<div class="hub-loader" aria-hidden="true"></div><div class="hub-loading-text">OPENING TRAINING MODULE</div><div class="hub-loading-sub">Philippine Technical Learning Hub</div>';
  document.body.appendChild(el);
 }
 function loading(label,duration=420){
  if(reduce)return;
  ensureOverlay();const el=document.getElementById('hubLoadingOverlay');
  el.querySelector('.hub-loading-text').textContent=label;
  el.classList.add('active');clearTimeout(overlayTimer);
  overlayTimer=setTimeout(()=>el.classList.remove('active'),duration);
 }
 function enter(el){if(!el||reduce)return;el.classList.remove('hub-screen-enter');void el.offsetWidth;el.classList.add('hub-screen-enter');}
 function animateCards(root){if(!root||reduce)return;root.querySelectorAll('.module-card,.learning-card,.menu-card,.sim-palette button').forEach((el,i)=>{el.style.animation='none';void el.offsetWidth;el.style.animation='hubCardIn .48s ease both';el.style.animationDelay=Math.min(i*.045,.5)+'s';});}
 function animateBoard(selector){const el=document.querySelector(selector);if(!el||reduce)return;el.classList.remove('view-switch-animation');void el.offsetWidth;el.classList.add('view-switch-animation');}
 function animatePanels(root=document){if(reduce)return;root.querySelectorAll('.monitor-card,.sim-palette,.sim-workspace,.sim-controls,.learning-section').forEach((el,i)=>{el.classList.remove('hub-panel-enter');el.style.animationDelay=Math.min(i*.035,.35)+'s';void el.offsetWidth;el.classList.add('hub-panel-enter');});}
 function wrap(name,after,before){const original=window[name];if(typeof original!=='function'||original.__hubWrapped)return;const wrapped=function(...args){if(before)before.apply(this,args);const result=original.apply(this,args);if(after)after.apply(this,args);return result;};wrapped.__hubWrapped=true;window[name]=wrapped;}
 window.hubShowLoading=(label='OPENING TRAINING MODULE')=>loading(label,700);
 window.hubHideLoading=()=>{const el=document.getElementById('hubLoadingOverlay');if(el){clearTimeout(overlayTimer);el.classList.remove('active');}};
 window.hubAnimateView=animateBoard;
 window.hubAnimatePanels=animatePanels;
 window.hubAnimateResult=(el,ok)=>{if(!el||reduce)return;el.classList.remove('hub-result-pass','hub-result-fail');void el.offsetWidth;el.classList.add(ok?'hub-result-pass':'hub-result-fail');};
 window.hubOpeningAnimation=()=>{const w=document.getElementById('welcomeScreen');enter(w);animateCards(w);};
 // Attach to existing navigation functions after they have been declared.
 wrap('showWelcome',()=>{window.hubHideLoading();window.hubOpeningAnimation();});
 wrap('launchEIMLab',()=>{window.hubHideLoading();animateBoard('#boardWrap');animatePanels(document);});
 wrap('openLearning',(key)=>{window.hubHideLoading();const screen=document.getElementById('learningScreen');enter(screen);animateCards(screen);animatePanels(screen);});
 wrap('setMode',()=>animateBoard('#boardWrap'));
 wrap('setBasicMode',(key)=>animateBoard('#'+key+'Board'));
 wrap('addBasicDevice',(key)=>{animateBoard('#'+key+'Board');});
 wrap('checkBasicSimulator',(key)=>{const status=document.getElementById(key+'Status');if(status)window.hubAnimateResult(status,status.classList.contains('pass'));});
 wrap('runTest',()=>{const result=document.getElementById('alert');if(result)window.hubAnimateResult(result,result.querySelector('.alert-box.pass')!==null);});
 // Initial welcome/menu animation. No artificial wait before interaction.
 const start=()=>{ensureOverlay();window.hubHideLoading();window.hubOpeningAnimation();};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 // Animate dynamically rendered learning content and module boards.
 const observer=new MutationObserver(records=>{for(const rec of records){for(const node of rec.addedNodes){if(node.nodeType===1){if(node.matches('.learning-section,.basic-sim,.sim-board')){if(!reduce){node.classList.remove('hub-panel-enter');void node.offsetWidth;node.classList.add('hub-panel-enter');}}}}}});
 observer.observe(document.body,{childList:true,subtree:true});
})();
