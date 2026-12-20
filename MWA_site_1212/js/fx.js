/* MWA · эффекты: конфетти и подсветка карточек под курсором */
(function () {
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  cv.id = 'fx'; cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, parts = [], raf = 0;

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr;
  }
  size(); addEventListener('resize', size);

  const COLORS = ['#22f08e', '#5dffb4', '#0fb56a', '#ffffff', '#d9fbe9', '#0b3d2a'];

  function tick() {
    ctx.clearRect(0, 0, W, H);
    parts = parts.filter(p => p.life > 0 && p.y < H + 40);
    for (const p of parts) {
      p.vy += 0.16 * dpr; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, p.life / 30);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    }
    raf = parts.length ? requestAnimationFrame(tick) : 0;
    if (!raf) ctx.clearRect(0, 0, W, H);
  }

  function burst(x, y, n = 90, power = 1) {
    if (reduce) return;
    x = (x == null ? innerWidth / 2 : x) * dpr; y = (y == null ? innerHeight / 2 : y) * dpr;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (4 + Math.random() * 9) * dpr * power;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6 * dpr, s: (6 + Math.random() * 7) * dpr,
        rot: Math.random() * 6, vr: (Math.random() - .5) * .4, c: COLORS[(Math.random() * COLORS.length) | 0], life: 90 + Math.random() * 60 });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function rain(ms = 2500) {
    if (reduce) return;
    const t0 = performance.now();
    (function step() {
      for (let i = 0; i < 4; i++) burst(Math.random() * innerWidth, -10, 1, .2);
      if (performance.now() - t0 < ms) requestAnimationFrame(step);
    })();
  }

  document.addEventListener('pointermove', e => {
    const t = e.target.closest && e.target.closest('.spot');
    if (!t) return;
    const r = t.getBoundingClientRect();
    t.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    t.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  window.MWA_FX = { burst, rain };
})();
