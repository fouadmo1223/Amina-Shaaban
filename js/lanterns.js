/* =========================================================
   lanterns.js — «فوانيس الدعوات»: tap the sky to release a
   glowing lantern carrying a دعوة; it sways up into the stars.
   ========================================================= */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const rand = gsap.utils.random;
  const arNum = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

  const LANTERN_SVG =
    '<svg viewBox="0 0 46 64" aria-hidden="true">' +
    '<rect x="15" y="2" width="16" height="5" rx="2" fill="#7a3348"/>' +
    '<path d="M10 9 Q23 4 36 9 L42 50 Q23 58 4 50 Z" fill="url(#gLantern)"/>' +
    '<path d="M10 9 Q23 4 36 9 L42 50 Q23 58 4 50 Z" fill="url(#gLanternCore)"/>' +
    '<path d="M16 8 L13 52 M23 6 L23 55 M30 8 L33 52" stroke="#b3542f" stroke-opacity=".35" stroke-width="1"/>' +
    '<rect x="15" y="52" width="16" height="4" rx="2" fill="#7a3348"/>' +
    '<ellipse cx="23" cy="46" rx="3.2" ry="5" fill="#fff6d8"/>' +
    '</svg>';

  const L = { released: 0, used: [], live: 0, finished: false, ambient: [] };

  L.init = function () {
    L.sec = $('#lanterns');
    if (!L.sec) return;
    L.stage = $('#lanternStage');
    L.duas = App.config.duas || [];
    L.count = $('#lanternCount');
    L.stars();
    L.updateCount();
    App.anim.hideStep('#lanternFinal');

    L.stage.addEventListener('click', (e) => {
      const r = L.sec.getBoundingClientRect();
      L.release(e.clientX - r.left, e.clientY - r.top);
    });
    L.stage.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      L.releaseFromStage();
    });
    $('#releaseAll').addEventListener('click', () => L.releaseAll());

    // ambient far-away lanterns + twinkling stars only while the section is on screen
    L.buildAmbient();
    ScrollTrigger.create({
      trigger: L.sec, start: 'top bottom', end: 'bottom top',
      onToggle: (self) => L.ambient.forEach(t => self.isActive ? t.play() : t.pause())
    });
    if (!App.reduced) {
      gsap.from('.sky__moon', { y: 60, autoAlpha: 0, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: L.sec, start: 'top 70%', once: true } });
    }
  };

  /* ---------- background ---------- */
  L.stars = function () {
    const box = $('#skyStars');
    const n = App.lite ? 40 : 80;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.className = 'sky__star';
      const size = rand(1, 2.6);
      s.style.cssText = `left:${rand(0, 100)}%;top:${rand(0, 100)}%;width:${size}px;height:${size}px;opacity:${rand(.3, .9)}`;
      frag.appendChild(s);
    }
    box.appendChild(frag);
    if (!App.reduced) {
      const stars = Array.from(box.children).filter((_, i) => i % 3 === 0);
      L.ambient.push(gsap.to(stars, { opacity: .15, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: { each: .15, repeat: -1, yoyo: true }, paused: true }));
    }
  };

  L.buildAmbient = function () {
    if (App.reduced) return;
    const box = $('#skyAmbient');
    const n = App.lite ? 5 : 9;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('div');
      el.className = 'lantern lantern--far';
      el.innerHTML = '<span class="lantern__glow"></span>' + LANTERN_SVG;
      box.appendChild(el);
      const H = () => L.sec.offsetHeight, W = () => L.sec.offsetWidth;
      gsap.set(el, { x: () => rand(0, W()), y: () => H() + 40, scale: rand(.6, 1.2) });
      const rise = gsap.to(el, { y: -80, duration: rand(16, 26), ease: 'none', repeat: -1, paused: true });
      rise.progress(Math.random()).pause();
      const sway = gsap.to(el, { x: '+=' + rand(-50, 50), rotation: rand(-6, 6), duration: rand(3, 5), ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true });
      L.ambient.push(rise, sway);
    }
  };

  /* ---------- releasing ---------- */
  L.nextDua = function () {
    if (!L.duas.length) return '';
    let i = L.released % L.duas.length;
    return L.duas[i];
  };

  L.releaseFromStage = function () {
    const r = L.stage.getBoundingClientRect(), s = L.sec.getBoundingClientRect();
    L.release(r.left - s.left + rand(.15, .85) * r.width, r.top - s.top + rand(.45, .85) * r.height);
  };

  L.release = function (x, y) {
    if (L.live > 14) return; // keep it light
    const dua = L.nextDua();
    L.released++;
    L.live++;
    App.music.sfx('tap');

    const el = document.createElement('div');
    el.className = 'lantern';
    el.innerHTML = '<span class="lantern__glow"></span>' + LANTERN_SVG;
    const cap = document.createElement('span');
    cap.className = 'lantern__dua';
    cap.textContent = dua;
    el.appendChild(cap);
    L.sec.appendChild(el);
    // only the newest دعوة is shown, so captions never pile up
    if (L.lastCap) gsap.to(L.lastCap, { autoAlpha: 0, duration: .3, overwrite: true });
    L.lastCap = cap;

    L.updateCount();
    cap.setAttribute('role', 'status');

    const glow = el.querySelector('.lantern__glow');
    const d = App.reduced ? 0 : 1;
    const rise = y + 160;
    const dur = App.reduced ? 3 : rand(9, 12);
    gsap.set(el, { x, y });

    const tl = gsap.timeline({ onComplete: () => { el.remove(); L.live--; } });
    tl.fromTo(el, { scale: .2, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .7 * d || .01, ease: 'back.out(2)' })
      .to(el, { y: -160, duration: dur, ease: 'sine.in' }, .2)
      .to(el, { x: x + rand(-60, 60), duration: dur, ease: 'sine.inOut' }, .2)
      .to(el, { scale: .55, duration: dur, ease: 'power1.in' }, 1.2)
      .fromTo(cap, { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: .6, ease: 'power3.out' }, .3)
      .to(cap, { autoAlpha: 0, duration: .8, ease: 'power2.in', overwrite: 'auto' }, 3.6)
      .to(el, { autoAlpha: 0, duration: 1.6 }, dur - 1.4);
    if (!App.reduced) {
      gsap.to(el, { rotation: rand(-7, 7), duration: rand(1.4, 2.2), ease: 'sine.inOut', yoyo: true, repeat: Math.ceil(dur / 1.6) });
      gsap.to(glow, { scale: 1.15, opacity: .8, duration: .5, ease: 'sine.inOut', yoyo: true, repeat: Math.ceil(dur / .5) });
      // a puff of sparks where she touched
      const s = L.sec.getBoundingClientRect();
      App.fx.burst(s.left + x, s.top + y, { count: 24, power: 4 });
    }

    if (L.released === 1) gsap.to('#lanternHint', { autoAlpha: 0, duration: .5 });
    if (!L.finished && L.released >= L.duas.length) L.finish();
  };

  L.releaseAll = function () {
    const left = Math.max(1, L.duas.length - L.released);
    for (let i = 0; i < left; i++) gsap.delayedCall(App.reduced ? 0 : i * .45, () => L.releaseFromStage());
  };

  L.updateCount = function () {
    const n = Math.min(L.released, L.duas.length), total = L.duas.length;
    L.count.textContent = n >= total ? 'كل الفوانيس طارت... تقدري تطلقي تاني' : `${arNum(n)} من ${arNum(total)} دعوات`;
  };

  L.finish = function () {
    L.finished = true;
    const d = App.reduced ? 0 : 1;
    gsap.timeline({ delay: 1.2 * d })
      .add(App.anim.stepReveal('#lanternFinal', 1.6 * d || .01, !App.reduced))
      .add(() => {
        if (App.reduced) return;
        const r = $('#lanternFinal').getBoundingClientRect();
        App.fx.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 90, power: 8 });
        App.music.sfx('wish');
      });
  };

  App.lanterns = L;
})();
