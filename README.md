# Rabanales Construction — Website

Static, dependency-free site. Open `index.html` or serve the folder.

## Structure
- `index.html` — markup, schema.org `GeneralContractor` JSON-LD
- `scss/` — **edit styles here** (mobile-first, `min-width` only)
  - `_tokens.scss` colors, fonts, easing, breakpoints, `mq()` + `hover` mixins
  - `_loader.scss` saw-blade intro · `_header.scss` · `_hero.scss` · `_sections.scss` · `_motion.scss`
- `css/main.css` — compiled output (don't edit)
- `js/main.js` — loader, header, reveals, before/after slider, tabs, form
- `fonts/` — self-hosted Archivo (variable width + weight) and Instrument Serif
- `img/` — logo PNGs, `saw-blade.svg` (also the favicon), labeled placeholder SVGs

## Build
    npx sass scss/main.scss css/main.css --style=compressed --no-source-map
    npx sass --watch scss/main.scss:css/main.css   # while editing

## To finish
1. Search the HTML for `[` and replace every bracketed placeholder (phone, email, license, cities, stats, review, social links).
2. Swap the placeholder images in `img/`. Before/after pairs are set per tab via `data-before` / `data-after` on each `.tab` button.
3. Set the quote form's `action` to your endpoint (Formspree, Netlify Forms, PHP handler…). It submits via fetch and expects a 2xx.
4. Ask for a vector (SVG) logo if available — the PNGs were extracted from a JPG.

## Notes
- The full loader runs once per browser session; repeat page views in that session get a ~0.7s version. Reduced-motion users skip it entirely.
- All motion respects `prefers-reduced-motion`. Hover effects only apply on fine pointers, so nothing sticks on touch.
