/* Image-space sampling and drawing. The only visible surface is a transparent
   2D canvas. The original HTML image remains the resting Human view. */
(() => {
  'use strict';

  const clamp = n => Math.min(1, Math.max(0, n));
  const smooth = t => t * t * (3 - 2 * t);
  const phase = (t, start, end) => smooth(clamp((t - start) / (end - start)));
  const tau = 2 * Math.PI;

  function surface(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    return ctx;
  }

  /* 1. Sample a stable, slightly irregular halftone grid. Four subcells
     per face cell keep the eyes and mouth legible on small screens. */
  function sample(image, config, count) {
    const w = image.naturalWidth, h = image.naturalHeight;
    const source = surface(w, h);
    source.drawImage(image, 0, 0);
    const pixels = source.getImageData(0, 0, w, h);
    const rgba = pixels.data;
    let area = 0;
    const face = config.face;
    const inFace = (x, y) => ((x / w - face.x) / face.rx) ** 2 + ((y / h - face.y) / face.ry) ** 2;
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i + 3] < 32) continue;
      const luma = .2126 * rgba[i] + .7152 * rgba[i + 1] + .0722 * rgba[i + 2];
      rgba[i] = rgba[i + 1] = rgba[i + 2] = luma;
      area += inFace(i / 4 % w, Math.floor(i / 4 / w)) < 1 ? 4 : 1;
    }
    if (!area) throw new Error('Empty portrait');
    source.putImageData(pixels, 0, 0);
    const step = Math.sqrt(area / count);
    const alpha = (x, y) => x < 0 || x >= w || y < 0 || y >= h ? 0 :
      rgba[4 * (Math.floor(y) * w + Math.floor(x)) + 3];
    let seed = 787;
    const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
    const buckets = config.particles.palette.map(() => []);
    const edges = [];
    for (let row = 0; row < h; row += step) {
      for (let col = 0; col < w; col += step) {
        const n = inFace(col + step / 2, row + step / 2) < 1 ? 2 : 1;
        const pitch = step / n;
        for (let j = 0; j < n * n; j++) {
          const x = col + (j % n + .4 + .2 * random()) * pitch;
          const y = row + (Math.floor(j / n) + .4 + .2 * random()) * pitch;
          const a = alpha(x, y) / 255;
          if (a < .45) continue;
          const tone = rgba[4 * (Math.floor(y) * w + Math.floor(x))] / 255;
          const protection = phase(inFace(x, y), .76, 1.6);
          const side = x < w / 2 ? -1 : 1;
          const edge = y > h * .37 && !alpha(x + side * w * .075, y - h * .025);
          const key = random();
          const shade = key > .992 && edge ? 4 : tone < .24 ? 0 : tone < .52 ? 1 : tone < .78 ? 2 : 3;
          const size = config.particles.size * pitch * Math.sqrt(a) * (1.03 - .77 * tone) * (.91 + .17 * random());
          const angle = tau * random();
          // A loose oval envelope keeps the scattered print clear of the
          // canvas boundary, even on narrow portrait viewports.
          const spread = random() ** .62;
          const fromX = .62 * (w / 2 - x) + Math.cos(angle) * w * .39 * spread;
          const fromY = .63 * (h / 2 - y) + Math.sin(angle) * h * .31 * spread;
          buckets[shade].push(x, y, size, key, protection, fromX, fromY);
          if (edge && protection > .9) {
            // Estimate depth into the fabric in the direction of dispersion.
            // This feathers the breakup instead of cutting a band off a sleeve.
            let depth = 1;
            while (depth < 10 && alpha(x + side * w * .0075 * depth, y - h * .0025 * depth)) depth++;
            const weight = (1 - phase(depth, 1, 11)) * phase(y / h, .37, .44);
            edges.push(x, y, side, key, random(), weight);
          }
        }
      }
    }
    return { w, h, source, rgba, edges: new Float32Array(edges), dots: buckets.map(b => new Float32Array(b)) };
  }

  /* 2. A scan is a cached point print with a luminance-displaced line
     screen, clipped to the same source alpha. No estimated 3D geometry. */
  function scanner(field) {
    const { canvas, dpr, w, h, left, iw, colors, paper, green, samples } = field;
    const layer = surface(canvas.width, canvas.height);
    layer.scale(dpr, dpr);
    layer.fillStyle = paper;
    layer.fillRect(0, 0, w, h);
    field.cloud(layer, 1, null);
    layer.save();
    layer.beginPath();
    layer.rect(left, 0, iw, h);
    layer.clip();
    layer.lineWidth = .7;
    layer.strokeStyle = green;
    layer.globalAlpha = .48;
    layer.beginPath();
    const pitch = Math.max(14, h / 27);
    for (let x = w / 2 % pitch; x < w; x += pitch) {
      layer.moveTo(x, 0);
      layer.lineTo(x, h);
    }
    for (let y = 0; y < h; y += pitch) {
      layer.moveTo(left, y);
      layer.lineTo(left + iw, y);
    }
    layer.stroke();
    layer.globalAlpha = .62;
    layer.strokeStyle = colors[1];
    layer.beginPath();
    for (let y = 0; y < h; y += pitch / 3) {
      const row = Math.floor(y / h * samples.h) * samples.w;
      for (let x = 0; x < iw; x += 2) {
        const v = samples.rgba[(row + Math.floor(x / iw * samples.w)) * 4] / 255;
        const lineY = y - v * pitch * .58;
        if (x === 0) layer.moveTo(left, lineY);
        else layer.lineTo(left + x, lineY);
      }
    }
    layer.stroke();
    layer.globalAlpha = .85;
    layer.strokeStyle = layer.fillStyle = green;
    for (let y = pitch; y < h; y += 3 * pitch) {
      for (let x = w / 2 % pitch + pitch; x < w; x += 4 * pitch) {
        layer.beginPath();
        layer.moveTo(x - pitch, y + pitch);
        layer.lineTo(x, y);
        layer.lineTo(x + pitch, y);
        layer.stroke();
        layer.fillRect(x - 2, y - 2, 4, 4);
      }
    }
    layer.restore();
    layer.globalCompositeOperation = 'destination-in';
    layer.drawImage(samples.source.canvas, left, 0, iw, h);
    return layer.canvas;
  }

  class PortraitParticles {
    constructor(canvas, image, config, quality) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      if (!this.ctx) throw new Error('Canvas unavailable');
      this.config = config;
      this.samples = sample(image, config, quality.count);
      const css = getComputedStyle(document.documentElement);
      const token = name => css.getPropertyValue(name).trim();
      this.colors = config.particles.palette.map(token);
      this.green = token('--green');
      this.paper = token('--bg');
      this.font = '10px ' + token('--font-mono');
    }

    resize(w, h, dpr) {
      this.w = w;
      this.h = h;
      this.iw = h * this.samples.w / this.samples.h;
      this.left = (w - this.iw) / 2;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.scanLayer = null;
    }

    /* 3. Palette batches share a fill style. Every target is a sampled
       location, including during convergence and pointer displacement. */
    cloud(ctx, progress, state) {
      const { samples, left, h, colors } = this;
      const k = h / samples.h;
      const { radius, push } = this.config.particles;
      const strength = (state?.pressure || 0) * push;
      const r2 = radius * radius;
      const arriving = progress < 1;
      for (let b = 0; b < samples.dots.length; b++) {
        const dots = samples.dots[b];
        ctx.fillStyle = colors[b];
        for (let i = 0; i < dots.length; i += 7) {
          let x = left + k * dots[i], y = k * dots[i + 1], size = k * dots[i + 2];
          if (arriving) {
            const t = phase(progress, dots[i + 3] * .13, .49 + dots[i + 3] * .51);
            const drift = k * (1 - t) ** 1.5, arc = t * .96;
            x += drift * (dots[i + 5] - dots[i + 6] * arc);
            y += drift * (dots[i + 6] + dots[i + 5] * arc);
            size *= .32 + .68 * t;
          } else if (strength && dots[i + 4]) {
            const dx = x - state.x, dy = y - state.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < r2) {
              const force = strength * dots[i + 4] * (1 - d2 / r2) ** 2 / Math.sqrt(d2 + 24);
              x += dx * force;
              y += dy * force;
            }
          }
          ctx.fillRect(x - size * .5, y - size * .5, size, size);
        }
      }
    }

    lens(state) {
      this.scanLayer ??= scanner(this);
      const { ctx, w, h, colors, config, green } = this;
      const { x, y } = state;
      const r = Math.min(config.scanner.radius, w * .25, h * .24);
      ctx.drawImage(this.scanLayer, 0, 0, w, h);
      const mask = ctx.createRadialGradient(x, y, (1 - config.scanner.feather) * r, x, y, r);
      mask.addColorStop(0, this.paper);
      mask.addColorStop(1, 'transparent');
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = mask;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = green;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, tau);
      for (let i = 0; i < 4; i++) {
        const dx = Math.cos(i * tau / 4), dy = Math.sin(i * tau / 4);
        ctx.moveTo(x + dx * (r - 5), y + dy * (r - 5));
        ctx.lineTo(x + dx * (r + 5), y + dy * (r + 5));
      }
      ctx.stroke();
      const label = Math.round((x - this.left) / this.iw * 100) + '% / ' + Math.round(y / h * 100) + '%';
      ctx.font = this.font;
      ctx.textAlign = 'center';
      const ly = y + r + 25 < h ? y + r + 13 : y - r - 14;
      ctx.fillStyle = this.paper;
      ctx.fillRect(x - 36, ly - 8, 72, 16);
      ctx.fillStyle = colors[0];
      ctx.fillText(label, x, ly + 3);
    }

    /* 4. Only the sampled jacket boundary fragments in Human view.
       At the end of the pull, project the SVG paths into canvas space. */
    edges(state, scroll) {
      const { ctx, samples, config, h, left, colors, paper } = this;
      const dots = samples.edges, k = h / samples.h;
      const { radius, push } = config.particles;
      const p = scroll.p;
      const lift = phase(p, .27, .72) * (1 - phase(p, .84, .98));
      const join = phase(p, .76, .97);
      const light = phase(p, .5, .69);
      const pressure = state.pressure * (1 - phase(p, 0, .15));
      const erode = lift > 0 || (pressure > .001 && state.y + radius > h * .37);
      const resting = 1 - phase(p, 0, .24);
      if (erode) {
        ctx.drawImage(samples.source.canvas, left, 0, this.iw, h);
        ctx.globalCompositeOperation = 'destination-out';
      }
      for (let pass = erode ? 0 : 1; pass <= 1; pass++) {
        if (pass) ctx.globalCompositeOperation = 'source-over';
        for (let i = 0; i < dots.length; i += 6) {
          const x = left + dots[i] * k, y = dots[i + 1] * k;
          const side = dots[i + 2], key = dots[i + 3], seed = dots[i + 4];
          const dx = x - state.x, dy = y - state.y;
          const force = pressure * Math.max(0, 1 - (dx * dx + dy * dy) / (radius * radius)) ** 2;
          const power = Math.max(lift, force) * dots[i + 5];
          if (!pass) {
            if (power < .025) continue;
            const cut = k * (1.2 + seed * 3.4);
            ctx.globalAlpha = power * (.24 + key * .7);
            ctx.beginPath();
            ctx.arc(x, y, cut, 0, tau);
            ctx.fill();
            continue;
          }
          if (key > .18 * resting + power + join || p >= 1) continue;
          const loose = seed ** 2;
          let tx = x + side * k * (6 + 74 * loose + lift * 112 * key) + state.mx * config.depth.specks;
          let ty = y - k * (seed - .4) * (28 + 104 * lift) + state.my * config.depth.specks;
          tx += force * push * side * (.65 + key);
          ty += force * push * (seed - .5);
          if (join && scroll.paths) {
            const at = 2 * Math.floor((scroll.paths.length / 2 - 1) * key);
            tx += (this.w / 2 + (scroll.paths[at] * scroll.width - scroll.x) / scroll.scale - tx) * join;
            ty += (h / 2 + (scroll.paths[at + 1] * scroll.height - scroll.y) / scroll.scale - ty) * join;
          }
          const size = k * (1.5 + 1.7 * key + .35 * power);
          // Fade stray fragments near the edge and behind the face.
          const boundary = phase(Math.min(tx, this.w - tx), 0, this.w * .09);
          const face = config.face;
          const mask = join ? phase(((tx - left) / this.iw - face.x) ** 2 / face.rx ** 2 +
            (ty / h - face.y) ** 2 / face.ry ** 2, 1, 1.55) : 1;
          ctx.fillStyle = light > seed ? paper : key < .014 ? colors[4] : colors[Math.floor(seed * 3)];
          ctx.globalAlpha = (.35 + .38 * key + .15 * power) * (1 - phase(p, .94, 1)) * boundary * mask;
          ctx.fillRect(tx, ty, size, size);
        }
      }
      ctx.globalAlpha = 1;
      return erode;
    }

    draw(state, scroll) {
      const { ctx, canvas, w, h } = this;
      ctx.clearRect(0, 0, w, h);
      if (scroll.footage === 1) return 1;
      const mix = state.blend * (1 - phase(scroll.p, 0, .15));
      if (mix > 0) {
        if (state.effect === 'scan') this.lens(state);
        else this.cloud(ctx, state.assembly, state);
        canvas.style.opacity = mix * state.visibility;
        return state.effect === 'data' ? 1 - mix : 1;
      }
      canvas.style.opacity = 1;
      return this.edges(state, scroll) ? 0 : 1;
    }

    destroy() {
      this.scanLayer = this.samples = null;
      this.canvas.width = this.canvas.height = 0;
    }
  }

  window.PortraitParticles = PortraitParticles;
})();
