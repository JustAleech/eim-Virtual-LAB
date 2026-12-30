/* --- script-block-35 --- */
(()=>{
 const $=id=>document.getElementById(id),box=$('meterSim');
 const DEV={co:'Convenience Outlet',spo:'SPO',heat:'1-Gang Switch',lamp:'Lamp Fixture',rod:'Grounding System'};
 const BR={heat:'b15',co:'b30',spo:'b20',lamp:'b15'},BRKS=['b40','b30','b20','b15'];
 const AMPS={b40:10.5,b30:2.4,b20:6.2,b15:0.52};
 const UPSTREAM_L=new Set(['SRC:L','MTR:IN_L','MTR:OUT_L','ML']);
 const LEAD_R=0.2;
 const R_CENTER=20; // SP20 center-scale ohms on x1

 // Exact Sanwa SP20 rotary dial positions (0° = 12 o'clock, clockwise positive)
 const RANGES=[
  {id:'ACV500', txt:'500', grp:'AC',  ang:10,  full:500,  label:'ACV 500V',  scale:'ACV 500: V·A 50 ×10'},
  {id:'ACV250', txt:'250', grp:'AC',  ang:30,  full:250,  label:'ACV 250V',  scale:'ACV 250: black 0–250'},
  {id:'ACV50',  txt:'50',  grp:'AC',  ang:50,  full:50,   label:'ACV 50V',   scale:'ACV 50: black 0–50'},
  {id:'ACV10',  txt:'10',  grp:'AC',  ang:70,  full:10,   label:'ACV 10V',   scale:'ACV 10: red 0–10'},
  {id:'OFF',    txt:'OFF', grp:'OFF', ang:90,             label:'OFF',       scale:'OFF'},
  {id:'X1K',    txt:'×1k', grp:'OHM', ang:111, mult:1000, label:'Ω ×1k',     scale:'Ω arc ×1k'},
  {id:'X100',   txt:'×100',grp:'OHM', ang:129, mult:100,  label:'Ω ×100',    scale:'Ω arc ×100'},
  {id:'X10',    txt:'×10', grp:'OHM', ang:147, mult:10,   label:'Ω ×10',     scale:'Ω arc ×10'},
  {id:'X1',     txt:'×1',  grp:'OHM', ang:165, mult:1,    label:'Ω ×1',      scale:'Ω arc ×1 (right=0)'},
  {id:'DCA025', txt:'0.25',grp:'DCA', ang:188, full:0.25, label:'DCA 0.25A', scale:'DCA 0.25A: V·A ÷1000'},
  {id:'DCA25M', txt:'25m', grp:'DCA', ang:206, full:0.025,label:'DCA 25mA',  scale:'DCA 25mA: V·A ÷10'},
  {id:'DCA2M5', txt:'2.5m',grp:'DCA', ang:224, full:0.0025,label:'DCA 2.5mA',scale:'DCA 2.5mA'},
  {id:'DCA50U', txt:'50µ', grp:'DCA', ang:242, full:0.00005,label:'DCA 50µA',scale:'DCA 50µA'},
  {id:'DCV2_5', txt:'2.5', grp:'DC',  ang:262, full:2.5,  label:'DCV 2.5V',  scale:'DCV 2.5: 0–250 ÷100'},
  {id:'DCV5',   txt:'5',   grp:'DC',  ang:280, full:5,    label:'DCV 5V',    scale:'DCV 5: 0–50 ÷10'},
  {id:'DCV10',  txt:'10',  grp:'DC',  ang:298, full:10,   label:'DCV 10V',   scale:'DCV 10: 0–10'},
  {id:'DCV50',  txt:'50',  grp:'DC',  ang:316, full:50,   label:'DCV 50V',   scale:'DCV 50: 0–50'},
  {id:'DCV100', txt:'100', grp:'DC',  ang:333, full:100,  label:'DCV 100V',  scale:'DCV 100: 0–10 ×10'},
  {id:'DCV500', txt:'500', grp:'DC',  ang:349, full:500,  label:'DCV 500V',  scale:'DCV 500: 0–50 ×10'}
 ];
 const RMAP=Object.fromEntries(RANGES.map(r=>[r.id,r]));

 // === BUILD AUTHENTIC SANWA SP20 METER FACE SVG ===
 const CX=140,CY=154,ARC_MIN=-51,ARC_MAX=51;
 const deg2rad=d=>(d-90)*Math.PI/180;
 const polar=(cx,cy,r,deg)=>[cx+r*Math.cos(deg2rad(deg)),cy+r*Math.sin(deg2rad(deg))];
 const arcPath=(r,a1,a2)=>{const[x1,y1]=polar(CX,CY,r,a1),[x2,y2]=polar(CX,CY,r,a2);return'M'+x1.toFixed(1)+' '+y1.toFixed(1)+' A'+r+' '+r+' 0 0 1 '+x2.toFixed(1)+' '+y2.toFixed(1);};
 const f2a=f=>ARC_MIN+(ARC_MAX-ARC_MIN)*f;

 function buildFace(){
  let s='';
  // Scale arcs: top Ω, mirror, V·A black, AC10V red, subtle inner reference arcs
  s+='<path d="'+arcPath(128,ARC_MIN,ARC_MAX)+'" fill="none" stroke="#1e2420" stroke-width="1.5"/>';
  s+='<path d="'+arcPath(111,ARC_MIN,ARC_MAX)+'" fill="none" stroke="#c8cfcb" stroke-width="9"/>'; // anti-parallax mirror
  s+='<path d="'+arcPath(111,ARC_MIN,ARC_MAX)+'" fill="none" stroke="#9aa39d" stroke-width="0.7"/>';
  s+='<path d="'+arcPath(100,ARC_MIN,ARC_MAX)+'" fill="none" stroke="#1e2420" stroke-width="1.2"/>';
  s+='<path d="'+arcPath(84,ARC_MIN,ARC_MAX)+'" fill="none" stroke="#b91c1c" stroke-width="1.2"/>';
  s+='<path d="'+arcPath(70,ARC_MIN,ARC_MAX)+'" fill="none" stroke="#334155" stroke-width="0.9"/>';
  s+='<path d="'+arcPath(58,ARC_MIN,ARC_MAX)+'" fill="none" stroke="#475569" stroke-width="0.8"/>';

  // Top Ω scale (non-linear: ∞ left, 0 right) — ticks at real positions, crowded far-left labels staggered cleanly
  const ohmTicks=[[Infinity,'∞',136],[2000,'',136],[1000,'',136],[500,'500',141],[200,'200',136],[100,'100',136],[50,'50',136],[30,'30',136],[20,'20',136],[10,'10',136],[5,'5',136],[2,'2',136],[1,'1',136],[0,'0',136]];
  ohmTicks.forEach(([val,lbl,lr])=>{
   const f=val===Infinity?0:R_CENTER/(R_CENTER+val),a=f2a(f);
   const[x1,y1]=polar(CX,CY,128,a),[x2,y2]=polar(CX,CY,121,a);
   s+='<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="#1e2420" stroke-width="'+(lbl?1.4:0.9)+'"/>';
   if(lbl){
    const[tx,ty]=polar(CX,CY,lr,val===Infinity?a-1.5:val===500?a+1.8:a);
    s+='<text x="'+tx.toFixed(1)+'" y="'+ty.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" fill="#1e2420" font-size="'+(val===500?'6.2':'7.2')+'" font-weight="800">'+lbl+'</text>';
   }
  });
  // Minor Ω subdivisions
  [40,25,15,8,6,4,3,1.5,0.5].forEach(v=>{
   const a=f2a(R_CENTER/(R_CENTER+v));
   const[x1,y1]=polar(CX,CY,128,a),[x2,y2]=polar(CX,CY,123.5,a);
   s+='<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="#1e2420" stroke-width="0.9"/>';
  });
  s+='<text x="27" y="25" fill="#1e2420" font-size="5.5" font-weight="700">2M</text><text x="25" y="31" fill="#1e2420" font-size="5.5" font-weight="700">200k</text><text x="27" y="37" fill="#1e2420" font-size="5.5" font-weight="700">20k</text><text x="22" y="43" fill="#1e2420" font-size="5.0" font-weight="700">2k·1k</text>';
  s+='<text x="16" y="59" fill="#1e2420" font-size="8.2" font-weight="800">Ω</text><text x="257" y="59" fill="#1e2420" font-size="8.2" font-weight="800">Ω</text>';

  // Linear V·A ticks (0..250 & 0..50)
  for(let i=0;i<=50;i++){
   const a=f2a(i/50),maj=i%10===0,mid=i%5===0;
   const[x1,y1]=polar(CX,CY,100,a),[x2,y2]=polar(CX,CY,maj?92:mid?94.5:96.5,a);
   s+='<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="#1e2420" stroke-width="'+(maj?1.35:0.7)+'"/>';
   if(maj){
    const[t1x,t1y]=polar(CX,CY,105.5,a),[t2x,t2y]=polar(CX,CY,89.5,a);
    s+='<text x="'+t1x.toFixed(1)+'" y="'+t1y.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" fill="#111" font-size="6.4" font-weight="800">'+(i*5)+'</text>';
    s+='<text x="'+t2x.toFixed(1)+'" y="'+t2y.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" fill="#1e2420" font-size="5.8" font-weight="700">'+i+'</text>';
   }
  }
  s+='<text x="15" y="75" fill="#1e2420" font-size="7" font-weight="800">V·A</text><text x="247" y="75" fill="#1e2420" font-size="7" font-weight="800">V·A</text>';

  // Red AC10V scale (0..10)
  for(let i=0;i<=20;i++){
   const a=f2a(i/20),maj=i%4===0;
   const[x1,y1]=polar(CX,CY,84,a),[x2,y2]=polar(CX,CY,maj?78:80.5,a);
   s+='<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="#b91c1c" stroke-width="'+(maj?1.2:0.7)+'"/>';
   if(maj){
    const[tx,ty]=polar(CX,CY,74.5,a);
    s+='<text x="'+tx.toFixed(1)+'" y="'+ty.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" fill="#b91c1c" font-size="6.4" font-weight="800">'+(i/2)+'</text>';
   }
  }
  s+='<text x="13" y="91" fill="#b91c1c" font-size="6.3" font-weight="800">AC10V</text><text x="234" y="91" fill="#b91c1c" font-size="6.3" font-weight="800">AC10V</text>';

  // Inner subtle µF / RL=20Ω ticks (authentic SP20 look)
  for(let i=0;i<=12;i++){
   const a=f2a(i/12);
   const[x1,y1]=polar(CX,CY,58,a),[x2,y2]=polar(CX,CY,54.5,a);
   s+='<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="#475569" stroke-width="0.8"/>';
  }
  s+='<text x="186" y="114" fill="#334155" font-size="5" font-weight="700">RL=20Ω</text>';

  // Left brand markings (SP20 style)
  s+='<text x="24" y="114" fill="#c62828" font-size="14" font-weight="900" letter-spacing="-0.6">SP20</text>';
  s+='<text x="24" y="122" fill="#2b2f2c" font-size="5.2" font-weight="800">ANALOG MULTIMETER</text>';
  s+='<text x="24" y="130" fill="#1e2420" font-size="6" font-weight="800">20kΩ/V DC</text>';
  s+='<text x="24" y="137" fill="#b91c1c" font-size="6" font-weight="800">9kΩ/V AC</text>';

  // Right protection badges (matching photo)
  s+='<rect x="201" y="106" width="32" height="14" rx="1.5" fill="#1e2420"/>';
  s+='<rect x="202" y="107" width="16" height="8" fill="#c62828"/>';
  s+='<text x="210" y="113" text-anchor="middle" fill="#fff" font-size="5" font-weight="800">FUSE</text>';
  s+='<text x="217" y="119" text-anchor="middle" fill="#fff" font-size="3.9" font-weight="700">PROTECT</text>';
  s+='<rect x="237" y="106" width="24" height="14" rx="1.5" fill="#fff" stroke="#334155" stroke-width="0.8"/>';
  s+='<text x="249" y="112" text-anchor="middle" fill="#b91c1c" font-size="4.4" font-weight="800">DROP</text>';
  s+='<text x="249" y="117.5" text-anchor="middle" fill="#1e2420" font-size="4.2" font-weight="800">PROOF</text>';

  // Center jewel housing + pointer needle
  s+='<rect x="120" y="108" width="40" height="32" rx="6" fill="#bfc5c0" opacity=".65"/>';
  s+='<rect x="131" y="114" width="18" height="20" rx="5" fill="#6b726d" opacity=".7"/>';
  s+='<g id="mNeedleG" transform="rotate('+ARC_MIN+' '+CX+' '+CY+')">';
  s+='<line x1="'+CX+'" y1="'+(CY+4)+'" x2="'+CX+'" y2="22" stroke="#00000024" stroke-width="2.6" transform="translate(1.8,1)"/>';
  s+='<polygon points="'+(CX-1.1)+','+CY+' '+(CX+1.1)+','+CY+' '+CX+',21" fill="#1e2420"/>';
  s+='</g>';
  // Bottom mechanical zero flathead screw (matches photo!)
  s+='<circle cx="'+CX+'" cy="144" r="10.5" fill="#2c302c" stroke="#161816" stroke-width="1.4"/>';
  s+='<rect x="'+(CX-8)+'" y="142.8" width="16" height="2.4" rx="0.8" fill="#121412"/>';
  $('mFaceSvg').innerHTML=s;
 }
 buildFace();

 // === BUILD AUTHENTIC CIRCULAR SP20 ROTARY DIAL SVG ===
 const DCX=110,DCY=107,DK_R=41;
 function buildDial(){
  let s='';
  // White group divider brackets (DCV | ACV | Ω | DCA)
  const arcB=(r,a1,a2)=>{const[x1,y1]=polar(DCX,DCY,r,a1),[x2,y2]=polar(DCX,DCY,r,a2);return'M'+x1.toFixed(1)+' '+y1.toFixed(1)+' A'+r+' '+r+' 0 0 1 '+x2.toFixed(1)+' '+y2.toFixed(1);};
  s+='<path d="'+arcB(94,260,352)+'" fill="none" stroke="#e5e7eb" stroke-width="1.2" opacity=".7"/>'; // DCV
  s+='<path d="'+arcB(94,6,78)+'" fill="none" stroke="#e5e7eb" stroke-width="1.2" opacity=".7"/>';    // ACV
  s+='<path d="'+arcB(94,104,173)+'" fill="none" stroke="#e5e7eb" stroke-width="1.2" opacity=".7"/>'; // Ω
  s+='<path d="'+arcB(94,182,250)+'" fill="none" stroke="#e5e7eb" stroke-width="1.2" opacity=".7"/>'; // DCA

  // Top divider line at 0° between DCV and ACV
  s+='<line x1="'+DCX+'" y1="10" x2="'+DCX+'" y2="54" stroke="#e5e7eb" stroke-width="1.2" opacity=".7"/>';

  // Group headers matching photo corners
  s+='<text x="20" y="24" fill="#f8fafc" font-size="11.5" font-weight="900">DCV</text><line x1="20" y1="28" x2="43" y2="28" stroke="#f8fafc" stroke-width="1.6"/><line x1="20" y1="31" x2="25" y2="31" stroke="#f8fafc" stroke-width="1.4"/><line x1="28" y1="31" x2="34" y2="31" stroke="#f8fafc" stroke-width="1.4"/><line x1="37" y1="31" x2="43" y2="31" stroke="#f8fafc" stroke-width="1.4"/>';
  s+='<text x="171" y="24" fill="#f8fafc" font-size="11.5" font-weight="900">ACV</text><path d="M174 30 Q180 25 186 30 T198 30" fill="none" stroke="#f8fafc" stroke-width="1.6"/>';
  s+='<text x="18" y="198" fill="#f8fafc" font-size="11" font-weight="900">DCA</text><line x1="18" y1="202" x2="42" y2="202" stroke="#f8fafc" stroke-width="1.6"/><line x1="18" y1="205" x2="42" y2="205" stroke="#f8fafc" stroke-width="1.2" stroke-dasharray="5 3"/>';
  s+='<text x="184" y="203" fill="#f8fafc" font-size="15" font-weight="800">Ω</text>';

  // Range notches + tappable text labels
  RANGES.forEach(r=>{
   const[nx1,ny1]=polar(DCX,DCY,46,r.ang),[nx2,ny2]=polar(DCX,DCY,54,r.ang);
   const[tx,ty]=polar(DCX,DCY,72,r.ang);
   s+='<g class="sp-rng" data-rng="'+r.id+'">';
   s+='<circle cx="'+tx.toFixed(1)+'" cy="'+ty.toFixed(1)+'" r="14" fill="transparent"/>';
   s+='<line class="rng-tick" x1="'+nx1.toFixed(1)+'" y1="'+ny1.toFixed(1)+'" x2="'+nx2.toFixed(1)+'" y2="'+ny2.toFixed(1)+'" stroke="'+(r.id==='OFF'?'#fde047':'#e5e7eb')+'" stroke-width="2.4"/>';
   if(r.id==='OFF'){
    s+='<rect x="'+(tx-13).toFixed(1)+'" y="'+(ty-6.5).toFixed(1)+'" width="26" height="13" rx="3" fill="#2c2f2c" stroke="#e5e7eb" stroke-width="1"/>';
   }
   s+='<text class="rng-txt" x="'+tx.toFixed(1)+'" y="'+ty.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" fill="#f1f5f9" font-size="'+(r.txt.length>3?'9.2':'10.4')+'" font-weight="800">'+r.txt+'</text>';
   s+='</g>';
  });

  // Sculpted matte bar-pointer rotary knob (matches SP20 photo!)
  s+='<g id="spKnob" class="sp-knob" transform="rotate(90 '+DCX+' '+DCY+')">';
  s+='<circle cx="'+DCX+'" cy="'+DCY+'" r="'+DK_R+'" fill="#323532" stroke="#181a18" stroke-width="2.5"/>';
  s+='<circle cx="'+DCX+'" cy="'+DCY+'" r="'+(DK_R-5)+'" fill="#484c48" stroke="#626662" stroke-width="1"/>';
  s+='<path d="M'+(DCX-9)+' '+(DCY+34)+' L'+(DCX-6)+' '+(DCY-34)+' L'+DCX+' '+(DCY-40)+' L'+(DCX+6)+' '+(DCY-34)+' L'+(DCX+9)+' '+(DCY+34)+' Z" fill="#2c2f2c" stroke="#181a18" stroke-width="1.6"/>';
  s+='<line x1="'+DCX+'" y1="'+(DCY-39)+'" x2="'+DCX+'" y2="'+(DCY-24)+'" stroke="#f8fafc" stroke-width="2.4" stroke-linecap="round"/>';
  s+='</g>';
  $('spDialSvg').innerHTML=s;
 }
 buildDial();

 // === STATE ===
 let on={},probe=[null,null],activeSlot=0,shortTips=false,wireMode='all';
 let mode='OFF',clampMode=false,clampedOn=null;
 let fault={},tested=new Set(),fuseBlown=false,muted=false,buzzOn=true,showExact=false;
 let zeroAdj=0,rawZeroErr=0;
 let step={prove:false,loto:false,dead:false,zero:false,test:false,log:false,prove2:false};
 let exactStr='—';

 // Spring-damper analog needle physics
 let needleFrac=0,needleVel=0,targetFrac=0,jitterAmp=0,overRange=false;
 let rafId=null,lastTs=0;
 function startNeedle(){
  if(rafId)cancelAnimationFrame(rafId);
  lastTs=performance.now();
  const tick=ts=>{
   if(!box.classList.contains('open')){rafId=null;return;}
   const dt=Math.min(0.05,(ts-lastTs)/1000);lastTs=ts;
   const j=jitterAmp?(Math.sin(ts*0.009)*0.55+Math.sin(ts*0.023)*0.45)*jitterAmp:0;
   const goal=targetFrac+j;
   const k=76,damp=9.4;
   needleVel+=(k*(goal-needleFrac)-damp*needleVel)*dt;
   needleFrac+=needleVel*dt;
   if(needleFrac<-0.015){needleFrac=-0.015;needleVel=Math.abs(needleVel)*0.18;}
   if(needleFrac>1.045){needleFrac=1.045;needleVel=-Math.abs(needleVel)*0.22;}
   const g=$('mNeedleG');
   if(g)g.setAttribute('transform','rotate('+f2a(needleFrac).toFixed(2)+' '+CX+' '+CY+')');
   rafId=requestAnimationFrame(tick);
  };
  rafId=requestAnimationFrame(tick);
 }

 // === REALISTIC BOX-FREE EIM HARDWARE SVGS ===
 const ART={
  // Galvanized service entrance mast, weatherhead, porcelain insulators & drop wires
  source:()=>'<div class="mart-wrap"><svg class="mart" viewBox="0 0 110 100" aria-hidden="true">'+
   '<defs><linearGradient id="gPipe" x1="0" x2="1"><stop offset="0" stop-color="#cbd5e1"/><stop offset=".45" stop-color="#f1f5f9"/><stop offset="1" stop-color="#64748b"/></linearGradient></defs>'+
   '<rect x="48" y="20" width="14" height="72" fill="url(#gPipe)" stroke="#334155" stroke-width="1.6"/>'+
   '<rect x="43" y="44" width="24" height="6" rx="1.5" fill="#475569" stroke="#1e293b" stroke-width="1.2"/>'+
   '<rect x="43" y="76" width="24" height="6" rx="1.5" fill="#475569" stroke="#1e293b" stroke-width="1.2"/>'+
   // Weatherhead cap
   '<path d="M26 24 Q55 0 84 24 L80 32 L30 32 Z" fill="url(#gPipe)" stroke="#1e293b" stroke-width="1.8"/>'+
   '<rect x="34" y="29" width="12" height="5" rx="1.5" fill="#1e293b"/><rect x="64" y="29" width="12" height="5" rx="1.5" fill="#1e293b"/>'+
   // Drop cables (Line red + Neutral blue)
   '<path d="M40 34 C30 50, 26 70, 28 96" fill="none" stroke="#111" stroke-width="5.2" stroke-linecap="round"/>'+
   '<path d="M40 34 C30 50, 26 70, 28 96" fill="none" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/>'+
   '<path d="M70 34 C80 50, 84 70, 82 96" fill="none" stroke="#111" stroke-width="5.2" stroke-linecap="round"/>'+
   '<path d="M70 34 C80 50, 84 70, 82 96" fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/>'+
   // Stamped utility service badge
   '<rect x="26" y="54" width="58" height="20" rx="2.5" fill="#0f172a" stroke="#eab308" stroke-width="1.5"/>'+
   '<text x="55" y="64" text-anchor="middle" fill="#fde047" font-size="8.5" font-weight="900">AC 230V</text>'+
   '<text x="55" y="71.5" text-anchor="middle" fill="#cbd5e1" font-size="6.2" font-weight="700">1Ø · 60 Hz</text>'+
   '</svg></div>',

  // Real round glass-dome kWh electric meter mounted on NEMA steel socket
  meter:pwr=>'<div class="mart-wrap"><svg class="mart" viewBox="0 0 120 112" aria-hidden="true">'+
   '<defs>'+
    '<linearGradient id="mBox" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8c4ce"/><stop offset=".5" stop-color="#8b99a6"/><stop offset="1" stop-color="#647380"/></linearGradient>'+
    '<radialGradient id="mGlass" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#ffffff" stop-opacity=".65"/><stop offset=".55" stop-color="#e2e8f0" stop-opacity=".18"/><stop offset="1" stop-color="#475569" stop-opacity=".4"/></radialGradient>'+
   '</defs>'+
   // Conduit hub top
   '<rect x="49" y="2" width="22" height="10" rx="2" fill="#64748b" stroke="#1e293b" stroke-width="1.4"/>'+
   // NEMA socket base
   '<rect x="18" y="10" width="84" height="94" rx="8" fill="url(#mBox)" stroke="#334155" stroke-width="2"/>'+
   '<rect x="23" y="15" width="74" height="84" rx="5" fill="#9caab6" stroke="#64748b" stroke-width="1"/>'+
   // Corner mounting rivets
   '<circle cx="26" cy="18" r="2" fill="#475569"/><circle cx="94" cy="18" r="2" fill="#475569"/><circle cx="26" cy="94" r="2" fill="#475569"/><circle cx="94" cy="94" r="2" fill="#475569"/>'+
   // Bezel & dial face
   '<circle cx="60" cy="56" r="37" fill="#2c353d" stroke="#0f172a" stroke-width="2.2"/>'+
   '<circle cx="60" cy="56" r="33" fill="#1e293b" stroke="#64748b" stroke-width="1.4"/>'+
   '<circle cx="60" cy="56" r="30" fill="#eef2f5"/>'+
   // Register LCD/odometer
   '<rect x="36" y="34" width="48" height="13" rx="2" fill="#0f172a" stroke="#334155" stroke-width="1"/>'+
   '<text x="60" y="44" text-anchor="middle" fill="#a3e635" font-size="9.5" font-family="monospace" font-weight="900">04281</text>'+
   // Spinning aluminum rotor disc
   '<rect x="38" y="51" width="44" height="10" rx="2" fill="#cbd5e1" stroke="#64748b" stroke-width="0.9"/>'+
   '<g class="meter-disc'+(pwr?'':' stopped')+'">'+
    '<ellipse cx="60" cy="56" rx="19" ry="3.2" fill="#94a3b8" stroke="#334155" stroke-width="1"/>'+
    '<rect x="56" y="53" width="8" height="6" fill="#0f172a"/>'+
   '</g>'+
   '<text x="60" y="72" text-anchor="middle" fill="#0f172a" font-size="8.5" font-weight="900">kWh</text>'+
   '<text x="60" y="79" text-anchor="middle" fill="#475569" font-size="5.5" font-weight="700">230V · CL200</text>'+
   '<circle cx="48" cy="72" r="2.2" fill="'+(pwr?'#22c55e':'#475569')+'"/>'+
   // Glass dome sheen
   '<circle cx="60" cy="56" r="31" fill="url(#mGlass)"/>'+
   '<path d="M36 42 A28 28 0 0 1 78 32" fill="none" stroke="#ffffffcc" stroke-width="3" stroke-linecap="round"/>'+
   // Tamper seal tag bottom
   '<circle cx="60" cy="96" r="3" fill="#eab308" stroke="#713f12" stroke-width="1"/>'+
   '</svg></div>',

  // Real porcelain/metal ceiling lamp fixture & clear incandescent bulb
  lamp:pwr=>'<div class="mart-wrap"><svg class="mart" viewBox="0 0 110 104" aria-hidden="true">'+
   '<defs>'+
    '<radialGradient id="bGlow"><stop offset="0" stop-color="#fef08a" stop-opacity=".95"/><stop offset=".45" stop-color="#fde047" stop-opacity=".5"/><stop offset="1" stop-color="#fde047" stop-opacity="0"/></radialGradient>'+
    '<radialGradient id="bGlass" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="'+(pwr?'#fef08a':'#eef2f6')+'"/><stop offset="1" stop-color="'+(pwr?'#f59e0b':'#94a3b8')+'"/></radialGradient>'+
    '<linearGradient id="lShade" x1="0" x2="1"><stop offset="0" stop-color="#64748b"/><stop offset=".4" stop-color="#cbd5e1"/><stop offset="1" stop-color="#475569"/></linearGradient>'+
   '</defs>'+
   (pwr?'<circle cx="55" cy="64" r="40" fill="url(#bGlow)"/>':'')+
   // Ceiling canopy
   '<ellipse cx="55" cy="14" rx="22" ry="7" fill="url(#lShade)" stroke="#1e293b" stroke-width="1.5"/>'+
   '<rect x="51" y="18" width="8" height="10" fill="#475569" stroke="#1e293b" stroke-width="1.2"/>'+
   // Flared metal reflector shade
   '<path d="M22 36 Q55 18 88 36 L82 42 L28 42 Z" fill="url(#lShade)" stroke="#1e293b" stroke-width="1.6"/>'+
   // Threaded Edison brass base
   '<rect x="44" y="38" width="22" height="12" rx="2" fill="#cbd5e1" stroke="#334155" stroke-width="1.2"/>'+
   '<line x1="44" y1="42" x2="66" y2="42" stroke="#64748b" stroke-width="1"/>'+
   '<line x1="44" y1="46" x2="66" y2="46" stroke="#64748b" stroke-width="1"/>'+
   // Glass bulb pear shape
   '<path d="M44 49 C36 56, 33 70, 41 80 C47 87, 63 87, 69 80 C77 70, 74 56, 66 49 Z" fill="url(#bGlass)" stroke="'+(pwr?'#d97706':'#475569')+'" stroke-width="1.6"/>'+
   // Filament
   '<path d="M49 52 V65 L52 62 L55 66 L58 62 L61 65 V52" fill="none" stroke="'+(pwr?'#fff7ed':'#64748b')+'" stroke-width="'+(pwr?'2.2':'1.2')+'" stroke-linejoin="round"/>'+
   // Specular highlight
   '<path d="M42 60 Q40 67 44 74" fill="none" stroke="#ffffffaa" stroke-width="2.2" stroke-linecap="round"/>'+
   '</svg></div>',

  // Real copper-clad earth rod driven directly into a natural soil & grass cutaway (NO rectangular box!)
  rod:()=>'<div class="mart-wrap"><svg class="mart" viewBox="0 0 116 102" aria-hidden="true">'+
   '<defs>'+
    '<linearGradient id="cuRod" x1="0" x2="1"><stop offset="0" stop-color="#9a4b1f"/><stop offset=".45" stop-color="#f0a064"/><stop offset="1" stop-color="#7c3614"/></linearGradient>'+
    '<linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#784a23"/><stop offset=".55" stop-color="#5d381a"/><stop offset="1" stop-color="#3f2612"/></linearGradient>'+
   '</defs>'+
   // Natural rounded cutaway earth mound
   '<path d="M6 34 Q28 24 58 26 Q88 24 110 34 Q112 72 96 90 Q58 100 20 90 Q4 72 6 34 Z" fill="url(#soil)" stroke="#2e1b0b" stroke-width="1.6"/>'+
   // Pebbles / subsoil texture
   '<circle cx="28" cy="60" r="3" fill="#4b2f17"/><circle cx="84" cy="72" r="4" fill="#4b2f17"/><circle cx="76" cy="50" r="2.2" fill="#8e623c"/><circle cx="34" cy="78" r="2.8" fill="#8e623c"/>'+
   // Green turf strip
   '<path d="M6 34 Q28 24 58 26 Q88 24 110 34 Q90 38 58 37 Q24 38 6 34 Z" fill="#45943c" stroke="#23551e" stroke-width="1.2"/>'+
   // Grass blades
   '<path d="M18 30 L15 20 M24 29 L26 19 M34 27 L32 18 M76 28 L79 18 M86 29 L89 20 M96 31 L100 22" stroke="#3c8734" stroke-width="2" stroke-linecap="round"/>'+
   // Copper earth rod
   '<rect x="52" y="6" width="12" height="82" rx="2" fill="url(#cuRod)" stroke="#3b1d0c" stroke-width="1.4"/>'+
   '<ellipse cx="58" cy="6" rx="6" ry="2.5" fill="#f7b278" stroke="#3b1d0c" stroke-width="1"/>'+
   // Brass acorn ground clamp
   '<rect x="42" y="16" width="32" height="13" rx="3" fill="#d4a017" stroke="#422006" stroke-width="1.4"/>'+
   '<circle cx="48" cy="22.5" r="3" fill="#fde047" stroke="#713f12" stroke-width="1"/>'+
   // Green EGC bare/insulated conductor into clamp
   '<path d="M74 22.5 H96 V8" fill="none" stroke="#14532d" stroke-width="5.5" stroke-linecap="round"/>'+
   '<path d="M74 22.5 H96 V8" fill="none" stroke="#22c55e" stroke-width="2.6" stroke-linecap="round"/>'+
   '</svg></div>',

  // Real ivory 20A tandem-blade aircon outlet plate mounted directly on wall
  spo:()=>'<div class="mart-wrap"><svg class="mart" viewBox="0 0 110 92" aria-hidden="true">'+
   '<defs><linearGradient id="plateIv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfbf5"/><stop offset=".6" stop-color="#f2ece0"/><stop offset="1" stop-color="#dcd4c3"/></linearGradient></defs>'+
   // Beveled ivory faceplate only (NO box!)
   '<rect x="18" y="6" width="74" height="80" rx="8" fill="url(#plateIv)" stroke="#8b8273" stroke-width="1.8"/>'+
   '<rect x="22" y="10" width="66" height="72" rx="5" fill="none" stroke="#ffffffcc" stroke-width="1.5"/>'+
   // Red AC 20A strip
   '<rect x="26" y="15" width="58" height="13" rx="2.5" fill="#dc2626"/>'+
   '<text x="55" y="24" text-anchor="middle" fill="#fff" font-size="7.6" font-weight="900">AC 20A · 230V</text>'+
   // Recessed receptacle well
   '<circle cx="55" cy="53" r="22" fill="#e6dfd1" stroke="#b0a898" stroke-width="1.5"/>'+
   '<rect x="37" y="42" width="14" height="5.5" rx="1.2" fill="#1e293b"/>'+
   '<rect x="59" y="42" width="14" height="5.5" rx="1.2" fill="#1e293b"/>'+
   '<path d="M50 58 A5 5 0 0 1 60 58 L60 66 L50 66 Z" fill="#1e293b"/>'+
   // Slotted mounting screw
   '<circle cx="55" cy="79" r="3" fill="#cbd5e1" stroke="#64748b" stroke-width="1"/>'+
   '<line x1="53" y1="79" x2="57" y2="79" stroke="#475569" stroke-width="1"/>'+
   '</svg></div>',

  // Real ivory duplex universal convenience outlet plate mounted directly on wall
  co:()=>'<div class="mart-wrap"><svg class="mart" viewBox="0 0 110 92" aria-hidden="true">'+
   '<defs><linearGradient id="coIv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfbf5"/><stop offset=".6" stop-color="#f2ece0"/><stop offset="1" stop-color="#dbd3c2"/></linearGradient></defs>'+
   '<rect x="19" y="5" width="72" height="82" rx="8" fill="url(#coIv)" stroke="#8b8273" stroke-width="1.8"/>'+
   '<rect x="23" y="9" width="64" height="74" rx="5" fill="none" stroke="#ffffffcc" stroke-width="1.5"/>'+
   // Top receptacle
   '<rect x="30" y="14" width="50" height="26" rx="9" fill="#e6dfd1" stroke="#b0a898" stroke-width="1.3"/>'+
   '<rect x="39" y="19" width="4.5" height="11" rx="1" fill="#1e293b"/>'+
   '<rect x="66.5" y="19" width="4.5" height="11" rx="1" fill="#1e293b"/>'+
   '<path d="M50.5 32 A4.5 4.5 0 0 1 59.5 32 L59.5 36.5 L50.5 36.5 Z" fill="#1e293b"/>'+
   // Bottom receptacle
   '<rect x="30" y="52" width="50" height="26" rx="9" fill="#e6dfd1" stroke="#b0a898" stroke-width="1.3"/>'+
   '<rect x="39" y="57" width="4.5" height="11" rx="1" fill="#1e293b"/>'+
   '<rect x="66.5" y="57" width="4.5" height="11" rx="1" fill="#1e293b"/>'+
   '<path d="M50.5 70 A4.5 4.5 0 0 1 59.5 70 L59.5 74.5 L50.5 74.5 Z" fill="#1e293b"/>'+
   // Center screw
   '<circle cx="55" cy="46" r="3.2" fill="#cbd5e1" stroke="#64748b" stroke-width="1"/>'+
   '<line x1="52.6" y1="46" x2="57.4" y2="46" stroke="#475569" stroke-width="1"/>'+
   '</svg></div>',

  // Real cylindrical enameled water heater tank with hot/cold pipes & temp dial
  heat:pwr=>'<div class="mart-wrap"><svg class="mart" viewBox="0 0 110 96" aria-hidden="true">'+
   '<defs><linearGradient id="whTank" x1="0" x2="1"><stop offset="0" stop-color="#cbd5e1"/><stop offset=".32" stop-color="#ffffff"/><stop offset=".75" stop-color="#e2e8f0"/><stop offset="1" stop-color="#94a3b8"/></linearGradient></defs>'+
   // Hot (red) & cold (blue) copper/PEX stubs
   '<rect x="30" y="70" width="10" height="22" rx="1" fill="#dc2626" stroke="#450a0a" stroke-width="1.3"/>'+
   '<rect x="27" y="68" width="16" height="5" rx="1" fill="#b45309" stroke="#451a03" stroke-width="1"/>'+
   '<rect x="70" y="70" width="10" height="22" rx="1" fill="#2563eb" stroke="#172554" stroke-width="1.3"/>'+
   '<rect x="67" y="68" width="16" height="5" rx="1" fill="#b45309" stroke="#451a03" stroke-width="1"/>'+
   // Rounded metal heater tank body
   '<rect x="18" y="6" width="74" height="66" rx="16" fill="url(#whTank)" stroke="#475569" stroke-width="2"/>'+
   '<line x1="20" y1="54" x2="90" y2="54" stroke="#94a3b8" stroke-width="1.2"/>'+
   // Control bezel
   '<rect x="36" y="18" width="38" height="28" rx="5" fill="#1e293b" stroke="#0f172a" stroke-width="1.4"/>'+
   '<circle cx="55" cy="30" r="9.5" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.3"/>'+
   '<line x1="55" y1="30" x2="61" y2="24" stroke="#dc2626" stroke-width="2.4" stroke-linecap="round"/>'+
   // Heating pilot LED
   '<circle cx="55" cy="62" r="4" fill="'+(pwr?'#ff5722':'#64748b')+'" stroke="#1e293b" stroke-width="1"/>'+
   (pwr?'<circle cx="55" cy="62" r="8" fill="#ff572255"/>':'')+
   '<text x="55" y="43.5" text-anchor="middle" fill="#cbd5e1" font-size="4.6" font-weight="700">TEMP</text>'+
   '</svg></div>'
 };

 // Clean test probe overlay (only visible when touching a terminal on landscape/desktop)
 function probeSvg(color,flip){
  return '<g transform="scale('+(flip?-1:1)+',1)"><polygon points="0,0 4.5,12 2,14 -2,12" fill="#cbd5e1" stroke="#1e293b" stroke-width="1"/><rect x="5" y="16" width="38" height="8.5" rx="3" transform="rotate(62 5 16)" fill="'+color+'" stroke="#0f172a" stroke-width="1.2"/></g>';
 }
 $('mLeads').innerHTML='<path id="leadB" fill="none" stroke="#111827" stroke-width="3.2" stroke-linecap="round"/><path id="leadR" fill="none" stroke="#dc2626" stroke-width="3.2" stroke-linecap="round"/><g class="hand" id="handB">'+probeSvg('#1f2937',true)+'</g><g class="hand" id="handR">'+probeSvg('#dc2626',false)+'</g>';

 // Subtle realistic audio
 let actx=null,contOsc=null;
 function getAudio(){
  if(muted)return null;
  try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume();return actx;}catch(e){return null;}
 }
 function beepOnce(freq,dur,type='triangle',vol=0.045,slide=0){
  const c=getAudio();if(!c)return;
  const o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,c.currentTime);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(40,freq+slide),c.currentTime+dur);
  g.gain.setValueAtTime(vol,c.currentTime);g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+dur);
  o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+dur);
 }
 const sfxClick=()=>beepOnce(540,0.028,'triangle',0.038,-180);
 const sfxClunk=()=>beepOnce(160,0.055,'triangle',0.065,-55);
 const sfxTap=()=>beepOnce(760,0.022,'sine',0.028);
 const sfxWarn=()=>{beepOnce(880,0.065,'square',0.04);setTimeout(()=>beepOnce(680,0.08,'square',0.04),85);};
 function sfxZap(){
  const c=getAudio();if(!c)return;
  beepOnce(140,0.25,'sawtooth',0.08,-85);
  const len=Math.floor(c.sampleRate*0.16),buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
  const src=c.createBufferSource(),g=c.createGain();src.buffer=buf;g.gain.value=0.07;src.connect(g);g.connect(c.destination);src.start();
 }
 function setContBeep(active){
  if(!active||muted){if(contOsc){try{contOsc.stop();}catch(e){}contOsc=null;}return;}
  if(contOsc)return;
  const c=getAudio();if(!c)return;
  try{contOsc=c.createOscillator();const g=c.createGain();contOsc.type='sine';contOsc.frequency.value=2350;g.gain.value=0.04;contOsc.connect(g);g.connect(c.destination);contOsc.start();}catch(e){}
 }
 const hazardFlash=()=>{const b=$('mBoard');b.classList.remove('shake','flash');void b.offsetWidth;b.classList.add('shake','flash');sfxZap();};

 function say(t,tone='info'){
  const m=$('mMsg'),dot=$('mStatusDot');
  m.className=tone==='ok'?'ok':tone==='warn'?'warn':tone==='danger'?'danger':'';
  dot.className=tone==='ok'?'ok':tone==='warn'?'warn':tone==='danger'?'danger':'';
  m.textContent=t;
 }
 function updateSteps(){
  $('stProve').classList.toggle('done',step.prove);
  $('stLoto').classList.toggle('done',step.loto);
  $('stDead').classList.toggle('done',step.dead);
  $('stZero').classList.toggle('done',step.zero);
  $('stTest').classList.toggle('done',step.test);
  $('stLog').classList.toggle('done',step.log);
  $('stProve2').classList.toggle('done',step.prove2);
  $('mFindCount').textContent=tested.size+'/5';
 }
 function openModal(title,html){
  $('mModalTitle').textContent=title;$('mModalBody').innerHTML=html;$('mModal').classList.add('open');
  $('mModalOk').onclick=()=>$('mModal').classList.remove('open');
 }

 // Electrical physics
 const isLiveNode=p=>{
  if(!p)return false;if(UPSTREAM_L.has(p))return true;if(!on.main)return false;
  if(BRKS.includes(p))return !!on[p];
  if(p==='MLO'||p.endsWith(':IN'))return !p.startsWith('MTR')||UPSTREAM_L.has(p);
  if(p==='heat:N'||p==='lamp:L')return !!(on.b15&&on.sw);
  return p.endsWith(':L')&&!!on[BR[p.split(':')[0]]];
 };
 const isFloating=p=>p&&p.endsWith(':G')&&fault[p.split(':')[0]]==='open';
 const isHighG=p=>p&&p.endsWith(':G')&&fault[p.split(':')[0]]==='high';

 function rawOhms(a,b){
  if(shortTips)return LEAD_R;
  if(!a||!b)return Infinity;
  if(a===b)return LEAD_R;
  const E=[
   ['GB','NB',0.10],['GB','G2',0.02],['GB','panel:G',0.08],['G2','panel:G',0.08],
   ['GB','MTR:G',0.18],['MTR:G','SRC:G',0.12],
   ['SRC:N','MTR:IN_N',0.05],['MTR:IN_N','MTR:OUT_N',0.04],['MTR:OUT_N','NB',0.05],
   ['SRC:L','MTR:IN_L',0.05],['MTR:IN_L','MTR:OUT_L',0.04],['MTR:OUT_L','ML',0.05]
  ];
  for(const k of Object.keys(DEV)){
   if(fault[k]!=='open'){
    const r=fault[k]==='high'?9.4+(k.charCodeAt(0)%7)*1.4:(k==='rod'?0.35:0.18+(k.length%3)*0.11);
    E.push(['GB',k+':G',r]);
   }
  }
  for(const k of['co','spo'])E.push([BR[k],k+':L',0.15],[BR[k]+':L2',k+':N',0.15]);
  E.push(['b15','heat:L',0.15],['heat:N','lamp:L',0.15],['b15:L2','lamp:N',0.15],['lamp:L','lamp:N',440.0]);
  if(on.sw)E.push(['heat:L','heat:N',0.1]);
  if(on.main)E.push(['ML','MLO',0.05],['NB','MLO2',0.05]);
  for(const c of BRKS){E.push(['MLO',c+':IN',0.03]);if(on[c])E.push([c+':IN',c,0.05],['MLO2',c+':L2',0.05]);}
  const d={[a]:0},seen=new Set();
  for(;;){
   let u=null;
   for(const k in d)if(!seen.has(k)&&(u===null||d[k]<d[u]))u=k;
   if(u===null)return Infinity;
   if(u===b)return d[b]+LEAD_R;
   seen.add(u);
   for(const[x,y,r]of E){
    const v=x===u?y:y===u?x:null;
    if(v&&!(d[v]<=d[u]+r))d[v]=d[u]+r;
   }
  }
 }
 const fmtOhms=r=>r===Infinity?'∞ (OL)':r>=1000?(r/1000).toFixed(2)+' kΩ':r>=100?r.toFixed(1)+' Ω':r.toFixed(2)+' Ω';
 const effectiveZeroOffset=()=> (zeroAdj*0.008) + rawZeroErr;

 function updateMeterUI(){
  const info=RMAP[mode]||RMAP.OFF;
  const knob=$('spKnob');
  if(knob)knob.setAttribute('transform','rotate('+info.ang+' '+DCX+' '+DCY+')');
  $('spDialSvg').querySelectorAll('.sp-rng').forEach(g=>{
   const act=g.dataset.rng===mode;
   const t=g.querySelector('.rng-txt'),ln=g.querySelector('.rng-tick');
   if(t)t.setAttribute('fill',act?'#fde047':'#f1f5f9');
   if(ln)ln.setAttribute('stroke',act?'#fde047':(g.dataset.rng==='OFF'?'#d6a73a':'#e5e7eb'));
  });
  $('spWheel').style.transform='rotate('+(zeroAdj*12)+'deg)';
  $('spWheel').setAttribute('aria-valuenow',zeroAdj.toFixed(1));
  $('mFaceWrap').classList.toggle('over',overRange||fuseBlown);
  $('mFuseBtn').classList.toggle('show',fuseBlown);
  $('mClampBtn').classList.toggle('sel',clampMode);
  $('mBuzzBtn').textContent=buzzOn?'Buzz: ON':'Buzz: OFF';
  $('mBuzzBtn').classList.toggle('sel',buzzOn);
  $('mExactBtn').textContent=showExact?'Exact: ON':'Exact: OFF';
  $('mExactBtn').classList.toggle('sel',showExact);
  $('mScaleHint').textContent=clampMode?'Clamp AC A (0–25A)':info.scale;
  $('mExactRead').textContent=showExact?exactStr:'•••';
  $('pSelB').classList.toggle('p-act',activeSlot===0&&!clampMode);
  $('pSelR').classList.toggle('p-act',activeSlot===1&&!clampMode);
 }

 function computeRead(silent=false){
  const info=RMAP[mode]||RMAP.OFF;
  const [a,b]=probe;
  let beepNow=false;
  overRange=false;jitterAmp=0;targetFrac=0;exactStr='—';

  if(clampMode){
   if(!clampedOn){
    exactStr='0.00 A';
    if(!silent)say('Clamp sensor active: tap CLAMP on 60A MAIN or 40A/30A/20A/15A to read AC current (0–25A).');
   }else{
    let amps=0;
    if(on.main){
     if(clampedOn==='main')amps=Object.entries(AMPS).reduce((s,[k,v])=>s+(on[k]?v:0),0);
     else if(on[clampedOn])amps=AMPS[clampedOn];
    }
    targetFrac=Math.min(1.04,amps/25);jitterAmp=amps>0?0.006:0;exactStr=amps.toFixed(2)+' A';
    if(!silent)say('Clamped on '+clampedOn.toUpperCase()+': '+(amps>0?amps.toFixed(2)+' A (read V·A ÷ 10).':'0 A (breaker OFF).'),amps>0?'ok':'info');
   }
  }
  else if(mode==='OFF'){
   exactStr='OFF';
   if(!silent)say('OFF. Rotate dial to ACV 250 and prove on AC Supply L–N (or Main L1–L2/N).');
  }
  else if(info.grp==='AC'){
   if(shortTips){exactStr='';if(!silent)say('Tips shorted: no voltage.');}
   else if(!a||!b){exactStr='';}
   else{
    let v=0,ghost=false,highG=false;
    if(isLiveNode(a)!==isLiveNode(b)){
     if(isFloating(a)||isFloating(b)){v=17.5;ghost=true;}
     else if(isHighG(a)||isHighG(b)){v=226.4;highG=true;}
     else v=230.2;
    }else{
     const oneN=a==='NB'||b==='NB'||a==='SRC:N'||b==='SRC:N'||a==='MTR:IN_N'||b==='MTR:IN_N'||a==='MTR:OUT_N'||b==='MTR:OUT_N'||a.endsWith(':N')||b.endsWith(':N');
     const oneG=a.endsWith(':G')||b.endsWith(':G')||a==='GB'||b==='GB'||a==='G2'||b==='G2';
     if(!isLiveNode(a)&&on.main&&oneN&&oneG&&(isFloating(a)||isFloating(b))){v=9.5;ghost=true;}
     else if(!isLiveNode(a)&&on.main&&oneN&&oneG&&(isHighG(a)||isHighG(b))){v=2.8;highG=true;}
     else if(!isLiveNode(a)&&on.main&&oneN&&oneG)v=0.35;
    }
    const f=v/info.full;
    if(f>1.0){
     targetFrac=1.045;overRange=true;jitterAmp=0.008;exactStr=v.toFixed(1)+'V OVER';
     if(!silent){sfxWarn();say('OVER-RANGE on '+info.label+'! Switch to ACV 250 or ACV 500!','danger');}
    }else{
     const open2=p=>p==='MLO2'?!on.main:/:L2$/.test(p||'')&&!(on.main&&on[p.split(':')[0]]);
   if(open2(a)||open2(b))v=0;
   if(v<1){targetFrac=0;jitterAmp=0;exactStr='';}else{targetFrac=f;jitterAmp=ghost?0.055:0.004;exactStr=v.toFixed(1)+' V';}
     if(!silent){
      if(ghost)say('Unsteady ghost voltage (~'+v.toFixed(0)+' V). Confirm grounding on Ω ×1 with MAIN OFF.','warn');
      else if(highG&&v>100)say('Looks near normal on ACV — high-Ω ground hides here. Check Ω ×1 with MAIN OFF.','warn');
      else if(highG)say('Elevated N–G voltage. Check conductor resistance on Ω ×1 with MAIN OFF.','warn');
      else if(v>180){
       if(!step.prove){step.prove=true;say('Meter proved live (~230 V on '+info.label+'). Now turn OFF 60A MAIN.','ok');}
       else if(step.test&&!step.prove2&&on.main){step.prove2=true;say('Re-proved live! Complete prove-test-prove procedure done.','ok');}
       else say('Live AC voltage. '+info.scale+'.');
      }else if(v===0&&!on.main&&step.prove&&!step.dead){
       step.dead=true;say('Verified 0 V dead circuit! Switch to Ω ×1, touch tips, and turn 0ΩADJ to zero.','ok');
      }else say(v>0?'Small residual voltage on '+info.label+'.':'0 V.'+(!step.prove?' Prove meter on L–N first.':''));
     }
    }
   }
  }
  else if(info.grp==='DC'){
   if(a&&b&&!shortTips&&isLiveNode(a)!==isLiveNode(b)){
    jitterAmp=0.015;targetFrac=0.01;overRange=true;exactStr='AC ON DC!';
    if(!silent){sfxWarn();say('Hazard: DCV reads ~0 V on 230 V AC mains! Switch to ACV 250.','danger');}
   }else{exactStr='0.0 V DC';if(!silent)say('DCV range: panel supply is AC — select ACV 250.');}
  }
  else if(info.grp==='DCA'){
   if(fuseBlown){exactStr='FUSE';if(!silent)say('0.5A/250V fuse is blown. Tap Fuse! to replace.','danger');}
   else if(a&&b&&!shortTips&&isLiveNode(a)!==isLiveNode(b)){
    fuseBlown=true;targetFrac=1.045;overRange=true;exactStr='FUSE!';hazardFlash();
    say('Short! DCA across 230 V blew the 0.5A/250V fuse. Tap Fuse! and use Clamp A~.','danger');
   }else{exactStr='0.00 A';if(!silent)say('DCA is for series DC current. Use Clamp A~ for live AC branch current.','warn');}
  }
  else if(info.grp==='OHM'){
   const touchingLive=!shortTips&&(isLiveNode(a)||isLiveNode(b)||UPSTREAM_L.has(a)||UPSTREAM_L.has(b));
   if(fuseBlown){targetFrac=0;exactStr='FUSE';if(!silent)say('0.5A/250V fuse blown from live test. Tap Fuse! to replace.','danger');}
   else if(touchingLive){
    fuseBlown=true;targetFrac=1.045;overRange=true;exactStr='FUSE!';hazardFlash();
    say('Hazard! Ω on live terminal blew the 0.5A/250V fuse. Turn MAIN OFF & tap Fuse!','danger');
   }else if(on.main&&a&&b&&!shortTips){
    overRange=true;targetFrac=0;exactStr='MAIN ON';
    if(!silent){sfxWarn();say('Turn OFF the 60A MAIN breaker before measuring Ω!','warn');}
   }else if((!a||!b)&&!shortTips){targetFrac=0;exactStr='∞ (OL)';}
   else{
    const r=rawOhms(a,b);
    const scaled=r===Infinity?Infinity:r/info.mult;
    const idealFrac=scaled===Infinity?0:R_CENTER/(R_CENTER+scaled);
    targetFrac=scaled===Infinity?0:Math.max(0,Math.min(1.04,idealFrac+effectiveZeroOffset()*idealFrac));
    exactStr=fmtOhms(r);
    beepNow=buzzOn&&info.mult===1&&r<50;
    const isZeroed=Math.abs(effectiveZeroOffset())<=0.022;
    if(!silent){
     if(shortTips){
      if(info.mult===1&&isZeroed){step.zero=true;say('0ΩADJ calibrated! Keep BLK on G1/G2 & test all 5 grounds.','ok');}
      else say('Shorted tips: drag 0ΩADJ wheel (or −/+) until needle hits 0 Ω (right).','warn');
     }else if(r===Infinity){say('∞ (open): broken or disconnected grounding conductor.','warn');}
     else if(beepNow&&r>=1){say('Buzzer sounds (<50 Ω), BUT resistance > 1 Ω! Read the Ω scale.','warn');}
     else if(r<1){say('Good ground (< 1 Ω): '+fmtOhms(r)+'.'+(info.mult>1?' Use Ω ×1 for clarity.':''),'ok');}
     else if(r<50){say('High resistance (1–50 Ω): check loose clamp or corrosion.','warn');}
     else say('Load resistance on '+info.label+'.');
     if(!on.main&&!shortTips&&(probe.includes('GB')||probe.includes('G2')||probe.includes('panel:G'))){
      for(const p of probe)if(p&&p.endsWith(':G')&&DEV[p.split(':')[0]])tested.add(p.split(':')[0]);
      if(tested.size===5&&!step.test){step.test=true;say('All 5 grounds tested! Tap Find (5/5) to log & check findings.','ok');}
     }
    }
   }
  }
  setContBeep(beepNow);
  updateMeterUI();
  updateSteps();
 }

 // Draw compact EIM board (all 8 components always visible)
ART.heat=()=>'<div class="mart-wrap"><svg class="mart" viewBox="0 0 110 96" aria-hidden="true"><rect x="20" y="3" width="70" height="90" rx="7" fill="#f7f6f1" stroke="#9a958a" stroke-width="2"/><rect x="28" y="11" width="54" height="74" rx="4" fill="#ebe9e1" stroke="#c4c0b5"/><circle cx="55" cy="18" r="2.5" fill="#9aa0a6"/><circle cx="55" cy="78" r="2.5" fill="#9aa0a6"/></svg><button type="button" class="rocker'+(on.sw?' on':'')+'" data-sw="1" aria-label="1-gang switch '+(on.sw?'on':'off')+'">'+(on.sw?'I':'O')+'</button></div>';
 // put every terminal where it really is on the device (percent of the drawing)
 const SEATS={
  source:{'SRC:L':[28,74],'SRC:N':[72,74],'SRC:G':[50,92]},
  meter:{'MTR:IN_L':[23,22],'MTR:IN_N':[77,22],'MTR:OUT_L':[23,80],'MTR:OUT_N':[77,80],'MTR:G':[50,90]},
  lamp:{'lamp:L':[38,11],'lamp:N':[62,11],'lamp:G':[22,32]},
  rod:{'rod:G':[50,21]},
  spo:{'spo:N':[38,45],'spo:L':[62,45],'spo:G':[50,66]},
  co:{'co:N':[35,24],'co:L':[65,24],'co:G':[50,72]},
  heat:{'heat:L':[50,17],'heat:N':[50,83],'heat:G':[84,50]}
 };
 function seatPins(){
  for(const[k,list]of Object.entries(SEATS)){
   const card=$('mCards').querySelector('.c-'+k),wrap=card?.querySelector('.mart-wrap');if(!wrap)continue;
   const vb=wrap.querySelector('svg').viewBox.baseVal;wrap.style.width=Math.round(vb.width*1.05)+'px';
   for(const[id,[x,y]]of Object.entries(list)){
    const pin=card.querySelector('[data-p="'+id+'"]');if(!pin)continue;
    pin.classList.add('seated',/N$/.test(id)?'n':/G$/.test(id)?'g':'l');
    pin.style.left=x+'%';pin.style.top=y+'%';wrap.append(pin);
   }
   card.querySelectorAll('.mpts,.meter-io').forEach(e=>e.remove());
  }
 }
 const ptBtn=(id,label)=>{
  const b=probe[0]===id,r=probe[1]===id;
  return '<button type="button" class="pt'+(b&&r?' both':b?' blk':r?' red':'')+'" data-p="'+id+'">'+label+'</button>';
 };
 const brkCell=(k,n,isMain=false)=>{
  if(on.out?.[k])return '<div class="brk-cell"><button type="button" class="tp-add" data-addb="'+k+'">＋ Add '+n+'</button></div>';
  const cl=clampMode&&clampedOn===k;
  return '<div class="brk-cell two-pin">'+(isMain?'':'<button type="button" class="tp-x" data-delb="'+k+'" aria-label="Remove '+n+' breaker">✕</button>')+
   ptBtn(isMain?'ML':k+':IN','IN')+
   '<button type="button" class="brk'+(on[k]?' on':'')+(cl?' clamped':'')+'" data-b="'+k+'" aria-pressed="'+!!on[k]+'"><span>'+n+'</span><i></i><small>'+(on[k]?'ON':'OFF')+'</small></button>'+
   '<span class="outs two-pole">'+ptBtn(isMain?'MLO':k,'L1')+ptBtn(isMain?'MLO2':k+':L2','L2')+'</span>'+
   (clampMode?'<button type="button" class="clamp-btn'+(cl?' clamped':'')+'" data-cl="'+k+'">'+(cl?'◉':'⊕CL')+'</button>':'')+'</div>';
 };

 function draw(){
  const anyLoad=on.main&&(on.b40||on.b30||on.b20||on.b15);
  const lampPwr=on.main&&on.b15&&on.sw,heatPwr=on.main&&on.b15;
  let h='<div class="mcard c-source"><b class="ctitle">AC Supply</b>'+ART.source()+'<div class="mpts">'+ptBtn('SRC:L','L')+ptBtn('SRC:N','N')+ptBtn('SRC:G','G')+'</div></div>';
  h+='<div class="mcard c-meter"><b class="ctitle">kWh Meter</b>'+ART.meter(anyLoad)+'<div class="meter-io"><div class="mpts-col">'+ptBtn('MTR:IN_L','IL')+ptBtn('MTR:IN_N','IN')+'</div>'+ptBtn('MTR:G','G')+'<div class="mpts-col">'+ptBtn('MTR:OUT_L','OL')+ptBtn('MTR:OUT_N','ON')+'</div></div></div>';
  h+='<div class="mcard steel eim-panel c-panel"><b class="ctitle">Panel Board</b><div class="ep-grid"><div class="ep-col">'+brkCell('main','60A',true)+brkCell('b30','30A')+'<div class="ep-slot-empty">SPARE</div></div><div class="ep-col">'+brkCell('b40','40A')+brkCell('b20','20A')+brkCell('b15','15A')+'</div></div><div class="ep-bus">'+ptBtn('NB','N BAR')+ptBtn('GB','G1')+ptBtn('panel:G','CASE')+ptBtn('G2','G2')+'</div></div>';
  h+='<div class="mcard c-lamp'+(lampPwr?' live-glow':'')+'">'+(tested.has('lamp')?'<span class="tag-badge">✓</span>':'')+'<b class="ctitle">Lamp</b><div class="csub">'+(lampPwr?'ON':'OFF')+'</div>'+ART.lamp(lampPwr)+'<div class="mpts">'+ptBtn('lamp:L','L')+ptBtn('lamp:N','N')+ptBtn('lamp:G','B')+'</div></div>';
  h+='<div class="mcard c-rod">'+(tested.has('rod')?'<span class="tag-badge">✓</span>':'')+'<b class="ctitle">Ground Rod</b>'+ART.rod()+'<div class="mpts">'+ptBtn('rod:G','CLAMP')+'</div></div>';
  h+='<div class="mcard c-spo">'+(tested.has('spo')?'<span class="tag-badge">✓</span>':'')+'<b class="ctitle">SPO</b><div class="csub">20A</div>'+ART.spo()+'<div class="mpts">'+ptBtn('spo:L','L')+ptBtn('spo:N','N')+ptBtn('spo:G','G')+'</div></div>';
  h+='<div class="mcard c-co">'+(tested.has('co')?'<span class="tag-badge">✓</span>':'')+'<b class="ctitle">Conv. Outlet</b><div class="csub">30A</div>'+ART.co()+'<div class="mpts">'+ptBtn('co:L','L')+ptBtn('co:N','N')+ptBtn('co:G','G')+'</div></div>';
  h+='<div class="mcard c-heat">'+(tested.has('heat')?'<span class="tag-badge">✓</span>':'')+'<b class="ctitle">1-Gang Switch</b><div class="csub">'+(on.sw?'ON':'OFF')+'</div>'+ART.heat(heatPwr)+'<div class="mpts">'+ptBtn('heat:L','L')+ptBtn('heat:N','L1')+ptBtn('heat:G','G')+'</div></div>';

  $('mCards').innerHTML=h;seatPins();
  $('mWireBtn').textContent=wireMode==='gnd'?'GND':'ALL';
  $('mWireBtn').classList.toggle('gnd-only',wireMode==='gnd');
  requestAnimationFrame(()=>{drawWires();placeHands();});
  computeRead();
 }

 function drawWires(){
  const b=$('mBoard'),o=b.getBoundingClientRect();if(!o.width)return;
  const svg=$('mWires');
  svg.setAttribute('viewBox','0 0 '+o.width+' '+o.height);
  const at=id=>{const el=b.querySelector('[data-p="'+id+'"]');if(!el)return null;const r=el.getBoundingClientRect();return[r.left-o.left+r.width/2,r.top-o.top+r.height/2];};
  const ortho=(p1,p2,color,midY)=>{
   const a=at(p1),c=at(p2);if(!a||!c)return'';
   const d=midY!==undefined?'M'+a[0]+' '+a[1]+'V'+midY+'H'+c[0]+'V'+c[1]:'M'+a[0]+' '+a[1]+'H'+((a[0]+c[0])/2)+'V'+c[1]+'H'+c[0];
   const part=(cls,col,w)=>'<path class="'+cls+'" d="'+d+'" fill="none" stroke="'+col+'" stroke-width="'+w+'" stroke-linejoin="miter" stroke-linecap="square"/>';
   return part('tk1','#7b848e',10)+part('tk2','#e9edf1',7.5);
  };
  const panelEl=b.querySelector('.c-panel');
  const busY=panelEl?(panelEl.getBoundingClientRect().bottom-o.top+4):o.height*0.52;
  let paths='';
  if(wireMode==='all'){
   paths+=ortho('SRC:L','MTR:IN_L','#ef4444');paths+=ortho('SRC:N','MTR:IN_N','#3898ff');
   paths+=ortho('MTR:OUT_L','ML','#ef4444');paths+=ortho('MTR:OUT_N','NB','#3898ff');
   paths+=ortho('b15','heat:L','#ef4444',busY);paths+=ortho('b30','co:L','#ef4444',busY+3);
   paths+=ortho('b20','spo:L','#ef4444',busY+6);paths+=ortho('heat:N','lamp:L','#ef4444');
   paths+=ortho('NB','lamp:N','#3898ff',busY-10);
   paths+=ortho('NB','co:N','#3898ff',busY+12);paths+=ortho('NB','spo:N','#3898ff',busY+15);
  }
  // Green equipment grounding & metallic casing bonding conductors
  // Panel enclosure bond (G1 <-> CASE <-> G2), Meter socket bond (G1 <-> MTR:G), Service mast bond (MTR:G <-> SRC:G)
  paths+=ortho('GB','panel:G','#22c55e');paths+=ortho('panel:G','G2','#22c55e');
  paths+=ortho('GB','MTR:G','#22c55e',busY-3);paths+=ortho('MTR:G','SRC:G','#22c55e',busY+1);
  paths+=ortho('GB','rod:G','#22c55e',busY+18);
  paths+=ortho('G2','spo:G','#22c55e',busY+21);paths+=ortho('G2','co:G','#22c55e',busY+24);
  paths+=ortho('G2','heat:G','#22c55e',busY+27);paths+=ortho('G2','lamp:G','#22c55e',busY-3);
  svg.innerHTML=paths;svg.querySelectorAll('.tk2').forEach(p=>svg.appendChild(p));
 }

 function mid(el){const r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2];}
 let free=[null,null],dragging=null;
 function placeHands(){
  if(!box.classList.contains('open'))return;
  const board=$('mBoard').getBoundingClientRect(),sideR=$('mSide').getBoundingClientRect(),tall=innerHeight>innerWidth;
  const plug=i=>tall?[sideR.left+sideR.width*(i?.62:.52),sideR.top+8]:[sideR.left,Math.max(board.bottom-(i?28:42),board.top+60)];
  [['B',0,-1],['R',1,1]].forEach(([n,idx,dir])=>{
   const hEl=$('hand'+n),lEl=$('lead'+n);if(!hEl||!lEl)return;
   if(clampMode){hEl.style.display='none';lEl.setAttribute('d','');return;}
   if(!hEl.querySelector('.grab'))hEl.insertAdjacentHTML('beforeend','<circle class="grab" cx="'+(dir*12)+'" cy="28" r="26" fill="transparent"/>');
   const id=probe[idx],el=id&&!shortTips?$('mCards').querySelector('[data-p="'+id+'"]'):null;
   let[x,y]=dragging&&dragging.idx===idx?dragging.at:shortTips?[board.left+board.width*.5+dir*3,board.bottom-26]:el?mid(el):free[idx]||[board.left+board.width*(.5+dir*.19),board.bottom-8];
   hEl.style.display='';hEl.style.transform='translate('+x+'px,'+y+'px)';
   const[jx,jy]=plug(idx),hx=x+dir*24,hy=y+38,sag=Math.min(innerHeight-4,Math.max(hy,jy)+14);
   lEl.setAttribute('d','M'+jx+' '+jy+' C'+jx+' '+sag+' '+hx+' '+sag+' '+hx+' '+hy);
  });
 }
 const nearest=(x,y)=>{let best=null,d=20;$('mCards').querySelectorAll('[data-p]').forEach(el=>{const[a,b]=mid(el),g=Math.hypot(a-x,b-y);if(g<d){d=g;best=el;}});return best;};
 const unaim=()=>$('mCards').querySelectorAll('.aim').forEach(e=>e.classList.remove('aim'));
 $('mLeads').addEventListener('pointerdown',e=>{
  const h=e.target.closest('.hand');if(!h||clampMode)return;e.preventDefault();
  const idx=h.id==='handB'?0:1,m=/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(h.style.transform),tip=m?[+m[1],+m[2]]:[e.clientX,e.clientY];
  dragging={idx,at:tip,dx:e.clientX-tip[0],dy:e.clientY-tip[1],h};h.classList.add('drag');
  shortTips=false;probe[idx]=null;draw();
 });
 addEventListener('pointermove',e=>{
  if(!dragging)return;
  dragging.at=[Math.max(4,Math.min(innerWidth-4,e.clientX-dragging.dx)),Math.max(4,Math.min(innerHeight-4,e.clientY-dragging.dy))];
  placeHands();unaim();nearest(...dragging.at)?.classList.add('aim');
 });
 const drop=()=>{
  if(!dragging)return;
  const{idx,at,h}=dragging,el=nearest(...at);dragging=null;h.classList.remove('drag');unaim();
  if(el){probe[idx]=el.dataset.p;free[idx]=null;sfxTap();}else free[idx]=at;
  draw();
 };
 addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
 ['mClear','mNew'].forEach(id=>$(id).addEventListener('click',()=>{free=[null,null];placeHands();}));

 function newFault(){
  on={main:true,b40:true,b30:true,b20:true,b15:true,sw:true};
  probe=[null,null];activeSlot=0;shortTips=false;clampedOn=null;clampMode=false;
  fuseBlown=false;tested=new Set();
  step={prove:false,loto:false,dead:false,zero:false,test:false,log:false,prove2:false};
  rawZeroErr=(Math.random()<.5?-1:1)*(0.035+Math.random()*0.045);zeroAdj=0;
  const keys=Object.keys(DEV);fault={};
  if(Math.random()>0.12)fault[keys[Math.floor(Math.random()*keys.length)]]=Math.random()<0.6?'open':'high';
  $('mFind').innerHTML=Object.entries(DEV).map(([k,n])=>
   '<label><span class="frow"><span class="tick" data-tk="'+k+'">·</span>'+n+'</span>'+
   '<select data-f="'+k+'"><option value="">—</option><option value="good">Good (&lt; 1 Ω)</option><option value="high">High Ω</option><option value="open">Open (∞)</option></select></label>'
  ).join('');
  $('mResult').textContent='';
  draw();
  say('Rotate SP20 dial to ACV 250 and prove live L–N (~230 V), then shut 60A MAIN OFF.');
 }

 // Interactive 0Ω ADJ ribbed thumbwheel (drag/touch or −/+ buttons)
 let wheelDrag=null;
 const setZero=v=>{zeroAdj=Math.max(-15,Math.min(15,Math.round(v*2)/2));computeRead();};
 $('spWheel').addEventListener('pointerdown',e=>{
  wheelDrag={y:e.clientY,x:e.clientX,start:zeroAdj};$('spWheel').setPointerCapture(e.pointerId);
 });
 $('spWheel').addEventListener('pointermove',e=>{
  if(!wheelDrag)return;
  const delta=((e.clientX-wheelDrag.x)-(e.clientY-wheelDrag.y))*0.15;
  setZero(wheelDrag.start+delta);
 });
 $('spWheel').addEventListener('pointerup',()=>{wheelDrag=null;});
 $('spWheel').addEventListener('pointercancel',()=>{wheelDrag=null;});
 $('spWheel').onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowDown')setZero(zeroAdj-1);if(e.key==='ArrowRight'||e.key==='ArrowUp')setZero(zeroAdj+1);};
 $('spAdjM').onclick=()=>{sfxTap();setZero(zeroAdj-1);};
 $('spAdjP').onclick=()=>{sfxTap();setZero(zeroAdj+1);};

 // Dial taps (any range mark or center knob)
 $('spDialSvg').addEventListener('click',e=>{
  const g=e.target.closest('.sp-rng');
  if(g){
   const prev=mode;mode=g.dataset.rng;clampMode=false;clampedOn=null;
   if(RMAP[mode]?.grp==='OHM'&&RMAP[prev]?.grp==='OHM'&&prev!==mode)rawZeroErr=(Math.random()<.5?-1:1)*(0.02+Math.random()*0.03);
   sfxClick();draw();return;
  }
  if(e.target.closest('#spKnob')){
   const i=(RANGES.findIndex(r=>r.id===mode)+1)%RANGES.length;
   mode=RANGES[i].id;clampMode=false;clampedOn=null;sfxClick();draw();
  }
 });

 // Board & control events
 box.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.dataset.p){
   if(clampMode){clampMode=false;clampedOn=null;}
   shortTips=false;sfxTap();
   const p=t.dataset.p;
   if(probe[activeSlot]===p)probe[activeSlot]=null;
   else{probe[activeSlot]=p;activeSlot=activeSlot===0?1:0;}
   draw();
  }else if(t.dataset.delb){
   const k=t.dataset.delb;on.out={...on.out,[k]:true};on[k]=false;probe=probe.map(p=>p===k||p===k+':IN'||p===k+':L2'?null:p);if(clampedOn===k)clampedOn=null;sfxClunk();draw();
  }else if(t.dataset.addb){
   const k=t.dataset.addb;delete on.out[k];on[k]=true;sfxClunk();draw();
  }else if(t.dataset.sw){
   on.sw=!on.sw;sfxClunk();draw();
  }else if(t.dataset.b){
   const k=t.dataset.b;on[k]=!on[k];sfxClunk();
   if(k==='main'&&!on.main&&step.prove&&!step.loto){step.loto=true;say('60A MAIN OFF. Verify 0 V on a branch load before Ω ×1.','ok');}
   draw();
  }else if(t.dataset.cl){clampedOn=clampedOn===t.dataset.cl?null:t.dataset.cl;sfxTap();draw();}
 });

 $('pSelB').onclick=()=>{activeSlot=0;clampMode=false;sfxTap();draw();};
 $('pSelR').onclick=()=>{activeSlot=1;clampMode=false;sfxTap();draw();};
 $('mTouch').onclick=()=>{clampMode=false;shortTips=!shortTips;if(shortTips)probe=[null,null];sfxTap();draw();};
 $('mClear').onclick=()=>{probe=[null,null];shortTips=false;clampedOn=null;activeSlot=0;sfxTap();draw();};
 $('mClampBtn').onclick=()=>{clampMode=!clampMode;if(clampMode){probe=[null,null];shortTips=false;}else clampedOn=null;sfxClick();draw();};
 $('mBuzzBtn').onclick=()=>{buzzOn=!buzzOn;sfxClick();computeRead();};
 $('mExactBtn').onclick=()=>{showExact=!showExact;sfxClick();updateMeterUI();};
 $('mFuseBtn').onclick=()=>{fuseBlown=false;sfxClunk();say('Spare 0.5A/250V fuse installed. Check dial range before probing.','ok');computeRead();};
 $('mWireBtn').onclick=()=>{wireMode=wireMode==='all'?'gnd':'all';sfxClick();draw();};
 $('mMute').onclick=()=>{muted=!muted;$('mMute').textContent=muted?'♪ OFF':'♪ ON';if(muted)setContBeep(false);else sfxClick();};
 $('mNew').onclick=()=>{sfxClick();newFault();};
 $('mFindToggle').onclick=()=>$('mFindPane').classList.toggle('open');
 $('mFindClose').onclick=()=>$('mFindPane').classList.remove('open');

 $('mHelp').onclick=()=>openModal('EIM-SP20 Grounding Procedure',
  '<ol><li><b>Prove live:</b> Rotate dial to <b>ACV 250</b>. Touch AC Supply <b>L–N</b> or Panel <b>L1–N</b> (~230 V on black 0–250 scale).</li>'+
  '<li><b>Isolate:</b> Switch <b>60A MAIN</b> OFF.</li>'+
  '<li><b>Verify 0 V:</b> Check a branch load on <b>ACV 250</b> (must read 0 V; upstream Supply/Meter/L1 stay live!).</li>'+
  '<li><b>Zero Ω ×1:</b> Rotate to <b>Ω ×1</b>, tap <b>Touch tips</b>, and drag the ribbed <b>0ΩADJ</b> wheel (or −/+) until the needle rests on <b>0 Ω</b> (far right).</li>'+
  '<li><b>Test 5 grounds:</b> Keep <b>BLK</b> on <b>G1</b> or <b>G2</b>, tap <b>RED</b> on each ground point (CO G, SPO G, Heater B, Lamp B, Ground Rod CLAMP).</li>'+
  '<li><b>Log Findings:</b> Tap <b>Find</b>, classify each (<b>Good &lt; 1 Ω</b>, <b>High 1–50 Ω</b>, <b>Open ∞</b>), press <b>Check Findings</b>.</li>'+
  '<li><b>Restore &amp; Re-prove:</b> Turn 60A MAIN ON and verify ~230 V again on <b>ACV 250</b>.</li></ol>');

 $('mCheck').onclick=()=>{
  let ok=0;const lines=[];
  for(const[k,n]of Object.entries(DEV)){
   const got=$('mFind').querySelector('[data-f="'+k+'"]').value;
   const want=fault[k]||'good';
   const tk=$('mFind').querySelector('[data-tk="'+k+'"]');
   const actualR=rawOhms('GB',k+':G');
   if(!tested.has(k)){tk.textContent='?';tk.style.color='#fbbf24';lines.push('<span class="bad">✖ '+n+': untested (G1/G2 ↔ pt, MAIN OFF)</span>');}
   else if(got!==want){tk.textContent='✖';tk.style.color='#f87171';lines.push('<span class="bad">✖ '+n+': actual '+fmtOhms(actualR)+'</span>');}
   else{tk.textContent='✔';tk.style.color='#4ade80';ok++;lines.push('<span class="ok">✔ '+n+' ('+fmtOhms(actualR)+')</span>');}
  }
  if(ok===5){step.log=true;say('5/5 findings accurate! Restore 60A MAIN to re-prove 230 V.','ok');}
  else say(ok+'/5 accurate — check flagged devices in Findings.','warn');
  $('mResult').innerHTML='<b>'+ok+' / 5 accurate</b><br>'+lines.join('<br>');
  updateSteps();
 };

 $('mHome').onclick=()=>{setContBeep(false);if(rafId)cancelAnimationFrame(rafId);rafId=null;$('mFindPane').classList.remove('open');box.classList.remove('open');showWelcome();};
 $('mReport').onclick=()=>openFeedback();
 addEventListener('resize',()=>{if(box.classList.contains('open')){drawWires();placeHands();}},{passive:true});

 window.openMeter=()=>{
  box.classList.add('open');
  newFault();startNeedle();
  simLoading('meter');
 };
})();

/* --- script-block-36 --- */
(()=>{
 const panel=()=>components.find(c=>c.type==='panel');
 // pressing these must not start dragging the panel
 document.addEventListener('pointerdown',e=>{if(e.target.closest('.rp-x,.rp-add')&&!window.removeMode)e.stopPropagation();},true);
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-del-brk],[data-add-brk]'),p=panel();if(!b||!p)return;
  p.out=p.out||{};
  const key=b.dataset.delBrk||b.dataset.addBrk,v=breakerInfo[key],pins=[v.livePin,v.neutralPin];
  if(b.dataset.delBrk){
   p.out[key]=true;
   const before=wires.length;
   wires=wires.filter(w=>!(w.a===p.id&&pins.includes(w.ap))&&!(w.b===p.id&&pins.includes(w.bp)));
   wireStart=null;selectedWireIndex=null;selectedWireIndices.clear();
   log(v.label+' breaker removed'+(before>wires.length?' with its '+(before-wires.length)+' wire(s).':'.'));
  }else{delete p.out[key];p.branches[key]=true;log(v.label+' breaker added.');}
  render();
 });
})();

/* --- script-block-37 --- */
(()=>{
 const card=document.querySelector('.module-card[onclick="openMeter()"]');
 if(card){const m=document.createElement('span');m.className='ongoing-mark';m.textContent='ONGOING';card.append(m);}
 const b=document.createElement('button');b.type='button';b.id='mTut';b.textContent='🎓 Tutorial';
 document.getElementById('mHelp').before(b);
 b.onclick=()=>{
  const v=document.getElementById('vid');if(!((window.EIM_VIDEO_DATA||{}).meter))return;
  window.meterVideo=window.meterVideo||URL.createObjectURL(new Blob([Uint8Array.from(atob((window.EIM_VIDEO_DATA||{}).meter),c=>c.charCodeAt(0))],{type:'video/mp4'}));
  document.getElementById('vidBox').classList.add('open');v.onerror=null;v.src=window.meterVideo;v.play().catch(()=>{});
 };
 // the video window must sit above the tester
})();

/* --- script-block-38 --- */
(()=>{
 const box=document.getElementById('tutorial'),d=document.createElement('details');d.className='tut';
 d.innerHTML='<summary>Multimeter and grounding tester (ongoing)</summary><ol><li>Prove the meter on AC Supply L and N with ACV 250.</li><li>Turn OFF MAIN and confirm there is no voltage.</li><li>Select ohms x1, touch the tips and adjust to zero.</li><li>Test from the ground bus to each grounding point.</li><li>Record your findings, check them, then restore power.</li></ol>';
 const v=document.createElement('video');v.className='tut-video';v.controls=true;v.playsInline=true;v.preload='none';d.append(v);box.append(d);
 d.addEventListener('toggle',()=>{if(d.open&&!v.src){window.meterVideo=window.meterVideo||URL.createObjectURL(new Blob([Uint8Array.from(atob((window.EIM_VIDEO_DATA||{}).meter),c=>c.charCodeAt(0))],{type:'video/mp4'}));v.src=window.meterVideo;}});
})();

/* --- meter-lesson --- */
learningModules.electrical.sections.splice(0,0,...[["How to use a multimeter", "<details class=\"doc-fold\"><summary>Principles of the multimeter<\/summary><ul><li><b>Voltage<\/b> is measured in parallel, with the probes across two points while the circuit is energized.<\/li><li><b>Resistance and continuity<\/b> use the meter\u2019s own battery, so the circuit must be de-energized and isolated.<\/li><li><b>Current<\/b> is measured in series, or around one conductor with a clamp meter. Never put current mode across a voltage source.<\/li><li>An <b>analog<\/b> meter shows the value by needle position on a scale. A <b>digital<\/b> meter shows numbers.<\/li><li>Loads or parallel paths can affect a reading, so disconnect them when you need to test one conductor alone.<\/li><\/ul><\/details><details class=\"doc-fold\"><summary>Before using or testing the circuit<\/summary><ol><li>Get permission and qualified supervision. Wear suitable PPE and stand on a dry surface.<\/li><li>Check that the meter and probes have no cracks or exposed metal, and are rated for the job (CAT III 600 V or higher at a panel board).<\/li><li>Put the black lead in COM and the red lead in the V/\u03a9 jack.<\/li><li>Select the function and a range higher than the expected value. If unsure, start at the highest AC voltage range.<\/li><li>Keep your fingers behind the probe guards.<\/li><li>On an analog meter, check that the needle rests on the zero mark before use.<\/li><\/ol><\/details><details class=\"doc-fold\"><summary>Testing AC voltage and proving a circuit dead<\/summary><ol><li>Set ACV to 250 V or higher for a 230 V circuit.<\/li><li>Prove the meter on a known live source.<\/li><li>Turn off the breaker, then lock and tag it.<\/li><li>Test line to neutral, line to ground and neutral to ground. There should be no voltage.<\/li><li>Prove the meter on the known live source again. Only then treat the circuit as dead.<\/li><\/ol><\/details><details class=\"doc-fold\"><summary>Testing resistance and continuity<\/summary><ol><li>Confirm the circuit is de-energized.<\/li><li>Select the \u03a9 range. On an analog meter, touch the tips and turn 0 \u03a9 ADJ until the needle reads zero. Repeat after changing \u03a9 range.<\/li><li>Touch the probes to the two ends of the path.<\/li><li>A reading near zero means continuity. Infinity (OL) means the path is open.<\/li><li>Turn the selector to OFF or a high ACV range when finished.<\/li><\/ol><\/details>"], ["Testing the grounding system", "<details class=\"doc-fold\"><summary>Testing the grounding system<\/summary><ol><li>De-energize, lock and tag the main breaker, then verify that there is no voltage.<\/li><li>Inspect the grounding conductor, ground bar, rod clamp and terminals for looseness, corrosion or damage.<\/li><li>Zero the meter on the \u03a9 \u00d71 range.<\/li><li>Put one probe on the panel ground bar and the other on each outlet ground, metal equipment body and the rod clamp.<\/li><li>A good grounding path reads very low, usually below 1 \u03a9. A high reading suggests a loose or corroded joint; OL means a broken conductor.<\/li><li>Record every point, repair any fault with power off, and test again.<\/li><li>Restore covers before restoring power.<\/li><\/ol><\/details><div class=\"learning-note\">A multimeter only checks that the grounding conductors are connected. It cannot measure the resistance between the ground rod and the earth. Use an earth resistance (ground) tester for that; 25 \u03a9 is the usual limit for a single rod before another electrode is added. Confirm the requirement in the current Philippine Electrical Code.<\/div><p>Practice these steps in the Multimeter and Grounding Tester on the main menu.<\/p>"]]);

/* --- tesda-first --- */
(()=>{const list=learningModules.electrical.sections,i=list.findIndex(x=>/TESDA/i.test(x[0]));if(i>0)list.unshift(...list.splice(i,1));})();

/* --- arrive-pop --- */
(()=>{try{if(sessionStorage.getItem('pop')){sessionStorage.removeItem('pop');
 const st=document.createElement('style');st.textContent='@keyframes arrivePop{0%{opacity:0;scale:.6}70%{opacity:1;scale:1.04}100%{opacity:1;scale:1}}body>#welcomeScreen,body>#menuSeal{animation:arrivePop .8s cubic-bezier(.2,.9,.3,1.2) both!important}';document.head.append(st);
 setTimeout(()=>st.remove(),1200);}}catch(e){}})();

/* --- script-block-42 --- */
(()=>{
 const $=id=>document.getElementById(id),box=$('meterSim'),cards=$('mCards'),board=$('mBoard');
 const view=document.createElement('div');view.id='zoomView';view.setAttribute('role','dialog');box.append(view);
 let kind=null;
 const NAMES={source:'AC Supply',meter:'kWh Meter',panel:'Panel Board',lamp:'Lamp Fixture',rod:'Grounding Rod',spo:'Special Purpose Outlet',co:'Convenience Outlet',heat:'1-Gang Switch'};
 const orig=p=>cards.querySelector('[data-p="'+p+'"]');
 const state=p=>{const o=orig(p);return !o?'':o.classList.contains('red')?'red':o.classList.contains('blk')||o.classList.contains('both')?'blk':'';};
 // a terminal screw inside the panel drawing
 const T=(p,x,y,label,r=15)=>orig(p)?'<g data-zp="'+p+'" class="'+state(p)+'" role="button" tabindex="0" aria-label="'+label+' terminal"><circle cx="'+x+'" cy="'+y+'" r="'+(r+7)+'" fill="transparent"/><circle class="s" cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#c9ced3" stroke="#4b535a" stroke-width="3"/><path d="M'+(x-8)+' '+(y-8)+'l16 16" stroke="#4b535a" stroke-width="3" opacity=".5"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" font-size="11" font-weight="bold" fill="#111">'+label+'</text></g>':'';
 function panel(){
  let h='<rect x="4" y="4" width="632" height="412" rx="6" fill="#aeb4ba" stroke="#565d64" stroke-width="8"/><rect x="34" y="22" width="572" height="376" fill="#2e3237"/><rect x="34" y="22" width="572" height="376" fill="none" stroke="#1b1e21" stroke-width="6"/>';
  h+=['#c62828','#e0a516','#1e63c4'].map((c,i)=>'<path d="M'+(292+i*28)+' 22V48" stroke="'+c+'" stroke-width="11"/>').join('');
  h+='<rect x="304" y="126" width="12" height="228" fill="#c98a4b"/><rect x="324" y="126" width="12" height="228" fill="#c98a4b"/>';
  const slot=(k,n,inp,out,x,y,w,left)=>{
   const btn=cards.querySelector('[data-b="'+k+'"]'),on=btn?.classList.contains('on'),mid=x+w/2;
   if(!btn)return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="62" fill="#44494f" stroke="#111" stroke-dasharray="6 4"/><g data-za="'+k+'" role="button" tabindex="0"><rect x="'+(mid-58)+'" y="'+(y+14)+'" width="116" height="34" rx="6" fill="#e5e7eb"/><text x="'+mid+'" y="'+(y+36)+'" text-anchor="middle" font-size="14" font-weight="bold">＋ Add '+n+'</text></g>';
   let t='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="62" rx="4" fill="#17181b" stroke="#000" stroke-width="3"/><rect x="'+(mid-48)+'" y="'+(y+9)+'" width="96" height="44" rx="3" fill="#2b2e33"/>';
   t+='<g data-zb="'+k+'" role="button" tabindex="0" aria-label="'+n+' breaker '+(on?'on':'off')+'"><rect x="'+(mid-40)+'" y="'+(y+14)+'" width="80" height="34" fill="#08090a"/><rect x="'+(on?mid:mid-36)+'" y="'+(y+17)+'" width="36" height="28" rx="3" fill="'+(on?'#d62f2f':'#2fae5f')+'"/><text x="'+(on?mid+18:mid-18)+'" y="'+(y+35)+'" text-anchor="middle" font-size="12" font-weight="bold" fill="#fff">'+(on?'ON':'OFF')+'</text></g>';
   t+='<text x="'+mid+'" y="'+(y+59)+'" text-anchor="middle" font-size="10" fill="#cfd4d9">'+n+'</text>';
   const near=left?x+w-24:x+24,far=left?x+24:x+w-24;
   const ox=far;
   t+=T(inp,near,y+31,'IN')+T(out,ox,y+17,'L1',12)+T(k==='main'?'MLO2':k+':L2',ox,y+45,'L2',12);
   if(k!=='main')t+='<g data-zx="'+k+'" role="button" tabindex="0" aria-label="Remove '+n+' breaker"><circle cx="'+(left?x+4:x+w-4)+'" cy="'+(y+4)+'" r="10" fill="#c62828"/><text x="'+(left?x+4:x+w-4)+'" y="'+(y+8)+'" text-anchor="middle" font-size="11" fill="#fff">✕</text></g>';
   return t;
  };
  h+=slot('main','60A MAIN','ML','MLO',84,48,218,true);
  h+=slot('b30','30A','b30:IN','b30',84,136,218,true)+slot('b40','40A','b40:IN','b40',84,206,218,true);
  h+=slot('b20','20A','b20:IN','b20',338,136,218,false)+slot('b15','15A','b15:IN','b15',338,206,218,false);
  h+='<rect x="84" y="276" width="218" height="40" fill="#44494f" stroke="#111"/><rect x="338" y="276" width="218" height="40" fill="#44494f" stroke="#111"/>';
  h+='<rect x="50" y="46" width="22" height="250" fill="#dfe3e6" stroke="#555"/><rect x="568" y="46" width="22" height="250" fill="#c98a4b" stroke="#555"/>';
  h+=T('NB',61,270,'N',17)+T('GB',579,100,'G1',17)+T('G2',579,270,'G2',17);
  h+='<path d="M579 290V360H366" fill="none" stroke="#17995f" stroke-width="7"/>'+T('panel:G',340,360,'CASE',24);
  return '<svg class="zpanel" viewBox="0 0 640 420">'+h+'</svg>';
 }
 function render(){
  if(!kind)return;
  const r=board.getBoundingClientRect();Object.assign(view.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
  view.innerHTML='<div class="zhead"><span>'+NAMES[kind]+' · close-up. Tap terminals to place the probes.</span><button type="button" data-zclose="1">✕ Back to board</button></div><div class="zbody"></div>';
  const body=view.querySelector('.zbody');
  if(kind==='panel'){body.innerHTML=panel();return;}
  const src=cards.querySelector('.c-'+kind+' .mart-wrap');if(!src)return;
  const c=src.cloneNode(true),vb=c.querySelector('svg').viewBox.baseVal;
  view.insertAdjacentHTML('beforeend','<button type="button" class="zcase '+state('panel:G')+'" data-zp="panel:G">⏚ Panel board case (ground reference)</button>');
  body.append(c);const wide=Math.max(120,Math.min(body.clientWidth-20,(body.clientHeight-24)*vb.width/vb.height,420))+'px';
  ['width','max-width','min-width'].forEach(p=>c.style.setProperty(p,wide,'important'));c.style.setProperty('height','auto','important');c.style.setProperty('flex','0 0 auto','important');
 }
 const close=()=>{kind=null;view.classList.remove('open');box.classList.remove('zooming');};
 // tapping a component (not one of its buttons) opens the close-up
 cards.addEventListener('click',e=>{
  if(e.target.closest('button'))return;const card=e.target.closest('.mcard');if(!card)return;
  const m=/(?:^| )c-([a-z]+)/.exec(card.className);if(!m||!NAMES[m[1]])return;
  kind=m[1];view.classList.add('open');box.classList.add('zooming');render();
 });
 view.addEventListener('click',e=>{
  const t=e.target.closest('[data-zclose],[data-zp],[data-p],[data-zb],[data-zx],[data-za],[data-sw]');if(!t)return;e.stopPropagation();
  const d=t.dataset;if(d.zclose){close();return;}
  const real=d.zp||d.p?orig(d.zp||d.p):cards.querySelector(d.zb?'[data-b="'+d.zb+'"]':d.zx?'[data-delb="'+d.zx+'"]':d.za?'[data-addb="'+d.za+'"]':'[data-sw]');
  real?.click();render();
 });
 new MutationObserver(()=>requestAnimationFrame(render)).observe(cards,{childList:true});
 ['mHome','mNew'].forEach(id=>$(id).addEventListener('click',close));
 addEventListener('resize',()=>requestAnimationFrame(render),{passive:true});
})();

/* ===== Digital multimeter training board (uses assets/meter-board.jpg) ===== */
(() => {
  // coordinates match the 2576 x 1449 artwork
  const POINTS = { N: [571, 628, 'Panel Neutral'], L: [451, 628, 'Panel Line'], G: [372, 565, 'Panel Ground'], OL: [1903, 993, 'Outlet Line'], ON: [1748, 993, 'Outlet Neutral'], OG: [1826, 1140, 'Outlet Ground'], LL: [1680, 295, 'Lamp Line'], LN: [1790, 295, 'Lamp Neutral'] };
  const hot = (act, x, y, w, h, label) => `<rect class="pb-b" data-act="${act}" x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="transparent" tabindex="0" role="button" aria-label="${label}"/>`;
  const top = (act, x, w, label) => `<g class="pb-b" data-act="${act}" tabindex="0" role="button" aria-label="${label}"><rect x="${x}" y="22" width="${w}" height="70" rx="12" fill="#24384c" stroke="#8fa6ba" stroke-width="4"/><text x="${x + w / 2}" y="70" font-size="36" font-weight="700" font-family="Arial" fill="#fff" text-anchor="middle">${label}</text></g>`;
  const svg = `<svg viewBox="0 0 2576 1449" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;user-select:none">
<image href="assets/meter-board.jpg" width="2576" height="1449"/>
<image id="pb-full" href="assets/meter-board-full.jpg" width="2576" height="1449" style="pointer-events:none"/>
<g id="pb-dialface"><rect x="1108" y="736" width="362" height="284" rx="20" fill="#3b3f43"/>
${[['OFF', -65, 'OFF'], ['ACV', 0, 'ACV ~'], ['Ω', 65, 'Ω •)))']].map(([m, a, t]) => { const r = a * Math.PI / 180, x = 1287 + 138 * Math.sin(r), y = 902 - 138 * Math.cos(r); return `<g class="pb-b" data-mode="${m}" tabindex="0" role="button" aria-label="Set dial to ${m}"><rect x="${x - 48}" y="${y - 26}" width="96" height="52" rx="10" fill="transparent"/><text id="pb-l-${m}" x="${x}" y="${y + 12}" font-size="34" font-weight="700" font-family="Arial" text-anchor="middle" fill="#fff">${t}</text></g>`; }).join('')}
<g class="pb-b" data-act="dial" tabindex="0" role="button" aria-label="Turn dial"><circle cx="1287" cy="902" r="98" fill="#24282d" stroke="#0f1215" stroke-width="8"/><g id="pb-knob" style="transform-origin:1287px 902px;transition:transform .35s ease"><rect x="1263" y="810" width="48" height="184" rx="22" fill="#565d66" stroke="#141820" stroke-width="5"/><path d="M1287 818v52" stroke="#ffd257" stroke-width="14" stroke-linecap="round"/></g></g></g>
<g id="pb-dark" style="pointer-events:none"><ellipse cx="1733" cy="440" rx="80" ry="98" fill="#24303a" opacity=".55"/></g>
<g id="pb-swoff" style="pointer-events:none"><rect x="2143" y="596" width="56" height="112" fill="#e9e4d4"/><rect x="2143" y="596" width="56" height="40" fill="#9d9788"/></g>
<g id="pb-broff" style="pointer-events:none">${[[428, 548, 90], [548, 532, 36], [602, 532, 36]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="34" rx="5" fill="#111" stroke="#ff5a4d" stroke-width="5"/>`).join('')}</g>
<text id="pb-status" x="1630" y="72" font-size="1" opacity="0"></text><g id="pb-msg" style="pointer-events:none"><rect x="1306" y="30" width="646" height="58" fill="#1e3247"/><text id="pb-msgt" x="1629" y="73" font-size="42" font-weight="700" font-family="'Arial Narrow',Arial" text-anchor="middle" fill="#ffd257"></text></g>
<g id="pb-arms" style="pointer-events:none;display:none"></g>
<image id="pb-black" href="assets/meter-hand-black.png" x="1" y="617" width="593" height="832" style="pointer-events:none;transition:transform .45s ease"/>
<image id="pb-red" href="assets/meter-hand-red.png" x="1899" y="961" width="677" height="488" style="pointer-events:none;transition:transform .45s ease"/>
<g id="pb-lcd" style="pointer-events:none"><rect x="1132" y="496" width="312" height="134" fill="#a7b59b"/><text id="pb-read" x="1385" y="605" font-size="124" font-weight="700" font-family="'Arial Narrow',Arial" text-anchor="end" fill="#1c241d"></text><text id="pb-unit" x="1416" y="598" font-size="38" font-weight="700" font-family="Arial" text-anchor="middle" fill="#1c241d"></text></g>
${Object.entries(POINTS).map(([k, [x, y, n]]) => `<circle class="pb-b" data-pt="${k}" cx="${x}" cy="${y}" r="42" fill="transparent" tabindex="0" role="button" aria-label="${n}"/>`).join('')}
${hot('breaker', 415, 440, 240, 160, 'Breaker')}${hot('switch', 2045, 510, 215, 290, 'Light switch')}
${hot('acv', 480, 1358, 255, 78, 'Dial ACV')}${hot('measure', 770, 1358, 258, 78, 'Measure')}${hot('tools', 1062, 1358, 355, 78, 'Wiring tools')}${hot('breaker', 1452, 1358, 412, 78, 'Breaker on or off')}${hot('reset', 1897, 1358, 200, 78, 'Reset')}
${top('home', 996, 120, '⌂')}${top('classic', 1126, 140, 'OLD')}
<g class="pb-b" data-zoom="breaker" tabindex="0" role="button" aria-label="Zoom breaker"><rect x="640" y="300" width="190" height="66" rx="14" fill="#ffd257" stroke="#141c24" stroke-width="5"/><text x="735" y="346" font-size="36" font-weight="700" font-family="Arial" text-anchor="middle" fill="#141c24">🔍 ZOOM</text></g><g class="pb-b" data-zoom="lamp" tabindex="0" role="button" aria-label="Zoom lamp"><rect x="1885" y="330" width="190" height="66" rx="14" fill="#ffd257" stroke="#141c24" stroke-width="5"/><text x="1980" y="376" font-size="36" font-weight="700" font-family="Arial" text-anchor="middle" fill="#141c24">🔍 ZOOM</text></g><g class="pb-b" data-zoom="switch" tabindex="0" role="button" aria-label="Zoom switch"><rect x="2035" y="810" width="190" height="66" rx="14" fill="#ffd257" stroke="#141c24" stroke-width="5"/><text x="2130" y="856" font-size="36" font-weight="700" font-family="Arial" text-anchor="middle" fill="#141c24">🔍 ZOOM</text></g><g class="pb-b" data-zoom="outlet" tabindex="0" role="button" aria-label="Zoom outlet"><rect x="1950" y="1150" width="190" height="66" rx="14" fill="#ffd257" stroke="#141c24" stroke-width="5"/><text x="2045" y="1196" font-size="36" font-weight="700" font-family="Arial" text-anchor="middle" fill="#141c24">🔍 ZOOM</text></g>
<g id="pb-help" style="display:none;pointer-events:none"><rect x="640" y="130" width="1300" height="240" rx="20" fill="#10202e" stroke="#ffd257" stroke-width="5"/>${['1. Turn the dial: ACV for voltage, Ω for continuity (breaker OFF).', '2. Tap two terminals: black probe first, then red.', '3. Tap MEASURE. Tap ZOOM to test a component up close.'].map((t, i) => `<text x="1290" y="${195 + i * 68}" font-size="42" font-family="Arial" fill="#fff" text-anchor="middle">${t}</text>`).join('')}</g><g id="pb-zoom"></g></svg>`;

  let box, s;
  const $ = id => box.querySelector('#' + id);
  const say = t => $('pb-status').textContent = 'STATUS: ' + t;
  const fresh = () => ({ mode: 'ACV', on: true, sw: true, main: true, burnt: false, picks: ['N', 'OL'], next: 0, done: true });

  // circuit: S = supply line, B = after breaker, LL = after switch, N and G are bonded
  const NODE = { N: 'N', L: 'B', G: 'G', OL: 'B', ON: 'N', OG: 'G', LL: 'LL', LN: 'N', BI: 'S', BO: 'B', BN: 'N', SW1: 'B', SW2: 'LL' };
  function joined(from, to, viaLamp) {
    const edges = [['N', 'G']];
    if (s.on) edges.push(['S', 'B']);
    if (s.sw) edges.push(['B', 'LL']);
    if (viaLamp && !s.burnt) edges.push(['LL', 'N']);
    const seen = new Set([from]);
    for (let i = 0; i < 4; i++) edges.forEach(([x, y]) => { if (seen.has(x)) seen.add(y); if (seen.has(y)) seen.add(x); });
    return seen.has(to);
  }
  const live = p => s.main && joined(NODE[p], 'S', false);
  function measure(a, b) {
    if (s.mode === 'ACV') return [live(a) !== live(b) ? '220.4' : '0.0', 'V AC'];
    if (live(a) || live(b)) return ['', 'DANGER'];
    if (joined(NODE[a], NODE[b], false)) return ['0.2', 'Ω'];
    return joined(NODE[a], NODE[b], true) ? ['84.0', 'Ω'] : ['OL', 'Ω'];
  }
  const reading = () => s.mode === 'OFF' ? ['', ''] : measure(...s.picks);

  // ---- zoomed components ----
  const txt = (x, y, t, z = 40, f = '#fff') => `<text x="${x}" y="${y}" font-size="${z}" font-weight="700" font-family="Arial" text-anchor="middle" fill="${f}">${t}</text>`;
  const box2 = (x, y, w, h, f, r = 18) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="#141c24" stroke-width="6"/>`;
  const btn = (act, x, y, w, label, f = '#41566a') => `<g class="pb-b" data-z="${act}" tabindex="0" role="button" aria-label="${label}">${box2(x, y, w, 100, f)}${txt(x + w / 2, y + 65, label)}</g>`;
  const term = (k, x, y, label, above) => `<g class="pb-b" data-t="${k}" tabindex="0" role="button" aria-label="${label}"><circle cx="${x}" cy="${y}" r="62" fill="transparent"/><circle cx="${x}" cy="${y}" r="40" fill="#d9a441" stroke="#4a3208" stroke-width="7"/><path d="M${x - 24} ${y}h48M${x} ${y - 24}v48" stroke="#4a3208" stroke-width="9"/>${txt(x, above ? y - 62 : y + 100, label, 38, '#ffd257')}</g>`;
  const PARTS = {
    breaker: ['CIRCUIT BREAKER (15A, 1 pole)', [['BI', 760, 390, 'LINE IN', 1], ['BO', 760, 990, 'LOAD OUT'], ['BN', 1230, 990, 'NEUTRAL BAR']], () =>
      box2(610, 430, 300, 510, '#eceeea') + box2(690, 560, 140, 250, '#cfd3cf') + box2(720, s.on ? 580 : 690, 80, 100, '#20262c', 8) + txt(760, 870, s.on ? 'ON' : 'OFF', 46, '#c0392b') + box2(1100, 940, 260, 100, '#b98d3b', 8)],
    switch: ['1-GANG SWITCH (back view)', [['SW1', 680, 930, 'COM'], ['SW2', 1040, 930, 'L1']], () =>
      box2(600, 320, 520, 720, '#f1ecdd', 30) + box2(770, 450, 180, 290, '#d8d2bf') + box2(800, s.sw ? 480 : 600, 120, 110, '#fffdf6', 8) + txt(860, 800, s.sw ? 'ON' : 'OFF', 46, '#c0392b')],
    lamp: ['LAMP HOLDER AND BULB', [['LL', 620, 500, 'L screw', 1], ['LN', 1100, 500, 'N screw', 1]], () =>
      box2(560, 420, 600, 170, '#eee8d8', 60) + box2(760, 590, 200, 130, '#b9bec3', 12) + `<circle cx="860" cy="900" r="190" fill="${s.main && s.on && s.sw && !s.burnt ? '#ffe98a' : '#dfe8ea'}" stroke="#59666f" stroke-width="7"/><path d="M790 730l40 170 ${s.burnt ? 'm60 0' : 'h60'}l40-170" stroke="#8a6a20" stroke-width="10" fill="none"/>`],
    outlet: ['CONVENIENCE OUTLET', [['ON', 600, 620, 'NEUTRAL'], ['OL', 1120, 620, 'LINE'], ['OG', 860, 1090, 'GROUND']], () =>
      box2(660, 320, 400, 690, '#f3edda', 40) + [430, 710].map(y => `<path d="M790 ${y}v110M930 ${y}v110" stroke="#222" stroke-width="30"/><circle cx="860" cy="${y + 170}" r="30" fill="#222"/>`).join('')]
  };
  let part = null, tp = [];
  function zoom() {
    const layer = $('pb-zoom');
    layer.innerHTML = '';
    if (!part) return;
    const [title, terms, art] = PARTS[part];
    const r = tp.length === 2 && s.mode !== 'OFF' ? measure(...tp) : ['- - -', ''];
    const at = k => terms.find(t => t[0] === k);
    layer.innerHTML = `<rect width="2576" height="1449" fill="#0b141e" opacity=".97"/>${txt(1288, 110, title, 60, '#ffd257')}${art()}
${tp.map((k, i) => { const [, x, y] = at(k), c = i ? '#d3261b' : '#000'; return `<path d="M${i ? 1860 : 1700} 700Q${x + 250} ${y + 260} ${x + 90} ${y + 90}L${x} ${y}" fill="none" stroke="#fff" stroke-width="30"/><path d="M${i ? 1860 : 1700} 700Q${x + 250} ${y + 260} ${x + 90} ${y + 90}L${x} ${y}" fill="none" stroke="${c}" stroke-width="20"/>`; }).join('')}
${terms.map(t => term(t[0], t[1], t[2], t[3], t[4])).join('')}
${box2(1560, 220, 560, 520, '#efb21e', 50)}${box2(1610, 270, 460, 220, '#a7b59b', 10)}${txt(1840, 420, r[0], 130, '#17221a')}${txt(1840, 470, r[1], 40, r[1] === 'DANGER' ? '#a11' : '#17221a')}${txt(1840, 580, 'DIAL: ' + s.mode, 48, '#17221a')}${txt(1840, 660, r[1] === 'DANGER' ? 'Turn MAIN off first' : tp.length < 2 ? 'Tap two terminals' : 'Black, then red', 40, '#17221a')}
${btn('ACV', 1500, 830, 230, 'ACV', s.mode === 'ACV' ? '#3f8f3a' : '#41566a')}${btn('Ω', 1750, 830, 230, 'Ω', s.mode === 'Ω' ? '#3f8f3a' : '#41566a')}${btn('main', 2000, 830, 330, 'MAIN: ' + (s.main ? 'ON' : 'OFF'))}
${part === 'breaker' || part === 'switch' ? btn('op', 1500, 960, 480, (part === 'switch' ? 'SWITCH: ' + (s.sw ? 'ON' : 'OFF') : 'BREAKER: ' + (s.on ? 'ON' : 'OFF'))) : part === 'lamp' ? btn('op', 1500, 960, 480, 'BULB: ' + (s.burnt ? 'BUSTED' : 'GOOD')) : ''}${btn('close', 2000, 960, 330, '✕ CLOSE', '#8f2f2a')}`;
  }
  function zoomHit(el) {
    if (el.dataset.t) { if (tp.length === 2) tp = []; if (!tp.includes(el.dataset.t)) tp.push(el.dataset.t); }
    const z = el.dataset.z;
    if (z === 'close') { part = null; s.done = false; draw(); }
    if (z === 'ACV' || z === 'Ω') s.mode = z;
    if (z === 'main') s.main = !s.main;
    if (z === 'op') { if (part === 'breaker') s.on = !s.on; else if (part === 'switch') s.sw = !s.sw; else s.burnt = !s.burnt; }
    zoom();
    if (z && z !== 'close') draw();
    if (tp.length === 2 && s.mode === 'Ω' && measure(...tp)[0] === '0.2' && el.dataset.t) beep();
  }

  function beep() {
    try {
      const c = new AudioContext(), o = c.createOscillator(), g = c.createGain();
      o.frequency.value = 2000; g.gain.value = .08; o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + .25); o.onended = () => c.close();
    } catch (e) {}
  }

  function draw() {
    const [v, u] = s.done ? reading() : [s.mode === 'OFF' ? '' : '---', ''];
    const show = (id, yes) => { $(id).style.display = yes ? '' : 'none'; };
    // the knob points at the selected function
    $('pb-knob').style.transform = `rotate(${{ OFF: -65, ACV: 0, 'Ω': 65 }[s.mode]}deg)`;
    ['OFF', 'ACV', 'Ω'].forEach(m => $('pb-l-' + m).setAttribute('fill', m === s.mode ? '#ffd257' : '#fff'));
    // overlays appear only when something differs from the artwork
    show('pb-lcd', v !== '220.4');
    $('pb-read').textContent = v; $('pb-unit').textContent = u;
    show('pb-dark', !(s.main && s.on && s.sw && !s.burnt));
    show('pb-swoff', !s.sw);
    show('pb-broff', !s.on);
    const msg = $('pb-status').textContent.replace('STATUS: ', '');
    show('pb-msg', msg !== 'MEASURING VOLTAGE');
    $('pb-msgt').textContent = 'STATUS: ' + msg;
    $('pb-msgt').setAttribute('font-size', msg.length > 22 ? 32 : 42);
    // move each gloved hand so its probe tip touches the chosen terminal
    let moved = false;
    [['pb-black', 'N', 588, 622], ['pb-red', 'OL', 1904, 990]].forEach(([id, home, tx, ty], i) => {
      const p = s.picks[i], [x, y] = POINTS[p];
      if (p !== home) moved = true;
      $(id).style.transform = p === home ? 'none' : `translate(${x - tx}px,${y - ty}px)`;
    });
    if (moved) show('pb-lcd', true);
    // the untouched artwork is shown until a hand moves
    ['pb-black', 'pb-red'].forEach(id => show(id, moved));
    show('pb-full', !moved);
    show('pb-arms', moved);
  }

  function act(a) {
    if (a === 'home') { box.style.display = 'none'; window.showWelcome?.(); return; }
    if (a === 'classic') { box.style.display = 'none'; classic(); return; }
    if (a === 'tools') { const h = $('pb-help'); h.style.display = h.style.display === 'none' ? '' : 'none'; return; }
    if (a === 'reset') { s = fresh(); say('MEASURING VOLTAGE'); }
    if (a === 'dial') { s.mode = { OFF: 'ACV', ACV: 'Ω', 'Ω': 'OFF' }[s.mode]; s.done = false; say('DIAL ' + s.mode); }
    if (a === 'acv') { s.mode = 'ACV'; s.done = false; say('DIAL ACV'); }
    if (a === 'breaker') { s.on = !s.on; s.done = false; say('BREAKER ' + (s.on ? 'ON' : 'OFF')); }
    if (a === 'switch') { s.sw = !s.sw; s.done = false; say('SWITCH ' + (s.sw ? 'ON' : 'OFF')); }
    if (a === 'measure') {
      if (s.mode === 'OFF') say('TURN THE DIAL FIRST');
      else if (s.mode === 'Ω' && (live(s.picks[0]) || live(s.picks[1]))) say('DANGER: LIVE CIRCUIT');
      else {
        s.done = true;
        say(s.mode === 'ACV' ? 'MEASURING VOLTAGE' : 'CHECKING CONTINUITY');
        if (s.mode === 'Ω' && reading()[0] === '0.2') beep();
      }
    }
    draw();
  }

  function pick(p) {
    if (s.picks[1 - s.next] === p) { say('USE TWO DIFFERENT POINTS'); return draw(); }
    s.picks[s.next] = p;
    say((s.next ? 'RED: ' : 'BLACK: ') + POINTS[p][2].toUpperCase());
    s.next = 1 - s.next; s.done = false; draw();
  }

  const classic = window.openMeter;
  window.openMeter = function () {
    if (!box) {
      box = document.createElement('div');
      box.id = 'pbSim';
      box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#415567;touch-action:manipulation';
      box.innerHTML = '<style>#pbSim .pb-b{cursor:pointer;outline:none}#pbSim .pb-b:focus-visible{filter:drop-shadow(0 0 5px #7dd3fc)}</style>' + svg;
      const hit = e => {
        const el = e.target.closest('.pb-b');
        if (!el) return;
        if (el.dataset.mode) { s.mode = el.dataset.mode; s.done = false; say('DIAL ' + s.mode); draw(); }
        else if (el.dataset.zoom) { part = el.dataset.zoom; tp = []; zoom(); }
        else if (el.dataset.t || el.dataset.z) zoomHit(el);
        else if (el.dataset.pt) pick(el.dataset.pt); else act(el.dataset.act);
      };
      box.addEventListener('click', hit);
      box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(e); } });
      document.body.appendChild(box);
      // drag a hand by its probe and drop it on a terminal
      const art = box.querySelector('svg');
      const at = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(art.getScreenCTM().inverse());
      const near = (q, x, y, r) => Math.hypot(q.x - x, q.y - y) < r;
      let held = -1;
      art.addEventListener('pointerdown', e => {
        const q = at(e);
        held = s.picks.findIndex(p => near(q, POINTS[p][0], POINTS[p][1], 110));
      });
      art.addEventListener('pointerup', e => {
        const q = at(e), k = Object.keys(POINTS).find(p => near(q, POINTS[p][0], POINTS[p][1], 55));
        if (held >= 0 && k && k !== s.picks[held]) { s.next = held; pick(k); }
        held = -1;
      });
      art.style.touchAction = 'none';
    }
    box.style.display = 'block';
    part = null;
    s = fresh(); say('MEASURING VOLTAGE'); draw(); zoom();
    window.simLoading?.('meter');
  };
})();
