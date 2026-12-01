/* =========================================================
   config.js — every piece of editable content in one place.
   Change texts here; no other file needs touching.
   ========================================================= */
window.App = window.App || {};
App.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
App.isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
App.lite = App.isTouch || window.innerWidth < 1024; // lighter effects for phones & tablets

App.config = {
  name: 'أمينة شعبان',

  /* Memory cards (section 04).
     art: any image inside assets/images/memories/ (svg, jpg, png, webp).
     Add or remove items freely — the gallery rebuilds itself. */
  memories: [
    { art: 'memory-01.svg', title: 'ريحة أكل البيت',        text: 'يوم الجمعة، والبيت كله مستني إيدك الحلوة.' },
    { art: 'memory-02.svg', title: 'دعواتك قبل الامتحان',   text: 'كنا بنخرج مطمنين عشان عارفين إنك بتدعيلنا.' },
    { art: 'memory-03.svg', title: 'حضنك بعد يوم طويل',     text: 'أول ما نرجع، كل التعب كان بيروح.' },
    { art: 'memory-04.svg', title: 'حكايات زمان',           text: 'ضحكتك وإنتِ بتحكيلنا عن أيام زمان.' },
    { art: 'memory-05.svg', title: 'صوتك الصبح',            text: '«يلا اصحوا يا حبايبي، الفطار جاهز» — أحلى منبّه في الدنيا.' },
    { art: 'memory-06.svg', title: 'شاي العصاري',           text: 'قعدة بسيطة معاكي بتساوي الدنيا كلها.' },
    { art: 'memory-07.svg', title: 'إيدك على راسنا',        text: 'وإحنا تعبانين، كانت إيدك أحسن دوا.' },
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
  ],

  /* «هدية مستخبية» — scratch-card coupons, revealed one after another */
  coupons: [
    { label: 'كوبون مفتوح', title: 'يوم كامل ليكي', text: 'إحنا نطبخ ونرتّب ونعمل كل حاجة… وإنتِ عليكي بس ترتاحي وتتدلعي.' },
    { label: 'كوبون خروجة', title: 'خروجة على ذوقك', text: 'المكان اللي تختاريه، والأكل اللي تحبيه، والحساب علينا.' },
    { label: 'كوبون حضن', title: 'حضن مفتوح في أي وقت', text: 'من غير ميعاد ومن غير سبب… كل ما تحتاجيه هتلاقينا.' }
  ]
};
