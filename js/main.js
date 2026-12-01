/* =========================================================
   main.js — boot sequence: plugins, Lenis, modules, intro.
   ========================================================= */
(function () {
  const $ = (s) => document.querySelector(s);

  function initLenis() {
    if (App.reduced || typeof Lenis === 'undefined') return;
    App.lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    App.lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => App.lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    App.lenis.stop(); // locked until the gift is opened
  }

  function revealChrome() {
    gsap.to(['#nav', '#music'], { autoAlpha: 1, y: 0, duration: 1.2, stagger: .15, ease: 'power3.out', delay: .4 });
  }

  function openGift() {
    const btn = $('#openGift');
    if (btn.disabled) return;
    btn.disabled = true;

    // sound needs a user gesture — this click is it
    App.music.unlock();
    if (App.config.audio.startOnOpen) App.music.play();
    App.music.sfx('open');

    const r = btn.getBoundingClientRect();
    App.fx.burst(r.left + r.width / 2, r.top + r.height / 2, { count: window.innerWidth < 768 ? 120 : 200, power: 13 });

    App.anim.introExit(() => {
      document.body.classList.remove('is-locked');
      window.scrollTo(0, 0);
      if (App.lenis) { App.lenis.scrollTo(0, { immediate: true }); App.lenis.start(); }
      ScrollTrigger.refresh();
      App.anim.heroPlay();
      revealChrome();
      App.fx.ambient(!App.reduced);
    });
  }

  function boot() {
    if (typeof gsap === 'undefined') { document.body.classList.remove('is-locked'); $('#intro') && $('#intro').remove(); return; }
    gsap.registerPlugin(ScrollTrigger, Flip);
    ScrollTrigger.config({ ignoreMobileResize: true });
    if (App.reduced) document.documentElement.classList.add('is-reduced');
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);

    gsap.set(['#nav', '#music'], { autoAlpha: 0, y: -10 });

    App.fx.init();
    initLenis();
    App.music.init();
    App.gallery.init();
    App.birthday.init();
    App.scratch.init();
    App.lanterns.init();
    App.anim.introSetup();
    App.anim.heroSetup();
    App.anim.scroll();
    App.ui.init();

    $('#openGift').addEventListener('click', openGift);
    App.ui.buttons();
    window.addEventListener('load', () => ScrollTrigger.refresh());

    const start = () => {
      document.documentElement.classList.remove('fonts-wait');
      ScrollTrigger.refresh();
      App.anim.introPlay();
    };
    // load exactly the fonts the intro uses, then reveal text already in its real font
    const want = ['700 1em "Aref Ruqaa"', '600 1em "El Messiri"', '400 1em "Readex Pro"', '500 1em "Readex Pro"', '300 1em "Readex Pro"', '700 1em "El Messiri"'];
    const fontsReady = document.fonts && document.fonts.load
      ? Promise.all(want.map(f => document.fonts.load(f, 'أمينة شعبان').catch(() => null)))
      : Promise.resolve();
    Promise.race([fontsReady, new Promise(r => setTimeout(r, 3500))]).then(() => requestAnimationFrame(start));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
