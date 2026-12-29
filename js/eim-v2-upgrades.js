(() => {
  'use strict';
  if (window.__EIM_V2_LOADED__) return;
  window.__EIM_V2_LOADED__ = true;

  const POPUP_IDS = ['eimInspector', 'eimProbePopup', 'eimShortcutsModal', 'eimFaultModal'];

  const v2State = {
    history: [],
    historyIndex: -1,
    restoring: false,
    renderRaf: null,
    audioCtx: null,
    menuHidden: false,
    activePopupId: null
  };

  const getBoard = () => document.getElementById('board') || window.board || null;
  const getSvg = () => document.getElementById('wiresSvg') || document.getElementById('svg') || window.svg || null;
  const getComponents = () => (Array.isArray(window.components) ? window.components : []);
  const getWires = () => (Array.isArray(window.wires) ? window.wires : []);

  function getAudioContext() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!v2State.audioCtx) v2State.audioCtx = new AudioCtor();
    if (v2State.audioCtx.state === 'suspended') {
      v2State.audioCtx.resume().catch(() => {});
    }
    return v2State.audioCtx;
  }

  function playBeep(freq = 880, durationMs = 110) {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.value = 0.05;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  }

  function injectStyles() {
    if (document.getElementById('eim-v2-styles')) return;
    const style = document.createElement('style');
    style.id = 'eim-v2-styles';
    style.textContent = `
      /* Unified 3-Simulator Toolbar (matches Multimeter Simulator bar) */
      .sim-unified-bar,
      .eim-v2-bar {
        position: sticky;
        top: 0;
        z-index: 90;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 12px;
        background: rgba(15, 23, 42, 0.96);
        backdrop-filter: blur(8px);
        color: #f8fafc;
        border-bottom: 1px solid rgba(148, 163, 184, 0.25);
        box-sizing: border-box;
      }
      .sim-switch-tabs {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: rgba(2, 6, 23, 0.65);
        padding: 3px;
        border-radius: 8px;
        border: 1px solid rgba(148, 163, 184, 0.22);
      }
      .sim-tab-btn {
        appearance: none;
        border: 0;
        background: transparent;
        color: #cbd5e1;
        border-radius: 6px;
        padding: 6px 12px;
        font-size: 12px;
        font-weight: 600;
        line-height: 1.2;
        cursor: pointer;
        white-space: nowrap;
        transition: background 0.15s ease, color 0.15s ease;
      }
      .sim-tab-btn:hover {
        background: rgba(51, 65, 85, 0.7);
        color: #f8fafc;
      }
      .sim-tab-btn.is-active {
        background: #0284c7;
        color: #ffffff;
      }
      .eim-v2-bar-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .eim-v2-bar.is-hidden .eim-v2-bar-group {
        display: none;
      }
      .eim-v2-btn {
        appearance: none;
        border: 1px solid rgba(148, 163, 184, 0.35);
        background: #1e293b;
        color: #f8fafc;
        border-radius: 6px;
        padding: 5px 10px;
        font-size: 12px;
        line-height: 1.2;
        cursor: pointer;
        white-space: nowrap;
      }
      .eim-v2-btn:hover { background: #334155; }
      .eim-v2-btn.is-active { border-color: #38bdf8; background: #0369a1; }
      .eim-v2-popup {
        position: fixed;
        z-index: 1400;
        width: min(360px, calc(100vw - 24px));
        max-height: calc(100vh - 24px);
        overflow: auto;
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid rgba(148, 163, 184, 0.35);
        border-radius: 10px;
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.5);
        padding: 12px;
        box-sizing: border-box;
      }
      .eim-v2-popup[hidden] { display: none !important; }
      .eim-v2-popup-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding-bottom: 8px;
        margin-bottom: 10px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.2);
        font-weight: 600;
        font-size: 13px;
      }
      .eim-v2-backdrop {
        position: fixed;
        inset: 0;
        z-index: 1350;
        background: rgba(2, 6, 23, 0.45);
      }
      .eim-v2-backdrop[hidden] { display: none !important; }

      @media (min-width: 901px) {
        main {
          display: grid;
          grid-template-columns: minmax(240px, 280px) minmax(0, 1fr) minmax(280px, 340px);
          align-items: start;
          gap: 12px;
        }
        #testMonitorPanel,
        aside.right {
          position: sticky;
          top: 64px;
          max-height: calc(100vh - 84px);
          overflow-y: auto;
          padding-bottom: 220px !important;
          box-sizing: border-box;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function ensureBackdrop() {
    let backdrop = document.getElementById('eimV2Backdrop');
    if (backdrop) return backdrop;
    backdrop = document.createElement('div');
    backdrop.id = 'eimV2Backdrop';
    backdrop.className = 'eim-v2-backdrop';
    backdrop.hidden = true;
    backdrop.addEventListener('click', () => closeAllPopups());
    document.body.appendChild(backdrop);
    return backdrop;
  }

  function closeAllPopups(exceptId = null) {
    let anyOpen = false;
    POPUP_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (id === exceptId) {
        anyOpen = true;
        return;
      }
      el.hidden = true;
      el.setAttribute('aria-hidden', 'true');
    });
    v2State.activePopupId = anyOpen ? exceptId : null;
    const backdrop = ensureBackdrop();
    backdrop.hidden = !anyOpen;
    document.querySelectorAll('[data-popup-open]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.popupOpen === v2State.activePopupId);
    });
  }

  function clampPopupPosition(el, x, y) {
    const pad = 12;
    el.hidden = false;
    const rect = el.getBoundingClientRect();
    const w = rect.width || 320;
    const h = rect.height || 220;
    const left = Math.max(pad, Math.min(x, window.innerWidth - w - pad));
    const top = Math.max(pad, Math.min(y, window.innerHeight - h - pad));
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  function togglePopup(id, anchorEl = null) {
    const el = document.getElementById(id);
    if (!el) return;
    const isOpen = v2State.activePopupId === id && !el.hidden;
    if (isOpen) {
      closeAllPopups();
      return;
    }
    closeAllPopups(id);
    el.removeAttribute('aria-hidden');
    let x = window.innerWidth - 384;
    let y = 72;
    if (anchorEl && typeof anchorEl.getBoundingClientRect === 'function') {
      const r = anchorEl.getBoundingClientRect();
      x = r.left;
      y = r.bottom + 8;
    }
    clampPopupPosition(el, x, y);
  }

  function ensurePopup(id, title, bodyHtml = '') {
    let el = document.getElementById(id);
    if (el) return el;
    el = document.createElement('section');
    el.id = id;
    el.className = 'eim-v2-popup';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'false');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <div class="eim-v2-popup-head">
        <span>${title}</span>
        <button type="button" class="eim-v2-btn" data-close-popup aria-label="Close ${title}">✕</button>
      </div>
      <div class="eim-v2-popup-body">${bodyHtml}</div>
    `;
    document.body.appendChild(el);
    return el;
  }

  function snapshotState() {
    return JSON.stringify({
      components: getComponents(),
      wires: getWires()
    });
  }

  function pushHistory(force = false) {
    if (v2State.restoring) return;
    const snap = snapshotState();
    if (!force && v2State.history[v2State.historyIndex] === snap) return;
    v2State.history = v2State.history.slice(0, v2State.historyIndex + 1);
    v2State.history.push(snap);
    if (v2State.history.length > 60) v2State.history.shift();
    v2State.historyIndex = v2State.history.length - 1;
  }

  const rawRender = typeof window.render === 'function' ? window.render.bind(window) : () => {};

  function applySnapshot(snap) {
    if (!snap) return;
    try {
      const data = JSON.parse(snap);
      v2State.restoring = true;
      if (Array.isArray(data.components)) window.components = data.components;
      if (Array.isArray(data.wires)) window.wires = data.wires;
      rawRender();
    } finally {
      v2State.restoring = false;
    }
  }

  function scheduleRender() {
    if (v2State.renderRaf) return;
    v2State.renderRaf = requestAnimationFrame(() => {
      v2State.renderRaf = null;
      rawRender();
    });
  }

  function setActiveSimTab(sim) {
    document.querySelectorAll('.sim-tab-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.sim === sim);
    });
  }

  function switchSimulator(sim) {
    closeAllPopups();
    setActiveSimTab(sim);

    if (sim === 'fdas') {
      window.openFDAS?.();
    } else if (sim === 'cctv') {
      window.openCCTV?.();
    } else {
      window.sysLab?.close?.();
    }
  }

  function ensureToolbar() {
    if (document.getElementById('eimV2Bar')) return;
    const bar = document.createElement('div');
    bar.id = 'eimV2Bar';
    bar.className = 'eim-v2-bar sim-unified-bar';

    const tabs = document.createElement('div');
    tabs.className = 'sim-switch-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Simulators');
    tabs.innerHTML = `
      <button type="button" class="sim-tab-btn is-active" data-sim="eim" role="tab">⚡ EIM Lab</button>
      <button type="button" class="sim-tab-btn" data-sim="fdas" role="tab">🔥 FDAS</button>
      <button type="button" class="sim-tab-btn" data-sim="cctv" role="tab">📹 CCTV</button>
    `;

    const group = document.createElement('div');
    group.className = 'eim-v2-bar-group';
    group.innerHTML = `
      <button type="button" class="eim-v2-btn" data-v2-action="undo">Undo</button>
      <button type="button" class="eim-v2-btn" data-v2-action="redo">Redo</button>
      <button type="button" class="eim-v2-btn" data-popup-open="eimInspector">Inspector</button>
      <button type="button" class="eim-v2-btn" data-popup-open="eimProbePopup">Meter Probe</button>
      <button type="button" class="eim-v2-btn" data-popup-open="eimFaultModal">Faults</button>
      <button type="button" class="eim-v2-btn" data-popup-open="eimShortcutsModal">Shortcuts</button>
      <button type="button" class="eim-v2-btn" data-v2-action="modeChooser">Mode Menu</button>
    `;

    const toggleMenuBtn = document.createElement('button');
    toggleMenuBtn.type = 'button';
    toggleMenuBtn.className = 'eim-v2-btn';
    toggleMenuBtn.textContent = 'Hide Menu';
    toggleMenuBtn.addEventListener('click', () => {
      v2State.menuHidden = !v2State.menuHidden;
      bar.classList.toggle('is-hidden', v2State.menuHidden);
      toggleMenuBtn.textContent = v2State.menuHidden ? 'Show Menu' : 'Hide Menu';
      if (v2State.menuHidden) closeAllPopups();
    });

    const rightWrap = document.createElement('div');
    rightWrap.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;';
    rightWrap.append(group, toggleMenuBtn);

    bar.append(tabs, rightWrap);

    const anchor = getBoard() || document.body.firstElementChild;
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(bar, anchor);
    } else {
      document.body.prepend(bar);
    }
  }

  function bindEvents() {
    document.addEventListener('click', (e) => {
      const simBtn = e.target.closest('.sim-tab-btn[data-sim]');
      if (simBtn) {
        switchSimulator(simBtn.dataset.sim);
        return;
      }
      if (e.target.closest('[data-close-popup]')) {
        closeAllPopups();
        return;
      }
      const popupBtn = e.target.closest('[data-popup-open]');
      if (popupBtn) {
        togglePopup(popupBtn.dataset.popupOpen, popupBtn);
        return;
      }
      const actionBtn = e.target.closest('[data-v2-action]');
      if (actionBtn) {
        const act = actionBtn.dataset.v2Action;
        if (act === 'undo' && v2State.historyIndex > 0) {
          v2State.historyIndex -= 1;
          applySnapshot(v2State.history[v2State.historyIndex]);
        } else if (act === 'redo' && v2State.historyIndex < v2State.history.length - 1) {
          v2State.historyIndex += 1;
          applySnapshot(v2State.history[v2State.historyIndex]);
        } else if (act === 'modeChooser') {
          window.openModeChooser?.();
        }
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllPopups();
    });

    window.addEventListener('resize', () => {
      if (!v2State.activePopupId) return;
      const active = document.getElementById(v2State.activePopupId);
      if (active && !active.hidden) {
        clampPopupPosition(active, active.offsetLeft, active.offsetTop);
      }
    });
  }

  window.render = function wrappedRender(...args) {
    const out = rawRender(...args);
    pushHistory(false);
    return out;
  };

  window.eimV2 = {
    closeAllPopups,
    togglePopup,
    pushHistory,
    scheduleRender,
    playBeep,
    switchSimulator,
    setActiveSimTab
  };

  injectStyles();
  ensureBackdrop();
  ensureToolbar();
  ensurePopup('eimInspector', 'Component Inspector', '<p>Select a device on the board to inspect ratings.</p>');
  ensurePopup('eimProbePopup', 'Quick Meter Probe', '<p>Select two terminals to measure continuity or voltage.</p>');
  ensurePopup('eimFaultModal', 'Fault Injection', '<p>Toggle open circuit, short, or overload conditions.</p>');
  ensurePopup(
    'eimShortcutsModal',
    'Keyboard Shortcuts',
    '<ul><li><b>Esc</b>: Close active popup</li><li><b>Delete</b>: Remove selected wire/device</li></ul>'
  );
  bindEvents();
  pushHistory(true);
})();
