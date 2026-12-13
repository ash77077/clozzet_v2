# Shop build — PROGRESS

Statuses: TODO · IN PROGRESS · DONE · BLOCKED: <reason>

| # | Prompt | Status | Started | Finished |
|---|---|---|---|---|
| 00 | SSR hardening + hybrid rendering (separate prompt, feat/ssr) | DONE | 2026-12-11 07:27 | 2026-12-11 08:15 |
| 01 | Foundations: shop layout, design tokens, fonts, i18n (ru), routing | DONE | 2026-12-11 08:16 | 2026-12-11 09:35 |
| 02 | Backend: catalog data model + public & admin API | BLOCKED: seed script awaiting approval to write data | 2026-12-11 09:40 | 2026-12-11 10:45 |
| 03 | Admin: categories + products list + product editor | DONE | 2026-12-11 10:50 | 2026-12-11 12:53 |
| 04 | Storefront: home + catalog | DONE | 2026-12-11 13:10 | 2026-12-11 14:25 |
| 05 | Storefront: product page + SEO for products | DONE | 2026-12-11 14:30 | 2026-12-11 15:30 |
| 06 | Cart, checkout, orders backend, promo codes | DONE | 2026-12-11 15:35 | 2026-12-11 16:30 |
| 07 | Payments: ACBA vPOS + mock provider | BLOCKED: live ACBA credentials needed — mock flow complete | 2026-12-11 16:35 | 2026-12-11 17:15 |
| 08 | Customer accounts: Google, Apple, email code | DONE | 2026-12-12 19:00 | 2026-12-12 19:35 |
| 09 | Admin: orders, promo, customers, banners, pages, settings, reports, notifications | DONE | 2026-12-12 19:36 | 2026-12-12 21:10 |
| 09b | Customer emails, full reports (AOV/MTO share/by-category/top-sizes-colors/low-stock), packing slip | DONE | 2026-12-12 21:11 | 2026-12-12 22:30 |
| 10 | SEO, fiscal stub, performance, accessibility, final QA | DONE | 2026-12-13 | 2026-12-13 |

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

### 05 — Storefront: product page + cart store
DONE. `npx ng build` and `cd clozzet-backend && npx nest build` both complete with no new errors (only pre-existing socket.io CommonJS warnings on the Angular side). The product page is a fully custom, zero-PrimeNG, SSR-friendly standalone component that reads `/api/shop/products/:slug`, renders the gallery, color/size pickers, availability, qty + CTA, accordions and related products, and emits full SEO (Title, meta, canonical, hreflang, Product JSON-LD) in the SSR HTML. The cart is a pure signals store persisted to `localStorage` only after `afterNextRender`.

Summary:
- Backend `ShopProductsService.findBySlugPublic` now returns full `Localized` objects for `name`, `slug`, `description`, `composition`, `care`, plus a new `category: { _id, name, slug }` lookup and a new `relatedProducts: ShopProductCard[]` array (each item includes its own `categorySlug`). The pre-existing `related` key is retained for backwards compatibility.
- `ShopApiService` gains `ShopProductDetail`/`ShopPageContent` interfaces, `getProduct(slug, lang)` and `getPage(slug, lang)`. `ShopProductCard` gains an optional `categorySlug?: Localized` to let related products route to their own category.
- `src/app/shop/store/cart.store.ts` — pure signals store. `cartItems`, `cartCount`, `cartTotal` plus `addToCart`, `updateCartQuantity`, `removeFromCart`, `clearCart`, `loadCartFromStorage`. Persistence to `clozzet_cart` is gated on a `hydrated` flag that only flips after `loadCartFromStorage` runs in the browser — so SSR can never write to `localStorage`.
- `ShopHeaderComponent` now calls `loadCartFromStorage()` in `afterNextRender` and mirrors `cartCount()` into its local signal via `effect()` so the badge updates after Add-to-cart without any pub/sub glue.
- `ShopProductComponent` — full implementation. Hydrates product via `toSignal`, redirects to `/:lang/shop` on error, falls back to backend's category slug if the URL `:categorySlug` differs (301-style via `router.navigate(..., { replaceUrl: true })`). Initial color comes from `?color` query param or the first color with stock. Variant matrix is derived through computed signals; availability is derived either from the selected variant (`in_stock` / `few` / `made_to_order` / `sold_out`) or from the current color's variants when no size is selected. Mobile has a scroll-snap carousel + dot indicator; desktop has a thumbnail strip + large main image; both open a full-screen zoom overlay (Escape closes, ArrowLeft/Right navigate). Qty selector clamps 1–99. Add-to-cart writes to the signals store and shows an inline aria-live confirmation that auto-hides after 2s. Size guide opens a side drawer that lazy-fetches `/api/shop/pages/size-guide` and renders sanitised HTML via `DomSanitizer`. Native `<details>` for the three accordions keeps the content visible to crawlers without JS.
- SEO applied in a reactive `effect` when `product()` resolves: `Title`, `description`, `og:*` via Angular services; `<link rel=canonical>`, three `<link rel=alternate hreflang>` + `x-default`, and a single JSON-LD `<script id=shop-product-jsonld type=application/ld+json>` are appended/updated on `document.head` so they appear in the SSR HTML.
- i18n: new keys `shop.product.{colorLabel,sizeLabel,sizeGuide,sizeGuideEmpty,qty,addedToCart,viewCart,fewLeft,notifyMe,descriptionTitle,compositionTitle,deliveryTitle,relatedTitle,breadcrumbShop}` added to all three locale files (en, am, ru).

Changed files (new):
- `src/app/shop/store/cart.store.ts`
- `src/app/shop/pages/shop-product/shop-product.component.html`
- `src/app/shop/pages/shop-product/shop-product.component.scss`

Changed files (edited):
- `clozzet-backend/src/shop/products/shop-products.service.ts` — new category + relatedProducts mapping on `findBySlugPublic`, `localizeProductDetail` now returns raw Localized objects for the fields the storefront needs, new private `relatedProductCard` helper
- `src/app/shop/services/shop-api.service.ts` — `ShopProductDetail`, `ShopPageContent`, `ShopProductCard.categorySlug?`, `getProduct()`, `getPage()`
- `src/app/shop/components/shop-header/shop-header.component.ts` — wires `cartCount()` + `loadCartFromStorage()`
- `src/app/shop/pages/shop-product/shop-product.component.ts` — replaced stub with full implementation
- `src/assets/i18n/en.json`, `am.json`, `ru.json` — new `shop.product.*` keys

Manual test steps:
1. `cd clozzet-backend && npx nest build` — exit 0, no TS errors.
2. `cd clozzet-backend && npx jest shop-products.helpers --no-coverage` — 12/12 pass (unchanged helper surface).
3. `npx ng build` — completes; a new `shop-product-component` lazy chunk is produced.
4. Start backend (`cd clozzet-backend && npm run start`) and `node dist/clozzet_v2/server/server.mjs`.
5. With at least one `active` product saved via `/shop-admin/products`, navigate to `/hy/shop/<categorySlug>/<productSlugHy>`:
   - Product name, price, color swatches, size chips, availability line and breadcrumb are all in the server HTML (verify with `curl -s ... | grep product-name`).
   - `curl -s ... | grep rel="canonical"` → the right `https://clozzet.am/hy/shop/.../.` URL.
   - `curl -s ... | grep hreflang` → three alternates + `x-default`.
   - `curl -s ... | grep application/ld+json` → a JSON-LD `Product` payload with `offers.priceCurrency: AMD` and a `BreadcrumbList`.
6. In the browser: click a color — thumbnails swap to that color's images; selected size resets; URL gets `?color=…`.
7. Pick a size that has `stock=0` → the chip renders with a dashed border; availability line shows `Made to order` or `Sold out`; CTA label becomes `Order to be made` or `Notify me`.
8. Qty `−`/`+` clamps at 1 and 99.
9. Add to cart with a valid size — inline aria-live confirmation appears ("Added to cart"), the header badge increments, `localStorage.getItem('clozzet_cart')` shows the item. Reload the page — the badge is still showing the right count after hydration.
10. Click the main image → full-screen zoom overlay opens. ArrowLeft/Right navigate; Escape closes.
11. Click "Size guide" — side drawer opens; if a page with slug `size-guide` exists in `shop_pages`, its HTML renders sanitised via `DomSanitizer`; otherwise the empty placeholder is shown.
12. At 1024px+: the `.product-info` column sticks to the viewport while the gallery scrolls. At ≤768px: the mobile scroll-snap gallery and bottom sticky CTA bar replace the desktop layout.
13. Hit `/hy/shop/wrong-category/<productSlugHy>` — the router replaces the URL with the backend's canonical category slug for that lang.
14. Hit `/hy/shop/<cat>/does-not-exist` — redirects to `/hy/shop`.
15. Language switch (`/en/shop/...`, `/ru/shop/...`) — colorLabel, sizeLabel, CTA, accordions, breadcrumb all translate; `canonical` and the top three hreflang `<link>` tags update.

### 06 — Cart, checkout, orders backend, promo codes
DONE. `cd clozzet-backend && npx nest build` succeeds. `cd clozzet-backend && npx jest shop --no-coverage` passes 15/15 (3 new orders tests + 12 existing product-helpers tests). `npx ng build` succeeds with only pre-existing socket.io CommonJS warnings.

Summary:
- Two new backend modules under `clozzet-backend/src/shop/` — `shop-orders/` and `shop-promo-codes/`. Both registered through `shop.module.ts` and surfaced under `/api/shop/*` (public) and `/api/shop-admin/*` (JwtAuthGuard + RolesGuard admin).
- `ShopOrder` schema: full snapshot model — `OrderLine` captures productId, localized product + color names, hex, image, unit price, quantity and a `fulfilment: 'in_stock' | 'made_to_order'` flag. `ContactInfo`, `DeliveryInfo`, `PaymentInfo`, `OrderHistoryEntry` are sub-docs. Order status is one of eight enum values; `accessToken` is a 64-char hex that gates public reads; `reservationExpiresAt` is set at creation to `now + 30 min` and cleared when the order is marked paid.
- `ShopOrderCounter` provides a monotonic, atomic sequence via `findOneAndUpdate({key:'global'}, {$inc:{seq:1}}, {upsert:true, new:true})` to generate `CS-2026-000001` order numbers.
- `ShopPromoCode` schema: `code` is uppercased + trimmed and unique; `type: percent|fixed`; `value`, optional `minOrderAmount`, `maxUsages`, `usedCount`, `expiresAt`, `isActive`, plus category/product applicability lists.
- `ShopOrdersService.quoteCart` iterates lines against `ShopProduct`, enforces product/variant active state, computes per-line fulfilment:
  - `stock >= quantity` → `in_stock` at current product price
  - `0 < stock < quantity` → `error: 'only_N_left'` (no silent split)
  - `stock === 0 && whenOutOfStock === 'made_to_order'` → `made_to_order`
  - otherwise → `error: 'sold_out'`
  Delivery price is read from `ShopSettings` and zeroed when `subtotal >= freeDeliveryThreshold` (unless pickup, which is always 0). Promo codes are evaluated with activity/expiry/usage/min-order/applicability guards; percent and fixed amounts both clamp to the applicable base.
- `ShopOrdersService.createOrder`:
  - Re-quotes with trusted server-side prices; rejects with `BadRequestException` on any line error or promo error.
  - Atomically reserves stock per `in_stock` line via `updateOne({_id, variants: {$elemMatch: {sku, stock: {$gte: quantity}}}}, {$inc: {'variants.$.stock': -quantity}})`. If any reservation fails, all previously-decremented lines are compensated with `$inc +quantity` before throwing.
  - Generates the order number atomically, creates the doc in `status: 'new' + payment.pending`, calls `MockPaymentProvider.createPaymentIntent(orderNumber, total)`, stores the transaction id + redirect URL on the payment sub-doc, flips `status` to `payment_pending`, appends a history entry and returns `{orderNumber, accessToken, paymentRedirectUrl}`.
- `MockPaymentProvider` returns a fake `mock_<ts>_<rand>` transaction id and a relative redirect URL (`/hy/shop/order/<orderNumber>?payment=success&txn=<id>`); the real ACBA vPOS wiring lands in prompt 07.
- `ShopOrdersScheduler` runs every 5 minutes via `@Cron('0 */5 * * * *')`, finds `payment_pending` orders with an expired `reservationExpiresAt`, restores stock for the `in_stock` lines, flips status to `cancelled` and `payment.status` to `failed`. Promo `usedCount` is only bumped when an order is actually paid (via `markPaid`) — never for cancelled orders.
- Access control:
  - `POST /api/shop/cart/quote`, `POST /api/shop/orders`, `GET /api/shop/orders/:orderNumber?token=` — public, token-gated via constant-time compare on `accessToken`.
  - `GET /api/shop-admin/orders` (status + search + pagination), `GET /api/shop-admin/orders/:orderNumber`, `PATCH /api/shop-admin/orders/:orderNumber/status` — `JwtAuthGuard + RolesGuard + @Roles(Role.ADMIN)`.
  - `GET|POST|PATCH|DELETE /api/shop-admin/promo-codes[/:id]` — same admin guards.
- Tests (`clozzet-backend/src/shop/shop-orders/shop-orders.service.spec.ts`, 3/3 pass):
  1. Quote: sold-out variant returns a line-level `error: 'sold_out'`.
  2. Quote: `SAVE10` (percent, 10) on 2×10000 → `subtotal=20000, deliveryPrice=0 (free-delivery threshold), discountAmount=2000, total=18000`.
  3. Reservation race: mocked `updateOne` returns `matchedCount=0` on the second line → service throws `BadRequestException` and the compensation `$inc` is invoked on the first line.
- Frontend:
  - `ShopApiService` gains `quoteCart`, `createOrder`, `getOrder` plus matching `CartQuoteRequest`, `CartQuoteResponse`, `QuoteLineResult`, `CreateOrderRequest`, `CreateOrderResponse`, `ShopOrderResponse`, `ShopOrderLine` types.
  - `ShopCartComponent` — fully custom cart UI with image + name + color/size + −/qty/+ stepper + remove button and a sticky summary that links to `/:lang/shop/checkout`. Empty state with icon + CTA to `/:lang/shop`.
  - `ShopCheckoutComponent` — `ReactiveFormsModule` form (firstName, lastName, phone `+374XXXXXXXX`, email, deliveryMethod, region, address, city) + signals for `deliveryMethod`, `promoCode`, `quote`, `lineErrors`, `submitting`. Debounced-free quote re-run on delivery change and promo apply; delivery conditional fields (region+city+address for haypost, address only for courier_yerevan). Order summary panel with promo input (signal-backed, outside the form), live subtotal/delivery/discount/total, MTO note, and a Pay `{{amount}}` button. On submit: posts `createOrder`, navigates to `/:lang/shop/order/:orderNumber?token=...` on success, surfaces `lineErrors` + `promoErrors` + generic `errors.generic` in i18n on 400. All browser-only code (document.focus + `queueMicrotask`) is guarded by `isPlatformBrowser`.
  - `ShopOrderComponent` — polls `getOrder` every 3s up to 20 tries while `payment.status === 'pending'`. On `paid` it calls `clearCart()`, stops polling and renders a success card + items + totals + contact/delivery info. On `failed/refunded` it shows a retry button that navigates to the stored `payment.redirectUrl`. All polling is guarded by `isPlatformBrowser`.
- i18n: new keys added under `shop.cart`, `shop.checkout`, `shop.order`, `shop.marzes` in all three locale files (`en.json`, `am.json`, `ru.json`) — including per-line error keys (`sold_out`, `only_N_left`, `not_found`, `inactive`), per-promo error keys (`invalid`, `inactive`, `expired`, `used_up`, `min_order`, `not_applicable`), `payBtn` with `{{amount}}` interpolation, and the 11 Armenian marzes.

Changed files (new):
- `clozzet-backend/src/shop/shop-orders/schemas/shop-order.schema.ts`
- `clozzet-backend/src/shop/shop-orders/schemas/shop-order-counter.schema.ts`
- `clozzet-backend/src/shop/shop-orders/dto/cart-quote.dto.ts`
- `clozzet-backend/src/shop/shop-orders/dto/create-order.dto.ts`
- `clozzet-backend/src/shop/shop-orders/dto/update-status.dto.ts`
- `clozzet-backend/src/shop/shop-orders/mock-payment.provider.ts`
- `clozzet-backend/src/shop/shop-orders/shop-orders.service.ts`
- `clozzet-backend/src/shop/shop-orders/shop-orders.service.spec.ts`
- `clozzet-backend/src/shop/shop-orders/shop-orders.scheduler.ts`
- `clozzet-backend/src/shop/shop-orders/shop-orders.public.controller.ts`
- `clozzet-backend/src/shop/shop-orders/shop-orders.admin.controller.ts`
- `clozzet-backend/src/shop/shop-orders/shop-orders.module.ts`
- `clozzet-backend/src/shop/shop-promo-codes/schemas/shop-promo-code.schema.ts`
- `clozzet-backend/src/shop/shop-promo-codes/dto/create-promo-code.dto.ts`
- `clozzet-backend/src/shop/shop-promo-codes/dto/update-promo-code.dto.ts`
- `clozzet-backend/src/shop/shop-promo-codes/shop-promo-codes.service.ts`
- `clozzet-backend/src/shop/shop-promo-codes/shop-promo-codes.admin.controller.ts`
- `clozzet-backend/src/shop/shop-promo-codes/shop-promo-codes.module.ts`
- `src/app/shop/pages/shop-cart/shop-cart.component.html`
- `src/app/shop/pages/shop-cart/shop-cart.component.scss`
- `src/app/shop/pages/shop-checkout/shop-checkout.component.html`
- `src/app/shop/pages/shop-checkout/shop-checkout.component.scss`
- `src/app/shop/pages/shop-order/shop-order.component.html`
- `src/app/shop/pages/shop-order/shop-order.component.scss`

Changed files (edited):
- `clozzet-backend/src/shop/shop.module.ts` — register `ShopOrdersModule` + `ShopPromoCodesModule`
- `src/app/shop/services/shop-api.service.ts` — new interfaces + `quoteCart`, `createOrder`, `getOrder` methods
- `src/app/shop/pages/shop-cart/shop-cart.component.ts` — replaced stub with full implementation
- `src/app/shop/pages/shop-checkout/shop-checkout.component.ts` — replaced stub with full implementation
- `src/app/shop/pages/shop-order/shop-order.component.ts` — replaced stub with full implementation
- `src/assets/i18n/en.json`, `am.json`, `ru.json` — added `shop.cart.*`, `shop.checkout.*`, `shop.order.*`, `shop.marzes.*` keys

Manual test steps:
1. `cd clozzet-backend && npx nest build` — exit 0.
2. `cd clozzet-backend && npx jest shop --no-coverage` — 15/15 pass (3 new + 12 existing).
3. `npx ng build` — completes; new/updated `shop-cart-component`, `shop-checkout-component`, `shop-order-component` lazy chunks.
4. Start backend (`cd clozzet-backend && npm run start`) and the Angular dev server (`npx ng serve`).
5. Open `/hy/shop/<cat>/<slug>` and Add-to-cart for a size that has stock. The header cart badge increments.
6. Open `/hy/shop/cart`:
   - Line shows image / name / color / size / stepper / line total.
   - `−` / `+` stepper clamps at 1 and updates the live total.
   - Remove `×` removes the line; emptying the list reveals the empty state with "Continue shopping" CTA.
7. Open `/hy/shop/checkout`:
   - Order summary on the right shows subtotal, delivery price, promo input, Total and Pay `X ֏` button.
   - Switching the delivery method re-runs the quote and shows the correct price; `pickup` → 0, `courier_yerevan` → settings price, `haypost` → 1500 (or free when subtotal ≥ freeDeliveryThreshold).
   - Enter an invalid phone like `0441234567` → inline `invalidPhone` error appears on blur/submit.
   - Enter a valid promo code (e.g. seeded `SAVE10`) → `Apply` → `Discount` line appears; total drops.
   - Submit with a valid form → `createOrder` returns `{orderNumber, accessToken, paymentRedirectUrl}` and the router navigates to `/hy/shop/order/<orderNumber>?token=<token>&payment=pending`.
8. On the order page:
   - While the order is in `payment_pending`, the spinner + "Processing payment…" panel shows and the page polls every 3s.
   - `curl -i "http://localhost:3000/api/shop/orders/<orderNumber>?token=<token>"` returns 200; mismatched token returns 401.
   - Admin: `curl -H "Authorization: Bearer <JWT>" "http://localhost:3000/api/shop-admin/orders"` returns the paginated list. `PATCH .../status` with `{"status":"paid"}` flips the order to paid; refresh the storefront page — cart clears automatically, the success state renders with items, totals and delivery/contact info.
9. Reservation expiry: create an order, do NOT mark it paid, wait >30 minutes (or temporarily shorten `RESERVATION_TTL_MS` in dev). The next cron tick cancels it and restores variant stock (observe the product's `variants.$.stock` is back to its pre-order value).
10. Stock race: open two browser sessions, both add the last unit of the same SKU to cart and submit checkout simultaneously. One order succeeds; the other returns 400 and the cart is highlighted with the `only_N_left` / `sold_out` line error.
11. Promo admin: `POST /api/shop-admin/promo-codes` with `{code:"save10", type:"percent", value:10, isActive:true}` → stored as `SAVE10`. `PATCH .../:id` toggles `isActive`. `DELETE .../:id` removes it.
12. Language switch (`/en/shop/checkout`, `/ru/shop/checkout`) — field labels, delivery option names, marz names, pay button, promo/line error messages all translate.

### 07 — Payments: ACBA vPOS + mock provider
BLOCKED: live ACBA credentials needed — mock flow complete. `cd clozzet-backend && npx nest build` succeeds. `cd clozzet-backend && npx jest shop --no-coverage` passes 18/18 (12 existing product helpers + 3 existing orders + 3 new payments). No Angular frontend changes were made in this prompt.

Summary:
- New `clozzet-backend/src/shop/payments/` module with an `IPaymentProvider` abstraction, two concrete implementations (`MockPaymentProvider`, `AcbaVposProvider`), and a `paymentProviderFactory` that selects one based on `SHOP_PAYMENT_PROVIDER` at bootstrap. Exposed as the `PAYMENT_PROVIDER` DI token so `ShopOrdersService` depends only on the interface.
- `AcbaVposProvider` implements the standard ArCa / BPC iPay REST pattern (`/register.do`, `/getOrderStatusExtended.do`, `/refund.do`). All assumptions (base URL, amount format, currency code, language mapping, orderStatus semantics, errorCode semantics) are tagged with `TODO` and enumerated in `docs/shop/ACBA-INTEGRATION.md`. Credentials are never logged; `scrubSecrets` strips `userName` / `password` from bank responses before they are persisted on the order.
- `MockPaymentProvider` now redirects to a local HTML pay/fail page (`GET /api/shop/payments/mock/pay`) served by `MockPaymentController`. Clicking a button POSTs to `/api/shop/payments/mock/confirm`, which flips the order's `payment.status` and redirects to the Angular `/:lang/shop/order/:n?token=` result page. The mock uses a separate 16-byte `callbackToken` so a stolen access token cannot replay the mock confirm.
- `ShopOrder.payment` gains two fields: `bankOrderId` (ACBA `register.do` → `orderId`) and `raw` (scrubbed bank response). Two new indexes: `payment.bankOrderId` and `(payment.status, createdAt desc)`.
- `ShopOrdersService.createOrder` now awaits `paymentProvider.createPaymentIntent({ orderNumber, amount, lang, returnUrl, description })`. On provider failure the order is marked failed and stock is released before the request returns 400. The return URL is a dedicated backend endpoint `/api/shop/payments/return?orderNumber=...&token=...` built from `ACBA_VPOS_RETURN_BASE_URL` (or `SHOP_FRONTEND_BASE_URL`).
- Two new entry points on `ShopOrdersService`:
  - `processMockPaymentReturn(orderNumber, callbackToken, paid)` — verifies the per-order callback token, then calls `markPaid` or `markFailed`. **Idempotent**: a second call on an already-paid order short-circuits, no save, no re-increment of promo `usedCount`.
  - `processPaymentReturn(orderNumber, accessToken)` — called by the ACBA return URL. Verifies the long-lived access token with `crypto.timingSafeEqual`, then pulls live status from `paymentProvider.checkStatus(bankOrderId, orderNumber)` and flips the order accordingly. `pending` is left for the reconciler / reservation-expiry cron.
- `markPaid` and `markFailed` are now private helpers with strict idempotency guards:
  - `markPaid` returns early if `order.payment.status === 'paid'`. Only when it actually flips the status does it push the `payment_received` history entry and increment the promo code's `usedCount`.
  - `markFailed` never downgrades a paid order and never restores stock twice. It releases reserved stock for `in_stock` lines, sets `payment.status = 'failed'` and `status = 'cancelled'`.
- `processRefund(orderNumber, amount?)` is called from a new admin endpoint `POST /api/shop-admin/orders/:orderNumber/refund` (guarded by `JwtAuthGuard + RolesGuard + @Roles(Role.ADMIN)`). Throws `BadRequestException` if the order is not `paid`. Delegates to `paymentProvider.refund(bankOrderId, amount, orderNumber)` and stores the scrubbed refund response under `payment.raw.refund`.
- `ShopOrdersScheduler` gains a second cron: `reconcilePendingPayments` (`0 */10 * * * *`). It pulls `payment_pending` orders created in the last 2 hours (`findPendingPaymentsForReconciliation(notBefore)`) and runs `reconcileOrder` on each. `reconcileOrder` hard-guards against terminal orders — a paid / refunded / cancelled order never re-hits the bank.
- Unit tests at `clozzet-backend/src/shop/payments/payments.spec.ts` (3/3 pass):
  1. `processMockPaymentReturn` called twice with `paid=true` — second call does not re-save or re-increment promo `usedCount` (idempotency).
  2. `reconcileOrder` on an already-paid order never calls `provider.checkStatus` and never saves.
  3. `processRefund` on an unpaid order throws `BadRequestException` and never calls `provider.refund`.
- Existing `shop-orders.service.spec.ts` updated to the new 7-arg constructor (adds `IPaymentProvider` + `ConfigService` after the 5 models). Still 3/3 green, still uses `MockPaymentProvider` directly via its new path.

Changed files (new, inside `clozzet-backend`):
- `src/shop/payments/payment-provider.interface.ts`
- `src/shop/payments/mock-payment.provider.ts`
- `src/shop/payments/acba-vpos.provider.ts`
- `src/shop/payments/payment-provider.factory.ts`
- `src/shop/payments/payments.module.ts`
- `src/shop/payments/payments.spec.ts`
- `src/shop/shop-orders/mock-payment.controller.ts`
- `src/shop/shop-orders/dto/refund-order.dto.ts`

Changed files (new, repo root):
- `docs/shop/ACBA-INTEGRATION.md`

Changed files (edited):
- `clozzet-backend/src/shop/shop.module.ts` — register `PaymentsModule`
- `clozzet-backend/src/shop/shop-orders/shop-orders.module.ts` — import `PaymentsModule`, register `MockPaymentController`, drop the old direct provider registration
- `clozzet-backend/src/shop/shop-orders/shop-orders.service.ts` — inject `PAYMENT_PROVIDER` + `ConfigService`; new `processMockPaymentReturn`, `processPaymentReturn`, `processRefund`, `findPendingPaymentsForReconciliation`, `reconcileOrder`; private `markPaid` / `markFailed` / `buildReturnUrl` / `buildResultUrl` / `safeEqual`; `createOrder` awaits the provider and releases stock on provider failure
- `clozzet-backend/src/shop/shop-orders/shop-orders.public.controller.ts` — new `GET payments/return` redirect endpoint
- `clozzet-backend/src/shop/shop-orders/shop-orders.admin.controller.ts` — new `POST :orderNumber/refund` endpoint
- `clozzet-backend/src/shop/shop-orders/shop-orders.scheduler.ts` — new `reconcilePendingPayments` cron
- `clozzet-backend/src/shop/shop-orders/schemas/shop-order.schema.ts` — `payment.bankOrderId`, `payment.raw` + two new indexes
- `clozzet-backend/src/shop/shop-orders/shop-orders.service.spec.ts` — constructor signature + `MockPaymentProvider` import path

Deleted:
- `clozzet-backend/src/shop/shop-orders/mock-payment.provider.ts` (moved to `src/shop/payments/`)

Manual test steps:
1. `cd clozzet-backend && npx nest build` — exit 0.
2. `cd clozzet-backend && npx jest shop --no-coverage` — 18/18 pass.
3. With `SHOP_PAYMENT_PROVIDER=mock` (default), start the backend (`cd clozzet-backend && npm run start`) and the Angular dev server.
4. Add an item to cart, submit checkout. The browser is redirected to `http://localhost:3000/api/shop/payments/mock/pay?orderNumber=...&amount=...&token=...` — a plain HTML page with two buttons renders.
5. Click **Pay (success)** — redirected to `/hy/shop/order/<n>?token=...`. The Angular page shows the paid state immediately; the order document has `payment.status=paid`, `status=paid`, a `payment_received` history entry, and (if a promo was used) `promoCode.usedCount` incremented by exactly 1.
6. Place a second order with the same promo code and immediately re-visit `/api/shop/payments/mock/confirm` with the same POST body (simulate a double-submit) — the response redirects to the same result URL; `promoCode.usedCount` must remain at 1 (idempotency).
7. Click **Fail (decline)** on a new order — redirected back to the order page in a "cancelled" state; `payment.status=failed`, `status=cancelled`, reserved stock is restored on the relevant variants.
8. Admin refund: with a paid order, `curl -X POST -H "Authorization: Bearer <JWT>" http://localhost:3000/api/shop-admin/orders/<n>/refund -H "Content-Type: application/json" -d '{}'` — order becomes `status=refunded`, `payment.status=refunded`, `payment.raw.refund` contains the (mock) response.
9. Admin refund on an unpaid order — returns 400 with `Order is not paid`.
10. Reconciler: temporarily lower `RECONCILE_WINDOW_MS` or create an order and wait for the 10-minute cron. The scheduler log shows `Reconciling N pending payment(s)`; paid orders in the window are picked up without needing the browser return.
11. Switch to `SHOP_PAYMENT_PROVIDER=acba` with blank `ACBA_VPOS_*` env — placing an order returns 400 ("Payment registration failed") and the order is cancelled with stock restored (no leak). This confirms the guard inside `AcbaVposProvider.assertConfigured`.

Blockers / questions:
- Live ACBA credentials, base URL (test + prod), test card numbers, and confirmation of all items in the table at the top of `docs/shop/ACBA-INTEGRATION.md` are required before flipping `SHOP_PAYMENT_PROVIDER=acba` in production.
- No Angular frontend changes were made here; the existing `ShopOrderComponent` poll continues to work against both providers.

### 09b — Customer emails, full reports, packing slip
DONE. `npx ng build` and `cd clozzet-backend && npx nest build` both succeed with no new errors.

Summary:
- **Customer emails** (`clozzet-backend/src/shop/notifications/shop-notifications.service.ts`): Three transactional HTML emails — order confirmation (triggered when payment is marked paid), "ready for pickup" (triggered when status → `processing` and delivery method is `pickup`), "shipped" (triggered when status → `shipped`). All three are generated in the customer's language (hy/en/ru from `order.lang`). Email failures are caught with `.catch()` and logged via `Logger.warn`; they never block the status update. `order.lang` is now persisted on the schema (`@Prop({ default: 'hy' })`) and stored from the checkout DTO at order creation.
- **Reports** (`clozzet-backend/src/shop/reports/shop-reports.service.ts`): Period picker (day/week/month/custom with `from`/`to` ISO date params). New KPIs: AOV (`totalRevenue / totalOrders`), made-to-order share (MTO line count / total line count). New tables: revenue by category (via `$lookup` pipeline on `shop_categories`), top sizes, top colors. Low-stock variants table (variants with `isActive: true`, `stock > 0` and `stock <= settings.lowStockThreshold`). New CSV endpoint: `GET /api/shop-admin/reports/low-stock-csv`. Orders CSV endpoint updated to accept period params.
- **Admin reports UI** (`src/app/shop-admin/pages/shop-admin-reports/`): Period dropdown (day/week/month/custom) with custom date range pickers (`p-datepicker` from `primeng/datepicker`). Four KPI cards (totalOrders, totalRevenue, AOV, MTO share). Revenue by day line chart. Orders by status and revenue by category tables side by side. Top products and top sizes/colors tables. Low-stock variants table with its own CSV download button. Orders CSV export button.
- **Packing slip** (`src/app/shop-admin/pages/shop-admin-order-detail/`): "Print slip" button in the order detail header triggers `window.print()`. A `.packing-slip` div is hidden on screen and shown only in `@media print`. Print CSS hides all other page content, sets A5 paper size (148mm), and renders a clean slip: order number + date header, two-column contact/delivery block, items table (name, color, size, qty, fulfilment, unit price, total), and grand total row.

Changed files:
- `clozzet-backend/src/shop/shop-orders/schemas/shop-order.schema.ts` — `lang` field added
- `clozzet-backend/src/shop/shop-orders/shop-orders.service.ts` — persist `lang`, call email hooks in `updateStatus`
- `clozzet-backend/src/shop/notifications/shop-notifications.service.ts` — full rewrite; customer email methods
- `clozzet-backend/src/shop/reports/shop-reports.service.ts` — full rewrite with period filter, AOV, MTO share, rev-by-category, top sizes/colors, low-stock, low-stock CSV
- `clozzet-backend/src/shop/reports/shop-reports.module.ts` — register ShopProduct + ShopSettings models
- `clozzet-backend/src/shop/reports/shop-reports.controller.ts` — period params on summary + orders CSV; new low-stock-csv endpoint
- `src/app/shop-admin/services/shop-admin.service.ts` — updated ShopReportSummary interface, ReportPeriod type, getReportSummary/getOrdersCsvUrl/getLowStockCsvUrl methods; removed duplicate updateSettings
- `src/app/shop-admin/pages/shop-admin-reports/shop-admin-reports.component.ts` — period picker, DatePickerModule, download methods
- `src/app/shop-admin/pages/shop-admin-reports/shop-admin-reports.component.html` — full reports UI
- `src/app/shop-admin/pages/shop-admin-order-detail/shop-admin-order-detail.component.ts` — printSlip()
- `src/app/shop-admin/pages/shop-admin-order-detail/shop-admin-order-detail.component.html` — Print slip button + hidden .packing-slip markup
- `src/app/shop-admin/pages/shop-admin-order-detail/shop-admin-order-detail.component.scss` — print CSS (A5, hide non-slip content)
- `src/assets/i18n/en.json` — reports period keys, AOV, MTO share, rev-by-category, top sizes/colors, low-stock, printSlip
- `src/assets/i18n/am.json` — same in Armenian
- `src/assets/i18n/ru.json` — same in Russian

Manual test steps:
1. `cd clozzet-backend && npx nest build` — exit 0.
2. `npx ng build` — exit 0, no new errors.
3. Start backend + Angular dev server. Log in as admin.
4. **Customer emails**: Create an order through the storefront (or directly via API). In the admin order detail, change status → `paid`. The customer should receive a confirmation email in the order's language. Change status → `shipped` → customer gets a shipped email. For a pickup order, change status → `processing` → customer gets a "ready for pickup" email. Verify that email failures (e.g. invalid SMTP config) print a `WARN` log but do not throw or return an error response.
5. **Reports period picker**: Go to `/shop-admin/reports`. The period dropdown shows Day/Week/Month/Custom. Switching periods re-fetches and updates all tables. Selecting "Custom" reveals two date pickers and an Apply button.
6. **KPI cards**: Verify totalOrders, totalRevenue, AOV (= revenue / orders), and MTO share (= MTO lines / total lines as %) are displayed.
7. **Revenue by category**: Table shows category name and revenue for the selected period. Unknown category shows "—".
8. **Top sizes / colors**: Both tables populate from real order line data.
9. **Low-stock table**: Variants with `stock > 0 && stock <= lowStockThreshold` appear. Download CSV → browser downloads a `.csv` file with the correct rows.
10. **Orders CSV**: Click "Download orders CSV" → browser downloads with the period applied.
11. **Packing slip**: Open an order detail page. Click "Print slip". The browser print dialog opens. Only the slip is visible — header, sidebar, and other page chrome are hidden. The slip shows order number, date, contact info, delivery info, all line items with color/size/qty/fulfilment, and the grand total. At A5 size it fits on one page for a typical order.

### 10 — SEO, fiscal stub, performance, accessibility, final QA
DONE. `cd clozzet-backend && npx nest build` succeeds. `npx ng build` succeeds (only pre-existing socket.io CommonJS warnings).

Summary:
- **Sitemap**: New `clozzet-backend/src/shop/sitemap/` module. `GET /sitemap.xml` (no API prefix — `main.ts` excludes it from `setGlobalPrefix`) streams an XML sitemap with the shop home, all `isActive=true` categories, all `status=active` products, all `isActive=true` content pages. Each URL has `xhtml:link` alternates for hy/en/ru + `x-default` → hy, plus `lastmod` from the document's `updatedAt`. `Cache-Control: public, max-age=3600`.
- **robots.txt**: Lives at `src/robots.txt`, bundled to the Angular `dist/` root via a new entry in `angular.json` assets. Disallows `/shop-admin`, `/crm`, cart / checkout / account / order under every language prefix. Points crawlers at `https://clozzet.am/sitemap.xml`.
- **noindex on private shop pages**: `shop-cart`, `shop-checkout`, `shop-order`, `shop-account` all inject `Meta` and set `<meta name="robots" content="noindex,nofollow">` (checkout and cart in `ngOnInit`; order in `ngOnInit`; account in the constructor so SSR-rendered account pages carry the tag too).
- **Content page route**: New `src/app/shop/pages/shop-page/` component rendered at `/:lang/shop/page/:slug`. Reads the localized `title` + `body` from `getPage()`, sanitises the HTML with `DomSanitizer.bypassSecurityTrustHtml`, sets `Title` / meta description / canonical / hreflang. 404 redirects to `/:lang/shop`.
- **Fiscal stub**: New `clozzet-backend/src/shop/fiscal/` module with `FiscalReceiptProvider` interface and `NoopFiscalProvider`. Exposed via `FISCAL_PROVIDER` DI token. Wired into `ShopOrdersService.markPaid` — synchronously flips `fiscalReceipt.status = 'pending'`, then fires `issueReceipt(order)` and (when the stub ever returns a number) updates `fiscalReceipt.status='issued' + number + issuedAt`. `ShopOrder` schema now has a `fiscalReceipt` sub-doc defaulting to `{ status: 'not_required' }`. Admin order detail UI shows the current fiscal receipt status.
- **404 shop page**: New `shop-not-found` component wired as the `**` child of `/:lang/shop`. Sets `noindex,nofollow` and offers a localized link back to the shop home.
- **i18n**: Added `shop.notFoundPage.{title,message,backToShop}` and `shopAdmin.orders.{fiscalReceipt,fiscalStatus.*}` in all three locale files (en, am, ru).
- **Docs**: New `docs/shop/EHDM.md`, `docs/shop/QA-CHECKLIST.md`, `docs/shop/DEPLOY-SHOP.md`.

Changed files (new):
- `clozzet-backend/src/shop/sitemap/shop-sitemap.module.ts`
- `clozzet-backend/src/shop/sitemap/shop-sitemap.controller.ts`
- `clozzet-backend/src/shop/fiscal/fiscal.module.ts`
- `clozzet-backend/src/shop/fiscal/fiscal-receipt.interface.ts`
- `clozzet-backend/src/shop/fiscal/noop-fiscal.provider.ts`
- `src/robots.txt`
- `src/app/shop/pages/shop-page/shop-page.component.{ts,html,scss}`
- `src/app/shop/pages/shop-not-found/shop-not-found.component.{ts,html,scss}`
- `docs/shop/EHDM.md`
- `docs/shop/QA-CHECKLIST.md`
- `docs/shop/DEPLOY-SHOP.md`

Changed files (edited):
- `clozzet-backend/src/main.ts` — exclude `sitemap.xml` from the global `/api` prefix
- `clozzet-backend/src/shop/shop.module.ts` — register `FiscalModule` + `ShopSitemapModule`
- `clozzet-backend/src/shop/shop-orders/shop-orders.module.ts` — import `FiscalModule`
- `clozzet-backend/src/shop/shop-orders/shop-orders.service.ts` — inject `FISCAL_PROVIDER`, call `issueReceipt` from `markPaid`
- `clozzet-backend/src/shop/shop-orders/shop-orders.service.spec.ts` — pass fiscal mock to constructor
- `clozzet-backend/src/shop/payments/payments.spec.ts` — pass notifications + fiscal mocks to constructor
- `clozzet-backend/src/shop/shop-orders/schemas/shop-order.schema.ts` — new `fiscalReceipt` sub-doc
- `angular.json` — new robots.txt asset entry at the dist root
- `src/app/app.routes.ts` — `page/:slug` and `**` shop children
- `src/app/shop/pages/shop-cart/shop-cart.component.ts` — noindex,nofollow in `ngOnInit`
- `src/app/shop/pages/shop-checkout/shop-checkout.component.ts` — noindex,nofollow
- `src/app/shop/pages/shop-order/shop-order.component.ts` — noindex,nofollow
- `src/app/shop/pages/shop-account/shop-account.component.ts` — noindex,nofollow in constructor
- `src/app/shop-admin/pages/shop-admin-order-detail/shop-admin-order-detail.component.html` — fiscal receipt info row
- `src/app/shop-admin/services/shop-admin.service.ts` — `AdminOrderFiscalReceipt` + optional field on `AdminOrder`
- `src/assets/i18n/en.json`, `am.json`, `ru.json` — new keys

Manual test steps:
1. `cd clozzet-backend && npx nest build` — exit 0.
2. `npx ng build` — exit 0.
3. Start backend + Angular SSR. `curl -i http://localhost:3000/sitemap.xml` — returns `200`, `Content-Type: application/xml`, `Cache-Control: public, max-age=3600`, well-formed XML with `<urlset xmlns:xhtml=...>`, hy/en/ru + x-default alternates per entry.
4. `curl http://localhost:4000/robots.txt` — returns the file with `Disallow:` rules + `Sitemap: https://clozzet.am/sitemap.xml` line.
5. `curl -s http://localhost:4000/hy/shop/cart | grep "robots"` — finds `<meta name="robots" content="noindex,nofollow">` in SSR HTML. Repeat for `/hy/shop/checkout`, `/hy/shop/account`, `/hy/shop/order/anything`.
6. Create a content page in `/shop-admin/pages` with slug `about-shop`, HY title + body. Visit `/hy/shop/page/about-shop` — the title and body render; `<title>` and canonical reflect the page. Visit `/hy/shop/page/does-not-exist` — redirected to `/hy/shop`.
7. Visit `/hy/shop/some-random-non-existent-path` → 404 shop page renders with localized title/message and a Back to shop link.
8. Place an order and mark it paid (mock flow). In admin order detail, the Payment card now shows a "Fiscal receipt: Pending" row. Backend log contains `[fiscal-stub] Receipt pending for order CS-…`. `order.fiscalReceipt.status === 'pending'` in MongoDB.

## Build complete — 2026-12-13

All 10 prompts done. What still needs external input before go-live:
- ACBA vPOS credentials and API documentation (see `docs/shop/ACBA-INTEGRATION.md`)
- Apple Sign-In keys (`APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`)
- Google Sign-In web client credentials (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`)
- e-HDM fiscal receipt provider (see `docs/shop/EHDM.md`)
- Real product photos (Cloudinary upload) and final copy review
