# 03 — Admin: categories, products list, product editor

Read SPEC §7 and the "Admin" artboard of the design canvas. Admin uses PrimeNG and the CRM's existing look; follow existing CRM page patterns (layout, tables, dialogs, toasts).

1. Lazy route `/shop-admin/**` (AdminGuard, RenderMode.Client). Add a "Shop" group to the CRM sidebar: Products, Categories, Orders, Promo codes, Customers, Banners & pages, Reports, Settings (later prompts fill the rest; show only built ones).
2. **Categories page:** table with drag-to-reorder (saves via reorder endpoint), active toggle, edit dialog with hy/en/ru tabs (name, slug, description, SEO), image upload, delete (disabled when products exist, with tooltip).
3. **Products list:** table (thumbnail, name, category, price, status tag, total stock, variants), filters (category, status, stock: in stock / out / low), search, bulk status change, duplicate, delete with confirm.
4. **Product editor** (`/shop-admin/products/new`, `/shop-admin/products/:id`), sections like the canvas:
   - header: name, status select, "View on site" (opens `/hy/shop/<cat>/<slug>`), Save;
   - main info with language tabs HY / EN / RU, tab shows "(not translated)" if missing;
   - category, price, compare-at price, isNew;
   - colors: add/remove (name per lang, hex picker), reorder;
   - sizes: preset XS–XXL + custom, reorder;
   - variant matrix (color × size rows): SKU, stock (inline number edit), when out of stock (made to order / sold out), active; select rows → bulk set stock / mode / active; highlight stock ≤ lowStockThreshold;
   - made-to-order days;
   - images per color: drag & drop multi-upload with progress, reorder by drag, set alt text, delete; hint "4:5, ≥1600px";
   - related products (multi-select search);
   - SEO: slug per lang (auto, editable), meta title/description per lang with character counters.
   - unsaved-changes guard; validation messages near fields; toast on save.
5. All strings in am.json / en.json / ru.json.

Verify: create a product with 2 colors × 6 sizes, upload images, edit stock, save, reload — everything persists; public API returns it.
Update PROGRESS.md per RUNBOOK.
