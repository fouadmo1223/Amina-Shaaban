/* =========================================================
   config.js — every piece of editable content in one place.
   Change texts here; no other file needs touching.
   ========================================================= */
window.App = window.App || {};
App.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
App.isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
App.lite = App.isTouch || window.innerWidth < 1024; // lighter effects for phones & tablets
if (App.lite) document.documentElement.classList.add('is-touch-layout');

App.config = {
  name: 'أمينة شعبان',

  /* Memory cards (section 04).
     art: any image inside assets/images/memories/ (svg, jpg, png, webp).
     Add or remove items freely — the gallery rebuilds itself. */
  memories: [
    { art: 'memory-01.svg', title: 'ريحة أكل البيت',        text: 'يوم الجمعة، والبيت كله مستني إيدك الحلوة.' },
    { art: 'memory-02.svg', title: 'دعواتك قبل الامتحان',   text: 'كنا بنخرج مطمنين عشان عارفين إنك بتدعيلنا.' },
    { art: 'memory-04.svg', title: 'حكايات زمان',           text: 'ضحكتك وإنتِ بتحكيلنا عن أيام زمان.' },
    { art: 'memory-08.svg', title: 'فرحتك بينا',            text: 'كل نجاح لينا كانت فرحتك بيه أكبر من فرحتنا.' }
  ],

  audio: {
    music: 'assets/audio/background-music.mp3', // replace with any mp3 you like
    volume: 0.45,
    startOnOpen: true,   // music starts (softly) when she taps «افتحي هديتك»
    sfx: true            // gentle synthesized sound effects
  },

  candles: 5,

  /* «فوانيس الدعوات» — one دعوة per lantern */
  duas: [
    'ربنا يديكي الصحة وطولة العمر',
    'ربنا يفرّح قلبك زي ما فرّحتي قلوبنا',
    'ربنا يرزقك راحة البال والسكينة',
    'ربنا يحقق لك كل اللي بتتمنيه',
    'ربنا يبارك في أيامك ويملاها ضحك',
    'ربنا يجازيكي عن تعبك معانا كل خير',
    'ربنا يخليكي لينا وما يحرمناش منك أبدًا',
    'ربنا يكتبلك الجنة من غير حساب'
  ]
};
