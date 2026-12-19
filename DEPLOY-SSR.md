# SSR Deployment Guide — Clozzet v2

## Architecture overview

```
Internet → Nginx (443) → Angular SSR  :4000  (Node / PM2, public + shop pages)
                       → NestJS API   :3000  (/api/**, authenticated backend)
```

The Angular SSR server serves pre-rendered HTML for public pages (`/`, `/about`,
`/services/**`, `/portfolio`, `/contact`, `/privacy`, `/terms`, `/cookies`).
All CRM/admin routes remain `RenderMode.Client` — the SSR server returns the
shell SPA for them and they hydrate in the browser as before.

---

## Environment variables

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `PORT` | No | `4000` | Port the SSR Express server listens on (default 4000) |
| `HOST` | No | `0.0.0.0` | Bind address |

The Angular app reads its own environment at build time (`environment.prod.ts`).
No runtime env vars are injected into the SSR bundle — API URLs are baked in.

> **If you need to change the API URL without a rebuild**, set
> `window.__API_BASE__` via an Nginx `sub_filter` or add a small
> `server.ts` patch to inject it via `INITIAL_CONFIG`.

---

## Build

```bash
# From project root
npm run build          # or: npx ng build
# Outputs:
#   dist/clozzet_v2/browser/   ← static assets served by Nginx
#   dist/clozzet_v2/server/    ← Node server bundle
```

---

## PM2 setup

Install PM2 globally if not already present:

```bash
npm install -g pm2
```

Create / update the ecosystem file at `/etc/pm2/clozzet-ssr.config.js`:

```js
module.exports = {
  apps: [
    {
      name: 'clozzet-ssr',
      script: '/var/www/clozzet_v2/dist/clozzet_v2/server/server.mjs',
      interpreter: 'node',
      instances: 2,           // 2 workers; tune to CPU count - 1
      exec_mode: 'cluster',
      env: {
        PORT: 4000,
        NODE_ENV: 'production',
      },
      max_memory_restart: '400M',
      error_file: '/var/log/pm2/clozzet-ssr-error.log',
      out_file:   '/var/log/pm2/clozzet-ssr-out.log',
      merge_logs: true,
    },
  ],
};
```

Start / reload:

```bash
pm2 start /etc/pm2/clozzet-ssr.config.js
# or after a new deploy:
pm2 reload clozzet-ssr --update-env
pm2 save
pm2 startup   # once, to register on system boot
```

---

## Nginx configuration

Minimal server block (merge into your existing `clozzet.am` vhost):

```nginx
server {
    listen 443 ssl http2;
    server_name clozzet.am www.clozzet.am;

    # SSL certs (Let's Encrypt / existing)
    ssl_certificate     /etc/letsencrypt/live/clozzet.am/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/clozzet.am/privkey.pem;

    # Static browser assets (hashed filenames — aggressive cache)
    location /browser/ {
        alias /var/www/clozzet_v2/dist/clozzet_v2/browser/;
        expires 1y;
        add_header Cache-Control "public, immutable";
        gzip_static on;
    }

    # Static files at root (favicon, images, assets, i18n)
    location ~* \.(ico|png|jpg|jpeg|webp|svg|woff2?|ttf|otf|css|json)$ {
        root /var/www/clozzet_v2/dist/clozzet_v2/browser;
        expires 7d;
        add_header Cache-Control "public";
        gzip_static on;
    }

    # Backend API → NestJS
    location /api/ {
        proxy_pass         http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
    }

    # Everything else → Angular SSR
    location / {
        proxy_pass         http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_set_header   Upgrade           $http_upgrade;
        proxy_set_header   Connection        "upgrade";
    }
}

# HTTP → HTTPS redirect
server {
    listen 80;
    server_name clozzet.am www.clozzet.am;
    return 301 https://$host$request_uri;
}
```

---

## Deploy checklist

```
[ ] npm run build                              # clean build passes
[ ] Copy dist/ to server  (rsync / CI artifact)
[ ] pm2 reload clozzet-ssr --update-env        # zero-downtime reload
[ ] curl -s https://clozzet.am/ | grep "<title>"   # SSR title present
[ ] curl -s https://clozzet.am/about | grep "ngh=" # hydration markers present
[ ] Check PM2 logs: pm2 logs clozzet-ssr --lines 50
[ ] Open browser DevTools → Console: no hydration errors
```

---

## Rollback

The previous build is kept at `dist/clozzet_v2.bak/` (copy before deploy):

```bash
# Before deploy
cp -r dist/clozzet_v2 dist/clozzet_v2.bak

# To rollback
cp -r dist/clozzet_v2.bak dist/clozzet_v2
pm2 reload clozzet-ssr --update-env
```

For a full code rollback:

```bash
git log --oneline -10              # find the previous good commit
git checkout <commit-hash>         # or: git revert HEAD
npm run build
pm2 reload clozzet-ssr --update-env
```

---

## Monitoring

```bash
pm2 status                         # process health
pm2 logs clozzet-ssr               # live log tail
pm2 monit                          # CPU / memory dashboard

# Quick smoke test
curl -s http://localhost:4000/ | grep -c "<title>"    # expect 1
curl -o /dev/null -s -w "%{http_code}" http://localhost:4000/about   # expect 200
```

---

## Known limitations / follow-up

- **Socket.io** (`NotificationService`) is guarded with `isPlatformBrowser()` — WebSocket connections only open on the client, never on the server.
- **CRM pages** (`/dashboard`, `/orders`, `/pipeline`, etc.) are `RenderMode.Client`. They return the app shell from the SSR server but do not render on the server — this is intentional.
- **Shop routes** (`/:lang/shop/**`) are `RenderMode.Server` in `app.routes.server.ts` once the shop module is built (Prompt 01–10 in `docs/shop/`).
- CJS warnings for `debug`/`xmlhttprequest-ssl` from `socket.io-client` are benign — they do not affect bundle correctness.
