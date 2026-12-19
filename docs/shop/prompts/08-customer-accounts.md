# 08 — Customer accounts: Google, Apple, email code

Read SPEC §4 (shop_customers), §5 rule 10, §6 (Customer endpoints).

Backend (`clozzet-backend/src/shop/shop-auth`, `shop-customers`):
1. Separate JWT strategy `shop-jwt` with `SHOP_JWT_SECRET`, `aud: 'shop'`, access token 15 min + refresh token (httpOnly, Secure, SameSite=Lax cookie, path `/api/shop/auth`), rotation on refresh. Verify a shop token is rejected by staff guards and a staff token by shop guards (test).
2. Google: verify Google ID token (Google Identity Services) server-side with `GOOGLE_SHOP_CLIENT_ID`.
3. Apple: verify Sign in with Apple identity token against Apple JWKS (`APPLE_SERVICE_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, private key from env). Handle the first-login name payload and private relay emails.
4. Email code: `request-code` sends a 6-digit code (existing mailer, template in order language), hashed, 10-min expiry, 5 attempts, rate-limited per email and IP; `verify` logs in or creates the customer.
5. Account linking: same email → same customer, add provider. Guest orders with that email are linked on first login.
6. `GET/PATCH /api/shop/me` (name, phone, addresses, marketing opt-in), `GET /api/shop/me/orders`.

Frontend:
7. Sign-in UI in shop style: `/:lang/shop/account` shows sign-in options (Apple, Google, email → code input with auto-advance, resend timer) or the account if logged in.
8. Account pages: profile, addresses (default address prefilled at checkout), orders list + order detail (status stepper, items, delivery).
9. Checkout: wire the Apple / Google buttons from prompt 06; after login prefill contact and address.
10. Header account icon state renders after hydration; SSR always renders guest state (no mismatch).

If Apple/Google credentials are missing: implement fully, read config from env, hide the buttons when not configured, and note in PROGRESS.md which env vars are needed. Continue the run.
Update PROGRESS.md per RUNBOOK.
