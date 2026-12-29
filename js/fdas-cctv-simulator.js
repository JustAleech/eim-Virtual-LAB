(() => {
  'use strict';
  if (window.__FDAS_CCTV_LAB_LOADED__) return;
  window.__FDAS_CCTV_LAB_LOADED__ = true;

  const DEVICES = [
    { id: 'FACP', group: 'fdas', name: 'Fire Alarm Control Panel', terminals: ['NAC+', 'NAC-', 'SLC+', 'SLC-'] },
    { id: 'SMOKE1', group: 'fdas', name: 'Addressable Smoke Detector', terminals: ['SLC+', 'SLC-'] },
    { id: 'HEAT1', group: 'fdas', name: 'Heat Detector', terminals: ['SLC+', 'SLC-'] },
    { id: 'MCP1', group: 'fdas', name: 'Manual Call Point', terminals: ['SLC+', 'SLC-'] },
    { id: 'HORN1', group: 'fdas', name: 'Horn / Strobe (T3)', terminals: ['NAC+', 'NAC-'] },
    { id: 'NVR1', group: 'cctv', name: 'NVR / PoE Switch', terminals: ['POE+', 'POE-', 'LAN'] },
    { id: 'CAM1', group: 'cctv', name: 'Dome IP Camera', terminals: ['POE+', 'POE-'] },
    { id: 'CAM2', group: 'cctv', name: 'Bullet IP Camera', terminals: ['POE+', 'POE-'] },
    { id: 'MON1', group: 'cctv', name: 'CCTV Monitor', terminals: ['HDMI'] }
  ];

  const labState = {
    mode: 'fdas',
    timerId: null,
    audioCtx: null,
    selectedDevice: 'FACP',
    selectedTerminal: 'SLC+',
    connections: [],
    prevOverflow: ''
  };

  function getAudioCtx() {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!labState.audioCtx) labState.audioCtx = new Ctor();
    if (labState.audioCtx.state === 'suspended') {
      labState.audioCtx.resume().catch(() => {});
    }
    return labState.audioCtx;
  }

  function playTemporalThreeTone() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 1.0, 2.0].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 660;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.45);
    });
  }

  function hasLoop(nodes, edges) {
    const parent = new Map(nodes.map((n) => [n, n]));
    const find = (x) => {
      while (parent.get(x) !== x) {
        parent.set(x, parent.get(parent.get(x)));
        x = parent.get(x);
      }
      return x;
    };
    for (const [a, b] of edges) {
      const ra = find(a);
      const rb = find(b);
      if (ra === rb) return true;
      parent.set(ra, rb);
    }
    return false;
  }

  function getModeDevices() {
    return DEVICES.filter((d) => d.group === labState.mode);
  }

  function drawPreview() {
    const canvas = document.getElementById('sysCctvCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const fdasPos = {
      FACP: [90, 120],
      SMOKE1: [240, 60],
      HEAT1: [240, 180],
      MCP1: [400, 60],
      HORN1: [520, 120]
    };
    const cctvPos = {
      NVR1: [110, 120],
      CAM1: [320, 65],
      CAM2: [320, 175],
      MON1: [520, 120]
    };
    const positions = labState.mode === 'cctv' ? cctvPos : fdasPos;

    ctx.strokeStyle = labState.mode === 'cctv' ? '#22c55e' : '#38bdf8';
    ctx.lineWidth = 2;
    labState.connections.forEach(([a, b]) => {
      const pa = positions[a.split(':')[0]];
      const pb = positions[b.split(':')[0]];
      if (!pa || !pb) return;
      ctx.beginPath();
      ctx.moveTo(pa[0], pa[1]);
      ctx.lineTo(pb[0], pb[1]);
      ctx.stroke();
    });

    Object.entries(positions).forEach(([id, [x, y]]) => {
      const active = labState.selectedDevice === id;
      ctx.fillStyle = active ? '#0369a1' : '#1e293b';
      ctx.strokeStyle = active ? '#7dd3fc' : '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x - 48, y - 22, 96, 44, 8);
      } else {
        ctx.rect(x - 48, y - 22, 96, 44);
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(id, x, y);
    });
  }

  function renderPalette() {
    const modeTitle = document.getElementById('sysLabTitle');
    if (modeTitle) {
      modeTitle.textContent = labState.mode === 'cctv' ? '📹 CCTV Wiring Simulator' : '🔥 FDAS Wiring Simulator';
    }

    document.querySelectorAll('[data-sys-mode]').forEach((btn) => {
      const active = btn.dataset.sysMode === labState.mode;
      btn.style.background = active ? '#0284c7' : '#1e293b';
      btn.style.borderColor = active ? '#38bdf8' : '#475569';
    });

    const toneBtn = document.getElementById('sysLabToneBtn');
    if (toneBtn) toneBtn.style.display = labState.mode === 'fdas' ? 'inline-block' : 'none';

    const list = getModeDevices();
    if (!list.some((d) => d.id === labState.selectedDevice)) {
      labState.selectedDevice = list[0].id;
      labState.selectedTerminal = list[0].terminals[0];
    }

    const toolsEl = document.getElementById('labTools');
    const monEl = document.getElementById('sMon');
    if (toolsEl) {
      toolsEl.innerHTML = list.map((d) => {
        const active = d.id === labState.selectedDevice;
        return `<button type="button" data-fdas-dev="${d.id}" style="margin:3px;padding:6px 10px;border-radius:6px;border:1px solid ${active ? '#38bdf8' : '#475569'};background:${active ? '#0369a1' : '#1e293b'};color:#f8fafc;cursor:pointer;">${d.name}</button>`;
      }).join('');
    }
    if (monEl) {
      const dev = list.find((d) => d.id === labState.selectedDevice) || list[0];
      const hubTarget = labState.mode === 'cctv' ? 'NVR1:POE+' : 'FACP:SLC+';
      monEl.innerHTML = `
        <div style="font-size:13px;color:#e2e8f0;background:rgba(15,23,42,0.8);border:1px solid rgba(148,163,184,0.2);border-radius:8px;padding:10px;">
          <div><strong>Selected:</strong> ${dev.name} (${dev.id})</div>
          <div style="margin-top:6px;">Terminals: ${dev.terminals.map((t) => `<button type="button" data-fdas-term="${t}" style="margin:2px;padding:4px 8px;border-radius:5px;border:1px solid #64748b;background:${labState.selectedTerminal === t ? '#0f766e' : '#0f172a'};color:#fff;cursor:pointer;">${t}</button>`).join('')}</div>
          <div style="margin-top:8px;"><button type="button" id="sysLabConnectBtn" style="padding:6px 10px;border-radius:6px;border:1px solid #38bdf8;background:#0284c7;color:#fff;cursor:pointer;">Connect to ${hubTarget}</button></div>
        </div>
      `;
    }
    drawPreview();
  }

  function ensureLabModal() {
    let modal = document.getElementById('sysLab');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'sysLab';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-hidden', 'true');
    modal.style.cssText = `
      display: none;
      position: fixed;
      inset: 0;
      z-index: 1600;
      background: rgba(2, 6, 23, 0.82);
      padding: 16px;
      overflow: auto;
      box-sizing: border-box;
    `;
    modal.innerHTML = `
      <div style="max-width:980px;margin:0 auto;background:#0f172a;color:#f8fafc;border:1px solid rgba(148,163,184,0.35);border-radius:12px;overflow:hidden;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:#020617;border-bottom:1px solid rgba(148,163,184,0.25);flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong id="sysLabTitle" style="margin-right:8px;font-size:14px;">🔥 FDAS Wiring Simulator</strong>
            <button type="button" data-sys-mode="eim" style="padding:5px 10px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#f8fafc;cursor:pointer;font-size:12px;">⚡ EIM Lab</button>
            <button type="button" data-sys-mode="fdas" style="padding:5px 10px;border-radius:6px;border:1px solid #38bdf8;background:#0284c7;color:#f8fafc;cursor:pointer;font-size:12px;">🔥 FDAS</button>
            <button type="button" data-sys-mode="cctv" style="padding:5px 10px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#f8fafc;cursor:pointer;font-size:12px;">📹 CCTV</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" id="sysLabToneBtn" style="padding:5px 10px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#f8fafc;cursor:pointer;font-size:12px;">Test T3 Horn</button>
            <button type="button" id="sysLabClearBtn" style="padding:5px 10px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#f8fafc;cursor:pointer;font-size:12px;">Clear Links</button>
            <button type="button" id="sysLabExportBtn" style="padding:5px 10px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#f8fafc;cursor:pointer;font-size:12px;">Export JSON</button>
            <button type="button" id="sysLabCloseBtn" aria-label="Close Simulator" style="padding:5px 10px;border-radius:6px;border:1px solid #ef4444;background:#7f1d1d;color:#fff;cursor:pointer;font-size:12px;">✕ Close</button>
          </div>
        </div>
        <div style="padding:14px;">
          <div id="labTools" class="open" style="margin-bottom:10px;"></div>
          <div id="sMon" class="open" style="margin-bottom:12px;"></div>
          <canvas id="sysCctvCanvas" width="640" height="240" style="width:100%;max-height:260px;background:#020617;border:1px solid rgba(148,163,184,0.2);border-radius:8px;display:block;"></canvas>
          <div id="sysLabStatus" style="margin-top:10px;font-size:13px;color:#cbd5e1;">Ready.</div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    return modal;
  }

  function stopMonitorLoop() {
    if (labState.timerId !== null) {
      clearInterval(labState.timerId);
      labState.timerId = null;
    }
  }

  function closeSysLab() {
    const modal = document.getElementById('sysLab');
    stopMonitorLoop();
    if (modal) {
      modal.style.display = 'none';
      modal.setAttribute('aria-hidden', 'true');
      delete modal.dataset.uClosed;
    }
    document.body.style.overflow = labState.prevOverflow || '';
    window.eimV2?.setActiveSimTab?.('eim');
  }

  function openSysLab(mode = 'fdas') {
    labState.mode = mode === 'cctv' ? 'cctv' : 'fdas';
    const modal = ensureLabModal();
    delete modal.dataset.uClosed;
    ['labTools', 'sMon'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.classList.add('open');
        el.style.removeProperty('display');
        delete el.dataset.uClosed;
      }
    });
    renderPalette();

    labState.prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modal.style.setProperty('display', 'block', 'important');
    modal.setAttribute('aria-hidden', 'false');
    window.eimV2?.setActiveSimTab?.(labState.mode);

    stopMonitorLoop();
    labState.timerId = setInterval(() => {
      const status = document.getElementById('sysLabStatus');
      if (!status) return;
      const nodes = getModeDevices().map((d) => d.id);
      const edges = labState.connections.map(([a, b]) => [a.split(':')[0], b.split(':')[0]]);
      const loopDetected = hasLoop(nodes, edges);
      status.textContent = `Mode: ${labState.mode.toUpperCase()} | Links: ${labState.connections.length} | Loop check: ${loopDetected ? 'WARN (Short/Loop)' : 'OK'}`;
    }, 1000);
  }

  function bindControls() {
    const modal = ensureLabModal();
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('#sysLabCloseBtn')) {
        closeSysLab();
        return;
      }
      const modeBtn = e.target.closest('[data-sys-mode]');
      if (modeBtn) {
        const target = modeBtn.dataset.sysMode;
        if (target === 'eim') {
          closeSysLab();
        } else {
          labState.mode = target;
          renderPalette();
          window.eimV2?.setActiveSimTab?.(target);
        }
        return;
      }
      const devBtn = e.target.closest('[data-fdas-dev]');
      if (devBtn) {
        labState.selectedDevice = devBtn.dataset.fdasDev;
        const dev = DEVICES.find((d) => d.id === labState.selectedDevice);
        if (dev) labState.selectedTerminal = dev.terminals[0];
        renderPalette();
        return;
      }
      const termBtn = e.target.closest('[data-fdas-term]');
      if (termBtn) {
        labState.selectedTerminal = termBtn.dataset.fdasTerm;
        renderPalette();
        return;
      }
      if (e.target.closest('#sysLabConnectBtn')) {
        const hub = labState.mode === 'cctv' ? 'NVR1:POE+' : 'FACP:SLC+';
        const edge = [`${labState.selectedDevice}:${labState.selectedTerminal}`, hub];
        labState.connections.push(edge);
        renderPalette();
      }
    });

    document.getElementById('sysLabToneBtn')?.addEventListener('click', playTemporalThreeTone);
    document.getElementById('sysLabClearBtn')?.addEventListener('click', () => {
      labState.connections = [];
      renderPalette();
    });
    document.getElementById('sysLabExportBtn')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ mode: labState.mode, connections: labState.connections }, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${labState.mode}-wiring.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.style.display === 'block') {
        closeSysLab();
      }
    });
  }

  window.openFDAS = () => openSysLab('fdas');
  window.openCCTV = () => openSysLab('cctv');
  window.openSysLab = (mode) => openSysLab(mode || 'fdas');
  window.sysLab = {
    open: (mode) => openSysLab(mode || 'fdas'),
    close: closeSysLab,
    setConnections(edges) {
      labState.connections = Array.isArray(edges) ? edges.slice() : [];
      drawPreview();
    }
  };

  bindControls();
})();
