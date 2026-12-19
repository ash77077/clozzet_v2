Clozzet Shop (/hy/shop, /en/shop, /ru/shop) — UI audit fix, single final pass

You are working in the clozzet_v2 Angular 20 project (SSR hybrid, ngx-translate, shop under /:lang/shop). A live browser audit of the shop on the dev server (backend on localhost:3000) found the problems below. Fix ALL of them. Do not touch the CRM, HR or the B2B public site (/, /about, /contact), and do not change the backend unless an item explicitly says so.

Working rules
Read the shop layout, header, footer, home, category, product, cart, checkout, account, search, not-found components, the shop routes, am.json / en.json / ru.json and the CMS-page component before editing. Find root causes.
Reuse the existing design tokens (cream background, terracotta accent, near-black text). Do not introduce new colors or fonts beyond what the shop design canvas defines.
After each group: run ng build, check the affected pages in a real browser at 390, 768, 1024 and 1440 px in HY, EN and RU, and make one commit per group.
Test data in the database (product "test", hero banner "test" with a beach stock photo, a T-shirt photo inside the "Hoodies" category) is NOT a code bug. Do not hard-code around it. List it in your final report under "Content to fix in admin".
Final report: table with every item, status (Fixed / Not reproducible / Needs decision) and changed files.
Group 1 — Broken routes and dead links (highest priority)
Footer info pages all return the shop 404. /hy/shop/page/delivery, /page/size-guide, /page/about, /page/contact, /page/privacy (same in EN/RU) all redirect to /hy/shop/not-found, while the footer links to them. Find out why (missing CMS page records, wrong slug mapping, or a route/guard problem). Fix the route and make sure the pages render real content. If the content must come from the admin, add a seed or migration for these 5 pages in HY/EN/RU with sensible default text, and an empty state that is not a 404.
Header and home link /hy/shop/about is also a 404 (the "Մեր մասին" button on the home story block). There are two different "about" targets (/shop/about and /shop/page/about). Keep one, redirect the other.
"Տեսնել կատալոգ" / "Browse catalog" hero button links to /hy/shop/svitch (first category). A catalog landing (all products) should exist; /hy/shop is the home, not the catalog. Add an "all products" route or point the button to it, and make "Խանութ" in the top switcher and breadcrumbs go to the right place.
"Նորույթներ" nav label is broken in HY. It renders as Նoruytnere: an Armenian letter plus a Latin transliteration. Find the translation key or the code that produces it and use proper Armenian. The EN/RU labels ("New arrivals", "Новинки") are fine.
Footer headings and payment line are Armenian written in Latin letters (KHANUYT, ENTRIRUTYUN, IRAVAKAN, Anvtang vecharumner). Replace with proper Armenian (Խանութ, Ընկերություն, Իրավական, Անվտանգ վճարումներ). Search all three language files for other Latin-transliterated Armenian strings and fix them all (also form labels, checkout, account, errors, emails sent to customers).
Group 2 — Home page
Hero shows the banner title "test" and a bright stock photo with no overlay. Make sure the hero has a gradient overlay so text always meets AA contrast whatever image the admin uploads, set a fixed aspect ratio, use priority on the image (LCP), srcset, and a graceful fallback when no banner exists (the previous fallback was an empty gradient with duplicated heading and subtitle text).
"Shop by type" list is fine structurally, but give each row a hover state, a visible focus ring, and make the whole row the click target.
"New arrivals" grid — one card sits alone on the left with a huge empty area. Use a responsive grid (2 columns on mobile, 3–4 on desktop) and an empty state when there are none. Show a "sold out / made to order" badge consistently on cards.
Story block (terracotta) has all its content on the left and the right half is empty. Add the image slot (or a 2-column layout) and make the "Learn more" button style consistent.
Copy inconsistency (needs owner decision, do not invent). EN story text says every item is made to order, while HY says items are made to order only when the size or color is out of stock. List it in the report.
Delivery strip: the courier price shows 2,000 ֏ here, but checkout shows courier "Free" when the cart is above 15,000 ֏. Make the strip say "Free from 15,000 ֏" so the two do not look contradictory.
Group 3 — Category and product pages
Category page: the product card grid, filter sidebar and sort. Check that the active filters show as removable chips, the "1 ապրանք" counter pluralizes in all languages, the filter sidebar collapses into a drawer on mobile, and the "Նոր" sort dropdown is labeled.
Product page, right column has its own inner scrollbar (a second scroll area inside the page) at 1440×~800. Remove the nested scroll; use position: sticky on the column only when it fits the viewport height.
Add-to-cart button looks disabled (pale beige on beige, low contrast) even when a size is available. Make enabled and disabled states clearly different, preselect the size when only one exists, show an inline message like "Select a size" when required, and give feedback after adding (mini-cart or toast, and a focus move).
Color swatches have no accessible names and no tooltip; the selected one is shown only by a ring. Add aria-label, aria-pressed and a text label.
Gallery: with one image the thumbnail strip is still shown. Hide it for a single image, add zoom or a lightbox for multiple images, and set width/height to avoid layout shift.
Accordion (Description / Care / Delivery): the open item shows × and the closed ones +. Use a consistent +/− and add aria-expanded.
Stock notice "Մնացել է ընդամենը 5" uses a green box that does not match the palette. Use the shop's tokens.
Language switch on the product page must keep the same product (slug can differ per language).
Group 4 — Cart and checkout
Totals flash 0. On first paint of /hy/shop/checkout the summary shows Գումար 0 ֏, Ընդհանուր 0 ֏ and a ՎՃԱՐԵԼ 0 ֏ button; a moment later it shows 25,000 ֏. Do not render totals or an enabled pay button until the cart is loaded (skeleton or disabled state). This is also an SSR/hydration mismatch candidate; check it.
Cart summary text says "Shipping is calculated at checkout" but the free-shipping threshold (15,000 ֏) is known. Show "Free delivery in Yerevan" progress.
Checkout form: labels are tiny and light grey on cream. Raise label size and contrast to AA, add inline validation with aria-describedby, input modes (tel, email), autocomplete attributes, and a masked phone field with the +374 prefix.
Google / Apple sign-in buttons look disabled (grey, no icons). Either make them real buttons with brand icons or hide them until the feature is ready.
Payment block shows only a selected "Bank card" row, with no explanation of redirect to the bank. Add the ACBA/Visa/Mastercard note and a "You will be redirected" line.
Pay button must show a loading state, prevent double submit, and be disabled while required fields are invalid.
Refresh on checkout must keep the cart (previous audit saw it bounce to the cart page). Confirm and fix if it still happens.
Group 5 — Header, footer, search, mobile
Mobile (390px) horizontal overflow. The page scroll width is 416px at a 390px viewport: the newsletter form (input + "Բաժանորդագրվել" button) is wider than the screen and the button label is cut off. Stack the form on small screens, and verify no horizontal scroll on every shop page at 320 and 390 px.
Footer is a 4-column layout whose right two columns are almost empty (one link each). Rebuild it as a clear grid, add Contact/phone/email/Instagram, and make the giant "Clozzet" wordmark decorative (aria-hidden, lower contrast, cropped) so it does not push the footer height up on mobile.
Search: /hy/shop/search?q=… works. Check the empty state, a no-results state with suggestions, the title (the tab title was hoodie  with a trailing space), and that the header search opens an input with focus and Esc to close.
Header: language switch links (HAY / ENG / РУС) all look like plain text. Mark the active one clearly, add lang/hreflang, and make the Shop/Corporate toggle (pills) keyboard-accessible with a visible focus state.
Cart badge 1 is tiny and overlaps the icon; increase size, give an aria-label with the count.
404 inside the shop is fine in structure, but it should keep the main nav, and its tab title should be translated per language.
Group 6 — Accessibility and quality gates
One <h1> per page, correct heading order, visible focus rings on every interactive element, skip-to-content link, alt on every image (product images use product name + color).
Armenian text must render with the shop's intended Armenian font in all weights; verify that no fallback system font is used.
Run Lighthouse on /hy/shop, a category page, a product page and the cart. Targets: Accessibility ≥ 95, no console errors, CLS < 0.1.
Console cleanliness: no hydration warnings, no failed requests to /api/shop/*.
Group 7 — Network requests (measured in Chrome, backend on localhost:3000)

Verified OK, do not change: filter clicks (size, color, sort) fire exactly one request each with the full filter set; a deep link such as /hy/shop/hudi?size=4XL&color=color1 and /hy/shop/search?q=test fire ONE products request that already contains all filters (no unfiltered request first); client-side navigation (home → category → product → language switch) has no duplicate requests. 37. Leftover B2B request on every shop page. On every hard load of any /:lang/shop/* page the browser calls GET /api/products (the old B2B product list used by the corporate Navbar; console shows [Navbar] Products API unavailable — showing static link when it fails). The shop does not use it. Make the corporate Navbar's products request lazy (only when the corporate layout is active and the menu is opened) or remove it, and make sure the shop shell does not instantiate the corporate Navbar logic at all. 38. Duplicate categories request on hard load. GET /api/shop/categories?lang=… is fired twice on category, search and checkout/product loads, and twice on the home page too (header menu and home category list / footer each fetch it). Put the request in one shared service with shareReplay(1) (or a signal/resource) keyed by language, so every consumer reuses the same result, and cache it for the session. 39. No hydration reuse. On a hard load the same data that SSR already fetched is fetched again in the browser. Check that provideClientHydration(withHttpTransferCacheOptions(...)) is active and that the shop's HttpClient calls go through it (same URL, same params, no per-request cache-busting headers). Target: zero data requests in the browser on first paint, except user-specific ones (cart, account). 40. /api/shop/settings/public is refetched on every product page navigation. Load it once in an app initializer or a root service and reuse it. 41. Burst of 503s seen once. On the first hard load of the home page the browser received 503 for 7 requests (banners x2, categories x2, new products, settings), followed by a full second set of requests that returned 200. It did not reproduce in the next three reloads, so it may have been the backend restarting. Check whether the frontend has a retry interceptor that doubles requests; if it does, limit it to GET, max 1–2 retries with backoff, and show a visible error/retry state instead of an empty page when all retries fail. Also confirm the backend does not return 503 under normal load (rate limiter, cold start, DB connection). 42. Colour filter uses opaque ids in the URL (?color=color1). Prefer a readable value (slug or hex name) so shared links stay stable when variants change.

Definition of done
Hard load of any shop page makes at most one request per distinct endpoint, and none to /api/products.
Every link in the header and the footer opens a real page in HY, EN and RU.
No Latin-transliterated Armenian anywhere in the shop UI.
No horizontal scroll at 320, 390, 768, 1024, 1440 px.
No nested scrollbars, no flash of zero totals.
ng build passes without new warnings.
Final report table of all 42 items plus the "Needs decision" and "Content to fix in admin" lists.
