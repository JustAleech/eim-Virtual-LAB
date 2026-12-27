/* =========================================================
   EIM Virtual Lab — UI & UX Upgrades
   Applies: Safe bottom padding, carousel arrows, mini
            progress bar, and version tag.
   ========================================================= */
(function () {
  function applyUpgrades() {
    // 1. Inject Upgrade Styles
    const style = document.createElement('style');
    style.id = 'eim-ui-upgrades';
    style.textContent = `
      /* Prevent floating bottom pills from overlapping accordions */
      body {
        padding-bottom: 92px !important;
      }

      /* Carousel wrapper & arrow buttons */
      .eim-carousel-arrow {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        z-index: 20;
        width: 42px;
        height: 42px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: rgba(11, 24, 48, 0.78);
        color: #fff;
        font-size: 20px;
        line-height: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        backdrop-filter: blur(8px);
        transition: background 0.2s, border-color 0.2s, transform 0.2s;
      }
      .eim-carousel-arrow:hover {
        background: rgba(24, 54, 102, 0.95);
        border-color: rgba(255, 193, 7, 0.75);
        transform: translateY(-50%) scale(1.06);
      }
      .eim-carousel-arrow.prev { left: 14px; }
      .eim-carousel-arrow.next { right: 14px; }

      /* Hide arrows on narrow phones where swiping is easier */
      @media (max-width: 640px) {
        .eim-carousel-arrow { display: none; }
      }

      /* Mini glowing progress bar inside the Progress pill */
      .eim-mini-progress-track {
        width: 100%;
        height: 4px;
        background: rgba(255, 255, 255, 0.14);
        border-radius: 999px;
        margin-top: 5px;
        overflow: hidden;
      }
      .eim-mini-progress-fill {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #38bdf8, #f59e0b);
        border-radius: 999px;
        transition: width 0.35s ease;
      }

      /* Subtle version badge */
      .eim-version-badge {
        position: fixed;
        bottom: 6px;
        right: 16px;
        font-size: 11px;
        color: rgba(255, 255, 255, 0.45);
        letter-spacing: 0.4px;
        pointer-events: none;
        z-index: 999;
        font-family: system-ui, -apple-system, sans-serif;
      }
    `;
    document.head.appendChild(style);

    // 2. Add Carousel Arrows (< and >) next to the card slider
    const dots = document.querySelectorAll('[class*="dot"], .carousel-dots button, .pagination button');
    const slider = document.querySelector('[class*="carousel"], [class*="slider"], [class*="track"]');

    if (slider && getComputedStyle(slider).position === 'static') {
      slider.style.position = 'relative';
    }

    if (slider && !slider.querySelector('.eim-carousel-arrow')) {
      const prevBtn = document.createElement('button');
      prevBtn.className = 'eim-carousel-arrow prev';
      prevBtn.setAttribute('aria-label', 'Previous module');
      prevBtn.innerHTML = '&#8249;';

      const nextBtn = document.createElement('button');
      nextBtn.className = 'eim-carousel-arrow next';
      nextBtn.setAttribute('aria-label', 'Next module');
      nextBtn.innerHTML = '&#8250;';

      const step = () => Math.max(280, slider.clientWidth * 0.65);
      prevBtn.addEventListener('click', () => {
        slider.scrollBy({ left: -step(), behavior: 'smooth' });
        if (dots.length) {
          const active = [...dots].findIndex(d => d.classList.contains('active'));
          if (active > 0) dots[active - 1].click();
        }
      });
      nextBtn.addEventListener('click', () => {
        slider.scrollBy({ left: step(), behavior: 'smooth' });
        if (dots.length) {
          const active = [...dots].findIndex(d => d.classList.contains('active'));
          if (active >= 0 && active < dots.length - 1) dots[active + 1].click();
        }
      });

      const host = slider.parentElement || slider;
      if (getComputedStyle(host).position === 'static') {
        host.style.position = 'relative';
      }
      host.appendChild(prevBtn);
      host.appendChild(nextBtn);
    }

    // 3. Add Mini Progress Bar under "Progress: X/5 (Y%)"
    const allEls = document.querySelectorAll('div, span, button');
    for (const el of allEls) {
      if (el.children.length === 0 && /Progress:\s*\d+\/\d+\s*\((\d+)%\)/i.test(el.textContent)) {
        const match = el.textContent.match(/\((\d+)%\)/);
        const pct = match ? Math.min(100, Math.max(0, parseInt(match[1], 10))) : 0;

        const track = document.createElement('div');
        track.className = 'eim-mini-progress-track';
        const fill = document.createElement('div');
        fill.className = 'eim-mini-progress-fill';
        fill.style.width = pct + '%';
        track.appendChild(fill);

        el.parentElement.appendChild(track);
        break;
      }
    }

    // 4. Add Version Badge
    if (!document.querySelector('.eim-version-badge')) {
      const badge = document.createElement('div');
      badge.className = 'eim-version-badge';
      badge.textContent = 'EIM Virtual Lab • v1.2';
      document.body.appendChild(badge);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyUpgrades);
  } else {
    applyUpgrades();
  }
})();
