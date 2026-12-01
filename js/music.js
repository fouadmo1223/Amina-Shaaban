/* =========================================================
   music.js — background music (never autoplays before a tap)
   + small synthesized sound effects via Web Audio.
   ========================================================= */
(function () {
  const music = {
    audio: null, ctx: null, gain: null, master: null, useGraph: false,
    playing: false, volume: .45, ui: {},

    init() {
      const cfg = App.config.audio;
      this.volume = cfg.volume;
      this.ui.wrap = document.getElementById('music');
      this.ui.btn = document.getElementById('musicToggle');
      this.ui.vol = document.getElementById('musicVol');

      this.audio = new Audio();
      this.audio.src = cfg.music;
      this.audio.loop = true;
      this.audio.preload = 'none';
      this.audio.addEventListener('error', () => this.setUI(false));

      this.ui.vol.value = this.volume;
      this.paintVol();

      this.onToggle = () => this.toggle();
      this.onVol = (e) => { this.volume = +e.target.value; this.paintVol(); this.applyVolume(.15); };
      this.ui.btn.addEventListener('click', this.onToggle);
      this.ui.vol.addEventListener('input', this.onVol);

      // touch: long-press reveals the volume slider
      let t;
      this.ui.btn.addEventListener('pointerdown', () => { t = setTimeout(() => this.ui.wrap.classList.toggle('is-open'), 450); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => this.ui.btn.addEventListener(ev, () => clearTimeout(t)));
    },

    /* Must be called from inside a user gesture */
    unlock() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = .6;
      this.master.connect(this.ctx.destination);
      // On http(s) route music through a GainNode (works on iOS, where element.volume is read-only).
      // On file:// the browser would mute a cross-origin graph, so we fall back to element.volume.
      if (location.protocol !== 'file:') {
        try {
          const src = this.ctx.createMediaElementSource(this.audio);
          this.gain = this.ctx.createGain();
          this.gain.gain.value = 0;
          src.connect(this.gain).connect(this.ctx.destination);
          this.useGraph = true;
        } catch (e) { this.useGraph = false; }
      }
    },

    paintVol() { this.ui.vol.style.setProperty('--v', (this.volume * 100) + '%'); },

    applyVolume(dur) {
      const v = this.playing ? this.volume : 0;
      if (this.useGraph) {
        const g = this.gain.gain, now = this.ctx.currentTime;
        g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(v, now + dur);
      } else {
        gsap.to(this.audio, { volume: v, duration: dur, ease: 'sine.inOut', overwrite: true });
      }
    },

    play() {
      this.unlock();
      if (!this.useGraph) this.audio.volume = 0;
      const p = this.audio.play();
      this.playing = true;
      this.setUI(true);
      this.applyVolume(2.5);
      if (p && p.catch) p.catch(() => { this.playing = false; this.setUI(false); });
    },

    pause() {
      this.playing = false;
      this.setUI(false);
      this.applyVolume(.6);
      clearTimeout(this._pt);
      this._pt = setTimeout(() => { if (!this.playing) this.audio.pause(); }, 650);
    },

    toggle() { this.playing ? this.pause() : this.play(); },

    setUI(on) {
      this.ui.wrap.classList.toggle('is-playing', on);
      this.ui.btn.setAttribute('aria-pressed', String(on));
      this.ui.btn.setAttribute('aria-label', on ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى');
    },

    /* ---------- Synthesized SFX ---------- */
    sfx(name) {
      if (!App.config.audio.sfx || !this.ctx || !this.playing) return;
      const c = this.ctx, now = c.currentTime;
      const tone = (f, t, d, type = 'sine', vol = .18) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0, now + t);
        g.gain.linearRampToValueAtTime(vol, now + t + .015);
        g.gain.exponentialRampToValueAtTime(.0001, now + t + d);
        o.connect(g).connect(this.master); o.start(now + t); o.stop(now + t + d + .05);
      };
      const noise = (t, d, freq, q, vol) => {
        const len = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
        g.gain.setValueAtTime(vol, now + t); g.gain.exponentialRampToValueAtTime(.0001, now + t + d);
        s.connect(f).connect(g).connect(this.master); s.start(now + t);
      };
      switch (name) {
        case 'open': [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, i * .09, 1.8, 'sine', .12)); break;
        case 'blow': noise(0, .55, 900, .7, .35); break;
        case 'wish': [783.99, 987.77, 1174.66, 1567.98, 1975.53, 2349.3].forEach((f, i) => tone(f, i * .07, 1.4, 'triangle', .07)); break;
        case 'paper': noise(0, .25, 2500, 1.2, .2); noise(.18, .3, 1800, 1, .15); break;
        case 'tap': tone(1318.5, 0, .35, 'sine', .06); break;
        case 'scratch': noise(0, .09, 3200, .9, .06); break;
      }
    }
  };

  App.music = music;
})();
