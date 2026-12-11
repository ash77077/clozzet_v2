# 05 — Storefront: product page + product SEO

Read SPEC §3 (Product, Mobile), §5 rules 2–3, §8. Match the "Product page" and "Mobile" artboards.

1. Route `/:lang/shop/:categorySlug/:productSlug`, resolver loads product; if the category slug doesn't match the product's category, 301-style redirect to the canonical URL.
2. Selected color and size are reflected in the URL (`?color=tuf&size=M`) so links are shareable; default color = first with stock.
3. Gallery: desktop = 1 large + grid of the rest for the selected color; mobile = swipeable carousel with position indicator (scroll-snap, no heavy library); click opens full-screen zoom viewer (keyboard: arrows, Esc).
4. Right column (sticky on desktop): breadcrumb, h1, price, color swatches (`aria-pressed`, name shown in legend), size grid (dashed border when stock = 0; disabled only if `sold_out`), size guide link (opens `shop_pages` "size-guide" in a side drawer), availability box:
   - in stock → "In stock", if stock ≤ lowStockThreshold → "Only N left";
   - made to order → "We'll make it for you — ready in N working days";
   - sold out → "Sold out", CTA disabled.
   CTA label changes accordingly. Quantity selector. "Added to cart" inline confirmation with link to cart (aria-live).
5. Accordions: description, composition & care, delivery & returns (from settings/pages).
6. "Complete the look": related products (fallback: same category).
7. Mobile: sticky bottom CTA bar with price + button; respects safe-area inset.
8. Cart store (signals) — add/update/remove, persisted to localStorage in browser only; header cart count updates (renders after hydration).
9. SEO: Title/Meta/OG image (primary image), canonical, hreflang, JSON-LD `Product` with `offers` (price AMD, availability InStock / PreOrder for made-to-order / OutOfStock), `BreadcrumbList`.

Verify: SSR HTML has product name, price, JSON-LD; switching color updates gallery without reload; no CLS on image load; 390/768/1440.
Update PROGRESS.md per RUNBOOK.
