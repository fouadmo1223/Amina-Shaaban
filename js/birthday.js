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
    $('#replayBtn').addEventListener('click', () => this.relight());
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
      .to('#blowBtn', { autoAlpha: 0, duration: .3 * d, onComplete: () => { $('#blowBtn').hidden = true; } }, 0)
      .add(() => { const b = $('#replayBtn'); b.hidden = false; gsap.fromTo(b, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .8 * d, ease: 'power3.out' }); }, .6 * d);
    $('#cakeHint').textContent = 'كل سنة وإنتِ طيبة... أمنيتك هتتحقق إن شاء الله.';
  };

  Cake.relight = function () {
    const d = App.reduced ? 0 : 1;
    this.celebrated = false;
    $('#surprise').classList.remove('is-dark');
    const msg = $('#wishMsg');
    gsap.to(msg, { height: 0, duration: .7 * d, ease: 'expo.inOut', onComplete: () => { gsap.set(msg, { visibility: 'hidden' }); ScrollTrigger.refresh(); } });
    this.candles.forEach((c, i) => {
      this.lit[i] = true;
      c.setAttribute('aria-label', `اطفي الشمعة رقم ${arNum(i + 1)}`);
      c.removeAttribute('aria-disabled');
      gsap.to(c.querySelector('.candle__light'), { opacity: 1, duration: .5 * d, delay: i * .1 * d });
      gsap.fromTo(c.querySelector('.candle__flame-wrap'), { scaleX: .2, scaleY: .1, skewX: 0 }, { scaleX: 1, scaleY: 1, duration: 1 * d, delay: i * .1 * d, ease: 'elastic.out(1, .5)', svgOrigin: '0 -6' });
    });
    const b = $('#replayBtn');
    gsap.to(b, { autoAlpha: 0, duration: .3 * d, onComplete: () => { b.hidden = true; } });
    const blow = $('#blowBtn'); blow.hidden = false;
    gsap.fromTo(blow, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .6 * d, delay: .3 * d });
    $('#cakeHint').textContent = 'المسي كل شمعة عشان تطفيها... أو دوسي «انفخي الشموع».';
    this.updateCount();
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
      // 1. break the seal and lift the flap
      .to('.envelope__tap', { autoAlpha: 0, duration: .3 * d })
      .to('.envelope__seal', { scale: 0, rotate: 120, autoAlpha: 0, duration: .5 * d, ease: 'back.in(2)' }, 0)
      .to('.envelope__text', { autoAlpha: 0, y: 10, duration: .4 * d }, .1 * d)
      .to('.envelope__flap', { rotationX: 180, transformPerspective: 900, transformOrigin: '50% 0%', duration: .9 * d, ease: 'power3.inOut' }, .35 * d)
      .to(wrap, { paddingTop: () => $('.envelope__flap').offsetHeight * .95, duration: .9 * d, ease: 'power3.inOut' }, .35 * d)
      .set('.envelope__flap', { zIndex: 0 }, .8 * d)
      // 2. the card rises out of the envelope
      .to('.envelope__card', { yPercent: -48, duration: .9 * d, ease: 'power3.inOut' }, 1.05 * d)
      // 3. the envelope steps aside and the full letter unfolds in its place
      .to(env, { scale: .9, autoAlpha: 0, y: 30, duration: .55 * d, ease: 'power2.in' }, 1.9 * d)
      .add(() => {
        wrap.hidden = true;
        paper.classList.add('is-open');
        refresh();
        if (App.ui) App.ui.scrollTo(paper);
      }, 2.45 * d)
      .fromTo(paper, { autoAlpha: 0, y: 50, scale: .96, clipPath: 'inset(0% 0% 100% 0%)' },
        { autoAlpha: 1, y: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5 * d, ease: 'expo.out' }, 2.5 * d)
      .add(() => {
        if (App.reduced) return;
        const r = paper.getBoundingClientRect();
        App.fx.burst(r.left + r.width / 2, Math.max(60, r.top + 40), { count: 70, power: 7 });
      }, 2.7 * d)
      .fromTo(lines, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, stagger: .12 * d, duration: .8 * d, ease: 'power3.out' }, 2.8 * d)
      .add(() => { gsap.set(paper, { clearProps: 'clipPath,transform' }); refresh(); paper.focus({ preventScroll: true }); });
  };

  App.birthday = {
    init() { Cake.build(); Letter.init(); },
    cake: Cake, letter: Letter
  };
})();
