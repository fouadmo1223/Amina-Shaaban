/* =========================================================
   gallery.js — memory cards: Swiper carousel on mobile,
   masonry on tablet/desktop, and a Flip-powered viewer.
   ========================================================= */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const arNum = (n) => String(n).padStart(2, '0').replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  const BASE = 'assets/images/memories/';

  const G = { items: [], swiper: null, index: 0, source: null, isOpen: false };

  G.card = function (m, i, variant) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'memcard' + (variant === 'slide' ? ' memcard--slide' : '');
    btn.dataset.index = i;
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.innerHTML =
      `<span class="memcard__media"><img src="${BASE + m.art}" alt="" decoding="async"></span>` +
      `<span class="memcard__body"><span class="memcard__num">ذكرى ${arNum(i + 1)}</span>` +
      `<span class="memcard__title"></span><span class="memcard__text"></span></span>`;
    btn.querySelector('.memcard__title').textContent = m.title;
    btn.querySelector('.memcard__text').textContent = m.text;
    btn.addEventListener('click', () => G.open(i, btn));
    return btn;
  };

  G.build = function () {
    G.items = App.config.memories || [];
    const slides = $('#gallerySlides'), mason = $('#galleryMason');
    G.items.forEach((m, i) => {
      const s = document.createElement('div'); s.className = 'swiper-slide';
      s.appendChild(G.card(m, i, 'slide')); slides.appendChild(s);
      const f = document.createElement('div'); f.className = 'mem';
      f.appendChild(G.card(m, i, 'mason')); mason.appendChild(f);
    });
  };

  G.initSwiper = function () {
    if (typeof Swiper === 'undefined') return;
    G.swiper = new Swiper('#gallerySwiper', {
      slidesPerView: 'auto', centeredSlides: true, spaceBetween: 16, grabCursor: true,
      speed: 700, loop: false, watchSlidesProgress: true,
      // 2D depth effect (3D coverflow breaks tap targets on some phones)
      on: {
        progress(sw) {
          if (App.reduced) return;
          sw.slides.forEach((s) => {
            const p = Math.min(Math.abs(s.progress), 1);
            const card = s.firstElementChild;
            card.style.transform = `scale(${1 - p * .12})`;
            card.style.opacity = String(1 - p * .45);
          });
        },
        setTransition(sw, d) {
          sw.slides.forEach((s) => { s.firstElementChild.style.transition = `transform ${d}ms, opacity ${d}ms`; });
        }
      },
      pagination: { el: '#gallerySwiper .swiper-pagination', clickable: true, dynamicBullets: true },
      a11y: { prevSlideMessage: 'الذكرى السابقة', nextSlideMessage: 'الذكرى التالية', paginationBulletMessage: 'روحي للذكرى {{index}}' }
    });
  };

  G.reveal = function () {
    if (App.reduced) return;
    gsap.set('.mem', { clipPath: 'inset(100% 0% 0% 0%)', y: 60 });
    ScrollTrigger.batch('.mem', {
      start: 'top 90%', once: true,
      onEnter: (batch) => {
        gsap.to(batch, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, stagger: .12, duration: 1.5, ease: 'expo.out' });
        gsap.fromTo(batch.map(b => b.querySelector('img')), { scale: 1.35 }, { scale: 1, stagger: .12, duration: 2, ease: 'expo.out', clearProps: 'transform' });
      }
    });
    gsap.from('#gallerySwiper .swiper-slide', {
      x: -80, autoAlpha: 0, stagger: .1, duration: 1.3, ease: 'expo.out',
      scrollTrigger: { trigger: '#gallerySwiper', start: 'top 85%', once: true }
    });
  };

  /* ---------------- Viewer (lightbox) ---------------- */
  G.lb = {};
  G.fill = function (i) {
    const m = G.items[i];
    G.lb.img.src = BASE + m.art;
    G.lb.img.alt = m.title;
    G.lb.title.textContent = m.title;
    G.lb.text.textContent = m.text;
  };

  G.open = async function (i, sourceEl) {
    if (G.isOpen) return;
    G.isOpen = true; G.index = i; G.source = sourceEl; G.lastFocus = document.activeElement;
    G.fill(i);
    try { await G.lb.img.decode(); } catch (e) { /* show anyway */ }
    App.lenis && App.lenis.stop();
    App.music.sfx('tap');
    G.lb.root.classList.add('is-open');
    G.lb.root.setAttribute('aria-hidden', 'false');
    const d = App.reduced ? 0 : 1;
    gsap.to(G.lb.backdrop, { opacity: 1, duration: .6 * d });
    gsap.to('.lb__btn', { opacity: 1, duration: .5 * d, delay: .4 * d, stagger: .05 });
    gsap.set(G.lb.card, { autoAlpha: 1, x: 0, y: 0, scaleX: 1, scaleY: 1 });
    if (!App.reduced && sourceEl && window.Flip) {
      Flip.fit(G.lb.card, sourceEl, { scale: true });
      gsap.to(G.lb.card, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: .9, ease: 'expo.inOut' });
      gsap.fromTo(G.lb.cap.children, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, stagger: .08, duration: .7, delay: .6, ease: 'power3.out' });
    }
    G.lb.close.focus({ preventScroll: true });
  };

  G.close = function () {
    if (!G.isOpen) return;
    const d = App.reduced ? 0 : 1;
    const finish = () => {
      G.lb.root.classList.remove('is-open');
      G.lb.root.setAttribute('aria-hidden', 'true');
      gsap.set(G.lb.card, { clearProps: 'transform,opacity,visibility' });
      G.isOpen = false;
      App.lenis && App.lenis.start();
      if (G.lastFocus) G.lastFocus.focus({ preventScroll: true });
    };
    gsap.to('.lb__btn', { opacity: 0, duration: .25 * d });
    gsap.to(G.lb.backdrop, { opacity: 0, duration: .6 * d, delay: .2 * d });
    // fly back to the card it came from, if it is still on screen
    const src = G.sourceFor(G.index);
    const r = src && src.getBoundingClientRect();
    const visible = r && r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
    if (!App.reduced && visible && window.Flip) {
      Flip.fit(G.lb.card, src, { scale: true, duration: .8, ease: 'expo.inOut', onComplete: finish });
    } else {
      gsap.to(G.lb.card, { autoAlpha: 0, scale: .9, duration: .4 * d, onComplete: finish });
    }
  };

  G.sourceFor = function (i) {
    // prefer the card that is actually displayed (swiper on mobile, masonry on desktop)
    const cands = $$(`.memcard[data-index="${i}"]`);
    return cands.find(c => c.offsetParent !== null) || G.source;
  };

  G.go = function (dir) {
    const n = G.items.length;
    const next = (G.index + dir + n) % n;
    const d = App.reduced ? 0 : 1;
    // RTL: "next" travels toward the left
    gsap.timeline()
      .to(G.lb.card, { autoAlpha: 0, x: dir * -60 * d, duration: .3 * d, ease: 'power2.in' })
      .add(() => { G.index = next; G.fill(next); if (G.swiper) G.swiper.slideTo(next, 0); })
      .fromTo(G.lb.card, { x: dir * 60 * d }, { autoAlpha: 1, x: 0, duration: .5 * d, ease: 'expo.out' });
    App.music.sfx('tap');
  };

  G.initViewer = function () {
    G.lb = {
      root: $('#lightbox'), backdrop: $('.lb__backdrop'), card: $('#lbCard'), img: $('#lbImg'),
      cap: $('#lbCap'), title: $('#lbTitle'), text: $('#lbText'),
      close: $('#lbClose'), prev: $('#lbPrev'), next: $('#lbNext')
    };
    G.lb.close.addEventListener('click', G.close);
    G.lb.backdrop.addEventListener('click', G.close);
    G.lb.next.addEventListener('click', () => G.go(1));
    G.lb.prev.addEventListener('click', () => G.go(-1));

    document.addEventListener('keydown', (e) => {
      if (!G.isOpen) return;
      if (e.key === 'Escape') G.close();
      else if (e.key === 'ArrowLeft') G.go(1);
      else if (e.key === 'ArrowRight') G.go(-1);
      else if (e.key === 'Tab') {
        const f = [G.lb.close, G.lb.prev, G.lb.next];
        const i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });

    // swipe inside the viewer
    let sx = 0, sy = 0, down = false;
    G.lb.card.addEventListener('pointerdown', (e) => { down = true; sx = e.clientX; sy = e.clientY; });
    G.lb.card.addEventListener('pointerup', (e) => {
      if (!down) return; down = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) G.go(dx > 0 ? 1 : -1);
      else if (dy > 90) G.close();
    });
    G.lb.card.addEventListener('pointercancel', () => { down = false; });
  };

  // images change the page height → re-measure pins (fixes the reasons section pinning too early)
  G.watchImages = function () {
    let t;
    const refresh = () => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 120); };
    $$('.memcard img').forEach((img) => { if (!img.complete) { img.addEventListener('load', refresh, { once: true }); img.addEventListener('error', refresh, { once: true }); } });
  };

  G.init = function () {
    G.build();
    G.watchImages();
    G.initSwiper();
    G.initViewer();
    G.reveal();
  };

  App.gallery = G;
})();
