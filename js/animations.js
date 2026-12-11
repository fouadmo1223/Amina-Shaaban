/* =========================================================
   animations.js — reusable motion helpers + the story:
   intro → hero entrance → scroll-driven sections.
   ========================================================= */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const rand = gsap.utils.random;

  const A = {};

  /* ---------- Split text into words (keeps Arabic shaping intact) ---------- */
  A.splitWords = function (el) {
    if (!el) return [];
    if (!el.dataset.splitDone) {
      const walk = (node) => {
        Array.from(node.childNodes).forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              const w = document.createElement('span'); w.className = 'w';
              const i = document.createElement('span'); i.className = 'wi'; i.textContent = part;
              w.appendChild(i); frag.appendChild(w);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
        });
      };
      walk(el);
      el.dataset.splitDone = '1';
    }
    return $$('.wi', el);
  };

  /* ---------- Letter-by-letter reveal for Arabic ----------
     Splitting Arabic into per-letter boxes breaks the joined script,
     so we keep the word whole and reveal it from right to left in
     discrete steps — one step per letter. */
  A.stepReveal = function (el, duration = 1.8, sparkle = false) {
    el = typeof el === 'string' ? $(el) : el;
    if (!el) return gsap.timeline();
    const span = el.firstElementChild;
    const letters = span.textContent.replace(/\s|ـ/g, '').length;
    const tl = gsap.timeline();
    tl.fromTo(span,
      { clipPath: 'inset(0% 0% 0% 100%)', autoAlpha: 1 },
      {
        clipPath: 'inset(0% 0% 0% 0%)', duration, ease: `steps(${letters})`,
        onUpdate: sparkle ? function () {
          if (Math.random() > .5) return;
          const r = span.getBoundingClientRect();
          const x = r.right - r.width * this.progress();
          App.fx.burst(x, r.top + r.height * rand(.35, .65), { count: 3, power: 2.2 });
        } : null
      });
    if (!App.lite) tl.fromTo(el, { filter: 'blur(6px)' }, { filter: 'blur(0px)', duration: duration * .6, ease: 'power2.out', clearProps: 'filter' }, 0);
    return tl;
  };

  A.hideStep = (el) => { el = typeof el === 'string' ? $(el) : el; if (el) gsap.set(el.firstElementChild, { clipPath: 'inset(0% 0% 0% 100%)' }); };

  /* ---------- Draw the hero bloom (SVG generated in JS) ---------- */
  A.buildBloom = function () {
    const g = $('#bloom');
    if (!g || g.childElementCount) return;
    const NS = 'http://www.w3.org/2000/svg';
    const petal = (cx, cy, r) => `M${cx} ${cy} C ${cx - r * .38} ${cy - r * .45} ${cx - r * .24} ${cy - r} ${cx} ${cy - r} C ${cx + r * .24} ${cy - r} ${cx + r * .38} ${cy - r * .45} ${cx} ${cy}Z`;
    [[12, 104, 0, .55], [10, 74, 18, .8], [8, 46, 0, 1], [6, 24, 30, 1]].forEach(([n, r, rot, op]) => {
      for (let i = 0; i < n; i++) {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', petal(150, 150, r));
        p.setAttribute('transform', `rotate(${rot + (360 / n) * i} 150 150)`);
        p.setAttribute('stroke-opacity', op);
        g.appendChild(p);
      }
    });
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', 150); c.setAttribute('cy', 150); c.setAttribute('r', 7); c.setAttribute('fill', '#E2C48A');
    g.appendChild(c);
  };

  A.drawPaths = function (paths, duration = 2.4) {
    paths = paths.filter(p => p.getTotalLength);
    paths.forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
    return gsap.to(paths, { strokeDashoffset: 0, duration, ease: 'power2.inOut', stagger: { each: .035, from: 'end' } });
  };

  /* ---------- Falling petals ---------- */
  A.petals = function (container) {
    const mobile = window.innerWidth < 768;
    const n = Math.round((+container.dataset.petals || 8) * (mobile ? .6 : 1));
    const tweens = [];
    const W = container.offsetWidth, H = container.offsetHeight;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('div'); p.className = 'petal';
      const img = document.createElement('img'); img.src = 'assets/images/decorations/petal.svg'; img.alt = '';
      p.appendChild(img); container.appendChild(p);
      gsap.set(p, { x: rand(0, W), y: -50, rotation: rand(0, 360), scale: rand(.55, 1.15), opacity: rand(.45, .9) });
      const fall = gsap.to(p, { y: H + 60, duration: rand(10, 18), ease: 'none', repeat: -1 });
      fall.progress(Math.random());
      tweens.push(fall,
        gsap.to(p, { x: '+=' + rand(-90, 90), rotation: '+=' + rand(90, 220), duration: rand(3, 5.5), ease: 'sine.inOut', yoyo: true, repeat: -1 }),
        gsap.to(img, { scaleX: rand(.25, .5), duration: rand(.9, 1.7), ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    }
    tweens.forEach(t => t.pause());
    ScrollTrigger.create({
      trigger: container.parentElement, start: 'top bottom', end: 'bottom top',
      onToggle: (self) => tweens.forEach(t => self.isActive ? t.play() : t.pause())
    });
  };

  /* ---------- Hearts: a gold pen draws the outline, then it fills and beats ---------- */
  A.prepHeart = function (svgEl) {
    const path = (typeof svgEl === 'string' ? $(svgEl) : svgEl)?.querySelector('path');
    if (!path || App.reduced) return path;
    const L = path.getTotalLength();
    gsap.set(path, { strokeDasharray: L, strokeDashoffset: L, fillOpacity: 0, strokeOpacity: 1, scale: 1 });
    return path;
  };

  A.drawHeart = function (svgEl, opts = {}) {
    const el = typeof svgEl === 'string' ? $(svgEl) : svgEl;
    const path = el && el.querySelector('path');
    const tl = gsap.timeline();
    if (!path || App.reduced) return tl;
    const dur = opts.duration || 1.8;
    const L = path.getTotalLength();
    const svg = path.ownerSVGElement;
    const pt = svg.createSVGPoint();
    let last = 0;
    tl.set(path, { strokeDasharray: L, strokeDashoffset: L, fillOpacity: 0, strokeOpacity: 1 })
      .to(path, {
        strokeDashoffset: 0, duration: dur, ease: 'power1.inOut',
        onUpdate() {
          if (opts.sparkle === false) return;
          const now = performance.now();
          if (now - last < 45) return;
          last = now;
          const len = L * this.progress();
          const p = path.getPointAtLength(len);
          pt.x = p.x; pt.y = p.y;
          const m = svg.getScreenCTM();
          if (!m) return;
          const s = pt.matrixTransform(m);
          App.fx.burst(s.x, s.y, { count: opts.small ? 2 : 4, power: opts.small ? 1.6 : 2.6 });
        }
      })
      .to(path, { fillOpacity: 1, duration: .8, ease: 'power2.out' }, '-=.15')
      .to(path, { strokeOpacity: .35, duration: .8 }, '<')
      .to(path, { scale: 1.14, duration: .22, ease: 'power2.out', yoyo: true, repeat: 3, repeatDelay: .12 }, '-=.3');
    return tl;
  };

  /* ================= INTRO ================= */
  A.introSetup = function () {
    if (App.reduced) return;
    gsap.set('[data-intro="fade"]', { autoAlpha: 0, y: 16 });
    gsap.set('[data-intro="btn"]', { autoAlpha: 0, y: 24, scale: .94 });
    gsap.set('.intro__glow', { scale: .15, autoAlpha: 0 });
    A.hideStep('.intro__name');
    A.prepHeart('.intro__sub .hd');
  };

  A.introPlay = function () {
    if (App.reduced) return gsap.timeline();
    const tl = gsap.timeline({ delay: .15 });
    tl.add(() => App.fx.ambient(true))
      .to('.intro__glow', { scale: 1, autoAlpha: 1, duration: 2.2, ease: 'power2.out' })
      .fromTo('.intro__beam', { autoAlpha: 0, xPercent: -35 }, { autoAlpha: 1, xPercent: 35, duration: 2.8, ease: 'sine.inOut' }, .2)
      .to('.intro__beam', { autoAlpha: 0, duration: 1 }, '>-1')
      .to('.intro__eyebrow', { autoAlpha: .85, y: 0, duration: 1, ease: 'power3.out' }, .4)
      .to('.intro__date', { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out' }, .55)
      .add(A.stepReveal('.intro__name', 1.6, true), .7)
      .to('.intro__flourish', { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out' }, 2.1)
      .to('.intro__sub', { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out' }, 2.25)
      .add(A.drawHeart('.intro__sub .hd', { duration: 1.1, small: true }), 2.6)
      .to('[data-intro="btn"]', { autoAlpha: 1, y: 0, scale: 1, duration: 1.1, ease: 'expo.out' }, 2.7);
    return tl;
  };

  A.introExit = function (onDone) {
    const intro = $('#intro');
    if (App.reduced) { intro.remove(); onDone(); return; }
    const tl = gsap.timeline({ onComplete: () => { intro.remove(); } });
    tl.to('.intro__inner > *', { autoAlpha: 0, y: -24, filter: 'blur(8px)', stagger: .06, duration: .8, ease: 'power2.in' })
      .to('.intro__glow', { scale: 3.2, duration: 1.6, ease: 'expo.inOut' }, 0)
      .add(onDone, .9)
      .to(intro, { autoAlpha: 0, duration: 1.4, ease: 'power2.inOut' }, 1);
  };

  /* ================= HERO ================= */
  A.heroSetup = function () {
    A.buildBloom();
    A.splitWords($('.hero__title'));
    if (App.reduced) return;
    gsap.set('.arch', { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set('.arch__ring', { autoAlpha: 0, scale: .9 });
    gsap.set('.arch__word', { autoAlpha: 0, y: 20 });
    gsap.set('[data-hero="fade"]', { autoAlpha: 0, y: 20 });
    gsap.set('.hero__title .wi', { yPercent: 115 });
    gsap.set('#bloom path', { opacity: 0 });
    A.hideStep('.hero__name');
  };

  A.heroPlay = function () {
    $$('.petals').forEach(A.petals);
    if (App.reduced) return;
    const tl = gsap.timeline();
    tl.fromTo('.hero__bg', { scale: 1.15 }, { scale: 1, duration: 2.6, ease: 'power3.out' }, 0)
      .fromTo('.hero__flower', { autoAlpha: 0, scale: .76, rotation: -10, clipPath: 'circle(7% at 50% 50%)' }, { autoAlpha: 1, scale: 1, rotation: 0, clipPath: 'circle(75% at 50% 50%)', duration: 2, ease: 'power3.out', clearProps: 'transform,opacity,visibility,clipPath' }, .1)
      .to('.arch', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' }, .1)
      .from('.arch__art', { scale: 1.35, duration: 2.4, ease: 'power3.out' }, .2)
      .set('#bloom path', { opacity: 1 }, .7)
      .add(A.drawPaths($$('#bloom path'), 2.6), .7)
      .to('.arch__ring', { autoAlpha: 1, scale: 1, stagger: .15, duration: 1.6, ease: 'expo.out' }, .9)
      .to('.arch__word', { autoAlpha: 1, y: 0, duration: 1.4, ease: 'power3.out' }, 1.8)
      .to('.hero .eyebrow', { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out' }, .8)
      .add(A.stepReveal('.hero__name', 1.6), 1.1)
      .to('.hero__title .wi', { yPercent: 0, stagger: .07, duration: 1.2, ease: 'expo.out' }, 2)
      .to('.hero__lead', { autoAlpha: 1, y: 0, duration: 1.2, ease: 'power3.out' }, 2.4);
  };

  /* ================= SCROLL STORY ================= */
  A.scroll = function () {
    // reveal helpers work in all modes: in reduced mode, content simply stays visible
    const words = (el) => A.splitWords(el);

    if (App.reduced) {
      $$('[data-split]').forEach(words);
      return;
    }

    /* Parallax decorations */
    $$('[data-speed]').forEach((el) => {
      gsap.to(el, { y: +el.dataset.speed, ease: 'none', scrollTrigger: { trigger: el.closest('section'), start: 'top top', end: 'bottom top', scrub: true } });
    });

    /* Hero recedes as we leave it */
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      .to('.hero__frame', { yPercent: -18, scale: .92, ease: 'none' }, 0)
      .to('.hero__text', { yPercent: -30, autoAlpha: .2, ease: 'none' }, 0);

    /* Split headings (not hero/message/finale which have their own) */
    $$('[data-split]').forEach((el) => {
      if (el.closest('.hero') || el.closest('.finale')) return;
      const w = words(el);
      gsap.fromTo(w, { yPercent: 115 }, {
        yPercent: 0, stagger: .06, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 85%', once: true }
      });
    });

    /* Generic fade-up */
    $$('[data-reveal]').forEach((el) => {
      gsap.fromTo(el, { autoAlpha: 0, y: 30 }, {
        autoAlpha: 1, y: 0, duration: 1.2, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });

    /* Message: words light up as you read */
    const body = $('#messageBody');
    $$('p', body).forEach((p) => words(p));
    gsap.fromTo($$('.wi', body), { opacity: .12, y: 6 }, {
      opacity: 1, y: 0, stagger: .1, ease: 'none',
      scrollTrigger: { trigger: body, start: 'top 78%', end: 'bottom 55%', scrub: .6 }
    });
    gsap.fromTo('.message__quote', { yPercent: -20, rotate: -8 }, { yPercent: 30, rotate: 6, ease: 'none', scrollTrigger: { trigger: '.message', start: 'top bottom', end: 'bottom top', scrub: true } });
    const lineParts = $$('.message__line path');
    gsap.set(lineParts.slice(0, 2), { scaleX: 0, transformOrigin: 'center' });
    gsap.timeline({ scrollTrigger: { trigger: '.message__line', start: 'top 90%', once: true } })
      .fromTo(lineParts[2], { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: .8, ease: 'back.out(2)' })
      .to(lineParts.slice(0, 2), { scaleX: 1, duration: 1.2, ease: 'expo.out' }, '-=.4');

    /* Reasons: horizontal journey (pinned) */
    A.reasons();

    /* Cake & envelope entrances */
    gsap.fromTo('.cake-wrap', { autoAlpha: 0, y: 70, scale: .94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.cake-wrap', start: 'top 85%', once: true } });
    gsap.fromTo('.envelope', { autoAlpha: 0, y: 80, rotate: -6 }, { autoAlpha: 1, y: 0, rotate: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.envelope-wrap', start: 'top 88%', once: true } });

    /* Finale — the closing scene */
    A.finale();
  };

  A.reasons = function () {
    if (App.lite) return; // a vertical keepsake list is easier to explore by touch
    const pin = $('#reasonsPin'), track = $('#reasonsTrack'), bar = $('#reasonsBar');
    const cards = $$('.rcard', track);
    const setRot = cards.map(c => gsap.quickSetter(c, 'rotation', 'deg'));
    const setY = cards.map(c => gsap.quickSetter(c, 'y', 'px'));
    const dist = () => Math.max(0, track.offsetWidth - pin.clientWidth);
    let centers = [];
    const measure = () => {
      const x = gsap.getProperty(track, 'x');
      centers = cards.map(c => { const r = c.getBoundingClientRect(); return r.left + r.width / 2 - x; });
    };

    const update = () => {
      const vw = window.innerWidth, x = gsap.getProperty(track, 'x');
      for (let i = 0; i < cards.length; i++) {
        const d = gsap.utils.clamp(-1.2, 1.2, (centers[i] + x - vw / 2) / vw);
        setRot[i](d * -7);
        setY[i](Math.abs(d) * 46);
        setO[i](1 - Math.min(Math.abs(d) * .55, .55));
      }
    };
    const setO = cards.map(c => gsap.quickSetter(c, 'opacity'));

    gsap.to(track, {
      x: () => dist(), ease: 'none',
      scrollTrigger: {
        trigger: pin, start: 'top top', end: () => '+=' + dist(),
        pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (self) => { gsap.set(bar, { scaleX: self.progress }); },
        onRefresh: () => { measure(); update(); }
      },
      onUpdate: update
    });
    measure(); update();

    // intro text of the section
    gsap.fromTo('.reasons__intro > *', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: .12, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: pin, start: 'top 70%', once: true } });
  };

  A.finale = function () {
    const title = A.splitWords($('.finale__title'));
    const text = A.splitWords($('.finale__text'));
    A.hideStep('#loveLine');
    A.prepHeart('.finale__heart');
    A.prepHeart('.hd--love');
    gsap.set(title, { yPercent: 115 });
    gsap.set(text, { autoAlpha: 0, y: 14 });
    gsap.set(['#toTop', '.finale__credit', '.finale__eyebrow'], { autoAlpha: 0, y: 20 });

    gsap.timeline({ scrollTrigger: { trigger: '.finale__inner', start: 'top 70%', once: true } })
      .add(A.drawHeart('.finale__heart', { duration: 2.4 }), 0)
      .to('.finale__eyebrow', { autoAlpha: 1, y: 0, duration: 1.2, ease: 'power3.out' }, .3)
      .to(title, { yPercent: 0, stagger: .1, duration: 1.4, ease: 'expo.out' }, .6)
      .to(text, { autoAlpha: 1, y: 0, stagger: .05, duration: .9, ease: 'power2.out' }, 1.3)
      .add(A.stepReveal('#loveLine', 1.6, true), 2.6)
      .add(A.drawHeart('.hd--love', { duration: 1.2 }), 4.1)
      .add(() => {
        const r = $('#loveLine').getBoundingClientRect();
        App.fx.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 140, power: 11 });
        App.music.sfx('wish');
      }, 5.4)
      .to(['#toTop', '.finale__credit'], { autoAlpha: 1, y: 0, stagger: .15, duration: 1, ease: 'power3.out' }, 5.4);

    if (!App.lite) gsap.to('.finale__glow', { scale: 1.15, opacity: .8, duration: 4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.to('.deco--d', { rotate: 40, ease: 'none', scrollTrigger: { trigger: '.finale', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    gsap.to('.deco--e', { rotate: -40, ease: 'none', scrollTrigger: { trigger: '.finale', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  };

  App.anim = A;
})();
