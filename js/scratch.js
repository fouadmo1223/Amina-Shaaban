/* =========================================================
   scratch.js — «كوبونات الدلع»: a gold-foil scratch card.
   Canvas foil is erased with the finger/mouse; once ~half of
   it is gone the coupon is revealed with confetti.
   ========================================================= */
(function () {
  const $ = (s, c = document) => c.querySelector(s);

  const S = {
    index: 0, revealed: false, drawing: false, moves: 0, lastFx: 0, lastSfx: 0,
    last: null, w: 0, h: 0, dpr: 1, scratched: false
  };

  S.init = function () {
    S.card = $('#scratch');
    S.canvas = $('#foil');
    if (!S.canvas) return;
    S.ctx = S.canvas.getContext('2d', { willReadFrequently: true });
    S.bar = $('#scratchBar');
    S.coupons = App.config.coupons || [];
    S.fill(0);
    S.paint();

    S.canvas.addEventListener('pointerdown', S.down);
    S.canvas.addEventListener('pointermove', S.move);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(e => S.canvas.addEventListener(e, S.up));
    $('#revealBtn').addEventListener('click', () => S.reveal());
    $('#nextCoupon').addEventListener('click', () => S.next());

    // only repaint on real width changes, and only if she hasn't started scratching
    let rt, lastW = window.innerWidth;
    window.addEventListener('resize', () => {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      clearTimeout(rt);
      rt = setTimeout(() => { if (!S.scratched && !S.revealed) S.paint(); }, 200);
    }, { passive: true });

    if (!App.reduced) {
      gsap.fromTo('.scratch', { y: 70, rotation: -5, autoAlpha: 0 }, {
        y: 0, rotation: 0, autoAlpha: 1, duration: 1.6, ease: 'expo.out',
        scrollTrigger: { trigger: '.scratch-wrap', start: 'top 85%', once: true }
      });
      // a little shimmer sweep across the foil to invite a touch
      ScrollTrigger.create({ trigger: '.scratch-wrap', start: 'top 70%', once: true, onEnter: () => S.shimmer() });
    }
  };

  S.fill = function (i) {
    const c = S.coupons[i % S.coupons.length] || {};
    $('#prizeLabel').textContent = c.label || '';
    $('#prizeTitle').textContent = c.title || '';
    $('#prizeText').textContent = c.text || '';
  };

  /* ---------- paint the gold foil ---------- */
  S.paint = function () {
    const r = S.canvas.getBoundingClientRect();
    if (!r.width) return;
    S.dpr = Math.min(window.devicePixelRatio || 1, 2);
    S.w = r.width; S.h = r.height;
    S.canvas.width = Math.round(S.w * S.dpr);
    S.canvas.height = Math.round(S.h * S.dpr);
    const ctx = S.ctx;
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    const g = ctx.createLinearGradient(0, 0, S.w, S.h);
    g.addColorStop(0, '#b08546'); g.addColorStop(.28, '#f1dcae'); g.addColorStop(.5, '#c6a46a');
    g.addColorStop(.72, '#f6e5bd'); g.addColorStop(1, '#a87d40');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S.w, S.h);

    // fine foil grain
    for (let k = 0; k < 900; k++) {
      ctx.fillStyle = Math.random() > .5 ? 'rgba(255,255,255,.18)' : 'rgba(110,70,20,.12)';
      ctx.fillRect(Math.random() * S.w, Math.random() * S.h, 1.2, 1.2);
    }
    // small embossed hearts pattern
    ctx.fillStyle = 'rgba(120,80,30,.13)';
    const heart = (x, y, s) => {
      ctx.beginPath();
      ctx.moveTo(x, y + s * .35);
      ctx.bezierCurveTo(x - s * .9, y - s * .2, x - s * .45, y - s * .85, x, y - s * .35);
      ctx.bezierCurveTo(x + s * .45, y - s * .85, x + s * .9, y - s * .2, x, y + s * .35);
      ctx.fill();
    };
    for (let y = 22; y < S.h; y += 44) for (let x = (y / 44) % 2 ? 24 : 46; x < S.w; x += 44) heart(x, y, 9);

    // frame + label
    ctx.strokeStyle = 'rgba(90,40,30,.35)'; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
    ctx.strokeRect(12, 12, S.w - 24, S.h - 24); ctx.setLineDash([]);
    ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#5a2236';
    ctx.font = `700 ${Math.round(Math.min(34, S.w / 10))}px "Aref Ruqaa", "El Messiri", serif`;
    ctx.fillText('اكشطي هنا', S.w / 2, S.h / 2 - 8);
    ctx.font = `500 ${Math.round(Math.min(15, S.w / 26))}px "Readex Pro", sans-serif`;
    ctx.fillStyle = 'rgba(90,34,54,.75)';
    ctx.fillText('امسحي بصباعك على الدهب', S.w / 2, S.h / 2 + 26);
    S.setProgress(0);
  };

  S.shimmer = function () {
    if (S.revealed) return;
    const sweep = document.createElement('span');
    sweep.style.cssText = 'position:absolute;inset:0;z-index:3;pointer-events:none;border-radius:inherit;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%);';
    S.card.appendChild(sweep);
    gsap.fromTo(sweep, { xPercent: 110 }, { xPercent: -110, duration: 1.4, ease: 'power2.inOut', repeat: 1, repeatDelay: .5, onComplete: () => sweep.remove() });
  };

  /* ---------- scratching ---------- */
  const point = (e) => { const r = S.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  S.down = function (e) {
    if (S.revealed) return;
    S.drawing = true;
    S.scratched = true;
    try { S.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    S.last = point(e);
    S.stroke(S.last, S.last);
    e.preventDefault();
  };

  S.move = function (e) {
    if (!S.drawing || S.revealed) return;
    const p = point(e);
    S.stroke(S.last, p);
    S.last = p;
    const now = performance.now();
    if (now - S.lastFx > 70) { S.lastFx = now; App.fx.burst(e.clientX, e.clientY, { count: 3, power: 2.2 }); }
    if (now - S.lastSfx > 120) { S.lastSfx = now; App.music.sfx('scratch'); }
    if (++S.moves % 6 === 0) S.check();
  };

  S.up = function () {
    if (!S.drawing) return;
    S.drawing = false;
    S.check();
  };

  S.stroke = function (a, b) {
    const ctx = S.ctx;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = '#000'; ctx.globalAlpha = 1;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(30, S.w * .09);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + .01, b.y); ctx.stroke();
  };

  S.check = function () {
    if (S.revealed || !S.canvas.width) return;
    const { width, height } = S.canvas;
    const data = S.ctx.getImageData(0, 0, width, height).data;
    let clear = 0, total = 0;
    const step = 4 * 24; // sample every 24th pixel
    for (let i = 3; i < data.length; i += step) { total++; if (data[i] < 40) clear++; }
    const p = clear / total;
    S.setProgress(p);
    if (p > .5) S.reveal();
  };

  S.setProgress = function (p) { gsap.to(S.bar, { scaleX: Math.min(1, p / .5), duration: .3, overwrite: true }); };

  /* ---------- reveal & next ---------- */
  S.reveal = function () {
    if (S.revealed) return;
    S.revealed = true;
    S.drawing = false;
    S.card.classList.add('is-revealed');
    const d = App.reduced ? 0 : 1;
    App.music.sfx('wish');
    const r = S.card.getBoundingClientRect();
    App.fx.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 130, power: 11 });
    App.fx.confetti({ count: window.innerWidth < 768 ? 70 : 120 });
    S.setProgress(1);

    gsap.timeline()
      .to(S.canvas, { autoAlpha: 0, scale: 1.08, duration: .7 * d, ease: 'power2.out' })
      .fromTo('#prize > *', { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .09 * d, duration: .8 * d, ease: 'expo.out' }, .15 * d)
      .fromTo('.prize__stamp', { scale: 2.4, rotation: -40, autoAlpha: 0 }, { scale: 1, rotation: -12, autoAlpha: .7, duration: .6 * d, ease: 'back.out(2.4)' }, .55 * d)
      .to('#revealBtn', { autoAlpha: 0, duration: .3 * d, onComplete: () => { $('#revealBtn').hidden = true; } }, 0)
      .add(() => {
        const b = $('#nextCoupon');
        b.hidden = false;
        gsap.fromTo(b, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .7 * d, ease: 'power3.out' });
      }, .8 * d);
  };

  S.next = function () {
    const d = App.reduced ? 0 : 1;
    S.index = (S.index + 1) % Math.max(1, S.coupons.length);
    App.music.sfx('paper');
    gsap.timeline()
      .to(S.card, { rotationY: 90, duration: .45 * d, ease: 'power2.in' })
      .add(() => {
        S.fill(S.index);
        S.revealed = false; S.scratched = false; S.moves = 0;
        S.card.classList.remove('is-revealed');
        gsap.set(S.canvas, { autoAlpha: 1, scale: 1 });
        gsap.set('#prize > *', { clearProps: 'all' });
        S.paint();
        $('#nextCoupon').hidden = true;
        const r = $('#revealBtn'); r.hidden = false; gsap.set(r, { autoAlpha: 1, y: 0 });
      })
      .fromTo(S.card, { rotationY: -90 }, { rotationY: 0, duration: .6 * d, ease: 'expo.out' })
      .add(() => S.shimmer());
  };

  App.scratch = S;
})();
