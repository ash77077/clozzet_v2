# Clozzet Shop — Specification

Source of truth for every prompt in `docs/shop/prompts/`. Read this file fully before starting any prompt.
Project rules in `/CLAUDE.md` always apply (translations, no PowerShell file edits, data-change approval, scoped changes, end-of-task checklist).

---

## 1. What we are building

A B2C online shop inside the existing clozzet_v2 Angular app, for individual customers in Armenia.

- Lives in the same Angular project and the same NestJS backend (`clozzet-backend/`).
- Public part: `/:lang/shop/**`, server-side rendered (RenderMode.Server) for SEO.
- Admin part: new "Shop" section in the CRM, `/shop-admin/**`, AdminGuard, RenderMode.Client, PrimeNG.
- Header of the public site has a switch: **Shop / Corporate** (Corporate = the existing B2B site).
- Completely separate from existing B2B data. Do NOT reuse or modify: `customers`, `products`, `retail-products`, `orders`, `b2b-orders`, `retail-sales`, existing `/login` and `/register` (those are for B2B and staff).

Out of scope for now: role-based access per employee (AdminGuard is enough), Apple Pay / Google Pay, personalization (names/logos on garments), linking shop stock to fabric stock.

## 2. Languages and URLs

- Languages: Armenian (default), English, Russian.
- URL prefix: `hy`, `en`, `ru` → translation files `am.json`, `en.json`, `ru.json` in `src/assets/i18n/` (create `ru.json` for shop keys; never hard-code text).
- All shop translation keys live under a `shop.` namespace.
- Product and category content (names, descriptions, SEO) is stored per language in MongoDB: `{ hy, en, ru }`. Missing translation falls back to `hy`.
- Routes:
  - `/:lang/shop` — shop home
  - `/:lang/shop/:categorySlug` — catalog
  - `/:lang/shop/:categorySlug/:productSlug` — product page
  - `/:lang/shop/cart`, `/:lang/shop/checkout`
  - `/:lang/shop/order/:orderNumber` — order result / status (after payment)
  - `/:lang/shop/account`, `/:lang/shop/account/orders`
  - `/:lang/shop/page/:slug` — content pages (size guide, delivery & returns, about)
- Slugs are per language and unique per language.

## 3. Design — "Tuf" visual system

Approved design canvas: https://claude.ai/artifact/8vEsacSCJHXwtX6umiUNrN (Home, Catalog, Product, Checkout, Admin, Mobile).
Follow it closely. The storefront has its OWN design system and must NOT use PrimeNG components or the CRM theme. Admin uses PrimeNG like the rest of the CRM.

### Tokens (CSS custom properties, prefix `--shop-`, scoped to the shop layout root)
| Token | Value | Use |
|---|---|---|
| `--shop-bg` | `#F2ECE3` | page background (bone) |
| `--shop-surface` | `#FBF8F3` | inputs, selected cards |
| `--shop-surface-2` | `#E9E1D4` | order summary panel |
| `--shop-stone` | `#D8CBB8` | image placeholders, secondary blocks |
| `--shop-line` | `#CDBDA6` | dividers |
| `--shop-ink` | `#1A1714` | text, primary borders, dark buttons |
| `--shop-muted` | `#6B625A` | secondary text (passes 4.5:1 on bg) |
| `--shop-tuf` | `#A44A30` | accent, primary CTA background, sale/low-stock text |
| `--shop-tuf-dark` | `#8E3F28` | CTA hover / pressed |
| `--shop-on-tuf` | `#F7F1E8` | text on tuf |
| `--shop-ok` | `#2F6B3A` | "in stock" |
| `--shop-ok-bg` | `#E3E6D6` | in-stock status box |
| `--shop-mto-bg` | `#EADBCB` | made-to-order status box |

### Typography
- Display: `"Noto Serif Display", "Noto Serif Armenian", serif` — weights 400/600 + italic 400. Used for h1/h2, category list, logo wordmark (italic).
- UI/body: `"Inter Tight", "Noto Sans Armenian", sans-serif` — 400/500/600.
- Self-host fonts (e.g. `@fontsource/*` packages), `font-display: swap`, preload the two display files used above the fold. Subsets: latin, cyrillic, armenian.
- Scale: body 16px / 1.5; small 13–14px; h2 40px; catalog h1 96px; home h1 88px; PDP h1 52px; mobile h1 30px. Letter-spacing on display −0.02em to −0.03em. `text-wrap: balance` on headings. Prices use `font-variant-numeric: tabular-nums`, format `18 900 ֏`.

### Shape, motion, details
- Square corners on storefront buttons, inputs, cards (radius 0). Pills only for the Shop/Corporate switch and count badges.
- Product images 4:5. Swatches round 14–16px (cards) / 44px tap target (PDP).
- Motion: buttons `transform: scale(.97)` on `:active`, 160ms `cubic-bezier(0.23,1,0.32,1)`; hover color transitions 150–200ms; no animation on keyboard actions; respect `prefers-reduced-motion`. Hover effects only inside `@media (hover:hover) and (pointer:fine)`.
- Selection color tuf; focus ring `2px solid var(--shop-tuf)`, offset 2px — never remove focus.
- Touch targets ≥ 44px. Icons: inline stroke SVG (1.5px), never emoji.
- No eyebrow labels above headings, no gradient text, no card-grid-of-icons sections.

### Screens (see canvas for exact layout)
- **Shop home:** top announcement bar → header (logo, Shop/Corporate switch, category nav, lang switch ՀԱՅ·ENG·РУС, search, account, cart count) → full-bleed hero (banner from admin) with large display headline + CTA → "shop by type" editorial category list (large display type, divider lines) → "New arrivals" grid (4 cols desktop) → tuf-colored story block → 4 service points (courier Yerevan, HayPost regions, workshop pickup, made-to-order) → footer with newsletter, links, giant italic "Clozzet" wordmark.
- **Catalog:** breadcrumb, huge category title, short intro; left filters (size chips, color checkboxes with swatch, availability: all / in stock / made to order, price range); active filter chips; sort select; grid of product cards (image 4:5, "New" badge, name, price, availability line).
- **Product:** gallery (1 large + 2 small, per selected color) left; sticky right column: breadcrumb, name, price, color swatches (name shown), size grid (sizes with zero stock drawn with dashed border but still selectable if made-to-order is allowed), availability box (in stock / only N left / made to order in N days), CTA text changes ("Add to cart" vs "Order to be made"), accordion: description, composition & care, delivery & returns. "Complete the look" row.
- **Cart/checkout (one page):** optional sign in (Apple / Google), contact fields, delivery method cards (courier Yerevan, HayPost regions, workshop pickup — address fields hidden for pickup), payment (bank card via ACBA), order summary panel with items, availability per line, promo code, totals, "Pay" button.
- **Mobile:** single column, sticky bottom CTA on PDP, filters in a bottom sheet, menu in a full-screen drawer.
- **Admin:** see §7.

## 4. Data model (MongoDB / Mongoose, all new collections)

`Localized<T> = { hy: T; en?: T; ru?: T }`

### shop_categories
`_id, name: Localized<string>, slug: Localized<string>, description?: Localized<string>, heroImage?: Image, sortOrder: number, isActive: boolean, seo?: { title?: Localized, description?: Localized }, createdAt, updatedAt`
Admin can create, rename, reorder (drag), hide, delete (only if no products).

### shop_products
```
_id, name: Localized, slug: Localized, description: Localized, composition?: Localized, care?: Localized,
categoryId, price: number (AMD, integer), compareAtPrice?: number,
status: 'draft' | 'active' | 'hidden',
isNew: boolean, sortOrder: number, tags: string[],
colors: [{ key: string, name: Localized, hex: string, images: Image[] }],   // images per color, first = primary
sizes: string[],                         // ordered, e.g. ['XS','S','M','L','XL','XXL']
variants: [{ sku: string, colorKey, size, stock: number, whenOutOfStock: 'made_to_order' | 'sold_out', isActive: boolean }],
madeToOrderDays: number,                 // overrides settings default
relatedProductIds: ObjectId[],
seo?: { title?: Localized, description?: Localized },
createdAt, updatedAt
```
`Image = { url, publicId, width, height, alt?: Localized }` (Cloudinary).
Indexes: `slug.hy`, `slug.en`, `slug.ru` unique (sparse), `categoryId+status+sortOrder`, `variants.sku` unique.
Derived (computed in service, not stored): per-variant `availability = stock > 0 ? 'in_stock' : whenOutOfStock`, product `minPrice`, `hasStock`.

### shop_customers
`_id, email (unique, lowercase), phone?, firstName?, lastName?, authProviders: [{ provider: 'google'|'apple'|'email', providerId }], addresses: [{ region, city, street, isDefault }], marketingOptIn: boolean, createdAt, lastLoginAt`

### shop_orders
```
_id, orderNumber (human, e.g. CS-2026-000123, unique), customerId?, guestEmail?,
contact: { firstName, lastName, phone, email },
items: [{ productId, sku, name (hy snapshot), colorName, size, unitPrice, qty, fulfilment: 'stock' | 'made_to_order', madeToOrderDays? }],
delivery: { method: 'courier_yerevan' | 'haypost' | 'pickup', price, address?: { region, city, street }, note? },
promo?: { code, discount },
subtotal, deliveryPrice, discount, total,
payment: { provider: 'acba', status: 'pending'|'paid'|'failed'|'refunded', bankOrderId?, paidAt?, raw?: object },
status: 'new' | 'paid' | 'in_production' | 'ready' | 'shipped' | 'delivered' | 'cancelled',
statusHistory: [{ status, at, by? }],
fiscalReceipt?: { status: 'not_required'|'pending'|'issued'|'failed', number?, issuedAt? },
lang, createdAt, updatedAt
```

### shop_promo_codes
`code (unique, uppercase), type: 'percent'|'fixed', value, minSubtotal?, startsAt?, endsAt?, maxUses?, usedCount, isActive`

### shop_banners
`placement: 'home_hero' | 'home_story' | 'announcement', title: Localized, text?: Localized, ctaLabel?: Localized, ctaUrl?, image?: Image, isActive, sortOrder`

### shop_pages
`slug (one per page, same across langs), title: Localized, body: Localized (markdown), isActive` — size guide, delivery & returns, about.

### shop_settings (single document)
`deliveryPrices: { courier_yerevan, haypost }, freeDeliveryThreshold?, pickupAddress: Localized, defaultMadeToOrderDays, lowStockThreshold (default 2), notifications: { emails: string[], telegramChatIds: string[] }, orderNumberPrefix ('CS')`

## 5. Business rules (enforced in backend)

1. Prices are integers in AMD. Totals are always recalculated on the server from DB prices; client totals are ignored.
2. Stock: on order creation, items with `stock >= qty` are `fulfilment: 'stock'` and stock is **reserved** (decremented atomically with a conditional update `stock >= qty`). If payment fails or is not completed within 30 min, the reservation is released (scheduled job via `@nestjs/schedule`).
3. If stock < qty and variant `whenOutOfStock = 'made_to_order'`, the line becomes made-to-order. If `'sold_out'`, the order is rejected with a clear error for that line.
4. An order with any made-to-order line ships complete when everything is ready (one shipment).
5. Delivery price from settings; free courier/HayPost when `subtotal - discount >= freeDeliveryThreshold`. Pickup is always free; no address required.
6. Promo code: validate active, dates, minSubtotal, maxUses; increment `usedCount` only when order becomes `paid`.
7. Order status flow: new → paid → (in_production) → ready → shipped/delivered (pickup: ready → delivered). Cancel allowed before shipped; cancelling releases reserved stock. Every change appends to `statusHistory`.
8. Payment is confirmed ONLY by server-to-server status check with the bank, never by the browser return URL alone. Status checks are idempotent.
9. New paid order → notification by email and Telegram (existing `telegram` module and mailer) to all recipients in settings. Customer receives an order confirmation email in the order language.
10. Shop customer auth is separate from staff/B2B auth: separate endpoints `/api/shop/auth/*`, separate JWT secret (`SHOP_JWT_SECRET`) and `aud: 'shop'`. A shop token must never pass staff guards and vice versa.

## 6. API (NestJS, new module folder `clozzet-backend/src/shop/` with sub-modules)

Public (no auth, cache-friendly):
- `GET /api/shop/categories?lang=`
- `GET /api/shop/products?lang=&category=&size=&color=&availability=&minPrice=&maxPrice=&sort=&page=`
- `GET /api/shop/products/:slug?lang=`
- `GET /api/shop/banners?placement=`
- `GET /api/shop/pages/:slug`
- `GET /api/shop/settings/public` (delivery prices, threshold, pickup address, default MTO days)
- `POST /api/shop/cart/quote` — body: items + delivery + promo → server-calculated lines, availability, totals
- `POST /api/shop/orders` — creates order, returns `orderNumber` + payment redirect URL
- `GET /api/shop/orders/:orderNumber?token=` — status for the result page (token = signed, per-order)
- `POST /api/shop/payments/acba/return` & `GET /api/shop/payments/acba/return` — bank return URL → verify status server-to-server → redirect to `/:lang/shop/order/:orderNumber`

Customer (shop JWT):
- `POST /api/shop/auth/google`, `POST /api/shop/auth/apple`, `POST /api/shop/auth/email/request-code`, `POST /api/shop/auth/email/verify`
- `GET/PATCH /api/shop/me`, `GET /api/shop/me/orders`

Admin (existing staff JWT + AdminGuard), prefix `/api/shop-admin/`:
- CRUD categories (+ reorder), products (+ duplicate, bulk status, bulk stock update), image upload to Cloudinary (folder `shop/products/<productId>/<colorKey>`), promo codes, banners, pages, settings
- Orders: list with filters (status, date, payment, delivery method, search), detail, change status, add note, cancel
- Customers: list, detail with orders
- Reports: sales by day/week/month, by category, by product, top sizes/colors, AOV, made-to-order share; CSV export

Validation with class-validator DTOs; Swagger tags `shop`, `shop-admin`.

## 7. Admin (CRM) — `/shop-admin/**`

Sidebar group "Shop" in the CRM menu: Products · Categories · Orders (badge with new count) · Promo codes · Customers · Banners & pages · Reports · Settings.

- **Products list:** table with image, name, category, price, status, total stock, variants count; filters; search; bulk actions (status, delete); "New product", "Duplicate".
- **Product editor** (see canvas "Admin"): language tabs HY/EN/RU with "not translated" hint; name, description, composition, care; category, price, compare-at price; status; isNew; colors (add/remove, name per lang, hex); sizes (preset XS–XXL, editable); variant matrix table color × size with SKU (auto-generated, editable), stock, when-out-of-stock (made to order / sold out), active; bulk edit (set stock / mode for selection); made-to-order days; images per color (drag & drop upload, reorder, alt text, 4:5 crop guidance); related products; SEO (slug per lang auto from name, meta title/description). Unsaved-changes guard.
- **Categories:** list with drag reorder, active toggle, edit dialog (names/slugs per lang, image).
- **Orders:** table (number, date, customer, total, payment status, order status, delivery), detail page with items, availability per line, status stepper + history, notes, print packing slip.
- **Promo codes, Banners, Pages, Customers, Settings, Reports** as in §4/§6.

## 8. Frontend architecture

- Folder: `src/app/shop/` (storefront) and `src/app/shop-admin/` (admin). Both lazy-loaded.
- Storefront: standalone components + signals, no PrimeNG, Tailwind allowed but tokens come from `--shop-*` variables; shop styles scoped to the shop layout.
- Data: `ShopApiService` with `HttpClient`; route resolvers for SSR data; HTTP transfer cache so the browser doesn't refetch.
- Cart: signal store, persisted to localStorage in the browser only (`afterNextRender`); server is source of truth via `/cart/quote`.
- Anything reading auth/cart in the header renders after hydration (`@defer` / `afterNextRender`) to avoid hydration mismatch.
- SEO per page: `Title`, `Meta` (description, og:*, twitter), canonical, `hreflang` alternates for hy/en/ru, JSON-LD (`Product` with offers per availability, `BreadcrumbList`, `Organization` on home).
- Images: Cloudinary transformations (`f_auto,q_auto,w_…`) with `srcset`; `NgOptimizedImage`; reserve 4:5 aspect ratio to avoid CLS; LCP image `priority`.
- Accessibility: WCAG AA, keyboard reachable, visible focus, labels for all inputs, `aria-pressed` on swatch/size buttons, live region for "added to cart".

## 9. Payments — ACBA vPOS

- Implement behind an interface `PaymentProvider { createPayment(order), getStatus(bankOrderId), refund?(…) }` with `AcbaVposProvider`.
- ACBA's vPOS is expected to follow the ArCa/BPC "iPay" REST pattern (`register.do` → redirect to bank form → return URL → `getOrderStatusExtended.do`). **Confirm every endpoint, parameter and the amount format against the documentation ACBA provides before going live** — do not guess.
- Credentials via env: `ACBA_VPOS_USERNAME`, `ACBA_VPOS_PASSWORD`, `ACBA_VPOS_BASE_URL` (test vs prod). Never commit them.
- Add a `MockPaymentProvider` (env `SHOP_PAYMENT_PROVIDER=mock`) so the whole flow works locally without the bank.
- Currency AMD (ISO 4217 numeric 051).

## 10. Fiscal receipts (e-HDM)

Not integrated yet. Create `FiscalReceiptProvider` interface + `NoopFiscalProvider`; on `paid` set `fiscalReceipt.status = 'pending'` and show it in admin, so a real provider can be plugged in later without changing order logic.

## 11. Definition of done (every prompt)

- Builds: `ng build` (browser + server) and backend `npm run build` succeed; no new lint/type errors.
- No hydration errors in the browser console on shop pages; `curl` of a shop URL returns rendered HTML.
- Works at 390px, 768px, 1440px.
- All new strings in am.json, en.json, ru.json.
- PROGRESS.md updated (see RUNBOOK).
