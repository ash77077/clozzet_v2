# 04 — Storefront: home + catalog

Read SPEC §3 (Shop home, Catalog), §8. Match the "Home" and "Catalog" artboards closely. No PrimeNG.

1. `ShopApiService` (typed models mirroring SPEC §4 public responses), route resolvers, HTTP transfer cache so SSR data is not refetched in the browser.
2. **Home** (`/:lang/shop`):
   - announcement bar from `shop_banners` placement `announcement`;
   - hero from `home_hero` banner: full-bleed image (LCP, `priority`), headline in display type (two-part headline: second part italic — admin can mark italic part with `*...*` in the text), supporting text, CTA;
   - "shop by type" editorial list: categories from API in large display type with divider lines, hover changes color (pointer devices only), right side small "→";
   - "New arrivals": products with `isNew`, 4 columns desktop / 2 tablet / 2 mobile, link "See all";
   - story block from `home_story` banner on tuf background (image + display headline + text + outline CTA);
   - 4 service points with delivery info from public settings;
   - footer from 01.
3. **Product card** component: 4:5 image (second image on hover, pointer devices only), "New" badge, name, price (compare-at shown struck through), color swatches (max 5 + "+N"), availability line (in stock = ok green, only N left = tuf, made to order = muted).
4. **Catalog** (`/:lang/shop/:categorySlug`):
   - breadcrumb, giant title, intro text;
   - filters (desktop left column / mobile bottom sheet with "Show N products"): sizes (chips), colors (checkbox + swatch), availability (all / in stock / made to order), price range;
   - active filter chips with remove, "clear all"; result count; sort select;
   - filters and sort sync to URL query params (shareable, SSR renders filtered result);
   - pagination via "Load more" that also updates `?page=`;
   - empty state with link to clear filters;
   - skeletons while loading on client navigation (no layout shift).
5. 404 page in shop style for unknown category.
6. SEO: Title/Meta/canonical/hreflang for home and catalog; `Organization` JSON-LD on home, `BreadcrumbList` on catalog.

Verify: SSR HTML contains product names; filters work with back/forward; Lighthouse mobile ≥ 90 performance & accessibility on home and catalog (local); 390/768/1440.
Update PROGRESS.md per RUNBOOK.
