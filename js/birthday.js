/* =========================================================
   birthday.js — the two big interactive surprises:
   1) the cake & candles   2) the envelope letter
   ========================================================= */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const NS = 'http://www.w3.org/2000/svg';
  const arNum = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

  /* ===================== CAKE ===================== */
  const Cake = { lit: [], busy: false, celebrated: false };

  Cake.build = function () {
    const n = Math.max(1, Math.min(9, App.config.candles || 5));
    const g = $('#candles');
    const span = 104, x0 = 180 - span / 2;
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 180 : x0 + (span / (n - 1)) * i;
      const hw = n === 1 ? 16 : Math.min(16, (span / (n - 1)) / 2 - .5);
      const c = document.createElementNS(NS, 'g');
      c.setAttribute('class', 'candle');
      c.setAttribute('transform', `translate(${x.toFixed(1)} 100)`);
      c.setAttribute('role', 'button');
      c.setAttribute('tabindex', '0');
      c.setAttribute('aria-label', `اطفي الشمعة رقم ${arNum(i + 1)}`);
      c.dataset.i = i;
      c.innerHTML = `
        <rect class="candle__hit" x="${-hw}" y="-66" width="${hw * 2}" height="112" rx="10"/>
        <rect x="-4.5" y="0" width="9" height="42" rx="2.5" fill="url(#gCandle)"/>
        <path d="M-4.5 9 4.5 5M-4.5 21 4.5 17M-4.5 33 4.5 29" stroke="#C6A46A" stroke-width="1.6"/>
        <line x1="0" y1="0" x2="0" y2="-7" stroke="#3b1a24" stroke-width="1.6" stroke-linecap="round"/>
        <g class="candle__light">
          <circle class="candle__glow" cx="0" cy="-20" r="28" fill="url(#gGlow)"/>
          <g class="candle__flame-wrap">
            <path class="candle__flame" d="M0 -34 C 7.5 -23 8.5 -13 0 -6 C -8.5 -13 -7.5 -23 0 -34Z" fill="url(#gFlame)"/>
            <path d="M0 -22 C 3 -17 3 -12 0 -9 C -3 -12 -3 -17 0 -22Z" fill="#fff" opacity=".9"/>
          </g>
        </g>
        <path class="candle__smoke" d="M0 -8 C -6 -18 6 -26 0 -36 C -6 -46 6 -54 0 -64" stroke="#e6d8d0" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      g.appendChild(c);
      this.lit.push(true);
      const act = (e) => { e.preventDefault(); this.blow(i); };
      c.addEventListener('click', act);
      c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') act(e); });
    }
    this.candles = $$('.candle', g);
    this.updateCount();

    $('#blowBtn').addEventListener('click', () => this.blowAll());
  };

  Cake.updateCount = function () {
    const k = this.lit.filter(Boolean).length;
    const el = $('#candleCount');
    el.textContent = k === 0 ? 'الشموع كلها اتطفت... اتمنّي أمنية حلوة'
      : k === 1 ? 'فاضل شمعة واحدة منورة'
      : k === 2 ? 'فاضل شمعتين منورين'
      : `${arNum(k)} شموع منورة`;
  };

  Cake.blow = function (i) {
    if (!this.lit[i] || this.celebrated) return;
    this.lit[i] = false;
    const c = this.candles[i];
    c.setAttribute('aria-label', `الشمعة رقم ${arNum(i + 1)} اتطفت`);
    c.setAttribute('aria-disabled', 'true');
    App.music.sfx('blow');
    const flame = c.querySelector('.candle__flame-wrap'), light = c.querySelector('.candle__light'), smoke = c.querySelector('.candle__smoke');
    const d = App.reduced ? 0 : 1;
    const L = smoke.getTotalLength();
    gsap.timeline()
      .to(flame, { skewX: -28, scaleY: .75, duration: .14 * d, ease: 'power2.out', svgOrigin: '0 -6' })
      .to(flame, { skewX: -38, scaleY: .1, scaleX: .4, duration: .26 * d, ease: 'power2.in', svgOrigin: '0 -6' })
      .to(light, { opacity: 0, duration: .3 * d }, '<')
      .fromTo(smoke, { opacity: .8, strokeDasharray: L, strokeDashoffset: L, y: 0 }, { strokeDashoffset: 0, y: -14, duration: 1 * d, ease: 'power1.out' }, '-=.15')
      .to(smoke, { opacity: 0, y: -30, duration: 1.2 * d, ease: 'power1.out' }, '-=.4');

    // the other flames lean in the "wind"
    this.candles.forEach((o, j) => {
      if (j === i || !this.lit[j] || App.reduced) return;
      gsap.fromTo(o.querySelector('.candle__flame-wrap'), { skewX: 0 }, { skewX: -14, duration: .18, yoyo: true, repeat: 1, ease: 'sine.inOut', svgOrigin: '0 -6' });
    });

    this.updateCount();
    if (this.lit.every(v => !v)) gsap.delayedCall(.7 * d, () => this.celebrate());
  };

  Cake.blowAll = function () {
    this.lit.forEach((v, i) => { if (v) gsap.delayedCall(App.reduced ? 0 : i * .14, () => this.blow(i)); });
  };

  Cake.celebrate = function () {
    if (this.celebrated) return;
    this.celebrated = true;
    const sec = $('#surprise'), msg = $('#wishMsg');
    sec.classList.add('is-dark');
    App.music.sfx('wish');
    const r = $('#cake').getBoundingClientRect();
    App.fx.confetti();
    App.fx.burst(r.left + r.width / 2, r.top + r.height * .2, { count: 120, power: 10 });
    const d = App.reduced ? 0 : 1;
    App.anim.hideStep('#wishText');
    App.anim.prepHeart('.cake__msg-heart');
    gsap.timeline({ onComplete: () => { gsap.set(msg, { height: 'auto' }); ScrollTrigger.refresh(); } })
      .set(msg, { visibility: 'visible' })
      .fromTo(msg, { height: 0 }, { height: () => msg.scrollHeight, duration: .9 * d, ease: 'expo.inOut' })
      .add(App.anim.drawHeart('.cake__msg-heart', { duration: 1.3 }), .45 * d)
      .add(App.anim.stepReveal('#wishText', 1.4 * d || .01, !App.reduced), .55 * d)
      .fromTo('#wishSub', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .8 * d, ease: 'power3.out' }, 1.6 * d)
      .to('#blowBtn', { autoAlpha: 0, duration: .3 * d, onComplete: () => { $('#blowBtn').hidden = true; } }, 0);
    $('#cakeHint').textContent = 'كل سنة وإنتِ طيبة... أمنيتك هتتحقق إن شاء الله.';
  };

  /* ===================== LETTER ===================== */
  const Letter = { opened: false };

  Letter.init = function () {
    this.env = $('#envelope');
    this.paper = $('#paper');
    this.env.addEventListener('click', () => this.open());
  };

  Letter.open = function () {
    if (this.opened) return;
    this.opened = true;
    const env = this.env, paper = this.paper, wrap = $('#envWrap');
    env.setAttribute('aria-expanded', 'true');
    App.music.sfx('paper');
    const d = App.reduced ? 0 : 1;
    const lines = $$('.paper__in > *', paper);
    const refresh = () => { ScrollTrigger.refresh(); App.lenis && App.lenis.resize && App.lenis.resize(); };

    gsap.timeline()
      .to('.envelope__tap, .envelope__text', { autoAlpha: 0, duration: .18 * d }, 0)
      .to('.envelope__seal', { scale: .15, rotation: 35, autoAlpha: 0, duration: .32 * d, ease: 'power2.in' }, 0)
      // Collapse the triangular flap in place, so it never covers the viewport.
      .to('.envelope__flap', { scaleY: 0, transformOrigin: '50% 0%', duration: .48 * d, ease: 'power3.inOut' }, .12 * d)
      .to('.envelope__card', { yPercent: -18, duration: .45 * d, ease: 'power3.out' }, .28 * d)
      .to(env, { y: 18, scale: .94, autoAlpha: 0, duration: .28 * d, ease: 'power2.in' }, .65 * d)
      .add(() => {
        wrap.hidden = true;
        paper.classList.add('is-open');
        refresh();
        if (App.ui) App.ui.scrollTo(paper);
      }, .94 * d)
      .fromTo(paper, { autoAlpha: 0, y: 28, scale: .98 },
        { autoAlpha: 1, y: 0, scale: 1, duration: .75 * d, ease: 'power3.out' }, .95 * d)
      .fromTo(lines, { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, stagger: .07 * d, duration: .5 * d, ease: 'power2.out' }, 1.18 * d)
      .add(() => {
        if (!App.reduced) {
          const r = paper.getBoundingClientRect();
          App.fx.burst(r.left + r.width / 2, Math.max(60, r.top + 40), { count: 38, power: 5 });
        }
        refresh();
        paper.focus({ preventScroll: true });
      });
  };

  App.birthday = {
    init() { Cake.build(); Letter.init(); },
    cake: Cake, letter: Letter
  };
})();
