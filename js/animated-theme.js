/* Animated circuit-node particle background for index.html */
(() => {
  'use strict';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function startBg() {
    if (document.getElementById('eimFxBg')) return;
    const canvas = document.createElement('canvas');
    canvas.id = 'eimFxBg';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0, h = 0, nodes = [], rafId = 0;

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const count = Math.min(48, Math.max(20, Math.floor((w * h) / 28000)));
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.36,
        vy: (Math.random() - 0.5) * 0.36,
        r: Math.random() * 1.8 + 1.1,
        gold: i % 6 === 0
      }));
    }

    function tick() {
      // Pause heavy drawing when user is inside full-screen multimeter/FDAS/CCTV modals
      const busy =
        document.getElementById('meterSim')?.classList.contains('open') ||
        document.getElementById('sysLab')?.classList.contains('open');
      if (!busy) {
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < 0 || a.x > w) a.vx *= -1;
          if (a.y < 0 || a.y > h) a.vy *= -1;
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < 130) {
              ctx.strokeStyle = `rgba(56,189,248,${(1 - d / 130) * 0.24})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
          ctx.fillStyle = a.gold ? 'rgba(252,211,77,0.82)' : 'rgba(125,211,252,0.78)';
          ctx.beginPath();
          ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { cancelAnimationFrame(rafId); rafId = 0; }
      else if (!rafId) tick();
    });
    tick();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startBg);
  else startBg();
})();
