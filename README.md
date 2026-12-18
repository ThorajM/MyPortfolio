# Thoraj Mamidala · Portfolio

[Live portfolio](https://thorajmamidala.vercel.app) · [Résumé (PDF)](assets/documents/thoraj-mamidala-resume.pdf) · [GitHub](https://github.com/ThorajM) · [LinkedIn](https://www.linkedin.com/in/thorajmamidala/)

I’m a software developer at Siemens Healthineers. This portfolio brings together my work in data engineering, cloud platforms and AI systems. The opening portrait illustrates how individual data points can form a recognisable image.

##![Desktop portfolio showing Thoraj Mamidala’s introduction and interactive portrait](docs/previews/desktop.png)

##[Mobile layout](docs/previews/mobile.png) · [Data portrait](docs/previews/data.png) · [Scan view](docs/previews/scan.png) · [Mobile Scan](docs/previews/mobile-scan.png)

## Quick start

Run this command from the folder containing `index.html`. The site serves directly from the repository, with no package installation or build step.

```bash
python3 -m http.server 4173
```

Open [localhost on port 4173](http://127.0.0.1:4173/). Press Ctrl+C in the terminal to stop the server. VS Code users can also open `index.html` with Live Server on [port 5501](http://127.0.0.1:5501/).

### Try the portrait

On the first visit in a tab, the page samples the photograph and assembles it from thousands of points over 2.2 seconds. Scrolling or clicking skips the introduction. Open the local URL in a fresh tab to replay it.

| View | What to try |
| --- | --- |
| **01 Human** | Move the pointer near a sleeve to scatter the blazer’s edges. |
| **02 Data** | Move across the point cloud to see which details the face mask protects. |
| **03 Scan** | Tap the portrait or move the pointer to reveal the grid and contours. With Scan selected and focused, use the arrow keys to move the lens. |

Scroll down to follow the portrait into About. Reduced motion and disabled JavaScript both preserve the photograph and let the sections flow vertically.

## Featured work

| Project | What visitors can explore | Links |
| --- | --- | --- |
| **SchoolSphere** | Switch between administrator, teacher, student and parent workspaces to see how each role uses the school platform. | [Live app](https://quiz-ripple.vercel.app/) · [Source](https://github.com/ThorajM/QuizRipple) |
| **ShopSense Purchase Prediction** | Compare five classifiers across six metrics, including how often each model identifies a purchase. | [Source](https://github.com/ThorajM/online_shoppers_ml) · [Model results](https://github.com/ThorajM/online_shoppers_ml#4-models-used-and-evaluation-metrics) |

## Project structure

```text
NewPortfolio/
├── index.html                    Page content and script loading order
├── src/
│   ├── styles.css                Design tokens, components and responsive rules
│   ├── script.js                 Page interactions and shared frame scheduler
│   ├── portrait/
│   │   ├── config.js             Timing, particle density and lens settings
│   │   ├── interactive.js        Input, view switching and cleanup
│   │   └── particles.js          Image sampling and Canvas 2D rendering
│   └── pull/
│       ├── config.js             Scroll geometry and sequence defaults
│       └── sequence.js           Frame selection, loading and bitmap cache
├── assets/
│   ├── animations/thoraj-pull/   Frame manifest and optional footage
│   ├── documents/                Downloadable résumé
│   ├── images/                   Avatar and transparent portrait
│   │   └── studio/               Original photograph and alternate exports
│   ├── logos/                    Education and credential logos
│   ├── projects/                 Project screenshots
│   └── vendor/                   Local GSAP and ScrollTrigger files
├── docs/
│   ├── HERO_ANIMATION.md         Portrait replacement and tuning
│   ├── ANIMATION_ASSETS.md       Footage preparation and alignment
│   └── previews/                 Desktop and mobile screenshots
├── scripts/
│   ├── check-site.py             Local reference checks
│   └── prepare-pull.sh           Optional FFmpeg converter
├── .github/                      Workflows and coding instructions
├── .vscode/                      Local preview settings
├── AGENTS.md
└── README.md
```

### How the site runs

[The HTML entry point](index.html) contains the portfolio content, including the project details and model scores. [The page controller](src/script.js) handles navigation, filters, the experience timeline and the credential gallery. It shares a `requestAnimationFrame` scheduler with the portrait and measures the layout again when fonts or viewport dimensions change.

The portrait uses Canvas 2D to sample the [transparent cutout](assets/images/thoraj-cutout.webp). It stops drawing once motion settles, the portrait leaves the viewport or the tab becomes hidden. The [portrait guide](docs/HERO_ANIMATION.md) explains how to adjust the face mask, sampling quality and timing in [src/portrait/config.js](src/portrait/config.js).

The scroll transition uses local copies of GSAP and ScrollTrigger 3.15.1. The current [frame manifest](assets/animations/thoraj-pull/frames.js) is empty, so the page lifts the cream surface using the still portrait and SVG paths. To add filmed hand movement, follow the [footage guide](docs/ANIMATION_ASSETS.md). The [converter](scripts/prepare-pull.sh) writes the frames and manifest separately from the [hand-edited defaults](src/pull/config.js). Only video conversion requires FFmpeg with WebP support.

### Static hosting

Keep `index.html`, `src/` and `assets/` together at the publishing root. Preserve their relative paths, including `frames.js` when there is no footage. Google Fonts and Font Awesome 6.4 load externally. The [GitHub Actions workflow](.github/workflows/deploy.yml) currently prints status messages on pushes to `test` and `prod`. Publishing requires a separately configured host or deployment step.

The contact form opens a `mailto:` draft for the visitor to review and send. **Copy draft** provides an alternative when no email app is configured. The site has no message submission backend.

## Updating the portfolio

Edit [index.html](index.html) for page content. Check professional claims against LinkedIn, GitHub or the issuing organisation’s public credential page.

| Change | Where to edit | Keep in sync |
| --- | --- | --- |
| Résumé | Replace [the PDF](assets/documents/thoraj-mamidala-resume.pdf) in place. | The desktop menu, mobile menu and README use the same filename. |
| Experience | Add the newest `.role-item` first under `#experience`. Use `data-start="YYYY-MM"` and an optional `data-end` for completed roles. | Mark the current role with `.role-current`. The hero counts completed years from `#siemensDuration`. Keep the static fallback current. |
| Education | Edit the existing card under `#education`. | Keep the institution, degree and dates together. |
| Certifications | Add a `.cert-card` with its issue date, credential ID, official logo and direct verification link when available. | Match the hero and About totals to the number of cards. Update the About text and `data-target` together. |
| Repository and cloud totals | Check [public repositories](https://github.com/ThorajM?tab=repositories) and the platforms listed on the page. | Update the corresponding hero and About numbers together. |
| Projects | Use `.project-card` inside `#projects`. Match each `data-category` to a filter’s `data-filter`. | Keep SchoolSphere workspace buttons paired with their `.role-preview` paragraphs. Update ShopSense scores in `.score-table` and explanations in `data-note`. The chart reads the table. |
| Skills | Edit the buttons in `.skill-group`. Percentages use `.skill-pct`. | Check `skillsVisualization` in `src/script.js` after renaming a skill. Connections use the displayed labels. |
| Contact | Search for the old address throughout `index.html`. | Check the mobile menu, hero, call to action, contact links, form action and footer. |

## Design system

The **Warm Editorial** theme uses cream surfaces, ink typography and a faint architectural grid. Keep adjacent sections visually distinct. [The stylesheet](src/styles.css) groups rules by component. Edit the existing numbered blocks in place.

- **Section 1** defines the design tokens. Add new shared values there and document them here.
- **Sections 3–4** define layout, buttons, tags and shared card styles. Pair `.section-label` with `.section-heading`. Use official artwork from `assets/logos/` on white logo tiles.
- **Section 7** controls the hero. Use `--portrait-height` to resize the photo and its canvas together.
- **Sections 21–22** contain the responsive rules at 1100, 980, 768 and 480 pixels and the reduced-motion preferences.

### Page sections in display order

| # | Section | Anchor | Background |
| --- | --- | --- | --- |
| — | Hero | `#home` | `--bg` |
| 01 | About | `#about` | `--night` |
| — | Marquee | — | `--surface` |
| — | Statement | `#statement` | `--ink` |
| 02 | Services | `#services` | `--bg` |
| 03 | Experience | `#experience` | `--night` |
| 04 | Education | `#education` | `--bg` |
| — | Call to action | — | `--bg-alt` with an ink card |
| 05 | Projects | `#projects` | `--bg` |
| 06 | Skills | `#skills` | `--bg-alt` |
| 07 | Credentials | `#certifications` | `--bg` |
| — | Marquee | — | `--surface` |
| 08 | Contact | `#contact` | `--bg-alt` |
| — | Footer | — | `--ink` |

### Colour tokens

| Tokens | Values | Use |
| --- | --- | --- |
| `--bg` / `--bg-alt` | `#F2EFE9` / `#E4DFD5` | Page and alternating surfaces |
| `--surface` / `--surface-2` | `#F6F3EE` / `#EFEBE4` | Cards, chips and inputs |
| `--border` / `--border-strong` | `#D8D1C4` / `#C3BAA8` | Dividers and hover borders |
| `--ink` / `--ink-2` | `#191714` / `#3A352E` | Headings, primary buttons and dark bands |
| `--text` / `--text-muted` / `--text-faint` | `#191714` / `#625F58` / `#696254` | Text hierarchy |
| `--night` / `--night-text` / `--night-muted` | `#11110F` / `#F5F2EC` / `#BBB8B0` | About, Experience and dark navigation |
| `--night-line` | 16% white | Dark dividers |
| `--grid-line` / `--grid-light` | 5% ink / 4.6% warm white | Grid on light and dark surfaces |
| `--on-ink` / `--on-ink-muted` | `#F2EFE9` / 68% warm white | Text on ink |
| `--green` / `--green-on-ink` | `#39765A` / `#7FBF95` | Available or current status |
| `--amber` / `--blue` / `--purple` / `--rose` | `#B07A2E` / `#355FB8` / `#6B53B0` / `#A63559` | Small icons and tags |
| `--logo-tile` | `#FFFFFF` | Official logo backgrounds |

### Typography, shape and motion

| Role | Tokens | Defaults |
| --- | --- | --- |
| Display, body and labels | `--font-display`, `--font-body`, `--font-mono` | Syne, DM Sans and JetBrains Mono |
| Corners | `--radius-accent`, `--radius-sm`, `--radius`, `--radius-lg`, `--radius-pill` | 8, 10, 16, 24 and 999 pixels |
| Elevation | `--shadow-sm`, `--shadow`, `--shadow-lg` | Resting, hover and feature surfaces |
| Hero | `--hero-width`, `--grid-size`, `--shadow-portrait`, `--shadow-paper` | Shared navigation width, 48–84 px grid and separate portrait and paper shadows |
| Timing | `--dur`, `--ease`, `--reveal`, `--intro-duration` | 220 ms interactions, shared easing, 720 ms reveals and a 2.2 s introduction. The hero divides the introduction into 22 equal beats. |

## Checks

Run the [reference checker](scripts/check-site.py) from the repository root with Python 3.9 or newer. It checks local HTML, CSS and Markdown links, duplicate IDs, fragment targets, form labels and accessibility references. External URLs are skipped.

```bash
python3 scripts/check-site.py
```

For syntax and whitespace checks, use Node.js, Bash and Git.

```bash
for file in src/*.js src/*/*.js assets/animations/thoraj-pull/frames.js; do
  node --check "$file" || break
done
bash -n scripts/prepare-pull.sh
git diff --check
```

Before publishing, check the following in a browser.

- [ ] At 320, 390 and 1440 pixels wide, confirm the surname fits and the page has no horizontal overflow.
- [ ] Try all three portrait modes, scroll in both directions and open [About directly](http://127.0.0.1:4173/#about).
- [ ] Navigate with the keyboard, open the service disclosures, filter the projects and browse the credentials.
- [ ] Download the résumé from both menus and check **Open email draft** and **Copy draft**.
- [ ] Enable reduced motion, then test with JavaScript disabled to verify the core content remains available.
