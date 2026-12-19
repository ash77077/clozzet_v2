# 01 — Foundations: shop layout, design tokens, fonts, i18n, routing

Read SPEC §2, §3, §8 first. Look at the design canvas screenshots described in SPEC §3.

1. **Branch:** create `feat/shop` from the current SSR branch.
2. **Fonts:** self-host Noto Serif Display (400, 600, 400 italic), Noto Serif Armenian (400, 600), Inter Tight (400, 500, 600), Noto Sans Armenian (400, 500, 600) with latin, cyrillic, armenian subsets (e.g. `@fontsource/*`). Load them ONLY in the shop layout styles, not globally for the CRM.
3. **Tokens:** create `src/app/shop/styles/tokens.scss` (or .css) with all `--shop-*` variables from SPEC §3, plus type scale, spacing, motion (`--shop-ease-out: cubic-bezier(0.23,1,0.32,1)`), focus ring, selection color. Extend Tailwind theme with `shop-*` colors mapped to the CSS variables so templates can use `bg-shop-bg`, `text-shop-ink`, etc.
4. **i18n:** create `src/assets/i18n/ru.json` (shop keys only for now; it may be partial for the rest of the app — make the translate loader fall back to `en` for missing keys). Add `shop.*` keys to am.json, en.json, ru.json. URL lang `hy` maps to `am.json`.
5. **Routing:** add lazy route `:lang/shop` with a `ShopLayoutComponent` and child routes from SPEC §2 (placeholder pages for now). A lang guard validates `hy|en|ru` (else redirect to `/hy/shop`) and sets translate language + `<html lang>`. In `app.routes.server.ts` set `:lang/shop/**` to `RenderMode.Server`.
6. **Layout:** build `ShopHeaderComponent` and `ShopFooterComponent` exactly like the canvas:
   - announcement bar (text from banner API later — for now translation key),
   - logo wordmark (italic display), Shop/Corporate pill switch (Corporate → existing home `/`), category nav (static for now), lang switcher ՀԱՅ · ENG · РУС (keeps the current path, swaps the prefix), search, account, cart icons with count (count renders after hydration),
   - mobile: hamburger → full-screen drawer with categories, lang, account,
   - footer with newsletter form (UI only), link columns, giant italic "Clozzet" wordmark, payment line.
7. **Base components** in `src/app/shop/ui/`: `shop-button` (primary tuf / dark / outline, `:active` scale .97), `shop-price` (formats `18 900 ֏`), `shop-swatch`, `shop-size-chip`, `shop-image` (4:5, NgOptimizedImage-ready, placeholder bg stone). No PrimeNG in `src/app/shop/`.
8. **Verify:** SSR build, `curl /hy/shop` returns header/footer HTML, switching language works, no hydration warnings, 390/768/1440 widths look right, CRM unchanged.

Update PROGRESS.md per RUNBOOK.
