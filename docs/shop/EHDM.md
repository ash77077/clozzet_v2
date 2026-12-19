# e-HDM Fiscal Receipt Integration

## Status
Stubbed out — `NoopFiscalProvider` logs a message and sets `fiscalReceipt.status = 'pending'`.

## What you need from the e-HDM provider
1. API base URL (test + production)
2. API key / credentials
3. The receipt request payload format (item list, VAT, total, operator info)
4. Expected response format (receipt number, QR code URL)
5. Webhook / polling for async receipt issuance

## How to wire a real provider
1. Create `clozzet-backend/src/shop/fiscal/real-fiscal.provider.ts` implementing `FiscalReceiptProvider`.
2. In `fiscal.module.ts`, swap `useClass: NoopFiscalProvider` for `useClass: RealFiscalProvider`.
3. Add env vars: `EHDM_BASE_URL`, `EHDM_API_KEY`.
4. Test with a paid order — `order.fiscalReceipt.status` should become `issued` and `number` should be populated.

## Order fields used for the receipt
- `order.orderNumber` — reference number
- `order.items[]` — product name (hy), unit price, qty, fulfilment type
- `order.total` — grand total in AMD
- `order.payment.paidAt` — payment timestamp
- `order.contact.email` — customer email (for digital receipt delivery)
