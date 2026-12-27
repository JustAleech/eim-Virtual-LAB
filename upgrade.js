/* upgrades.js — Electrical Learning System Upgrade Pack */
(() => {
  'use strict';

  const STORAGE_KEY = 'eim_vte_progress_v1';

  /* =========================================================
     1. PROGRESS PERSISTENCE, BADGES & PRINTABLE LAB REPORT
     ========================================================= */
  const Progress = {
    data: JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'),
    save() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      this.renderBadges();
    },
    complete(moduleId, score = 100) {
      this.data[moduleId] = {
        completed: true,
        score: Math.max(this.data[moduleId]?.score || 0, score),
        date: new Date().toLocaleDateString('en-PH')
      };
      this.save();
    },
    getSummary() {
      const modules = ['eim', 'fdas', 'cctv', 'learning', 'multimeter'];
      const done = modules.filter(m => this.data[m]?.completed).length;
      return { done, total: modules.length, pct: Math.round((done / modules.length) * 100) };
    },
    renderBadges() {
      let bar = document.getElementById('eim-progress-bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'eim-progress-bar';
        bar.style.cssText = 'position:fixed;bottom:14px;left:14px;z-index:9999;background:rgba(15,23,42,.92);color:#f8fafc;padding:8px 14px;border-radius:12px;border:1px solid rgba(56,189,248,.35);font:600 12px/1.3 system-ui,sans-serif;display:flex;gap:10px;align-items:center;backdrop-filter:blur(6px);';
        document.body.appendChild(bar);
      }
      const { done, total, pct } = this.getSummary();
      bar.innerHTML = `
        <span>🏆 Progress: ${done}/${total} (${pct}%)</span>
        <button id="eim-cert-btn" style="background:#0284c7;color:#fff;border:0;border-radius:8px;padding:4px 9px;cursor:pointer;font-size:11px;">Lab Report</button>
      `;
      document.getElementById('eim-cert-btn').onclick = () => this.printReport();
    },
    printReport() {
      const student = prompt('Enter Student Name for the Lab Report:', 'John Carlo A. Domingo') || 'Student';
      const rows = Object.entries(this.data)
        .map(([k, v]) => `<tr><td style="padding:6px;border:1px solid #cbd5e1;text-transform:uppercase">${k}</td><td style="padding:6px;border:1px solid #cbd5e1">${v.score}%</td><td style="padding:6px;border:1px solid #cbd5e1">${v.date}</td></tr>`)
        .join('') || '<tr><td colspan="3" style="padding:6px;border:1px solid #cbd5e1">No completed modules yet.</td></tr>';
      const win = window.open('', '_blank', 'width=700,height=600');
      win.document.write(`
        <title>EIM Virtual Training Report</title>
        <body style="font-family:system-ui,sans-serif;padding:32px;color:#0f172a">
          <h1 style="margin:0 0 6px">Electrical Installation & Maintenance</h1>
          <p style="margin:0 0 20px;color:#475569">Virtual Training Environment — Lab Completion Report</p>
          <p><strong>Trainee:</strong> ${student}<br><strong>Date Generated:</strong> ${new Date().toLocaleDateString('en-PH')}</p>
          <table style="width:100%;border-collapse:collapse;margin-top:16px">
            <thead><tr style="background:#e2e8f0"><th style="padding:6px;border:1px solid #cbd5e1;text-align:left">Module</th><th style="padding:6px;border:1px solid #cbd5e1;text-align:left">Best Score</th><th style="padding:6px;border:1px solid #cbd5e1;text-align:left">Completed</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          <p style="margin-top:28px;font-size:12px;color:#64748b">Reference: Philippine Electrical Code (PEC) · TESDA EIM NC II Training Aid</p>
          <script>window.print();<\/script>
        </body>
      `);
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
      if (powerOn && String(range).startsWith('x') && target === 'LN') {
        this.fuseBlown = true;
        return { value: 'BLOWN', warning: 'FUSE BLOWN! Never measure live AC voltage on an Ohms (Ω) range.' };
      }
      if (this.fuseBlown && String(range).startsWith('x')) {
        return { value: 'OL', warning: 'Meter fuse is blown. Replace fuse before resistance testing.' };
      }
      const f = this.activeFault || this.catalog[0];
      if (range === 'ACV250') {
        return { value: powerOn ? f.acv : 0, unit: 'V AC', warning: null };
      }
      if (String(range).startsWith('x')) {
        if (powerOn) return { value: 'ERR', warning: 'Turn OFF MAIN breaker before measuring resistance!' };
        const reading = f.ohms === Infinity ? Infinity : Math.max(0, Number((f.ohms + this.zeroOffset).toFixed(1)));
        return { value: reading === Infinity ? '∞ (OL)' : reading, unit: 'Ω', warning: null };
      }
      return { value: 0, unit: '', warning: null };
    },
    replaceFuse() { this.fuseBlown = false; }
  };

  /* =========================================================
     3. PEC WIRE-SIZING & BREAKER VALIDATION ENGINE
     ========================================================= */
  const PECValidator = {
    wireAmpacity: {
      '2.0': 20,  // mm² -> A (lighting / general purpose)
      '3.5': 30,  // mm² -> A (convenience outlets / small AC)
      '5.5': 40,  // mm² -> A (heavy appliances / water heater)
      '8.0': 55   // mm² -> A (main feeder)
    },
    validateCircuit({ wireSizeMm2, breakerAmps, loadWatts, voltage = 230 }) {
      const issues = [];
      const loadAmps = Number((loadWatts / voltage).toFixed(2));
      const maxWireAmps = this.wireAmpacity[String(wireSizeMm2)] || 0;

      if (!maxWireAmps) {
        issues.push(`Unknown wire size (${wireSizeMm2} mm²). Use standard PEC sizes: 2.0, 3.5, 5.5, or 8.0 mm².`);
        return { pass: false, loadAmps, issues };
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
     5. UNDO / REDO HISTORY STACK (Ctrl+Z / Ctrl+Y)
     ========================================================= */
  const History = {
    undoStack: [],
    redoStack: [],
    snapshot(state) {
      this.undoStack.push(JSON.stringify(state));
      if (this.undoStack.length > 40) this.undoStack.shift();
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
    }
  };

  /* =========================================================
     6. OFFLINE-FIRST SERVICE WORKER REGISTRATION
     ========================================================= */
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  window.EIMUpgrades = { Progress, FaultEngine, PECValidator, Missions, History };

  window.addEventListener('DOMContentLoaded', () => {
    Progress.renderBadges();
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        window.dispatchEvent(new CustomEvent(e.shiftKey ? 'eim:redo' : 'eim:undo'));
      }
    });
  });
})();