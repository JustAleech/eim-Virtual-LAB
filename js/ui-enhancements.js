/* --- script-block-1 --- */
/* Mobile viewport/orientation refresh; does not alter simulator logic. */
(()=>{
 const refresh=()=>{document.documentElement.style.setProperty('--hub-vh',`${window.innerHeight*0.01}px`);};
 window.addEventListener('resize',refresh,{passive:true});
 window.addEventListener('orientationchange',()=>requestAnimationFrame(refresh),{passive:true});
 refresh();
})();

/* --- script-block-2 --- */
/* Responsive fit + consistent category tool menu. Keeps all existing simulator actions intact. */
(()=>{
 const fitOne=(wrap,inner,baseW,baseH)=>{
  if(!wrap||!inner)return;
  const mobile=window.matchMedia('(max-width:760px)').matches;
  if(!mobile){inner.style.transform='';inner.style.transformOrigin='top left';return;}
  const available=Math.max(240,wrap.clientWidth-12);
  const scale=Math.min(1,available/baseW);
  inner.style.transformOrigin='top left';inner.style.transform=`scale(${scale})`;
  const viewH=Math.max(300,Math.min(window.innerHeight*.55,560));
  wrap.style.height=viewH+'px';
  const naturalH=baseH*scale;
  inner.style.marginBottom=Math.max(0,naturalH-baseH)+'px';
 };
 const fitAll=()=>{
  const basic=document.querySelector('.sim-board');
  if(basic)fitOne(basic,basic.querySelector('.sim-board-inner'),1200,700);
  const bw=document.getElementById('boardWrap'),b=document.getElementById('board');
  if(bw&&b){
   const usableW=Math.max(260,bw.clientWidth-8);
   const usableH=Math.max(220,bw.clientHeight-(window.matchMedia('(max-width:760px)').matches?76:92));
   const fit=Math.min(1,usableW/2400);
   if(typeof boardZoom!=='undefined' && !window.__userBoardZoom){boardZoom=Math.max(.22,fit);b.style.zoom=boardZoom;const z=document.getElementById('zoomLabel');if(z)z.textContent=Math.round(boardZoom*100)+'%';}
  }
 };
 const makeMenu=(key,host)=>{
  if(!host||host.querySelector('.mobile-tool-menu'))return;
  const menu=document.createElement('nav');menu.className='mobile-tool-menu';menu.setAttribute('aria-label',key+' simulator tools');
  const label=document.createElement('span');label.className='menu-label';label.textContent=(key||'SIMULATOR').toUpperCase()+' TOOLS';menu.appendChild(label);
  const add=(txt,fn,cls='')=>{const b=document.createElement('button');b.type='button';b.textContent=txt;if(cls)b.className=cls;b.addEventListener('click',fn);menu.appendChild(b);};
  const scrollTo=(selector)=>{const el=document.querySelector(selector);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});};
  {
   add('Board',()=>scrollTo('.sim-board'));
   add('Components',()=>scrollTo('.sim-palette'));
   add('Run Check',()=>window.checkBasicSimulator?.(key),'success');
   add('Clear',()=>window.clearBasicSimulator?.(key));
   add('Schematic',()=>window.setBasicMode?.(key,'schematic'));
   add('Realistic',()=>window.setBasicMode?.(key,'realistic'));
   add('Menu',()=>window.showWelcome?.());
   const workspace=host.querySelector('.sim-workspace');if(workspace)workspace.insertBefore(menu,workspace.firstChild);else host.prepend(menu);
  }
 };
 const decorate=()=>{
  const content=document.getElementById('learningContent');if(!content)return;
  const sim=content.querySelector('.basic-sim');if(!sim)return;
  const id=sim.id==='basicSimulator'?(window.currentLearningKey||'simulator'):'simulator';
  const title=(sim.querySelector('h2')?.textContent||'').toLowerCase();
  const key=title.includes('cctv')?'cctv':title.includes('fire')?'fire':id;
  makeMenu(key,sim);
  requestAnimationFrame(fitAll);
 };
 const start=()=>{
  const content=document.getElementById('learningContent');if(content){new MutationObserver(()=>{decorate();}).observe(content,{childList:true,subtree:true});decorate();}
  window.addEventListener('resize',()=>requestAnimationFrame(fitAll),{passive:true});
  window.addEventListener('orientationchange',()=>setTimeout(fitAll,180),{passive:true});
  document.addEventListener('click',e=>{if(e.target.closest('[onclick*="openLearning"],[onclick*="launchEIMLab"]'))setTimeout(fitAll,80);});
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();

/* --- script-block-3 --- */
function focusSimulatorBoard(){
 const wrap=document.getElementById('boardWrap');
 if(!wrap)return;
 wrap.scrollIntoView({behavior:'smooth',block:'start'});
 wrap.scrollTop=0;
 wrap.setAttribute('tabindex','-1');
 try{wrap.focus({preventScroll:true});}catch(e){wrap.focus();}
 log('Simulator board focused.');
}

function toggleDockPanel(panelId,buttonId){
 const panel=document.getElementById(panelId),btn=document.getElementById(buttonId);
 if(!panel)return;
 const aside=panel.matches('aside')?panel:panel.closest('aside');
 if(!aside)return;
 const wasOpen=aside.classList.contains('mobile-panel-open');
 document.querySelectorAll('main>aside').forEach(a=>a.classList.remove('mobile-panel-open'));
 if(!wasOpen){aside.classList.add('mobile-panel-open');const fold=aside.querySelector('details');if(fold)fold.open=true;}
 document.querySelectorAll('.eim-taskbar button').forEach(b=>{if(['dockComponents','dockProject','dockMonitor'].includes(b.id))b.classList.remove('active')});
 if(btn)btn.classList.toggle('active',!wasOpen);
}
function syncDockPanelButtons(){
 [['componentsFold','dockComponents'],['projectFold','dockProject'],['testMonitorPanel','dockMonitor']].forEach(([pid,bid])=>{
  const p=document.getElementById(pid),b=document.getElementById(bid);
  if(p&&b){const sync=()=>b.classList.toggle('active',p.matches('aside')?p.classList.contains('mobile-panel-open'):p.open);sync();if(p.matches('aside'))return;p.addEventListener('toggle',sync);}
 });
}
document.addEventListener('DOMContentLoaded',()=>{
 initBoardToolbarAutoHide();syncDockPanelButtons();
 const bw=document.getElementById('boardWrap');
 if(bw)bw.addEventListener('pointerdown',()=>{if(matchMedia('(max-width:760px)').matches){document.querySelectorAll('main>aside.mobile-panel-open').forEach(a=>a.classList.remove('mobile-panel-open'));document.querySelectorAll('.eim-taskbar button').forEach(b=>{if(b.id==='dockComponents'||b.id==='dockProject')b.classList.remove('active');});}},{passive:true});
});

/* --- script-block-4 --- */
/* Show the landscape recommendation only while a simulator/learning page is open on a narrow portrait screen. */
(()=>{
 const prompt=()=>document.getElementById('landscapePrompt');
 const isMobilePortrait=()=>window.matchMedia('(max-width:760px) and (orientation:portrait)').matches;
 const isLearningOpen=()=>{const el=document.getElementById('learningScreen');if(!el)return false;const st=getComputedStyle(el);return st.display!=='none'&&st.visibility!=='hidden'&&el.getBoundingClientRect().height>0;};
 const update=()=>{const p=prompt();if(!p)return;if(!window.landscapeDismissed&&isMobilePortrait()&&isLearningOpen())p.classList.add('visible');else p.classList.remove('visible');};
 document.addEventListener('DOMContentLoaded',update);
 window.addEventListener('resize',update,{passive:true});
 window.addEventListener('orientationchange',()=>setTimeout(update,180),{passive:true});
 const watch=()=>{const el=document.getElementById('learningScreen');if(el)new MutationObserver(update).observe(el,{attributes:true,attributeFilter:['style','class','hidden']});const content=document.getElementById('learningContent');if(content)new MutationObserver(update).observe(content,{childList:true,subtree:true});update();};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch,{once:true});else watch();
})();

/* --- mobile-simulator-guidance --- */
(()=>{
 const addGuide=(host,title,steps,marker)=>{
  if(!host||host.querySelector(':scope > .mobile-howto'))return;
  const box=document.createElement('div');box.className='mobile-howto';
  box.innerHTML='<strong>'+title+'</strong><ol>'+steps.map(x=>'<li>'+x+'</li>').join('')+'</ol>';
  if(marker&&host.querySelector(marker))host.insertBefore(box,host.querySelector(marker));else host.prepend(box);
 };
 const enhance=()=>{
  const center=document.querySelector('main>.center');
  if(center&&document.getElementById('boardWrap'))addGuide(center,'HOW TO USE THE EIM WIRING SIMULATOR',[
   'Open Components and tap a device to place it on the board.',
   'Drag each device to arrange your wiring layout. Pinch or use zoom to view the board.',
   'Choose Line, Neutral, or Ground on the board toolbar.',
   'Tap the first terminal, then tap the second terminal to connect a wire.',
   'Use Run Test to inspect the circuit. Read the Test Monitor for faults.'
  ],'#boardWrap');
  document.querySelectorAll('.basic-sim').forEach(el=>addGuide(el,'HOW TO BUILD YOUR SYSTEM',[
   'Tap a component below to add it to the working board.',
   'Drag components to arrange the system.',
   'Tap one component, then another component to create a connection.',
   'Use Schematic or Realistic to change the view.',
   'Tap Run System Check and read the result below the board.'
  ],'.sim-layout'));
  document.querySelectorAll('.sim-palette button').forEach((b,i)=>{if(!b.dataset.mobileHint){b.dataset.mobileHint='1';b.setAttribute('aria-label','Add component: '+b.textContent.replace(/^＋\s*/,''));}});
 };
 const start=()=>{enhance();const target=document.getElementById('learningContent');if(target)new MutationObserver(enhance).observe(target,{childList:true,subtree:true});const main=document.querySelector('main');if(main)new MutationObserver(enhance).observe(main,{childList:true,subtree:true});};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();

/* --- one-floating-tools-final-script --- */
(()=>{
 const init=()=>{
  if(document.getElementById('hubFloatingToolsButton'))return;
  const button=document.createElement('button');
  button.id='hubFloatingToolsButton';button.type='button';button.setAttribute('aria-expanded','false');
  button.innerHTML='<span class="hub-tool-symbol">☷</span><span>TOOLS</span>';
  const panel=document.createElement('section');
  panel.id='hubFloatingToolsPanel';panel.setAttribute('aria-label','Floating simulator tools');
  panel.innerHTML='<div class="hub-tools-heading"><span>SIMULATOR TOOLS</span><button type="button" id="hubToolsClose">✕ CLOSE</button></div><div class="hub-tools-content" id="hubToolsContent"></div>';
  document.body.append(button,panel);
  const content=panel.querySelector('#hubToolsContent');
  const close=()=>{panel.classList.remove('open');button.setAttribute('aria-expanded','false');};
  button.addEventListener('click',()=>{const open=!panel.classList.contains('open');panel.classList.toggle('open',open);button.setAttribute('aria-expanded',String(open));});
  panel.querySelector('#hubToolsClose').addEventListener('click',close);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});

  const visible=el=>{
   if(!el||!el.isConnected||el.closest('[hidden]'))return false;
   for(let n=el;n&&n!==document.documentElement;n=n.parentElement){
    const cs=getComputedStyle(n);
    if(cs.display==='none'||cs.visibility==='hidden')return false;
   }
   const r=el.getBoundingClientRect();
   return r.width>0&&r.height>0;
  };
  let activeKey='';
  const collect=()=>{
   const board=document.getElementById('boardWrap');
   const eim=visible(board);
   const basic=eim?null:[...document.querySelectorAll('.basic-sim')].find(visible);
   const key=eim?'eim':basic?(basic.id||basic.querySelector('h2')?.textContent||'basic'):'none';
   if(key==='none'){
    button.style.display='none';close();activeKey='';content.replaceChildren();return;
   }
   button.style.display='flex';
   if(key===activeKey&&content.children.length)return;
   activeKey=key;content.replaceChildren();
   if(eim){
    const toolbar=[...document.querySelectorAll('.board-wire-tools,.canvas-tools')].find(el=>visible(el)&&!el.closest('#hubFloatingToolsPanel'));
    if(toolbar)content.appendChild(toolbar);
    const comps=[['source','⚡ AC Supply'],['meter','▣ Meter Base'],['panel','▤ Panel Board'],['switch1','◉ 1-Gang Switch'],['switch3','⇄ 3-Way Switch'],['lamp','Lamp'],['co','Convenience Outlet'],['spo','Special Outlet'],['ground','Grounding']];
    const box=document.createElement('div');box.className='eim-float-components';
    const cap=document.createElement('span');cap.className='tool-caption';cap.textContent='ADD COMPONENTS';box.appendChild(cap);
    comps.forEach(([type,label])=>{
     const b=document.createElement('button');b.type='button';b.textContent=label;
     b.addEventListener('click',()=>{if(typeof window.addComponent==='function')window.addComponent(type,120+Math.random()*300,120+Math.random()*200);});
     box.appendChild(b);
    });
    content.appendChild(box);
    const wireBox=document.createElement('div');wireBox.className='eim-float-components';
    const wireTitle=document.createElement('span');wireTitle.className='tool-caption';wireTitle.textContent='WIRE ACTIONS';wireBox.appendChild(wireTitle);
    [['openFeedback','🐞 Report / Suggest'],['toggleRemove','🗑 Remove component'],['cancelWire','Cancel Wire'],['deleteSelectedWire','Delete Wire'],['deselectWire','Deselect'],['finishWireGrouping','Group Wires'],['ungroupSelectedWires','Ungroup Wires'],['clearWires','Clear Wires']].forEach(([fn,label])=>{
     const b=document.createElement('button');b.type='button';b.textContent=label;
     b.addEventListener('click',()=>{if(typeof window[fn]==='function')window[fn]();});wireBox.appendChild(b);
    });
    content.appendChild(wireBox);
    const guide=document.createElement('div');guide.className='eim-float-components wire-guide';
    guide.innerHTML='<span class="tool-caption">WIRE COLOR GUIDE</span><div class="wire-guide-row"><i style="background:#ef5050"></i><span><b>Line (L)</b> — live terminals</span></div><div class="wire-guide-row"><i style="background:#399cff"></i><span><b>Neutral (N)</b> — neutral terminals</span></div><div class="wire-guide-row"><i style="background:#22c98b"></i><span><b>Ground (G)</b> — grounding terminals</span></div>';
    content.appendChild(guide);
   }else if(basic){
    const controls=[...basic.querySelectorAll('.mobile-tool-menu,.sim-quick-tools,.sim-controls')].filter(el=>!el.closest('#hubFloatingToolsPanel'));
    controls.forEach(el=>content.appendChild(el));
    if(!controls.length){
     const hint=document.createElement('div');hint.className='wire-logic-info';hint.textContent='Simulator tools are not available in this module yet.';content.appendChild(hint);
    }
   }
  };
  const observer=new MutationObserver(()=>requestAnimationFrame(collect));
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden']});
  document.addEventListener('click',e=>{
   if(e.target.closest('[onclick*="openLearning"],[onclick*="launchEIMLab"],[onclick*="showWelcome"]'))setTimeout(collect,120);
  });
  window.addEventListener('resize',collect,{passive:true});
  window.addEventListener('scroll',collect,{passive:true,capture:true});
  collect();setTimeout(collect,250);setTimeout(collect,800);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

/* --- script-block-9 --- */
if('serviceWorker' in navigator&&location.protocol!=='file:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

/* --- script-block-10 --- */
(()=>{
 const t=document.getElementById('menuToggle'),lab=document.getElementById('sysLab');
 const set=m=>{document.body.classList.toggle('menu-min',m);t.textContent=m?'☰ Show menu':'▲ Hide menu';};
 t.onclick=()=>set(!document.body.classList.contains('menu-min'));
 set(matchMedia('(max-width:760px),(max-height:520px)').matches);
 const b=document.createElement('button');b.type='button';b.id='labMenuBtn';
 const setLab=m=>{lab.classList.toggle('min',m);b.textContent=m?'☰ Show menu':'▲ Hide menu';};
 b.onclick=()=>setLab(!lab.classList.contains('min'));
 document.getElementById('sWire').before(b);
 b.style.cssText='align-self:flex-end;flex:0 0 auto;margin:4px 8px';
 setLab(false);
 // on small screens, open the EIM board zoomed out and centred on the devices
 const open=window.launchEIMLab;
 window.launchEIMLab=function(){open.apply(this,arguments);if(innerWidth>900)return;setTimeout(()=>{
  window.__userBoardZoom=true;boardZoom=.4;updateZoom();
  const w=document.getElementById('boardWrap');
  if(components.length)w.scrollLeft=Math.max(0,Math.min(...components.map(c=>c.x))*boardZoom-20);
 },200);};
})();

/* --- script-block-11 --- */
/* FDAS and CCTV: start with the menu minimized on small screens */
(()=>{
 const open=window.scrollToBasicSimulator,lab=document.getElementById('sysLab');
 window.scrollToBasicSimulator=function(){
  open.apply(this,arguments);
  const small=matchMedia('(max-width:760px),(max-height:520px)').matches;
  const t=document.getElementById('labMenuBtn');
  if(small&&!lab.classList.contains('min'))t.click();
  if(matchMedia('(max-height:520px)').matches){document.getElementById('sZo').click();document.getElementById('sZo').click();document.getElementById('sZo').click();document.getElementById('sZo').click();}
 };
})();

/* --- script-block-12 --- */
(()=>{
 const $=id=>document.getElementById(id),lab=$('sysLab'),win=document.createElement('div');
 win.id='camWin';win.setAttribute('role','dialog');win.setAttribute('aria-label','Live view');
 win.innerHTML='<div id="camBar"><span>● Live view</span><button type="button" id="camBig">Enlarge</button><button type="button" id="camX">Close</button></div>';
 win.appendChild($('sCams'));lab.appendChild(win);
 const live=document.createElement('button');live.type='button';live.id='sLive';live.textContent='📺 Live view';$('sTest').after(live);
 const show=v=>{win.classList.toggle('open',v);if(!v)win.classList.remove('big');};
 live.onclick=()=>show(!win.classList.contains('open'));
 $('camX').onclick=()=>show(false);
 $('camBig').onclick=()=>{const b=win.classList.toggle('big');$('camBig').textContent=b?'Shrink':'Enlarge';};
 // tap one camera picture to make it the large one
 $('sCams').onclick=e=>{if(e.target.tagName==='CANVAS')e.target.classList.toggle('solo');};
 $('camBar').onpointerdown=e=>{if(e.target.closest('button')||win.classList.contains('big'))return;
  const x=e.clientX-win.offsetLeft,y=e.clientY-win.offsetTop;
  const mv=v=>{win.style.left=Math.max(0,Math.min(innerWidth-win.offsetWidth,v.clientX-x))+'px';win.style.top=Math.max(0,Math.min(innerHeight-50,v.clientY-y))+'px';};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);};
 $('sBack').addEventListener('click',()=>show(false));
 const open=window.scrollToBasicSimulator;
 window.scrollToBasicSimulator=function(){show(false);open.apply(this,arguments);live.hidden=window.currentLearningKey!=='cctv';};
})();

/* --- script-block-13 --- */
(()=>{
 const $=id=>document.getElementById(id),R='#d93b3b',B='#1f7bdc',K='#222',O='#e07b12';
 const T={eim:{a:'AC supply',b:'Meter base',ta:['L','N'],tb:['IN_L','IN_N'],w:[['Line',R],['Neutral',B]],test:'Run Test',del:'To remove a wire, tap it, then tap Delete.'},
 fire:{a:'Battery',b:'Alarm panel',ta:['+','−'],tb:['BAT+','BAT−'],w:[['Positive +',R],['Negative −',K]],test:'Run test',del:'To remove a cable, simply tap it.'},
 cctv:{a:'IP camera',b:'PoE switch',c:'AC supply',ta:['PoE LAN','AC OUT'],tb:['P1','AC'],w:[['Ethernet',B],['AC power',O]],test:'Run test',del:'To remove a cable, simply tap it.'}};
 let c,i=0,timer=null;
 const steps=()=>[
  'Components are already on the board. To add more, open the menu or Tools and tap a component. Here we add the '+c.a+'.',
  'Add the other component'+(c.c?'s: '+c.b+' and '+c.c:': '+c.b)+'.',
  'Press and drag a component to arrange your layout.',
  'Choose the wire type first: tap “'+c.w[0][0]+'”.',
  'Tap the first terminal: '+c.ta[0]+'.',
  'Tap the second terminal: '+c.tb[0]+'. The wire is connected.',
  'For the next wire, choose “'+c.w[1][0]+'”, then tap '+c.ta[1]+(c.c?' on the '+c.c:'')+' and '+c.tb[1]+(c.c?' on the '+c.b:'')+'.',
  'Tap “'+c.test+'”. Fix anything listed, then test again. '+c.del];
 const box=(x,y,w,h,t,f,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8" fill="'+f+'" '+extra+'/><text x="'+(x+w/2)+'" y="'+(y+(h>40?16:h/2+4))+'" text-anchor="middle" fill="'+(f==='#fff'?'#173247':'#fff')+'">'+t+'</text>';
 function build(){
  const dev=(id,x,name,pins,px)=>'<g id="'+id+'">'+box(x,55,90,80,name,'#fff','stroke="#273e50" stroke-width="2"')+pins.map((p,n)=>'<circle id="'+id+n+'" cx="'+px+'" cy="'+(90+n*28)+'" r="7" fill="#f5c84d" stroke="#162d40"/><text x="'+(px+(id==='A'?-11:11))+'" y="'+(94+n*28)+'" text-anchor="'+(id==='A'?'end':'start')+'" fill="#173247">'+p+'</text>').join('')+'</g>';
  $('tutSvg').innerHTML=box(8,10,100,24,'＋ '+c.a,'#48484a')+box(116,10,100,24,'＋ '+c.b,'#48484a')+
  '<path id="w0" class="wr" stroke="'+c.w[0][1]+'" d="M130 90H190V60H228"/><path id="w1" class="wr" stroke="'+c.w[1][1]+'" d="M130 118H205V88H228"/>'+
  (c.c?dev('A',40,c.a,[c.ta[0]],130)+'<g id="C">'+box(40,138,90,42,c.c,'#fff','stroke="#273e50" stroke-width="2"')+'<circle id="A1" cx="130" cy="165" r="7" fill="#f5c84d" stroke="#162d40"/><text x="119" y="175" text-anchor="end" fill="#173247">AC OUT</text></g>':dev('A',40,c.a,c.ta,130))+dev('B',270,c.b,c.tb,270)+
  box(40,182,90,28,c.w[0][0],c.w[0][1],'id="c0" stroke="#fff"')+box(140,182,90,28,c.w[1][0],c.w[1][1],'id="c1" stroke="#fff"')+box(290,182,90,28,'▶ '+c.test,'#126c4e')+
  '<text id="ok" x="335" y="170" text-anchor="middle" fill="#126c4e" font-size="12">✓ Checked</text>'+
  '<g id="hand" style="pointer-events:none"><circle r="13" fill="#0a84ff55" stroke="#0a84ff" stroke-width="2"/><text y="14" x="2" font-size="24">👆</text></g>';
  // fix wire ends to sit on the terminals once B has been dragged into place
  $('w0').setAttribute('d','M130 90H185V90H270');$('w1').setAttribute('d',c.c?'M130 165H220V118H270':'M130 118H270');
 }
 function show(n){
  i=(n+8)%8;if(i===0)build();
  const q=id=>$(id),set=(id,o)=>q(id).style.opacity=o,move=(el,x,y)=>q(el).style.transform='translate('+x+'px,'+y+'px)';
  set('A',1);set('B',i>=1?1:0);if(c.c)set('C',i>=1?1:0);
  move('B',0,i<2?45:0);
  [[58,24],[166,24],[315,95],[85,196],[130,90],[270,90],[185,196],[335,196]].slice(i,i+1).forEach(p=>move('hand',p[0],p[1]));
  q('c0').setAttribute('stroke-width',i>=3&&i<6?4:1);q('c1').setAttribute('stroke-width',i===6?4:1);
  ['A0','B0','A1','B1'].forEach(id=>{const on=(id==='A0'&&i>=4)||(id==='B0'&&i>=5)||(id[1]==='1'&&i>=6);q(id).setAttribute('fill',on?'#22c98b':'#f5c84d');});
  q('w0').style.strokeDashoffset=i>=5?0:400;q('w1').style.strokeDashoffset=i>=6?0:400;
  set('ok',i===7?1:0);
  q('tutText').textContent=(i+1)+' of 8. '+steps()[i];
 }
 function play(on){clearInterval(timer);timer=on?setInterval(()=>show(i+1),3800):null;$('tutPlay').textContent=on?'❚❚ Pause':'▶ Play';}
 function open(k){c=T[k];$('tutBox').classList.add('open');build();$('tutSvg').getBoundingClientRect();show(0);play(true);}
 const close=()=>{play(false);$('tutBox').classList.remove('open');};
 $('tutPrev').onclick=()=>{play(false);if(i>0)show(i-1)};$('tutNext').onclick=()=>{play(false);show(i+1)};
 $('tutPlay').onclick=()=>play(!timer);$('tutClose').onclick=close;
 const make=(fn,id)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent='🎓 Tutorial';b.onclick=fn;return b;};
 $('menuBar').prepend(make(()=>open('eim'),'eimTut'));
 $('sTest').after(make(()=>open(window.currentLearningKey==='cctv'?'cctv':'fire'),'sTut'));
})();

/* --- script-block-14 --- */
(()=>{
 const play=(el,c)=>{if(!el)return;el.classList.remove(c);void el.offsetWidth;el.classList.add(c);setTimeout(()=>el.classList.remove(c),1500);};
 // lamps keep glowing after every redraw
 const draw=window.render;
 window.render=function(){draw.apply(this,arguments);components.forEach(c=>{if(c.type==='lamp'&&lampIsOn(c))document.querySelector('.component[data-id="'+c.id+'"]')?.classList.add('fx-lit');});};
 // switches and breakers: slow flip after the board is redrawn
 document.addEventListener('click',e=>{const t=e.target.closest('.device-toggle,.breaker-toggle');if(!t)return;
  const id=t.dataset.device||t.dataset.id;setTimeout(()=>play(document.querySelector('.component[data-id="'+id+'"] .body'),'fx-flip'),30);},true);
 // failed tests shake the board
 const run=window.runTest;
 window.runTest=function(){run.apply(this,arguments);if(document.getElementById('testStatus').classList.contains('fail')){play(document.getElementById('boardWrap'),'fx-shake');play(document.getElementById('alertBox'),'fx-shake');}};
 document.getElementById('sTest').addEventListener('click',()=>{if(document.getElementById('sOut').textContent.startsWith('FAILED'))play(document.getElementById('sView'),'fx-shake');});
 render();
})();

/* --- script-block-15 --- */
(()=>{
 const $=id=>document.getElementById(id);
 const set=on=>{window.removeMode=on;$('removeBar').classList.toggle('on',on);labBtn.textContent=on?'✔ Done removing':'🗑 Remove component';};
 window.toggleRemove=()=>{set(!window.removeMode);$('hubToolsClose')?.click();};
 const labBtn=document.createElement('button');labBtn.type='button';labBtn.style.cssText='flex:0 0 auto;margin:4px 8px';
 labBtn.onclick=()=>set(!window.removeMode);$('sWire').before(labBtn);
 set(false);
 $('removeDone').onclick=()=>set(false);
 // EIM board: handle the tap before drag or wiring does
 $('boardWrap').addEventListener('pointerdown',e=>{
  const el=window.removeMode&&e.target.closest('.component');if(!el)return;
  e.preventDefault();e.stopPropagation();selected=el.dataset.id;wireStart=null;previewPoint=null;deleteSelected();
 },true);
 $('sBack').addEventListener('click',()=>set(false));
 const home=window.showWelcome;window.showWelcome=function(){set(false);home.apply(this,arguments);};
})();

/* --- script-block-16 --- */
(()=>{
 const $=id=>document.getElementById(id);
 const asApp=matchMedia('(display-mode: standalone),(display-mode: fullscreen),(display-mode: minimal-ui)').matches||navigator.standalone===true;
 const remember=v=>{try{v?localStorage.setItem('eimInstalled','1'):localStorage.removeItem('eimInstalled');}catch(e){}};
 let installed=asApp;
 try{installed=installed||localStorage.getItem('eimInstalled')==='1';}catch(e){}
 if(asApp&&!document.fullscreenElement)remember(true);
 document.documentElement.classList.toggle('installed',!!installed);
 // install button on the main page
 const bar=document.createElement('div');bar.id='installBar';
 bar.innerHTML='<button type="button" id="installBtn">⬇ Install app</button><p id="installHelp" aria-live="polite"></p>';
 document.querySelector('#welcomeScreen .welcome-footer').before(bar);
 let prompt=null;
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;if(!asApp){remember(false);document.documentElement.classList.remove('installed');}});
 addEventListener('appinstalled',()=>{remember(true);document.documentElement.classList.add('installed');});
 $('installBtn').onclick=async()=>{
  if(prompt){prompt.prompt();await prompt.userChoice;prompt=null;return;}
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  $('installHelp').textContent=ios?'On iPhone or iPad: tap Share, then “Add to Home Screen”.':/android/i.test(navigator.userAgent)?'On Android: open the ⋮ menu in Chrome, then “Install app” or “Add to Home screen”.':'On a computer: in Chrome or Edge, use the install icon in the address bar or the browser menu.';
 };
 // fit the EIM board to whatever screen it is on
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function fitEIM(){
  const w=$('boardWrap');if(!w||!w.clientWidth||!components.length)return;
  const x=Math.min(...components.map(c=>c.x))-80,X=Math.max(...components.map(c=>c.x+c.w))+80;
  window.__userBoardZoom=true;boardZoom=clamp(w.clientWidth/(X-x),.4,1.2);updateZoom();w.scrollLeft=Math.max(0,x*boardZoom);
 }
 // fit the FDAS and CCTV board
 function fitLab(){
  const v=$('sView');if(!$('sysLab').classList.contains('open')||!v.clientWidth)return;
  const want=clamp(v.clientWidth/1120,.6,1.3);
  for(let n=0;n<14;n++){const z=+$('sBoard').style.zoom||1;if(Math.abs(z-want)<.06)break;$(z<want?'sZi':'sZo').click();}
 }
 const launch=window.launchEIMLab;window.launchEIMLab=function(){launch.apply(this,arguments);setTimeout(fitEIM,300);};
 const open=window.scrollToBasicSimulator;window.scrollToBasicSimulator=function(){open.apply(this,arguments);setTimeout(fitLab,80);};
 // refit only when the screen is rotated or its width really changes
 let width=innerWidth,timer;
 addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>{if(Math.abs(innerWidth-width)<60)return;width=innerWidth;if(!document.body.classList.contains('app-hidden'))fitEIM();fitLab();},250);});
 // computer keyboard: Delete removes the selected wire
 addEventListener('keydown',e=>{if(e.key==='Delete'&&!document.body.classList.contains('app-hidden'))deleteSelectedWire();});
})();

/* --- manual-corners --- */
(()=>{
 let pts=[],owner=null;
 const sync=()=>{if(owner!==wireStart){owner=wireStart;pts=[];}};
 // tap the board between two terminals to set where the wire turns
 document.getElementById('board').addEventListener('click',e=>{
  sync();if(!wireStart||e.target.closest('.component,button,.cb-standard-control'))return;
  e.stopPropagation();const p=boardPoint(e.clientX,e.clientY);
  pts.push({x:Math.round(p.x/10)*10,y:Math.round(p.y/10)*10});render();
 },true);
 const done=window.completeWire;
 window.completeWire=function(id,i){
  sync();const n=wires.length,use=pts;done.apply(this,arguments);
  if(wires.length>n&&use.length){wires[wires.length-1].bends=use;render();}
 };
 const draw=window.render;
 window.render=function(){
  draw.apply(this,arguments);sync();if(!wireStart||!pts.length)return;
  const s=findPin(wireStart.id,wireStart.pin);if(!s)return;
  svg.appendChild(svgPath(pathForRoute(orthogonalizeRoute([s,...pts,pts[pts.length-1]])),'wire-preview'));
  pts.forEach(p=>{const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',p.x);c.setAttribute('cy',p.y);c.setAttribute('r','7');c.setAttribute('class','wire-junction');svg.appendChild(c);});
 };
})();

/* --- auto-landscape --- */
(()=>{
 // phones only: a touch screen whose short side is under 600px
 if(!(matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<600))return;
 const turn=async()=>{
  if(!screen.orientation?.lock)return; // iPhone: the rotate message is shown instead
  try{
   const app=matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches;
   if(!app&&!document.fullscreenElement)await document.documentElement.requestFullscreen();
   await screen.orientation.lock('landscape');
   window.landscapeDismissed=true;document.getElementById('landscapePrompt').classList.remove('visible');
  }catch(e){}
 };
 // browsers only allow this after a tap: try on the first tap and when a module is opened
 addEventListener('click',turn,{once:true,capture:true});
 addEventListener('click',e=>{if(e.target.closest('.module-card,[onclick*="launchEIMLab"],[onclick*="scrollToBasicSimulator"]'))turn();},true);
})();

/* --- script-block-19 --- */
(()=>{
 const $=id=>document.getElementById(id);let hazard=null;
 const fire=(x,delay,size)=>'<i class="flame" style="margin-left:'+x+'px;animation-delay:-'+delay+'s;zoom:'+size+'"></i>';
 function apply(){
  document.querySelectorAll('#sBoard .fx').forEach(e=>e.remove());
  const view=$('sView');view.classList.remove('fx-fire','fx-smoke');
  if(!hazard)return;
  const d=document.querySelectorAll('#sBoard .s-dev[data-type="'+hazard.type+'"]')[hazard.n];if(!d)return;
  const box=document.createElement('div');box.className='fx';box.setAttribute('aria-hidden','true');
  let h=hazard.type==='smoke'?'':fire(-22,.1,1.4)+fire(20,.35,1.3)+fire(0,0,2);
  for(let i=0;i<9;i++)h+='<i class="puff" style="--dx:'+((i%5)*16-32)+'px;animation-delay:'+(i*.4)+'s"></i>';
  box.innerHTML=h;d.appendChild(box);view.classList.add(hazard.type==='smoke'?'fx-smoke':'fx-fire');
 }
 const clear=()=>{hazard=null;apply();};
 $('sAct').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const m=b.textContent.match(/^(Add smoke|Apply heat|Pull call point) #(\d+)/);
  if(m){hazard={type:{'Add smoke':'smoke','Apply heat':'heat','Pull call point':'mcp'}[m[1]],n:m[2]-1};setTimeout(apply,0);}
  else if(b.textContent==='Reset panel')clear();
 },true);
 ['sReset','sSample','sBack'].forEach(id=>$(id).addEventListener('click',clear,true));
 // the board is rebuilt on every change, so put the effect back each time
 new MutationObserver(apply).observe($('sBoard'),{childList:true});
 const open=window.scrollToBasicSimulator;window.scrollToBasicSimulator=function(){hazard=null;open.apply(this,arguments);apply();};
})();

/* --- script-block-20 --- */
(()=>{
 const phone=()=>matchMedia('(orientation:landscape) and (max-height:520px)').matches;
 // show the whole circuit on the board, without shrinking it past reading size
 function fitBoard(){
  const w=document.getElementById('boardWrap');if(!phone()||!w.clientHeight||!components.length)return;
  const x=Math.min(...components.map(c=>c.x))-50,y=Math.min(...components.map(c=>c.y))-30;
  const X=Math.max(...components.map(c=>c.x+c.w))+50,Y=Math.max(...components.map(c=>c.y+c.h))+20;
  window.__userBoardZoom=true;boardZoom=Math.max(.36,Math.min(1,w.clientWidth/(X-x),w.clientHeight/(Y-y)));updateZoom();
  w.scrollLeft=Math.max(0,x*boardZoom);w.scrollTop=Math.max(0,y*boardZoom);
 }
 const launch=window.launchEIMLab;window.launchEIMLab=function(){launch.apply(this,arguments);setTimeout(fitBoard,500);};
 const open=window.scrollToBasicSimulator;window.scrollToBasicSimulator=function(){open.apply(this,arguments);setTimeout(()=>{if(phone())fitLabAll();},250);};
  addEventListener('orientationchange',()=>setTimeout(()=>{if(!document.body.classList.contains('app-hidden'))fitBoard();if(phone())fitLabAll();},600));
})();

/* --- script-block-21 --- */
(()=>{
 const b=document.createElement('button');b.type='button';b.id='eimSamples';b.textContent='▤ Samples';
 b.onclick=()=>toggleSamplesMenu();document.getElementById('menuBar').prepend(b);
})();

/* --- script-block-26 --- */
(()=>{
 const $=id=>document.getElementById(id),v=$('vid');let url='',ask=0;
 const close=()=>{ask++;v.pause();$('vidBox').classList.remove('open');};
 $('vidClose').onclick=close;
 // the videos are stored inside this page, so they also work offline
 const urls={};
 const src=k=>urls[k]||(urls[k]=URL.createObjectURL(new Blob([Uint8Array.from(atob((window.EIM_VIDEO_DATA&&window.EIM_VIDEO_DATA[k])||($('vd-'+k)?$('vd-'+k).textContent:'')),c=>c.charCodeAt(0))],{type:'video/mp4'})));
 function play(k,fallback){$('vidBox').classList.add('open');v.onerror=()=>{v.onerror=null;close();fallback();};v.src=src(k);v.play().catch(()=>{});}
 // players inside "How to use" on the main page
 const names={eim:'EIM wiring simulator',fire:'Fire alarm (FDAS) simulator',cctv:'CCTV simulator'};
 const tuts=document.querySelectorAll('#tutorial .tut');
 [['eim',1],['fire',2],['cctv',2]].forEach(([k,i])=>{
  const h=document.createElement('p');h.textContent='▶ Video: '+names[k];
  const m=document.createElement('video');m.controls=true;m.playsInline=true;m.preload='metadata';m.className='tut-video';m.setAttribute('aria-label',h.textContent);m.src=src(k)+'#t=3';
  tuts[i].append(h,m);
  m.addEventListener('play',()=>document.querySelectorAll('video').forEach(o=>{if(o!==m)o.pause();}));
 });
 // the Tutorial buttons now play a video; the drawn animation is the backup
 [['eimTut',()=>'eim'],['sTut',()=>window.currentLearningKey==='cctv'?'cctv':'fire']].forEach(([id,k])=>{const b=$(id),old=b.onclick;b.onclick=()=>play(k(),old);});
})();

/* --- script-block-27 --- */
(()=>{
 const grid=document.querySelector('#welcomeScreen .module-grid'),cards=[...grid.children];
 const nav=document.createElement('div');nav.id='swipeNav';
 nav.innerHTML='<span id="swipeDots" aria-hidden="true">'+cards.map(()=>'<i></i>').join('')+'</span>';
 grid.after(nav);
 const dots=[...nav.querySelectorAll('i')];let at=0,want=0;
 const mark=()=>{const mid=grid.getBoundingClientRect().left+grid.clientWidth/2;
  const gap=c=>{const r=c.getBoundingClientRect();return Math.abs(r.left+r.width/2-mid)};
  if(!grid.clientWidth)return;
  at=cards.reduce((best,c,i)=>gap(c)<gap(cards[best])?i:best,0);
  cards.forEach((c,i)=>c.classList.toggle('front',i===at));dots.forEach((d,i)=>d.classList.toggle('on',i===at));};
 const go=i=>{want=Math.max(0,Math.min(cards.length-1,i));const c=cards[want];grid.scrollTo({left:c.offsetLeft-grid.offsetLeft-(grid.clientWidth-c.offsetWidth)/2,behavior:'smooth'});};
  grid.addEventListener('scroll',()=>requestAnimationFrame(mark),{passive:true});
 cards.forEach((c,i)=>c.addEventListener('focus',()=>go(i)));
 grid.addEventListener('pointerdown',()=>{want=null;},{passive:true});
 // keep the chosen card centred when the screen turns or goes full screen
 new ResizeObserver(()=>{if(want!==null&&grid.clientWidth)setTimeout(()=>go(want),60);mark();}).observe(grid);mark();
})();

/* --- script-block-28 --- */
(()=>{
 const homeSvg='<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:3px" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5"/></svg>';
 const make=(id,fn)=>{const b=document.createElement('button');b.type='button';b.id=id;b.innerHTML=homeSvg+'Home';b.setAttribute('aria-label','Back to home page');b.title='Home';b.onclick=fn;return b;};
 document.getElementById('menuBar').prepend(make('eimHome',()=>showWelcome()));
 document.getElementById('sTitle').after(make('sHome',()=>{document.getElementById('sBack').click();showWelcome();}));
})();

/* --- script-block-29 --- */
(()=>{
 const $=id=>document.getElementById(id);
 // ask before leaving any simulator
 let target=null,pass=false;
 const close=()=>{$('leaveBox').classList.remove('open');target=null;};
 addEventListener('click',e=>{
  const b=!pass&&e.target.closest('#eimHome,#sHome,#mHome,#sBack,body>header [onclick="showWelcome()"]');if(!b)return;
  e.preventDefault();e.stopPropagation();target=b;$('leaveBox').classList.add('open');$('leaveNo').focus();
 },true);
 $('leaveNo').onclick=close;
 $('leaveYes').onclick=()=>{const b=target;close();if(!b)return;pass=true;try{b.click();}finally{pass=false;}};
 addEventListener('keydown',e=>{if(e.key==='Escape')close();});
})();

/* --- script-block-30 --- */
(()=>{
 const $=id=>document.getElementById(id),SECONDS=15;let timer=null;
 const tips={meter:['Prove the meter on a known live source first.','Turn OFF power before testing continuity.','Black probe goes to the reference point.','OL means an open circuit.','A good grounding path reads below 1 ohm.'],eim:['Choose a wire color, then tap two terminals.','Neutral goes straight to the lamp.','Tap Test to find missing connections.','Tap Samples to see a finished circuit.','Practice safely: de-energize before real work.'],
 fire:['Connect IN to OUT from one device to the next.','Put the end-of-line resistor after the last device.','The buzzer sounds when all connections are correct.','Apply heat or add smoke to test the alarm.','Reset the panel after each alarm test.'],
 cctv:['Cameras connect to PoE ports P1 to P4.','The NVR needs a hard drive to record.','Connect HDMI from the NVR to the monitor.','Tap Live view to watch the cameras.','Try a power outage to test the UPS.']};
 const names={meter:'Loading Multimeter and Grounding Tester',eim:'Loading EIM Installation Simulator',fire:'Loading Fire Alarm (FDAS) Simulator',cctv:'Loading CCTV Simulator'};
 function load(k){
  clearInterval(timer);const start=Date.now();$('loadName').textContent=names[k];$('simLoad').classList.add('open');
  const tick=()=>{const t=(Date.now()-start)/1000,part=Math.min(1,t/SECONDS);
   $('loadFill').style.width=part*100+'%';$('loadPct').textContent=Math.floor(part*100)+'%';
   $('loadTip').textContent='Tip: '+tips[k][Math.min(tips[k].length-1,Math.floor(t/3))];
   if(part>=1){clearInterval(timer);$('simLoad').classList.remove('open');}};
  tick();timer=setInterval(tick,100);
 }
 window.simLoading=load;
 // EIM, FDAS and CCTV start loading only after a mode is chosen (see popup-close.js)
})();

/* --- script-block-31 --- */
document.querySelector('#welcomeScreen .welcome-wrap').append(document.getElementById('menuSeal'));

/* --- script-block-32 --- */
(()=>{
 const $=id=>document.getElementById(id),URL_='https://formsubmit.co/ajax/jcdhouses@gmail.com';
 let where='Main menu',busy=false;
 window.openFeedback=()=>{
  where=$('sysLab').classList.contains('open')?$('sTitle').textContent:!document.body.classList.contains('app-hidden')?'EIM simulator':$('learningScreen').style.display==='block'?'Lesson: '+(window.currentLearningKey||''):'Main menu';
  $('hubToolsClose')?.click();$('fbStatus').textContent='';$('fbBox').classList.add('open');$('fbMsg').focus();
 };
 const close=()=>$('fbBox').classList.remove('open');
 $('fbFab').onclick=openFeedback;$('fbClose').onclick=close;
 // typing here must not trigger simulator keyboard shortcuts
 $('fbBox').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close();});
 const lab=document.createElement('button');lab.type='button';lab.textContent='🐞 Report / Suggest';lab.style.cssText='flex:0 0 auto;margin:4px 8px';lab.onclick=openFeedback;$('sAct').after(lab);
 $('fbSend').onclick=async()=>{
  const msg=$('fbMsg').value.trim(),say=t=>$('fbStatus').textContent=t;
  if(busy)return;if(msg.length<5){say('Please write a short message first.');return;}
  busy=true;$('fbSend').disabled=true;say('Sending…');
  try{
   const r=await fetch(URL_,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({_subject:'EIM Hub '+$('fbType').value,_captcha:'false',_honey:$('fbHoney').value,type:$('fbType').value,message:msg,from:$('fbName').value.trim()||'Anonymous',page:where})});
   const d=await r.json().catch(()=>({}));if(!r.ok||String(d.success)!=='true')throw new Error(d.message||('FormSubmit error '+r.status));
   $('fbMsg').value='';say('Sent. Thank you!');
  }catch(e){
   const why=!navigator.onLine?'You are offline.':e instanceof TypeError?'Could not reach FormSubmit. It may be blocked or down.':e.message;
   say('Not sent. '+why+' Your message is still here. ');
   const a=document.createElement('a');a.textContent='Send by email instead';a.style.color='inherit';
   a.href='mailto:'+URL_.split('/').pop()+'?subject='+encodeURIComponent('EIM Hub '+$('fbType').value)+'&body='+encodeURIComponent(msg+'\n\nFrom: '+($('fbName').value.trim()||'Anonymous')+'\nPage: '+where);
   $('fbStatus').append(a);
  }
  busy=false;$('fbSend').disabled=false;
 };
})();

/* Keep Samples and Free wiring mode out of the main board bar */
(()=>{
 const $=id=>document.getElementById(id);let kind='eim';
 window.chooseMode=()=>{/* Disabled auto popup so the simulator area stays uncluttered */};
 const done=()=>$('modeBox')?.classList.remove('open');
 if($('modePractice'))$('modePractice').onclick=()=>{done();if(kind==='eim'){addDefaults();render();}};
 if($('modeFree'))$('modeFree').onclick=e=>{
  e.stopPropagation();done();
  if(kind==='eim'){
   addDefaults();components=[];wires=[];idCounter=1;selected=null;render();
   window.__userBoardZoom=true;boardZoom=.6;updateZoom();$('boardWrap').scrollLeft=$('boardWrap').scrollTop=0;
  }else{
   labFree();
  }
 };
})();

/* --- script-block-34 --- */
(()=>{
 const $=id=>document.getElementById(id),lab=$('sysLab');
 const el=(tag,id,parent=lab)=>{const e=document.createElement(tag);e.id=id;if(tag==='button')e.type='button';parent.append(e);return e;};
 const find=text=>[...lab.querySelectorAll('button')].find(b=>b.textContent.includes(text));
 const remove=find('Remove component'),report=find('Report / Suggest');
 const bar=el('div','labBar'),zoom=el('div','labZoom'),toolsBtn=el('button','labToolsBtn'),tools=el('div','labTools'),toast=el('div','labToast');
 const monBtn=el('button','labMonBtn',bar),mon=$('sMon'),wire=$('sWire');
 bar.prepend($('sHome'),$('sTut'),$('sTest'));bar.append($('sLive'));
 wire.classList.remove('row');
 zoom.append($('sZi'),el('button','sFit',zoom),$('sZo'));$('sZi').textContent='+';$('sZo').textContent='−';$('sFit').textContent='Fit';$('sFit').onclick=()=>fitLabAll();
 toolsBtn.textContent='☷ TOOLS';
 const pal=$('sPal');pal.classList.remove('row');
 const acts=document.createElement('div');acts.className='group';acts.append($('sSample'),remove,$('sDel'),$('sReset'),$('sExp'),$('sImp'),$('sView2'),report,$('sBack'));
 tools.append('ADD COMPONENTS',pal,'BOARD ACTIONS',acts);
 const show=(p)=>{[tools,mon].forEach(x=>x.classList.toggle('open',x===p&&!x.classList.contains('open')));toast.style.display='none';};
 toolsBtn.onclick=()=>show(tools);monBtn.onclick=()=>show(mon);
 $('sTest').addEventListener('click',()=>mon.classList.contains('open')||show(mon));
 remove.addEventListener('click',()=>tools.classList.remove('open'));
 $('sView').addEventListener('pointerdown',()=>{tools.classList.remove('open');mon.classList.remove('open');});
 // short messages stay visible while the monitor is closed
 let timer;new MutationObserver(()=>{if(mon.classList.contains('open'))return;toast.textContent=$('sOut').textContent;toast.style.display='block';clearTimeout(timer);timer=setTimeout(()=>toast.style.display='none',3500);}).observe($('sOut'),{childList:true,characterData:true,subtree:true});
 const open=window.scrollToBasicSimulator;window.scrollToBasicSimulator=function(){
  tools.classList.remove('open');mon.classList.remove('open');open.apply(this,arguments);
  const fire=window.currentLearningKey!=='cctv';monBtn.textContent=fire?'🚨 Alarm panel':'📋 Monitor';
  setTimeout(()=>fitLabAll(),300);
 };
})();
