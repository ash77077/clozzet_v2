# Shop build — PROGRESS

Statuses: TODO · IN PROGRESS · DONE · BLOCKED: <reason>

| # | Prompt | Status | Started | Finished |
|---|---|---|---|---|
| 00 | SSR hardening + hybrid rendering (separate prompt, feat/ssr) | DONE | 2026-12-11 10:27 | 2026-12-11 07:15 |
| 01 | Foundations: shop layout, design tokens, fonts, i18n (ru), routing | DONE | 2026-12-11 07:16 | 2026-12-11 08:35 |
| 02 | Backend: catalog data model + public & admin API | BLOCKED: seed script awaiting approval to write data | 2026-12-11 08:40 | 2026-12-11 09:45 |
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

### 02 — Backend catalog

BLOCKED. Backend module `clozzet-backend/src/shop/` fully implemented and `npx nest build` succeeds with no errors. Dry-run seed script prints 5 categories + default settings and writes nothing. Awaiting explicit approval before implementing the write path.

Summary:
- All new MongoDB collections: `shop_categories`, `shop_products`, `shop_banners`, `shop_pages`, `shop_settings`. No existing schemas touched.
- Public endpoints under `/api/shop/*` with `Cache-Control: public, max-age=60` on every GET.
- Admin endpoints under `/api/shop-admin/*` protected with existing `JwtAuthGuard + RolesGuard + @Roles(Role.ADMIN)` (project convention; there is no separate `AdminGuard`).
- Business rules implemented in backend: only `status=active` + `isActive=true` are visible publicly; per-variant `availability` and per-product `minPrice` / `hasStock` are computed in service layer; localized fields fall back to `hy`.
- Slug and SKU generation: Armenian + Russian transliteration via lookup map, SKU format `<CAT3>-<PROD4>-<COLOR3>-<SIZE>`. 12 unit tests pass.
- Media upload reuses the existing Cloudinary SDK configuration from `src/product-details/config/cloudinary.config.ts` (env: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`). Uploads go to folder `shop/products/<productId>/<colorKey>`.
- Seed script lives at `clozzet-backend/scripts/seed-shop.ts` and refuses to run without `--dry-run`.

Changed files:
- `clozzet-backend/src/app.module.ts` — register `ShopModule`
- `clozzet-backend/src/shop/shop.module.ts` — aggregator
- `clozzet-backend/src/shop/common/types.ts` — `Localized<T>`, `ShopImage`
- `clozzet-backend/src/shop/categories/` — schema, DTOs (create/update/reorder), service, public + admin controller, module
- `clozzet-backend/src/shop/products/` — schema (ProductVariant + ProductColor sub-schemas), DTOs (create/update/bulk), service (findPublic / findBySlugPublic / admin CRUD / duplicate / bulk-status / bulk-stock), public + admin controller, module, helpers + unit tests (12 tests pass)
- `clozzet-backend/src/shop/banners/` — schema, DTOs, service, public + admin controller, module
- `clozzet-backend/src/shop/pages/` — schema, DTOs, service, public + admin controller, module
- `clozzet-backend/src/shop/settings/` — single-doc schema with `key: 'global'`, DTO, service, public + admin controller, module
- `clozzet-backend/src/shop/media/` — Cloudinary-backed upload/delete controller + service (memory multer + stream to Cloudinary)
- `clozzet-backend/scripts/seed-shop.ts` — DRY-RUN-ONLY seed printer

Manual test steps:
1. `cd clozzet-backend && npm run build` — completes with no TS errors; `dist/src/shop/` is populated.
2. `cd clozzet-backend && npx jest shop-products.helpers --no-coverage` — 12/12 tests pass (slug transliteration, SKU format, availability, localized fallback).
3. `cd clozzet-backend && npx ts-node scripts/seed-shop.ts --dry-run` — prints 5 categories and the default settings block; Armenian characters render correctly; no DB write.
4. `cd clozzet-backend && npx ts-node scripts/seed-shop.ts` (without flag) — exits with error "Writing is BLOCKED pending approval".
5. `cd clozzet-backend && npm run start` then:
   - `curl -i http://localhost:3000/api/shop/categories?lang=hy` — 200, empty array, header `Cache-Control: public, max-age=60`.
   - `curl -i http://localhost:3000/api/shop/products?lang=en` — 200, `{ items:[], total:0, page:1, limit:24, totalPages:0 }`.
   - `curl -i http://localhost:3000/api/shop/settings/public` — 200, returns `pickupAddress` and `deliveryPrices` from a freshly upserted singleton.
   - `curl -i http://localhost:3000/api/shop-admin/categories` — 401 (no JWT).
6. Open `http://localhost:3000/api/docs` — swagger lists the new `shop` and `shop-admin` tag groups with all endpoints; admin endpoints show the bearer-auth lock icon.

Blockers / questions:
- Seed write path is intentionally not implemented. Approval needed before this script can insert the 5 base categories and the `shop_settings` singleton into production/staging MongoDB.
