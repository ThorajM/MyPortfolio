/* Thoraj Mamidala • native scrolling and progressive enhancement */
(() => {
  'use strict';

  /* 1. Shared motion preferences, geometry and frame scheduler */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 980px)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const motion = () => !reduced.matches;
  const clamp = x => Math.max(0, Math.min(1, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const range = (x, a, b) => clamp((x - a) / (b - a));
  const ease = t => t * t * (3 - 2 * t);
  const phase = (x, a, b) => ease(range(x, a, b));
  const px = x => x + 'px';
  const topOf = el => el.getBoundingClientRect().top + scrollY;
  const translate = (x, y) => 'translate3d(' + px(x) + ',' + px(y) + ',0)';
  const fade = (el, opacity) => { el.style.opacity = opacity; };
  const renderers = [];
  const measurements = [];
  let scheduled = 0;
  let dirty = true;
  let height, width, extent, navHeight;

  let portrait;
  let sitePending = true;

  function update(now = performance.now()) {
    scheduled = 0;
    if (dirty) {
      dirty = false;
      width = root.clientWidth;
      height = innerHeight;
      navHeight = $('#navbar').offsetHeight;
      measurements.forEach(measure => measure());
      extent = root.scrollHeight - height;
    }
    if (sitePending) {
      sitePending = false;
      renderers.forEach(render => render(scrollY));
    }
    portrait?.render(now);
  }
  function requestUpdate() {
    sitePending = true;
    requestFrame();
  }
  function requestFrame() {
    if (!scheduled) scheduled = requestAnimationFrame(update);
  }
  function refresh() {
    dirty = true;
    requestUpdate();
  }

  /* 2. Hero entrance, portrait reveal and counters */
  function count(elements, duration = 650, controller) {
    if (!motion()) return;
    const stats = elements.map(el => ({ el, text: el.textContent, value: parseInt(el.textContent, 10), width: el.offsetWidth }));
    stats.forEach(({ el, width }) => { el.style.minWidth = px(width); });
    const start = performance.now();
    function tick(now) {
      const t = motion() && !controller?.aborted ? phase(now - start, 0, duration) : 1;
      stats.forEach(({ el, value, text }) => {
        el.textContent = text.replace(String(value), Math.round(value * t));
        if (t === 1) el.style.minWidth = '';
      });
      if (t < 1) requestAnimationFrame(tick);
    }
    tick(start);
  }

  // Capture the SVG stream once, before the paper moves. Its viewBox spans
  // the final 93% of the stage, so these normalized targets survive resizes.
  function streamTargets(svg) {
    const paths = Array.from(svg.children).filter((_, i) => i % 5 === 0);
    const targets = new Float32Array(paths.length * 96 * 2);
    paths.forEach((path, i) => {
      const length = path.getTotalLength();
      for (let j = 0; j < 96; j++) {
        const point = path.getPointAtLength(length * j / 95);
        const index = (i * 96 + j) * 2;
        targets[index] = point.x / 1000;
        targets[index + 1] = .07 + .93 * point.y / 500;
      }
    });
    return targets;
  }

  // The lines first appear behind the portrait as the paper lifts.
  function drawStream(svg, lanes) {
    for (let i = 0; i < lanes; i++) {
      const t = i / (lanes - 1);
      const path = document.createElementNS(svg.namespaceURI, 'path');
      const start = mix(380, 202, t);
      const crest = mix(22, 340, t);
      const end = mix(32, 232, t);
      path.setAttribute('d', [
        'M', -20, start,
        'C', 186, start - 45, 150, crest, 418, 211 + 32 * t,
        'S', 752, 455 - 242 * t, 1020, end
      ].join(' '));
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.append(path);
    }
  }

  function heroSection() {
    const clock = $('#localTime');
    const localTime = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit'
    });
    let timer;
    const updateClock = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      clock.dateTime = clock.textContent = localTime.format(new Date());
      timer = setTimeout(updateClock, 60000 - Date.now() % 60000);
    };
    document.addEventListener('visibilitychange', updateClock);
    updateClock();
    drawStream($('.stream-wide'), 32);
    let intro = motion() && !location.hash && scrollY < 2 && !document.hidden;
    try {
      const key = 'thoraj.hero.seen';
      intro = intro && !sessionStorage.getItem(key);
      if (intro) sessionStorage.setItem(key, '1');
    } catch { /* Storage can be unavailable in private browsing. */ }
    const start = performance.now();
    const duration = window.portraitConfig?.entranceMs || 2200;
    const opening = $('.opening');
    const introEvents = new AbortController();
    let introTimer, counterTimer;
    const finish = () => {
      if (!root.classList.contains('intro')) return;
      clearTimeout(introTimer);
      clearTimeout(counterTimer);
      introEvents.abort();
      root.classList.remove('intro');
      portrait?.request();
    };
    if (intro) {
      root.style.setProperty('--intro-duration', duration + 'ms');
      root.classList.add('intro');
      introTimer = setTimeout(finish, duration);
      // Keep every link actionable even during its masked entrance.
      ['pointerdown', 'focusin', 'keydown'].forEach(type => {
        document.addEventListener(type, finish, { signal: introEvents.signal, passive: true });
      });
      counterTimer = setTimeout(() => {
        count($$('.hstat-num'), duration * 4 / 22, introEvents.signal);
      }, duration * 18 / 22);
    }

    if (window.InteractivePortrait && window.PortraitParticles && window.portraitConfig) {
      portrait = new window.InteractivePortrait(requestFrame, reduced, pointer, intro ? start : null);
      measurements.push(() => portrait.measure());
    }
    const visibility = () => {
      if (document.hidden) finish();
      requestUpdate();
    };
    document.addEventListener('visibilitychange', visibility);
    renderers.push(y => {
      opening.classList.toggle('signals-active', !document.hidden && motion() && y < height * .6);
      if (!motion() || y > 1) finish();
    });
  }

  /* 3. Transparent, bounded, direction-aware image sequence.
     A positive count (or the converter's inventory) opts in to networking. */
  class ScrollImageSequence {
    constructor(canvas, options, directory) {
      this.canvas = canvas;
      this.context = canvas.getContext('2d');
      this.options = options;
      this.directory = directory;
      this.cache = new Map();
      this.failed = new Set();
      this.loading = new Set();
      this.controller = new AbortController();
      this.limit = options.cacheMB * 1024 ** 2 * (compact.matches ? .45 : 1);
      this.bytes = 0;
      this.direction = 1;
      this.target = options.start;
      this.queue = [];
      this.active = true;
      this.seek(options.start);
    }

    frameAt(p) {
      const { start, grab, pull, release, final } = this.options;
      const keys = [[.3, start], [.45, grab], [.48, pull[0]], [.75, pull[1]], [.85, release], [.96, final]];
      for (let i = 1; i < keys.length; i++) {
        const [a, from] = keys[i - 1];
        const [b, to] = keys[i];
        if (p <= b) return Math.round(mix(from, to, range(p, a, b)));
      }
      return final;
    }

    seek(frame) {
      if (frame !== this.target) this.direction = Math.sign(frame - this.target);
      this.target = frame;
      const { start, count } = this.options;
      const wanted = [frame];
      for (let i = 1; i <= (compact.matches ? 5 : 10); i++) {
        wanted.push(frame + i * this.direction);
        if (i <= 3) wanted.push(frame - i * this.direction);
      }
      this.queue = wanted.filter(n => n >= start && n < start + count &&
        !this.cache.has(n) && !this.failed.has(n) && !this.loading.has(n));
      this.pump();
    }

    pump() {
      while (this.active && this.loading.size < 2 && this.queue.length && this.failed.size < 8) {
        this.load(this.queue.shift());
      }
    }

    async load(n) {
      const { signal } = this.controller;
      this.loading.add(n);
      try {
        const filename = this.options.pattern.replace(/\{(0+)\}/, (_, zeros) => String(n).padStart(zeros.length, '0'));
        const response = await fetch(this.directory + filename, { signal });
        if (!response.ok) throw new Error('Missing frame');
        const bitmap = await createImageBitmap(await response.blob());
        if (signal.aborted) return bitmap.close();
        this.cache.set(n, bitmap);
        this.bytes += bitmap.width * bitmap.height * 4;
        // Keep the closest poses even after a fast reversal or a scrollbar jump.
        while (this.bytes > this.limit && this.cache.size > 1) {
          const oldest = [...this.cache.keys()].sort((a, b) =>
            Math.abs(b - this.target) - Math.abs(a - this.target))[0];
          const victim = this.cache.get(oldest);
          this.bytes -= victim.width * victim.height * 4;
          victim.close();
          this.cache.delete(oldest);
        }
        requestUpdate();
      } catch {
        if (!signal.aborted) this.failed.add(n);
      } finally {
        this.loading.delete(n);
        this.pump();
      }
    }

    draw(p, box) {
      const frame = this.frameAt(p);
      if (this.target !== frame) this.seek(frame);
      let nearest;
      for (const n of this.cache.keys()) {
        if (nearest === undefined || Math.abs(frame - n) < Math.abs(frame - nearest)) nearest = n;
      }
      if (nearest === undefined || Math.abs(frame - nearest) > 6) return null;
      const image = this.cache.get(nearest);
      const ratio = Math.min(devicePixelRatio, compact.matches ? 1.25 : this.options.maxDpr);
      const w = Math.round(box.w * ratio);
      const h = Math.round(box.h * ratio);
      const scale = Math.min(box.w / image.width, box.h / image.height);
      const dw = image.width * scale;
      const dh = image.height * scale;
      const x = (box.w - dw) / 2;
      const y = (box.h - dh) / 2;
      if (this.last !== nearest || this.canvas.width !== w || this.canvas.height !== h) {
        if (this.canvas.width !== w || this.canvas.height !== h) {
          this.canvas.width = w;
          this.canvas.height = h;
        }
        this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
        this.context.clearRect(0, 0, box.w, box.h);
        this.context.drawImage(image, x, y, dw, dh);
        this.last = nearest;
      }
      return { frame: nearest, x: box.x + x, y: box.y + y, w: dw, h: dh };
    }

    destroy() {
      this.active = false;
      this.controller.abort();
      this.cache.forEach(bitmap => bitmap.close());
      this.cache.clear();
      this.canvas.width = this.canvas.height = 0;
    }
  }

  /* 4. A curved sheet with an independent lip in front of the actor.
     The two gaps let the foreground fingers cover the lip. */
  function websitePullEffect(config) {
    const paper = $('.paper');
    const edge = $('.paper-edge path');
    const grip = $('.grip');
    const rim = $('path', grip);
    const fingers = $$('circle', grip);
    const { hands } = config;
    let coordinates;
    if (hands.file) {
      fetch(hands.file).then(response => response.json()).then(data => {
        coordinates = data;
        requestUpdate();
      }).catch(() => { /* The default grab curve is always available. */ });
    }

    return (p, h, pose) => {
      const lift = phase(p, .45, .75);
      const reach = phase(p, .3, .45);
      const coords = coordinates?.[pose?.frame];
      const release = phase(p, coords ? .85 : .75, .9);
      const gripStrength = reach * (1 - release);
      const { grab, release: high, bend } = config.edge;
      let y = h * mix(mix(1, grab, reach), high, lift);
      const points = [hands.left, hands.right].map((x, i) => {
        const point = coords?.[i];
        if (!pose || !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)) {
          return [width * x, y];
        }
        return [pose.x + pose.w * clamp(point[0]), mix(y, pose.y + pose.h * clamp(point[1]), gripStrength)];
      });
      const [[x1, y1], [x2, y2]] = points;
      y = mix((y1 + y2) / 2, -h * .15, release);
      const tension = h * bend * gripStrength * (.4 + Math.sin(Math.PI * lift));
      const dy = (y2 - y1) / 2;
      const curve = 'M-2 ' + tension + ' C' + x1 * .5 + ' ' + tension + ' ' +
        x1 * .7 + ' ' + -dy + ' ' + x1 + ' ' + -dy +
        ' C' + mix(x1, x2, .24) + ' ' + -dy + ' ' + mix(x1, x2, .76) + ' ' + dy + ' ' + x2 + ' ' + dy +
        ' C' + mix(x2, width, .3) + ' ' + dy + ' ' + mix(x2, width, .5) + ' ' + tension + ' ' + (width + 2) + ' ' + tension;
      paper.style.transform = translate(0, y - h);
      edge.setAttribute('d', curve + ' V' + (-h) + ' H-2 Z');
      fade(grip, pose ? gripStrength : 0);
      grip.style.transform = translate(0, y);
      rim.setAttribute('d', curve);
      fingers.forEach((circle, i) => {
        circle.setAttribute('cx', points[i][0]);
        circle.setAttribute('cy', i ? dy : -dy);
        circle.setAttribute('r', pose ? hands.radius * pose.w : 0);
      });
    };
  }

  /* 5. HeroScrollTransition. Sticky positioning pins the stage after the last
     hero row enters, even if the content is taller than a phone screen. */
  function heroScrollTransition(config) {
    const opening = $('.opening');
    const stage = $('.stage');
    const hero = $('.hero');
    const actions = [$('.hero-cta-row'), $('.hero-bottom'), $('.hero-profile figcaption')];
    const stream = $('.stream-wide');
    const profile = $('.hero-profile');
    const photo = $('.photo');
    const caption = $('figcaption', profile);
    const backdrop = $('.portrait-art');
    const type = $('.backtype');
    const copy = $('.hero-content');
    const name = $('.hero-name');
    const [first, last] = $$('.name-line', name);
    const secondary = $$('.hero-top, .hero-role-line, .hero-desc, .hero-cta-row, .hero-presence', copy);
    const ring = $('.scroll-line svg');
    const bottom = $('.hero-bottom');
    const about = $('.about-copy');
    const target = $('.portrait-landing');
    const canvas = $('.sequence');
    const nav = $('#navbar');
    const pull = websitePullEffect(config);
    const options = { ...config.sequence, ...window.portraitFrames };
    if (!Array.isArray(options.pull) || options.pull.length !== 2 || typeof options.pattern !== 'string' ||
        (options.count && (!window.createImageBitmap || !canvas.getContext('2d')))) {
      options.count = 0;
    }
    const position = config.portrait;
    let h, distance, start, origin, destination, box, sequence, previous, trigger, paths;
    // Keep the existing CSS sticky stage and native anchors. Only progress
    // comes from ScrollTrigger, with native geometry as the script fallback.
    const plugin = window.gsap && window.ScrollTrigger;
    if (plugin) window.gsap.registerPlugin(plugin);
    const discard = () => {
      sequence?.destroy();
      sequence = null;
    };
    window.addEventListener('pagehide', event => {
      discard();
      if (!event.persisted) trigger?.kill();
    });

    measurements.push(() => {
      const enabled = motion() && height >= 560 && typeof CSS !== 'undefined' && CSS.supports('position', 'sticky');
      opening.classList.toggle('pinned', enabled);
      previous = null;
      const intro = $('.about-intro');
      h = intro.offsetHeight;
      // Never crop biography text at large font sizes.
      const pin = enabled && about.offsetHeight + navHeight + 30 < h;
      opening.classList.toggle('pinned', pin);
      distance = pin ? h * (compact.matches ? config.mobileScrollVh : config.scrollVh) / 100 : 0;
      opening.style.setProperty('--travel', px(distance));
      $('#about').style.scrollMarginTop = px(intro.offsetHeight - navHeight - 16);
      const directory = compact.matches && options.mobileDirectory || options.directory;
      if (sequence && (!pin || sequence.directory !== directory)) discard();
      if (!pin) {
        trigger?.kill();
        trigger = null;
        return;
      }
      const excess = Math.max(0, hero.offsetHeight - h);
      start = topOf(opening) + excess;
      stage.style.top = px(-excess);
      if (plugin) {
        if (!trigger) {
          trigger = plugin.create({
            id: 'portrait-pull', start: () => start, end: () => start + distance,
            onUpdate: requestUpdate
          });
        } else if (trigger.start !== start || trigger.end !== start + distance) trigger.refresh();
      }
      if (portrait) paths ??= streamTargets(stream);
      // Untransformed offsets avoid drift on font loads and mid-scroll resizes.
      origin = {
        x: profile.offsetLeft + profile.offsetWidth / 2,
        y: profile.offsetTop - excess + photo.offsetHeight / 2,
        h: photo.offsetHeight
      };
      destination = {
        x: target.offsetLeft + target.offsetWidth / 2 + intro.offsetLeft,
        y: target.offsetTop + target.offsetHeight / 2,
        scale: Math.min(target.offsetWidth / photo.offsetWidth, target.offsetHeight / origin.h)
      };
      // Keep the bottom crop anchored when fitting a narrow portrait viewport.
      // Allow for both elbows and the final 5.5% push on narrow screens.
      const actorHeight = Math.min(h * position.scale, width * 1.34);
      const actorWidth = Math.min(width, actorHeight * 1.2);
      box = { x: position.x * width - actorWidth / 2, y: (position.y + position.scale / 2) * h - actorHeight,
        w: actorWidth, h: actorHeight };
      Object.assign(canvas.style, { left: px(box.x), bottom: px(h - box.y - box.h),
        width: px(box.w), height: px(box.h) });
    });

    renderers.push(y => {
      if (!distance) {
        if (previous === null) {
          [profile, photo, backdrop, stream, caption, bottom, copy, name, first, last, ...secondary,
            ring, nav, about, type, canvas,
            $('.paper'), $('.grip'), stage].forEach(el => el.removeAttribute('style'));
          actions.forEach(el => { el.inert = false; });
          about.inert = false;
          portrait?.setScroll({ p: 0 });
          previous = 0;
        }
        return;
      }
      trigger?.update();
      const p = trigger ? trigger.progress : clamp((y - start) / distance);
      if (p === previous && (p === 0 || p === 1)) return;
      previous = p;
      const enter = phase(p, 0, .15);
      // Meet the bottom of the viewport as the orbits fade, then finish
      // moving sideways. The jacket always has a baseline during the pull.
      const expand = options.count ? phase(p, .065, .245) : phase(p, .095, .31);
      // On upright tablets the elbow needs the extra room immediately.
      const move = phase(p, .12, .32);
      const center = box.h > width * .9 ? expand : move;
      let pose = null;
      if (options.count > 0 && p < 1) {
        sequence ??= new ScrollImageSequence(canvas, options, compact.matches && options.mobileDirectory || options.directory);
        if (p >= .22) pose = sequence.draw(p, box);
      }
      const exit = phase(p, pose ? .85 : .75, .985);
      const reveal = phase(p, .88, 1);
      const separate = phase(p, .035, options.count ? .245 : .31);
      // Push in slightly on the still, keeping its bottom crop on the baseline.
      // Tracked footage must retain its measured geometry through the grip.
      const push = options.count ? 0 : .055 * phase(p, .34, .77);
      const scale = mix(mix(1 + .07 * enter, (1 + push) * box.h / origin.h, expand), destination.scale, exit);
      const x = mix(mix(origin.x, width * position.x, center), destination.x, exit);
      const actorY = box.y + box.h * (1 - push) / 2;
      const cy = mix(mix(origin.y, actorY, expand), destination.y, exit);
      const navOpacity = 1 - enter + phase(p, .91, 1);

      const footage = pose ? phase(p, .3, .405) * (1 - phase(p, .94, 1)) : 0;
      if (pose) {
        canvas.style.transform = translate(x - width * position.x, cy - actorY) +
          ' scale(' + (scale * origin.h / box.h) + ')';
      }
      fade(canvas, footage);
      fade(photo, 1 - footage);
      profile.style.transformOrigin = '50% ' + px(origin.h / 2);
      profile.style.transform = translate(x - origin.x, cy - origin.y) + ' scale(' + scale + ')';
      fade(backdrop, 1 - separate);
      portrait?.setScroll({ p, x, y: cy, scale, width, height: h, paths, footage });
      profile.style.setProperty('--glow', .8 * (1 - separate));
      const wave = phase(p, .46, .86);
      stream.style.transform = translate(0, (1 - wave) * h * .24) + ' scaleY(' + mix(.42, 1, wave) + ')';
      fade(stream, wave * (1 - .52 * reveal));
      fade(caption, 1 - enter);
      photo.style.setProperty('--fade', (100 - 7 * phase(p, .46, .68)) + '%');
      fade(bottom, 1 - phase(p, .045, .155));
      if (p > 0) ring.style.strokeDashoffset = 1 - clamp(p / .12);
      else ring.style.removeProperty('stroke-dashoffset');
      secondary.forEach(el => fade(el, 1 - phase(p, .025, .155)));
      const split = phase(p, .065, .27);
      first.style.transform = translate(-width * split * .32, 0);
      last.style.transform = translate(width * split * .32, 0);
      fade(name, 1 - phase(p, .105, .26));
      copy.style.transform = translate(0, -h * .065 * phase(p, 0, .24));
      actions.forEach(el => { el.inert = p > .155; });
      copy.style.pointerEvents = p > .155 ? 'none' : '';

      // The name passes behind the portrait on paper, then returns in the dark.
      const darkTitle = p > .75;
      type.classList.toggle('on-dark', darkTitle);
      const headroom = Math.min(.2 * h, Math.max(0, h * position.scale - box.h) * .65);
      const typeY = darkTitle ? h * (.16 - .21 * phase(p, .79, 1)) : -headroom - phase(p, .48, .77) * h * .7;
      const typeX = darkTitle ? 0 : (.45 - p) * width * .2;
      fade(type, darkTitle ? .15 * phase(p, .79, .895) * (1 - phase(p, .90, .995)) :
        phase(p, .225, .375) * (1 - phase(p, .53, .72)));
      type.style.transform = 'translate(-50%, -50%) ' + translate(typeX, typeY);
      pull(p, h, pose);
      fade(about, reveal);
      about.inert = reveal < .5;
      about.style.setProperty('--rise', (1 - reveal) * 110 + '%');
      nav.style.setProperty('--nav-opacity', navOpacity);
      nav.style.pointerEvents = navOpacity < .25 ? 'none' : '';
    });
  }

  /* 6. Animated headings, line-by-line biography and responsive controls */
  function revealContent() {
    const marquee = new IntersectionObserver(entries => entries.forEach(entry => {
      entry.target.classList.toggle('visible', entry.isIntersecting);
    }));
    $$('.marquee').forEach(el => marquee.observe(el));
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        target.classList.add('visible');
        if (target.matches('.stat-num')) count([target]);
        observer.unobserve(target);
      });
    }, { rootMargin: '0px 0px -4% 0px' });
    $$('.reveal-up, .stat-num, .project-card').forEach(el => observer.observe(el));

    // Keep the original paragraphs and emphasis. Measure line breaks only on resize.
    const words = [];
    $$('.about-text p').forEach(p => {
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(/** @type {Text} */ (walker.currentNode));
      nodes.forEach(node => {
        const parts = node.data.split(/(\s+)/).map(word => {
          if (!word.trim()) return word;
          const span = document.createElement('span');
          span.textContent = word;
          words.push(span);
          return span;
        });
        node.replaceWith(...parts);
      });
    });
    let lines;
    measurements.push(() => {
      lines = [];
      words.forEach(word => {
        const top = topOf(word);
        if (!lines.length || top - lines.at(-1).top > 5) lines.push({ top, words: [] });
        lines.at(-1).words.push(word);
      });
    });
    renderers.push(y => {
      lines.forEach(line => {
        const opacity = motion() ? .74 + .26 * phase(y, line.top - height * .85, line.top - height * .54) : 1;
        if (line.opacity === opacity) return;
        line.words.forEach(el => fade(el, opacity));
        line.opacity = opacity;
      });
    });

    const buttons = $$('.service-title button');
    const expand = (btn, open) => {
      btn.setAttribute('aria-expanded', open);
      document.getElementById(btn.getAttribute('aria-controls')).hidden = !open;
    };
    const serviceLayout = () => buttons.forEach((btn, i) => {
      expand(btn, !compact.matches || i === 0);
    });
    buttons.forEach(btn => btn.addEventListener('click', () => {
      expand(btn, btn.getAttribute('aria-expanded') !== 'true');
      refresh();
    }));
    compact.addEventListener('change', serviceLayout);
    serviceLayout();
  }

  /* 7. Pipeline and experience timeline */
  function dataPipeline() {
    const pipeline = $('.pipeline');
    const flow = $('.flow');
    const packet = $('circle', pipeline);
    const steps = ['Data source', 'Data ingestion', 'Data processing', 'Cloud warehouse', 'AI & analytics', 'Business impact'];
    const nodes = ['about', 'services', 'experience', 'projects', 'skills', 'contact'].map((id, i) => {
      const node = document.createElement('span');
      node.className = 'node';
      node.textContent = steps[i];
      pipeline.append(node);
      return { node, section: $('#' + id), offset: 0 };
    });
    const timeline = $('.role-list');
    const roles = $$('.role-item');
    let roleOffsets;
    let start, length, timelineTop, timelineLength, lastHead;
    measurements.push(() => {
      lastHead = null;
      start = topOf(nodes[0].section) + 12;
      length = topOf(nodes.at(-1).section) + parseFloat(getComputedStyle(nodes.at(-1).section).paddingTop) - start;
      Object.assign(pipeline.style, { top: px(start), height: px(length) });
      nodes.forEach((step, i) => {
        const { section, node } = step;
        const offset = i ? topOf(section) + parseFloat(getComputedStyle(section).paddingTop) - start : 0;
        step.offset = offset;
        node.style.top = px(offset);
      });
      for (const path of $$('path', pipeline)) path.setAttribute('d', 'M9 0 V' + length);
      timelineTop = topOf(timeline);
      timelineLength = timeline.offsetHeight;
      roleOffsets = roles.map(role => role.offsetTop + 20);
    });
    renderers.push(y => {
      const head = y + height * .72;
      if (lastHead === head || (head < start && lastHead !== null && lastHead < start)) return;
      lastHead = head;
      const progress = motion() ? range(head, start, start + length) : 1;
      flow.style.strokeDashoffset = 1 - progress;
      packet.style.transform = translate(9, length * progress);
      nodes.forEach(({ node, offset }) => node.classList.toggle('lit', !motion() || head >= offset + start - 1));
      const t = motion() ? range(head, timelineTop, timelineTop + timelineLength) : 1;
      timeline.style.setProperty('--draw', t);
      roles.forEach((role, i) => role.classList.toggle('lit', !motion() || t * timelineLength >= roleOffsets[i]));
    });
  }

  /* 8. Stacked projects and filtering */
  function projectOptions(container, select, initial = 0) {
    const buttons = $$('button', container);
    function activate(index) {
      buttons.forEach((btn, i) => {
        btn.setAttribute('aria-pressed', i === index);
        btn.tabIndex = i === index ? 0 : -1;
      });
      select(index);
    }
    buttons.forEach((btn, i) => {
      btn.addEventListener('click', () => activate(i));
      btn.addEventListener('keydown', e => {
        const n = buttons.length;
        const next = { ArrowLeft: (i + n - 1) % n, ArrowRight: (i + 1) % n,
          Home: 0, End: n - 1 }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        activate(next);
        buttons[next].focus({ preventScroll: true });
      });
    });
    activate(initial);
  }

  function projectPreviews() {
    const roles = $$('.role-preview p');
    projectOptions($('.workspaces .project-options'), index => {
      roles.forEach((role, i) => { role.hidden = i !== index; });
    });

    // The accessible HTML table is the single source of reported model scores.
    const options = $('.benchmark .project-options');
    const headers = $$('.score-table thead th[data-note]');
    const rows = $$('.score-table tbody tr');
    const note = $('.metric-note');
    const chart = document.createElement('ul');
    chart.className = 'score-chart';
    const bars = rows.map(row => {
      const item = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = row.cells[0].textContent;
      const bar = document.createElement('span');
      bar.className = 'score-bar';
      const value = document.createElement('strong');
      item.append(name, bar, value);
      chart.append(item);
      return { item, bar, value };
    });
    headers.forEach(header => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = header.textContent;
      options.append(button);
    });
    $('.score-table').hidden = true;
    options.after(chart);
    projectOptions(options, index => {
      const header = headers[index];
      const scores = rows.map(row => row.cells[header.cellIndex].textContent);
      const best = Math.max(...scores);
      chart.setAttribute('aria-label', 'Held-out test scores for ' + header.textContent);
      bars.forEach(({ item, bar, value }, i) => {
        item.classList.toggle('leading', Number(scores[i]) === best);
        bar.style.setProperty('--score', String(Number(scores[i])));
        value.textContent = scores[i];
      });
      note.textContent = header.dataset.note;
    }, 4);
  }

  function stackedProjects() {
    const grid = $('#projectsGrid');
    const cards = $$('.project-card');
    const buttons = $$('.filter-btn');
    buttons.forEach(btn => btn.addEventListener('click', () => {
      buttons.forEach(b => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', b === btn);
      });
      cards.forEach(card => {
        card.hidden = btn.dataset.filter !== 'all' && card.dataset.category !== btn.dataset.filter;
      });
      refresh();
    }));
    let stack = [];
    measurements.push(() => {
      stack = [];
      grid.style.removeProperty('--card-gap');
      cards.forEach(card => {
        card.style.transform = '';
        card.classList.remove('stacked');
      });
      if (compact.matches || !motion()) return;
      const visible = cards.filter(c => !c.hidden);
      const top = navHeight + 16;
      // Let the whole preview settle before the next case study covers its controls.
      // On tall displays cap the gap so both projects can still share the viewport.
      if (visible.length > 1) {
        const room = height - top - visible[0].offsetHeight;
        const gap = Math.min(height * .3, Math.max(0, room) + height * .16);
        grid.style.setProperty('--card-gap', px(gap));
      }
      visible.slice(0, -1).forEach((card, i) => {
        // On short laptops let the entire card scroll into reach before pinning.
        const pin = Math.min(top, height - card.offsetHeight - 20);
        stack.push({ card, pin, nextTop: topOf(visible[i + 1]), start: topOf(card) });
        card.style.top = px(pin);
        card.classList.add('stacked');
      });
    });
    grid.addEventListener('focusin', e => {
      const current = stack.find(({ card }) => card.contains(e.target));
      if (!current || !e.target.matches(':focus-visible')) return;
      const rect = e.target.getBoundingClientRect();
      if (rect.top >= navHeight && rect.bottom < Math.min(height, current.nextTop - scrollY)) return;
      const localY = rect.top - current.card.getBoundingClientRect().top;
      scrollTo({ top: current.start + Math.max(0, localY - height / 2) - navHeight - 16, behavior: 'instant' });
    });
    renderers.push(y => stack.forEach(item => {
      const p = phase(item.nextTop - y, height, item.pin);
      if (item.progress === p) return;
      item.progress = p;
      item.card.style.transform = 'perspective(1600px) translateZ(' + px(-100 * p) + ') rotateX(' + 3 * p + 'deg)';
    }));
  }

  /* 9. SkillsVisualization. Connections use the category and shared workflows. */
  function skillsVisualization() {
    const map = $('.skill-map');
    const svg = $('.connections');
    const readout = $('.skill-readout');
    const hint = readout.textContent;
    const skills = $$('button', map);
    const name = btn => btn.firstChild.textContent.trim();
    const connections = [
      ['Snowflake', 'ETL Pipelines', 'SQL / SQL Server', 'C# / .NET'],
      ['Python', 'Machine Learning', 'Data Structures'],
      ['Vector Databases', 'Semantic Search', 'Database Design'],
      ['Playwright Automation', 'React.js', 'Automation Frameworks'],
      ['Azure Data Factory', 'ETL Workflows', 'Data Modeling'],
      ['Snowflake Warehousing', 'Query Optimization'],
      ['Java', 'OOP', 'Git & GitHub']
    ];
    let selected = null;
    function show(btn) {
      const group = btn?.closest('.skill-group');
      const connected = skills.filter(other => btn && other !== btn &&
        (group.contains(other) || connections.some(set => set.includes(name(btn)) && set.includes(name(other)))));
      skills.forEach(other => {
        other.classList.toggle('related', connected.includes(other));
        other.classList.toggle('chosen', btn === other);
        other.setAttribute('aria-pressed', other === selected);
      });
      svg.replaceChildren();
      readout.textContent = btn ? name(btn) + '  /  ' + $('.skills-group-title', group).textContent +
        '   ·   Related technologies include ' + connected.map(name).join(', ') + '.' : hint;
      if (!btn || compact.matches) return;
      const point = el => [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2];
      const [x, y] = point(btn);
      connected.forEach(other => {
        const [endX, endY] = point(other);
        const mid = (x + endX) / 2;
        const line = document.createElementNS(svg.namespaceURI, 'path');
        line.setAttribute('d', 'M' + x + ' ' + y + ' C' + [mid, y, mid, endY, endX, endY].join(' '));
        line.setAttribute('pathLength', '1');
        svg.append(line);
      });
    }
    skills.forEach(btn => {
      btn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(btn); });
      btn.addEventListener('focus', () => show(btn));
      btn.addEventListener('click', () => {
        selected = btn === selected ? null : btn;
        show(selected);
      });
    });
    map.addEventListener('pointerleave', () => show(selected || $(':focus-visible', map)));
    map.addEventListener('focusout', () => show(selected));
    measurements.push(() => show($('button:hover, button:focus-visible', map) || selected));
  }

  /* 10. CertificationGallery. Vertical scroll and keyboard share one position. */
  function certificationGallery() {
    const section = $('#certifications');
    const panel = $('.container', section);
    const gallery = $('.gallery');
    const cards = $$('.cert-card');
    const meter = $('.gallery-meter span');
    const [prev, next] = $$('.gallery-controls button');
    let start, travel, pinned, stride, viewport, previous;
    measurements.push(() => {
      pinned = motion() && !compact.matches;
      section.classList.toggle('horizontal', pinned);
      if (panel.offsetHeight + navHeight + 32 > height) {
        pinned = false;
        section.classList.remove('horizontal');
      }
      stride = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 0;
      viewport = gallery.clientWidth;
      travel = gallery.scrollWidth - viewport;
      previous = null;
      section.style.setProperty('--travel', px(pinned ? travel : 0));
      start = topOf(section) + parseFloat(getComputedStyle(section).paddingTop) - navHeight - 10;
    });
    function progress(x) {
      meter.style.transform = 'scaleX(' + ((x + viewport) / (travel + viewport)) + ')';
      prev.setAttribute('aria-disabled', x <= 1);
      next.setAttribute('aria-disabled', x >= travel - 1);
    }
    function move(x, instant = false) {
      const left = Math.max(0, Math.min(travel, x));
      const behavior = instant || reduced.matches ? 'instant' : 'smooth';
      if (pinned) scrollTo({ top: start + left, behavior });
      else gallery.scrollTo({ left, behavior });
    }
    prev.addEventListener('click', () => move(gallery.scrollLeft - stride));
    next.addEventListener('click', () => move(gallery.scrollLeft + stride));
    gallery.addEventListener('keydown', e => {
      const left = { ArrowLeft: gallery.scrollLeft - stride, ArrowRight: gallery.scrollLeft + stride,
        Home: 0, End: travel }[e.key];
      if (left === undefined) return;
      e.preventDefault();
      if (e.target === gallery) move(left);
      else {
        const current = cards.indexOf(e.target.closest('.cert-card'));
        const index = e.key === 'Home' ? 0 : e.key === 'End' ? cards.length - 1 : current + (e.key === 'ArrowLeft' ? -1 : 1);
        if (cards[index]) $('a', cards[index]).focus({ preventScroll: true });
      }
    });
    gallery.addEventListener('focusin', e => {
      const card = e.target.closest('.cert-card');
      if (!card || !e.target.matches(':focus-visible')) return;
      const x = cards.indexOf(card) * stride;
      move(x - (gallery.clientWidth - card.offsetWidth) / 2, true);
    });
    gallery.addEventListener('scroll', () => {
      if (!pinned) requestUpdate();
    }, { passive: true });
    renderers.push(y => {
      const left = pinned ? Math.max(0, Math.min(travel, y - start)) : gallery.scrollLeft;
      if (previous === left) return;
      previous = left;
      if (pinned) gallery.scrollLeft = left;
      progress(left);
    });
  }

  /* 11. Navigation, scroll progress and magnetic primary actions */
  function navigation() {
    const navbar = $('#navbar');
    const burger = $('#navBurger');
    const menu = $('#mobileMenu');
    const back = $('#backToTop');
    const progress = $('#scrollProgress');
    const directory = $('.nav-directory');
    const links = $$('.nav-link[href^="#"], .mobile-link[href^="#"]');
    // DOM order of the sections is independent of the grouped header links.
    const ids = new Set(links.map(link => link.hash.slice(1)));
    const sections = $$('main section[id]').filter(section => ids.has(section.id));
    const setMenu = open => {
      burger.setAttribute('aria-expanded', open);
      burger.classList.toggle('open', open);
      menu.classList.toggle('open', open);
      navbar.classList.toggle('expanded', open);
    };
    burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
    document.addEventListener('click', e => {
      if (!burger.contains(e.target)) setMenu(false);
      if (!directory.contains(e.target) || (e.target instanceof Element && e.target.closest('a'))) directory.open = false;
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && directory.open) {
        directory.open = false;
        $('summary', directory).focus();
      }
      if (e.key === 'Escape' && menu.classList.contains('open')) {
        setMenu(false);
        burger.focus();
      }
    });
    document.addEventListener('focusin', e => {
      if (!directory.contains(e.target)) directory.open = false;
      if (!menu.contains(e.target) && e.target !== burger) setMenu(false);
    });
    compact.addEventListener('change', () => { directory.open = false; setMenu(false); });
    back.addEventListener('click', () => {
      scrollTo({ top: 0, behavior: motion() ? 'smooth' : 'instant' });
      $('.nav-brand').focus({ preventScroll: true });
    });
    let positions, dark, active;
    measurements.push(() => {
      positions = sections.map(section => topOf(section));
      positions[0] -= $('.about-intro').offsetHeight;
      dark = [[$('.about-intro'), $('#about')], [$('#statement'), $('#statement')],
        [$('#experience'), $('#experience')]].map(([a, b]) => [
        a.matches('.about-intro') ? positions[0] - 100 : topOf(a), topOf(b) + b.offsetHeight
      ]);
    });
    renderers.push(y => {
      const index = positions.findLastIndex(top => top <= y + height * .28);
      if (active !== index) {
        active = index;
        links.forEach(link => {
          const current = link.hash === '#' + sections[index]?.id;
          link.classList.toggle('active', current);
          if (current) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      }
      navbar.classList.toggle('scrolled', y > 30);
      navbar.classList.toggle('dark', dark.some(([a,b]) => y + navHeight / 2 >= a && y + navHeight / 2 < b));
      back.classList.toggle('visible', y >= positions[0] - 2);
      progress.style.transform = 'scaleX(' + clamp(y / extent) + ')';
    });
    $$('.btn-primary, .cta-card-btn, .btn-submit, .nav-contact-btn').forEach(btn => {
      btn.addEventListener('pointermove', e => {
        if (!motion() || compact.matches || !pointer.matches) return;
        const rect = btn.getBoundingClientRect();
        btn.style.transform = translate((e.clientX - rect.left - rect.width / 2) * .09,
          (e.clientY - rect.top - rect.height / 2) * .16);
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  /* 12. Contact form and clipboard feedback */
  const copy = $('.copy-email');
  let confirmation;
  copy.addEventListener('click', async () => {
    const email = $('.ci-item[href^="mailto:"] .ci-value');
    try {
      await navigator.clipboard.writeText(email.textContent);
      $('span', copy).textContent = 'Email copied';
    } catch {
      getSelection().selectAllChildren(email);
      $('span', copy).textContent = 'Email selected. Use Copy.';
    }
    clearTimeout(confirmation);
    confirmation = setTimeout(() => { $('span', copy).textContent = 'Copy email address'; }, 3000);
  });
  const form = $('#contactForm');
  const draftNote = $('.draft-note');
  const initialNote = draftNote.textContent;
  const subject = () => $('#subject').value.trim() || 'Portfolio enquiry';
  const message = () => [
    'Name: ' + $('#name').value.trim(),
    'Email: ' + $('#email').value.trim(),
    '',
    $('#message').value.trim()
  ].join('\n');
  form.noValidate = true;
  form.addEventListener('input', event => {
    draftNote.textContent = initialNote;
    if (!event.target.classList.contains('is-invalid')) return;
    event.target.classList.remove('is-invalid');
    event.target.removeAttribute('aria-invalid');
    document.getElementById(event.target.getAttribute('aria-describedby')).textContent = '';
  });

  $('.copy-draft').addEventListener('click', async () => {
    const content = $('#message');
    if (!content.value.trim()) {
      draftNote.textContent = 'Write a message first.';
      content.focus();
      return;
    }
    try {
      await navigator.clipboard.writeText(['To: ' + form.action.slice(7), 'Subject: ' + subject(), '', message()].join('\n'));
      draftNote.textContent = 'Draft copied. Paste it into your email app to send.';
    } catch {
      content.focus();
      content.select();
      draftNote.textContent = 'Message selected. Use Copy to save the text.';
    }
  });

  form.addEventListener('submit', e => {
    e.preventDefault();

    const fields = {
      name: { input: $('#name'), error: $('#nameErr'), message: 'Please enter your name.',
        valid: (v) => v.length > 0 },
      email: { input: $('#email'), error: $('#emailErr'), message: 'Please enter a valid email address.',
        valid: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
      message: { input: $('#message'), error: $('#msgErr'), message: 'Message must be at least 10 characters.',
        valid: (v) => v.length >= 10 },
    };

    let isValid = true;
    Object.values(fields).forEach(({ input, error, message, valid }) => {
      const ok = valid(input.value.trim());
      input.classList.toggle('is-invalid', !ok);
      input.setAttribute('aria-invalid', !ok);
      error.textContent = ok ? '' : message;
      if (!ok) isValid = false;
    });
    if (!isValid) return $('.is-invalid', form).focus();

    draftNote.textContent = 'Send from your email app. If it didn’t open, choose Copy draft.';
    window.location.href = form.action + '?subject=' + encodeURIComponent(subject()) + '&body=' + encodeURIComponent(message());
  });

  /* 13. DYNAMIC EXPERIENCE DURATIONS ------------------------------------
     data-start="YYYY-MM" and optional data-end="YYYY-MM" (omit = present).
     Counts both start and end months inclusively, like LinkedIn.        */
  const monthsBetween = (start, end) => {
    const now = new Date();
    const [sy, sm] = start.split('-').map(Number);
    const [ey, em] = end ? end.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1];
    return Math.max(0, (ey - sy) * 12 + (em - sm));
  };
  const formatDuration = (start, end) => {
    const months = monthsBetween(start, end) + 1;
    const years = Math.floor(months / 12);
    const rest = months % 12;
    const parts = [];
    if (years) parts.push(`${years} yr${years > 1 ? 's' : ''}`);
    if (rest) parts.push(`${rest} mo${rest > 1 ? 's' : ''}`);
    return parts.join(' ');
  };

  $$('[data-start]').forEach((el) => {
    el.textContent = formatDuration(el.dataset.start, el.dataset.end);
  });
  // The hero shows completed years since the internship began.
  const years = Math.floor(monthsBetween($('#siemensDuration').dataset.start) / 12);
  $('.hstat[href="#experience"] .hstat-num').textContent = years + '+';

  /* 14. Bind once. Layout changes invalidate the cached measurements. */
  if (!('IntersectionObserver' in window)) return;
  heroSection();
  if (window.portraitPull) heroScrollTransition(window.portraitPull);
  revealContent();
  projectPreviews();
  stackedProjects();
  skillsVisualization();
  certificationGallery();
  dataPipeline();
  navigation();
  root.classList.add('js');
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', refresh);
  window.addEventListener('pageshow', refresh);
  // A cold load can interrupt the browser's fragment scroll when the sticky
  // stage gains its travel distance. Respect user input and history restores.
  const fragment = location.hash;
  const entry = /** @type {PerformanceNavigationTiming} */ (performance.getEntriesByType('navigation')[0]);
  const anchor = document.getElementById(fragment.slice(1));
  if (fragment && anchor && entry?.type === 'navigate') {
    const pending = new AbortController();
    const cancel = () => pending.abort();
    for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'pagehide']) {
      window.addEventListener(type, cancel, { signal: pending.signal, passive: true });
    }
    window.addEventListener('pageshow', () => {
      document.fonts.ready.then(() => requestAnimationFrame(() => {
        if (!pending.signal.aborted && location.hash === fragment) {
          anchor.scrollIntoView({ behavior: 'instant', block: 'start' });
          requestUpdate();
        }
        cancel();
      }));
    }, { once: true, signal: pending.signal });
  }
  reduced.addEventListener('change', refresh);
  document.fonts.ready.then(refresh);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(refresh);
    [document.body, $('.hero'), $('.skill-map')].forEach(el => observer.observe(el));
  }
  update();
})();
