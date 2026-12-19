# Clozzet Shop — Design Spec (extracted for later phases)

> Source: REDESIGN.md + PDF artboards (PDF not machine-readable; all measurements from REDESIGN.md).
> Later phases read THIS file, not REDESIGN.md or the PDF.

## Tokens (all resolved values)

| Token | Value | Usage |
|---|---|---|
| `--c-bg` | `#F4F1EB` | page background |
| `--c-surface` | `#FBF9F5` | inputs, size chips, drawer footer, figcaption |
| `--c-card` | `#EFEAE1` | image placeholder bg |
| `--c-ink` | `#1D1C1A` | text, primary button, footer bg, top bar |
| `--c-muted` | `#5C5852` | secondary text, prices |
| `--c-line` | `#DDD7CC` | hairlines, chip borders |
| `--c-line-dark` | `#3A3835` | footer divider |
| `--c-footer-muted` | `#A8A298` / `#C9C3B8` | footer secondary text |
| `--c-accent` | `#6E2E2A` | hover of primary btn, link hover, focus ring, selection bg, cart badge |
| `--radius` | `2px` (pills `18px`, swatches `50%`) | border-radius |
| `--pad-x` | `clamp(20px, 4vw, 56px)` | horizontal page padding |
| `--max-w` | `1440px` | content max-width |
| `--ease-out` | `cubic-bezier(.23,1,.32,1)` | easing function |

## Typography

Font stack: `'Instrument Sans', 'Noto Sans Armenian', system-ui, sans-serif`
Weights: 400, 500, 600 (Instrument Sans); 400, 500 (Noto Sans Armenian)
Rendering: `-webkit-font-smoothing: antialiased`

| Role | Size | Weight | Notes |
|---|---|---|---|
| `.display` hero h1 | `clamp(56px, 8.4vw, 128px)` | 400 | ls `−0.035em`, lh `.92`, max-width `11ch` |
| Page h1 | `clamp(44px, 5.6vw, 76px)` | 400 | `.display` |
| Product h1 | `clamp(40px, 4vw, 56px)` | 400 | `.display` |
| Section h2 | `clamp(32px, 3.4vw, 44px)` | 400 | `.display` |
| Body | 15–17px | 400 | lh `1.6`, muted color for long text |
| Labels | 12–13px | 400 | ls `.08–.12em`, uppercase only in footer col titles |
| Wordmark "CLOZZET" | 18px (header) / 22px (footer) | 500 | ls `.32em` |
| Prices | — | — | tabular-nums, `12 500 ֏` format (regular space separator) |

## Components — key measurements

### Announcement bar
- ink bg, bg (surface) text, 13px, centered, padding `10px 16px`

### Header
- bg color (`--c-bg`), bottom border `--c-line`
- 3 zones: left nav (14px, gap 28px, categories from API), center wordmark, right (lang 13px muted + search 44px + account 44px + cart)
- Mobile: menu (left), wordmark (center), cart+badge (right); rest in drawer

### Primary button
- ink bg, bg text, height 52–56px, radius 2px, 15–16px weight 500
- hover: accent bg
- Secondary: transparent + 1px ink border; hover: ink bg

### Product card
- 4:5 image on `--c-card` bg, `object-fit: cover`
- Name left, price right (muted)
- 10px color dots below
- 1 line availability (13px)
- Compare-at: struck through, muted, after current price
- No image: `--c-card` bg + "ԼՈՒՍԱՆԿԱՐԸ՝ ՇՈՒՏՈՎ" (12px, ls `.12em`)

### Swatch
- Catalog: 32px; Product: 44px; circle
- Unselected: `box-shadow: inset 0 0 0 1px rgba(29,28,26,.2)`
- Selected: `0 0 0 3px var(--c-bg), 0 0 0 4px var(--c-ink)`
- `aria-label`, `aria-pressed`

### Size chip
- 44–48px tall, `--c-surface` bg, `--c-line` border
- Selected: `--c-ink` bg + bg text
- Made-to-order: dashed border + "պատվեր" label (13px)
- Out-of-stock/inactive: strike-through + disabled

### Qty stepper
- 56px height, `--c-surface` bg, `--c-line` border
- −/+ buttons 48px wide, distinct aria-labels

### Accordion
- border-top `--c-ink`, rows 60px, `--c-line` bottom border
- Plus icon rotates 45° when open, `aria-expanded`

### Filter chip (active filter)
- 36px pill, 1px `--c-line` border, label + ×
- `aria-label="Հեռացնել ֆիլտրը՝ …"`

### Breadcrumb
- 14px muted, `/` separators

### Bag drawer
- Right side, `min(440px, 100%)`, `--c-bg` bg, scrim `rgba(29,28,26,.4)`
- Slide-in: `transform 420ms cubic-bezier(.32,.72,0,1)`
- Contents: title; free-delivery + 3px progress bar (accent); line items (88×110 image); footer (surface bg): subtotal, note, Checkout btn, Continue link
- Focus trap, Esc closes, focus returns to trigger

### Footer
- `--c-ink` bg
- Wordmark (22px, ls `.32em`) + blurb + newsletter (input + surface-colored button)
- 3 link columns
- Bottom: © + social links
- "Վճարում՝ ACBA բանկի քարտով"

## Motion

- `.btn:active { scale(.97) }`
- Card image hover: `scale(1.03)` over 700ms — `@media (hover:hover) and (pointer:fine)` only
- Hero image: fade-in 1200ms
- Bag drawer: `transform 420ms cubic-bezier(.32,.72,0,1)`
- All off under `prefers-reduced-motion`
- Selection color: `--c-accent` bg, `--c-bg` text

## Pages — layout

### Home
- header → hero (h1 `flex 1 1 640px`; subtitle+CTA `flex 0 1 340px` bottom-aligned) → hero image → Shop by category (grid `repeat(auto-fit,minmax(240px,1fr))`, border-top ink, 76px rows with line bottom) → New this season (h2 + "see all", product grid `minmax(240px,1fr)`, gap `40px 20px`, 4 products) → teams block (border-top ink, h2 left, text+link right) → footer
- Section padding-top: `clamp(80px, 9vw, 136px)`

### Catalog
- breadcrumb → h1 → flex: aside filters (`flex 1 1 220px; max-width 260px`) + products (`flex 999 1 560px`)
- Toolbar: live count (aria-live), active chips, Clear all, 44px sort select
- Grid: `repeat(auto-fill, minmax(240px,1fr))`, gap `44px 20px`
- Empty: 28px display, muted hint, "Մաքրել ֆիլտրերը" primary btn

### Product
- breadcrumb (Home / category / name) → flex: gallery (`flex 1.3 1 520px`: 72×90 thumbnails column + 4:5 main) + info (`flex 1 1 400px; max-width 520px; gap 28px`)
- Info: h1, price, color fieldset, size grid (7 cols desktop / 4 mobile) + size guide link, availability, qty stepper + add btn, delivery line, accordions
- Mobile: full-width 470px image, 2px progress dashes (swipeable), sticky bottom bar

### Hero image
- Height: `clamp(420px, 52vw, 720px)`, full-width
- figcaption chip (product name + "Գնել") bottom-right corner

## Config constants (owner must confirm)
- Free delivery threshold: 30 000 ֏
- Exchange days: 14
- Delivery days: Yerevan 1–2 days, regions 2–4 days
