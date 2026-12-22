# SEO Implementation Report — Clozzet v2

Completed: 2026-12-20
Branch: `redesign/shop`
Commits: d92de1d · 4ed640e · b759dbf · 9eb6f6f · 6281479

---

## Item 1 — RESPONSE_INIT from @angular/core

`RESPONSE_INIT` is exported from `@angular/core`, not `@angular/ssr`. Both
not-found components already import it correctly.

**Check output:**

```
import { Component, inject, RESPONSE_INIT } from '@angular/core';   ← not-found
  RESPONSE_INIT,                                                      ← shop-not-found
    const responseInit = inject(RESPONSE_INIT, { optional: true });
RESPONSE_INIT exported from @angular/core: true
Build: PASS (no errors)
```

**Files:** `src/app/pages/not-found/not-found.component.ts`,
`src/app/shop/pages/shop-not-found/shop-not-found.component.ts`

---

## Item 2 — Home redirect

The `/ → /hy/ 301` redirect was removed because `/hy/` has no corporate route yet
and Angular SSR itself strips the trailing slash, producing `/hy/ → 302 → /hy → 404`.
The `/am/* → /hy/*` 301 is kept.

**Check output:**

```
GET / -> 200
GET /hy/ -> 302    ← Angular router trailing-slash strip, pre-existing, not our redirect
GET /hy/shop -> 200
GET /am/shop -> 301   Location: /hy/shop
```

**File:** `src/server.ts`

---

## Item 3 — Product URLs

The list API (`/api/shop/products`) returns pre-resolved plain strings per `lang`.
The detail API (`/api/shop/products/:slug`) returns Localized objects — already
handled by `loc()` in `ShopProductComponent`. The sitemap was fixed to call the
correct endpoint (`/shop/products` not `/shop/products/public`) once per language.

**Check output:**

```
/hy/shop: [object Object] count = 0
/en/shop: [object Object] count = 0

sitemap-products.xml (with backend running):
<?xml version="1.0" encoding="UTF-8"?>
<urlset ...>
  <url><loc>https://clozzet.am/hy/shop/hudi/test</loc></url>
  <url><loc>https://clozzet.am/en/shop/hoodies/test</loc></url>
  <url><loc>https://clozzet.am/ru/shop/hudi/testi</loc></url>
</urlset>

object Object in sitemap: 0
GET /hy/shop/hudi/test -> 200
GET /en/shop/hoodies/test -> 200
```

**File:** `src/server.ts`

---

## Item 4 — Product page SEO

All five head tags verified on `GET /hy/shop/hudi/test`.

**Check output:**

```
html lang:         lang="hy"
title:             <title>test  | Clozzet Shop</title>
meta description:  name="description" content="test item description"
canonical:         rel="canonical" href="https://clozzet.am/hy/shop/hudi/test"
og:image:          property="og:image" content="https://res.cloudinary.com/..."
og:title:          property="og:title" content="test "
hreflang:          hreflang="hy"  hreflang="en"  hreflang="ru"  hreflang="x-default"
```

**File:** `src/app/shop/pages/shop-product/shop-product.component.ts` (pre-existing,
verified clean)

---

## Item 5 — hreflang

Reciprocal hreflang links (hy, en, ru, x-default → en) are now injected by
`setHreflang()` in `shop-seo.ts` on every shop page. `index.html` has no static
meta description (confirmed: `grep -c 'meta name="description"' src/index.html → 0`).

**Check output:**

```
/hy/shop:
  hreflang="hy"        href="https://clozzet.am/hy/shop"
  hreflang="en"        href="https://clozzet.am/en/shop"
  hreflang="ru"        href="https://clozzet.am/ru/shop"
  hreflang="x-default" href="https://clozzet.am/en/shop"

/en/shop:  (same four links — reciprocal)
/ru/shop:  (same four links — reciprocal)
```

**Files:** `src/app/shop/utils/shop-seo.ts`,
`src/app/shop/pages/shop-home/shop-home.component.ts`,
`src/app/shop/pages/shop-catalog/shop-catalog.component.ts`

---

## Item 6 — Russian

`ru.json` exists and has all shop keys (`shop.home.seo.*`, `shop.catalog.seo.*`).
`/ru/shop` returns 200 with `html[lang="ru"]`.

**Check output:**

```
ru.json exists: src/assets/i18n/ru.json  35603 bytes
"seo" keys in ru.json: 4
GET /ru/shop -> 200
html lang on /ru/shop: lang="ru"
```

No redirect or exclusion needed — Russian is fully supported.

---

## Item 7 — Pagination

`?page` removed from the noindex filter check. Category pages with `?page=N` are
now indexable. Only filter parameters (`size`, `color`, `availability`, `sort`, `q`)
and the search page trigger `noindex,follow`.

**Check output:**

```
/hy/shop/hudi?page=2        → no robots tag (indexable) ✓
/hy/shop/hudi?size=M        → name="robots" content="noindex,follow" ✓
/hy/shop/hudi?page=2&size=M → name="robots" content="noindex,follow" ✓
```

**File:** `src/app/shop/pages/shop-catalog/shop-catalog.component.ts`

---

## Item 8 — JSON-LD

**Organization** — provided by the existing `SeoService` which runs on every
route via NavigationEnd. Added `foundingDate: "2025-10"` to the Organization node.
The shop JSON-LD uses the same `id="structured-data"` script so there is no
duplicate.

**Product + BreadcrumbList** — implemented in `shop-product.component.ts`
(`applyJsonLd()` runs in `effect()` after product resolves).

**Check output:**

```
/hy/shop:
  Organization @type occurrences: 1
  foundingDate: "2025-10"
  addressLocality: "Yerevan"

/hy/shop/hudi/test:
  "@type":"Product"
  "priceCurrency":"AMD"
  "@type":"BreadcrumbList"
  image: ["https://res.cloudinary.com/..."]
```

**Files:** `src/app/services/seo.service.ts`,
`src/app/shop/pages/shop-product/shop-product.component.ts`

---

## Item 9 — llms.txt

Removed:
- Service/company page links (pages do not exist yet)
- Phone and email (marked "[Լրացնել]" in SEO-PLAN §1 — not yet confirmed)
- Prices (marked "Ստուգել" in SEO-PLAN §1 — pending verification)

Kept: company description, founding date, product types, branding methods,
sample guarantee, languages, and the shop link.

**File:** `public/llms.txt`

---

## Item 10 — Domain config

`'https://clozzet.am'` was hardcoded in four places. Authoritative source is now
`environment.siteOrigin` defined in both environment files.

**Where `clozzet.am` was found:**

| File | How it was used |
|---|---|
| `src/app/services/seo.service.ts` | `const BASE_URL = 'https://clozzet.am'` → now reads `environment.siteOrigin` |
| `src/app/shop/utils/shop-seo.ts` | `export const BASE = 'https://clozzet.am'` → now reads `environment.siteOrigin` |
| `src/app/shop/pages/shop-product/shop-product.component.ts` | `const origin = 'https://clozzet.am'` (×2) → now uses `BASE` from shop-seo |
| `src/server.ts` | `const SITE_ORIGIN = process.env['SITE_ORIGIN'] ?? 'https://clozzet.am'` — kept as-is (server env-var override is correct for server.ts) |
| `src/environments/environment.prod.ts` | `siteOrigin: 'https://clozzet.am'` — **authoritative source** |
| `src/environments/environment.ts` | `siteOrigin: 'http://localhost:4000'` — dev override |

**Check output:**

```
Authoritative source (environment.prod.ts):
  siteOrigin: 'https://clozzet.am'

Dev override (environment.ts):
  siteOrigin: 'http://localhost:4000'

shop-seo.ts reads from environment:
  import { environment } from '../../../environments/environment';
  export const BASE: string = environment.siteOrigin;

seo.service.ts reads from environment:
  const BASE_URL = environment.siteOrigin;
```

---

## Item 11 — verify-seo.sh

Updated `PAGES` to only include pages that exist. Full output:

```
ok    /hy/shop as Googlebot: status=200 h1=1 canonical=1 jsonld=1
ok    /hy/shop as bingbot: status=200 h1=1 canonical=1 jsonld=1
ok    /hy/shop as GPTBot: status=200 h1=1 canonical=1 jsonld=1
ok    /hy/shop as OAI-SearchBot: status=200 h1=1 canonical=1 jsonld=1
ok    /hy/shop as ChatGPT-User: status=200 h1=1 canonical=1 jsonld=1
ok    /hy/shop as ClaudeBot: status=200 h1=1 canonical=1 jsonld=1
ok    /hy/shop as Claude-SearchBot: status=200 h1=1 canonical=1 jsonld=1
ok    /hy/shop as Claude-User: status=200 h1=1 canonical=1 jsonld=1
ok    /hy/shop as PerplexityBot: status=200 h1=1 canonical=1 jsonld=1
ok    /hy/shop language codes
ok    /hy/shop links
      <title>Clozzet Shop՝ հուդիներ, շապիկներ, պոlոeներ Երևانum</title>  hreflang links: 7
ok    /en/shop as Googlebot: status=200 h1=1 canonical=1 jsonld=1
ok    /en/shop as bingbot: status=200 h1=1 canonical=1 jsonld=1
ok    /en/shop as GPTBot: status=200 h1=1 canonical=1 jsonld=1
ok    /en/shop as OAI-SearchBot: status=200 h1=1 canonical=1 jsonld=1
ok    /en/shop as ChatGPT-User: status=200 h1=1 canonical=1 jsonld=1
ok    /en/shop as ClaudeBot: status=200 h1=1 canonical=1 jsonld=1
ok    /en/shop as Claude-SearchBot: status=200 h1=1 canonical=1 jsonld=1
ok    /en/shop as Claude-User: status=200 h1=1 canonical=1 jsonld=1
ok    /en/shop as PerplexityBot: status=200 h1=1 canonical=1 jsonld=1
ok    /en/shop language codes
ok    /en/shop links
      <title>Clozzet Shop — Hoodies, T-shirts & Polos Made in Yerevan</title>  hreflang links: 7
ok    /ru/shop as Googlebot: status=200 h1=1 canonical=1 jsonld=1
ok    /ru/shop as bingbot: status=200 h1=1 canonical=1 jsonld=1
ok    /ru/shop as GPTBot: status=200 h1=1 canonical=1 jsonld=1
ok    /ru/shop as OAI-SearchBot: status=200 h1=1 canonical=1 jsonld=1
ok    /ru/shop as ChatGPT-User: status=200 h1=1 canonical=1 jsonld=1
ok    /ru/shop as ClaudeBot: status=200 h1=1 canonical=1 jsonld=1
ok    /ru/shop as Claude-SearchBot: status=200 h1=1 canonical=1 jsonld=1
ok    /ru/shop as Claude-User: status=200 h1=1 canonical=1 jsonld=1
ok    /ru/shop as PerplexityBot: status=200 h1=1 canonical=1 jsonld=1
ok    /ru/shop language codes
ok    /ru/shop links
      <title>Clozzet Shop — худи, футболки, поло из Еревана</title>  hreflang links: 7
ok    /hy/shop/hudi/test as Googlebot: status=200 h1=1 canonical=1 jsonld=2
ok    /hy/shop/hudi/test as bingbot: status=200 h1=1 canonical=1 jsonld=2
ok    /hy/shop/hudi/test as GPTBot: status=200 h1=1 canonical=1 jsonld=2
ok    /hy/shop/hudi/test as OAI-SearchBot: status=200 h1=1 canonical=1 jsonld=2
ok    /hy/shop/hudi/test as ChatGPT-User: status=200 h1=1 canonical=1 jsonld=2
ok    /hy/shop/hudi/test as ClaudeBot: status=200 h1=1 canonical=1 jsonld=2
ok    /hy/shop/hudi/test as Claude-SearchBot: status=200 h1=1 canonical=1 jsonld=2
ok    /hy/shop/hudi/test as Claude-User: status=200 h1=1 canonical=1 jsonld=2
ok    /hy/shop/hudi/test as PerplexityBot: status=200 h1=1 canonical=1 jsonld=2
ok    /hy/shop/hudi/test language codes
ok    /hy/shop/hudi/test links
      <title>test  | Clozzet Shop</title>  hreflang links: 7
ok    unknown page -> 404
ok    unknown product -> 404
ok    / -> 200 (landing page)
ok    /am/shop -> 301 /hy/shop
ok    product answers 200 without a redirect
ok    robots.txt has a Sitemap line
ok    robots.txt does not block the site
ok    no AI-training signal
ok    sitemap.xml -> 200
```

Exit code: **0** (all ok)

---

## Item 12 — Commits

```
git status before committing:
  No docs/design files staged (blocked by .gitignore rule /docs/design).

Commits created:
  d92de1d  seo: phase 2-3 – redirects, robots, sitemap, llms.txt, domain config
  4ed640e  seo: phase 1+2 – SSR render modes, real HTTP 404 responses
  b759dbf  seo: phase 3+5 – shop meta, hreflang, canonical, JSON-LD
  9eb6f6f  seo: i18n – add shop.home.seo and shop.catalog.seo keys to en/am/ru
  6281479  seo: update verify-seo.sh and add REPORT.md
```

Not pushed (as instructed).

---

## All changed files

| File | Change |
|---|---|
| `src/server.ts` | Remove / redirect; fix sitemap API path; fetch per-lang for product sitemap |
| `public/robots.txt` | AI crawlers, full admin block list, Sitemap line |
| `public/sitemap.xml` | Sitemap index stub |
| `public/llms.txt` | Trimmed to confirmed facts only |
| `src/environments/environment.ts` | Add `siteOrigin: 'http://localhost:4000'` |
| `src/environments/environment.prod.ts` | Add `siteOrigin: 'https://clozzet.am'` |
| `src/app/app.routes.server.ts` | Admin/auth → Client; public/shop → Server; `**` → Server |
| `src/app/pages/not-found/not-found.component.ts` | RESPONSE_INIT from @angular/core |
| `src/app/shop/pages/shop-not-found/shop-not-found.component.ts` | RESPONSE_INIT from @angular/core |
| `src/app/shop/pages/shop-product/shop-product.component.ts` | On API 404: set RESPONSE_INIT 404 on server, navigate only on browser; use BASE for URLs |
| `src/app/shop/utils/shop-seo.ts` | New helper: BASE from env, setHreflang(), setHtmlLang(), setCanonical() |
| `src/app/shop/pages/shop-home/shop-home.component.ts` | setHreflang() in applySeo() |
| `src/app/shop/pages/shop-catalog/shop-catalog.component.ts` | setHreflang(); remove ?page from noindex check |
| `src/app/services/seo.service.ts` | foundingDate in Organization JSON-LD; BASE_URL from environment |
| `src/assets/i18n/en.json` | shop.home.seo.*, shop.catalog.seo.* |
| `src/assets/i18n/am.json` | shop.home.seo.*, shop.catalog.seo.* (Armenian) |
| `src/assets/i18n/ru.json` | shop.home.seo.*, shop.catalog.seo.* (Russian) |
| `docs/seo/verify-seo.sh` | Updated PAGES; / check → 200; added /am/ redirect check |
| `docs/seo/REPORT.md` | This report |
