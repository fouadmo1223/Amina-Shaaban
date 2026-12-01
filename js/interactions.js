/* =========================================================
   interactions.js — cursor, magnetic buttons, 3D tilt,
   navigation menu, scroll progress, smooth anchors.
   ========================================================= */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const I = { cleanups: [] };
  const on = (el, ev, fn, opts) => { el.addEventListener(ev, fn, opts); I.cleanups.push(() => el.removeEventListener(ev, fn, opts)); };

  /* ---------- Custom cursor (desktop only) ---------- */
  I.cursor = function () {
    if (!fine || App.reduced) return;
    document.documentElement.classList.add('has-cursor');
    const root = $('.cursor'), dot = $('.cursor__dot'), ring = $('.cursor__ring');
    const dx = gsap.quickTo(dot, 'x', { duration: .12, ease: 'power3' }), dy = gsap.quickTo(dot, 'y', { duration: .12, ease: 'power3' });
    const rx = gsap.quickTo(ring, 'x', { duration: .5, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .5, ease: 'power3' });
    on(window, 'pointermove', (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
    on(window, 'pointerdown', () => root.classList.add('is-down'));
    on(window, 'pointerup', () => root.classList.remove('is-down'));
    on(document, 'pointerover', (e) => {
      root.classList.toggle('is-hover', !!e.target.closest('a, button, [role="button"], .memcard, .candle, .scratch__foil, .lanterns__stage'));
    });
    on(document, 'pointerleave', () => gsap.to(root, { autoAlpha: 0, duration: .3 }));
    on(document, 'pointerenter', () => gsap.to(root, { autoAlpha: 1, duration: .3 }));
  };

  /* ---------- Magnetic buttons ---------- */
  I.magnetic = function () {
    if (!fine || App.reduced) return;
    $$('.magnetic').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: .6, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: .6, ease: 'power3' });
      const label = el.querySelector('.btn__label');
      on(el, 'pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const mx = e.clientX - (r.left + r.width / 2), my = e.clientY - (r.top + r.height / 2);
        xTo(mx * .3); yTo(my * .35);
        if (label) gsap.to(label, { x: mx * .12, y: my * .12, duration: .6, ease: 'power3' });
      });
      on(el, 'pointerleave', () => {
        gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, .4)' });
        if (label) gsap.to(label, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, .4)' });
      });
    });
  };

  /* ---------- 3D tilt cards ---------- */
  I.tilt = function () {
    if (!fine || App.reduced) return;
    $$('.tilt').forEach((card) => {
      gsap.set(card, { transformPerspective: 900 });
      const rx = gsap.quickTo(card, 'rotationX', { duration: .6, ease: 'power3' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: .6, ease: 'power3' });
      on(card, 'pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        rx((.5 - py) * 14); ry((px - .5) * 14);
        card.style.setProperty('--mx', (px * 100) + '%');
        card.style.setProperty('--my', (py * 100) + '%');
      });
      on(card, 'pointerleave', () => { rx(0); ry(0); });
    });
  };

  /* ---------- Button hover: rolling label + light that follows the pointer ---------- */
  I.buttons = function () {
    $$('.btn').forEach((btn) => {
      const label = btn.querySelector('.btn__label');
      if (label && !label.querySelector('.btn__roll')) {
        const text = label.textContent;
        label.textContent = '';
        const roll = document.createElement('span'); roll.className = 'btn__roll';
        const a = document.createElement('span'); a.textContent = text;
        const b = document.createElement('span'); b.textContent = text; b.setAttribute('aria-hidden', 'true');
        roll.append(a, b); label.appendChild(roll);
      }
      on(btn, 'pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--x', (e.clientX - r.left) + 'px');
        btn.style.setProperty('--y', (e.clientY - r.top) + 'px');
      });
    });
  };

  /* ---------- Smooth anchors (Lenis-aware) ---------- */
  I.scrollTo = function (target) {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    const offset = el.id === 'hero' ? 0 : -90; // keep the top clear of the nav
    if (App.lenis) App.lenis.scrollTo(el, { offset, duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else el.scrollIntoView({ behavior: App.reduced ? 'auto' : 'smooth' });
  };

  /* ---------- Menu ---------- */
  I.menu = function () {
    const btn = $('#menuBtn'), menu = $('#menu'), links = $$('.menu__list a');
    let open = false, tl;
    const at = () => { const r = btn.getBoundingClientRect(); return `${r.left + r.width / 2}px ${r.top + r.height / 2}px`; };
    const R = () => Math.ceil(Math.hypot(window.innerWidth, window.innerHeight)) + 'px';

    const setOpen = (v) => {
      open = v;
      btn.setAttribute('aria-expanded', String(v));
      btn.setAttribute('aria-label', v ? 'إغلاق القائمة' : 'القائمة');
      menu.setAttribute('aria-hidden', String(!v));
      if (tl) tl.kill();
      const d = App.reduced ? 0 : 1;
      if (v) {
        App.lenis && App.lenis.stop();
        tl = gsap.timeline()
          .set(menu, { visibility: 'visible', clipPath: `circle(0px at ${at()})` })
          .to(menu, { clipPath: `circle(${R()} at ${at()})`, duration: d, ease: 'expo.inOut' })
          .fromTo(links, { yPercent: 110 }, { yPercent: 0, stagger: .05, duration: .9 * d, ease: 'expo.out' }, d * .55);
        links[0].focus({ preventScroll: true });
      } else {
        App.lenis && App.lenis.start();
        tl = gsap.timeline()
          .to(links, { yPercent: -110, stagger: .03, duration: .4 * d, ease: 'power2.in' })
          .to(menu, { clipPath: `circle(0px at ${at()})`, duration: .8 * d, ease: 'expo.inOut' }, .15 * d)
          .set(menu, { visibility: 'hidden' });
      }
    };
    on(btn, 'click', () => setOpen(!open));
    on(document, 'keydown', (e) => { if (e.key === 'Escape' && open) { setOpen(false); btn.focus(); } });

    $$('[data-nav]').forEach((a) => on(a, 'click', (e) => {
      e.preventDefault();
      const id = a.getAttribute('href');
      if (open) { setOpen(false); setTimeout(() => I.scrollTo(id), 450); }
      else I.scrollTo(id);
    }));

    // active link follows the section in view
    $$('[data-section]').forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec, start: 'top center', end: 'bottom center',
        onToggle: (self) => {
          if (!self.isActive) return;
          links.forEach(l => l.classList.toggle('is-active', l.getAttribute('href') === '#' + sec.id));
        }
      });
    });
  };

  /* ---------- Scroll progress ---------- */
  I.progress = function () {
    gsap.to('.progress__bar', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'bottom bottom', scrub: .3 } });
  };

  I.init = function () {
    I.cursor(); I.magnetic(); I.tilt(); I.menu(); I.progress();
    on($('#toTop'), 'click', () => I.scrollTo('#hero'));
  };

  I.destroy = function () { I.cleanups.forEach(fn => fn()); I.cleanups = []; };

  App.ui = I;
})();
