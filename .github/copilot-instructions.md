# AI assistant instructions — Thoraj Mamidala Portfolio

Read this file and `README.md` before changing anything in this repository. These rules apply to every task.

## Project
- Static single-page portfolio: `index.html`, `src/styles.css`, `src/script.js`, `assets/`
- No build step, framework, npm, or CDN additions. Only Google Fonts and Font Awesome 6.4 are allowed.
- Preview with `python3 -m http.server 4173`

## Theme: "Warm Editorial" (do not change unless explicitly asked)
- Cream paper surfaces + ink-black typography. Dark **ink** bands are used for the statement, CTA card, and footer.
- **Use only the CSS custom properties in `src/styles.css` section 1.** Never hard-code new hex colours, fonts, radii or shadows. If a new token is required, add it to section 1 and document it in `README.md`.
- Fonts: Syne (display), DM Sans (body), and JetBrains Mono (labels/dates/IDs, uppercase).
- Accent colours (`--green`, `--amber`, `--blue`, `--purple`, `--rose`) are only for small icons and tags. Green means current or available.
- Neighbouring sections must have different backgrounds. Follow the table in `README.md`.
- Brand logos (certifications, education) sit on a **white tile** and use official assets stored in `assets/logos/`.

## CSS rules
- `src/styles.css` is organised into numbered sections (see the table of contents at the top). Edit the existing component block **in place**.
- **Never append "override", "v2", "polish", or "fix" layers at the bottom of the file**, and never use `!important` except in the reduced-motion block. Previous layered overrides created a 3,900-line file with conflicting styles.
- New cards and tags should join the shared lists in section 4 instead of duplicating surface styles.
- Use the existing breakpoints (1100, 980, 768, 480) and add responsive rules to section 21.
- Remove CSS for any class you remove from the HTML.

## Performance rules (the site previously lagged)
- Animate only `transform` and `opacity`.
- Do not add custom cursors, particle canvases, parallax, mouse-tilt, scroll-linked animations, film grain, large blurred blobs, or `backdrop-filter` beyond the navbar.
- Use one rAF-throttled scroll handler (already in `src/script.js`). Use `IntersectionObserver` for in-view behaviour.
- Keep images reasonably sized. The avatar is 320px and the portrait is 1400px wide. Resize new images with `sips` before adding them.
- Respect `prefers-reduced-motion`.

## JavaScript rules
- Vanilla JS only. Each feature is a numbered, self-contained block in `src/script.js`. Remove JS when its feature or markup is removed.
- Reveal animations only hide content under `html.js`, so the page still works without JavaScript.

## Content rules
- The portfolio is **professional-first**. Keep education factual and secondary: one Education card with institution, degree, and dates only.
- Experience follows **LinkedIn style**: one company card (Siemens Healthineers) with roles stacked vertically, newest first. Durations are dynamic through `data-start` / `data-end` and must never be hard-coded.
- Every claim must be verifiable from LinkedIn, GitHub (`ThorajM`), or public credential pages. Do not invent metrics, dates, credential IDs, or projects.
- Certifications must link directly to their verification pages when a URL is available.
- Keep counts consistent. The hero metric "Professional certifications" and the About stat must equal the number of `.cert-card` elements.

## Before finishing any change
1. Check that no class in the HTML lacks CSS and no CSS targets a removed class.
2. Check for no broken images, duplicate IDs, or broken `#anchor` links.
3. Check that there is no horizontal overflow at 1440px or 390px wide.
4. Update `README.md` if the structure, sections, tokens, or content workflow changed.
