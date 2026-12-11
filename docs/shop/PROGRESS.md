# Shop build — PROGRESS

Statuses: TODO · IN PROGRESS · DONE · BLOCKED: <reason>

| # | Prompt | Status | Started | Finished |
|---|---|---|---|---|
| 00 | SSR hardening + hybrid rendering (separate prompt, feat/ssr) | DONE | 2026-12-11 10:27 | 2026-12-11 07:15 |
| 01 | Foundations: shop layout, design tokens, fonts, i18n (ru), routing | DONE | 2026-12-11 07:16 | 2026-12-11 08:35 |
| 02 | Backend: catalog data model + public & admin API | BLOCKED: seed script awaiting approval to write data | 2026-12-11 08:40 | 2026-12-11 09:45 |
| 03 | Admin: categories + products list + product editor | DONE | 2026-12-11 09:50 | 2026-12-11 07:53 |
| 04 | Storefront: home + catalog | DONE | 2026-12-11 10:10 | 2026-12-11 10:25 |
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

### 03 — Admin: categories, products list, product editor
DONE. `npx ng build` succeeds (no new errors; only pre-existing socket.io CommonJS warnings). New lazy route `shop-admin` wired into the CRM with `AdminGuard`, rendered client-side (`RenderMode.Client`). Three PrimeNG-based pages are reachable via the new "Shop" group in the admin left-drawer.

Summary:
- `ShopAdminService` wraps every `/api/shop-admin/*` endpoint (categories CRUD + reorder, products CRUD + bulk status/stock + duplicate, media upload with progress + delete, settings) via `HttpClient` and `API_BASE_URL`.
- `SHOP_ADMIN_ROUTES` adds three lazy standalone pages: categories, products list, product editor (new + edit share the editor route).
- `unsavedChangesGuard` is a `CanDeactivateFn` that calls the editor's `isDirty()` signal and triggers a `window.confirm` on navigate-away.
- Categories page: PrimeNG `p-table` with drag-handle reorder (`pReorderableRow` + `onRowReorder` → `reorderCategories(ids)`), inline active toggle, create/edit dialog with 3 language tabs (HY required, EN/RU optional, auto slug), SEO meta fields per language, p-confirmDialog delete that surfaces the backend 409 "has products" error.
- Products list: `p-table` with thumbnail, name, category, AMD-formatted price, status p-tag, computed total stock. Filters bar (category / status / availability / debounced search 300ms). Bulk-select rows → `applyBulkStatus` using `PATCH bulk-status`. Duplicate + delete actions with confirm. `p-paginator` driven server-side.
- Product editor: sticky header (name display, status select, View-on-site, Save), eight editor cards — main info (HY/EN/RU tabs with "not translated" badge), details (category/price/compare-at/mtodays/isNew + inline tag-chip input), colors (CDK drag-drop + p-colorPicker + 3-lang names), sizes (toggleable XS…XXL chips, custom size add, drag reorder), variants matrix (computed from colors × sizes; inline SKU/stock/whenOutOfStock/active, low-stock amber row at `settings.lowStockThreshold`, multi-select bulk ops), images per color (file input → `uploadImage` with HttpEventType progress, drag-reorder, alt text, delete via Cloudinary publicId), related products (debounced `getProducts({search})` autocomplete with chip previews), SEO (HY/EN/RU slug + meta title/description with 60/160 char counters and URL preview). Dirty-state tracked via effect + form `valueChanges`; save POST or PATCH based on route param.
- Sidebar: Shop group (Products, Categories) added to Admin drawer; Russian i18n file extended with `secondaryNav` + full `shopAdmin.*` tree.

Changed files (new):
- `src/app/shop-admin/services/shop-admin.service.ts`
- `src/app/shop-admin/shop-admin.routes.ts`
- `src/app/shop-admin/guards/unsaved-changes.guard.ts`
- `src/app/shop-admin/styles/_shop-admin-shared.scss`
- `src/app/shop-admin/pages/shop-admin-categories/shop-admin-categories.component.{ts,html,scss}`
- `src/app/shop-admin/pages/shop-admin-products/shop-admin-products.component.{ts,html,scss}`
- `src/app/shop-admin/pages/shop-admin-product-editor/shop-admin-product-editor.component.{ts,html,scss}`

Changed files (edited):
- `src/app/app.routes.ts` — lazy `shop-admin` route under `AdminGuard`
- `src/app/app.routes.server.ts` — `shop-admin` + `shop-admin/**` → `RenderMode.Client`
- `src/app/shared/components/secondary-navbar/secondary-navbar.component.html` — Shop group in Admin drawer
- `src/assets/i18n/en.json`, `src/assets/i18n/am.json`, `src/assets/i18n/ru.json` — `secondaryNav.shop*` + full `shopAdmin.*` keys

Manual test steps:
1. `npx ng build` — completes with no errors; three new lazy chunks visible (`shop-admin-product-editor-component`, `shop-admin-products-component`, `shop-admin-categories-component`).
2. Start the backend (`cd clozzet-backend && npm run start`) and the Angular dev server (`npx ng serve`). Log in as an admin user.
3. Open the hamburger menu — a "Shop" group appears above Settings with "Products" and "Categories" items.
4. Go to `/shop-admin/categories`:
   - Click **New Category**, fill HY name (e.g. "Շապիկներ"), confirm the slug auto-fills, add EN name "Shirts", toggle Active, save → toast "Category saved".
   - Toggle the `Active` switch in a row and confirm it persists after reload.
   - Drag a row by its handle — order persists after reload.
   - Open edit, change meta title under EN tab, save — reopen and check it's present.
   - Try to delete a category that has products (requires prompt 02 seed + a product) — toast shows the backend conflict message.
5. Go to `/shop-admin/products`:
   - Click **New Product** — navigates to the editor with "New Product" title and status set to Draft.
   - Create a product with a category, price 18900, two colors (add hex via color picker, name HY/EN), toggle sizes S/M/L, save → variants appear in the matrix; toast "Saved"; URL rewrites to `/shop-admin/products/:id`.
   - Set a variant stock to 2 and confirm the row turns amber when the backend settings lowStockThreshold ≥ 2.
   - With the product saved, upload a JPG for one color — progress bar advances; thumbnail appears.
   - Change status to Active, save; "View on site" button appears and opens `/hy/shop/<catSlug>/<slugHy>` in a new tab.
   - Back on `/shop-admin/products`: search, change status filter, select two rows, pick a bulk status, Apply → toast; rows reload.
   - Click **Duplicate** on a row → confirm → list reloads with a copy.
   - Delete a product with confirm → list reloads.
6. In the editor, change any field, then click the sidebar "Categories" link — the browser confirm dialog appears ("You have unsaved changes…"). Cancel to stay; Save then navigate to confirm no dialog appears.

### 04 — Storefront: home + catalog
DONE. `npx ng build` completes with no new errors (only pre-existing socket.io CommonJS warnings). The home and catalog storefront pages are implemented as fully custom, zero-PrimeNG, SSR-friendly standalone components fed by a new `ShopApiService`. Every user-facing string flows through ngx-translate and exists in all three locale files.

Summary:
- `ShopApiService` wraps the four public `/api/shop/*` endpoints (`banners`, `categories`, `products`, `settings/public`) with fully typed responses (`Localized`, `ShopBanner`, `ShopCategory`, `ShopProductCard`, `ShopVariant`, `ShopColor`, `ShopPublicSettings`) and an untyped `ProductFilters` input that is serialised via `HttpParams` (empty/null values are dropped).
- `utils/localize.ts` exposes a `loc(obj, lang)` helper that picks the current language with a safe fallback to `hy`.
- `ShopProductCardComponent` is the shared card used on home (new arrivals) and catalog. 4:5 image with `NgOptimizedImage`, hover image swap via CSS opacity on a second layered `<img>`, `isNew` badge, strike-through compare-at + current price via `ShopPriceComponent`, up to 5 color swatches + `+N`, availability line computed from the first active variant (in stock / only N left / made to order / sold out). First 2 home cards and first 4 catalog cards get `priority=true` for LCP.
- Home page (`shop-home`): fetches banners for `announcement`, `home_hero`, `home_story`, categories, 8 newest `isNew` products, and public settings — all via `toSignal`, so SSR renders the first emission and Angular's HTTP transfer cache deduplicates the client call. Hero has a full-bleed image (if a `home_hero` banner is set), bottom-left gradient overlay, and a headline parser that renders `*italic parts*` as `<em>` in Noto Serif italic. Shop-by-type is a full-width editorial list with giant display-type rows. New-arrivals grid is 4/2/2 columns. Story block is a 2-col `--shop-tuf` panel (image + italic headline + outline CTA, stacks on mobile). Service points row is 4/2/1 with inline SVG icons; prices and pickup address come from the public settings; the MTO item uses `settings.defaultMadeToOrderDays` with a `{{days}}` i18n parameter. `<title>` and meta description are set in `ngOnInit`.
- Catalog page (`shop-catalog`): reads `:lang` from the parent route and `:categorySlug` from its own params. Filters (sizes, color, availability, sort, page) are signals and are serialised to query params via `router.navigate(..., { replaceUrl: true })` so back/forward preserve state. The initial filter state is hydrated from `queryParamMap` in `ngOnInit`, which means SSR-with-filters works for bots and direct links (e.g. `/hy/shop/t-shirts?size=M&sort=price_asc`). Filters sidebar has size chips, color radios (visually-hidden checkbox + swatch), and availability radios. Toolbar shows active-filter chips (click to remove), result count, and a native `<select>` sort. Load-more appends pages without re-fetching the whole list. Skeleton cards are shown while `loading()` is true. SEO title and description are updated from the resolved category. Mobile filters live in a bottom sheet with its own copy of the filter groups and a "Show N products" apply button.

Changed files (new):
- `src/app/shop/services/shop-api.service.ts`
- `src/app/shop/utils/localize.ts`
- `src/app/shop/components/shop-product-card/shop-product-card.component.{ts,html,scss}`
- `src/app/shop/pages/shop-home/shop-home.component.{html,scss}`
- `src/app/shop/pages/shop-catalog/shop-catalog.component.{html,scss}`

Changed files (edited):
- `src/app/shop/pages/shop-home/shop-home.component.ts` — replaced the inline-template stub with the full implementation
- `src/app/shop/pages/shop-catalog/shop-catalog.component.ts` — replaced the inline-template stub with the full implementation
- `src/assets/i18n/en.json`, `am.json`, `ru.json` — added `shop.home.title`, `shop.home.seeAll`, `shop.catalog.results`, `shop.catalog.clearAll`, `shop.catalog.loadMore`, `shop.catalog.showResults`, `shop.catalog.filters.label`, `shop.catalog.filters.mobileHint`, and the whole `shop.services.*` block (courier / haypost / pickup / mto)

Manual test steps:
1. `npx ng build` — completes with no errors; `shop-home-component` and `shop-catalog-component` lazy chunks are produced.
2. `node dist/clozzet_v2/server/server.mjs` (requires `clozzet-backend` running on :3000 for data; otherwise the pages render with empty sections but no errors)
3. `curl -s http://localhost:4000/hy/shop | grep "shop-hero"` — hero section is present in the SSR HTML.
4. `curl -s http://localhost:4000/hy/shop | grep "shop-by-type"` — category list is present in the SSR HTML (empty when no categories exist yet).
5. `curl -s http://localhost:4000/hy/shop/t-shirts` — catalog page SSR with category title in `<h1 class="catalog-title">`.
6. `curl -s "http://localhost:4000/hy/shop/t-shirts?size=M&sort=price_asc"` — filtered catalog SSR; `aria-pressed="true"` appears on the `M` chip; sort select has `value="price_asc"`.
7. Open `http://localhost:4000/hy/shop` at 390 / 768 / 1440 px — verify grid collapses 4 → 2, hero padding shrinks, services stack to 1 col at 480 px.
8. Click a category row in "shop by type" — navigates to `/hy/shop/<slug>` catalog.
9. On catalog: toggle a size filter — URL query params update; browser back/forward restores the previous filter set and the chip reflects it.
10. On catalog with no matching products: "No products found" empty state shows with a "Clear all" button when filters are active.
11. Open `/hy/shop` → `/en/shop` → `/ru/shop` — hero CTA, "New arrivals", "Shop by type" and the four service titles switch languages.
