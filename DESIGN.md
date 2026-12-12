---
name: Ruth Keglevich — portfolio
description: AI agents for ERP that you can measure and trust. A research lightbox for an SAP BTP & Business AI architect.
colors:
  bg: "oklch(1 0 0)"
  surface: "oklch(0.972 0.004 200)"
  ink: "oklch(0.2 0.012 225)"
  ink-2: "oklch(0.42 0.012 225)"
  line: "oklch(0.885 0.006 215)"
  line-strong: "oklch(0.78 0.008 215)"
  now: "oklch(0.5 0.095 186)"
  now-soft: "oklch(0.95 0.03 186)"
  then: "oklch(0.52 0.12 58)"
  then-soft: "oklch(0.955 0.035 70)"
  focus: "oklch(0.55 0.16 250)"
  plate: "oklch(0.17 0.006 220)"
  plate-2: "oklch(0.215 0.008 220)"
  plate-ink: "oklch(0.96 0.003 210)"
  plate-ink-2: "oklch(0.78 0.01 215)"
  plate-line: "oklch(0.32 0.01 220)"
  plate-now: "oklch(0.8 0.11 186)"
  plate-then: "oklch(0.82 0.12 72)"
  dark-bg: "oklch(0.155 0.005 225)"
  dark-surface: "oklch(0.195 0.007 225)"
  dark-ink: "oklch(0.95 0.004 210)"
  dark-ink-2: "oklch(0.76 0.01 215)"
  dark-now: "oklch(0.8 0.11 186)"
  dark-then: "oklch(0.82 0.12 72)"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 6.2vw, 4.9rem)"
    fontWeight: 750
    lineHeight: 0.98
    letterSpacing: "-0.025em"
    fontVariation: "\"wdth\" 116"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 3.8vw, 2.9rem)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.02em"
    fontVariation: "\"wdth\" 112"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.55rem, 2.8vw, 2.15rem)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.018em"
    fontVariation: "\"wdth\" 110"
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "JetBrains Mono, ui-monospace, Consolas, monospace"
    fontSize: "0.78rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.01em"
rounded:
  sm: "4px"
  md: "10px"
  pill: "999px"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.5rem"
  "6": "2rem"
  "7": "3rem"
  "8": "4.5rem"
  "9": "clamp(4.5rem, 9vw, 8rem)"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
    rounded: "{rounded.pill}"
    padding: "0.6rem 1.15rem"
    height: "2.75rem"
  button-primary-hover:
    backgroundColor: "{colors.now}"
    textColor: "{colors.bg}"
  button-primary-on-plate:
    backgroundColor: "{colors.plate-now}"
    textColor: "{colors.plate}"
    rounded: "{rounded.pill}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  then-tile:
    backgroundColor: "{colors.then-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  now-tile:
    backgroundColor: "{colors.now-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  plate:
    backgroundColor: "{colors.plate}"
    textColor: "{colors.plate-ink}"
---

# Design System: Ruth Keglevich — portfolio

Source of truth: `assets/site.css`, where the tokens above live as CSS custom properties. If this file and the CSS disagree, the CSS wins; update this file.

## 1. Overview

**Creative North Star: "The research lightbox"**

The site is a lightbox for evidence. Real artefacts sit on dark "plates", the way slides sit on a lightbox: screenshots, terminal output, landmark replays, confusion matrices, a 2015 scatterplot. Prose reads on a clean white page in light mode and on near-black in dark mode. The plates stay dark in both themes, so the figures always look the same. The structure follows Ruth's 2015 project site, with one page per project and figures beside the text, without copying its branding.

The voice is candid, rigorous and quietly confident. Every number is a measured number, and every page answers "how do I know it works?". The signature device is the **then → now strip**: the result as originally published (amber) next to the re-run or current work (teal), always labelled.

The system rejects:
- SaaS hero-metric templates, gradient text, glass cards and stock photos.
- "AI" purple-blue palettes, cream or paper backgrounds, and icon-card grids.
- Eyebrow labels that only decorate a section.

**Key Characteristics:**
- Two signal colours with one meaning each: amber = then (as published), teal = now (re-run or current).
- Dark plates for evidence, a plain page for prose.
- One variable family (Archivo, width axis 62–125) for display and body. JetBrains Mono for labels, code and data.
- Charts are plain HTML and CSS (bars, columns, matrices) with real numbers in the markup.
- Motion is small and purposeful: bars grow once on scroll; the hero settles in once. Everything is visible without JavaScript, and reduced motion is respected.

## 2. Colors

A restrained neutral system with two semantic accents. Colour carries meaning, never decoration.

### Primary
- **Re-run Teal** (`--now`, light `oklch(0.5 0.095 186)` / dark and on plates `oklch(0.8 0.11 186)`): current work, 2026 re-runs, the active nav rule, primary buttons on plates, the "measure" accent in the home headline.

### Secondary
- **Published Amber** (`--then`, light `oklch(0.52 0.12 58)` / dark and on plates `oklch(0.82 0.12 72)`): original results as published (2013–2015), 2015 method bars, and caution labels such as "Synthetic sample run" and "Illustrative".

### Neutral
- **Page** (`--bg`): pure white in light mode, `oklch(0.155 0.005 225)` in dark mode. Never cream.
- **Ink / Ink-2**: body text and secondary text. Ink-2 still passes 4.5:1 on the page and on the surface.
- **Surface / Line / Line-strong**: code blocks, table rules, matrix base.
- **Plate family** (`--plate`, `--plate-2`, `--plate-ink`, `--plate-ink-2`, `--plate-line`): the dark lightbox bands (hero, figures, footer). Same values in both themes, except that the plate darkens slightly in dark mode so it still separates from the page.
- **Focus** (`--focus`): a blue keyboard-focus outline, 2px with a 3px offset.

**Rule:** amber and teal are never swapped and never used for anything else. Soft tints (`then-soft`, `now-soft`) are only backgrounds for the then/now tiles.

## 3. Typography

- **Display and body:** Archivo variable. The width axis does the hierarchy work: headings run wide (`wdth` 108–118), body text stays at normal width.
- **Labels, code and data:** JetBrains Mono 400/500.
- **Display** (home hero, project hero, contact): `clamp(2.2rem, 5.4–6.2vw, 4.3–4.9rem)`, weight 750, line-height about 1, letter-spacing -0.025em (never tighter than -0.04em). Width is capped at 14–18ch.
- **Headline** (section heads): `clamp(1.9rem, 3.8vw, 2.9rem)`, `wdth` 112.
- **Title** (block headings): `clamp(1.55rem, 2.8vw, 2.15rem)`, `wdth` 110.
- **Body:** about 17px, line-height 1.6, `text-wrap: pretty`. Reading width is capped at 40rem (`--read`).
- **Labels:** mono, 0.72–0.78rem. Used for figure tabs, then/now tile labels and dated kickers. Nothing smaller than 0.72rem.
- **Kickers** (`.yr` above block headings) only appear when they carry information: a year (2013, 2015, 2026), then/now, or a truth status (Synthetic, Illustrative, Real, not a benchmark). Never generic labels such as "How it works".
- Numbers use `tabular-nums` in tiles, tables and charts.

## 4. Elevation

Flat. There are no shadows anywhere. Depth comes from tone: dark plates against the page, `surface` against `bg`, and 1px rules. Figures on plates get a 10px radius on top only, so they read as slides resting on the plate's bottom edge.

## 5. Components

- **Header:** sticky, plate-coloured. Each nav item has a thin rule above it, teal when current (`aria-current`).
  - Below 26.5rem, "About" is hidden.
  - Below 22.5rem, the nav wraps onto a second row.
- **Buttons:** pills, at least 2.75rem tall.
  - Solid on the page: ink, with teal on hover.
  - Solid on a plate: teal, with plate-ink on hover.
  - Ghost: 1px border, transparent background.
  - Colour transitions take 0.2s with ease-out-quint.
- **Then → now strip (`.tn`):** two tiles with an arrow. The amber tile shows the published result; the teal tile shows the re-run, with a short label. It stacks vertically on phones. It is used on every research row and research page.
- **Index row (`.index a.row`):** visual | text | round arrow. The visual is a real artefact (a screenshot, `.term`, `.specimen` or an image). One column on phones.
- **Figures (`figure.fig`):** a frame (black, white or plate) plus a figcaption that starts with a bold claim.
- **Charts:**
  - `table.bars` (bar length = `--v / --scale`)
  - `.cols` (column chart with vertical labels)
  - `table.cm` (confusion matrix; cells shaded by `--v`; highlighted cells at least 90% fill so the text stays readable)
- **Terminal (`.term`) and specimen (`.specimen`):** real output on a plate, with mono text. Long lines scroll inside the box, never the page.
- **Flow (`.flow`):** a numbered, ordered list on a plate for real sequences (pipelines, request paths). The final step has a teal check.
- **Rebuild comparison (`.rebuild`):** a plate section with the then/now image rows (`.pair`), placed after the original method is explained.
- **Step by step (`.steps`):** a full-width plate section for a method shown with its original figures. Each numbered row is text | figures. Figures keep their real pixels (one shared height, no big upscaling), with (a)/(b) captions under each. On phones, pairs sit side by side and single figures are capped at 15rem.
- **Recorded clip (`.clip`):** an MP4 on black with a poster. Without JS it shows native controls. With JS it shows one Pause/Play pill and plays only while on screen, never automatically under reduced motion. The two LIBRAS tiles in the home lightbox play once, for under 5 s, and replay on hover. Videos are self-hosted (no YouTube embeds).
- **What the code marked (`.marks`):** a plate section that puts figures from the published paper next to the re-run's own saved output. The re-run clips are real frames written by the old code; a dark band added under each frame gives the true label and whether the decision was right, so wrong marks are visible. `.clip.landscape` is 3:2, with the Pause pill at the top so it never covers the band.
- **Index pages and highlights:** `/work/` (tools, anonymised client cases, talks, certifications) and `/research/` (rebuilds now, current research later) each open with a plate hero: text on the left, a 2×2 `.lightbox` on the right. Research shows four real clips (two LIBRAS 2015, two pets 2013) that play once and replay on hover. Work shows four `.lb-term` tiles: real tool output that appears line by line once, replays on hover, and is static under reduced motion (phones show the first two). The pages link to each other in the pager. The home shows two items from each, then a `.more` row: a ghost button to the full page and one mono line of what else is there.
- **Caveats (`.caveats`):** columns with a 2px ink top rule. No side stripes.
- **Pager:** previous and next project at the bottom of every project page.
- **Contact footer:** a plate with "Let's build something you can measure.", LinkedIn (solid) and GitHub (ghost). No email or phone, ever.

## 6. Do's and Don'ts

**Do**
- Show the real artefact: run the tool, screenshot it, paste the real output (abridged and labelled).
- Label every number as either *as published* or *re-run*. Never present a re-run as the original result.
- Keep client work anonymous by industry. No client or employer names, screens or code.
- Use one family with width and weight contrast; keep mono for data.
- Test from 320px to 1440px wide, in both themes, and with reduced motion on.
- Regenerate social cards with `python tools/make_og.py` when a title or headline number changes.
- Every page has a Portuguese twin under `pt/`. Change both, then run `python tools/i18n.py` (see the README).

**Don't**
- Don't add shadows, gradients, glass, side-stripe borders, or a radius above 12px on boxes.
- Don't use stock or AI-generated imagery, or sketchy illustrations.
- Don't add eyebrows that only decorate, or numbered section markers.
- Don't use amber or teal for anything other than then and now.
- Don't gate content behind animation. Everything is visible before JavaScript runs.
- Don't call 18 years "BTP experience": it is 18+ years in SAP and 20+ in software.
