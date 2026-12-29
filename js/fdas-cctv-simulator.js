(() => {
  'use strict';
  if (window.__FDAS_CCTV_LAB_LOADED__) return;
  window.__FDAS_CCTV_LAB_LOADED__ = true;

  const DEVICES = [
    { id: 'FACP', name: 'Fire Alarm Control Panel', terminals: ['NAC+', 'NAC-', 'SLC+', 'SLC-'] },
    { id: 'SMOKE1', name: 'Addressable Smoke Detector', terminals: ['SLC+', 'SLC-'] },
    { id: 'HORN1', name: 'Horn / Strobe (T3)', terminals: ['NAC+', 'NAC-'] },
    { id: 'CAM1', name: 'PoE IP Camera', terminals: ['POE+', 'POE-'] },
    { id: 'NVR1', name: 'NVR / Switch', terminals: ['POE+', 'POE-'] }
  ];

  const labState = {
    timerId: null,
    audioCtx: null,
    selectedDevice: DEVICES[0].id,
    selectedTerminal: DEVICES[0].terminals[0],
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

  function drawPreview() {
    const canvas = document.getElementById('sysCctvCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw device nodes
    const positions = {
      FACP: [80, 60],
      SMOKE1: [240, 60],
      HORN1: [400, 60],
      NVR1: [160, 180],
      CAM1: [420, 180]
    };

    ctx.strokeStyle = '#38bdf8';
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
      ctx.roundRect(x - 42, y - 22, 84, 44, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(id, x, y);
    });
  }

  function renderPalette() {
    const toolsEl = document.getElementById('labTools');
    const monEl = document.getElementById('sMon');
    if (toolsEl) {
      toolsEl.innerHTML = DEVICES.map((d) => {
        const active = d.id === labState.selectedDevice ? 'style="border-color:#38bdf8;background:#0369a1;color:#fff"' : '';
        return `<button type="button" data-fdas-dev="${d.id}" ${active} style="margin:3px;padding:6px 10px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#f8fafc;cursor:pointer;">${d.name}</button>`;
      }).join('');
    }
    if (monEl) {
      const dev = DEVICES.find((d) => d.id === labState.selectedDevice) || DEVICES[0];
      monEl.innerHTML = `
        <div style="font-size:13px;color:#e2e8f0;">
          <div><strong>Selected:</strong> ${dev.name} (${dev.id})</div>
          <div style="margin-top:6px;">Terminals: ${dev.terminals.map((t) => `<button type="button" data-fdas-term="${t}" style="margin:2px;padding:4px 8px;border-radius:5px;border:1px solid #64748b;background:${labState.selectedTerminal === t ? '#0f766e' : '#0f172a'};color:#fff;cursor:pointer;">${t}</button>`).join('')}</div>
          <div style="margin-top:8px;"><button type="button" id="sysLabConnectBtn" style="padding:5px 10px;border-radius:6px;border:1px solid #38bdf8;background:#0284c7;color:#fff;cursor:pointer;">Link to FACP:SLC+</button></div>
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
      background: rgba(2, 6, 23, 0.78);
      padding: 16px;
      overflow: auto;
      box-sizing: border-box;
    `;
    modal.innerHTML = `
      <div style="max-width:980px;margin:0 auto;background:#0f172a;color:#f8fafc;border:1px solid rgba(148,163,184,0.3);border-radius:12px;padding:16px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;flex-wrap:wrap;">
          <strong>FDAS & CCTV Wiring Lab</strong>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="sysLabToneBtn">Test T3 Horn</button>
            <button type="button" id="sysLabClearBtn">Clear Links</button>
            <button type="button" id="sysLabExportBtn">Export JSON</button>
            <button type="button" id="sysLabCloseBtn" aria-label="Close FDAS & CCTV Lab">✕ Close</button>
          </div>
        </div>
        <div id="labTools" class="open" style="margin-bottom:10px;"></div>
        <div id="sMon" class="open" style="margin-bottom:12px;"></div>
        <canvas id="sysCctvCanvas" width="640" height="240" style="width:100%;max-height:260px;background:#020617;border-radius:8px;display:block;"></canvas>
        <div id="sysLabStatus" style="margin-top:10px;font-size:13px;color:#cbd5e1;">Ready.</div>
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
  }

  function openSysLab() {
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
    modal.style.display = 'block';
    modal.setAttribute('aria-hidden', 'false');

    stopMonitorLoop();
    labState.timerId = setInterval(() => {
      const status = document.getElementById('sysLabStatus');
      if (!status) return;
      const nodes = DEVICES.map((d) => d.id);
      const edges = labState.connections.map(([a, b]) => [a.split(':')[0], b.split(':')[0]]);
      const loopDetected = hasLoop(nodes, edges);
      status.textContent = `Links: ${labState.connections.length} | Loop check: ${loopDetected ? 'WARN (Short/Loop)' : 'OK'}`;
    }, 1000);
  }

  function bindControls() {
    const modal = ensureLabModal();
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('#sysLabCloseBtn')) {
        closeSysLab();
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
        const edge = [`${labState.selectedDevice}:${labState.selectedTerminal}`, 'FACP:SLC+'];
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
      const blob = new Blob([JSON.stringify({ connections: labState.connections }, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'fdas-cctv-wiring.json';
      a.click();
      URL.revokeObjectURL(url);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.style.display === 'block') {
        closeSysLab();
      }
    });
  }

  window.sysLab = {
    open: openSysLab,
    close: closeSysLab,
    setConnections(edges) {
      labState.connections = Array.isArray(edges) ? edges.slice() : [];
      drawPreview();
    }
  };

  bindControls();
})();
