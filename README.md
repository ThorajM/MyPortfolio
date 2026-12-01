# Thoraj Mamidala — Portfolio

Personal portfolio of **Thoraj Mamidala**, Software Developer at Siemens Healthineers.
Live site: <https://thorajmamidala.vercel.app>

It is a static site with no build step, framework, or dependencies. It uses plain HTML, CSS, and JavaScript.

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
├── script.js                  # All interactivity (vanilla JS, no deps)
├── assets/
│   ├── images/
│   │   ├── avatar.png         # Round avatar (nav, preloader, footer, favicon) — 320px
│   │   └── profile.png        # Hero portrait — 1400px wide
│   ├── projects/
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
| – | Marquee strip | — | `--surface` |
| 01 | About | `about` | `--bg` |
| – | Statement | `statement` | **ink** (dark) |
| 02 | Services | `services` | `--bg` |
| 03 | Experience | `experience` | `--bg-alt` |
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
Dark **ink** bands (statement, CTA card, footer) create rhythm. Colour accents are used sparingly.

### Colour tokens (`styles.css` → section 1)

| Token | Value | Use |
|-------|-------|-----|
| `--bg` | `#ECE8E1` | Page background |
| `--bg-alt` | `#E4DFD5` | Alternating section background |
| `--surface` | `#F6F3EE` | Cards |
| `--surface-2` | `#EFEBE4` | Tags, chips, icon tiles |
| `--border` / `--border-strong` | `#D8D1C4` / `#C3BAA8` | Hairlines / hover borders |
| `--ink` / `--ink-2` | `#1A1714` / `#3A352E` | Primary buttons, dark bands / hover |
| `--text` / `--text-muted` / `--text-faint` | `#1A1714` / `#5C564C` / `#8C8576` | Text hierarchy |
| `--on-ink` / `--on-ink-muted` | cream / 68% cream | Text on dark backgrounds |
| `--green` `--amber` `--blue` `--purple` `--rose` | muted | Icons and tags only. Green means "current/available". |
| `--green-on-ink` | `#7FBF95` | Status dots on dark ink backgrounds |
| `--logo-tile` | `#FFFFFF` | White tile behind official brand logos |

### Typography

| Role | Font | Token |
|------|------|-------|
| Headings, numbers | **Syne** 700–800 | `--font-display` |
| Body | **DM Sans** | `--font-body` |
| Labels, dates, IDs | **JetBrains Mono** (uppercase, letter-spaced) | `--font-mono` |

### Shape, elevation & motion

- Radii: `--radius-sm` 10px, `--radius` 16px, `--radius-lg` 24px, and `--radius-pill` for pill buttons and tags
- Shadows: `--shadow-sm` at rest, `--shadow` on hover, and `--shadow-lg` for hero or feature cards
- Motion: `--ease` / `--dur` (220ms). Hover lift is `translateY(-2px…-4px)`.
- Breakpoints: `1100 · 980 · 768 · 480`

### Reusable patterns

- **Section header:** `.section-label` (mono pill, `NN — Name`) + `.section-heading`
- **Card:** add the class to the shared card list in `styles.css` §4 to inherit surface, border, shadow and hover
- **Tag/pill:** add the class to the shared tag list in §4
- **Icon tile:** `.service-icon`, `.ci-icon`, `.company-logo`
- **Brand logo tile:** `.cert-icon-wrap` uses a white tile with `object-fit: contain` so official logos display in their original colours

---

## How to update content

The Featured Work section is intentionally limited to two complete projects:
**SchoolSphere** (full-stack platform) and **ShopSense Purchase Prediction** (machine learning).
SchoolSphere is presented as an immersive, full-width live-product case study; its real screenshot opens the website.
ShopSense uses a contrasting data-focused case-study panel,
with verified dataset and model facts rather than a simulated product screenshot.
Project reveals reuse the existing observer; staggered copy and hover details use transform and opacity only and respect reduced motion.

| Change | Where |
|--------|-------|
| New job / role | `#experience` → add an `<article class="role-item">` inside `.role-list`. Use `data-start="YYYY-MM"` (and `data-end` if finished) on a `<span>`; the duration is calculated automatically. Mark the current role with `role-current`. To attach a role document (e.g. internship certificate), use an `<a class="internship-proof">` that links to the LinkedIn media/treasury URL. |
| New certification | `#certifications` → copy a `.cert-card`. Put the logo in `assets/logos/`, and include the issue date, credential ID, and **direct verification URL**. Update the certification count in the hero metric and About stat. |
| New project | `#projects` → copy a `.project-card` and set `data-category` to `web`, `ml`, or `security` to match a filter button |
| Skills | `#skills` → `.skill-row` with `data-width="NN"` |
| Contact details | `#contact` and the footer |

Content must stay factual and match LinkedIn (`linkedin.com/in/thorajmamidala`), GitHub (`github.com/ThorajM`), and the public credential pages. Do not add unverified metrics.
