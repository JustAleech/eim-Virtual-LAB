(() => {
  'use strict';
  if (window.__FDAS_CCTV_LAB_LOADED__) return;
  window.__FDAS_CCTV_LAB_LOADED__ = true;

  const labState = {
    timerId: null,
    audioCtx: null,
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
      <div style="max-width:960px;margin:0 auto;background:#0f172a;color:#f8fafc;border:1px solid rgba(148,163,184,0.3);border-radius:12px;padding:16px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;">
          <strong>FDAS & CCTV Wiring Lab</strong>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="sysLabToneBtn">Test T3 Horn</button>
            <button type="button" id="sysLabExportBtn">Export JSON</button>
            <button type="button" id="sysLabCloseBtn" aria-label="Close FDAS & CCTV Lab">✕ Close</button>
          </div>
        </div>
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
    }
    document.body.style.overflow = labState.prevOverflow || '';
  }

  function openSysLab() {
    const modal = ensureLabModal();
    labState.prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modal.style.display = 'block';
    modal.setAttribute('aria-hidden', 'false');

    stopMonitorLoop();
    labState.timerId = setInterval(() => {
      const status = document.getElementById('sysLabStatus');
      if (!status) return;
      const nodes = ['FACP+', 'FACP-', 'SMOKE1', 'HORN1', 'CAM1'];
      const loopDetected = hasLoop(nodes, labState.connections);
      status.textContent = `Links: ${labState.connections.length} | Loop check: ${loopDetected ? 'WARN (Short/Loop)' : 'OK'}`;
    }, 1000);
  }

  function bindControls() {
    const modal = ensureLabModal();
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('#sysLabCloseBtn')) {
        closeSysLab();
      }
    });

    document.getElementById('sysLabToneBtn')?.addEventListener('click', playTemporalThreeTone);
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
    }
  };

  bindControls();
})();
