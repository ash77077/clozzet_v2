# 10 — SEO, fiscal stub, performance, accessibility, final QA

Read SPEC §8, §10, §11.

1. **SEO:** `GET /sitemap.xml` (served by SSR server or backend through Nginx) listing shop home, categories, products, pages for hy/en/ru with `xhtml:link` alternates and `lastmod`; `robots.txt` (disallow `/shop-admin`, `/crm`, cart, checkout, account, order pages; point to sitemap); `noindex` on cart/checkout/account/order pages; check every shop page has unique title/description, canonical, hreflang (incl. x-default → hy), OG tags. Validate JSON-LD.
2. **Content pages** `/:lang/shop/page/:slug` rendered from markdown (sanitized).
3. **Fiscal stub:** `FiscalReceiptProvider` + `NoopFiscalProvider` wired on `paid` (status `pending`), admin order detail shows receipt status; `docs/shop/EHDM.md` with what's needed to integrate a real e-HDM provider later.
4. **Performance:** Cloudinary `f_auto,q_auto` + `srcset` widths (400/800/1200/1600), LCP preload, font preload of the two above-the-fold files, no layout shift, lazy below-the-fold; check browser bundle for the shop route (no PrimeNG, chart.js, three, fabric, socket.io in shop chunks). Report sizes.
5. **Accessibility:** run axe on home, catalog, product, cart, checkout, account (390 & 1440); fix all serious/critical issues; keyboard-only full purchase flow; visible focus everywhere; `prefers-reduced-motion`.
6. **Hardening:** loading/empty/error states for every shop page and admin page; long names (40+ chars) and long Armenian words don't break layouts; rate limits on public POST endpoints; helmet/CORS ok for SSR origin; 404/500 shop pages.
7. **Final QA:** write `docs/shop/QA-CHECKLIST.md` (manual end-to-end scenarios: guest purchase stock item, made-to-order item, mixed cart, pickup, promo code, payment failure + retry, login with email code, admin creates product → appears on site, order status emails) and run through it with the mock provider; write `docs/shop/DEPLOY-SHOP.md` (env vars list, Nginx additions, PM2, Cloudinary folders, go-live steps with ACBA).

Mark the whole build complete in PROGRESS.md with a final summary of what still needs external input (ACBA credentials/docs, Apple/Google keys, e-HDM, real photos and texts).
