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
