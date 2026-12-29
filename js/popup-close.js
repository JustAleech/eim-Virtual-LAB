/* ==========================================================
   UNIVERSAL POPUP CLOSE CONTROLLER (REVISED v4)
   - Clears reopen guards for #modeBox, #sysLab, #labTools, #sMon
   - Hooks existing FDAS / CCTV buttons directly to sysLab
   - Startup Practice / Free Wiring mode chooser
   ========================================================== */
(() => {
  'use strict';

  if (window.__POPUP_CLOSE_V4_INSTALLED__) return;
  window.__POPUP_CLOSE_V4_INSTALLED__ = true;

  const OPEN_CLASSES = ['open', 'show', 'visible', 'active', 'mobile-panel-open'];
  let decorating = false;

  function clearHideGuard(el) {
    if (!el) return;
    delete el.dataset.uClosed;
    el.style.removeProperty('display');
    el.removeAttribute('hidden');
    el.setAttribute('aria-hidden', 'false');
  }

  function forceHideElement(el) {
    if (!el) return;
    OPEN_CLASSES.forEach((cls) => el.classList.remove(cls));
    el.setAttribute('aria-hidden', 'true');
    el.dataset.uClosed = '1';
    el.style.setProperty('display', 'none', 'important');
  }

  function safeCall(fnName, ...args) {
    const fn = window[fnName];
    if (typeof fn !== 'function') return false;
    try {
      fn(...args);
      return true;
    } catch (_) {
      return false;
    }
  }

  function ensureModeChooser() {
    let box = document.getElementById('modeBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'modeBox';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 2500;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(2, 6, 23, 0.78);
        padding: 16px;
      `;
      box.innerHTML = `
        <div class="mode-card" style="width:min(420px,100%);background:#0f172a;color:#f8fafc;border:1px solid rgba(148,163,184,0.35);border-radius:12px;padding:18px;">
          <h3 style="margin:0 0 8px;font-size:18px;">Choose EIM Lab Mode</h3>
          <p style="margin:0 0 14px;font-size:13px;color:#cbd5e1;">Select how you want to start your wiring session.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" id="modePracticeBtn" style="flex:1;padding:10px 12px;border-radius:8px;border:1px solid #38bdf8;background:#0369a1;color:#fff;cursor:pointer;">Practice Mode</button>
            <button type="button" id="modeFreeBtn" style="flex:1;padding:10px 12px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#fff;cursor:pointer;">Free Wiring</button>
          </div>
        </div>
      `;
      document.body.appendChild(box);

      box.querySelector('#modePracticeBtn')?.addEventListener('click', () => {
        window.eimMode = 'practice';
        safeCall('startPracticeMode');
        forceHideElement(box);
      });
      box.querySelector('#modeFreeBtn')?.addEventListener('click', () => {
        window.eimMode = 'free';
        safeCall('startFreeWiring');
        forceHideElement(box);
      });
    }
    return box;
  }

  function openModeChooser() {
    const box = ensureModeChooser();
    clearHideGuard(box);
    box.classList.add('open');
    box.style.setProperty('display', 'flex', 'important');
  }

  window.openModeChooser = openModeChooser;
  window.popupCloseClear = clearHideGuard;

  function closeSamplesMenu() {
    const sl = document.getElementById('samplesList');
    forceHideElement(sl);
    const btn = document.getElementById('samplesBtn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function closeSamplePreview() {
    forceHideElement(document.getElementById('samplePreview'));
    safeCall('closeSamplePreview');
  }

  function closeAlertModal() {
    forceHideElement(document.getElementById('alert'));
    safeCall('closeAlert');
  }

  function closeToolsPanel() {
    forceHideElement(document.getElementById('hubFloatingToolsPanel'));
    const b = document.getElementById('hubFloatingToolsButton');
    if (b) b.setAttribute('aria-expanded', 'false');
  }

  function closeTutorial() {
    const box = document.getElementById('tutBox');
    forceHideElement(box);
    const closeBtn = document.getElementById('tutClose');
    if (closeBtn && !closeBtn.dataset.uClosing) {
      closeBtn.dataset.uClosing = '1';
      try { closeBtn.click(); } catch (_) {}
      delete closeBtn.dataset.uClosing;
    }
  }

  function makeCloseBar(title, onClose, key) {
    const bar = document.createElement('div');
    bar.className = 'u-close-bar';
    bar.dataset.uCloseFor = key;
    bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;position:sticky;top:0;z-index:5;background:#0f172a;border-bottom:1px solid rgba(148,163,184,0.2);';

    const t = document.createElement('span');
    t.className = 'u-close-bar-title';
    t.textContent = title;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'u-close-btn';
    btn.setAttribute('aria-label', 'Close ' + title);
    btn.textContent = '✕ Close';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    }, true);

    bar.append(t, btn);
    return bar;
  }

  function ensureCloseBar(el, title, onClose, key) {
    if (!el || el.closest('#sysLab')) return;
    if (el.querySelector(`.u-close-bar[data-u-close-for="${key}"]`)) return;
    el.prepend(makeCloseBar(title, onClose, key));
  }

  function decorateAll() {
    if (decorating) return;
    decorating = true;
    try {
      const sl = document.getElementById('samplesList');
      if (sl) ensureCloseBar(sl, 'Sample Circuits', closeSamplesMenu, 'samplesList');

      const spBox = document.querySelector('#samplePreview .sp-box');
      if (spBox) ensureCloseBar(spBox, 'Circuit Preview', closeSamplePreview, 'samplePreview');

      const v2Card = document.getElementById('v2ModalCard');
      if (v2Card) {
        ensureCloseBar(v2Card, 'Simulator Panel', () => forceHideElement(document.getElementById('v2Modal')), 'v2ModalCard');
      }

      const mCard = document.getElementById('mModalCard');
      if (mCard) {
        ensureCloseBar(mCard, 'Multimeter Guide', () => forceHideElement(document.getElementById('mModal')), 'mModalCard');
      }

      const modeBox = document.getElementById('modeBox');
      if (modeBox) {
        ensureCloseBar(modeBox.firstElementChild || modeBox, 'Choose Mode', () => forceHideElement(modeBox), 'modeBox');
      }

      const fbBox = document.getElementById('fbBox');
      if (fbBox) {
        ensureCloseBar(fbBox.firstElementChild || fbBox, 'Feedback', () => forceHideElement(fbBox), 'fbBox');
      }

      const tutCard = document.getElementById('tutCard') || document.querySelector('#tutBox > div');
      if (tutCard) ensureCloseBar(tutCard, 'Tutorial', closeTutorial, 'tutBox');

      const hubClose = document.getElementById('hubToolsClose');
      if (hubClose && !hubClose.dataset.uWired) {
        hubClose.dataset.uWired = '1';
        hubClose.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          closeToolsPanel();
        }, true);
      }
    } finally {
      decorating = false;
    }
  }

  const BACKDROP_CLOSERS = {
    alert: closeAlertModal,
    samplePreview: closeSamplePreview,
    mModal: () => forceHideElement(document.getElementById('mModal')),
    modeBox: () => forceHideElement(document.getElementById('modeBox')),
    fbBox: () => forceHideElement(document.getElementById('fbBox')),
    leaveBox: () => forceHideElement(document.getElementById('leaveBox')),
    vidBox: () => {
      forceHideElement(document.getElementById('vidBox'));
      safeCall('closeVideo');
    },
    tutBox: closeTutorial
  };

  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;

    if (t.closest('#hubToolsClose')) {
      e.preventDefault();
      e.stopPropagation();
      closeToolsPanel();
      return;
    }
    if (t.closest('#fbClose')) {
      e.preventDefault();
      e.stopPropagation();
      forceHideElement(document.getElementById('fbBox'));
      return;
    }

    const overlayId = Object.keys(BACKDROP_CLOSERS).find((id) => t.id === id);
    if (overlayId) {
      BACKDROP_CLOSERS[overlayId]();
      return;
    }

    // Intercept any FDAS / CCTV opener button so it always opens cleanly
    const opener = t.closest('[data-open], [aria-controls], #samplesBtn, #hubFloatingToolsButton, [data-fdas-open], [data-cctv-open], #btnFDAS, #btnCCTV, #fdasBtn, #cctvBtn');
    if (opener) {
      const id = opener.id || '';
      if (opener.hasAttribute('data-fdas-open') || /fdas/i.test(id)) {
        e.preventDefault();
        window.openFDAS?.();
        return;
      }
      if (opener.hasAttribute('data-cctv-open') || /cctv/i.test(id)) {
        e.preventDefault();
        window.openCCTV?.();
        return;
      }
      const targetId = opener.getAttribute('data-open') || opener.getAttribute('aria-controls');
      if (targetId) clearHideGuard(document.getElementById(targetId));
      if (opener.id === 'samplesBtn') clearHideGuard(document.getElementById('samplesList'));
      if (opener.id === 'hubFloatingToolsButton') clearHideGuard(document.getElementById('hubFloatingToolsPanel'));
    }
  }, true);

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const order = [
      ['leaveBox', () => forceHideElement(document.getElementById('leaveBox'))],
      ['vidBox', () => BACKDROP_CLOSERS.vidBox()],
      ['alert', closeAlertModal],
      ['samplePreview', closeSamplePreview],
      ['v2Modal', () => forceHideElement(document.getElementById('v2Modal'))],
      ['mModal', () => forceHideElement(document.getElementById('mModal'))],
      ['modeBox', () => forceHideElement(document.getElementById('modeBox'))],
      ['fbBox', () => forceHideElement(document.getElementById('fbBox'))],
      ['samplesList', closeSamplesMenu],
      ['hubFloatingToolsPanel', closeToolsPanel],
      ['tutBox', closeTutorial]
    ];
    for (const [id, fn] of order) {
      const el = document.getElementById(id);
      if (el && el.dataset.uClosed !== '1' && (OPEN_CLASSES.some((c) => el.classList.contains(c)) || getComputedStyle(el).display !== 'none')) {
        fn();
        return;
      }
    }
  });

  const obs = new MutationObserver((muts) => {
    if (decorating) return;
    const onlyCloseBars = muts.every((m) => m.target?.classList?.contains('u-close-bar') || m.target?.classList?.contains('u-close-btn'));
    if (onlyCloseBars) return;
    requestAnimationFrame(decorateAll);
  });

  function init() {
    decorateAll();
    const skipChooser = new URLSearchParams(location.search).get('skipMode') === '1';
    if (!skipChooser && !window.__SKIP_MODE_CHOOSER__) {
      openModeChooser();
    }
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden']
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
