# Thoraj Mamidala — Portfolio

Personal portfolio of **Thoraj Mamidala**, Software Developer at Siemens Healthineers.
Live site: <https://thorajmamidala.vercel.app>

The site uses plain HTML, CSS and JavaScript. Local copies of GSAP and ScrollTrigger 3.15.1 synchronize the introduction with native scrolling. The version and license notices are in `assets/vendor/`. Google Fonts and Font Awesome 6.4 supply the existing typography and icons. There is no build step or package manager.

---

## Run locally

```bash
python3 -m http.server 4173
# open http://127.0.0.1:4173
```

The VS Code **Live Server** extension also works. It is configured for port 5501.

---

## Project structure

```
NewPortfolio/
├── index.html                 # All page content (single page)
├── styles.css                 # Entire design system + components (one file)
├── script.js                  # Shared scheduler, scrolling and page interactions
├── HERO_ANIMATION.md          # Portrait modes, replacement and tuning
├── ANIMATION_ASSETS.md        # Portrait recording, conversion and alignment
├── scripts/prepare-pull.sh    # Optional FFmpeg helper
├── output/pdf/thoraj-mamidala-resume.pdf  # One-page download for recruiters
├── assets/
│   ├── vendor/                # GSAP and ScrollTrigger, loaded locally
│   ├── animations/portrait/
│   │   ├── config.js          # Sampling, face mask, timing, pointer and scan
│   │   ├── particles.js       # Image sampling, scanner and canvas rendering
│   │   └── interactive.js     # Modes, inputs, animation and cleanup
│   ├── animations/thoraj-pull/
│   │   ├── config.js          # Geometry, scroll distances and sequence defaults
│   │   └── frames.js          # Active take or null for the static portrait
│   ├── images/
│   │   ├── avatar.png         # Round avatar (contact, footer, favicon) — 320px
│   │   ├── profile.png        # Crossed-arms studio portrait, original
│   │   ├── thoraj-cutout.webp # Transparent hero and About photo, 524 × 716
│   │   ├── profile-small.webp # Original wide composition, 900 × 502
│   │   ├── profile.webp       # Same photograph at 1400 × 781
│   │   ├── thoraj-portrait.webp        # Alternate cuff pose, unused
│   │   └── thoraj-portrait-small.webp
│   ├── projects/
│   │   ├── school-sphere.webp
│   │   └── school-sphere.png  # Live SchoolSphere landing-page screenshot
│   └── logos/
│       ├── vit-ap.png         # Education — VIT-AP official logo
│       ├── snowflake.svg      # Certification brand logos
│       ├── microsoft.svg
│       ├── aws.svg
│       ├── oracle.svg
│       └── mongodb.png        # Official MongoDB DBA badge (Credly)
├── .github/
│   ├── copilot-instructions.md  # Rules every AI assistant must follow
│   └── workflows/deploy.yml
├── AGENTS.md                  # Pointer to the AI rules
└── README.md
```

### Page sections (in order)

| # | Section | `id` | Background |
|---|---------|------|------------|
| – | Hero | `home` | `--bg` |
| 01 | About | `about` | `--night` |
| – | Marquee strip | — | `--surface` |
| – | Statement | `statement` | **ink** (dark) |
| 02 | Services | `services` | `--bg` |
| 03 | Experience | `experience` | `--night` |
| 04 | Education | `education` | `--bg` |
| – | CTA banner | — | `--bg-alt` (ink card) |
| 05 | Projects | `projects` | `--bg` |
| 06 | Skills | `skills` | `--bg-alt` |
| 07 | Certifications | `certifications` | `--bg` |
| – | Marquee strip | — | `--surface` |
| 08 | Contact | `contact` | `--bg-alt` |
| – | Footer | — | **ink** (dark) |

Neighbouring sections never share a background colour, so each section reads as a distinct block.

---

## Design system — "Warm Editorial"

The site uses a light, typographic theme: **cream paper surfaces with ink-black type**.
About and Experience use a near-black surface. The statement, CTA and footer use warm ink. Colour accents are used sparingly.

### Colour tokens (`styles.css` → section 1)

| Token | Value | Use |
|-------|-------|-----|
| `--bg` | `#F2EFE9` | Page background |
| `--bg-alt` | `#E4DFD5` | Alternating section background |
| `--surface` | `#F6F3EE` | Cards |
| `--surface-2` | `#EFEBE4` | Tags, chips, icon tiles |
| `--border` / `--border-strong` | `#D8D1C4` / `#C3BAA8` | Hairlines / hover borders |
| `--ink` / `--ink-2` | `#191714` / `#3A352E` | Primary buttons, dark bands / hover |
| `--text` / `--text-muted` / `--text-faint` | `#191714` / `#625F58` / `#696254` | Text hierarchy |
| `--night` / `--night-text` / `--night-muted` | `#11110F` / `#F5F2EC` / `#BBB8B0` | About, Experience and dark navigation |
| `--night-line` | 16% white | Dark dividers |
| `--grid-line` / `--grid-light` | 5% ink / 4.6% cream | Architectural grid on paper and dark surfaces |
| `--on-ink` / `--on-ink-muted` | cream / 68% cream | Text on dark backgrounds |
| `--green` `--amber` `--blue` `--purple` `--rose` | muted | Icons, tags, status and pipeline details. Green (`#39765A`) marks current or active items. |
| `--green-on-ink` | `#7FBF95` | Status dots on dark ink backgrounds |
| `--logo-tile` | `#FFFFFF` | White tile behind official brand logos |

### Typography

| Role | Font | Token |
|------|------|-------|
| Headings, numbers | **Syne** 700–800 | `--font-display` |
| Body | **DM Sans** | `--font-body` |
| Labels, dates, IDs | **JetBrains Mono** (uppercase, letter-spaced) | `--font-mono` |

### Shape, elevation & motion

- The surname uses an 8px `--radius-accent`. The shared radii are `--radius-sm` 10px, `--radius` 16px, `--radius-lg` 24px, and `--radius-pill` for pill buttons and tags
- Shadows: `--shadow-sm` at rest, `--shadow` on hover, and `--shadow-lg` for hero or feature cards
- Motion: `--ease` / `--dur` (220ms). Hover lift is `translateY(-2px…-4px)`.
- `--grid-size` ranges from 48 to 84px. `--shadow-paper` defines the moving sheet shadow. `--reveal` sets the 720ms reveal time.
- `--hero-width` sets the maximum width shared by the navigation and hero. `--intro-duration` defaults to 2200ms and follows the portrait configuration. The local `--beat` is one twenty-second of that time. `--portrait-height` controls the responsive figure height.
- Breakpoints: `1100 · 980 · 768 · 480`

### Reusable patterns

- **Section header:** `.section-label` (mono label, `NN — Name`) + `.section-heading`
- **Card:** add the class to the shared card list in `styles.css` §4 to inherit surface, border, shadow and hover
- **Tag/pill:** add the class to the shared tag list in §4
- **Icon tile:** `.ci-icon`, `.company-logo`
- **Brand logo tile:** `.cert-icon-wrap` uses a white tile with `object-fit: contain` so official logos display in their original colours

---

## Scroll and interaction model

The hero and the first About paragraph share a sticky stage. The rest of About begins in normal flow at `#about`. Its scroll margin includes the introduction so a direct link reveals the heading. The first marquee follows the complete About section.

The transparent portrait sits above a cream spotlight, the outlined monogram and two SVG arcs. The grid renders at 58% opacity and fades at the edges. The first visit in a tab assembles the photo from sampled pixels. Visitors can select Human, Data or Scan and move the lens with a mouse, touch or keyboard. [The portrait guide](HERO_ANIMATION.md) covers replacement and settings. The static photograph also appears with reduced motion or unavailable canvas support. The preload and both image elements reuse one file.

The desktop About link has an adjacent disclosure for Services, Education and Certifications. The mobile menu lists all sections directly. Both versions offer the same local résumé download. The navigation monogram is inline SVG. The Bengaluru time uses `Intl.DateTimeFormat` with the Asia/Kolkata time zone and stops updating in a hidden tab.

The numbered features in `script.js` share a requestAnimationFrame scheduler. Geometry is refreshed on resize, content size and font changes. The native scrollbar controls the pull, SVG pipeline, timeline, project stack and horizontal gallery. Compact screens have a shorter pull, expandable service rows, vertical projects and a swipeable gallery. Use Tab and the arrow keys to browse credentials. With reduced motion or without script, the hero and About flow vertically.

See [the animation asset guide](ANIMATION_ASSETS.md) for optional transparent WebP frames. The default pull uses the transparent cutout and sends no frame requests. ScrollTrigger tracks the stage progress with a native scroll fallback. As the paper lifts, particles converge on the paths made by `drawStream`. FFmpeg is only needed to prepare new media.

### Local checks

Check the About disclosure with Tab and Escape, then download the résumé from both menus. Run `node --check script.js`, `for f in assets/animations/*/*.js; do node --check "$f"; done`, `bash -n scripts/prepare-pull.sh` and `git diff --check` for syntax and whitespace. The project has no build, lint or type-check task. In the local preview, check the transition in both directions, anchor links, service disclosures, project filters, keyboard access, clipboard feedback and reduced motion. Verify the page width at 320, 390 and 1440px. The contact form opens a draft in the visitor’s email client. The copy option works locally. Form fields remain intact after handoff, with no browser storage or server submission.

## How to update content

The Featured Work section is intentionally limited to two complete projects:
**SchoolSphere** (full-stack platform) and **ShopSense Purchase Prediction** (machine learning).
The case studies stack on desktop and stay in document order on small screens. The first card has a viewport-dependent gap before the next card arrives. The project controls support click, touch, left and right arrows, Home and End.

- The SchoolSphere screenshot opens the [live product](https://quiz-ripple.vercel.app/). Keep the four `.role-preview` descriptions aligned with the workspaces on the public home page. Each button points to its corresponding paragraph.
- The ShopSense chart reads the [reported held-out test scores](https://github.com/ThorajM/online_shoppers_ml#4-models-used-and-evaluation-metrics) from the HTML table inside `.score-table`. Update each metric’s `data-note` alongside the scores when the experiment changes. The current scores all fall between zero and one. The chart highlights the highest value in each column. The complete table and role descriptions remain available without JavaScript.

| Change | Where |
|--------|-------|
| Résumé | Replace `output/pdf/thoraj-mamidala-resume.pdf` when the role, project or credential details change. Keep the name stable for both download links. |
| Hero metrics | Experience counts completed years from the start month on `#siemensDuration`. Keep the fallback text current for visitors without JavaScript. Check the repository total against [GitHub](https://github.com/ThorajM?tab=repositories) and update the hero and About together. The cloud total covers Azure, AWS and Snowflake. |
| New job / role | `#experience` → add an `<article class="role-item">` inside `.role-list`. Use `data-start="YYYY-MM"` (and `data-end` if finished) on a `<span>`; the duration is calculated automatically. Mark the current role with `role-current`. To attach a role document (e.g. internship certificate), use an `<a class="internship-proof">` that links to the LinkedIn media/treasury URL. |
| New certification | `#certifications` → copy a `.cert-card`. Put the logo in `assets/logos/`, and include the issue date, credential ID, and **direct verification URL**. Update the certification count in the hero metric and About stat. |
| New project | `#projects` → copy a `.project-card` and set `data-category` to `web` or `ml` to match a filter button. Update the project index and add a button for a new category. |
| Skills | `#skills` → a button in a `.skill-group` with an optional `.skill-pct`. Cross-category matches use the button text in `skillsVisualization` in `script.js`. |
| Contact details | `#contact` and the footer |

Content must stay factual and match LinkedIn (`linkedin.com/in/thorajmamidala`), GitHub (`github.com/ThorajM`), and the public credential pages. Do not add unverified metrics.
