/* Optional WebP sequence for the paper pull. The caller owns the scroll
   position and supplies a redraw callback. The loader owns the bitmaps. */
/* exported ScrollImageSequence */
class ScrollImageSequence {
  constructor(canvas, options, compact, onFrameReady) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.options = options;
    this.compact = compact;
    this.directory = compact && options.mobileDirectory || options.directory;
    this.onFrameReady = onFrameReady;
    this.cache = new Map();
    this.failed = new Set();
    this.loading = new Set();
    this.controller = new AbortController();
    this.limit = options.cacheMB * 1024 ** 2 * (this.compact ? .45 : 1);
    this.bytes = 0;
    this.direction = 1;
    this.target = options.start;
    this.queue = [];
    this.active = true;
    const { start, grab, pull, release, final } = options;
    this.keys = [[.3, start], [.45, grab], [.48, pull[0]], [.75, pull[1]], [.85, release], [.96, final]];
    this.seek(start);
  }

  frameAt(p) {
    const keys = this.keys;
    for (let i = 1; i < keys.length; i++) {
      const [a, from] = keys[i - 1];
      const [b, to] = keys[i];
      if (p <= b) {
        const t = Math.max(0, (p - a) / (b - a));
        return Math.round(from + (to - from) * t);
      }
    }
    return this.options.final;
  }

  seek(frame) {
    if (frame !== this.target) this.direction = Math.sign(frame - this.target);
    this.target = frame;
    const { start, count } = this.options;
    const wanted = [frame];
    for (let i = 1; i <= (this.compact ? 5 : 10); i++) {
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
      this.onFrameReady();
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
    const ratio = Math.min(devicePixelRatio, this.compact ? 1.25 : this.options.maxDpr);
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
