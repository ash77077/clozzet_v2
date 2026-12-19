# Shop QA Checklist

Run through all scenarios with `SHOP_PAYMENT_PROVIDER=mock`.

## Scenarios

### 1. Guest purchase — in-stock item
- [ ] Add a product with stock >= 1 to cart
- [ ] Go to checkout, fill contact info, choose courier_yerevan delivery
- [ ] Submit → mock pay page appears
- [ ] Click "Pay (success)" → order page shows success state
- [ ] Admin: order appears in list, status=paid, fiscalReceipt.status=pending
- [ ] Customer receives order confirmation email

### 2. Made-to-order item
- [ ] Add a product with stock=0 and whenOutOfStock=made_to_order
- [ ] Checkout → line shows "Made to order" label
- [ ] Submit → order created, payment succeeds
- [ ] Admin: order detail shows MTO line with fulfilment=made_to_order

### 3. Mixed cart (stock + MTO)
- [ ] Cart has one in-stock and one MTO item
- [ ] Quote shows both fulfilment types on separate lines
- [ ] Order created and paid successfully

### 4. Pickup delivery
- [ ] Choose "Workshop pickup" at checkout → address fields hidden, delivery price = 0
- [ ] Pay → order created with delivery.method=pickup
- [ ] Admin: change status to processing → customer receives "ready for pickup" email

### 5. Promo code
- [ ] Create a promo code SAVE10 (10%) in admin
- [ ] Apply it at checkout → discount appears, total recalculated
- [ ] Submit → order paid → promoCode.usedCount incremented by 1
- [ ] Apply same code again (second order) → usedCount increments again
- [ ] Deactivate code → applying it returns "invalid code" error

### 6. Payment failure + retry
- [ ] Go to mock pay page, click "Fail (decline)"
- [ ] Order page shows failed state with retry button
- [ ] Retry navigates back to checkout (or mock pay page depending on flow)
- [ ] Stock is released after the reservation TTL (or immediate on fail)

### 7. Email login (customer account)
- [ ] Go to /:lang/shop/account, click "Login with email"
- [ ] Enter email, receive code (check backend logs in dev), enter code
- [ ] Account page shows order history
- [ ] Log out → returns to guest state

### 8. Admin: create product → appears on site
- [ ] In /shop-admin/products, create a new product, set status=active
- [ ] Upload at least one image for a color
- [ ] Navigate to /:lang/shop/<categorySlug>/<slugHy> → product visible
- [ ] Check SSR: `curl http://localhost:4000/hy/shop/<cat>/<slug>` returns product name in HTML

### 9. Order status emails
- [ ] Shipped: admin changes order status → shipped → customer receives shipped email
- [ ] Ready for pickup: pickup order, admin changes status → processing → customer receives ready email
- [ ] Check SMTP logs for email content in the correct language

### 10. Packing slip
- [ ] Open an order detail in admin, click "Print slip"
- [ ] Browser print dialog opens; only the slip is visible (no sidebar, no header)
- [ ] Slip shows order number, contact, delivery, all line items, total

## SEO checks
- [ ] `curl http://localhost:4000/hy/shop | grep "<title>"` → non-empty shop title
- [ ] `curl http://localhost:3000/sitemap.xml` → valid XML with shop home, categories, products
- [ ] `curl http://localhost:4000/hy/shop/cart` → HTML contains `<meta name="robots" content="noindex`
- [ ] Check canonical + hreflang on home, catalog, product pages

## Responsive checks
- [ ] 390px: mobile menu, bottom sheet filters, sticky CTA on product page
- [ ] 768px: tablet layout (2-col catalog grid, side-by-side cart summary)
- [ ] 1440px: 4-col catalog grid, full header, sticky product info column
