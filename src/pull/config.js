// See docs/ANIMATION_ASSETS.md. The converter only writes under assets/animations/thoraj-pull/.
window.portraitPull = {
  scrollVh: 180,
  mobileScrollVh: 72,
  portrait: { x: 0.5, y: 0.54, scale: 0.92 }, // viewport centre and height
  edge: { grab: 0.91, release: 0.055, bend: 0.044 },
  hands: { left: 0.36, right: 0.64, radius: 0.048, file: null },
  sequence: {
    directory: 'assets/animations/thoraj-pull/',
    mobileDirectory: null,
    pattern: 'frame-{0000}.webp',
    count: 0, // Use a positive count for manually installed frames
    start: 1,
    grab: 56,
    pull: [60, 151],
    release: 174,
    final: 210,
    cacheMB: 80,
    maxDpr: 2
  }
};
