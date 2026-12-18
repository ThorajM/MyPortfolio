/* Portrait input, lifecycle and timing. Work is dispatched through the
   page's frame scheduler only while a visible view actually changes. */
(() => {
  'use strict';
  const clamp = v => Math.min(1, Math.max(0, v));
  const ramp = v => { const n = clamp(v); return n * n * (3 - 2 * n); };

  function qualityForDevice(config) {
    const level = innerWidth <= 768 ? 'phone' : innerWidth <= 1100 ? 'tablet' : 'desktop';
    const limited = navigator.connection?.saveData || navigator.hardwareConcurrency <= 4 ||
      navigator.deviceMemory <= 4;
    const quality = config.quality[level];
    return limited ? { count: Math.round(quality.count * .65), dpr: 1.2 } : quality;
  }

  class InteractivePortrait {
    constructor(schedule, reduced, finePointer, start) {
      const figure = document.querySelector('.hero-profile');
      /** @type {HTMLDivElement} */
      this.photo = figure.querySelector('.photo');
      this.image = figure.querySelector('img');
      this.canvas = figure.querySelector('canvas');
      this.controls = figure.querySelector('figcaption');
      this.buttons = [...figure.querySelectorAll('button')];
      this.grid = /** @type {HTMLDivElement} */ (document.querySelector('.hero-stage-grid'));
      this.light = /** @type {HTMLDivElement} */ (document.querySelector('.spotlight'));
      this.mark = /** @type {SVGSVGElement} */ (figure.querySelector('.portrait-mark'));
      this.orbit = /** @type {SVGSVGElement} */ (figure.querySelector('.portrait-orbits'));
      this.depth = /** @type {HTMLDivElement} */ (figure.querySelector('.portrait-depth'));
      this.config = window.portraitConfig;
      this.schedule = schedule;
      this.start = start;
      this.reduced = reduced;
      this.pointer = finePointer;
      this.scroll = { p: 0 };
      this.state = { x: 0, y: 0, pressure: 0, mx: 0, my: 0, blend: 0,
        effect: 'data', assembly: 1, visibility: 1 };
      this.target = { x: 0, y: 0, pressure: 0, mx: 0, my: 0 };
      this.mode = 'human';
      this.events = new AbortController();
      const options = { signal: this.events.signal, passive: true };
      this.buttons.forEach(btn => btn.addEventListener('click', () => this.select(btn.dataset.mode), options));
      this.controls.addEventListener('keydown', e => this.keyboard(e), { signal: this.events.signal });
      this.photo.addEventListener('pointermove', e => this.point(e), options);
      this.photo.addEventListener('pointerdown', e => this.point(e), options);
      this.photo.addEventListener('pointerleave', () => this.resetPointer(), options);
      this.photo.addEventListener('pointercancel', () => this.resetPointer(), options);
      this.photo.addEventListener('pointerup', e => {
        if (e.pointerType === 'touch') this.resetPointer();
      }, options);
      this.observer = new IntersectionObserver(entries => {
        this.inView = entries[entries.length - 1].isIntersecting;
        this.activate();
      });
      this.observer.observe(this.photo);
      document.addEventListener('visibilitychange', () => this.activate(), options);
      reduced.addEventListener('change', () => this.activate(), options);
      this.canvas.addEventListener('contextlost', () => this.dispose(), options);
      window.addEventListener('pagehide', event => {
        if (!event.persisted) this.dispose();
      }, options);
      this.image.decode().then(() => {
        if (this.events.signal.aborted) return;
        if (this.start !== null && performance.now() - this.start > this.config.entranceMs * .25) {
          this.start = null;
        }
        this.loaded = true;
        this.activate();
      }).catch(() => this.dispose());
    }

    /* 1. The source can finish decoding after the intro or on a deep link.
       In either case never restart the show or block the HTML photograph. */
    activate() {
      this.active = this.inView && !document.hidden && !this.reduced.matches && this.loaded;
      if (!this.active) {
        if (this.inView === false || document.hidden) this.finishEntrance();
        this.resetPointer();
        if (this.reduced.matches) this.release();
        return;
      }
      this.measure();
      this.request();
    }

    measure() {
      if (!this.active) return;
      const quality = qualityForDevice(this.config);
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, quality.dpr);
      if (!w || !h) return;
      try {
        if (this.count !== quality.count) {
          this.field?.destroy();
          this.field = new window.PortraitParticles(this.canvas, this.image, this.config, quality);
          this.count = quality.count;
        }
        if (w !== this.field.w || h !== this.field.h || dpr !== this.field.dpr) {
          this.field.resize(w, h, dpr);
          this.home();
          this.resetPointer();
          this.request();
        }
        this.controls.hidden = false;
      } catch {
        // Tainted canvas, denied readback or insufficient graphics memory.
        this.dispose();
      }
    }

    request() {
      this.changed = true;
      if (this.active) this.schedule();
    }

    finishEntrance() {
      if (this.start === null) return;
      this.start = null;
      this.state.visibility = this.state.assembly = 1;
      this.state.blend = 0;
    }

    home() {
      const { face } = this.config;
      const { w, h, iw } = this.field;
      this.target.x = this.state.x = w / 2 + (face.x - .5) * iw;
      this.target.y = this.state.y = face.y * h;
    }

    /* 2. Native buttons handle Tab, Enter and Space. In Scan the arrows
       move the lens. Home and End always jump to the first or last view. */
    select(mode) {
      this.finishEntrance();
      this.mode = mode;
      this.buttons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode)));
      if (mode === 'scan') this.home();
      this.request();
    }

    keyboard(event) {
      const current = this.buttons.indexOf(event.target);
      const key = event.key;
      if (current < 0 || !['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(key)) return;
      event.preventDefault();
      const direction = key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 1;
      if (this.mode === 'scan' && current === 2 && key.startsWith('Arrow')) {
        const axis = key === 'ArrowUp' || key === 'ArrowDown' ? 'y' : 'x';
        this.target[axis] += this.config.scanner.step * direction;
        this.limitLens();
        this.request();
        return;
      }
      const next = key === 'Home' ? 0 : key === 'End' ? 2 : (current + direction + 3) % 3;
      this.buttons[next].focus({ preventScroll: true });
      this.select(this.buttons[next].dataset.mode);
    }

    limitLens() {
      const { left, iw, h } = this.field;
      this.target.x = left + iw * clamp((this.target.x - left) / iw);
      this.target.y = h * clamp(this.target.y / h);
    }

    point(event) {
      if (!this.active || !this.field || this.scroll.p > 0 || this.start !== null) return;
      const fine = this.pointer.matches && event.pointerType !== 'touch';
      if (!fine && this.mode !== 'scan') return;
      const box = this.photo.getBoundingClientRect();
      const u = (event.clientX - box.left) / box.width;
      const v = (event.clientY - box.top) / box.height;
      const { target, field } = this;
      target.mx = fine ? 2 * u - 1 : 0;
      target.my = fine ? 2 * v - 1 : 0;
      target.pressure = fine ? 1 : 0;
      target.x = field.w / 2 + (u - .5) * this.photo.clientWidth;
      target.y = v * field.h;
      if (this.mode === 'scan') this.limitLens();
      if (!this.state.pressure && this.mode !== 'scan') {
        this.state.x = target.x;
        this.state.y = target.y;
      }
      this.request();
    }

    resetPointer() {
      this.target.mx = this.target.my = this.target.pressure = 0;
      this.request();
    }

    setScroll(progress) {
      this.scroll = progress;
      if (progress.p > 0) {
        this.finishEntrance();
        this.resetPointer();
      }
      this.changed = true;
    }

    /* 3. The same timebase drives the text masks, particles and counters. */
    transition(now, dt) {
      const state = this.state;
      const duration = this.config.entranceMs;
      if (this.start !== null) {
        const t = (now - this.start) / duration;
        if (t < 1 && document.documentElement.classList.contains('intro')) {
          state.visibility = ramp(t / .12);
          state.assembly = clamp((t - .3 / 2.2) / (1 / 2.2));
          state.blend = 1 - ramp((t - 1.3 / 2.2) / (.5 / 2.2));
          return true;
        }
        this.finishEntrance();
      }
      if (!state.blend && this.mode !== 'human') state.effect = this.mode;
      const goal = this.mode === state.effect ? 1 : 0;
      state.blend = clamp(state.blend + (goal ? 1 : -1) * dt / 285);
      return state.blend !== goal || (this.mode !== 'human' && state.effect !== this.mode);
    }

    follow(dt) {
      const { state, target, config } = this;
      let moving = false;
      for (const key of ['mx', 'my', 'pressure', 'x', 'y']) {
        const delta = target[key] - state[key];
        const arrival = key === 'x' || key === 'y';
        if (Math.abs(delta) < (arrival ? .1 : .001)) state[key] = target[key];
        else {
          const decay = arrival ? 43 : target.pressure ? 77 : config.particles.returnMs / 6.9;
          state[key] += delta * (1 - Math.exp(-dt / decay));
          moving = true;
        }
      }
      const { mx, my } = state;
      const { depth } = config;
      const place = (layer, n, vertical = n) => {
        layer.style.translate = mx || my ? (mx * n) + 'px ' + (my * vertical) + 'px' : '';
      };
      place(this.grid, -depth.grid);
      place(this.mark, -depth.monogram);
      place(this.orbit, depth.orbit);
      place(this.depth, depth.portrait, 0);
      this.light.style.opacity = String(state.pressure * .38);
      this.light.style.transform = 'translate(' + (mx * 22 - 50) + '%, ' + (my * 22 - 50) + '%)';
      return moving;
    }

    render(now) {
      if (!this.active || !this.changed || !this.field) return;
      this.changed = false;
      const dt = Math.max(1, Math.min(48, now - (this.last || 0)));
      this.last = now;
      const moving = this.follow(dt);
      const changing = this.transition(now, dt);
      try {
        const opacity = this.field.draw(this.state, this.scroll);
        this.image.style.opacity = String(opacity);
        if (moving || changing) this.request();
      } catch {
        this.dispose();
      }
    }

    release() {
      this.controls.hidden = true;
      this.image.style.opacity = '';
      this.light.style.opacity = '0';
      this.grid.style.translate = this.depth.style.translate = this.mark.style.translate = this.orbit.style.translate = '';
      this.field?.destroy();
      this.field = this.count = null;
      this.start = null;
      this.state.assembly = this.state.visibility = 1;
      this.state.blend = this.state.mx = this.state.my = this.state.pressure = 0;
    }

    dispose() {
      this.active = false;
      this.events.abort();
      this.observer.disconnect();
      this.release();
    }
  }

  window.InteractivePortrait = InteractivePortrait;
})();
