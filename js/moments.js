/* Small moments that invite touch without blocking the story or scrolling. */
(function () {
  function init() {
    const flowerButton = document.getElementById('flowerTouch');
    const flower = document.querySelector('.hero__flower');
    const loveButton = document.getElementById('sendLove');
    const loveMessage = document.getElementById('loveMessage');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lovePhrases = [
      'بحبك يا أمي، ووجودك في حياتي أجمل هدية.',
      'ضحكتك بتنور قلبي مهما كان يومي صعب.',
      'كل سنة وإنتِ أقرب الناس لقلبي.',
      'صوتك لوحده بيخلّي الدنيا أهدى.',
      'ربنا يفرّح قلبك قد ما بحبك وأكتر.',
      'في كل فرحة حلوة، نفسي تكوني أول واحدة تعرفي.',
      'يا رب أشوفك دايمًا مرتاحة ومبسوطة.',
      'إنتِ غالية عندي أكتر من أي كلام.',
      'بحب تفاصيلك الصغيرة اللي بتخلّي البيت بيت.',
      'هفضل أحبك وأدعي لك من قلبي، يا أمي.'
    ];
    let phraseIndex = 0;

    if (flowerButton && flower) {
      flowerButton.addEventListener('click', () => {
        flowerButton.classList.add('is-touched');
        window.setTimeout(() => flowerButton.classList.remove('is-touched'), 950);
        const r = flower.getBoundingClientRect();
        if (window.App && App.fx && !reduced) {
          App.fx.burst(r.left + r.width * .53, r.top + r.height * .43, { count: 52, power: 5 });
          App.music && App.music.sfx('tap');
        }
        if (!reduced && window.gsap) {
          gsap.fromTo(flower, { scale: .8, rotation: -8, clipPath: 'circle(14% at 50% 50%)' }, {
            scale: 1, rotation: 0, clipPath: 'circle(75% at 50% 50%)',
            duration: 1.25, ease: 'power3.out', overwrite: true,
            clearProps: 'transform,clipPath'
          });
        }
      });
    }

    if (loveButton && loveMessage) {
      loveButton.addEventListener('click', () => {
        loveMessage.textContent = lovePhrases[phraseIndex];
        phraseIndex = (phraseIndex + 1) % lovePhrases.length;
        if (!reduced && window.gsap) {
          gsap.fromTo(loveMessage, { autoAlpha: 0, y: 14 }, {
            autoAlpha: 1, y: 0, duration: .65, ease: 'power3.out', overwrite: true
          });
        }
        loveButton.classList.add('is-sent');
        window.setTimeout(() => loveButton.classList.remove('is-sent'), 500);
        if (window.App && App.music) App.music.sfx('tap');
        if (reduced) return;
        const r = loveButton.getBoundingClientRect();
        if (window.App && App.fx) App.fx.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 24, power: 4 });
        for (let i = 0; i < 7 && document.querySelectorAll('.love-particle').length < 28; i++) {
          const heart = document.createElement('span');
          heart.className = 'love-particle';
          heart.setAttribute('aria-hidden', 'true');
          heart.textContent = '♥';
          heart.style.left = `${r.left + r.width / 2 + (Math.random() - .5) * 70}px`;
          heart.style.top = `${r.top + r.height / 2}px`;
          heart.style.setProperty('--drift', `${(Math.random() - .5) * 150}px`);
          heart.style.setProperty('--duration', `${1.4 + Math.random() * .7}s`);
          document.body.appendChild(heart);
          heart.addEventListener('animationend', () => heart.remove(), { once: true });
        }
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
