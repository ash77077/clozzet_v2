# Clozzet: SEO and AI visibility implementation brief for Claude Code

Put this file in the repository at `docs/seo/SEO-IMPLEMENTATION.md`. Put `docs/seo/SEO-PLAN.md` next to it. That file is the owner's plan, written in Armenian, and holds the page copy, keywords, URL map and FAQ.

**This is an implementation task.** Change the code, run it, and prove each result with the checks at the end of this file. Do not stop at a plan or a summary.

Goal: when someone asks Google or an AI assistant (ChatGPT, Gemini, Perplexity, Copilot, Claude) about corporate clothing, uniforms, workwear or logo apparel in Armenia, Clozzet's pages should be easy to crawl, understand and quote, in Armenian, Russian and English.

---

## 0. Ground rules

1. **Do not break anything that works today.** That includes the shop, cart, checkout, payments, admin/CRM, login and translations. Run the existing tests after each phase and click through the shop flow.
2. **Do not change the visual design.** New pages use the existing design system in `docs/design`.
3. **Every public page must come from the server as complete HTML:** text, `<title>`, meta tags, links and JSON-LD. Check this with `curl`, not with browser DevTools. DevTools shows the page after JavaScript ran, and most AI crawlers do not run JavaScript.
4. **Keep all business facts in one file**, `src/app/seo/site-facts.ts` (Phase 4).
   - Never render placeholder text such as `[phone]`.
   - If a fact is `null`, leave out that sentence or field.
   - Add each missing fact to the owner's TODO list in `SEO-STATUS.md`.
5. **Work one phase at a time.** After each phase:
   - build the app;
   - run `docs/seo/verify-seo.sh` (see "Verification" below);
   - commit with the message `seo: phase N - <what>`;
   - append the result to `docs/seo/SEO-STATUS.md`.

   Do not push unless the owner asks.
6. **Take all copy from SEO-PLAN.md.** That covers titles, descriptions, H1s, opening paragraphs and FAQ. Do not add marketing claims that are not in the plan. Mark any Russian or English text you draft as "needs native review" in `SEO-STATUS.md`.
7. **When this brief does not match the code, skip that item.** Explain why in `SEO-STATUS.md` and continue with the rest.

Where to find things in SEO-PLAN.md:

| Section | Use it for |
|---|---|
| §1 | Short and long company descriptions (hy/ru/en), the fact table, naming rules. Always write "Clozzet" in Latin letters, including in Russian text. |
| §2 | The search queries each page targets |
| §3 | The URL map (repeated in Phase 5 below) and internal linking rules |
| §4 | Title, meta description and H1 for 8 page types in 3 languages, the answer-first opening paragraphs, and the 8-block layout of a service page |
| §5 | The same technical checklist in Armenian, for the owner |
| §7 | 17 FAQ answers in Armenian |

---

## Phase 0: Audit (no behaviour changes)

Create `docs/seo/SEO-STATUS.md` and record the following.

**Platform**
- Angular version.
- SSR status: is `@angular/ssr` installed, and which engine is used (`AngularNodeAppEngine` or the older `CommonEngine`)?
- The contents of `server.ts`, `app.config.server.ts` and `app.routes.server.ts`, if they exist.
- Hosting, CDN (Cloudflare?), production domain, and whether it uses www.

**Routes**
- List every route, grouped as corporate (B2B), shop, cart/checkout/account, admin/CRM and API.
- Mark which routes are public.

**Languages**
- URL prefixes in use: `/hy/`, `/am/`, `/en/`, `/ru/`?
- The i18n library and the translation files.
- `am.json` holds Armenian, but `am` is the language code for Amharic, so it must never appear in the HTML.

**Current SEO setup.** For each item, note whether it exists and is correct:
- `<title>`
- meta description
- canonical link
- hreflang links
- `<html lang>`
- Open Graph tags
- robots.txt
- sitemap.xml
- JSON-LD
- 404 status for missing pages

**Bugs from the earlier review.** Confirm or rule out each one:
- Product page redirect loop: `findBySlugPublic` returns a localized slug object, so the URL becomes `[object Object]`.
- Product card links are built with `firstCategorySlug()`.
- Refreshing checkout sends the user to the cart.
- The title is lost after navigation, and Armenian pages show an English meta description.
- Unknown URLs return 200 instead of 404 (soft 404).
- Files use CRLF line endings.

**What an AI crawler sees today.** Save the output of this command. Use the SSR server's real port and an existing page.

```bash
curl -s -A "GPTBot" http://localhost:4000/hy/ | head -c 4000
```

Also add `.gitattributes` containing `* text=auto eol=lf` in its own commit, so line endings stop polluting diffs.

---

## Phase 1: Server-side rendering

1. **Install SSR if it is missing:** run `ng add @angular/ssr`. Keep `provideClientHydration(withEventReplay())` in the browser config.

2. **Set render modes per route** (Angular 19+) in `src/app/app.routes.server.ts`. Adapt the paths to the real routes found in Phase 0. Return only languages that exist.

   ```ts
   import { RenderMode, ServerRoute } from '@angular/ssr';

   const langs = async () => [{ lang: 'hy' }, { lang: 'ru' }, { lang: 'en' }];

   export const serverRoutes: ServerRoute[] = [
     // Personal pages: no search value, rendered in the browser
     { path: ':lang/shop/cart', renderMode: RenderMode.Client },
     { path: ':lang/shop/checkout/**', renderMode: RenderMode.Client },
     { path: ':lang/account/**', renderMode: RenderMode.Client },
     { path: 'admin/**', renderMode: RenderMode.Client },

     // Corporate pages: HTML generated at build time
     { path: ':lang', renderMode: RenderMode.Prerender, getPrerenderParams: langs },
     { path: ':lang/uniforms', renderMode: RenderMode.Prerender, getPrerenderParams: langs },
     // ...one entry per published corporate page from Phase 5

     // Shop: rendered on each request, because prices and stock change
     { path: ':lang/shop/**', renderMode: RenderMode.Server },

     // Everything else, including the 404 page
     { path: '**', renderMode: RenderMode.Server },
   ];
   ```

   If a prerendered page needs the API at build time and the API is not reachable during the build, switch that page to `RenderMode.Server`.

3. **Make the code safe to run on the server.** Using `window`, `document`, `localStorage`, `sessionStorage` or `navigator` directly breaks rendering on the server.
   - Guard these with `isPlatformBrowser(inject(PLATFORM_ID))`, or move the code into `afterNextRender()`.
   - Load the cart from storage in the browser only.

4. **Make sure indexable text reaches the server HTML.** The server does not render any of the following:
   - the content of `@defer` blocks (only their placeholder is rendered);
   - code that runs only in the browser;
   - accordion answers that are fetched on click.

   So none of these may hold indexable text. FAQ answers must be present in the HTML, for example with `<details>`/`<summary>`.

5. **Load translations on the server**, or the HTML will contain translation keys instead of text.
   - An HTTP loader with relative URLs fails on the server.
   - Load the JSON with a static import or a server-side loader, and hand it to the browser with `TransferState`.

6. **Older `CommonEngine` setups:** the code in this brief assumes Angular 19+ and `AngularNodeAppEngine`. With `CommonEngine`, pass the Express `res` object through `render()` providers and set status codes on it.

Check: `curl -s -A "ClaudeBot" http://localhost:4000/hy/uniforms` must return the H1, the opening paragraph and the JSON-LD.

---

## Phase 2: Fixes that block indexing

### 2.1 Product URLs

Use one helper for every product URL: cards, breadcrumbs, canonical, hreflang and the sitemap.

```ts
// src/app/seo/urls.ts
export type Lang = 'hy' | 'ru' | 'en';
export type LocalizedSlug = Partial<Record<Lang, string>>;

export function slugFor(slug: string | LocalizedSlug, lang: Lang): string {
  if (typeof slug === 'string') return slug;
  return slug[lang] ?? slug.en ?? slug.hy ?? Object.values(slug)[0] ?? '';
}

/** Path after the language prefix, e.g. /shop/hoodies/black-hoodie */
export function productPath(
  p: { slug: string | LocalizedSlug; primaryCategorySlug: string | LocalizedSlug },
  lang: Lang,
): string {
  return `/shop/${slugFor(p.primaryCategorySlug, lang)}/${slugFor(p.slug, lang)}`;
}
```

- If the API stores Armenian under the key `am`, map `hy` to `am` inside this helper and nowhere else.
- Build the product URL from a fixed primary category, not from "the first category in the list". This way a product never has two URLs. Other category paths return a 301 redirect to the canonical URL.
- Opening a product URL returns a single 200 response.
- An old slug, or a slug from another language, returns a 301 redirect to the canonical URL. Do this redirect on the server, in Express middleware or in the API. Then confirm with `curl -I` that the status is really 301.

### 2.2 Real 404 responses

Unknown routes, products and categories must return HTTP 404. The response should be a useful page (search box, category links) marked `noindex`.

```ts
import { Component, inject, RESPONSE_INIT } from '@angular/core';

@Component({ /* ... */ })
export class NotFoundPage {
  constructor() {
    const response = inject(RESPONSE_INIT, { optional: true }); // provided only on the server
    if (response) response.status = 404;
  }
}
```

For a missing product, show the not-found view at the same URL and set the same status. Do not redirect to a `/404` URL.

### 2.3 Redirects in `server.ts`

Add this before the Angular request handler:

```ts
app.use((req, res, next) => {
  if (req.path === '/') return res.redirect(301, '/hy' + req.originalUrl);        // "/" and "/?utm=..." go to /hy/
  if (/^\/am(\/|$)/.test(req.path)) return res.redirect(301, req.originalUrl.replace(/^\/am/, '/hy'));
  next();
});
```

- Keep the `/am` line only if the site ever used `/am/` URLs. The site is not indexed yet, so this is the cheapest moment to settle on `/hy/`.
- Never redirect automatically based on IP address or browser language.
- Handle http→https and www/non-www redirects at the CDN or hosting level, as a single 301.

### 2.4 Checkout refresh (not SEO, but the same code)

Refreshing `/checkout` with a non-empty cart must keep the user on checkout. Restore the cart from storage (browser only) before the guard runs. Fix this if it is a small change; otherwise list it in SEO-STATUS.md.

---

## Phase 3: Head tags, robots.txt, sitemap, llms.txt

### 3.1 SeoService

```ts
// src/app/seo/seo.service.ts
import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { SITE_FACTS } from './site-facts';
import { Lang } from './urls';

export const LANGS: readonly Lang[] = ['hy', 'ru', 'en'];
const OG_LOCALE: Record<Lang, string> = { hy: 'hy_AM', ru: 'ru_RU', en: 'en_US' };

export interface PageSeo {
  lang: Lang;
  /** Path after the language prefix, for every language the page exists in. '' = home. */
  paths: Partial<Record<Lang, string>>;
  title: string;          // max 60 characters
  description: string;    // max 155 characters
  image?: string;         // absolute URL, 1200x630
  type?: 'website' | 'product' | 'article';
  noindex?: boolean;
  jsonLd?: object[];      // page-level JSON-LD; Organization is added once by the app root
}

export function pageUrl(lang: Lang, path: string): string {
  return `${SITE_FACTS.origin}/${lang}${path === '' ? '/' : path}`;
}

export function samePath(path: string, langs: readonly Lang[] = LANGS): Partial<Record<Lang, string>> {
  return Object.fromEntries(langs.map(l => [l, path])) as Partial<Record<Lang, string>>;
}

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly doc = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);

  apply(p: PageSeo): void {
    const langs = LANGS.filter(l => p.paths[l] !== undefined);
    const canonical = pageUrl(p.lang, p.paths[p.lang] ?? '');

    this.doc.documentElement.setAttribute('lang', p.lang);
    this.title.setTitle(p.title);
    this.meta.updateTag({ name: 'description', content: p.description });
    this.meta.updateTag({ name: 'robots', content: p.noindex ? 'noindex, follow' : 'index, follow' });

    this.meta.updateTag({ property: 'og:site_name', content: 'Clozzet' });
    this.meta.updateTag({ property: 'og:type', content: p.type ?? 'website' });
    this.meta.updateTag({ property: 'og:title', content: p.title });
    this.meta.updateTag({ property: 'og:description', content: p.description });
    this.meta.updateTag({ property: 'og:url', content: canonical });
    this.meta.updateTag({ property: 'og:image', content: p.image ?? SITE_FACTS.origin + SITE_FACTS.defaultOgImage });
    this.meta.updateTag({ property: 'og:locale', content: OG_LOCALE[p.lang] });
    this.meta.getTags('property="og:locale:alternate"').forEach(t => this.meta.removeTagElement(t));
    langs.filter(l => l !== p.lang)
      .forEach(l => this.meta.addTag({ property: 'og:locale:alternate', content: OG_LOCALE[l] }));
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });

    this.removeAll('link[rel="canonical"], link[rel="alternate"][hreflang]');
    this.addLink({ rel: 'canonical', href: canonical });
    if (!p.noindex) {
      langs.forEach(l => this.addLink({ rel: 'alternate', hreflang: l, href: pageUrl(l, p.paths[l]!) }));
      const def: Lang = p.paths.en !== undefined ? 'en' : p.lang;
      this.addLink({ rel: 'alternate', hreflang: 'x-default', href: pageUrl(def, p.paths[def]!) });
    }

    this.setJsonLd('page', p.jsonLd ?? []);
  }

  /** Replaces every JSON-LD script of this group. */
  setJsonLd(group: string, items: object[]): void {
    this.removeAll(`script[type="application/ld+json"][data-seo="${group}"]`);
    for (const item of items) {
      const s = this.doc.createElement('script');
      s.setAttribute('type', 'application/ld+json');
      s.setAttribute('data-seo', group);
      s.textContent = JSON.stringify(item).replace(/</g, '\\u003c'); // a value can never close the tag
      this.doc.head.appendChild(s);
    }
  }

  private addLink(attrs: Record<string, string>): void {
    const link = this.doc.createElement('link');
    for (const [k, v] of Object.entries(attrs)) link.setAttribute(k, v);
    this.doc.head.appendChild(link);
  }

  private removeAll(selector: string): void {
    this.doc.head.querySelectorAll(selector).forEach(el => el.parentNode?.removeChild(el));
  }
}
```

How to use it:

- **Corporate pages:** call `seo.apply()` with copy from the translation or content files. Use keys `seo.<page>.title` and `seo.<page>.description`, filled from SEO-PLAN.md §4.
- **Shop product:** load the product in a resolver, so the server waits for it. Then call `apply()` with:
  - `type: 'product'`;
  - the product's localized `paths`;
  - the Product JSON-LD from Phase 4.
- **App root:** call `seo.setJsonLd('org', [organizationLd(lang)])` each time the language changes.
- **`index.html`:**
  - Remove the static `<meta name="description">`, which leaks English into Armenian pages.
  - Keep `<title>Clozzet</title>` only as a fallback.

Rules:

- **Language codes:** `<html lang>` and hreflang use `hy`, `ru` and `en`, never `am`. `og:locale` uses `hy_AM`, `ru_RU` and `en_US`.
- **Canonical:**
  - Use an absolute, self-referencing URL on the production origin, without tracking parameters.
  - Sort and filter URLs point their canonical to the clean category URL.
  - `?page=2` points its canonical to itself.
  - Internal search results are `noindex, follow`.
- **hreflang:**
  - List every existing language version plus `x-default`, which points to English.
  - Every version lists all the others.
  - Shop products list only the languages that have a slug.
- **One H1 per page.** Do not add `<meta name="keywords">`.
- **Language switcher:** a plain `<a href>` to the same page in the other language.

### 3.2 robots.txt

Serve this file from `public/robots.txt`, or from a server route, with status 200 and type `text/plain`.

```text
# Search engines and AI assistants are welcome: Clozzet wants to be found and cited.
User-agent: *
User-agent: Googlebot
User-agent: Bingbot
User-agent: YandexBot
User-agent: Applebot
User-agent: Applebot-Extended
User-agent: Google-Extended
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: GPTBot
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: ClaudeBot
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: CCBot
Allow: /
# Private areas: replace with the real paths from Phase 0
Disallow: /admin
Disallow: /*/shop/cart
Disallow: /*/shop/checkout
Disallow: /*/account

Sitemap: https://[DOMAIN]/sitemap.xml
```

- **What to block:**
  - Fill in the real private paths from Phase 0.
  - Never block JS, CSS, images or `/assets/`.
  - Block `/api/` only if no public content, such as product images, is served from it.
  - Each subdomain (for example an API subdomain) needs its own robots.txt.
- **Do not add a "no AI training" signal**, such as `Content-Signal: ai-train=no`. The owner wants AI models to learn about Clozzet.
- **Cloudflare:**
  - Since July 1, 2025, Cloudflare blocks AI crawlers by default on new domains. Its managed robots.txt can also add rules of its own.
  - After deploying, `curl https://[DOMAIN]/robots.txt` must return exactly this file.
  - The crawlers above must be allowed in Cloudflare's AI Crawl Control. If you have no access, add this to the owner's tasks.
- **Staging:** protect it with a password and send the header `X-Robots-Tag: noindex`. Never ship the staging robots.txt to production.

### 3.3 sitemap.xml

- `/sitemap.xml` is an index pointing to:
  - `/sitemap-pages.xml`: corporate pages, with each language version as its own `<url>`;
  - `/sitemap-products.xml`: shop categories and products.
- Generate these on each request from real data, not from a static file.
- **What to include:**
  - Include only canonical, indexable URLs that return 200.
  - Pages with `published: false` (Phase 5) stay out.
- **Tags:**
  - Set `lastmod` to the real date of the last change; leave it out if unknown.
  - Leave out `changefreq` and `priority`.
  - hreflang lives in the HTML, so the sitemap does not need `xhtml:link`.
- **Escaping:** percent-encode non-ASCII slugs with `encodeURI`, and write `&` as `&amp;`.

Example in `server.ts`. Adapt the API call to the real backend.

```ts
const ORIGIN = process.env['SITE_ORIGIN'] ?? 'https://[DOMAIN]';
const LANGS = ['hy', 'ru', 'en'] as const;
const xmlUrl = (loc: string, lastmod?: string) =>
  `<url><loc>${encodeURI(loc).replace(/&/g, '&amp;')}</loc>${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ''}</url>`;

app.get('/sitemap.xml', (_req, res) => {
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<sitemap><loc>${ORIGIN}/sitemap-pages.xml</loc></sitemap>
<sitemap><loc>${ORIGIN}/sitemap-products.xml</loc></sitemap>
</sitemapindex>`);
});

app.get('/sitemap-products.xml', async (_req, res, next) => {
  try {
    const products = await loadPublishedProducts(); // TODO: real API call: slug, primaryCategorySlug, updatedAt
    const urls = products.flatMap(p =>
      LANGS.filter(l => slugFor(p.slug, l)).map(l => xmlUrl(`${ORIGIN}/${l}${productPath(p, l)}`, p.updatedAt)));
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
  } catch (e) { next(e); }
});
// /sitemap-pages.xml: the same pattern, built from the published corporate pages (Phase 5).
```

### 3.4 llms.txt (low priority)

Serve this as `public/llms.txt`. It is cheap to add, but no major AI company has confirmed that it reads the file, so do not expect results from it. Keep it in sync with `site-facts.ts`, and leave out any line whose fact is still `null`.

```markdown
# Clozzet

> Clozzet is a corporate apparel manufacturer in Yerevan, Armenia. In our own workshop we make uniforms, workwear and logo T-shirts, polos and hoodies for companies, from design to delivery.

- Founded: October 2025, Yerevan, Armenia
- Products: custom uniforms (hotels, restaurants, offices, retail), workwear, logo T-shirts, polos, hoodies, tote bags, welcome kits
- Branding: embroidery and print
- Prices from, logo included: T-shirt 3,700 AMD, polo 4,500 AMD, hoodie 7,500 AMD, tote bag 2,500 AMD, work uniform 14,500 AMD (as of [YYYY-MM])
- A sample is made before every full order
- Languages: Armenian, Russian, English
- Contact: [phone], [email]

## Services
- [Custom uniforms](https://[DOMAIN]/en/uniforms)
- [Workwear](https://[DOMAIN]/en/workwear)
- [Logo apparel](https://[DOMAIN]/en/logo-apparel)
- [Branding: embroidery and print](https://[DOMAIN]/en/branding)
- [Welcome kits](https://[DOMAIN]/en/welcome-kits)

## Company
- [Prices](https://[DOMAIN]/en/prices)
- [How we work](https://[DOMAIN]/en/how-we-work)
- [FAQ](https://[DOMAIN]/en/faq)
- [Contact](https://[DOMAIN]/en/contact)
- [Հայերեն](https://[DOMAIN]/hy/) · [Русский](https://[DOMAIN]/ru/)

## Optional
- [Clozzet Shop: everyday clothing made in Yerevan](https://[DOMAIN]/en/shop)
```

---

## Phase 4: Structured data (JSON-LD)

### 4.1 One file for business facts

`null` means "not confirmed yet". Skip null values everywhere, both in the UI and in JSON-LD.

```ts
// src/app/seo/site-facts.ts. Source: SEO-PLAN.md §1.
export const SITE_FACTS = {
  origin: 'https://example.com',            // TODO(owner): production origin, no trailing slash; better from environment config
  name: 'Clozzet',
  legalName: null as string | null,
  foundingDate: '2025-10',
  phone: null as string | null,             // one main number, the same everywhere, format +374...
  email: null as string | null,
  address: {
    street: null as string | null,
    postalCode: null as string | null,
    locality: { hy: 'Երևան', ru: 'Ереван', en: 'Yerevan' },
    country: 'AM',
    isPublic: false,                        // true only if customers may visit the workshop
  },
  openingHours: null as string | null,      // e.g. 'Mo-Fr 10:00-19:00'
  sameAs: [] as string[],                   // LinkedIn, Instagram, Facebook, Spyur, Google Business Profile URLs
  logo: '/assets/seo/clozzet-logo-512.png',
  defaultOgImage: '/assets/seo/og-default-1200x630.jpg',
  pricesFromAmd: { tshirt: 3700, polo: 4500, hoodie: 7500, toteBag: 2500, workUniform: 14500 },
  pricesAsOf: null as string | null,        // 'YYYY-MM', shown next to prices
  minOrder: null as string | null,
  leadTimeDays: null as { min: number; max: number } | null,
  shop: {
    freeDeliveryFromAmd: 30000,
    deliveryFeeAmd: null as number | null,
    deliveryDays: null as { min: number; max: number } | null, // owner: confirm where 1-2 and 2-4 days apply
    exchangeDays: 14,
  },
  description: {
    hy: 'Clozzet-ը կորպորատիվ հագուստի արտադրող է Երևանում։ Սեփական արտադրամասում կարում ենք համազգեստ, արտահագուստ և լոգոյով շապիկներ, պոլոներ ու հուդիներ ընկերությունների համար՝ դիզայնից մինչև առաքում։',
    ru: 'Clozzet — производитель корпоративной одежды в Ереване. На собственном производстве шьём униформу, спецодежду, футболки, поло и худи с логотипом для компаний — от дизайна до доставки.',
    en: 'Clozzet is a corporate apparel manufacturer in Yerevan, Armenia. In our own workshop we make uniforms, workwear and logo T-shirts, polos and hoodies for companies, from design to delivery.',
  },
};
```

Build every JSON-LD object in `src/app/seo/json-ld.ts`, from `SITE_FACTS` and from the same data the page renders. Below are the shapes to produce. Anything in `[...]` comes from site-facts or page data; if the value is null, leave the field out.

### 4.2 Organization (every page, in the page language)

```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://[DOMAIN]/#organization",
  "name": "Clozzet",
  "url": "https://[DOMAIN]/",
  "logo": "https://[DOMAIN]/assets/seo/clozzet-logo-512.png",
  "description": "[SITE_FACTS.description in the page language]",
  "foundingDate": "2025-10",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "[street, only if address.isPublic]",
    "addressLocality": "[Yerevan, in the page language]",
    "postalCode": "[postal code]",
    "addressCountry": "AM"
  },
  "telephone": "[phone]",
  "email": "[email]",
  "areaServed": { "@type": "Country", "name": "Armenia" },
  "knowsLanguage": ["hy", "ru", "en"],
  "knowsAbout": ["corporate clothing", "uniforms", "workwear", "logo apparel", "embroidery", "garment printing"],
  "contactPoint": {
    "@type": "ContactPoint",
    "contactType": "sales",
    "telephone": "[phone]",
    "email": "[email]",
    "availableLanguage": ["hy", "ru", "en"]
  },
  "sameAs": ["[every URL in SITE_FACTS.sameAs]"]
}
```

### 4.3 WebSite (the three home pages)

```json
{
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://[DOMAIN]/#website",
  "url": "https://[DOMAIN]/",
  "name": "Clozzet",
  "inLanguage": ["hy", "ru", "en"],
  "publisher": { "@id": "https://[DOMAIN]/#organization" }
}
```

### 4.4 LocalBusiness (contact page, only if `address.isPublic`)

```json
{
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": "https://[DOMAIN]/#workshop",
  "name": "Clozzet",
  "parentOrganization": { "@id": "https://[DOMAIN]/#organization" },
  "url": "https://[DOMAIN]/hy/contact",
  "image": "https://[DOMAIN]/assets/seo/workshop.jpg",
  "telephone": "[phone]",
  "address": { "@type": "PostalAddress", "streetAddress": "[street]", "addressLocality": "Yerevan", "postalCode": "[postal code]", "addressCountry": "AM" },
  "openingHours": "[openingHours]"
}
```

### 4.5 Service (each B2B service, product and industry page)

```json
{
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": "https://[DOMAIN]/en/workwear#service",
  "name": "Workwear manufacturing",
  "serviceType": "Workwear",
  "description": "[the page's opening paragraph]",
  "url": "https://[DOMAIN]/en/workwear",
  "provider": { "@id": "https://[DOMAIN]/#organization" },
  "areaServed": { "@type": "Country", "name": "Armenia" },
  "offers": {
    "@type": "Offer",
    "priceSpecification": { "@type": "PriceSpecification", "minPrice": 14500, "priceCurrency": "AMD" }
  }
}
```

Include `offers` only when the page shows a "from" price.

### 4.6 Product (shop product pages)

```json
{
  "@context": "https://schema.org",
  "@type": "Product",
  "@id": "https://[DOMAIN]/hy/shop/[category]/[product]#product",
  "name": "[product name in the page language]",
  "description": "[product description]",
  "sku": "[SKU]",
  "image": ["[absolute URLs of the product photos]"],
  "brand": { "@type": "Brand", "name": "Clozzet" },
  "color": "[color]",
  "material": "[fabric]",
  "offers": {
    "@type": "Offer",
    "url": "https://[DOMAIN]/hy/shop/[category]/[product]",
    "price": 19900,
    "priceCurrency": "AMD",
    "availability": "https://schema.org/InStock",
    "itemCondition": "https://schema.org/NewCondition",
    "seller": { "@id": "https://[DOMAIN]/#organization" },
    "shippingDetails": {
      "@type": "OfferShippingDetails",
      "shippingDestination": { "@type": "DefinedRegion", "addressCountry": "AM" },
      "shippingRate": { "@type": "MonetaryAmount", "value": 0, "currency": "AMD" },
      "deliveryTime": {
        "@type": "ShippingDeliveryTime",
        "handlingTime": { "@type": "QuantitativeValue", "minValue": 0, "maxValue": 1, "unitCode": "DAY" },
        "transitTime": { "@type": "QuantitativeValue", "minValue": 1, "maxValue": 2, "unitCode": "DAY" }
      }
    },
    "hasMerchantReturnPolicy": {
      "@type": "MerchantReturnPolicy",
      "applicableCountry": "AM",
      "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
      "merchantReturnDays": 14,
      "refundType": "https://schema.org/ExchangeRefund"
    }
  }
}
```

- **`availability`:**
  - `InStock` if at least one size is in stock.
  - `MadeToOrder` if only made-to-order sizes (the dashed ones) are left.
  - `SoldOut` if nothing can be ordered.
- **`shippingRate`:**
  - 0 when the price is at least `shop.freeDeliveryFromAmd`.
  - Otherwise `shop.deliveryFeeAmd`.
  - Leave out the whole `shippingDetails` block while the fee or the delivery days are null.
- **Return policy:** add `returnMethod` and `returnFees` only after the owner confirms them.
- **Reviews:** add `aggregateRating` or `review` only if real reviews are shown on the page.
- **Add a BreadcrumbList as well:** Home › Shop › category › product.

### 4.7 BreadcrumbList (every inner page)

```json
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Clozzet", "item": "https://[DOMAIN]/hy/" },
    { "@type": "ListItem", "position": 2, "name": "Լոգոյով հագուստ", "item": "https://[DOMAIN]/hy/logo-apparel" },
    { "@type": "ListItem", "position": 3, "name": "Լոգոյով պոլո" }
  ]
}
```

### 4.8 FAQPage (service pages and the FAQ page)

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "[question, exactly as shown on the page]",
      "acceptedAnswer": { "@type": "Answer", "text": "[answer, exactly as shown on the page]" }
    }
  ]
}
```

Rules for all JSON-LD:
- Every value must match visible text on the page.
- Never invent ratings, reviews or prices.
- Escape `<` as `\u003c`; SeoService already does this.
- Check the output with the [Rich Results Test](https://search.google.com/test/rich-results) and the [Schema Markup Validator](https://validator.schema.org/). Both accept pasted HTML, so this works before deploying.

---

## Phase 5: Corporate pages and internal links

The URL map is the same for every language; only the prefix changes (`/hy/uniforms`, `/ru/uniforms`, `/en/uniforms`). New corporate URLs are Latin, lowercase and hyphenated. Shop URLs do not change.

```text
/{hy|ru|en}/                          Home
├─ Services and products (9)
│  ├─ /uniforms
│  ├─ /workwear
│  ├─ /logo-apparel
│  │  ├─ /logo-apparel/t-shirts
│  │  ├─ /logo-apparel/polos
│  │  ├─ /logo-apparel/hoodies
│  │  └─ /logo-apparel/tote-bags
│  ├─ /branding
│  └─ /welcome-kits
├─ Industries (6)
│  ├─ /industries/hotels
│  ├─ /industries/restaurants
│  ├─ /industries/offices
│  ├─ /industries/education
│  ├─ /industries/events
│  └─ /industries/manufacturing
├─ Information (6)
│  ├─ /clients          (publish only with written client permission)
│  ├─ /prices
│  ├─ /how-we-work
│  ├─ /faq
│  ├─ /about
│  └─ /contact
├─ Guides (3)
│  ├─ /guides/embroidery-vs-print
│  ├─ /guides/how-to-order-uniforms
│  └─ /guides/local-vs-import
└─ Shop (B2C, keep the current structure)
   ├─ /shop
   ├─ /shop/:category
   └─ /shop/:category/:product        → links to the matching /logo-apparel/... page
```

1. **One reusable corporate page template** with the 8 blocks from SEO-PLAN.md §4:
   1. H1 and the answer-first opening paragraph
   2. Who it is for
   3. Products with real photos and "from" prices
   4. Branding methods
   5. How we work
   6. Clients and case studies
   7. 4–6 questions from §7
   8. Inquiry form with phone and messenger
2. **One content file per page**, holding all three languages and a `published` flag per language. Use the app's i18n system if it handles long text well; otherwise use typed content files.

   ```ts
   export const uniformsPage: CorporatePage = {
     path: '/uniforms',
     published: { hy: false, ru: false, en: false }, // the owner switches these on after review
     seo: { hy: { title: '...', description: '...' }, ru: { /* ... */ }, en: { /* ... */ } },
     h1: { hy: '...', ru: '...', en: '...' },
     intro: { hy: '...', ru: '...', en: '...' },
     sections: [ /* blocks 2-6 */ ],
     faq: [ /* { q: { hy, ru, en }, a: { hy, ru, en } } from SEO-PLAN.md §7 */ ],
     related: ['/logo-apparel/polos', '/branding', '/prices'],
   };
   ```

3. **What "published" means.**
   - An unpublished page is `noindex`, stays out of the sitemap and is not linked from navigation.
   - Copy that is not in SEO-PLAN.md or site-facts stays `[OWNER: ...]` in the content file, and the page stays unpublished.
   - Never publish a page with placeholder or thin text. Service pages need 600–1,200 words, and pages must not repeat each other's paragraphs.
4. **Build in this order:** Home, /uniforms, /workwear, /logo-apparel and its 4 product pages, /prices, /faq, /contact, /about. Then follow the weekly plan in SEO-PLAN.md §9.
5. **Internal links:**
   - Every page links to the inquiry form.
   - Product pages link to /branding and /prices.
   - Industry pages link to their products and case study.
   - The footer links to every published service and industry page.
   - Every inner page has breadcrumbs.
   - In the header, keep the current design. If there is no room for a Services entry, list that question for the owner.
6. **Shop to B2B link:** each shop product page gets a short "Need this with your company logo?" block that links to the matching B2B page (hoodies → /logo-apparel/hoodies, and so on).
7. **Inquiry form:** use the existing lead/CRM endpoint. Fields: name, company, phone or email, product, quantity, deadline, message, and "How did you hear about us?" (Phase 7).

---

## Phase 6: Speed

Targets on mobile: LCP under 2.5 s, INP under 200 ms, CLS under 0.1. Measure with [PageSpeed Insights](https://pagespeed.web.dev/).

- **Images:**
  - Use `NgOptimizedImage` (`ngSrc`) with `width`/`height` on every image.
  - Add `priority` to the hero image and set `sizes`.
  - Serve AVIF/WebP.
  - Use descriptive file names (`clozzet-logo-polo-navy.jpg`) and `alt` text in the page language.
- **Fonts:**
  - Self-host and subset the fonts (Armenian, Latin, Cyrillic).
  - Use `font-display: swap` and preload the main font.
  - Fix the `@fontsource-variable` family-name mismatch so the declared font actually loads.
- **CSS:** remove PrimeNG/CRM global styles from the public bundle. Lazy-load the admin area with its own styles.
- **Loading:**
  - Lazy-load routes.
  - Use `@defer` only for non-text extras below the fold (see Phase 1, point 4).
- **Caching and compression:**
  - Hashed assets: `Cache-Control: public, max-age=31536000, immutable`.
  - HTML: a short cache.
  - Turn on gzip or brotli.

---

## Phase 7: Measurement

- **GA4 events:**
  - `generate_lead` when the inquiry form is submitted, with the parameter `form_location`;
  - `click_phone`, `click_messenger` and `click_email`;
  - in the shop: `add_to_cart`, `begin_checkout` and `purchase`, with items.
  - Guard `gtag` so it never runs on the server:

  ```ts
  declare const gtag: ((...args: unknown[]) => void) | undefined;
  export function track(event: string, params: Record<string, unknown> = {}): void {
    if (typeof gtag === 'function') gtag('event', event, params);
  }
  ```

- **"How did you hear about us?"** Add a select to the inquiry form with these options: Google, Instagram, LinkedIn, ChatGPT or another AI assistant, Friend or colleague, Other. Store the answer with the lead and show it in the admin area. Many visits from AI apps arrive without a referrer, so this field is the most reliable AI signal.
- **Search Console and Bing Webmaster Tools:** if the owner provides a verification code, add its meta tag on the home pages.
- **Owner tasks, not code.** List these in SEO-STATUS.md:
  - In GA4, create a custom channel group "AI assistants" with the source regex `chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com`.
  - Submit the sitemap in Google Search Console and Bing Webmaster Tools.

---

## Optional: IndexNow

Bing, Yandex and other engines share IndexNow submissions, and Copilot is built on Bing.

1. Generate a key and serve it as `public/<key>.txt`.
2. When a product or page is published, changed or deleted, the backend sends:

```ts
await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: '[DOMAIN]',
    key: INDEXNOW_KEY,
    keyLocation: `https://[DOMAIN]/${INDEXNOW_KEY}.txt`,
    urlList: changedUrls,
  }),
});
```

---

## Do not

- Show crawlers different content from what people see (cloaking).
- Add hidden text, keyword stuffing or separate "pages for AI".
- Mass-produce near-identical city or district pages.
- Add fake reviews, rating markup without real reviews, or bought links.
- Block JS, CSS or images in robots.txt.
- Leave `noindex` on production.
- Redirect automatically by language or IP.
- Add "no AI training" signals.

---

## Verification

Save this as `docs/seo/verify-seo.sh`.

1. Run it against a production build served by the SSR server: `npm run build`, then start the server.
2. Run it again against the live domain after deploying.
3. Every line must be `ok` before a phase is done.

```bash
#!/usr/bin/env bash
# Usage: BASE=http://localhost:4000 PRODUCT=/hy/shop/<category>/<product> bash docs/seo/verify-seo.sh
BASE="${BASE:-http://localhost:4000}"
PAGES=(/hy/ /ru/ /en/ /hy/uniforms /ru/uniforms /en/uniforms /hy/logo-apparel /hy/shop)  # only pages that exist so far
if [ -n "${PRODUCT:-}" ]; then PAGES+=("$PRODUCT"); fi
BOTS=(Googlebot bingbot GPTBot OAI-SearchBot ChatGPT-User ClaudeBot Claude-SearchBot Claude-User PerplexityBot)
fail=0
ok()    { echo "ok    $*"; }
bad()   { echo "FAIL  $*"; fail=1; }
count() { grep -o "$1" <<<"$2" | wc -l | tr -d ' '; }

for p in "${PAGES[@]}"; do
  for bot in "${BOTS[@]}"; do
    out=$(curl -s -A "Mozilla/5.0 (compatible; $bot)" -w $'\n%{http_code}' "$BASE$p")
    code=${out##*$'\n'}
    body=${out%$'\n'*}
    h1=$(count '<h1' "$body"); canon=$(count 'rel="canonical"' "$body"); ld=$(count 'application/ld+json' "$body")
    msg="$p as $bot: status=$code h1=$h1 canonical=$canon jsonld=$ld"
    if [ "$code" = 200 ] && [ "$h1" -eq 1 ] && [ "$canon" -eq 1 ] && [ "$ld" -ge 1 ]; then ok "$msg"; else bad "$msg"; fi
  done
  body=$(curl -s "$BASE$p")
  if grep -qE '(hreflang|lang)="am"' <<<"$body"; then bad "$p uses the code am"; else ok "$p language codes"; fi
  if grep -q 'object Object' <<<"$body"; then bad "$p contains [object Object]"; else ok "$p links"; fi
  echo "      $(grep -o '<title>[^<]*</title>' <<<"$body" | head -1)  hreflang links: $(count 'hreflang="' "$body")"
done

code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/hy/this-page-does-not-exist")
if [ "$code" = 404 ]; then ok "unknown page -> 404"; else bad "unknown page -> $code, expected 404"; fi
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/hy/shop/x/this-product-does-not-exist")
if [ "$code" = 404 ]; then ok "unknown product -> 404"; else bad "unknown product -> $code, expected 404"; fi
read -r code loc < <(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "$BASE/")
if [ "$code" = 301 ] && [[ "$loc" == */hy/ ]]; then ok "/ -> 301 /hy/"; else bad "/ -> $code $loc, expected 301 to /hy/"; fi
if [ -n "${PRODUCT:-}" ]; then
  code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE$PRODUCT")
  if [ "$code" = 200 ]; then ok "product answers 200 without a redirect"; else bad "product -> $code, expected 200"; fi
fi
robots=$(curl -s "$BASE/robots.txt")
if grep -q '^Sitemap: ' <<<"$robots"; then ok "robots.txt has a Sitemap line"; else bad "robots.txt has no Sitemap line"; fi
if grep -qE '^Disallow: /[[:space:]]*$' <<<"$robots"; then bad "robots.txt blocks the whole site"; else ok "robots.txt does not block the site"; fi
if grep -qi 'ai-train' <<<"$robots"; then bad "robots.txt has an AI-training signal"; else ok "no AI-training signal"; fi
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/sitemap.xml")
if [ "$code" = 200 ]; then ok "sitemap.xml -> 200"; else bad "sitemap.xml -> $code"; fi
exit $fail
```

Faking a crawler's user agent only proves that your server treats every visitor the same. To confirm that a CDN is not blocking the real crawlers, the owner should check Cloudflare's AI Crawl Control or security events after deploying, and later the server logs for visits from GPTBot, OAI-SearchBot, ClaudeBot and PerplexityBot.

---

## Definition of done

- [ ] `verify-seo.sh` passes against the production build and against the live domain.
- [ ] Every published page returns server HTML with one H1, the right `<title>` and description in its own language, a canonical link, hreflang links (hy/ru/en plus x-default) and JSON-LD.
- [ ] Product pages answer with a single 200; unknown URLs return 404; `/` returns 301 to `/hy/`.
- [ ] robots.txt and the sitemap are live, and the sitemap lists only published, canonical URLs.
- [ ] The Rich Results Test shows no errors for Product, BreadcrumbList and FAQPage.
- [ ] Mobile PageSpeed results meet the Core Web Vitals targets, or the remaining gaps are listed in SEO-STATUS.md.
- [ ] SEO-STATUS.md lists what was done, the verification output, and the owner's open tasks:
  - facts still null;
  - client permissions;
  - text that needs native review;
  - Cloudflare, Search Console, Bing and GA4 settings.

## Suggested prompts for the owner

1. `Read docs/seo/SEO-IMPLEMENTATION.md and docs/seo/SEO-PLAN.md. Do Phase 0 only, then show me docs/seo/SEO-STATUS.md.`
2. `Do Phases 1-4 from docs/seo/SEO-IMPLEMENTATION.md. After each phase, run docs/seo/verify-seo.sh, fix every FAIL, then commit.`
3. `Do Phase 5 for Home, Uniforms, Workwear, Logo apparel and Prices. Leave the pages unpublished until I review them.`
4. `Do Phases 6 and 7.`
