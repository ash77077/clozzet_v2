# 09 — Admin: orders, promo codes, customers, banners & pages, settings, reports, notifications

Read SPEC §5, §6 (admin), §7. PrimeNG, CRM look.

1. **Orders:** list (number, date, customer, items count, total, payment status tag, order status tag, delivery method), filters (status, payment, delivery, date range), search (number, name, phone, email); sidebar badge = count of `paid` orders not yet moved forward. Detail page: items with fulfilment (stock / made to order + days), contact, delivery, payment info (bank order id, paid at), status stepper with allowed transitions only (SPEC §5 rule 7), history timeline, internal notes, cancel (releases stock, confirm dialog), refund button (calls refund endpoint, confirm with amount), printable packing slip (A5/A4 print CSS).
2. **Promo codes:** CRUD table, generate random code, usage counter, active toggle.
3. **Customers:** list (name, email, phone, orders count, total spent, last order), detail with orders and addresses.
4. **Banners & pages:** banners per placement (announcement, home_hero, home_story) with hy/en/ru texts, image upload, CTA, active, order; pages (size guide, delivery & returns, about) with markdown editor + preview per language.
5. **Settings:** delivery prices, free delivery threshold, pickup address (hy/en/ru), default made-to-order days, low-stock threshold, notification emails, Telegram chat IDs, order number prefix.
6. **Notifications** (listen to `shop.order.paid`, also on status changes):
   - staff: email + Telegram (existing telegram module) with order number, total, items, delivery method, link to admin order page;
   - customer: confirmation email on paid; emails on `ready` (pickup) / `shipped`; templates in hy/en/ru, shop visual style (simple HTML, inline styles).
7. **Reports:** period picker (day/week/month/custom), KPIs (revenue, orders, AOV, made-to-order share), revenue chart over time (Chart.js as in CRM), tables: by category, top products, top sizes & colors, low-stock variants; CSV export.

Verify: place mock orders, move them through statuses, check emails (log transport locally) and Telegram, report numbers match orders.
Update PROGRESS.md per RUNBOOK.
