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
    if (!lab) return;

    const css = document.createElement('style');
    css.textContent = `
/* closed popups stay closed, whatever older CSS says */
#labTools:not(.open),#sMon:not(.open),#camWin:not(.open),#samplesList:not(.open),
#samplePreview:not(.open),#v2Modal:not(.open),#labModes:not(.open){display:none!important}

/* mode chooser */
#labModes{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,14,20,.75)}
#labModes>div{width:100%;max-width:360px;display:grid;gap:8px;padding:16px;background:#17232e;color:#eef4f8;border:2px solid #f2b705;border-radius:16px}
#labModes button{min-height:56px;padding:8px 12px;text-align:left;font:700 15px system-ui,sans-serif;color:#eef4f8;background:#2b3d4d;border:1px solid #47627a;border-radius:10px}
#labModes small{display:block;font-weight:400;opacity:.8}`;
    document.head.appendChild(css);

    const bar = $('labBar'), toolsBtn = $('labToolsBtn'), tools = $('labTools');
    const closeSheets = () => ['labTools', 'sMon'].forEach(id => $(id)?.classList.remove('open'));

    // After picking a component or cable, close the sheet so the board is visible
    tools?.addEventListener('click', e => {
      if (e.target.closest('[data-add],[data-w]')) setTimeout(closeSheets, 0);
    });

    const openLab = window.scrollToBasicSimulator;
    window.scrollToBasicSimulator = function () {
      openLab.apply(this, arguments);
      $('labSamples')?.remove();
      closeSheets();
    };
    $('sBack')?.addEventListener('click', () => { $('modeBox')?.classList.remove('open'); closeSheets(); });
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

/* Free wiring hides Samples in every simulator */
(() => {
  const st = document.createElement('style');
  st.textContent = '#modeBox.open{z-index:2147483000!important}body.free-eim #samplesBtn,body.free-eim #eimSamples,body.free-eim #samplesList,#sysLab.free-lab #sSample,#sysLab.free-lab #labSamples{display:none!important}';
  document.head.appendChild(st);
  addEventListener('load', () => {
    const $ = id => document.getElementById(id);
    // EIM: show the Practice / Free wiring chooser when the lab opens
    const launch = window.launchEIMLab;
    window.launchEIMLab = function () {
      launch.apply(this, arguments);
      $('modeBox')?.classList.add('open');
    };
    $('modeFree')?.addEventListener('click', () => {
      document.body.classList.add('free-eim');
      $('samplesList')?.classList.remove('open');
    });
    $('modePractice')?.addEventListener('click', () => document.body.classList.remove('free-eim'));
    // FDAS and CCTV use the same chooser as EIM
    const modeBox = $('modeBox');
    let forLab = false;
    const open = window.scrollToBasicSimulator;
    window.scrollToBasicSimulator = function () {
      $('sysLab').classList.remove('free-lab');
      open.apply(this, arguments);
      forLab = true;
      modeBox?.classList.add('open');
    };
    const launchEim = window.launchEIMLab;
    window.launchEIMLab = function () {
      forLab = false;
      launchEim.apply(this, arguments);
    };
    modeBox?.addEventListener('click', e => {
      const b = e.target.closest('#modePractice,#modeFree');
      if (!b || !forLab) return;
      e.stopPropagation(); // keep the EIM board untouched
      modeBox.classList.remove('open');
      if (b.id === 'modeFree') {
        window.labFree();
        $('sysLab').classList.add('free-lab');
      }
    }, true);
  });
})();

/* Components & Layout: compact text and buttons, and the panel scrolls */
(() => {
  const P = 'html body:not(.app-hidden) > main > aside';
  const st = document.createElement('style');
  st.textContent = `
${P}{overflow-y:auto!important;overscroll-behavior:contain;touch-action:pan-y;padding:8px!important}
${P}:not(.right) .palette{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(96px,1fr))!important;gap:5px!important}
${P}:not(.right) .palette button{min-height:44px!important;padding:3px 4px!important;font-size:11px!important;line-height:1.15!important;border-radius:10px!important}
${P}:not(.right) .palette button strong{display:block;font-size:14px!important;line-height:1.1!important}
${P}:not(.right) summary{font-size:12px!important;padding:4px 0!important}
${P}:not(.right) details>button{min-height:40px!important;padding:4px 8px!important;font-size:12px!important;margin:0 0 5px!important}
${P}:not(.right) .small{font-size:11px!important}`;
  document.head.appendChild(st);
})();

/* Desktop: toolbar on its own row, board takes all the remaining space */
(() => {
  const M = 'html body.v2-desktop-wide:not(.app-hidden) main';
  const st = document.createElement('style');
  st.textContent = `
${M}{display:grid!important;grid-template-columns:auto minmax(0,1fr) auto!important;grid-template-rows:minmax(0,1fr)!important}
${M} > section.center{grid-column:2!important;grid-row:1!important;display:flex!important;flex-direction:column!important;min-width:0!important;min-height:0!important;width:auto!important;height:auto!important}
${M} > aside{grid-column:1!important;grid-row:1!important;width:230px!important;min-height:0!important;height:auto!important}
${M} > aside.right{grid-column:3!important;width:290px!important}
${M} > section.center > .mobile-howto,body.v2-desktop-wide #menuBar{display:none!important}
${M} #v2ActionBar{flex:0 0 auto!important}
${M} #boardWrap{flex:1 1 0!important;width:auto!important;height:auto!important;min-height:0!important;max-height:none!important}`;
  document.head.appendChild(st);
  // Refit the drawing whenever the board area changes size
  addEventListener('load', () => {
    const tut = document.getElementById('eimTut'), samples = document.getElementById('samplesBtn');
    if (tut && samples && document.body.classList.contains('v2-desktop-wide'))
      (document.getElementById('v2ActionBar') || samples.parentElement).append(tut);
    const wrap = document.getElementById('boardWrap');
    let t;
    if (wrap && window.ResizeObserver) new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (wrap.clientWidth < 100 || !components.length) return;
        // zoom so the whole circuit fills the board area
        const x = Math.min(...components.map(c => c.x)) - 60, y = Math.min(...components.map(c => c.y)) - 40;
        const X = Math.max(...components.map(c => c.x + c.w)) + 60, Y = Math.max(...components.map(c => c.y + c.h)) + 90;
        boardZoom = Math.max(.32, Math.min(1.4, wrap.clientWidth / (X - x), wrap.clientHeight / (Y - y)));
        updateZoom();
        wrap.scrollLeft = Math.max(0, x * boardZoom);
        wrap.scrollTop = Math.max(0, y * boardZoom);
      }, 150);
    }).observe(wrap);
  });
})();

/* Choose mode: solid background, and Close goes back to the menu */
(() => {
  const st = document.createElement('style');
  st.textContent = '#modeBox.open{background:#07111f!important;backdrop-filter:none!important}#modeBox.open > *,#modeBox.open .u-close-bar{opacity:1!important}#modeBox.open > div{background:#0f2138!important}';
  document.head.appendChild(st);
  window.addEventListener('click', e => {
    const box = document.getElementById('modeBox');
    if (!box || !(e.target === box || e.target.closest?.('#modeBox .u-close-btn'))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    box.classList.remove('open');
    const lab = document.getElementById('sysLab');
    if (lab?.classList.contains('open')) document.getElementById('sBack').onclick?.();
    window.showWelcome?.();
  }, true);
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !document.getElementById('modeBox')?.classList.contains('open')) return;
    e.stopImmediatePropagation();
    document.querySelector('#modeBox .u-close-btn')?.click();
  }, true);
})();

/* Loading starts only after a mode is selected */
window.addEventListener('click', e => {
  if (!e.target.closest?.('#modePractice,#modeFree')) return;
  const inLab = document.getElementById('sysLab')?.classList.contains('open');
  window.simLoading?.(inLab ? (window.currentLearningKey === 'cctv' ? 'cctv' : 'fire') : 'eim');
}, true);

/* Auto fit the menu and simulators; no highlighting in the installed app */
(() => {
  const st = document.createElement('style');
  st.textContent = `
#welcomeScreen{overflow-x:hidden!important}
#welcomeScreen .welcome-wrap{box-sizing:border-box}
@media (display-mode:standalone),(display-mode:fullscreen),(display-mode:minimal-ui){
  body,body *{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important;-webkit-tap-highlight-color:transparent!important}
  body input,body textarea{-webkit-user-select:text!important;user-select:text!important}
}`;
  document.head.appendChild(st);
  let t;
  addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (document.getElementById('sysLab')?.classList.contains('open'))
        [...document.querySelectorAll('#labZoom button')].find(b => b.textContent.trim() === 'Fit')?.click();
    }, 300);
  });
  // Scale the menu so the title, cards and "How to use" fit one screen (never below 72%)
  function fitMenu() {
    const screen = document.getElementById('welcomeScreen'), wrap = screen?.querySelector('.welcome-wrap');
    const guide = wrap?.querySelector('#tutorial,.tutorial');
    if (!guide || !screen.getClientRects().length) return;
    wrap.style.zoom = 1;
    const need = guide.getBoundingClientRect().bottom + scrollY + screen.scrollTop;
    wrap.style.zoom = Math.max(.72, Math.min(1, innerHeight / need)).toFixed(3);
  }
  addEventListener('load', () => setTimeout(() => {
    document.querySelectorAll('#welcomeScreen details[open]').forEach(d => d.open = false);
    fitMenu();
  }, 400));
  addEventListener('resize', fitMenu);
})();

/* Loading screen: build log that follows the progress bar */
(() => {
  const STEPS = {
    eim: ['Preparing workspace', 'Loading components (panel board, switches, lamps, outlets)', 'Preparing terminals and wire colours', 'Preparing rules logic (Line, Neutral, Ground)', 'Preparing circuit test engine'],
    fire: ['Preparing workspace', 'Loading components (FACP, detectors, call point, sounders)', 'Preparing terminals and cables', 'Preparing rules logic (IDC, NAC, end-of-line)', 'Preparing alarm test engine'],
    cctv: ['Preparing workspace', 'Loading components (cameras, PoE switch, NVR, monitor)', 'Preparing ports and cables', 'Preparing rules logic (power, network, HDMI)', 'Preparing recording and live view'],
    meter: ['Preparing workspace', 'Loading components (meter, probes, panel board)', 'Preparing test points', 'Preparing rules logic (voltage, continuity, grounding)', 'Preparing readings']
  };
  addEventListener('load', () => {
    const $ = id => document.getElementById(id), screen = $('simLoad');
    if (!screen || !$('loadTip')) return;
    const st = document.createElement('style');
    st.textContent = '#buildLog{width:min(440px,90vw);margin:6px auto 0;padding:8px 12px;text-align:left;font:12px/1.5 ui-monospace,monospace;color:#cfe8ff;background:#020812;border:1px solid #24425f;border-radius:10px;box-sizing:border-box}#buildLog .ok{color:#4ade80}@media(max-height:500px){#buildLog{font-size:10px;line-height:1.35;padding:5px 10px}}';
    document.head.appendChild(st);
    const log = document.createElement('div');
    log.id = 'buildLog';
    log.setAttribute('aria-live', 'polite');
    $('loadTip').after(log);
    let last = '';
    setInterval(() => {
      if (!screen.classList.contains('open')) { last = ''; return; }
      const name = $('loadName').textContent;
      const key = /Multimeter/.test(name) ? 'meter' : /Fire/.test(name) ? 'fire' : /CCTV/.test(name) ? 'cctv' : 'eim';
      const steps = STEPS[key], pct = parseInt($('loadPct').textContent, 10) || 0;
      const step = 100 / steps.length, now = Math.min(steps.length - 1, Math.floor(pct / step));
      const state = key + now + (pct >= 99);
      if (state === last) return;
      last = state;
      log.replaceChildren(...steps.slice(0, now + 1).map((text, i) => {
        const line = document.createElement('div'), done = i < now || pct >= 99;
        line.className = done ? 'ok' : '';
        line.textContent = (done ? '✔ ' : '▸ ') + text + (done ? '' : '...');
        return line;
      }));
    }, 150);
  });
})();

/* Loading screen is fully solid */
(() => {
  const st = document.createElement('style');
  st.textContent = 'html body #simLoad.open{background:#07111f!important;opacity:1!important;backdrop-filter:none!important;z-index:2147483600!important}';
  document.head.appendChild(st);
})();

/* The component rotate bar belongs to the EIM simulator only */
(() => {
  const st = document.createElement('style');
  st.textContent = ['body.app-hidden', 'body:has(#sysLab.open)', 'body:has(#meterSim.open)', 'body:has(#modeBox.open)', 'body:has(#simLoad.open)']
    .map(s => s + ' #v2Inspector').join(',') + '{display:none!important}';
  document.head.appendChild(st);
})();

/* Widescreen: FDAS and CCTV boards scale to fill the screen */
addEventListener('load', () => {
  const fit = () => {
    if (document.getElementById('sysLab')?.classList.contains('open')) window.fitLabAll?.();
  };
  const open = window.scrollToBasicSimulator;
  window.scrollToBasicSimulator = function () {
    open.apply(this, arguments);
    setTimeout(fit, 350);
  };
  // refit after choosing a mode, loading a sample or resizing the window
  document.addEventListener('click', e => {
    if (e.target.closest?.('#modePractice,#modeFree,#labSamples button')) setTimeout(fit, 250);
  }, true);
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fit, 350); });
});

/* FDAS scene: smoke for a smoke alarm, fire for a heat alarm */
addEventListener('load', () => {
  const lab = document.getElementById('sysLab');
  if (!lab) return;
  const st = document.createElement('style');
  st.textContent = `
#fxScene{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:5;display:none}
#sysLab[data-alarm="smoke"] #fxScene,#sysLab[data-alarm="heat"] #fxScene{display:block}
#fxScene i{position:absolute;display:block;will-change:transform,opacity}
#sysLab[data-alarm="smoke"] #fxScene{background:rgba(70,78,88,.22)}
#sysLab[data-alarm="smoke"] #fxScene i{width:34vmax;height:34vmax;bottom:-20vmax;border-radius:50%;background:radial-gradient(circle,rgba(95,102,112,.6),rgba(95,102,112,0) 68%);animation:fxSmoke 7s linear infinite}
#sysLab[data-alarm="heat"] #fxScene{background:linear-gradient(to top,rgba(255,70,0,.55),rgba(255,120,0,.18) 40%,rgba(120,0,0,.12));animation:fxGlow .5s ease-in-out infinite alternate}
#sysLab[data-alarm="heat"] #fxScene i{width:11vmax;height:22vmax;bottom:-8vmax;border-radius:50% 50% 45% 45%/70% 70% 30% 30%;background:radial-gradient(ellipse at 50% 80%,rgba(255,235,120,.9),rgba(255,120,0,.65) 40%,rgba(220,20,0,0) 70%);transform-origin:50% 100%;animation:fxFlame .7s ease-in-out infinite alternate}
@keyframes fxSmoke{from{transform:translate(0,0) scale(.6);opacity:0}20%{opacity:1}to{transform:translate(8vw,-105vh) scale(1.7);opacity:0}}
@keyframes fxFlame{from{transform:scale(.9,.75) skewX(-6deg);opacity:.75}to{transform:scale(1.05,1.2) skewX(6deg);opacity:1}}
@keyframes fxGlow{from{opacity:.85}to{opacity:1}}
@media (prefers-reduced-motion:reduce){#fxScene,#fxScene i{animation:none!important}#sysLab[data-alarm="smoke"] #fxScene i{transform:translateY(-35vh);opacity:.7}}`;
  document.head.appendChild(st);
  const scene = document.createElement('div');
  scene.id = 'fxScene';
  scene.setAttribute('aria-hidden', 'true');
  for (let n = 0; n < 14; n++) {
    const puff = document.createElement('i');
    puff.style.left = (n * 7.5 - 6) + '%';
    puff.style.animationDelay = -((n * 5) % 14) / 2 + 's';
    scene.appendChild(puff);
  }
  lab.appendChild(scene);
});
