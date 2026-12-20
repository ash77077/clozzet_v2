# SEO-STATUS.md — Phase 0 Audit

_Date: 2026-12-19_

---

## Platform

| Item | Status |
|---|---|
| Angular version | **20.3.10** (`@angular/core`, `@angular/ssr` ^20.3.9) |
| SSR engine | **AngularNodeAppEngine** (from `@angular/ssr/node` — the modern engine, not CommonEngine) |
| `server.ts` | Standard Express + `AngularNodeAppEngine.handle()`. No redirects, no robots/sitemap routes yet. |
| `app.config.server.ts` | Provides `provideServerRendering(withRoutes(serverRoutes))`, filesystem translate loader (`TranslateFsLoader`), and an internal API URL override. ✓ |
| `app.routes.server.ts` | Exists. Shop routes → `RenderMode.Server`. All CRM/admin/HR/auth routes → `RenderMode.Client`. Public corporate routes (home, about, services, contact…) → `RenderMode.Server`. Fallback `**` → `RenderMode.Client`. **Missing:** no `:lang/` prefixed corporate routes (the new B2B pages in Phase 5). |
| Hosting / CDN | Production domain is **https://clozzet.am** (no www). CDN/firewall: unknown — owner must check Cloudflare AI Crawl Control after deploy. |

---

## Routes

### Corporate / public (B2B) — SSR, public

| Path | Component | render mode |
|---|---|---|
| `/` | LandingComponent | Server |
| `/corporate` | HomeComponent | Server |
| `/about` | AboutComponent | Server |
| `/services`, `/services/**` | ServicesPageComponent | Server |
| `/portfolio` | PortfolioComponent | Server |
| `/contact` | ContactComponent | Server |
| `/privacy`, `/terms`, `/cookies` | LegalComponent | Server |

### Shop (B2C) — SSR, public

| Path | Component | render mode |
|---|---|---|
| `/:lang/shop` | ShopHomeComponent | Server |
| `/:lang/shop/catalog` | ShopCatalogComponent | Server |
| `/:lang/shop/:categorySlug` | ShopCatalogComponent | Server |
| `/:lang/shop/:categorySlug/:productSlug` | ShopProductComponent | Server |
| `/:lang/shop/page/:slug` | ShopPageComponent | Server |
| `/:lang/shop/search` | ShopCatalogComponent | Server |

### Cart / checkout / account — client-side only

`/:lang/shop/cart`, `/:lang/shop/checkout`, `/:lang/shop/order/:orderNumber`, `/:lang/shop/account`

### Admin / CRM — client-side only

`/dashboard`, `/orders`, `/revenue`, `/crm-dashboard`, `/customer-profile/:id`, `/meetings`, `/pipeline`, `/quotes`, `/quotes/:id`, `/retail-sales`, `/sales-history`, `/employees`, `/manager-kpi`, `/expo-sales`, `/settings`, `/shop-admin/**`, `/hr/**`, `/3d-preview`, `/configurator`

### Auth — client-side only

`/login`, `/register`, `/reset-password`

---

## Languages

| Item | Finding |
|---|---|
| URL prefixes in use | Only `/hy/` for the shop (e.g. `/:lang/shop`). No `/ru/` or `/en/` shop routes yet. Corporate routes have **no language prefix** at all (e.g. `/about`, `/corporate`). |
| i18n library | `@ngx-translate/core` ^17 with `@ngx-translate/http-loader` ^17. Translation files: `src/assets/i18n/en.json`, `src/assets/i18n/am.json`. |
| Language code bug | ⚠️ **Translation files are named `am.json`** (Amharic code). The HTML `<html lang="en">` is hard-coded in `index.html` and never changes per page. Neither `lang="am"` nor `lang="hy"` is currently set dynamically. The `hreflang` in `index.html` only references `en` — never `hy`, `ru`, or `am`. |

---

## Current SEO setup

| Item | Exists | Correct | Notes |
|---|---|---|---|
| `<title>` | ✓ | Partial | Hard-coded English title in `index.html`. Corporate routes set title via `data.seo.title` in `app.routes.ts` (English only). Shop product page sets title dynamically via `Title` service. **Title is never set for shop-home, catalog or category pages.** |
| Meta description | ✓ | ✗ | Hard-coded English description in `index.html`. Never updated for Armenian pages. Shop product page updates it; shop-home and catalog do not. |
| Canonical link | ✓ | ✗ | Hard-coded `<link rel="canonical" href="https://clozzet.am/">` in `index.html`. Never updated per-page or per-language by any component. |
| hreflang links | ✓ | ✗ | `index.html` has `hreflang="en"` and `hreflang="x-default"` pointing to the root only. Never updated dynamically. No `hy` or `ru` hreflang. |
| `<html lang>` | ✓ | ✗ | Hard-coded `lang="en"` in `index.html`. Never changed by components. Armenian shop pages (`/hy/shop`) still show `lang="en"` in source. |
| Open Graph tags | ✓ | Partial | Present in `index.html` with English content. `og:locale` is `en_US`, `og:locale:alternate` is `hy_AM`. Never updated per route or language. |
| robots.txt | ✓ | Partial | Exists at `public/robots.txt`. Blocks admin routes. Has `Sitemap:` line. ⚠️ **Missing: no AI bot entries** (GPTBot, ClaudeBot, OAI-SearchBot, PerplexityBot, etc.). Blocks only under their old path names; shop cart/checkout/account paths not blocked. |
| sitemap.xml | ✓ | ✗ | Static file at `public/sitemap.xml`. **Stale and incorrect:** lists `/products`, `/hy/products` (non-existent routes), `/hy/services` (not a real route). Lists `changefreq` and `priority` (not recommended). Missing shop pages entirely. Not generated dynamically. |
| JSON-LD | ✓ | Partial | Hard-coded in `index.html`. Organization+LocalBusiness+WebPage schema. Contains real phone, email, address, coordinates, opening hours, sameAs. ⚠️ **Never updated per page.** No BreadcrumbList, FAQPage, Product, or Service schema. |
| 404 status | ✗ | ✗ | `NotFoundComponent` does **not** set `response.status = 404`. `ShopNotFoundComponent` does not either (sets `noindex` meta but no HTTP 404). Unknown URLs return **HTTP 200** (soft 404). |

---

## Bugs from the earlier review — confirmed/ruled out

| Bug | Status |
|---|---|
| Product page redirect loop (`[object Object]` URL) | **Fixed.** `shop-product.component.ts` lines 322-335: uses `loc(p.slug, lang)` and `loc(p.category.slug, lang)` before navigating — resolves the localized slug object to a string. Product card (`shop-product-card.component.ts`) uses `loc(p.slug, lang)` and `loc(p.categorySlug, lang)`. Both use string resolution. |
| Product card links built with `firstCategorySlug()` | **Fixed.** Card now uses `linkCategorySlug()` which calls `loc(product.categorySlug, lang())`. |
| Refreshing checkout sends user to cart | **Not confirmed by code review.** Cart/checkout load with `RenderMode.Client`, so SSR does not interfere. Would need a live browser test to confirm. Listed as owner manual test below. |
| Title lost after navigation / Armenian pages show English description | **Confirmed bug.** No `SeoService` exists. Only some components set title via `Title` service. `index.html` meta tags remain unchanged on all shop-home, catalog, and category pages. |
| Unknown URLs return 200 instead of 404 | **Confirmed bug.** Neither `NotFoundComponent` nor `ShopNotFoundComponent` injects `RESPONSE_INIT` or sets an HTTP status. All unknown routes return 200. |
| CRLF line endings | **Fixed (or N/A).** `.gitattributes` already contains `* text=auto eol=lf` with CRLF exceptions only for `.bat`, `.cmd`, `.ps1`. |

---

## What an AI crawler sees today

The SSR server must be running to run this check. Command to run after `npm run build && npm run serve:ssr:clozzet_v2`:

```bash
curl -s -A "GPTBot" http://localhost:4000/hy/shop | head -c 4000
```

Expected problem: `<title>` will be the static English fallback from `index.html`. `<html lang="en">`. No hreflang for `hy`. Meta description will be the English corporate description. The shop-home content (hero banner, product grid) is rendered by SSR because `/:lang/shop` has `RenderMode.Server`, but the head tags are wrong.

_This check was not run during Phase 0 (server not running in this environment). Owner should run it after deploy._

---

## Open issues for the owner

The following facts are `null` in the JSON-LD and site-facts, and must be confirmed before they can appear on the site or in structured data:

| Field | Status |
|---|---|
| Legal name | Unknown — `[«…» ՍՊԸ or Ա/Ձ]` |
| Phone | ✓ Already in `index.html` JSON-LD: `+37444010744` |
| Email | ✓ Already in `index.html` JSON-LD: `sales@clozzet.am` |
| Address | ✓ Already in `index.html` JSON-LD: `Sebastia 3/10, Yerevan` — confirm if public/visible |
| Opening hours | ✓ Already in `index.html` JSON-LD: `Mo-Fr 09:00-18:00` |
| Production domain (with or without www) | `https://clozzet.am` (no www) — confirm |
| MOQ (minimum order quantity) | Unknown |
| Lead time (days from sample approval) | Unknown |
| Delivery fee AMD | Unknown — free threshold is 30,000 ֏ |
| Delivery days (Yerevan vs regions) | Unknown — `1-2` and `2-4` days mentioned in SEO-PLAN but not confirmed |
| Prices as-of date | Unknown |
| Client permissions (Team Telecom Armenia, UWC Dilijan, Holiday Inn, Courtyard by Marriott, ՏՏ ձեռնարկությունների միություն) | Unknown — written permission needed before publishing |
| Branding done in-house vs partner | Unknown — confirm embroidery vs print |
| Social profile URLs | Instagram: `https://www.instagram.com/clozzet.corp/` ✓ (in JSON-LD). Facebook and LinkedIn: in JSON-LD as `clozzet1` and `61576798492197` — confirm. |

**Cloudflare / hosting check (owner, not code):**
Since July 2025, Cloudflare blocks AI crawlers on new domains by default. After deploying, check _Cloudflare → Security → Bots → AI Crawl Control_ and confirm that GPTBot, ClaudeBot, OAI-SearchBot, PerplexityBot are allowed.

**Manual browser test (owner):**
- Refresh `/hy/shop/checkout` with items in the cart — confirm the user stays on checkout.

---

## Phase 0 deliverables

- [x] `docs/seo/SEO-STATUS.md` created (this file)
- [x] `.gitattributes` with `* text=auto eol=lf` already present — no change needed

---

## Next step

Phase 1: SSR fixes — `server.ts` redirects, `robots.txt` AI bot entries, per-route head tags via a new `SeoService`, and real HTTP 404 responses from not-found components.

Prompt: `Do Phases 1-4 from docs/seo/SEO-IMPLEMENTATION.md. After each phase, run docs/seo/verify-seo.sh, fix every FAIL, then commit.`

---

## Phase 5 — Mapping: existing /services pages → SEO-PLAN.md Phase 5 targets

_Date: 2026-12-20_

### Existing corporate pages vs. plan's target pages

The SEO-PLAN.md Phase 5 calls for the following new service pages:
`/uniforms`, `/workwear`, `/logo-apparel`, `/branding`, `/welcome-kits`

The current codebase has **one** services page — `/services` (served by `ServicesPageComponent`) — which renders a generic "Custom Apparel Services" overview using the `ServicesComponent` showcase. It lists all service types together: bulk orders, embroidery, printing, design, private label.

| Plan page | Plan URL | Existing equivalent | Status |
|---|---|---|---|
| Uniforms | `/uniforms` | Partial — `/services` lists uniform manufacturing | No dedicated page. `/services/bulk-orders` exists as a route stub but loads the same `ServicesPageComponent`. |
| Workwear | `/workwear` | Partial — `/services` covers workwear implicitly | No dedicated page. |
| Logo apparel | `/logo-apparel` | Partial — `/services/embroidery`, `/services/printing` are route stubs | No dedicated page. These stubs load `ServicesPageComponent` without specific content. |
| Branding | `/branding` | Same as `/services/embroidery` and `/services/printing` stubs | No dedicated page. |
| Welcome kits | `/welcome-kits` | Not present | No page at all. |

**All five service sub-pages are absent as distinct content.** The existing `/services` page is the closest match — it is a generic services overview, not a targeted page for any single service.

### What is being done in Phase 5 (this session)

Phase 5 as implemented here covers only the items within scope:
- Moving all existing corporate pages (`/`, `/corporate`, `/about`, `/services`, `/portfolio`, `/contact`, `/privacy`, `/terms`, `/cookies`) to language-prefixed URLs (`/hy/`, `/en/`).
- 301 redirects from old unprefixed corporate URLs to their `/hy/` equivalents.
- Restoring `/ → /hy/` redirect.
- Per-page, per-language title, description, H1, canonical, hreflang and `html[lang]`.
- Service and FAQPage JSON-LD on the services page (using existing copy).
- Language switcher on corporate pages updated to `<a href>` to the same page in the other language.
- Sitemap and verify-seo.sh updated for the new URLs.

The new service content pages (`/uniforms`, `/workwear`, `/logo-apparel`, `/branding`, `/welcome-kits`) require new page copy approved by the owner (SEO-PLAN.md §4 has the SEO metadata but the full 600-1,200 word body text has not been written). These are deferred and will be built per the weekly schedule in SEO-PLAN.md §9 (starting week 3, Jan 18 2027).

### Owner TODO: missing copy for new service pages

Before the new service pages can be built and published, the owner must supply or approve:
- Full body text for each service page (600-1,200 words per SEO-PLAN.md §4 structure), or confirm that SEO-PLAN.md copy is sufficient as a starting point.
- MOQ (minimum order quantity) — appears as `[MOQ]` in SEO-PLAN.md §4 intro paragraphs.
- Lead time in working days — appears as `[X]` in SEO-PLAN.md §4.
- Fabric composition and weight per product — appears as `[Գործվածք, խտություն]`.
- Russian translations of the new service page copy (SEO-PLAN.md §4 has hy and en, ru is flagged "needs native review").
- Written permission from clients (Team Telecom Armenia, UWC Dilijan, Holiday Inn, Courtyard by Marriott, ՏՏ ձեռնարկությունների միություն) before their names appear on a published page.

### Note on Russian for corporate pages

The existing `TranslationService` for corporate pages only loads `en.json` and `am.json`. There is no `ru.json` corporate translation file. The shop already has `ru.json` for shop keys.

For Phase 5, the `/ru/` corporate pages are **deferred**: the `/:lang/` router accepts `ru` as a valid parameter (so links and hreflang can reference it), but the `ru` corporate translation content does not exist yet. When a user navigates to `/ru/about`, the page will fall back to English text. The plan's `/ru/` corporate hreflang links will be omitted until the Russian corporate copy exists.

This is flagged as an owner task: provide Russian translations of all corporate page titles, descriptions and body text (SEO-PLAN.md §4 has the hy and en copy).
