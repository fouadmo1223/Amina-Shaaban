/* The flower's small drawn orbit. Runs only while its chapter is visible. */
(function () {
  const canvas = document.getElementById('storyCanvas');
  const hero = document.getElementById('hero');
  if (!canvas || !hero) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const compact = window.matchMedia('(pointer: coarse)').matches;
  const motes = Array.from({ length: compact ? 18 : 32 }, (_, i) => ({
    angle: i * 2.399, radius: .7 + (i % 7) * .067, size: i % 5 === 0 ? 1.7 : .8,
    phase: i * .73
  }));
  const sparks = [];
  let w = 0, h = 0, raf = 0, active = false, frame = 0;
  let pointer = { x: .5, y: .5 };

  function resize() {
    const r = canvas.getBoundingClientRect();
    w = r.width; h = r.height;
    const dpr = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now());
  }

  function draw(now) {
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    const t = reduced ? 0 : now * .00012;
    const cx = w * (.54 + (pointer.x - .5) * .014);
    const cy = h * (.49 + (pointer.y - .5) * .014);
    const rx = w * .39, ry = h * .32;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-.21);
    ctx.strokeStyle = 'rgba(236, 196, 132, .52)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(236, 196, 132, .14)';
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 1.07, ry * 1.09, .15, .15, Math.PI * 1.82); ctx.stroke();
    for (const m of motes) {
      const a = m.angle + t * m.radius;
      const x = Math.cos(a) * rx * m.radius;
      const y = Math.sin(a) * ry * m.radius;
      const opacity = .34 + .36 * (Math.sin(t * 13 + m.phase) + 1) / 2;
      ctx.fillStyle = `rgba(255, 225, 163, ${opacity})`;
      ctx.beginPath(); ctx.arc(x, y, m.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += .035; s.life -= .024;
      ctx.fillStyle = `rgba(255, 224, 160, ${Math.max(0, s.life)})`;
      ctx.fillRect(s.x, s.y, s.size, s.size);
      if (s.life <= 0) sparks.splice(i, 1);
    }
  }

  function tick(now) {
    if (!active) return;
    if (!compact || ++frame % 2 === 0) draw(now);
    raf = requestAnimationFrame(tick);
  }

  function setActive(value) {
    if (reduced) { draw(0); return; }
    if (active === value) return;
    active = value;
    if (active) raf = requestAnimationFrame(tick);
    else cancelAnimationFrame(raf);
  }

  hero.addEventListener('pointermove', e => {
    if (reduced || (compact && e.buttons === 0)) return;
    const r = hero.getBoundingClientRect();
    pointer = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    hero.style.setProperty('--flower-x', `${(pointer.x - .5) * (compact ? -10 : -16)}px`);
    hero.style.setProperty('--flower-y', `${(pointer.y - .5) * (compact ? -8 : -12)}px`);
  }, { passive: true });
  const resetFlower = () => {
    if (!compact) return;
    hero.style.setProperty('--flower-x', '0px');
    hero.style.setProperty('--flower-y', '0px');
  };
  hero.addEventListener('pointerup', resetFlower, { passive: true });
  hero.addEventListener('pointercancel', resetFlower, { passive: true });
  hero.addEventListener('pointerdown', e => {
    if (reduced) return;
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    for (let i = 0; i < (compact ? 10 : 16); i++) {
      const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 2;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 1, size: 1 + Math.random() * 2 });
    }
  }, { passive: true });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(entries => setActive(entries[0].isIntersecting), { threshold: .02 }).observe(hero);
  document.addEventListener('visibilitychange', () => setActive(!document.hidden && hero.getBoundingClientRect().bottom > 0 && hero.getBoundingClientRect().top < innerHeight));
})();
