# Clozzet Shop Redesign — Progress

| Phase | Status | Commit | Notes |
|---|---|---|---|
| 0 — safety | ✅ done | 5773bae (included in ph1) | `.gitattributes` added, `redesign/shop` branch created |
| 1 — spec + tokens + fonts | ✅ done | 5773bae | `_tokens.scss`, `_shop-fonts.scss`, `shop-price`, i18n keys. Fixed: added `--c-ok/--c-ok-bg/--c-mto-bg/--c-warn-*` tokens. `shop-order.component.scss` migrated to `--c-*` tokens. |
| 2 — shell: header, footer, bag drawer, button | ✅ done | 6662fbd + audit this session | Header 3-zone layout, mobile drawer, search overlay, Shop/Corporate switch, language switcher. Footer ink bg, wordmark, newsletter, 3 columns, ACBA line. Bag drawer with focus trap, free-delivery bar. Added "All products" first nav link to match design. |
| 3 — Home | ✅ done | 42d6845 | Hero (display h1 + subtitle/CTA right col), hero image (clamp height + figcaption chip), Shop by category (76px rows, ink border), New this season grid (auto-fill 240px), Teams block (border-top ink, two-col). |
| 4 — Catalog + search | ✅ done | 5cc57d9 | URL-synced filters, availability filter, mobile filter drawer, empty state, fieldsets with ink top-border. |
| 5 — Product (desktop + mobile) | ✅ done | 1b4dbc2 | Gallery flex layout, thumb strip, mobile carousel with dash indicators, size chips (MTO dashed), availability status, qty stepper, CTA with price, bag-drawer integration. Bug fixes: home card categorySlug, slug redirect. |
| 6 — cart, checkout, account, static, 404 | ✅ done | a91df95 | Restyle only. Bug fixes: checkout hydration guard, pay button disabled on quote errors. |
| 7 — QA | ⬜ pending | — | Full browser flow check at 390 + 1440. |

## Screenshots (taken this session)
- `docs/design/screen-home-1440.png` — home at 1440px
- `docs/design/screen-home-390.png` — home at 390px
- `docs/design/screen-catalog-1440.png` — catalog at 1440px
- `docs/design/screen-catalog-390.png` — catalog at 390px

## What still differs from the design
- Product grid shows only 1 card: only 1 product exists in the database — not a styling issue.
- Hero image in home shows a sample drone image (Apple Park) rather than a fashion shoot — this is whatever is set in the admin banner.
- Design's hero h1 has an italic word on the last line (`properly.`) — implemented as `<em>` tags via `heroHeadline()` parser. Only shows italic when the banner title is set in admin.

## Values the owner must confirm
| Value | Current | Where set |
|---|---|---|
| Free delivery threshold | 30 000 ֏ | `--free-delivery-threshold` in `_tokens.scss` |
| Exchange days | 14 | `--exchange-days` in `_tokens.scss` |
| Delivery days Yerevan | 1–2 | `--delivery-days-yerevan-*` in `_tokens.scss` |
| Delivery days regions | 2–4 | `--delivery-days-region-*` in `_tokens.scss` |
| Contact phone | +374 00 00 00 00 | `shop.footer.contact.phone` i18n key |
| Contact email | hello@clozzet.am | `shop.footer.contact.email` i18n key |
| Instagram handle | @clozzet | `shop.footer.contact.instagram` i18n key |
