# The interactive portrait

Serve the repository root with `python3 -m http.server 4173` and visit [the local preview](http://127.0.0.1:4173). Use a fresh tab to replay the first visit. The session flag is `thoraj.hero.seen`. Scrolling, clicking or focusing a link completes the introduction immediately.

## Three ways to see the photograph

- **Human** shows the monochrome cutout. Moving a mouse near a sleeve breaks its edge into small particles. A mask protects the face.
- **Data** shows the actual photograph as a halftone point cloud. A local Canvas 2D pass samples brightness and transparency, with extra samples around the face.
- **Scan** reveals a circular patch of that print with a grid and contours derived from image brightness. The readout gives horizontal and vertical percentages within the image. Tap or drag on the picture, or select Scan and move the lens with the arrow keys. Tab, Enter and Space work on each button. Home and End select Human and Scan.

The photograph stays available without JavaScript, with reduced motion or if canvas readback fails. WebGL is unnecessary. An intersection observer and tab visibility events pause the drawing work. The portrait shares the page frame scheduler and stops requesting frames once motion settles.

## Change the artwork or timing

1. Export a transparent WebP from the [original crossed-arms photo](../assets/images/studio/profile.png). Keep the head centred, the elbows intact and the torso flush with the bottom. The current 524 × 716 cutout uses the subject area of the 1400 × 781 original. The source file is unchanged. Serve the replacement from the same site so Canvas can read it.
2. Replace `assets/images/thoraj-cutout.webp` or update the preload and both `.subject` images in `index.html`. Set their width, height and alt text to match. Keep the duplicate About image decorative.
3. Edit [the portrait configuration](../src/portrait/config.js). The centre and radii in `face` are fractions of the image. Check the default Scan position, then move over the eyes and jacket in Data view.
4. Use `quality` for target point counts and pixel ratio limits. The renderer reduces both on constrained devices. Adjust `particles.size`, `radius`, `push`, `returnMs` and the ordered palette of CSS tokens for the point print. Use `scanner` for lens size, keyboard step and feathering, and `depth` for layer travel in CSS pixels.
5. Change `entranceMs` to scale the 2.2-second introduction, including the name masks and counters. The default progresses from scattering through assembly at 0.3–1.3 seconds, photographic reveal at 1.3–1.8 and controls and statistics at 1.8–2.2.
6. In [src/styles.css](../src/styles.css) sections 7 and 21, adjust `--portrait-height` on `.hero-profile` for the resting size. Position the whole figure as a unit to preserve image and canvas alignment. For the centred scroll pose use `portrait.x`, `portrait.y` and `portrait.scale` in [the pull configuration](../src/pull/config.js).

## Enable real hand movement

The current scroll effect needs no additional files. ScrollTrigger drives the sticky stage. The cutout moves to the centre, particles disperse from its edges, the cream sheet lifts and the dots converge on the SVG paths behind About. The transition reverses with scrolling.

For a physical reach and pull, supply transparent footage that starts and ends in the same pose. Follow [the recording and alignment guide](ANIMATION_ASSETS.md) to generate desktop and mobile frames, set the pose timings and supply per-frame hand coordinates for precise contact. The converter writes `frames.js`. Return it to `window.portraitFrames = null;` and leave `sequence.count` at zero to restore the still.
