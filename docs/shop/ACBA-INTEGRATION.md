# ACBA vPOS Integration Notes

## Status

Implementation is complete. The following items **must be confirmed with ACBA / ArCa before enabling live payments**.

## Confirmed assumptions (ArCa/BPC iPay REST pattern)

| Item | Assumed | Must confirm |
|------|---------|-------------|
| Base URL (test) | Unknown | Get from ACBA |
| Base URL (prod) | Unknown | Get from ACBA |
| Endpoint: register | `/register.do` | Confirm |
| Endpoint: status | `/getOrderStatusExtended.do` | Confirm |
| Endpoint: refund | `/refund.do` | Confirm |
| Amount format | Minor units (AMD x 100) | Confirm |
| Currency code | `051` (AMD) | Confirm |
| Language codes | `hy`, `en`, `ru` | Confirm `hy` supported — fallback is `ru` |
| orderStatus 2 = paid | ArCa standard | Confirm |
| orderStatus 3, 6 = failed | ArCa standard (3 = cancelled, 6 = declined) | Confirm |
| errorCode `0` = no error | ArCa standard | Confirm |
| Return URL whitelist | Required | Register `clozzet.am` domain |
| Server-to-server callback | Optional | Check if ACBA pushes callbacks |
| IP restriction | Possible | Check if server IP must be whitelisted |
| TLS CA requirement | None | Confirm |
| Session timeout | Default | Check `sessionTimeoutSecs` parameter |
| Mobile page view | Auto | Check `pageView` parameter |
| Test cards | Unknown | Get from ACBA |

## Environment variables required

```env
SHOP_PAYMENT_PROVIDER=acba             # or 'mock' for local dev
ACBA_VPOS_BASE_URL=https://...         # from ACBA (test + prod differ)
ACBA_VPOS_USERNAME=...                 # from ACBA
ACBA_VPOS_PASSWORD=...                 # from ACBA (keep secret)
ACBA_VPOS_RETURN_BASE_URL=https://clozzet.am   # base URL for return redirect
SHOP_FRONTEND_BASE_URL=https://clozzet.am      # for order-result page link
```

`ACBA_VPOS_RETURN_BASE_URL` defaults to `SHOP_FRONTEND_BASE_URL` if not set.

## Mock flow (local dev)

1. Set `SHOP_PAYMENT_PROVIDER=mock` in `.env` (or just leave it unset).
2. Place an order — the browser is redirected to
   `/api/shop/payments/mock/pay?orderNumber=...`.
3. Click **Pay (success)** — redirected to
   `/hy/shop/order/<number>?token=...` with `payment.status=paid`.
4. Click **Fail (decline)** — same page but with `payment.status=failed` and
   reserved stock returned to the variants.

## Live ACBA flow

1. Customer submits checkout — the backend calls
   `AcbaVposProvider.createPaymentIntent` which POSTs to
   `/register.do` and returns `{ orderId, formUrl }`.
2. The browser is redirected to the bank-hosted `formUrl`.
3. After payment the bank redirects to
   `https://clozzet.am/api/shop/payments/return?orderNumber=...&token=...`.
4. That endpoint verifies the access token, POSTs
   `/getOrderStatusExtended.do` to confirm the status, then redirects to the
   Angular order-result page.
5. The Angular page polls `/api/shop/orders/:orderNumber?token=...` until
   `payment.status !== 'pending'`.
6. The scheduler (`reconcilePendingPayments`, every 10 minutes) also pulls
   status for any `payment_pending` order younger than 2 hours — this covers
   the case where the browser never completes the return redirect.

## Reconciliation and reservation expiry

Two cron jobs run inside `ShopOrdersScheduler`:

- `releaseExpiredReservations` — every 5 minutes. Cancels orders whose
  `reservationExpiresAt` is in the past (30-minute payment window) and
  restores stock.
- `reconcilePendingPayments` — every 10 minutes. Re-queries the bank for
  orders still in `payment_pending` created within the last 2 hours.

`markPaid` and `markFailed` are idempotent and guard against double-paying,
double-refunding stock, or double-incrementing promo `usedCount`.

## Security

- The raw ACBA response is persisted on `order.payment.raw` after
  `scrubSecrets` strips `userName` / `password` keys.
- Credentials are never logged. Only the `errorCode` / `errorMessage` and
  the public `orderId` / `orderStatus` are written to the Nest logger.
- The return URL requires the order's `accessToken` (32-byte hex). The mock
  controller uses a separate 16-byte `callbackToken` so that even a stolen
  access token cannot trigger the mock confirm endpoint.

## Go-live checklist

- [ ] ACBA test credentials added to staging `.env`
- [ ] Return URL registered in ACBA portal (test + prod)
- [ ] Test payment completed with ACBA-supplied test card
- [ ] Amount / currency / language / status codes confirmed per table above
- [ ] IP whitelist (if any) updated with production server addresses
- [ ] `SHOP_PAYMENT_PROVIDER=acba` set in production `.env`
- [ ] PM2 / server restarted
- [ ] First live transaction reconciled end-to-end
