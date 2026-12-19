# Shop Deployment Guide

## Environment variables

### Backend (clozzet-backend/.env)
```
# Shop payment
SHOP_PAYMENT_PROVIDER=mock           # or: acba
ACBA_VPOS_BASE_URL=                  # https://ipaytest.arca.am (test) or prod URL
ACBA_VPOS_USERNAME=                  # from ACBA
ACBA_VPOS_PASSWORD=                  # from ACBA
ACBA_VPOS_RETURN_BASE_URL=https://clozzet.am

# Shop JWT
SHOP_JWT_SECRET=                     # random 64-char hex, separate from staff JWT_SECRET

# Shop frontend base URL (for email links)
SHOP_FRONTEND_BASE_URL=https://clozzet.am

# e-HDM fiscal receipts (future)
EHDM_BASE_URL=
EHDM_API_KEY=

# SMTP (for customer emails — reuses existing SMTP config)
SMTP_HOST=
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

## Nginx additions
```nginx
# Sitemap — proxy to backend
location = /sitemap.xml {
  proxy_pass http://localhost:3000/sitemap.xml;
}

# Robots
location = /robots.txt {
  root /path/to/dist/clozzet_v2/browser;
  try_files $uri =404;
}

# Shop static assets
location /_next/static/ { ... }   # adjust to actual Angular asset path
```

## PM2
```bash
# Backend
pm2 start dist/main.js --name clozzet-backend

# Angular SSR
pm2 start dist/clozzet_v2/server/server.mjs --name clozzet-ssr
```

## Cloudinary folders
- Product images: `shop/products/<productId>/<colorKey>/`
- Banner images: `shop/banners/`
- Configured via `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

## Go-live checklist
- [ ] Set `SHOP_PAYMENT_PROVIDER=acba` and populate ACBA credentials
- [ ] Confirm ACBA vPOS endpoints, amount format and test card numbers (see `docs/shop/ACBA-INTEGRATION.md`)
- [ ] Set real `SHOP_JWT_SECRET` (separate from staff JWT secret)
- [ ] Configure SMTP for customer emails
- [ ] Seed shop categories: `cd clozzet-backend && npx ts-node scripts/seed-shop.ts --dry-run`, then with approval: `npx ts-node scripts/seed-shop.ts`
- [ ] Upload product images and set products to `status=active`
- [ ] Set `SHOP_FRONTEND_BASE_URL=https://clozzet.am`
- [ ] Test full purchase flow with ACBA test card before going live

## What still needs external input
- **ACBA credentials**: API base URL (test+prod), userName, password, test card numbers, confirmation of all items in `docs/shop/ACBA-INTEGRATION.md`
- **Apple Sign-In**: `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`
- **Google Sign-In**: `GOOGLE_CLIENT_ID` (web client), `GOOGLE_CLIENT_SECRET`
- **e-HDM provider**: API URL, credentials, receipt format (see `docs/shop/EHDM.md`)
- **Real photos and product texts**: currently the shop has seed categories but no real product images or copy
- **Final copy review**: Armenian text in banners, pages (size guide, delivery & returns, about), footer newsletter
