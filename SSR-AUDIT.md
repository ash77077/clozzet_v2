# SSR Audit — Clozzet v2
_Audit date: 2026-12-11 · Auditor: Claude Code_

---

## 1. Stack & Architecture

| Item | Value |
|---|---|
| Angular | `^20.3.10` |
| `@angular/ssr` | **not installed** |
| PrimeNG | `^20.0.1` |
| `@primeuix/themes` | `^1.2.3` |
| ngx-translate | `^17.0.0` |
| RxJS | `~7.8.0` |
| Zone.js | `~0.15.0` |
| Component model | **Standalone** (`standalone: true` everywhere, no NgModules) |
| Routing | `provideRouter()` in `app.config.ts` |
| Builder | `@angular/build:application` (modern Vite-based builder — SSR-compatible) |

All components are standalone. There are no NgModules to migrate. This is the best possible starting point for SSR.

---

## 2. Routing Audit

**Good news: every single route already uses `loadComponent()` or `loadChildren()` — there are zero eagerly-imported components at the route level.**

### Public / SEO-sensitive routes (candidates for `RenderMode.Server` or `RenderMode.Prerender`)

| Path | Lazy? | Notes |
|---|---|---|
| `` (home) | ✅ | Marketing page |
| `/about` | ✅ | Marketing page |
| `/products`, `/products/:id` | ✅ | Public catalog |
| `/services/**` (5 variants) | ✅ | Marketing pages |
| `/portfolio` | ✅ | Marketing page |
| `/contact` | ✅ | Marketing page |
| `/privacy`, `/terms`, `/cookies` | ✅ | Legal pages |
| `/login`, `/register`, `/reset-password` | ✅ | Auth pages (Client is fine) |

> **New shop routes** (`/:lang/shop/**`) will fit naturally here as additional lazy routes.

### CRM / authenticated routes (must stay `RenderMode.Client`)

| Path | Guard | Lazy? |
|---|---|---|
| `/dashboard` | ManagerGuard | ✅ |
| `/orders` | ManagerGuard | ✅ |
| `/revenue` | AdminGuard | ✅ |
| `/crm-dashboard` | ManagerGuard | ✅ |
| `/customer-profile/:id` | ManagerGuard | ✅ |
| `/pipeline` | ManagerGuard | ✅ |
| `/quotes/**` | ManagerGuard | ✅ |
| `/meetings` | ManagerGuard | ✅ |
| `/settings` | ManagerGuard | ✅ |
| `/hr/**` (nested layout) | AdminGuard | ✅ |
| `/product-management` | AdminGuard | ✅ |
| `/retail-sales` | AdminGuard | ✅ |
| `/sales-history` | AdminGuard | ✅ |
| `/employees` | AdminGuard | ✅ |
| `/users` | AdminGuard | ✅ |
| `/manager-kpi` | AdminGuard | ✅ |
| `/my-orders` | AuthGuard | ✅ |
| `/3d-preview`, `/configurator` | none | ✅ (heavy DOM — Client only) |

**No routes need to be made lazy** — they already are. What is needed is adding `{ renderMode: RenderMode.Client }` entries in the server routes config for all CRM paths, and `RenderMode.Server` (or `Prerender`) for the public and new shop paths.

---

## 3. Browser-API Inventory

Legend: 🔴 Blocking (will crash server render) · 🟡 Warning (needs guard) · 🟢 Already safe

### 3a. App bootstrap (`app.config.ts`, `app.component.ts`)

| File | Line | API | Severity | Fix |
|---|---|---|---|---|
| `src/app/app.config.ts` | 21 | `localStorage.getItem('language')` inside `preloadTranslations()` APP_INITIALIZER | 🔴 | Inject `PLATFORM_ID`; skip localStorage on server and return a default locale |
| `src/app/app.component.ts` | 46, 56 | `doc.documentElement.lang =` via injected `DOCUMENT` | 🟢 | Already uses `inject(DOCUMENT)` — safe |
| `src/app/app.component.ts` | 51 | `window.location.pathname` | 🔴 | Replace with `inject(Router).url` or `inject(DOCUMENT).location.pathname` |

### 3b. Services (run at construction time — highest risk)

| File | Line | API | Severity | Fix |
|---|---|---|---|---|
| `src/app/services/auth.service.ts` | 137 | `localStorage.getItem(KEYS.rememberMe)` — getter called on first token read | 🔴 | Wrap `get storage()` with `isPlatformBrowser()`; return a no-op MemoryStorage on server |
| `src/app/services/auth.service.ts` | 157–170 | `loadStoredUser()` reads localStorage in constructor | 🔴 | Same fix as above; guard entire `loadStoredUser()` with platform check |
| `src/app/services/auth.service.ts` | 87–93 | `localStorage/sessionStorage.removeItem()` on logout | 🟡 | Logout is a user action — only triggered client-side, low risk; still add guard for correctness |
| `src/app/services/notification.service.ts` | 4 | `import { io } from 'socket.io-client'` | 🔴 | Provide `NotificationService` only on the client via `provideClientHydration` or a platform-specific provider; guard `io()` call with `isPlatformBrowser()` |
| `src/app/services/notification.service.ts` | 60 | `this.socket = io(...)` — called during service init | 🔴 | Same as above |
| `src/app/services/theme.service.ts` | 51, 60 | `this.doc.defaultView?.localStorage?.getItem/setItem` | 🟢 | Already uses optional chaining — safe |
| `src/app/services/theme.service.ts` | 38–46 | `this.doc.body.classList.add/remove()` | 🟡 | Inject `DOCUMENT`; guard with `isPlatformBrowser()` or use `afterNextRender` |
| `src/app/services/translation.service.ts` | 34 | `localStorage.setItem('language', code)` | 🔴 | Inject `PLATFORM_ID`; skip on server |
| `src/app/services/ai.service.ts` | 15 | `localStorage.getItem(STORAGE_KEY)` in BehaviorSubject initializer | 🔴 | Move read into `afterNextRender` or guard with `isPlatformBrowser()` |

### 3c. Guards

| File | Line | API | Severity | Fix |
|---|---|---|---|---|
| `src/app/guards/locale.guard.ts` | 12 | `doc.documentElement.lang =` via `DOCUMENT` | 🟢 | Already uses `DOCUMENT` token — safe |
| `src/app/guards/auth.guard.ts` | — | Reads from `AuthService` (which reads localStorage) | 🟡 | Covered by fixing AuthService |

### 3d. Shared / navbar components (rendered on every page)

| File | Line | API | Severity | Fix |
|---|---|---|---|---|
| `src/app/components/navbar/navbar.component.ts` | 99–102 | `@HostListener('window:scroll')` + `window.pageYOffset` | 🟡 | Move listener inside `afterNextRender`; use `inject(DOCUMENT).defaultView` |
| `src/app/components/navbar/navbar.component.ts` | 137, 139, 152 | `document.body.style.overflow` | 🟡 | Guard with `isPlatformBrowser()` |
| `src/app/components/navbar/navbar.component.ts` | 157–159 | `document.getElementById('quote-section')` | 🟡 | Guard with `isPlatformBrowser()` |
| `src/app/components/hero/hero.component.ts` | 33, 38 | `document.getElementById(...)` | 🟡 | Guard with `isPlatformBrowser()` |
| `src/app/components/products/products.component.ts` | 62 | `document.getElementById('quote-section')` | 🟡 | Guard with `isPlatformBrowser()` |
| `src/app/shared/components/secondary-navbar/secondary-navbar.component.ts` | 169, 174 | `document.body.style.overflow` | 🟡 | Guard with `isPlatformBrowser()` (secondary-navbar only renders for authenticated users — low risk) |
| `src/app/shared/components/kpi-badge/kpi-badge.component.ts` | 23 | `localStorage.getItem(LS_KEY)` as property initializer | 🔴 | Move into `ngOnInit` with `isPlatformBrowser()` guard |
| `src/app/components/clothing-viewer/clothing-viewer.component.ts` | 15 | `import('@google/model-viewer')` — custom element, requires DOM | 🔴 | Wrap dynamic import in `isPlatformBrowser()` guard |

### 3e. CRM / Admin pages (all stay `RenderMode.Client` — lower priority, but good hygiene)

| File | Line | API | Notes |
|---|---|---|---|
| `src/app/pages/crm-dashboard/crm-dashboard.component.ts` | 905, 948 | `import('xlsx')` + `XLSX.writeFile()` | Client-only page — safe as-is |
| `src/app/pages/crm-dashboard/crm-dashboard.component.ts` | 970 | `navigator.clipboard.writeText()` | Client-only page — safe as-is |
| `src/app/pages/quotes/quote-editor/quote-editor.component.ts` | 771, 781 | `window.open()`, `document.createElement('a')` | Client-only page — safe as-is |
| `src/app/pages/hr/hr-reports/hr-reports.component.ts` | 90–91 | `URL.createObjectURL()`, `document.createElement('a')` | Client-only page — safe as-is |
| `src/app/shared/components/order-print-preview/` | 119 | `window.print()` | Client-only — safe as-is |
| `src/app/pages/settings/settings.component.ts` | 809 | `setTimeout()` | Benign — safe |
| `src/app/pages/pipeline/pipeline.component.ts` | 329, 353 | `localStorage` | Client-only page — safe as-is |
| `src/app/components/configurator/configurator.component.ts` | 4–6, 129–162 | `three`, `window.*`, `document.*`, `devicePixelRatio` | Client-only route — safe as-is |

### 3f. Third-party DOM libraries summary

| Library | Used in | Render mode of those pages | Action needed |
|---|---|---|---|
| `three` ^0.182.0 | `/configurator` | Client | None — stays Client |
| `fabric` ^6.7.1 | Quote editor, product-details-form | Client | None — stays Client |
| `chart.js` ^4.5.0 | Dashboard, revenue | Client | None — stays Client |
| `socket.io-client` ^4.8.3 | `NotificationService` (root) | **Root service** | 🔴 Must be platform-guarded — see §3b |
| `xlsx` ^0.18.5 | CRM dashboard | Client | None — stays Client |
| `@google/model-viewer` ^4.2.0 | Clothing viewer | Rendered on public pages | 🔴 Must be guarded — see §3d |
| `ngx-google-analytics` | App root | All pages | 🟡 Check if it accesses `window` during init; most versions guard internally |

---

## 4. HTTP & API Base URL

**Current setup:**

```
// environment.ts   → apiUrl: 'http://localhost:3000/api'
// environment.prod → apiUrl: 'https://clozzet.am/api'
```

Both are **absolute URLs** — this is correct. The SSR server can make outbound HTTP requests to `https://clozzet.am/api` without issue.

**Auth token attachment** — `src/app/interceptors/auth.interceptor.ts`:
- Reads token from `AuthService.getAccessToken()`, which reads localStorage.
- On the server, localStorage is unavailable, so the token will be absent.
- **This is correct behaviour** — server-rendered pages are always unauthenticated/public. The shop pages must not require auth tokens for their initial render.
- Public endpoints (`/products`, `/assets/`, etc.) are already in the interceptor's skip list.

**One issue:** `withFetch()` should be added to `provideHttpClient()` for SSR:
```ts
// app.config.ts
provideHttpClient(withInterceptors([AuthInterceptor]), withFetch())
```
Without `withFetch()`, Angular SSR falls back to the Node `http` module, which can mismatch with the browser client and prevent transfer-state deduplication.

---

## 5. Providers That Could Move Off Root

The root `app.config.ts` providers are:

| Provider | Root-required? | Note |
|---|---|---|
| `provideZoneChangeDetection()` | Yes | Must stay root |
| `provideRouter(routes, withInMemoryScrolling(...))` | Yes | Must stay root |
| `provideAnimations()` | Yes | Needed by PrimeNG on both platforms |
| `provideHttpClient(withInterceptors([AuthInterceptor]), withFetch())` | Yes | Must stay root |
| `providePrimeNG({ theme, options })` | Yes for theming | Could defer to lazy CRM route, but PrimeNG docs recommend root |
| `provideTranslateService({ loader })` | Yes | Used on public + CRM pages |
| APP_INITIALIZER `preloadTranslations` | Yes | Needs platform guard (§3a) |
| `NgxGoogleAnalyticsModule` / `NgxGoogleAnalyticsRouterModule` | No | Could move to a `withProviders` on public routes, but current placement is harmless once guarded |

**No providers need to move.** The root config is clean. The only change is adding `withFetch()` and fixing the APP_INITIALIZER localStorage read.

---

## 6. Build & Deploy Config

### Current `angular.json` (relevant excerpt)
```json
{
  "builder": "@angular/build:application",
  "options": {
    "outputPath": "dist/clozzet_v2",
    "index": "src/index.html",
    "browser": "src/main.ts",
    "polyfills": ["zone.js"],
    "budgets": [
      { "type": "initial", "maximumWarning": "2mb", "maximumError": "4mb" },
      { "type": "anyComponentStyle", "maximumWarning": "150kb", "maximumError": "150kb" }
    ]
  }
}
```

**No SSR configuration exists today.** `@angular/ssr` is not installed.

### What changes for SSR

```json
{
  "builder": "@angular/build:application",
  "options": {
    "outputPath": {
      "base": "dist/clozzet_v2",
      "browser": "browser",
      "server": "server"
    },
    "server": "src/main.server.ts",
    "ssr": {
      "entry": "server.ts"
    },
    "prerender": false
  }
}
```

New files required:
- `src/main.server.ts` — server bootstrap (bootstraps `AppComponent` with `provideServerRendering()`)
- `server.ts` — Express entry point (Angular CLI scaffolds this via `ng add @angular/ssr`)

**Initial budget concern:** The current initial JS budget is 2MB warning / 4MB error. With SSR the server bundle is separate and not subject to browser budgets, but the **browser** bundle needs to be leaner for good TTI. The public Shop pages should lazy-load everything CRM-related (they already do).

**Node process:** The server bundle runs as a Node.js Express app. The existing NestJS backend is at `clozzet-backend/`. The Angular SSR server is a **separate** Node process serving pre-rendered HTML. In production, Nginx (or the current proxy) would route `/:lang/shop/**` and other public paths to the Angular SSR server and `/api/**` to NestJS.

---

## 7. Risk Assessment & Recommendation

### Option A — Hybrid SSR in this single project

**How it would work:**
- `ng add @angular/ssr` scaffolds `main.server.ts` + `server.ts`
- `app.routes.server.ts` declares `RenderMode.Server` for `/:lang/shop/**` and public pages; `RenderMode.Client` for all CRM paths
- Fix the ~8 blocking issues listed in §3

**Pros:** One repo, one deploy, no package duplication, shared models/services, Angular's built-in hybrid rendering supports exactly this use case.

**Cons:** Every blocking issue in §3 must be fixed before the first SSR build succeeds. The `NotificationService` (socket.io at root) and `KpiBadge` (localStorage in property init) will crash the server on startup if not patched first.

**Effort estimate:** 2–3 days of focused SSR hardening before `ng add @angular/ssr` produces a working build.

### Option B — Separate `shop` application in the same workspace

**How it would work:**
- `ng generate application shop` in the same Angular workspace
- Shop app has its own `app.config.ts`, routing, and SSR setup
- Shared models/services live in a `libs/` workspace library

**Pros:** Zero risk of breaking the existing CRM; shop has a clean slate with no legacy browser-API issues.

**Cons:** Significant up-front work to extract shared code into a library; two build pipelines; two deploy targets; API services duplicated until the library is set up.

---

### Recommendation: **Option A — Hybrid SSR in this project**

The routing is already 100% lazy, the builder is already the modern `@angular/build:application`, and the blocking issues are well-understood and mechanical to fix. Option B is the "safe" choice only if the team cannot touch the existing codebase, which is not the case here.

**Suggested migration order:**

1. **Fix the 🔴 blocking issues first** (can be done independently of SSR):
   - `app.config.ts`: guard `localStorage` in APP_INITIALIZER with `PLATFORM_ID`
   - `app.component.ts`: replace `window.location.pathname` with `inject(Router).url`
   - `auth.service.ts`: add `isPlatformBrowser()` guard to `get storage()` and `loadStoredUser()`
   - `notification.service.ts`: guard `io()` call; provide service only on client
   - `translation.service.ts`, `ai.service.ts`, `kpi-badge.component.ts`: guard localStorage reads
   - `clothing-viewer.component.ts`: guard dynamic import of `@google/model-viewer`

2. **Run `ng add @angular/ssr`** — scaffolds server entry and updates `angular.json`

3. **Add `withFetch()`** to `provideHttpClient()` in `app.config.ts`

4. **Create `app.routes.server.ts`** declaring `RenderMode.Server` for shop/public routes and `RenderMode.Client` for all CRM paths

5. **Fix the 🟡 warnings** (navbar, hero, secondary-navbar DOM access) — these will not crash the server but will produce hydration mismatches

6. **Build and test**: `ng build` should produce `dist/clozzet_v2/browser/` + `dist/clozzet_v2/server/`

7. **Deploy the SSR server** as a separate Node process alongside NestJS; update Nginx config

---

## Quick-Reference: Files to Change for Step 1

```
src/app/app.config.ts                               — guard localStorage in preloadTranslations
src/app/app.component.ts                            — replace window.location.pathname
src/app/services/auth.service.ts                    — guard storage getter + loadStoredUser
src/app/services/notification.service.ts            — guard io() / provide client-only
src/app/services/translation.service.ts             — guard localStorage.setItem
src/app/services/ai.service.ts                      — guard localStorage in BehaviorSubject init
src/app/shared/components/kpi-badge/               — guard localStorage property initializer
src/app/components/clothing-viewer/                 — guard dynamic model-viewer import
```
