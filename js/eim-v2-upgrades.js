/* --- eim-v2-script --- */
(() => {
  'use strict';

  const DEFAULT_WATTS = {
    lamp: 60,
    co: 300,
    spo: 1500,
    gfci: 400,
    buzzer: 25
  };

  const BREAKER_AMPS = {
    main: 60,
    b40: 40,
    b30: 30,
    b20: 20,
    b20b: 20,
    b15: 15
  };

  const V2_STATE = {
    history: [],
    future: [],
    maxHistory: 50,
    restoring: false,
    renderQueued: false,
    probeMode: false,
    probeFirst: null,
    activeFault: null,
    theme: 'dark',
    wideDesktop: window.innerWidth >= 900,
    batteryPct: 100,
    camRes: '4MP',
    lastSavedHash: ''
  };

  function toast(msg, ms = 2200) {
    let el = document.getElementById('v2Toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v2Toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), ms);
  }

  function snapshot() {
    return JSON.stringify({
      components: typeof components !== 'undefined' ? components : [],
      wires: typeof wires !== 'undefined' ? wires : [],
      idCounter: typeof idCounter !== 'undefined' ? idCounter : 1,
      wireGroupCounter: typeof wireGroupCounter !== 'undefined' ? wireGroupCounter : 1
    });
  }

  function pushHistory() {
    if (V2_STATE.restoring) return;
    const h = snapshot();
    if (h === V2_STATE.lastSavedHash) return;
    if (V2_STATE.lastSavedHash) {
      V2_STATE.history.push(V2_STATE.lastSavedHash);
      if (V2_STATE.history.length > V2_STATE.maxHistory) V2_STATE.history.shift();
      V2_STATE.future = [];
    }
    V2_STATE.lastSavedHash = h;
    syncHistoryButtons();
  }

  function applySnapshot(str) {
    try {
      const data = JSON.parse(str);
      V2_STATE.restoring = true;
      components = data.components || [];
      wires = data.wires || [];
      idCounter = data.idCounter || idCounter;
      wireGroupCounter = data.wireGroupCounter || wireGroupCounter;
      selected = null;
      selectedWireIndex = null;
      if (selectedWireIndices && selectedWireIndices.clear) selectedWireIndices.clear();
      wireStart = null;
      V2_STATE.lastSavedHash = str;
      origRender();
    } catch (e) {
      console.warn('Snapshot restore failed:', e);
    } finally {
      V2_STATE.restoring = false;
      syncHistoryButtons();
    }
  }

  function undo() {
    if (!V2_STATE.history.length) { toast('Nothing to undo'); return; }
    V2_STATE.future.push(snapshot());
    const prev = V2_STATE.history.pop();
    applySnapshot(prev);
    toast('Undid last action');
  }

  function redo() {
    if (!V2_STATE.future.length) { toast('Nothing to redo'); return; }
    V2_STATE.history.push(snapshot());
    const next = V2_STATE.future.pop();
    applySnapshot(next);
    toast('Redid action');
  }

  function syncHistoryButtons() {
    const u = document.getElementById('v2UndoBtn');
    const r = document.getElementById('v2RedoBtn');
    if (u) {
      u.disabled = !V2_STATE.history.length;
      u.innerHTML = '↩ Undo' + (V2_STATE.history.length ? `<span class="v2-badge">${V2_STATE.history.length}</span>` : '');
    }
    if (r) {
      r.disabled = !V2_STATE.future.length;
      r.innerHTML = '↪ Redo' + (V2_STATE.future.length ? `<span class="v2-badge">${V2_STATE.future.length}</span>` : '');
    }
  }

  /* ---------- 1. Register 4 New EIM Components ---------- */
  if (typeof definitions !== 'undefined') {
    definitions.gfci = { name: 'GFCI / RCD Outlet', w: 120, h: 105, pins: ['L', 'N', 'G'] };
    definitions.dimmer = { name: 'Dimmer Switch', w: 108, h: 92, pins: ['L', 'LOAD'] };
    definitions.switch4 = { name: '4-Way Switch', w: 118, h: 104, pins: ['1', '2', '3', '4'] };
    definitions.buzzer = { name: 'Bell / Buzzer', w: 94, h: 86, pins: ['L', 'N'] };
  }

  // Add palette buttons
  const palette = document.querySelector('#componentsFold .palette');
  if (palette && !palette.querySelector('[data-v2-added]')) {
    const extras = [
      ['gfci', '🛡', 'GFCI / RCD'],
      ['dimmer', '◐', 'Dimmer'],
      ['switch4', '⤨', '4-Way Switch'],
      ['buzzer', '🔔', 'Bell / Buzzer']
    ];
    extras.forEach(([type, ico, lbl]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.v2Added = '1';
      b.setAttribute('aria-label', 'Add ' + lbl);
      b.innerHTML = `<strong>${ico}</strong>${lbl}`;
      b.onclick = () => { addComponent(type); toast(lbl + ' added'); };
      palette.appendChild(b);
    });
  }

  // Extend pinPositions
  const origPinPositions = window.pinPositions;
  if (typeof origPinPositions === 'function') {
    window.pinPositions = function (c) {
      const x = c.x, y = c.y, w = c.w, h = c.h;
      if (c.type === 'gfci') return [{ x, y: y + 30 }, { x, y: y + 60 }, { x, y: y + 86 }];
      if (c.type === 'dimmer') return [{ x, y: y + 46 }, { x: x + w, y: y + 46 }];
      if (c.type === 'switch4') return [{ x, y: y + 30 }, { x, y: y + 74 }, { x: x + w, y: y + 30 }, { x: x + w, y: y + 74 }];
      if (c.type === 'buzzer') return [{ x, y: y + 43 }, { x: x + w, y: y + 43 }];
      return origPinPositions(c);
    };
  }

  // Extend terminalRole
  const origTerminalRole = window.terminalRole;
  if (typeof origTerminalRole === 'function') {
    window.terminalRole = function (c, i) {
      if (c.type === 'gfci') return i === 0 ? 'L' : i === 1 ? 'N' : 'G';
      if (c.type === 'dimmer') return 'L';
      if (c.type === 'switch4') return 'L';
      if (c.type === 'buzzer') return i === 0 ? 'L' : 'N';
      return origTerminalRole(c, i);
    };
  }

  // Extend schematicSymbol
  const origSchematicSymbol = window.schematicSymbol;
  if (typeof origSchematicSymbol === 'function') {
    window.schematicSymbol = function (c) {
      if (c.type === 'gfci') {
        return `<svg class="pec-symbol" viewBox="0 0 120 105"><circle cx="60" cy="48" r="26"/><line x1="34" y1="38" x2="86" y2="38"/><line x1="34" y1="58" x2="86" y2="58"/><text x="60" y="92">GFCI</text></svg>`;
      }
      if (c.type === 'dimmer') {
        return `<svg class="pec-symbol" viewBox="0 0 108 92"><circle cx="54" cy="46" r="22"/><line x1="30" y1="68" x2="78" y2="24"/><polyline points="68,24 78,24 78,34"/><text x="54" y="84">DIM</text></svg>`;
      }
      if (c.type === 'switch4') {
        return `<svg class="pec-symbol" viewBox="0 0 118 104"><rect x="20" y="16" width="78" height="72" rx="6"/>${c.on ? '<line x1="20" y1="30" x2="98" y2="30"/><line x1="20" y1="74" x2="98" y2="74"/>' : '<line x1="20" y1="30" x2="98" y2="74"/><line x1="20" y1="74" x2="98" y2="30"/>'}<text x="59" y="56">S4</text></svg>`;
      }
      if (c.type === 'buzzer') {
        return `<svg class="pec-symbol" viewBox="0 0 94 86"><path d="M22,52 A25,25 0 0,1 72,52 Z"/><circle cx="47" cy="58" r="6"/><text x="47" y="79">BZ</text></svg>`;
      }
      return origSchematicSymbol(c);
    };
  }

  // Extend realistic body()
  const origBody = window.body;
  if (typeof origBody === 'function') {
    window.body = function (c) {
      if (mode !== 'schematic') {
        if (c.type === 'gfci') {
          const trip = !!c.tripped;
          return `<div class="gfci-face ${trip ? 'tripped' : ''}"><span>GFCI / RCD</span><div class="gfci-btns"><span class="t" data-gfci-test="${c.id}">T</span><span class="r" data-gfci-reset="${c.id}">R</span></div><small>${trip ? 'TRIPPED' : 'READY · ' + (c.watts ?? DEFAULT_WATTS.gfci) + 'W'}</small></div>`;
        }
        if (c.type === 'dimmer') {
          const lvl = c.dim ?? 75;
          return `<div class="dimmer-face"><span>DIMMER ${lvl}%</span><input type="range" min="0" max="100" value="${lvl}" data-dimmer="${c.id}" aria-label="Dimmer level"><small>${c.on ? 'ON' : 'OFF'}</small></div>`;
        }
        if (c.type === 'switch4') {
          return `<div class="real-switch"><div class="real-switch-plate"><span class="real-switch-label top">${c.on ? '||' : 'X'}</span><button type="button" class="real-switch-button device-toggle ${c.on ? 'on' : 'off'}" data-device="${c.id}">${c.on ? '||' : '✕'}</button><span class="real-switch-label bottom">4-WAY</span></div></div>`;
        }
        if (c.type === 'buzzer') {
          const ring = isNodeEnergized(c.id, 0) && isNodeNeutral(c.id, 1);
          return `<div class="buzzer-face ${ring ? 'ringing' : ''}"><span style="font-size:24px">🔔</span><small>${ring ? 'RINGING' : 'BUZZER'}</small></div>`;
        }
      }
      return origBody(c);
    };
  }

  // Handle dimmer slider and GFCI test/reset clicks on board
  board.addEventListener('input', (e) => {
    const dim = e.target.closest('[data-dimmer]');
    if (!dim) return;
    const c = components.find(x => x.id === dim.dataset.dimmer);
    if (c) {
      c.dim = Number(dim.value);
      c.on = c.dim > 0;
      const lbl = dim.parentElement?.querySelector('span');
      if (lbl) lbl.textContent = `DIMMER ${c.dim}%`;
    }
  });
  board.addEventListener('click', (e) => {
    const t = e.target.closest('[data-gfci-test]');
    if (t) {
      e.stopPropagation();
      const c = components.find(x => x.id === t.dataset.gfciTest);
      if (c) { c.tripped = true; toast('GFCI tripped (simulated ground fault)'); scheduleRender(); }
      return;
    }
    const r = e.target.closest('[data-gfci-reset]');
    if (r) {
      e.stopPropagation();
      const c = components.find(x => x.id === r.dataset.gfciReset);
      if (c) { c.tripped = false; toast('GFCI reset'); scheduleRender(); }
    }
  });

  /* ---------- 2. Electrical Graph Helper for Live Probe & Loads ---------- */
  function getAdj(closedOnly = true) {
    try {
      if (typeof graph === 'function') return graph({ closedOnly });
    } catch (e) {}
    const adj = {};
    const add = (a, b) => { (adj[a] ??= []).push(b); (adj[b] ??= []).push(a); };
    wires.forEach(w => add(w.a + ':' + w.ap, w.b + ':' + w.bp));
    return adj;
  }

  function reachable(adj, start) {
    const seen = new Set([start]);
    const q = [start];
    while (q.length) {
      const u = q.shift();
      for (const v of (adj[u] || [])) {
        if (!seen.has(v)) { seen.add(v); q.push(v); }
      }
    }
    return seen;
  }

  function sourceSets() {
    const adj = getAdj(true);
    const live = new Set(), neutral = new Set(), earth = new Set();
    components.filter(c => c.type === 'source').forEach(s => {
      reachable(adj, s.id + ':0').forEach(n => live.add(n));
      reachable(adj, s.id + ':1').forEach(n => neutral.add(n));
    });
    components.filter(c => c.type === 'ground').forEach(g => {
      reachable(adj, g.id + ':0').forEach(n => earth.add(n));
    });
    return { adj, live, neutral, earth };
  }

  function isNodeEnergized(id, pin) {
    return sourceSets().live.has(id + ':' + pin);
  }
  function isNodeNeutral(id, pin) {
    return sourceSets().neutral.has(id + ':' + pin);
  }

  /* ---------- 3. Load Calculation & Branch Breaker Monitor ---------- */
  function computeLoads() {
    const panel = components.find(c => c.type === 'panel');
    const summary = { totalWatts: 0, totalAmps: 0, branches: {} };
    if (!panel || typeof breakerInfo === 'undefined') return summary;

    const adj = getAdj(true);
    const loadComps = components.filter(c => DEFAULT_WATTS[c.type] != null);

    Object.entries(breakerInfo).forEach(([key, info]) => {
      const rating = BREAKER_AMPS[key] || 20;
      const isOn = !!(panel.branches && panel.branches[key]);
      const brReach = reachable(adj, panel.id + ':' + info.livePin);
      let watts = 0;
      let count = 0;
      loadComps.forEach(lc => {
        if (brReach.has(lc.id + ':0') && lc.on !== false && !lc.tripped) {
          watts += Number(lc.watts ?? DEFAULT_WATTS[lc.type] ?? 0);
          count++;
        }
      });
      const amps = +(watts / 230).toFixed(2);
      const pct = Math.min(140, Math.round((amps / rating) * 100));
      summary.branches[key] = { label: info.label, rating, isOn, watts, amps, pct, count, overloaded: isOn && amps > rating };
      if (isOn) summary.totalWatts += watts;
    });
    summary.totalAmps = +(summary.totalWatts / 230).toFixed(2);
    return summary;
  }

  function updateLoadCard() {
    const mon = document.getElementById('testMonitorPanel');
    if (!mon) return;
    let card = document.getElementById('v2LoadCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'v2LoadCard';
      card.className = 'monitor-card';
      const firstCard = mon.querySelector('.monitor-card');
      if (firstCard) mon.insertBefore(card, firstCard);
      else mon.appendChild(card);
    }
    const s = computeLoads();
    const panel = components.find(c => c.type === 'panel');
    const rows = Object.entries(s.branches).map(([k, b]) => {
      const cls = b.overloaded ? 'bad' : b.pct >= 80 ? 'warn' : '';
      return `<div class="v2-load-row"><span><b>${b.label} (${k.toUpperCase()})</b><span>${b.amps} A / ${b.rating} A ${b.isOn ? '' : '(OFF)'}</span></span><div class="v2-bar"><i class="${cls}" style="width:${Math.min(100, b.pct)}%"></i></div></div>`;
    }).join('');
    card.innerHTML = `<strong>Live Load &amp; Breaker Monitor</strong>
      <p>Total active load: <b>${s.totalWatts} W</b> (${s.totalAmps} A @ 230V)</p>
      ${panel ? rows : '<p class="small">Add a Panel Board to monitor branch loads.</p>'}
      ${Object.values(s.branches).some(b => b.overloaded) ? '<p style="color:#ff8f8f;font-weight:bold">⚠ Overload detected! Auto-trip available in Run Test.</p>' : ''}`;
  }

  // Auto-trip overloaded breakers during runTest
  const origRunTest = window.runTest;
  if (typeof origRunTest === 'function') {
    window.runTest = function () {
      const panel = components.find(c => c.type === 'panel');
      if (panel) {
        const s = computeLoads();
        Object.entries(s.branches).forEach(([k, b]) => {
          if (b.overloaded && panel.branches && panel.branches[k]) {
            panel.branches[k] = false;
            toast(`Breaker ${b.label} TRIPPED (overload: ${b.amps}A > ${b.rating}A)!`, 3600);
            if (typeof log === 'function') log(`AUTO-TRIP: ${b.label} breaker (${k}) tripped at ${b.amps}A.`);
          }
        });
      }
      const res = origRunTest.apply(this, arguments);
      updateLoadCard();
      checkFaultSolved();
      return res;
    };
  }

  /* ---------- 4. RequestAnimationFrame Render Batching + Pin Validation ---------- */
  const origRender = window.render;
  function decorateAfterRender() {
    // Compatible/incompatible pin highlights while wiring
    if (wireColor && wireStart) {
      const sc = components.find(x => x.id === wireStart.id);
      const startRole = sc && typeof terminalRole === 'function' ? terminalRole(sc, wireStart.pin) : null;
      document.querySelectorAll('.pin').forEach(p => {
        const cid = p.dataset.id;
        const pid = Number(p.dataset.pin);
        if (!cid || Number.isNaN(pid)) return;
        if (cid === wireStart.id && pid === wireStart.pin) return;
        const c = components.find(x => x.id === cid);
        const role = c && typeof terminalRole === 'function' ? terminalRole(c, pid) : null;
        const compat = (!role || !startRole) || (role === wireColor);
        p.classList.toggle('v2-pin-compat', !!compat);
        p.classList.toggle('v2-pin-incompat', !compat);
      });
    } else if (V2_STATE.probeMode && V2_STATE.probeFirst) {
      document.querySelectorAll('.pin').forEach(p => {
        const isP = p.dataset.id === V2_STATE.probeFirst.id && Number(p.dataset.pin) === V2_STATE.probeFirst.pin;
        p.classList.toggle('v2-pin-probe', isP);
      });
    }

    // Wire hover tooltips
    const hits = svg.querySelectorAll('.wire-hit');
    hits.forEach((h, i) => {
      const w = wires[i];
      if (!w || h.dataset.v2Tip) return;
      h.dataset.v2Tip = '1';
      h.addEventListener('pointerenter', (e) => showWireTip(e, w, i));
      h.addEventListener('pointermove', (e) => moveWireTip(e));
      h.addEventListener('pointerleave', hideWireTip);
    });

    updateInspector();
    updateLoadCard();
    pushHistory();
  }

  function scheduleRender() {
    if (V2_STATE.renderQueued) return;
    V2_STATE.renderQueued = true;
    requestAnimationFrame(() => {
      V2_STATE.renderQueued = false;
      origRender();
      decorateAfterRender();
    });
  }

  if (typeof origRender === 'function') {
    window.render = function () {
      origRender();
      decorateAfterRender();
    };
  }

  function showWireTip(e, w, i) {
    let tip = document.getElementById('v2WireTip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'v2WireTip';
      document.body.appendChild(tip);
    }
    const roleName = w.color === 'L' ? 'Line (Hot)' : w.color === 'N' ? 'Neutral' : 'Ground (Earth)';
    const ca = components.find(c => c.id === w.a);
    const cb = components.find(c => c.id === w.b);
    const la = ca ? `${ca.type.toUpperCase()}[${definitions[ca.type]?.pins[w.ap] || w.ap}]` : w.a;
    const lb = cb ? `${cb.type.toUpperCase()}[${definitions[cb.type]?.pins[w.bp] || w.bp}]` : w.b;
    tip.textContent = `Wire #${i + 1} · ${roleName} · ${la} ↔ ${lb}`;
    tip.style.display = 'block';
    moveWireTip(e);
  }
  function moveWireTip(e) {
    const tip = document.getElementById('v2WireTip');
    if (!tip || tip.style.display === 'none') return;
    tip.style.left = Math.min(window.innerWidth - 260, e.clientX + 12) + 'px';
    tip.style.top = Math.max(8, e.clientY - 30) + 'px';
  }
  function hideWireTip() {
    const tip = document.getElementById('v2WireTip');
    if (tip) tip.style.display = 'none';
  }

  /* ---------- 5. Floating Inspector Chip ---------- */
  const inspector = document.createElement('div');
  inspector.id = 'v2Inspector';
  inspector.setAttribute('role', 'toolbar');
  inspector.setAttribute('aria-label', 'Selection inspector');
  document.body.appendChild(inspector);

  function updateInspector() {
    if (!document.body.classList.contains('app-hidden') && selectedWireIndex != null && wires[selectedWireIndex]) {
      const w = wires[selectedWireIndex];
      inspector.innerHTML = `
        <span class="v2-insp-title">Wire #${selectedWireIndex + 1} (${w.color})</span>
        <button type="button" class="v2-clr-dot L" title="Set Line (Red)" data-wclr="L"></button>
        <button type="button" class="v2-clr-dot N" title="Set Neutral (Blue)" data-wclr="N"></button>
        <button type="button" class="v2-clr-dot G" title="Set Ground (Green)" data-wclr="G"></button>
        <button type="button" data-v2-act="reset-wire">Reset Route</button>
        <button type="button" class="danger" data-v2-act="del-wire">Delete</button>`;
      inspector.classList.add('open');
      return;
    }
    if (!document.body.classList.contains('app-hidden') && selected) {
      const c = components.find(x => x.id === selected);
      if (c) {
        const hasWatts = DEFAULT_WATTS[c.type] != null;
        const canToggle = ['switch1', 'switch3', 'switch4', 'dimmer'].includes(c.type);
        inspector.innerHTML = `
          <span class="v2-insp-title">${definitions[c.type]?.name || c.type} (${c.id})</span>
          <button type="button" data-v2-act="rotate" title="Rotate 90° (R)">↻ 90°</button>
          ${canToggle ? `<button type="button" data-v2-act="toggle">${c.on ? 'Turn OFF' : 'Turn ON'}</button>` : ''}
          ${hasWatts ? `<label style="display:flex;align-items:center;gap:4px">Load (W): <input type="number" min="0" max="10000" step="10" value="${c.watts ?? DEFAULT_WATTS[c.type]}" data-v2-watts="1"></label>` : ''}
          <button type="button" class="danger" data-v2-act="del-comp" title="Delete (Del)">Delete</button>`;
        inspector.classList.add('open');
        return;
      }
    }
    inspector.classList.remove('open');
  }

  inspector.addEventListener('click', (e) => {
    const clr = e.target.closest('[data-wclr]');
    if (clr && selectedWireIndex != null && wires[selectedWireIndex]) {
      wires[selectedWireIndex].color = clr.dataset.wclr;
      toast('Wire changed to ' + clr.dataset.wclr);
      render();
      return;
    }
    const act = e.target.closest('[data-v2-act]')?.dataset.v2Act;
    if (!act) return;
    if (act === 'rotate') rotateSelected();
    else if (act === 'toggle') {
      const c = components.find(x => x.id === selected);
      if (c) { c.on = !c.on; render(); }
    } else if (act === 'del-comp') deleteSelected();
    else if (act === 'del-wire') deleteSelectedWire();
    else if (act === 'reset-wire' && typeof resetSelectedWire === 'function') resetSelectedWire();
  });

  inspector.addEventListener('change', (e) => {
    if (e.target.dataset.v2Watts && selected) {
      const c = components.find(x => x.id === selected);
      if (c) {
        c.watts = Math.max(0, Number(e.target.value) || 0);
        updateLoadCard();
        toast(`${c.id} load set to ${c.watts} W`);
      }
    }
  });

  function rotateSelected() {
    const c = components.find(x => x.id === selected);
    if (!c) return;
    c.rotation = ((c.rotation || 0) + 90) % 360;
    render();
    toast(`${definitions[c.type]?.name || c.type} rotated to ${c.rotation}°`);
  }

  /* ---------- 6. Built-in Quick Probe Mode (V / Ω / Continuity Beep) ---------- */
  const probeBox = document.createElement('div');
  probeBox.id = 'v2ProbeBox';
  probeBox.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <b>QUICK METER PROBE</b>
      <button type="button" id="v2ProbeClose" style="min-height:22px;padding:1px 7px;font-size:10px">✕</button>
    </div>
    <div class="v2-lcd" id="v2ProbeLcd">---</div>
    <div class="v2-probe-meta" id="v2ProbeMeta">Tap any two terminals on the board to measure AC voltage, continuity, and resistance.</div>`;
  document.body.appendChild(probeBox);
  probeBox.querySelector('#v2ProbeClose').onclick = () => toggleProbeMode(false);

  function playBeep(freq = 2200, dur = 0.14) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = freq; g.gain.value = 0.08;
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    } catch (e) {}
  }

  function toggleProbeMode(force) {
    V2_STATE.probeMode = typeof force === 'boolean' ? force : !V2_STATE.probeMode;
    V2_STATE.probeFirst = null;
    probeBox.classList.toggle('open', V2_STATE.probeMode);
    const btn = document.getElementById('v2ProbeBtn');
    if (btn) btn.classList.toggle('active', V2_STATE.probeMode);
    if (V2_STATE.probeMode) {
      document.getElementById('v2ProbeLcd').textContent = '0.0 V';
      document.getElementById('v2ProbeMeta').textContent = 'Probe 1: tap first terminal.';
      toast('Probe Mode ON — tap two pins to measure');
    }
    render();
  }

  const origPinClick = window.pinClick;
  if (typeof origPinClick === 'function') {
    window.pinClick = function (id, i) {
      if (V2_STATE.probeMode) {
        if (!V2_STATE.probeFirst) {
          V2_STATE.probeFirst = { id, pin: i };
          document.getElementById('v2ProbeMeta').textContent = `Probe 1: ${id}:${i} — tap second terminal.`;
          render();
          return;
        }
        const a = V2_STATE.probeFirst.id + ':' + V2_STATE.probeFirst.pin;
        const b = id + ':' + i;
        V2_STATE.probeFirst = null;
        const { adj, live, neutral, earth } = sourceSets();
        const connected = reachable(adj, a).has(b);
        const isVoltage = (live.has(a) && (neutral.has(b) || earth.has(b))) ||
                          (live.has(b) && (neutral.has(a) || earth.has(a)));
        const lcd = document.getElementById('v2ProbeLcd');
        const meta = document.getElementById('v2ProbeMeta');
        if (isVoltage) {
          lcd.textContent = '230.0 V AC';
          meta.textContent = `${a} ↔ ${b}: Live potential detected.`;
          playBeep(880, 0.08);
        } else if (connected) {
          lcd.textContent = '0.2 Ω · BEEP';
          meta.textContent = `${a} ↔ ${b}: Continuous path (0 V potential difference).`;
          playBeep(2400, 0.22);
        } else {
          lcd.textContent = 'OL · 0.0 V';
          meta.textContent = `${a} ↔ ${b}: Open circuit (no continuity).`;
        }
        render();
        return;
      }
      return origPinClick.apply(this, arguments);
    };
  }

  /* ---------- 7. Fault Injection / Troubleshooting Mode ---------- */
  const faultBanner = document.createElement('div');
  faultBanner.id = 'v2FaultBanner';
  const centerSec = document.querySelector('main > .center');
  if (centerSec) centerSec.insertBefore(faultBanner, centerSec.firstChild);

  function injectFault() {
    if (wires.length < 2) {
      toast('Load a sample circuit first (or wire a circuit), then inject a fault!', 3000);
      return;
    }
    const candidates = [
      () => {
        const idx = wires.findIndex(w => w.color === 'N');
        if (idx < 0) return null;
        const removed = wires.splice(idx, 1)[0];
        return { desc: 'Open Neutral conductor removed from the circuit.', hint: 'Check blue (Neutral) wires between supply, panel, and loads.', removed };
      },
      () => {
        const idx = wires.findIndex(w => w.color === 'G');
        if (idx < 0) return null;
        const removed = wires.splice(idx, 1)[0];
        return { desc: 'Missing Equipment Grounding conductor.', hint: 'Inspect green (Ground) connections to panelboard and outlets.', removed };
      },
      () => {
        const idx = wires.findIndex(w => w.color === 'L');
        if (idx < 0) return null;
        const removed = wires.splice(idx, 1)[0];
        return { desc: 'Open Line (Hot) feed conductor.', hint: 'Use Probe Mode or trace red (Line) wires from the breaker to the device.', removed };
      },
      () => {
        const panel = components.find(c => c.type === 'panel');
        if (!panel || !panel.branches) return null;
        const k = Object.keys(panel.branches).find(x => panel.branches[x]);
        if (!k) return null;
        panel.branches[k] = false;
        return { desc: `Branch breaker ${k.toUpperCase()} tripped unexpectedly.`, hint: 'Inspect the Panel Board breakers and switch it back ON after checking load.', breaker: k };
      }
    ];
    let injected = null;
    const shuffled = candidates.sort(() => Math.random() - 0.5);
    for (const fn of shuffled) {
      injected = fn();
      if (injected) break;
    }
    if (!injected) { toast('Could not inject fault on this layout.'); return; }
    V2_STATE.activeFault = injected;
    faultBanner.innerHTML = `
      <span><b>TROUBLESHOOTING CHALLENGE:</b> Find &amp; fix the injected fault, then press <b>Run Test</b>.</span>
      <span style="display:flex;gap:6px">
        <button type="button" id="v2FaultHint">💡 Hint</button>
        <button type="button" id="v2FaultReveal">Reveal</button>
        <button type="button" id="v2FaultClear">Exit</button>
      </span>`;
    faultBanner.classList.add('open');
    faultBanner.querySelector('#v2FaultHint').onclick = () => toast('Hint: ' + injected.hint, 4200);
    faultBanner.querySelector('#v2FaultReveal').onclick = () => toast('Fault was: ' + injected.desc, 4200);
    faultBanner.querySelector('#v2FaultClear').onclick = () => { V2_STATE.activeFault = null; faultBanner.classList.remove('open'); };
    render();
    toast('Fault injected! Diagnose and fix it.');
  }

  function checkFaultSolved() {
    if (!V2_STATE.activeFault) return;
    const status = document.getElementById('testStatus');
    if (status && status.classList.contains('pass')) {
      toast('🎉 Challenge Solved! You fixed the fault!', 3800);
      V2_STATE.activeFault = null;
      faultBanner.classList.remove('open');
    }
  }

  /* ---------- 8. Modals: Guided Labs, BOM, Certificate, Shortcuts ---------- */
  const modal = document.createElement('div');
  modal.id = 'v2Modal';
  modal.innerHTML = `<div id="v2ModalCard" role="dialog" aria-modal="true"></div>`;
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });
  document.body.appendChild(modal);

  function openModal(html) {
    const card = document.getElementById('v2ModalCard');
    card.innerHTML = html + `<div class="v2-no-print" style="margin-top:14px;text-align:right"><button type="button" onclick="document.getElementById('v2Modal').classList.remove('open')">Close</button></div>`;
    modal.classList.add('open');
  }

  const GUIDED_LABS = [
    {
      id: 'lab1',
      title: 'Lab 1: Single Lamp with 1-Gang Switch',
      desc: 'Place AC Supply, Panel Board, 1-Gang Switch, and Lamp with Line & Neutral wired.',
      check: () => {
        const has = t => components.some(c => c.type === t);
        return has('source') && has('panel') && has('switch1') && has('lamp') && wires.length >= 4;
      }
    },
    {
      id: 'lab2',
      title: 'Lab 2: Grounded Convenience Outlet',
      desc: 'Include a Convenience Outlet or GFCI connected to Line, Neutral, and Ground.',
      check: () => {
        const o = components.find(c => c.type === 'co' || c.type === 'gfci');
        if (!o) return false;
        const wc = new Set(wires.filter(w => w.a === o.id || w.b === o.id).map(w => w.color));
        return wc.has('L') && wc.has('N') && wc.has('G');
      }
    },
    {
      id: 'lab3',
      title: 'Lab 3: 3-Way Staircase Lighting',
      desc: 'Use at least two 3-Way switches controlling a lamp.',
      check: () => components.filter(c => c.type === 'switch3').length >= 2 && components.some(c => c.type === 'lamp')
    },
    {
      id: 'lab4',
      title: 'Lab 4: Earth Grounding System',
      desc: 'Connect a Grounding Rod/System (⏚) to the Panel Board with a green conductor.',
      check: () => {
        const g = components.find(c => c.type === 'ground');
        return !!g && wires.some(w => w.color === 'G' && (w.a === g.id || w.b === g.id));
      }
    },
    {
      id: 'lab5',
      title: 'Lab 5: Pass Full Circuit Test',
      desc: 'Run Test with zero wiring faults detected.',
      check: () => {
        const st = document.getElementById('testStatus');
        return st && st.classList.contains('pass');
      }
    }
  ];

  function openLabsModal() {
    let passed = 0;
    const items = GUIDED_LABS.map(l => {
      const ok = !!l.check();
      if (ok) passed++;
      return `<div class="v2-lab-item ${ok ? 'done' : ''}"><div><b>${ok ? '✅' : '⬜'} ${l.title}</b><div class="small">${l.desc}</div></div><span style="font-weight:bold;color:${ok ? '#22c98b' : '#9bb7ca'}">${ok ? 'DONE' : 'TODO'}</span></div>`;
    }).join('');
    const pct = Math.round((passed / GUIDED_LABS.length) * 100);
    openModal(`
      <h2>Guided EIM Lab Challenges</h2>
      <p class="small">Progress: <b>${passed}/${GUIDED_LABS.length}</b> (${pct}%)</p>
      <div class="v2-bar" style="margin-bottom:12px"><i style="width:${pct}%"></i></div>
      ${items}
      <div class="v2-no-print" style="margin-top:10px">
        <button type="button" class="success" id="v2OpenCertBtn">🏆 View Completion Certificate</button>
      </div>`);
    document.getElementById('v2OpenCertBtn').onclick = () => openCertificate(passed, GUIDED_LABS.length);
  }

  function openCertificate(passed, total) {
    const pct = Math.round((passed / total) * 100);
    openModal(`
      <div class="v2-cert">
        <div style="font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#476278">Philippine EIM Virtual Installation Lab</div>
        <h3>Certificate of Lab Progress</h3>
        <p style="font-size:13px">Completed <b>${passed} of ${total}</b> practical EIM installation exercises (<b>${pct}%</b>)</p>
        <p style="font-size:12px;color:#476278">Components on board: ${components.length} · Conductors wired: ${wires.length}</p>
        <p style="font-size:11px;margin-top:14px">Issued: ${new Date().toLocaleDateString()} · ${new Date().toLocaleTimeString()}</p>
      </div>
      <div class="v2-no-print" style="margin-top:10px;text-align:center">
        <button type="button" onclick="window.print()">🖨 Print / Save PDF</button>
      </div>`);
  }

  function openBomModal() {
    const counts = {};
    components.forEach(c => { counts[c.type] = (counts[c.type] || 0) + 1; });
    const rows = Object.entries(counts).map(([t, n]) =>
      `<tr><td>${definitions[t]?.name || t}</td><td>${n}</td><td>${DEFAULT_WATTS[t] ? DEFAULT_WATTS[t] + ' W' : '—'}</td></tr>`
    ).join('') || '<tr><td colspan="3">No components on board.</td></tr>';

    const wireLen = { L: 0, N: 0, G: 0 };
    const pxPerMeter = 80;
    wires.forEach(w => {
      const ca = components.find(c => c.id === w.a);
      const cb = components.find(c => c.id === w.b);
      if (!ca || !cb) return;
      const dist = Math.hypot((ca.x + ca.w / 2) - (cb.x + cb.w / 2), (ca.y + ca.h / 2) - (cb.y + cb.h / 2));
      wireLen[w.color] = (wireLen[w.color] || 0) + dist / pxPerMeter;
    });
    const totalM = (wireLen.L + wireLen.N + wireLen.G).toFixed(1);

    openModal(`
      <h2>Bill of Materials (BOM)</h2>
      <table>
        <thead><tr><th>Device / Material</th><th>Qty</th><th>Default Rating</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <h3>Estimated Conductor Lengths (approx.)</h3>
      <table>
        <thead><tr><th>Conductor</th><th>Color</th><th>Est. Length</th></tr></thead>
        <tbody>
          <tr><td>Line (Hot)</td><td>Red</td><td>${wireLen.L.toFixed(1)} m</td></tr>
          <tr><td>Neutral</td><td>Blue</td><td>${wireLen.N.toFixed(1)} m</td></tr>
          <tr><td>Ground (Earth)</td><td>Green</td><td>${wireLen.G.toFixed(1)} m</td></tr>
          <tr><td><b>Total</b></td><td>—</td><td><b>${totalM} m</b></td></tr>
        </tbody>
      </table>
      <div class="v2-no-print" style="margin-top:8px"><button type="button" onclick="window.print()">🖨 Print BOM</button></div>`);
  }

  /* ---------- 9. Export SVG / PNG Snapshot ---------- */
  function exportBoardSVG() {
    const W = 1600, H = 1000;
    const parts = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
      `<rect width="100%" height="100%" fill="#ffffff"/>`,
      `<defs><pattern id="g" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e5ebf0" stroke-width="1"/></pattern></defs>`,
      `<rect width="100%" height="100%" fill="url(#g)"/>`
    ];
    svg.querySelectorAll('.wire').forEach(p => {
      const col = p.classList.contains('L') ? '#c41e1e' : p.classList.contains('N') ? '#0d5bb5' : '#0d7a47';
      parts.push(`<path d="${p.getAttribute('d')}" fill="none" stroke="${col}" stroke-width="3"/>`);
    });
    components.forEach(c => {
      parts.push(`<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="6" fill="#f8fafb" stroke="#1e3a52" stroke-width="2"/>`);
      parts.push(`<text x="${c.x + c.w / 2}" y="${c.y + c.h / 2 + 4}" text-anchor="middle" font-family="Arial" font-size="11" font-weight="bold" fill="#102433">${(definitions[c.type]?.name || c.type).replace(/&/g, '&amp;')}</text>`);
      parts.push(`<text x="${c.x}" y="${c.y - 6}" font-family="Arial" font-size="10" font-weight="bold" fill="#102433">${c.id}</text>`);
    });
    parts.push('</svg>');
    const blob = new Blob([parts.join('\n')], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'eim-diagram.svg';
    a.click();
    toast('Exported eim-diagram.svg');
  }

  function exportBoardPNG() {
    const W = 1600, H = 1000;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#e6edf2'; g.lineWidth = 1;
    for (let x = 0; x <= W; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y <= H; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    svg.querySelectorAll('.wire').forEach(p => {
      const col = p.classList.contains('L') ? '#c41e1e' : p.classList.contains('N') ? '#0d5bb5' : '#0d7a47';
      g.strokeStyle = col; g.lineWidth = 3;
      const p2d = new Path2D(p.getAttribute('d') || '');
      g.stroke(p2d);
    });
    components.forEach(comp => {
      g.fillStyle = '#f8fafb'; g.strokeStyle = '#1e3a52'; g.lineWidth = 2;
      g.fillRect(comp.x, comp.y, comp.w, comp.h);
      g.strokeRect(comp.x, comp.y, comp.w, comp.h);
      g.fillStyle = '#102433'; g.font = 'bold 11px Arial'; g.textAlign = 'center';
      g.fillText(definitions[comp.type]?.name || comp.type, comp.x + comp.w / 2, comp.y + comp.h / 2 + 4);
      g.textAlign = 'left'; g.font = 'bold 10px Arial';
      g.fillText(comp.id, comp.x, comp.y - 5);
    });
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = 'eim-diagram.png';
    a.click();
    toast('Exported eim-diagram.png');
  }

  /* ---------- 10. V2 Action Bar (Desktop Toggle, Theme, Undo/Redo, Probe, Labs, BOM, Fault, Export) ---------- */
  function buildActionBar() {
    const center = document.querySelector('main > .center');
    if (!center || document.getElementById('v2ActionBar')) return;
    const bar = document.createElement('div');
    bar.id = 'v2ActionBar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Enhanced EIM simulator tools');
    bar.innerHTML = `
      <button type="button" id="v2UndoBtn" title="Undo (Ctrl+Z)" disabled>↩ Undo</button>
      <button type="button" id="v2RedoBtn" title="Redo (Ctrl+Y)" disabled>↪ Redo</button>
      <span class="v2-sep"></span>
      <button type="button" id="v2ProbeBtn" title="Measure voltage & continuity directly on board">⚡ Probe</button>
      <button type="button" id="v2FaultBtn" title="Inject a random fault to troubleshoot">🛠 Fault</button>
      <button type="button" id="v2LabsBtn" title="Guided EIM lab challenges & certificate">📋 Labs</button>
      <button type="button" id="v2BomBtn" title="Bill of materials & conductor length">📦 BOM</button>
      <span class="v2-sep"></span>
      <button type="button" id="v2SvgBtn" title="Export diagram as SVG">SVG</button>
      <button type="button" id="v2PngBtn" title="Export diagram as PNG">PNG</button>
      <span class="v2-sep"></span>
      <select id="v2ThemeSel" aria-label="Board theme" title="Switch board color theme">
        <option value="dark">Dark Lab</option>
        <option value="blueprint">Blueprint</option>
        <option value="print">Print View</option>
      </select>
      <button type="button" id="v2WideBtn" title="Toggle wide desktop layout">🖥 Wide</button>`;
    center.insertBefore(bar, center.firstChild);

    bar.querySelector('#v2UndoBtn').onclick = undo;
    bar.querySelector('#v2RedoBtn').onclick = redo;
    bar.querySelector('#v2ProbeBtn').onclick = () => toggleProbeMode();
    bar.querySelector('#v2FaultBtn').onclick = injectFault;
    bar.querySelector('#v2LabsBtn').onclick = openLabsModal;
    bar.querySelector('#v2BomBtn').onclick = openBomModal;
    bar.querySelector('#v2SvgBtn').onclick = exportBoardSVG;
    bar.querySelector('#v2PngBtn').onclick = exportBoardPNG;
    bar.querySelector('#v2ThemeSel').onchange = (e) => {
      document.body.classList.remove('v2-theme-print', 'v2-theme-blueprint');
      if (e.target.value === 'print') document.body.classList.add('v2-theme-print');
      if (e.target.value === 'blueprint') document.body.classList.add('v2-theme-blueprint');
      V2_STATE.theme = e.target.value;
    };
    const wideBtn = bar.querySelector('#v2WideBtn');
    const applyWide = () => {
      document.body.classList.toggle('v2-desktop-wide', V2_STATE.wideDesktop);
      wideBtn.classList.toggle('active', V2_STATE.wideDesktop);
    };
    wideBtn.onclick = () => {
      V2_STATE.wideDesktop = !V2_STATE.wideDesktop;
      applyWide();
      toast(V2_STATE.wideDesktop ? 'Wide desktop layout enabled' : 'Compact mobile layout enabled');
    };
    applyWide();
  }

  /* ---------- 11. Desktop Keyboard Shortcuts ---------- */
  document.addEventListener('keydown', (e) => {
    if (document.body.classList.contains('app-hidden')) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
    if ((e.ctrlKey || e.metaKey) && (key === 'y' || (key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); return; }
    if (key === 'escape') {
      modal.classList.remove('open');
      if (V2_STATE.probeMode) toggleProbeMode(false);
      if (typeof cancelWire === 'function') cancelWire();
      selected = null; selectedWireIndex = null;
      render();
      return;
    }
    if (key === 'delete' || key === 'backspace') {
      if (selectedWireIndex != null) { e.preventDefault(); deleteSelectedWire(); }
      else if (selected) { e.preventDefault(); deleteSelected(); }
      return;
    }
    if (key === 'r' && selected) { e.preventDefault(); rotateSelected(); return; }
    if (key === '1' && typeof setWire === 'function') { setWire('L'); toast('Wire: Line (Red)'); }
    if (key === '2' && typeof setWire === 'function') { setWire('N'); toast('Wire: Neutral (Blue)'); }
    if (key === '3' && typeof setWire === 'function') { setWire('G'); toast('Wire: Ground (Green)'); }
    if (key === 't' && typeof runTest === 'function') { e.preventDefault(); runTest(); }
  });

  /* ---------- 12. FDAS & CCTV Simulator Enhancements ---------- */
  function enhanceSysLab() {
    const mon = document.getElementById('sMon');
    const title = document.getElementById('sTitle');
    if (!mon || !title) return;
    let extra = document.getElementById('v2SysExtra');
    if (!extra) {
      extra = document.createElement('div');
      extra.id = 'v2SysExtra';
      mon.insertBefore(extra, mon.children[1] || null);
    }

    const modeName = title.textContent.includes('FDAS') ? 'fire' : title.textContent.includes('CCTV') ? 'cctv' : '';
    const lcd = document.getElementById('sLcd');
    const lcdTxt = lcd?.textContent || '';

    if (modeName === 'fire') {
      const acOk = !lcdTxt.includes('PANEL OFF') && !document.querySelector('#sAct button')?.textContent.includes('Restore');
      if (!acOk && V2_STATE.batteryPct > 0) V2_STATE.batteryPct = Math.max(0, V2_STATE.batteryPct - 0.5);
      if (acOk && V2_STATE.batteryPct < 100) V2_STATE.batteryPct = Math.min(100, V2_STATE.batteryPct + 1);
      const isAlarm = lcd?.classList.contains('alarm');
      const isTrouble = lcd?.classList.contains('trouble');
      const minsLeft = Math.round((V2_STATE.batteryPct / 100) * 1440);
      extra.innerHTML = `
        <span class="v2-led ${acOk ? 'on' : 'bad'}"><i></i>AC</span>
        <span class="v2-led ${V2_STATE.batteryPct > 25 ? 'on' : 'warn'}"><i></i>BAT ${Math.round(V2_STATE.batteryPct)}% (${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m)</span>
        <span class="v2-led ${isTrouble ? 'warn' : 'on'}"><i></i>EOL / IDC</span>
        <span class="v2-led ${isAlarm ? 'bad' : ''}"><i></i>ALARM</span>
        <span class="v2-led ${isTrouble ? 'warn' : ''}"><i></i>TROUBLE</span>`;
    } else if (modeName === 'cctv') {
      const cams = document.querySelectorAll('#sBoard .s-dev[data-type="cam"]');
      const resMap = { '1080p': 4, '4MP': 6, '4K': 12 };
      const mbps = cams.length * (resMap[V2_STATE.camRes] || 6);
      const tb7 = ((mbps * 86400 * 7) / 8 / 1e6).toFixed(2);
      const tb30 = ((mbps * 86400 * 30) / 8 / 1e6).toFixed(2);
      extra.innerHTML = `
        <span><b>Cameras:</b> ${cams.length}</span>
        <label style="display:inline-flex;align-items:center;gap:4px">Res:
          <select id="v2CamRes" style="min-height:26px;padding:1px 5px;font-size:10px;background:#0f2536;color:#fff;border:1px solid #3c6582;border-radius:4px">
            <option value="1080p" ${V2_STATE.camRes === '1080p' ? 'selected' : ''}>1080p (4 Mbps)</option>
            <option value="4MP" ${V2_STATE.camRes === '4MP' ? 'selected' : ''}>4MP (6 Mbps)</option>
            <option value="4K" ${V2_STATE.camRes === '4K' ? 'selected' : ''}>4K (12 Mbps)</option>
          </select>
        </label>
        <span><b>Bandwidth:</b> ${mbps} Mbps</span>
        <span><b>7d Storage:</b> ${tb7} TB</span>
        <span><b>30d Storage:</b> ${tb30} TB</span>`;
      const sel = extra.querySelector('#v2CamRes');
      if (sel) sel.onchange = (e) => { V2_STATE.camRes = e.target.value; enhanceSysLab(); };

      // Draw FOV cone overlay inside sBoard SVG
      const sbSvg = document.querySelector('#sBoard > svg');
      if (sbSvg) {
        sbSvg.querySelectorAll('.v2-fov-cone').forEach(n => n.remove());
        cams.forEach(cd => {
          const cx = cd.offsetLeft + cd.offsetWidth / 2;
          const cy = cd.offsetTop + cd.offsetHeight / 2;
          const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
          poly.setAttribute('class', 'v2-fov-cone');
          poly.setAttribute('points', `${cx},${cy} ${cx + 115},${cy - 55} ${cx + 115},${cy + 55}`);
          poly.setAttribute('fill', 'rgba(56,189,248,0.16)');
          poly.setAttribute('stroke', 'rgba(56,189,248,0.55)');
          poly.setAttribute('stroke-dasharray', '5 4');
          sbSvg.appendChild(poly);
        });
      }
    }
  }

  setInterval(() => {
    const lab = document.getElementById('sysLab');
    if (lab && lab.classList.contains('open')) enhanceSysLab();
  }, 1000);

  // Initialize V2 UI once DOM is ready
  function initV2() {
    buildActionBar();
    updateLoadCard();
    V2_STATE.lastSavedHash = snapshot();
    syncHistoryButtons();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initV2);
  else initV2();
})();
