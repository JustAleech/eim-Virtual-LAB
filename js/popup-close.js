/* ==========================================================
   UNIVERSAL POPUP CLOSE CONTROLLER (FIXED)
   ========================================================== */
(() => {
  'use strict';

  if (window.__POPUP_CLOSE_V2_INSTALLED__) return;
  window.__POPUP_CLOSE_V2_INSTALLED__ = true;

  const OPEN_CLASSES = ['open', 'show', 'visible', 'active', 'mobile-panel-open'];
  let decorating = false;

  function forceHideElement(el) {
    if (!el) return;
    OPEN_CLASSES.forEach((cls) => el.classList.remove(cls));
    el.setAttribute('aria-hidden', 'true');
    el.dataset.uClosed = '1';
    el.style.setProperty('display', 'none', 'important');
  }

  function clearHideGuard(el) {
    if (!el) return;
    delete el.dataset.uClosed;
    el.style.removeProperty('display');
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

  function closeSamplesMenu() {
    const sl = document.getElementById('samplesList');
    forceHideElement(sl);
    const btn = document.getElementById('samplesBtn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    // Only call toggle if it is currently expanded to avoid toggling it back open
    if (btn?.getAttribute('aria-expanded') === 'true') {
      safeCall('toggleSamplesMenu', false);
    }
  }

  function closeSamplePreview() {
    const sp = document.getElementById('samplePreview');
    forceHideElement(sp);
    safeCall('closeSamplePreview');
  }

  function closeAlertModal() {
    const al = document.getElementById('alert');
    forceHideElement(al);
    safeCall('closeAlert');
  }

  function closeAsidePanel(aside) {
    if (!aside) return;
    forceHideElement(aside);
    safeCall('syncDockPanelButtons');
  }

  function closeToolsPanel() {
    const p = document.getElementById('hubFloatingToolsPanel');
    forceHideElement(p);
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
    if (key) bar.dataset.uCloseFor = key;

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

  function makeCornerBtn(label, onClose, key) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'u-close-btn u-corner-close';
    if (key) btn.dataset.uCloseFor = key;
    btn.setAttribute('aria-label', 'Close ' + label);
    btn.title = 'Close';
    btn.textContent = '✕';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    }, true);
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

  function decorateAll() {
    if (decorating) return;
    decorating = true;
    try {
      const leftAside = document.querySelector('main > aside:not(.right)');
      if (leftAside) ensureCloseBar(leftAside, 'Components & Layout', () => closeAsidePanel(leftAside), 'leftAside');

      const rightAside = document.getElementById('testMonitorPanel');
      if (rightAside) ensureCloseBar(rightAside, 'Test Monitor', () => closeAsidePanel(rightAside), 'testMonitorPanel');

      const sl = document.getElementById('samplesList');
      if (sl) ensureCloseBar(sl, 'Sample Circuits', closeSamplesMenu, 'samplesList');

      const spBox = document.querySelector('#samplePreview .sp-box');
      if (spBox) ensureCloseBar(spBox, 'Circuit Preview', closeSamplePreview, 'samplePreview');

      const alertBox = document.getElementById('alertBox');
      if (alertBox) ensureCornerBtn(alertBox, 'Result', closeAlertModal, 'alertBox');

      const lpCard = document.querySelector('#landscapePrompt .prompt-card');
      if (lpCard) {
        ensureCornerBtn(lpCard, 'Rotate Prompt', () => {
          window.landscapeDismissed = true;
          forceHideElement(document.getElementById('landscapePrompt'));
        }, 'landscapePrompt');
      }

      const v2Card = document.getElementById('v2ModalCard');
      if (v2Card) {
        ensureCloseBar(v2Card, 'Simulator Panel', () => forceHideElement(document.getElementById('v2Modal')), 'v2ModalCard');
      }

      const insp = document.getElementById('v2Inspector');
      if (insp && !insp.querySelector('.u-insp-close')) {
        const xb = document.createElement('button');
        xb.type = 'button';
        xb.className = 'u-insp-close';
        xb.setAttribute('aria-label', 'Close inspector');
        xb.textContent = '✕';
        xb.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          forceHideElement(insp);
          if ('selected' in window) window.selected = null;
          if ('selectedWireIndex' in window) window.selectedWireIndex = null;
          safeCall('render');
        }, true);
        insp.appendChild(xb);
      }

      const labTools = document.getElementById('labTools');
      if (labTools) ensureCloseBar(labTools, 'Devices & Tools', () => forceHideElement(labTools), 'labTools');

      const sMon = document.getElementById('sMon');
      if (sMon) ensureCloseBar(sMon, 'Panel & Monitor', () => forceHideElement(sMon), 'sMon');

      const labSamples = document.getElementById('labSamples');
      if (labSamples) ensureCloseBar(labSamples, 'Sample Diagrams', () => forceHideElement(labSamples), 'labSamples');

      const camBar = document.getElementById('camBar');
      if (camBar && !camBar.querySelector('.u-cam-close')) {
        const cb = makeCornerBtn('Camera View', () => forceHideElement(document.getElementById('camWin')), 'camWin');
        cb.classList.remove('u-corner-close');
        cb.classList.add('u-cam-close');
        cb.style.position = 'static';
        camBar.appendChild(cb);
      }

      const mCard = document.getElementById('mModalCard');
      if (mCard) {
        ensureCloseBar(mCard, 'Multimeter Guide', () => forceHideElement(document.getElementById('mModal')), 'mModalCard');
      }

      const modeBox = document.getElementById('modeBox');
      if (modeBox) ensureCloseBar(modeBox.firstElementChild || modeBox, 'Choose Mode', () => forceHideElement(modeBox), 'modeBox');

      const fbBox = document.getElementById('fbBox');
      if (fbBox) ensureCloseBar(fbBox.firstElementChild || fbBox, 'Feedback', () => forceHideElement(fbBox), 'fbBox');

      const tutCard = document.getElementById('tutCard') || document.querySelector('#tutBox > div');
      if (tutCard) ensureCloseBar(tutCard, 'Tutorial', closeTutorial, 'tutBox');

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

      const v2Bar = document.getElementById('v2ActionBar');
      if (v2Bar && !v2Bar.querySelector('#v2FeedbackBtn')) {
        const fb = document.createElement('button');
        fb.type = 'button';
        fb.id = 'v2FeedbackBtn';
        fb.title = 'Report a bug or suggest a feature (FormSubmit)';
        fb.textContent = '💬 Feedback';
        fb.addEventListener('click', (e) => {
          e.preventDefault();
          const target = document.getElementById('fbBox');
          clearHideGuard(target);
          if (!safeCall('openFeedback')) target?.classList.add('open');
        });
        v2Bar.appendChild(fb);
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

  // Capture-phase click handler for explicit close buttons, feedback close, and backdrops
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
    }
  }, true);

  // Re-enable display when an app trigger explicitly opens a guarded popup
  document.addEventListener('click', (e) => {
    const opener = e.target?.closest?.('[data-open], [aria-controls], #samplesBtn, #hubFloatingToolsButton');
    if (!opener) return;
    const targetId = opener.getAttribute('data-open') || opener.getAttribute('aria-controls');
    if (targetId) clearHideGuard(document.getElementById(targetId));
    if (opener.id === 'samplesBtn') clearHideGuard(document.getElementById('samplesList'));
    if (opener.id === 'hubFloatingToolsButton') clearHideGuard(document.getElementById('hubFloatingToolsPanel'));
  }, true);

  function isVisible(el) {
    if (!el || el.dataset.uClosed === '1') return false;
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }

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
      ['labSamples', () => forceHideElement(document.getElementById('labSamples'))],
      ['samplesList', closeSamplesMenu],
      ['labTools', () => forceHideElement(document.getElementById('labTools'))],
      ['sMon', () => forceHideElement(document.getElementById('sMon'))],
      ['camWin', () => forceHideElement(document.getElementById('camWin'))],
      ['hubFloatingToolsPanel', closeToolsPanel],
      ['mFindPane', () => forceHideElement(document.getElementById('mFindPane'))],
      ['tutBox', closeTutorial]
    ];

    for (const [id, fn] of order) {
      const el = document.getElementById(id);
      if (el && (OPEN_CLASSES.some((c) => el.classList.contains(c)) || isVisible(el))) {
        fn();
        return;
      }
    }

    const aside = document.querySelector('main > aside.mobile-panel-open');
    if (aside) closeAsidePanel(aside);
  });

  const obs = new MutationObserver((muts) => {
    if (decorating) return;
    const onlyCloseBars = muts.every((m) => {
      const el = m.target;
      return el?.classList?.contains('u-close-bar') || el?.classList?.contains('u-close-btn');
    });
    if (onlyCloseBars) return;
    requestAnimationFrame(decorateAll);
  });

  function init() {
    decorateAll();
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden']
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
