/* upgrades.js — Electrical Learning System Upgrade Pack (v2.0 • Mobile & PC Optimized) */
(() => {
  'use strict';

  const STORAGE_KEY = 'eim_vte_progress_v1';
  const STUDENT_KEY = 'eim_vte_student_name';
  const APP_VERSION = 'v2.0';

  const safeJSONParse = (raw, fallback) => {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch {
      return fallback;
    }
  };

  const escapeHTML = (str) =>
    String(str).replace(/[&<>"']/g, (ch) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));

  /* =========================================================
     HELPER: DETECT MENU vs. SIMULATOR / LOADING SCREEN
     ========================================================= */
  function isLoadingScreenVisible() {
    return Array.from(document.querySelectorAll('div, section, h1, h2, h3, p')).some((el) => {
      if (el.children.length > 2) return false;
      const txt = el.textContent?.trim() || '';
      if (!/^Loading\s+.+Simulator/i.test(txt)) return false;
      const s = getComputedStyle(el);
      return s.display !== 'none' && s.visibility !== 'hidden' && el.offsetParent !== null;
    });
  }

  function isMenuVisible() {
    if (isLoadingScreenVisible()) return false;
    const slider = document.querySelector('[class*="carousel"], [class*="slider"], [class*="track"]');
    if (!slider) return false;
    const s = getComputedStyle(slider);
    return (
      s.display !== 'none' &&
      s.visibility !== 'hidden' &&
      slider.offsetParent !== null &&
      slider.getBoundingClientRect().height > 40
    );
  }

  /* =========================================================
     1. PROGRESS PERSISTENCE, BADGES & PRINTABLE LAB REPORT
     ========================================================= */
  const Progress = {
    modules: ['eim', 'fdas', 'cctv', 'learning', 'multimeter'],
    data: (() => {
      try {
        return safeJSONParse(localStorage.getItem(STORAGE_KEY) || '{}', {});
      } catch {
        return {};
      }
    })(),

    save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch {
        // Ignore storage quota / privacy-mode errors gracefully
      }
      this.renderBadges();
    },

    complete(moduleId, score = 100) {
      const numericScore = Math.min(100, Math.max(0, Number(score) || 0));
      this.data[moduleId] = {
        completed: true,
        score: Math.max(this.data[moduleId]?.score || 0, numericScore),
        date: new Date().toLocaleDateString('en-PH')
      };
      this.save();
    },

    reset() {
      this.data = {};
      this.save();
    },

    getSummary() {
      const done = this.modules.filter((m) => this.data[m]?.completed).length;
      const total = this.modules.length;
      return { done, total, pct: Math.round((done / total) * 100) };
    },

    renderBadges() {
      let bar = document.getElementById('eim-progress-bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'eim-progress-bar';
        bar.setAttribute('role', 'region');
        bar.setAttribute('aria-label', 'Training progress');
        document.body.appendChild(bar);
      }
      const { done, total, pct } = this.getSummary();
      bar.innerHTML = `
        <div class="eim-progress-row">
          <span class="eim-progress-label">🏆 Progress: <strong>${done}/${total}</strong> (${pct}%)</span>
          <button id="eim-cert-btn" type="button">Lab Report</button>
        </div>
        <div class="eim-progress-track" aria-hidden="true">
          <div class="eim-progress-fill" style="width:${pct}%"></div>
        </div>
      `;
      const certBtn = document.getElementById('eim-cert-btn');
      if (certBtn) certBtn.onclick = () => this.printReport();

      // Immediately respect Menu-only visibility
      this.syncVisibility();
    },

    syncVisibility() {
      const bar = document.getElementById('eim-progress-bar');
      if (!bar) return;
      const show = isMenuVisible();
      bar.classList.toggle('eim-hidden', !show);
      document.body.classList.toggle('eim-on-menu', show);
    },

    printReport() {
      let savedName = 'John Carlo A. Domingo';
      try {
        savedName = localStorage.getItem(STUDENT_KEY) || savedName;
      } catch {}

      const input = prompt('Enter Student Name for the Lab Report:', savedName);
      if (input === null) return; // User clicked Cancel

      const student = escapeHTML(input.trim() || 'Student');
      try {
        localStorage.setItem(STUDENT_KEY, input.trim() || 'Student');
      } catch {}

      const rows =
        Object.entries(this.data)
          .map(
            ([k, v]) => `
            <tr>
              <td>${escapeHTML(k.toUpperCase())}</td>
              <td>${escapeHTML(v.score)}%</td>
              <td>${escapeHTML(v.date)}</td>
            </tr>`
          )
          .join('') || '<tr><td colspan="3">No completed modules yet.</td></tr>';

      const win = window.open('', '_blank', 'width=760,height=640');
      if (!win) {
        alert('Pop-up blocked. Please allow pop-ups for this site to print your Lab Report.');
        return;
      }

      win.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>EIM Virtual Training Report</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; padding: 32px; color: #0f172a; max-width: 720px; margin: auto; }
    h1 { margin: 0 0 6px; font-size: 24px; }
    .sub { margin: 0 0 20px; color: #475569; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th, td { padding: 8px 10px; border: 1px solid #cbd5e1; text-align: left; }
    th { background: #e2e8f0; }
    .meta { line-height: 1.6; }
    .foot { margin-top: 28px; font-size: 12px; color: #64748b; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <h1>Electrical Installation &amp; Maintenance</h1>
  <p class="sub">Virtual Training Environment — Lab Completion Report</p>
  <p class="meta">
    <strong>Trainee:</strong> ${student}<br>
    <strong>Date Generated:</strong> ${new Date().toLocaleDateString('en-PH')}
  </p>
  <table>
    <thead>
      <tr><th>Module</th><th>Best Score</th><th>Completed</th></tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="foot">Reference: Philippine Electrical Code (PEC) · TESDA EIM NC II Training Aid</p>
  <script>window.addEventListener('load', () => window.print());<\/script>
</body>
</html>`);
      win.document.close();
    }
  };

  /* =========================================================
     2. MULTIMETER RANDOM FAULT & ANALOG METER ENGINE
     ========================================================= */
  const FaultEngine = {
    catalog: [
      { id: 'none', name: 'Normal (No Fault)', ohms: 0.4, acv: 230, hint: 'Continuity is good and voltage is within normal range.' },
      { id: 'open_ground', name: 'Open Ground Wire', ohms: Infinity, acv: 230, hint: 'Ground bus to outlet ground pin reads OL / ∞ Ω. Check loose/cut green wire.' },
      { id: 'reversed_ln', name: 'Reversed Line / Neutral', ohms: 0.6, acv: 230, hint: 'Hot (L) and Neutral (N) are swapped at the convenience outlet.' },
      { id: 'high_res', name: 'High-Resistance Loose Terminal', ohms: 48.5, acv: 212, hint: 'Elevated resistance causes voltage drop under load. Tighten terminal screw.' },
      { id: 'no_supply', name: 'Tripped Breaker / Dead Line', ohms: 0.5, acv: 0, hint: 'Confirm MAIN breaker is ON and verify on ACV 250 range.' }
    ],
    activeFault: null,
    fuseBlown: false,
    zeroOffset: 0,

    pickRandom() {
      const idx = Math.floor(Math.random() * this.catalog.length);
      this.activeFault = this.catalog[idx];
      return this.activeFault;
    },

    switchRange(range) {
      if (String(range).startsWith('x')) {
        this.zeroOffset = Number(((Math.random() - 0.5) * 2.2).toFixed(1));
      }
      return this.zeroOffset;
    },

    measure({ range, powerOn, target }) {
      const r = String(range);
      if (powerOn && r.startsWith('x') && target === 'LN') {
        this.fuseBlown = true;
        return { value: 'BLOWN', warning: 'FUSE BLOWN! Never measure live AC voltage on an Ohms (Ω) range.' };
      }
      if (this.fuseBlown && r.startsWith('x')) {
        return { value: 'OL', warning: 'Meter fuse is blown. Replace fuse before resistance testing.' };
      }
      const f = this.activeFault || this.catalog[0];
      if (r === 'ACV250') {
        return { value: powerOn ? f.acv : 0, unit: 'V AC', warning: null };
      }
      if (r.startsWith('x')) {
        if (powerOn) return { value: 'ERR', warning: 'Turn OFF MAIN breaker before measuring resistance!' };
        const reading =
          f.ohms === Infinity
            ? Infinity
            : Math.max(0, Number((f.ohms + this.zeroOffset).toFixed(1)));
        return { value: reading === Infinity ? '∞ (OL)' : reading, unit: 'Ω', warning: null };
      }
      return { value: 0, unit: '', warning: null };
    },

    replaceFuse() {
      this.fuseBlown = false;
    }
  };

  /* =========================================================
     3. PEC WIRE-SIZING & BREAKER VALIDATION ENGINE
     ========================================================= */
  const PECValidator = {
    wireAmpacity: {
      '2.0': 20, // mm² -> A (lighting / general purpose)
      '3.5': 30, // mm² -> A (convenience outlets / small AC)
      '5.5': 40, // mm² -> A (heavy appliances / water heater)
      '8.0': 55  // mm² -> A (main feeder)
    },

    validateCircuit({ wireSizeMm2, breakerAmps, loadWatts, voltage = 230 }) {
      const issues = [];
      const loadAmps = Number((loadWatts / voltage).toFixed(2));
      const maxWireAmps = this.wireAmpacity[String(wireSizeMm2)] || 0;

      if (!maxWireAmps) {
        issues.push(`Unknown wire size (${wireSizeMm2} mm²). Use standard PEC sizes: 2.0, 3.5, 5.5, or 8.0 mm².`);
        return { pass: false, loadAmps, maxWireAmps, issues };
      }
      if (breakerAmps > maxWireAmps) {
        issues.push(`PEC Violation: ${breakerAmps}A breaker is oversized for ${wireSizeMm2} mm² wire (max ${maxWireAmps}A). Risk of overheating.`);
      }
      if (loadAmps > breakerAmps) {
        issues.push(`Thermal Trip: Load current (${loadAmps}A) exceeds ${breakerAmps}A breaker rating.`);
      } else if (loadAmps > breakerAmps * 0.8) {
        issues.push(`PEC Advisory: Load (${loadAmps}A) exceeds 80% continuous rating of ${breakerAmps}A breaker.`);
      }
      return { pass: issues.length === 0, loadAmps, maxWireAmps, issues };
    }
  };

  /* =========================================================
     4. TESDA EIM NC II GUIDED MISSION MODE
     ========================================================= */
  const Missions = [
    { id: 'm1', title: '1. Lighting Branch (SPST)', goal: 'Wire 1 lamp controlled by 1 single-pole switch using 2.0 mm² wire on a 15A/20A breaker.' },
    { id: 'm2', title: '2. Two-Way / 3-Way Switch', goal: 'Control 2 lamps from two separate locations using two 3-way switches and traveler wires.' },
    { id: 'm3', title: '3. Convenience Outlet Circuit', goal: 'Wire 2 duplex convenience outlets in parallel using 3.5 mm² wire with continuous ground (G).' },
    { id: 'm4', title: '4. Grounding Verification', goal: 'Prove meter on ACV 250, turn OFF MAIN, zero the Ω×1 range, and verify <1 Ω to every outlet ground.' }
  ];

  /* =========================================================
     5. UNDO / REDO HISTORY STACK (Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y)
     ========================================================= */
  const History = {
    undoStack: [],
    redoStack: [],
    maxSteps: 40,

    snapshot(state) {
      this.undoStack.push(JSON.stringify(state));
      if (this.undoStack.length > this.maxSteps) this.undoStack.shift();
      this.redoStack = [];
    },

    undo(current) {
      if (!this.undoStack.length) return null;
      this.redoStack.push(JSON.stringify(current));
      return JSON.parse(this.undoStack.pop());
    },

    redo(current) {
      if (!this.redoStack.length) return null;
      this.undoStack.push(JSON.stringify(current));
      return JSON.parse(this.redoStack.pop());
    },

    clear() {
      this.undoStack = [];
      this.redoStack = [];
    }
  };

  /* =========================================================
     6. RESPONSIVE UI UPGRADES (Mobile & PC Optimized)
     ========================================================= */
  function injectStyles() {
    if (document.getElementById('eim-ui-upgrades')) return;
    const style = document.createElement('style');
    style.id = 'eim-ui-upgrades';
    style.textContent = `
      /* Only add bottom clearance when the Menu progress bar is visible */
      body.eim-on-menu {
        padding-bottom: calc(96px + env(safe-area-inset-bottom, 0px)) !important;
      }

      /* Floating Progress Bar (Menu only) */
      #eim-progress-bar {
        position: fixed;
        bottom: calc(14px + env(safe-area-inset-bottom, 0px));
        left: calc(14px + env(safe-area-inset-left, 0px));
        z-index: 9999;
        background: rgba(15, 23, 42, 0.92);
        color: #f8fafc;
        padding: 9px 14px;
        border-radius: 12px;
        border: 1px solid rgba(56, 189, 248, 0.35);
        font: 600 12px/1.3 system-ui, -apple-system, sans-serif;
        display: flex;
        flex-direction: column;
        gap: 6px;
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        min-width: 205px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
        transition: opacity 0.2s ease, transform 0.2s ease;
      }
      .eim-progress-row {
        display: flex;
        gap: 10px;
        align-items: center;
        justify-content: space-between;
      }
      #eim-cert-btn {
        background: #0284c7;
        color: #fff;
        border: 0;
        border-radius: 8px;
        padding: 6px 11px;
        cursor: pointer;
        font-size: 11px;
        font-weight: 600;
        touch-action: manipulation;
        transition: background 0.15s ease, transform 0.1s ease;
      }
      #eim-cert-btn:hover { background: #0369a1; }
      #eim-cert-btn:active { transform: scale(0.96); }
      .eim-progress-track {
        width: 100%;
        height: 4px;
        background: rgba(255, 255, 255, 0.14);
        border-radius: 999px;
        overflow: hidden;
      }
      .eim-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #38bdf8, #f59e0b);
        border-radius: 999px;
        transition: width 0.35s ease;
      }

      /* Scoped Desktop Carousel Arrows */
      .eim-carousel-arrow {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        z-index: 5;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: rgba(11, 24, 48, 0.8);
        color: #fff;
        font-size: 22px;
        line-height: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        touch-action: manipulation;
        transition: background 0.2s, border-color 0.2s, transform 0.2s;
      }
      .eim-carousel-arrow:hover {
        background: rgba(24, 54, 102, 0.95);
        border-color: rgba(255, 193, 7, 0.75);
        transform: translateY(-50%) scale(1.06);
      }
      .eim-carousel-arrow.prev { left: 14px; }
      .eim-carousel-arrow.next { right: 14px; }
      .eim-hidden { display: none !important; }

      /* Version Badge */
      .eim-version-badge {
        position: fixed;
        bottom: calc(14px + env(safe-area-inset-bottom, 0px));
        left: 50%;
        transform: translateX(-50%);
        font-size: 11px;
        color: rgba(255, 255, 255, 0.45);
        letter-spacing: 0.4px;
        pointer-events: none;
        z-index: 999;
        font-family: system-ui, -apple-system, sans-serif;
        white-space: nowrap;
      }

      /* Mobile Optimizations */
      @media (max-width: 640px) {
        .eim-carousel-arrow { display: none !important; }
        .eim-version-badge { display: none !important; }
        #eim-progress-bar {
          left: calc(10px + env(safe-area-inset-left, 0px));
          right: auto;
          min-width: 0;
          padding: 8px 10px;
          font-size: 11px;
          max-width: calc(100vw - 140px);
        }
        #eim-cert-btn {
          padding: 6px 9px;
          min-height: 30px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function setupCarouselAndVisibility() {
    const slider = document.querySelector('[class*="carousel"], [class*="slider"], [class*="track"]');
    let prevBtn = null;
    let nextBtn = null;

    if (slider) {
      const host = slider.parentElement || slider;
      if (getComputedStyle(host).position === 'static') {
        host.style.position = 'relative';
      }

      if (!host.querySelector('.eim-carousel-arrow')) {
        prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'eim-carousel-arrow prev';
        prevBtn.setAttribute('aria-label', 'Previous module');
        prevBtn.innerHTML = '&#8249;';

        nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'eim-carousel-arrow next';
        nextBtn.setAttribute('aria-label', 'Next module');
        nextBtn.innerHTML = '&#8250;';

        const navigate = (dir) => {
          const dots = document.querySelectorAll('[class*="dot"], .carousel-dots button, .pagination button');
          const step = Math.max(280, slider.clientWidth * 0.65);
          slider.scrollBy({ left: dir * step, behavior: 'smooth' });
          if (dots.length) {
            const active = [...dots].findIndex((d) => d.classList.contains('active'));
            const target = active + dir;
            if (target >= 0 && target < dots.length) dots[target].click();
          }
        };

        prevBtn.addEventListener('click', () => navigate(-1));
        nextBtn.addEventListener('click', () => navigate(1));
        host.appendChild(prevBtn);
        host.appendChild(nextBtn);

        // PC Keyboard arrow navigation when menu is visible
        document.addEventListener('keydown', (e) => {
          const tag = e.target?.tagName?.toLowerCase();
          if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;
          if (!isMenuVisible()) return;
          if (e.key === 'ArrowLeft') navigate(-1);
          if (e.key === 'ArrowRight') navigate(1);
        });
      }
    }

    // Sync BOTH carousel arrows and Menu-only Progress Bar visibility
    let rafId = null;
    const syncVisibility = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const show = isMenuVisible();
        if (prevBtn) prevBtn.classList.toggle('eim-hidden', !show);
        if (nextBtn) nextBtn.classList.toggle('eim-hidden', !show);
        Progress.syncVisibility();
      });
    };

    syncVisibility();
    const observer = new MutationObserver(syncVisibility);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden']
    });
  }

  function addVersionBadge() {
    if (document.querySelector('.eim-version-badge')) return;
    const badge = document.createElement('div');
    badge.className = 'eim-version-badge';
    badge.textContent = `EIM Virtual Lab • ${APP_VERSION}`;
    document.body.appendChild(badge);
  }

  /* =========================================================
     7. OFFLINE-FIRST SERVICE WORKER REGISTRATION
     ========================================================= */
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  window.EIMUpgrades = { Progress, FaultEngine, PECValidator, Missions, History };

  const init = () => {
    injectStyles();
    Progress.renderBadges();
    setupCarouselAndVisibility();
    addVersionBadge();

    document.addEventListener('keydown', (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'z') {
        window.dispatchEvent(new CustomEvent(e.shiftKey ? 'eim:redo' : 'eim:undo'));
      } else if (key === 'y') {
        window.dispatchEvent(new CustomEvent('eim:redo'));
      }
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
