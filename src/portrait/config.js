// Positions and radii in face are fractions of the transparent image.
window.portraitConfig = {
  entranceMs: 2200,
  face: { x: .5, y: .21, rx: .205, ry: .205 },
  quality: {
    desktop: { count: 17400, dpr: 1.75 },
    tablet: { count: 7200, dpr: 1.5 },
    phone: { count: 2900, dpr: 1.5 }
  },
  particles: {
    size: .96, radius: 116, push: 34, returnMs: 740,
    palette: ['--ink', '--ink-2', '--text-muted', '--border-strong', '--green']
  },
  scanner: { radius: 124, step: 22, feather: .18 },
  depth: { grid: 3, monogram: 6, orbit: 9, portrait: 4, specks: 14 }
};
