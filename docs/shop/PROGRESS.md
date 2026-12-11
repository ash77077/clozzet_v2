# Shop build — PROGRESS

Statuses: TODO · IN PROGRESS · DONE · BLOCKED: <reason>

| # | Prompt | Status | Started | Finished |
|---|---|---|---|---|
| 00 | SSR hardening + hybrid rendering (separate prompt, feat/ssr) | DONE | 2026-12-11 10:27 | 2026-12-11 07:15 |
| 01 | Foundations: shop layout, design tokens, fonts, i18n (ru), routing | IN PROGRESS | 2026-12-11 07:16 | |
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

(Claude Code writes summaries, changed files, test steps, questions and blockers here.)
