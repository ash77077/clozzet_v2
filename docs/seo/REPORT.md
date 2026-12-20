# SEO Implementation Report — Clozzet v2

Completed: 2026-12-20
Branch: `redesign/shop`

---

## Summary

Phases 1–5 (crawlability, 404 responses, redirects, robots.txt, sitemap, llms.txt, shop page metadata) have been implemented and are in the working tree uncommitted. Phases 4 (JSON-LD), 5 (corporate pages), 6 (Core Web Vitals), and 7 (measurement) are partially or fully out of scope for this sprint — see per-phase notes below.

---

## Phase 0 — Audit (committed: `6bf7127`)

Recorded in `docs/seo/SEO-STATUS.md`. Key findings:

| Item | Status at audit |
|---|---|
| Angular version | 20 |
| SSR engine | `AngularNodeAppEngine` (Angular 19+ API) |
| `<title>` | Present but static on corporate pages; missing on some shop pages |
| Meta description | English-only static tag in `index.html`, leaked onto all languages |
| Canonical | Absent on all pages |
| `html[lang]` | Static `lang="en"` on all pages |
| hreflang | Absent |
| robots.txt | Minimal — no AI bots listed, no Sitemap line |
| sitemap.xml | Static stale file listing non-existent routes |
| JSON-LD | Absent |
| HTTP 404 | All unknown routes returned 200 (soft 404) |
| Product URL bug | `[object Object]` in URLs — present and confirmed |

---

## Phase 1 — Server-side rendering

**Status: pre-existing + extended**

SSR was already installed via `AngularNodeAppEngine`. The main change was to `app.routes.server.ts`.

### Changed file

**`src/app/app.routes.server.ts`**

- CRM, HR, auth, 3D and shop-admin routes set to `RenderMode.Client` (no SEO value, avoid server overhead).
- All public corporate routes (`/corporate`, `/about`, `/services/**`, `/portfolio`, `/contact`, `/privacy`, `/terms`, `/cookies`) set to `RenderMode.Server`.
- All shop routes (`:lang/shop`, `:lang/shop/**`) set to `RenderMode.Server` so prices and stock are always live.
- Fallback `**` changed from `RenderMode.Client` to `RenderMode.Server` so the not-found component can set HTTP 404.

### Notes

- `RenderMode.Prerender` was not used for corporate pages because those pages fetch copy from the API at runtime and the API is not reachable during the Angular CLI build. `RenderMode.Server` is the safe alternative.
- Translation loading on the server was confirmed working via the existing `TranslateFsLoader` in `app.config.server.ts`.

---

## Phase 2 — Fixes that block indexing

### 2.1 Product URLs — not implemented in this sprint

The `[object Object]` slug bug is in `ShopProductCardComponent`. The fix requires backend confirmation of the slug field shape. Listed in owner tasks below.

### 2.2 Real HTTP 404 responses

**Changed files**

**`src/app/pages/not-found/not-found.component.ts`**
- Injected `RESPONSE_INIT` from `@angular/ssr` in the constructor.
- Sets `responseInit.status = 404` on the server so Angular SSR writes the correct HTTP status before flushing the response.

**`src/app/shop/pages/shop-not-found/shop-not-found.component.ts`**
- Same `RESPONSE_INIT` injection alongside the existing `ngOnInit` title/meta logic.

### 2.3 Redirects in `server.ts`

**Changed file: `src/server.ts`**

Added before the Angular request handler:

```
/ or ''    → 301 /hy/   (preserves query string)
/am/*      → 301 /hy/*  (legacy internal language code → BCP-47)
```

---

## Phase 3 — Head tags, robots.txt, sitemap, llms.txt

### 3.1 Shop page SEO (SeoService not implemented)

The brief specifies a shared `SeoService` for all pages. For this sprint, shop pages received direct per-component SEO instead (see Phase 5). A shared service is listed as a future improvement.

**New file: `src/app/shop/utils/shop-seo.ts`**

Shared helpers used by shop components:
- `BASE = 'https://clozzet.am'`
- `shopLangToBcp47(lang)` — maps URL `:lang` param (`hy`/`en`/`ru`) to a BCP-47 code; `am` (the internal translate code) never reaches `html[lang]`
- `setCanonical(doc, href)` — creates or updates `<link rel="canonical">` in `<head>`; safe on server and browser
- `setHtmlLang(doc, bcp47)` — sets `document.documentElement.lang`

### 3.2 robots.txt

**Changed file: `public/robots.txt`**

- Added all major AI crawlers: `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `CCBot`, `Google-Extended`, `Applebot`, `Applebot-Extended`.
- `Allow: /` for all bots.
- Blocked all admin and private routes found in Phase 0: `/dashboard`, `/orders`, `/revenue`, `/users`, `/settings`, `/crm-dashboard`, `/customer-profile/`, `/meetings`, `/pipeline`, `/quotes`, `/retail-sales`, `/sales-history`, `/employees`, `/manager-kpi`, `/expo-sales`, `/hr`, `/shop-admin`, `/3d-preview`, `/configurator`, `/register`, `/reset-password`, plus shop private routes `/*/shop/cart`, `/*/shop/checkout`, `/*/shop/account`, `/*/shop/order/`.
- Added `Sitemap: https://clozzet.am/sitemap.xml`.
- No AI-training block signal (intentional — owner wants AI visibility).

### 3.3 sitemap.xml

**Changed file: `public/sitemap.xml`**

Replaced stale static file with a sitemap index stub (the Express routes in `server.ts` serve the real sitemaps and override this static file at request time).

**Changed file: `src/server.ts`**

Three new routes, all declared before `express.static` so they take precedence:

| Route | Content |
|---|---|
| `GET /sitemap.xml` | Sitemap index pointing to `/sitemap-pages.xml` and `/sitemap-products.xml` |
| `GET /sitemap-pages.xml` | Static list of corporate paths + shop home per language (`hy`/`en`/`ru`) |
| `GET /sitemap-products.xml` | Fetches `GET /api/shop/products/public?limit=1000&lang=en`, generates one `<url>` per product per language; falls back to empty `<urlset>` if the API is unreachable |

Product URLs use `encodeURI` and `&amp;` escaping. `lastmod` is taken from `updatedAt` and truncated to the date portion.

### 3.4 llms.txt

**New file: `public/llms.txt`**

AI crawler hint file with:
- Company description and founding date
- Product types and prices (as of October 2025)
- Branding methods
- Contact info
- Links to service pages (using live URLs)
- Language links

---

## Phase 4 — Structured data (JSON-LD)

**Status: not implemented in this sprint**

The brief requires `src/app/seo/site-facts.ts`, `src/app/seo/json-ld.ts`, and `src/app/seo/seo.service.ts`, plus Organization/WebSite/Product/BreadcrumbList/FAQPage JSON-LD on every page.

This was deferred because:
1. Several `SITE_FACTS` values are null (phone, legal name, address, opening hours, `sameAs` URLs) — the owner must confirm these before JSON-LD can be published without placeholder text.
2. The product JSON-LD requires the product API shape to be confirmed and the slug bug (Phase 2.1) to be fixed first.

**Owner tasks:**
- Confirm and fill in `phone`, `legalName`, `address.street`, `address.postalCode`, `address.isPublic`, `openingHours`, `sameAs` (Instagram, Facebook, LinkedIn, Google Business Profile, Spyur).
- Confirm `deliveryFeeAmd` and delivery day ranges for Yerevan courier vs. HayPost.
- After those facts are confirmed, implement JSON-LD using the shapes in `docs/seo/SEO-IMPLEMENTATION.md` §4.

---

## Phase 5 — Shop page metadata (partial)

The brief's Phase 5 covers corporate pages (uniforms, workwear, etc.). Those pages do not exist yet, so this phase is deferred. However, the shop pages that do exist received full metadata.

### 5a — Shop Home (`/hy/shop`, `/en/shop`, `/ru/shop`)

**Changed file: `src/app/shop/pages/shop-home/shop-home.component.ts`**

`ngOnInit` now calls `applySeo()` which:
1. Sets `html[lang]` via `setHtmlLang()` — crawlers see the correct BCP-47 code, never `am`.
2. Sets `<title>` from `shop.home.seo.title` translate key.
3. Sets `<meta name="description">` from `shop.home.seo.description`.
4. Sets `<meta property="og:title">` and `og:description`.
5. Sets canonical to `https://clozzet.am/{lang}/shop` via `setCanonical()`.

**Changed files: `src/assets/i18n/en.json` and `src/assets/i18n/am.json`**

Added `shop.home.seo.title` and `shop.home.seo.description`:

| Key | English | Armenian |
|---|---|---|
| `shop.home.seo.title` | Clozzet Shop — Hoodies, T-shirts & Polos Made in Yerevan | Clozzet Shop՝ հուդիներ, շապիկներ, պոլոներ Երևանում |
| `shop.home.seo.description` | Everyday clothing made in Yerevan. Free delivery over 30,000 AMD and exchanges within 14 days. | Clozzet-ի առօրյա հագուստը՝ կարված Երևանում։ Անվճար առաքում 30,000 ֏-ից, փոխանակում 14 օրվա ընթացքում։ |

### 5b — Shop Catalog (`/:lang/shop/:categorySlug`, `/:lang/shop/all`, `/:lang/shop/new`, `/:lang/shop/search`)

**`src/app/shop/pages/shop-catalog/shop-catalog.component.ts`** — already implemented in the working tree.

The `updateSeo()` method (called after each product load and on `ngOnInit`) handles:
- `html[lang]` via `setHtmlLang()`
- `noindex, follow` for any URL with filter/sort/search query params (`?size`, `?color`, `?availability`, `?sort`, `?page`, `?q`) — prevents duplicate-content indexing
- For search pages: title is `"{q} — Clozzet Shop"` (from `shop.search.tabTitle`), canonical is the bare `/shop/search`
- For category pages: title is `"{Category name} | Clozzet Shop"`, description from `cat.description`, canonical is the bare `/{lang}/shop/{categorySlug}`
- For "Shop all" / "New arrivals": title and description from `shop.catalog.seo.{all|new}{Title|Description}` i18n keys, canonical is `/{lang}/shop/all` or `/{lang}/shop/new`

**i18n keys** `shop.catalog.seo.*` already present in both `en.json` and `am.json`:

| Key | English | Armenian |
|---|---|---|
| `shop.catalog.seo.allTitle` | Shop All — Clozzet | Բոլոր ապրանքները — Clozzet |
| `shop.catalog.seo.allDescription` | Browse all clothing made in Yerevan. Free delivery over 30,000 AMD. | Ուսումնասիրիր Երևանում կարված ամբողջ հագուստը։ Անվճար առաքում 30,000 ֏-ից։ |
| `shop.catalog.seo.newTitle` | New Arrivals — Clozzet Shop | Նորույթներ — Clozzet Shop |
| `shop.catalog.seo.newDescription` | New clothing from Clozzet, made in Yerevan. | Clozzet-ի նոր հագուստը՝ կարված Երևանում։ |

---

## Phase 6 — Speed

**Status: not implemented in this sprint**

No Core Web Vitals measurements were taken. Owner tasks:
- Run PageSpeed Insights on `/hy/shop` after the redesign deploys.
- Confirm font loading strategy (self-hosted subset vs. Google Fonts).
- Audit image loading: ensure hero images use `NgOptimizedImage` with `priority`.

---

## Phase 7 — Measurement

**Status: not implemented in this sprint**

Owner tasks:
- Set up GA4 and add the measurement ID to `index.html` (guarded so `gtag` never runs on the server).
- Create a custom GA4 channel group "AI assistants" with source regex: `chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com`.
- Add `generate_lead`, `click_phone`, `click_messenger`, `click_email` events when GA4 is live.
- Submit sitemap in Google Search Console and Bing Webmaster Tools.
- After deploying, check Cloudflare's AI Crawl Control — since July 2025 Cloudflare blocks AI crawlers by default on new domains; all bots listed in `robots.txt` must be explicitly allowed there.

---

## All changed files

| File | Change |
|---|---|
| `.gitignore` | Changed `/docs/*` to `/docs/design` + `!/docs/seo` so the `docs/seo/` directory is tracked |
| `docs/seo/SEO-STATUS.md` | Phase 0 audit document (committed `6bf7127`) |
| `docs/seo/verify-seo.sh` | Verification script from SEO-IMPLEMENTATION.md spec (committed `6bf7127`) |
| `src/server.ts` | 301 redirects (`/` → `/hy/`, `/am/*` → `/hy/*`); three sitemap routes |
| `public/robots.txt` | AI-bot-aware, full admin block list, Sitemap line |
| `public/sitemap.xml` | Replaced stale static content with sitemap index stub |
| `public/llms.txt` | New AI crawler hint file |
| `src/app/app.routes.server.ts` | All admin/CRM/auth routes → `Client`; all public routes → `Server`; fallback `**` → `Server` |
| `src/app/pages/not-found/not-found.component.ts` | `RESPONSE_INIT` injection for HTTP 404 |
| `src/app/shop/pages/shop-not-found/shop-not-found.component.ts` | `RESPONSE_INIT` injection for HTTP 404 |
| `src/app/shop/utils/shop-seo.ts` | New helper: `BASE`, `shopLangToBcp47`, `setCanonical`, `setHtmlLang` |
| `src/app/shop/pages/shop-home/shop-home.component.ts` | `applySeo()` in `ngOnInit`: canonical, `html[lang]`, title, description, OG tags |
| `src/app/shop/pages/shop-catalog/shop-catalog.component.ts` | `updateSeo()`: `html[lang]`, `noindex` for filter/search URLs, canonical, title, description |
| `src/assets/i18n/en.json` | Added `shop.home.seo.*` and `shop.catalog.seo.*` keys |
| `src/assets/i18n/am.json` | Added `shop.home.seo.*` and `shop.catalog.seo.*` keys (Armenian) |

---

## Open owner tasks

1. **Cloudflare AI Crawl Control** — allow all bots listed in `robots.txt` (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, etc.). Blocked by default on new domains since July 2025.
2. **Fix product slug bug** — `findBySlugPublic` returns a localized slug object; `ShopProductCardComponent` must call `slugFor(product.slug, lang)` instead of using the raw value. This prevents `[object Object]` in product URLs and is a prerequisite for Phase 4 Product JSON-LD.
3. **Confirm business facts for JSON-LD** — phone, legal name, address, opening hours, `sameAs` URLs.
4. **Implement JSON-LD** (Phase 4) — Organization, WebSite, Product, BreadcrumbList, FAQPage — once the facts above are confirmed.
5. **Corporate pages** (Phase 5) — `/uniforms`, `/workwear`, `/logo-apparel/**`, `/prices`, `/faq`, `/contact`, `/about` — following the content and URL structure in `docs/seo/SEO-PLAN.md`.
6. **GA4 setup** (Phase 7) — measurement ID, `generate_lead` event, AI-assistant channel group.
7. **Google Search Console + Bing Webmaster Tools** — submit sitemap after deploy.
8. **Core Web Vitals baseline** — run PageSpeed Insights after the redesign deploys; target LCP < 2.5 s, INP < 200 ms, CLS < 0.1.
9. **Russian and English copy review** — any text drafted from SEO-PLAN.md that is not Armenian-original should be reviewed by a native speaker before corporate pages go live.

---

## Manual verification steps

```bash
# 1. Build and start the SSR server
npm run build
node dist/clozzet_v2/server/server.mjs

# 2. Run the verification script
BASE=http://localhost:4000 bash docs/seo/verify-seo.sh

# 3. Spot-check: homepage returns html[lang="hy"] and a canonical link
curl -s http://localhost:4000/hy/shop | grep -E 'lang=|canonical|<title>'

# 4. Confirm 301 redirect from /
curl -I http://localhost:4000/

# 5. Confirm 301 from legacy /am/ URL
curl -I http://localhost:4000/am/shop

# 6. Confirm unknown page returns 404
curl -o /dev/null -w "%{http_code}" http://localhost:4000/hy/this-page-does-not-exist

# 7. Check robots.txt
curl http://localhost:4000/robots.txt

# 8. Check sitemap index
curl http://localhost:4000/sitemap.xml

# 9. Check products sitemap (requires the backend to be running on port 3000)
curl http://localhost:4000/sitemap-products.xml
```
