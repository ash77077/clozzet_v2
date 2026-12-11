# 06 — Cart, checkout, orders backend, promo codes

Read SPEC §3 (Cart/checkout), §4 (shop_orders, shop_promo_codes), §5 (all rules), §6. Match the "Checkout" artboard.

Backend (`clozzet-backend/src/shop/shop-orders`, `shop-promo-codes`):
1. Schemas for shop_orders and shop_promo_codes per SPEC.
2. `POST /api/shop/cart/quote`: recalculates every line from DB (price, availability, fulfilment stock vs made-to-order, sold-out errors per line), delivery price, free-delivery threshold, promo validation, totals. Returns line-level messages.
3. `POST /api/shop/orders`: validates again, reserves stock atomically (conditional `$inc` per variant inside a transaction if the Mongo deployment supports it, else compensating rollback), generates `orderNumber` (`CS-YYYY-000123`, atomic counter), stores snapshot, returns orderNumber + a signed order-access token + payment redirect URL (from the payment provider — use the MockPaymentProvider until prompt 07).
4. Reservation expiry job (every 5 min): orders still `new` with unpaid payment older than 30 min → release stock, mark payment `failed`, status `cancelled` with history entry.
5. `GET /api/shop/orders/:orderNumber?token=` for the result page.
6. Promo `usedCount` increments only when the order becomes `paid`.
7. Tests: quote calculation, reservation race (two parallel orders for last item), expiry release.

Frontend:
8. Cart page (`/:lang/shop/cart`) and drawer: lines with image, color/size, qty stepper, remove, availability badge per line, server-quoted totals, link to checkout. Empty state.
9. Checkout (`/:lang/shop/checkout`), one page like the canvas:
   - optional sign-in buttons (Apple / Google) — UI only now, wired in prompt 08; "or continue as guest";
   - contact: first name, last name, phone (+374 mask), email — with autocomplete attributes and inline validation;
   - delivery method cards: courier Yerevan, HayPost regions, workshop pickup (address fields hidden for pickup; region select with all Armenian marzes);
   - payment: bank card via ACBA (single option for now);
   - summary panel: lines, promo code input, subtotal, delivery, discount, total; note that made-to-order items ship together when ready;
   - "Pay N ֏" → creates order → redirects to payment URL; double-submit protection; errors shown near the related field/line.
10. Order result page `/:lang/shop/order/:orderNumber`: success (paid), pending (polling status every 3s up to 60s), failed (retry payment button). Clears cart on success.

Verify: full flow with mock provider; sold-out line blocks order with clear message; pickup needs no address; totals never trust the client.
Update PROGRESS.md per RUNBOOK.
