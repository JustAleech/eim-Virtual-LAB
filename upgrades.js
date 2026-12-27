/* =========================================================
     6. UI & UX UPGRADES (Safe Padding, Scoped Carousel Arrows, Version)
     ========================================================= */
  function applyUIUpgrades() {
    if (!document.getElementById('eim-ui-upgrades')) {
      const style = document.createElement('style');
      style.id = 'eim-ui-upgrades';
      style.textContent = `
        body {
          padding-bottom: 92px !important;
        }
        .eim-carousel-arrow {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          z-index: 5;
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
          transition: background 0.2s, border-color 0.2s, transform 0.2s, opacity 0.2s;
        }
        .eim-carousel-arrow.eim-hidden {
          display: none !important;
        }
        .eim-carousel-arrow:hover {
          background: rgba(24, 54, 102, 0.95);
          border-color: rgba(255, 193, 7, 0.75);
          transform: translateY(-50%) scale(1.06);
        }
        .eim-carousel-arrow.prev { left: 14px; }
        .eim-carousel-arrow.next { right: 14px; }
        @media (max-width: 640px) {
          .eim-carousel-arrow { display: none !important; }
        }
        .eim-version-badge {
          position: fixed;
          bottom: 14px;
          left: 50%;
          transform: translateX(-50%);
          font-size: 11px;
          color: rgba(255, 255, 255, 0.45);
          letter-spacing: 0.4px;
          pointer-events: none;
          z-index: 999;
          font-family: system-ui, -apple-system, sans-serif;
        }
      `;
      document.head.appendChild(style);
    }

    const dots = document.querySelectorAll('[class*="dot"], .carousel-dots button, .pagination button');
    const slider = document.querySelector('[class*="carousel"], [class*="slider"], [class*="track"]');

    if (slider && !slider.parentElement?.querySelector('.eim-carousel-arrow')) {
      const host = slider.parentElement || slider;
      if (getComputedStyle(host).position === 'static') {
        host.style.position = 'relative';
      }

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

      host.appendChild(prevBtn);
      host.appendChild(nextBtn);

      // Hide arrows whenever the carousel is hidden or a loading screen/simulator is open
      const syncArrowVisibility = () => {
        const sliderStyle = getComputedStyle(slider);
        const sliderVisible =
          sliderStyle.display !== 'none' &&
          sliderStyle.visibility !== 'hidden' &&
          slider.offsetParent !== null &&
          slider.getBoundingClientRect().height > 40;

        const isLoading = Array.from(document.querySelectorAll('div, section, h1, h2, h3, p')).some((el) => {
          if (el.children.length > 2) return false;
          const txt = el.textContent?.trim() || '';
          if (!/^Loading\s+.+Simulator/i.test(txt)) return false;
          const s = getComputedStyle(el);
          return s.display !== 'none' && s.visibility !== 'hidden' && el.offsetParent !== null;
        });

        const show = sliderVisible && !isLoading;
        prevBtn.classList.toggle('eim-hidden', !show);
        nextBtn.classList.toggle('eim-hidden', !show);
      };

      syncArrowVisibility();
      const observer = new MutationObserver(syncArrowVisibility);
      observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    }

    if (!document.querySelector('.eim-version-badge')) {
      const badge = document.createElement('div');
      badge.className = 'eim-version-badge';
      badge.textContent = 'EIM Virtual Lab • v1.2';
      document.body.appendChild(badge);
    }
  }
