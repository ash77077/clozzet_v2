# 07 — Payments: ACBA vPOS + mock provider

Read SPEC §9 and §5 rule 8.

1. `clozzet-backend/src/shop/payments/`: `PaymentProvider` interface, `MockPaymentProvider` (redirects to a local page with "Pay" / "Fail" buttons that calls the return URL), `AcbaVposProvider`. Selection via env `SHOP_PAYMENT_PROVIDER=mock|acba`.
2. `AcbaVposProvider`:
   - register payment (amount in the format required by the bank, currency 051, orderNumber, returnUrl, description, language hy/en/ru mapped to the bank's codes),
   - save `bankOrderId`, redirect customer to the bank form,
   - return URL handler → server-to-server status check → update order payment status (`paid`/`failed`) idempotently → redirect to `/:lang/shop/order/:orderNumber?token=…`,
   - a reconciliation job every 10 min re-checks `pending` payments younger than 2 h.
   - Use env `ACBA_VPOS_BASE_URL`, `ACBA_VPOS_USERNAME`, `ACBA_VPOS_PASSWORD`. Never log credentials; store the raw bank response in `payment.raw` without secrets.
   - IMPORTANT: ACBA documentation is not in the repo. Implement against the ArCa/BPC iPay REST pattern (`register.do`, `getOrderStatusExtended.do`) but isolate every bank-specific field in one mapping file with TODO comments, and write `docs/shop/ACBA-INTEGRATION.md` listing exactly what must be confirmed with the bank (endpoints, amount format, status codes, test cards, return URL whitelist, IP restrictions).
3. On `paid`: order status `paid`, history entry, promo usage increment, fiscal receipt `pending` (stub), trigger notifications hook (implemented in prompt 09 — leave an event `shop.order.paid` via EventEmitter or a service call).
4. Refund: admin-only service method + endpoint (bank `refund.do` pattern), behind a confirm in admin later.
5. Tests for idempotency (return URL called twice, reconciliation after return).

Then mark this prompt `BLOCKED: need ACBA test credentials and documentation` ONLY for the live-bank part, if everything else is done and the mock flow passes — but do NOT stop the run: continue with prompt 08 (write the note in PROGRESS.md).
Update PROGRESS.md per RUNBOOK.
