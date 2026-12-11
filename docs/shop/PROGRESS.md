# Shop build — PROGRESS

Statuses: TODO · IN PROGRESS · DONE · BLOCKED: <reason>

| # | Prompt | Status | Started | Finished |
|---|---|---|---|---|
| 00 | SSR hardening + hybrid rendering (separate prompt, feat/ssr) | DONE | 2026-12-11 10:27 | 2026-12-11 07:15 |
| 01 | Foundations: shop layout, design tokens, fonts, i18n (ru), routing | DONE | 2026-12-11 07:16 | 2026-12-11 08:35 |
| 02 | Backend: catalog data model + public & admin API | TODO | | |
| 03 | Admin: categories + products list + product editor | TODO | | |
| 04 | Storefront: home + catalog | TODO | | |
| 05 | Storefront: product page + SEO for products | TODO | | |
| 06 | Cart, checkout, orders backend, promo codes | TODO | | |
| 07 | Payments: ACBA vPOS + mock provider | TODO | | |
| 08 | Customer accounts: Google, Apple, email code | TODO | | |
| 09 | Admin: orders, promo, customers, banners, pages, settings, reports, notifications | TODO | | |
| 10 | SEO, fiscal stub, performance, accessibility, final QA | TODO | | |

## Notes per prompt

### 00 — SSR hardening + hybrid rendering
DONE. `ng build` produces `dist/clozzet_v2/browser/` + `dist/clozzet_v2/server/`. `curl localhost:4000/` and `/about` return full server-rendered HTML with correct `<title>`, meta, OG tags and Angular `ngh=` hydration markers. No errors.

Changed files (commits on `feat/ssr`):
- `src/app/app.routes.server.ts` — remove stale CSR entries for deleted pages + placeholder shop routes
- `src/app/services/notification.service.ts` — type Error for connect_error handler
- `src/app/app.routes.ts`, dashboard, not-found, secondary-navbar — remove deleted page references
- Deleted: `product-management`, `my-orders`, `products` page components (3 × 3 files)
- Added: `SSR-AUDIT.md`, `docs/shop/`, `DEPLOY-SSR.md`

Manual test steps:
1. `npm run build` — should complete with browser/ and server/ output, no errors.
2. `node dist/clozzet_v2/server/server.mjs`
3. `curl -s http://localhost:4000/ | grep "<title>"` → "Corporate Clothing & Branded Workwear in Yerevan | Clozzet"
4. `curl -s http://localhost:4000/about | grep "ngh="` → hydration markers present
5. Navigate to `/dashboard`, `/pipeline`, `/quotes` in browser — pages load normally (client-rendered).

### 01 — Foundations: shop layout, design tokens, fonts, i18n, routing
DONE. `ng build` succeeds. `/hy/shop`, `/en/shop`, `/ru/shop` all return SSR HTML with localized content. `/xx/shop` redirects to `/hy/shop`.

Changed files (commit `1c6fbd2` on `feat/shop`):
- `package.json` — 4 @fontsource packages installed
- `tailwind.config.js` — new, shop-* color/font tokens
- `src/app/app.routes.ts` — `:lang/shop` lazy route with children + shopLangGuard
- `src/app/app.routes.server.ts` — `:lang/shop/**` → RenderMode.Server
- `src/assets/i18n/ru.json` — new, shop.* keys
- `src/assets/i18n/en.json`, `am.json` — shop.* key block added
- `src/app/shop/guards/shop-lang.guard.ts` — lang validation + translate/html-lang sync
- `src/app/shop/layout/shop-layout.component.{ts,scss}` — shop root with tokens scoped
- `src/app/shop/styles/_tokens.scss`, `_shop-fonts.scss` — design system + font imports
- `src/app/shop/components/shop-header/` — sticky header with announcement, logo, pill switch, lang, icons, mobile drawer
- `src/app/shop/components/shop-footer/` — dark footer with newsletter, links, giant wordmark
- `src/app/shop/pages/shop-home/`, `shop-catalog/`, `shop-product/`, `shop-cart/`, `shop-checkout/`, `shop-order/`, `shop-account/` — placeholder pages
- `src/app/shop/ui/shop-price/`, `shop-button/` — base UI primitives

Manual test steps:
1. `npx ng build` — both outputs produced, no errors.
2. `node dist/clozzet_v2/server/server.mjs`
3. `curl -s http://localhost:4000/hy/shop | grep "shop-header"` — header present in HTML.
4. `curl -s http://localhost:4000/en/shop | grep "Clothing for your brand"` — English SSR.
5. `curl -s http://localhost:4000/ru/shop | grep "Одежда"` — Russian SSR.
6. `curl -o /dev/null -s -w "%{http_code}" http://localhost:4000/xx/shop` — returns 302.
7. Open `/hy/shop` in browser at 390px: hamburger visible, drawer opens/closes.
8. Open in browser at 1440px: full header with pill switch and lang switcher visible.

(Claude Code writes summaries, changed files, test steps, questions and blockers here.)
