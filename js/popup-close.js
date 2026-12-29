/* ==========================================================
   UNIVERSAL POPUP CLOSE CONTROLLER
   Ensures every popup menu, drawer, and modal across EIM,
   FDAS, CCTV, Multimeter, and Hub has a clear Close button
   and can be dismissed via X, backdrop tap, or Escape key.
   ========================================================== */
(() => {
  'use strict';

  function makeCloseBar(title, onClose, idAttr) {
    const bar = document.createElement('div');
    bar.className = 'u-close-bar';
    if (idAttr) bar.dataset.uCloseFor = idAttr;
    const t = document.createElement('span');
    t.className = 'u-close-bar-title';
    t.textContent = title;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'u-close-btn';
    btn.setAttribute('aria-label', 'Close ' + title);
    btn.innerHTML = '✕ Close';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    });
    bar.append(t, btn);
    return bar;
  }

  function makeCornerBtn(label, onClose, idAttr) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'u-close-btn u-corner-close';
    if (idAttr) btn.dataset.uCloseFor = idAttr;
    btn.setAttribute('aria-label', 'Close ' + label);
    btn.innerHTML = '✕';
    btn.title = 'Close';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    });
    return btn;
  }

  function ensureCloseBar(el, title, onClose, key) {
    if (!el || el.querySelector(`.u-close-bar[data-u-close-for="${key}"]`)) return;
    el.prepend(makeCloseBar(title, onClose, key));
  }

  function ensureCornerBtn(el, label, onClose, key) {
    if (!el || el.querySelector(`.u-corner-close[data-u-close-for="${key}"]`)) return;
    el.prepend(makeCornerBtn(label, onClose, key));
  }

  function closeSamplesMenu() {
    const sl = document.getElementById('samplesList');
    if (sl) {
      sl.classList.remove('open');
      sl.style.removeProperty('display');
    }
    const btn = document.getElementById('samplesBtn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (typeof window.toggleSamplesMenu === 'function') {
      try { window.toggleSamplesMenu(false); } catch (e) {}
    }
  }

  function closeSamplePreview() {
    if (typeof window.closeSamplePreview === 'function') {
      try { window.closeSamplePreview(); return; } catch (e) {}
    }
    const sp = document.getElementById('samplePreview');
    if (sp) sp.classList.remove('open');
  }

  function closeAlertModal() {
    if (typeof window.closeAlert === 'function') {
      try { window.closeAlert(); return; } catch (e) {}
    }
    const al = document.getElementById('alert');
    if (al) al.classList.remove('show');
  }

  function closeAsidePanel(aside) {
    if (!aside) return;
    aside.classList.remove('mobile-panel-open');
    if (typeof window.syncDockPanelButtons === 'function') {
      try { window.syncDockPanelButtons(); } catch (e) {}
    }
  }

  function closeToolsPanel() {
    const p = document.getElementById('hubFloatingToolsPanel');
    if (p) p.classList.remove('open');
    const b = document.getElementById('hubFloatingToolsButton');
    if (b) b.setAttribute('aria-expanded', 'false');
  }

  function decorateAll() {
    // 1. EIM Left Components & Right Test Monitor drawers
    const leftAside = document.querySelector('main > aside:not(.right)');
    if (leftAside) {
      ensureCloseBar(leftAside, 'Components & Layout', () => closeAsidePanel(leftAside), 'leftAside');
    }
    const rightAside = document.getElementById('testMonitorPanel');
    if (rightAside) {
      ensureCloseBar(rightAside, 'Test Monitor', () => closeAsidePanel(rightAside), 'testMonitorPanel');
    }

    // 2. EIM Samples popup menu (#samplesList only; #eimSamples is a trigger button)
    const sl = document.getElementById('samplesList');
    if (sl) {
      ensureCloseBar(sl, 'Sample Circuits', closeSamplesMenu, 'samplesList');
    }

    // 3. EIM Sample Preview dialog
    const spBox = document.querySelector('#samplePreview .sp-box');
    if (spBox) {
      ensureCloseBar(spBox, 'Circuit Preview', closeSamplePreview, 'samplePreview');
    }

    // 4. EIM Alert / Test Result dialog
    const alertBox = document.getElementById('alertBox');
    if (alertBox) {
      ensureCornerBtn(alertBox, 'Result', closeAlertModal, 'alertBox');
    }

    // 5. Landscape rotate prompt
    const lpCard = document.querySelector('#landscapePrompt .prompt-card');
    if (lpCard) {
      ensureCornerBtn(lpCard, 'Rotate Prompt', () => {
        window.landscapeDismissed = true;
        document.getElementById('landscapePrompt')?.classList.remove('visible');
      }, 'landscapePrompt');
    }

    // 6. EIM V2 Modal (Labs / BOM / Certificate)
    const v2Card = document.getElementById('v2ModalCard');
    if (v2Card) {
      ensureCloseBar(v2Card, 'Simulator Panel', () => {
        document.getElementById('v2Modal')?.classList.remove('open');
      }, 'v2ModalCard');
    }

    // 7. EIM V2 Selection Inspector chip: add compact X close button
    const insp = document.getElementById('v2Inspector');
    if (insp && insp.classList.contains('open') && !insp.querySelector('.u-insp-close')) {
      const xb = document.createElement('button');
      xb.type = 'button';
      xb.className = 'u-insp-close';
      xb.setAttribute('aria-label', 'Close inspector');
      xb.textContent = '✕';
      xb.onclick = (e) => {
        e.stopPropagation();
        insp.classList.remove('open');
        try {
          if (typeof selected !== 'undefined') selected = null;
          if (typeof selectedWireIndex !== 'undefined') selectedWireIndex = null;
          if (typeof render === 'function') render();
        } catch (err) {}
      };
      insp.appendChild(xb);
    }

    // 8. FDAS & CCTV Simulator (#sysLab) popups: #labTools, #sMon, #labSamples, #camWin
    const labTools = document.getElementById('labTools');
    if (labTools) {
      ensureCloseBar(labTools, 'Devices & Tools', () => labTools.classList.remove('open'), 'labTools');
    }
    const sMon = document.getElementById('sMon');
    if (sMon) {
      ensureCloseBar(sMon, 'Panel & Monitor', () => sMon.classList.remove('open'), 'sMon');
    }
    const labSamples = document.getElementById('labSamples');
    if (labSamples) {
      ensureCloseBar(labSamples, 'Sample Diagrams', () => labSamples.remove(), 'labSamples');
    }
    const camBar = document.getElementById('camBar');
    if (camBar && !camBar.querySelector('.u-cam-close')) {
      const cb = makeCornerBtn('Camera View', () => {
        document.getElementById('camWin')?.classList.remove('open');
      }, 'camWin');
      cb.classList.remove('u-corner-close');
      cb.classList.add('u-cam-close');
      cb.style.position = 'static';
      camBar.appendChild(cb);
    }

    // 9. Multimeter Procedure / Help modal (#mModal)
    const mCard = document.getElementById('mModalCard');
    if (mCard) {
      ensureCloseBar(mCard, 'Multimeter Guide', () => {
        document.getElementById('mModal')?.classList.remove('open');
      }, 'mModalCard');
    }

    // 10. Mode chooser (#modeBox) & Feedback box (#fbBox)
    const modeBox = document.getElementById('modeBox');
    if (modeBox) {
      const inner = modeBox.firstElementChild || modeBox;
      ensureCloseBar(inner, 'Choose Mode', () => modeBox.classList.remove('open'), 'modeBox');
    }
    const fbBox = document.getElementById('fbBox');
    if (fbBox) {
      const inner = fbBox.firstElementChild || fbBox;
      ensureCloseBar(inner, 'Feedback', () => fbBox.classList.remove('open'), 'fbBox');
    }

    // 11. Tutorial box (#tutBox)
    const tutCard = document.getElementById('tutCard') || document.querySelector('#tutBox > div');
    if (tutCard) {
      ensureCloseBar(tutCard, 'Tutorial', () => {
        const closeBtn = document.getElementById('tutClose');
        if (closeBtn) closeBtn.click();
        else document.getElementById('tutBox')?.classList.remove('open');
      }, 'tutBox');
    }

    // 12. Ensure #hubFloatingToolsPanel close button ALWAYS closes immediately
    const hubPanel = document.getElementById('hubFloatingToolsPanel');
    const hubClose = document.getElementById('hubToolsClose');
    if (hubPanel && !hubClose) {
      ensureCloseBar(hubPanel, 'Tools', closeToolsPanel, 'hubFloatingToolsPanel');
    } else if (hubClose && !hubClose.dataset.uWired) {
      hubClose.dataset.uWired = '1';
      hubClose.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        closeToolsPanel();
      }, true);
    }

    // 13. Ensure EIM V2 action bar includes a direct FormSubmit Feedback button
    const v2Bar = document.getElementById('v2ActionBar');
    if (v2Bar && !v2Bar.querySelector('#v2FeedbackBtn')) {
      const fb = document.createElement('button');
      fb.type = 'button';
      fb.id = 'v2FeedbackBtn';
      fb.title = 'Report a bug or suggest a feature (FormSubmit)';
      fb.textContent = '💬 Feedback';
      fb.addEventListener('click', (e) => {
        e.preventDefault();
        if (typeof window.openFeedback === 'function') window.openFeedback();
        else document.getElementById('fbBox')?.classList.add('open');
      });
      v2Bar.appendChild(fb);
    }
  }

  // Backdrop click dismissal for modal overlays
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.id) return;
    if (t.id === 'alert') closeAlertModal();
    else if (t.id === 'samplePreview') closeSamplePreview();
    else if (t.id === 'mModal') t.classList.remove('open');
    else if (t.id === 'modeBox') t.classList.remove('open');
    else if (t.id === 'fbBox') t.classList.remove('open');
    else if (t.id === 'leaveBox') t.classList.remove('open');
    else if (t.id === 'vidBox') {
      const vc = document.getElementById('vidClose');
      if (vc) vc.click(); else t.classList.remove('open');
    } else if (t.id === 'tutBox') {
      const tc = document.getElementById('tutClose');
      if (tc) tc.click(); else t.classList.remove('open');
    }
  });

  // Escape key closes the topmost open popup menu across all simulators
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const closeOrder = [
      () => { const el = document.getElementById('leaveBox'); if (el?.classList.contains('open')) { el.classList.remove('open'); return true; } },
      () => { const el = document.getElementById('vidBox'); if (el?.classList.contains('open')) { document.getElementById('vidClose')?.click(); return true; } },
      () => { const el = document.getElementById('alert'); if (el?.classList.contains('show')) { closeAlertModal(); return true; } },
      () => { const el = document.getElementById('samplePreview'); if (el?.classList.contains('open')) { closeSamplePreview(); return true; } },
      () => { const el = document.getElementById('v2Modal'); if (el?.classList.contains('open')) { el.classList.remove('open'); return true; } },
      () => { const el = document.getElementById('mModal'); if (el?.classList.contains('open')) { el.classList.remove('open'); return true; } },
      () => { const el = document.getElementById('modeBox'); if (el?.classList.contains('open')) { el.classList.remove('open'); return true; } },
      () => { const el = document.getElementById('fbBox'); if (el?.classList.contains('open')) { el.classList.remove('open'); return true; } },
      () => { const el = document.getElementById('labSamples'); if (el) { el.remove(); return true; } },
      () => { const el = document.getElementById('samplesList'); if (el?.classList.contains('open')) { closeSamplesMenu(); return true; } },
      () => { const el = document.getElementById('labTools'); if (el?.classList.contains('open')) { el.classList.remove('open'); return true; } },
      () => { const el = document.getElementById('sMon'); if (el?.classList.contains('open')) { el.classList.remove('open'); return true; } },
      () => { const el = document.getElementById('camWin'); if (el?.classList.contains('open')) { el.classList.remove('open'); return true; } },
      () => { const el = document.getElementById('hubFloatingToolsPanel'); if (el?.classList.contains('open')) { closeToolsPanel(); return true; } },
      () => { const el = document.querySelector('main > aside.mobile-panel-open'); if (el) { closeAsidePanel(el); return true; } },
      () => { const el = document.getElementById('mFindPane'); if (el?.classList.contains('open')) { el.classList.remove('open'); return true; } },
      () => { const el = document.getElementById('tutBox'); if (el?.classList.contains('open')) { document.getElementById('tutClose')?.click(); return true; } }
    ];
    for (const fn of closeOrder) { if (fn()) break; }
  });

  // Guarantee #hubToolsClose & #fbClose respond on first tap even if other handlers intercept
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#hubToolsClose')) {
      e.preventDefault();
      e.stopPropagation();
      closeToolsPanel();
    } else if (t.closest('#fbClose')) {
      e.preventDefault();
      e.stopPropagation();
      document.getElementById('fbBox')?.classList.remove('open');
    } else if (t.closest('.u-close-btn')) {
      // let button's own handler run cleanly
      return;
    }
  }, true);

  // Re-check dynamically created popups (e.g., #labSamples, #v2ModalCard, #v2Inspector)
  const obs = new MutationObserver((muts) => {
    // Only re-decorate when relevant elements/classes change, avoid self-loop
    if (muts.every(m => m.target?.classList?.contains('u-close-bar'))) return;
    requestAnimationFrame(decorateAll);
  });
  function init() {
    decorateAll();
    obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* FDAS / CCTV fixes. Load this LAST, after ui-enhancements.js and popup-close.js */
(() => {
  'use strict';
  const start = () => {
    const $ = id => document.getElementById(id);
    const lab = $('sysLab');
    if (!lab || $('labModes')) return;

    const css = document.createElement('style');
    css.textContent = `
/* closed popups stay closed, whatever older CSS says */
#labTools:not(.open),#sMon:not(.open),#camWin:not(.open),#samplesList:not(.open),
#samplePreview:not(.open),#v2Modal:not(.open),#labModes:not(.open){display:none!important}

/* meter-style dock */
#sysLab #labBar{position:fixed!important;left:0!important;right:0!important;bottom:0!important;top:auto!important;
  z-index:40;display:flex!important;gap:6px;margin:0!important;overflow-x:auto;
  padding:8px 8px calc(8px + env(safe-area-inset-bottom,0px))!important;
  background:#17232e!important;border-top:3px solid #f2b705;box-sizing:border-box}
#sysLab #labBar>button{flex:1 0 64px!important;position:static!important;min-height:52px;margin:0!important;padding:4px 6px!important;
  font:700 12px/1.25 system-ui,sans-serif;color:#eef4f8!important;background:#2b3d4d!important;
  border:1px solid #47627a!important;border-bottom:4px solid #0b1218!important;border-radius:10px!important;
  touch-action:manipulation}
#sysLab #labBar>button:active{transform:translateY(2px);border-bottom-width:2px!important}
#sysLab #labBar>#sTest{background:#f2b705!important;color:#17232e!important}
#sysLab #labBar>button:focus-visible{outline:3px solid #7dd3fc}

/* panels open as sheets above the dock */
#sysLab #labTools.open,#sysLab #sMon.open{display:block!important;position:fixed!important;left:0!important;right:0!important;top:auto!important;
  bottom:calc(76px + env(safe-area-inset-bottom,0px))!important;width:auto!important;max-width:560px;margin:0 auto!important;
  height:auto!important;max-height:60vh!important;overflow-y:auto!important;z-index:45;transform:none!important}
#sysLab #labTools.open{padding:0 10px 10px!important;background:#17232e!important;color:#eef4f8;border-radius:14px 14px 0 0}
#labTools button{min-height:44px;margin:3px!important;touch-action:manipulation}
#labTools .u-close-bar,#sMon .u-close-bar{position:sticky;top:0;z-index:2}
.u-close-btn{min-width:44px;min-height:44px;touch-action:manipulation;cursor:pointer}
#sysLab #labZoom{bottom:calc(84px + env(safe-area-inset-bottom,0px))!important}
#sysLab{padding-bottom:calc(76px + env(safe-area-inset-bottom,0px))!important;box-sizing:border-box}

/* mode chooser */
#labModes{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,14,20,.75)}
#labModes>div{width:100%;max-width:360px;display:grid;gap:8px;padding:16px;background:#17232e;color:#eef4f8;border:2px solid #f2b705;border-radius:16px}
#labModes button{min-height:56px;padding:8px 12px;text-align:left;font:700 15px system-ui,sans-serif;color:#eef4f8;background:#2b3d4d;border:1px solid #47627a;border-radius:10px}
#labModes small{display:block;font-weight:400;opacity:.8}`;
    document.head.appendChild(css);

    const bar = $('labBar'), toolsBtn = $('labToolsBtn'), tools = $('labTools');
    if (bar && toolsBtn) bar.prepend(toolsBtn);
    const closeSheets = () => ['labTools', 'sMon'].forEach(id => $(id)?.classList.remove('open'));

    // After picking a component or cable, close the sheet so the board is visible
    tools?.addEventListener('click', e => {
      if (e.target.closest('[data-add],[data-w]')) setTimeout(closeSheets, 0);
    });

    const box = document.createElement('div');
    box.id = 'labModes';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Choose mode');
    box.innerHTML = `<div><strong>Choose a mode</strong>
<button type="button" data-mode="practice">Practice wiring<small>Components are placed. You connect the cables.</small></button>
<button type="button" data-mode="free">Free wiring<small>Empty board. Add your own components.</small></button>
<button type="button" data-mode="sample">Sample diagrams<small>Load a working system to study.</small></button>
<button type="button" data-mode="">✕ Close</button></div>`;
    lab.appendChild(box);
    box.addEventListener('click', e => {
      e.stopPropagation();
      const b = e.target.closest('button');
      if (!b && e.target !== box) return;
      box.classList.remove('open');
      if (b?.dataset.mode === 'free') window.labFree?.();
      if (b?.dataset.mode === 'sample') $('sSample')?.click();
    });

    const openLab = window.scrollToBasicSimulator;
    window.scrollToBasicSimulator = function () {
      openLab.apply(this, arguments);
      $('labSamples')?.remove();
      closeSheets();
      box.classList.add('open');
    };
    $('sBack')?.addEventListener('click', () => { box.classList.remove('open'); closeSheets(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') box.classList.remove('open'); });
  };
  if (document.readyState === 'complete') start();
  else addEventListener('load', start);
})();

/* Backup: any X / Close button always hides its popup */
(() => {
  const POPUPS = '#labTools,#sMon,#camWin,#labSamples,#labModes,#samplesList,#samplePreview,#alert,#v2Modal,#v2Inspector,#mModal,#mFindPane,#modeBox,#fbBox,#tutBox,#vidBox,#leaveBox,#landscapePrompt,#hubFloatingToolsPanel,main > aside,[role="dialog"]';
  const style = document.createElement('style');
  style.textContent = '[data-force-closed]{display:none!important}';
  document.head.appendChild(style);
  window.addEventListener('click', e => {
    const b = e.target.closest?.('button,[role="button"],[class*="close"],[id*="Close"]');
    if (!b) return;
    const isClose = /^\s*[✕✖×❌]/.test(b.textContent) || /close/i.test(b.id + ' ' + b.getAttribute('class') + ' ' + b.getAttribute('aria-label'));
    const pop = isClose && b.parentElement?.closest(POPUPS);
    if (!pop) return;
    setTimeout(() => {
      pop.classList.remove('open', 'show', 'visible', 'mobile-panel-open');
      if (!pop.getClientRects().length) return;
      pop.setAttribute('data-force-closed', '');
      setTimeout(() => new MutationObserver((m, o) => {
        pop.removeAttribute('data-force-closed');
        o.disconnect();
      }).observe(pop, { attributes: true, attributeFilter: ['class', 'style'] }), 50);
    }, 60);
  }, true);
})();

/* EIM layout: nothing covers the board, and components never overlap */
(() => {
  const $ = id => document.getElementById(id);
  const st = document.createElement('style');
  st.textContent = 'body.pop-up #simWireFab,body.pop-up #v2Inspector,body.pop-up :has(> #zoomLabel){visibility:hidden!important}';
  document.head.appendChild(st);
  const hit = (a, b) => a.width && b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

  function layout() {
    const up = ['hubFloatingToolsPanel', 'samplesList', 'samplePreview'].some(i => $(i)?.classList.contains('open')) || $('alert')?.classList.contains('show');
    document.body.classList.toggle('pop-up', !!up);
    const menu = $('menuBar'), bar = $('v2ActionBar'), wrap = $('boardWrap'), fab = $('simWireFab'), insp = $('v2Inspector');
    if (!wrap || !wrap.getClientRects().length) return;
    const portrait = innerHeight > innerWidth && innerWidth <= 900;
    if (menu && bar) {
      const old = parseFloat(bar.style.marginTop) || 0;
      const m = menu.getBoundingClientRect(), r = bar.getBoundingClientRect();
      const need = portrait && m.left < r.right && m.right > r.left ? Math.max(0, m.bottom + 6 - (r.top - old)) : 0;
      if (Math.abs(need - old) > 1) bar.style.marginTop = need + 'px';
    }
    if (portrait && fab?.getClientRects().length) {
      const h = Math.max(200, fab.getBoundingClientRect().top - wrap.getBoundingClientRect().top - 8) + 'px';
      if (wrap.style.height !== h) ['height', 'max-height', 'min-height'].forEach(p => wrap.style.setProperty(p, h, 'important'));
      if (insp) Object.entries({ left: '8px', right: 'auto', top: wrap.getBoundingClientRect().bottom + 8 + 'px', bottom: 'auto', transform: 'none', 'max-width': fab.getBoundingClientRect().left - 90 + 'px', 'flex-wrap': 'wrap' })
        .forEach(([p, v]) => insp.style.setProperty(p, v, 'important'));
    } else ['height', 'max-height', 'min-height'].forEach(p => wrap.style.removeProperty(p));
  }
  setInterval(layout, 200);

  // Tapping the board closes menus
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest?.('#boardWrap')) return;
    $('hubFloatingToolsPanel')?.classList.remove('open');
    $('samplesList')?.classList.remove('open');
  }, true);

  // Move a component to the nearest free spot
  const box = (c, x = c.x, y = c.y) => ({ left: x - 25, right: x + c.w + 25, top: y - 20, bottom: y + c.h + (c.type === 'panel' ? 80 : 20) });
  const size = b => ({ ...b, width: b.right - b.left });
  function place(c) {
    const others = components.filter(o => o !== c).map(o => size(box(o)));
    const free = (x, y) => !others.some(o => hit(size(box(c, x, y)), o));
    if (free(c.x, c.y)) return;
    let best, dist = Infinity;
    for (let x = 40; x <= 2360 - c.w; x += 20)
      for (let y = 40; y <= 1500 - c.h; y += 20) {
        const d = Math.hypot(x - c.x, y - c.y);
        if (d < dist && free(x, y)) { best = [x, y]; dist = d; }
      }
    if (best) [c.x, c.y] = best;
  }
  const add = window.addComponent;
  window.addComponent = function () {
    const n = components.length;
    add.apply(this, arguments);
    components.slice(n).forEach(place);
    render();
  };
  let before;
  window.addEventListener('pointerdown', () => { before = new Map(components.map(c => [c, c.x + ',' + c.y])); }, true);
  window.addEventListener('pointerup', () => setTimeout(() => {
    const moved = components.filter(c => before?.has(c) && before.get(c) !== c.x + ',' + c.y);
    if (moved.length) { moved.forEach(place); render(); }
  }, 30), true);
})();

/* Side panels: Close works on every screen size, with buttons to reopen */
(() => {
  const panels = () => [...document.querySelectorAll('main > aside')];
  const shown = a => a.getClientRects().length > 0;
  function hide(a) {
    a.classList.remove('mobile-panel-open');
    a.style.setProperty('display', 'none', 'important');
  }
  function toggle(a) {
    if (shown(a)) return hide(a);
    panels().forEach(o => o.classList.remove('mobile-panel-open'));
    a.style.removeProperty('display');
    if (!shown(a)) a.classList.add('mobile-panel-open');
    const d = a.querySelector('details');
    if (d) d.open = true;
  }
  window.addEventListener('click', e => {
    const x = e.target.closest?.('main > aside > .u-close-bar .u-close-btn');
    if (!x) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    hide(x.closest('aside'));
  }, true);
  addEventListener('load', () => {
    const bar = document.getElementById('v2ActionBar');
    if (!bar) return;
    const [left, right] = panels();
    [[right, '📟 Monitor'], [left, '🧰 Components']].forEach(([a, label]) => {
      if (!a) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.onclick = () => toggle(a);
      bar.prepend(b);
    });
  });
})();

/* Floating buttons must not sit on top of an open side panel */
(() => {
  const st = document.createElement('style');
  const open = 'body:has(main > aside.mobile-panel-open)';
  st.textContent = ['#menuBar', '#simWireFab', '#v2Inspector', '#hubFloatingToolsButton', ':has(> #zoomLabel)']
    .map(s => open + ' ' + s).join(',') + '{visibility:hidden!important}';
  document.head.appendChild(st);
})();
