/* =========================================================
   particles.js — one shared canvas for gold dust, bursts
   and confetti. Driven by gsap.ticker (single rAF loop).
   ========================================================= */
(function () {
  const COLORS = ['#E2C48A', '#C6A46A', '#E8D2A8', '#FFF9F0', '#D9A6A6'];
  const CONFETTI = ['#C6A46A', '#E8D2A8', '#D9A6A6', '#FFF9F0', '#7a3348', '#E2C48A'];

  const fx = {
    canvas: null, ctx: null, w: 0, h: 0, dpr: 1,
    dust: [], parts: [], ambientOn: false, running: false, dustAlpha: 0,

    init() {
      this.canvas = document.getElementById('fx');
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);
      this.resize();
      window.addEventListener('resize', this.resize, { passive: true });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.stop(); else this.start();
      });
    },

    resize() {
      const mobile = window.innerWidth < 768;
      // phones: the address bar resizes the viewport while scrolling — ignore height-only changes
      if (this.w === window.innerWidth && this.canvas.width && App.isTouch) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, App.lite ? 1 : 2);
      this.w = window.innerWidth; this.h = App.isTouch ? Math.max(window.innerHeight, screen.height || 0) : window.innerHeight;
      this.canvas.width = this.w * this.dpr; this.canvas.height = this.h * this.dpr;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const target = App.reduced ? 0 : (mobile ? 22 : 70);
      while (this.dust.length < target) this.dust.push(this.makeDust(true));
      this.dust.length = target;
    },

    makeDust(randomY) {
      return {
        x: Math.random() * this.w,
        y: randomY ? Math.random() * this.h : this.h + 10,
        r: Math.random() * 1.6 + .4,
        vy: -(Math.random() * .25 + .08),
        vx: (Math.random() - .5) * .12,
        t: Math.random() * Math.PI * 2,
        ts: Math.random() * .02 + .006,
        c: COLORS[(Math.random() * 3) | 0]
      };
    },

    ambient(on) {
      this.ambientOn = on;
      if (on) this.start();
    },

    start() {
      if (this.running || document.hidden) return;
      this.running = true;
      gsap.ticker.add(this.tick);
    },
    stop() {
      this.running = false;
      gsap.ticker.remove(this.tick);
    },

    /* Radiant spark burst from a point (viewport coords) */
    burst(x, y, opts = {}) {
      if (App.reduced) return;
      const count = opts.count || (window.innerWidth < 768 ? 60 : 110);
      const power = opts.power || 9;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = Math.random() * power + 1.5;
        this.parts.push({
          type: Math.random() < .3 ? 'star' : 'dot',
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5,
          g: .09, drag: .955, life: 1, decay: Math.random() * .012 + .009,
          r: Math.random() * 2.4 + .8, c: COLORS[(Math.random() * COLORS.length) | 0], rot: Math.random() * 6
        });
      }
      this.start();
    },

    /* Confetti cannons from both bottom corners */
    confetti(opts = {}) {
      if (App.reduced) return;
      const count = opts.count || (window.innerWidth < 768 ? 90 : 170);
      for (let i = 0; i < count; i++) {
        const left = i % 2 === 0;
        const a = (left ? -Math.PI / 3 : -Math.PI * 2 / 3) + (Math.random() - .5) * .7;
        const s = Math.random() * 13 + 9;
        this.parts.push({
          type: 'confetti',
          x: left ? -10 : this.w + 10, y: this.h * .85,
          vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          g: .22, drag: .975, life: 1, decay: Math.random() * .004 + .004,
          w: Math.random() * 7 + 5, h: Math.random() * 4 + 3,
          rot: Math.random() * 6, vr: (Math.random() - .5) * .35, flip: Math.random() * 6,
          c: CONFETTI[(Math.random() * CONFETTI.length) | 0]
        });
      }
      this.start();
    },

    tick() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);

      // ambient dust fades in/out softly
      this.dustAlpha += ((this.ambientOn ? 1 : 0) - this.dustAlpha) * .03;
      if (this.dustAlpha > .01) {
        for (const p of this.dust) {
          p.x += p.vx; p.y += p.vy; p.t += p.ts;
          if (p.y < -10) Object.assign(p, this.makeDust(false));
          const a = (Math.sin(p.t) * .5 + .5) * .7 * this.dustAlpha;
          ctx.globalAlpha = a;
          ctx.fillStyle = p.c;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        }
      }

      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.g;
        p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        if (p.life <= 0 || p.y > this.h + 40) { this.parts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.min(1, p.life * 1.4);
        ctx.fillStyle = p.c;
        if (p.type === 'confetti') {
          p.rot += p.vr; p.flip += .15;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.scale(1, Math.cos(p.flip));
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        } else if (p.type === 'star') {
          const r = p.r * 2.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - r); ctx.quadraticCurveTo(p.x, p.y, p.x + r, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + r); ctx.quadraticCurveTo(p.x, p.y, p.x - r, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - r); ctx.fill();
        } else {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      if (!this.parts.length && this.dustAlpha < .01 && !this.ambientOn) this.stop();
    }
  };

  App.fx = fx;
})();
