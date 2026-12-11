# 02 — Backend: catalog data model + public & admin API

Read SPEC §4, §5, §6. Backend lives in `clozzet-backend/` (NestJS + Mongoose). Follow existing module conventions there.

1. Create `clozzet-backend/src/shop/` with modules: `shop-categories`, `shop-products`, `shop-banners`, `shop-pages`, `shop-settings`, `shop-media`. Register in `app.module.ts`.
2. Mongoose schemas exactly as SPEC §4 for: shop_categories, shop_products, shop_banners, shop_pages, shop_settings (single doc, created with defaults on first read). Add indexes from the spec.
3. Slugs: generate from the localized name (Armenian → Latin transliteration, Russian → Latin), ensure uniqueness per language, allow manual override.
4. SKU auto-generation: `<CAT3>-<PROD4>-<COLOR3>-<SIZE>` uppercase, unique; editable.
5. Public endpoints (SPEC §6) with filtering, sorting (newest, price asc/desc), pagination, only `status=active` products and active categories. Response includes computed availability per variant, `minPrice`, `hasStock`, localized fields resolved for `lang` with fallback to `hy`. Add `Cache-Control: public, max-age=60` on public GETs.
6. Admin endpoints under `/api/shop-admin/` guarded by existing JWT + AdminGuard: full CRUD for categories (+ reorder endpoint), products (+ duplicate, bulk status, bulk stock update), banners, pages, settings.
7. `shop-media`: upload endpoint using the existing Cloudinary setup, folder `shop/products/<productId>/<colorKey>`, returns `Image` objects (url, publicId, width, height); delete removes from Cloudinary. Accept jpg/png/webp up to 15 MB.
8. DTOs with class-validator; Swagger tags `shop`, `shop-admin`.
9. Seed: a script in `clozzet-backend/scripts/seed-shop.ts` that creates the 5 categories (T-shirts, Sweatshirts, Hoodies, Polo, Bags — names in hy/en/ru) and default settings. Follow CLAUDE.md "Data changes": dry-run first, then mark BLOCKED in PROGRESS.md and wait for approval before writing.
10. Unit tests for availability calculation, slug generation, SKU generation.

Verify: backend builds, Swagger shows endpoints, curl examples for public endpoints work against local DB.
Update PROGRESS.md per RUNBOOK.
