import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

/**
 * SEO constants — overridable via env for dev / preview environments.
 */
const SITE_ORIGIN = process.env['SITE_ORIGIN'] ?? 'https://clozzet.am';
const INTERNAL_API = process.env['INTERNAL_API_URL'] ?? 'http://127.0.0.1:3000/api';
const SHOP_LANGS = ['hy', 'en', 'ru'] as const;

/**
 * Build a `<url>` entry for a sitemap. Escapes ampersands in the URL
 * (the only XML-sensitive char that survives `encodeURI`) and truncates
 * the lastmod timestamp to the date portion.
 */
function xmlUrl(loc: string, lastmod?: string): string {
  const escaped = encodeURI(loc).replace(/&/g, '&amp;');
  const lm = lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : '';
  return `<url><loc>${escaped}</loc>${lm}</url>`;
}

/**
 * 301 redirects for language canonicalisation and legacy corporate URLs.
 *
 *   `/`             → `/hy/`      (root → Armenian home)
 *   `/am/*`         → `/hy/*`     (legacy internal lang code → BCP-47)
 *   `/corporate`    → `/hy/corporate`
 *   `/about`        → `/hy/about`
 *   `/services`     → `/hy/services`
 *   `/services/*`   → `/hy/services`
 *   `/portfolio`    → `/hy/portfolio`
 *   `/contact`      → `/hy/contact`
 *   `/privacy`      → `/hy/privacy`
 *   `/terms`        → `/hy/terms`
 *   `/cookies`      → `/hy/cookies`
 *
 * Query strings are preserved for the language redirects.
 */
const CORP_REDIRECTS: Record<string, string> = {
  '/corporate': '/hy/corporate',
  '/about': '/hy/about',
  '/services': '/hy/services',
  '/portfolio': '/hy/portfolio',
  '/contact': '/hy/contact',
  '/privacy': '/hy/privacy',
  '/terms': '/hy/terms',
  '/cookies': '/hy/cookies',
};

app.use((req, res, next) => {
  // / → /hy/ (root → Armenian corporate home)
  if (req.path === '/') {
    const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
    return res.redirect(301, `/hy/${qs}`);
  }
  // /am/* → /hy/* (legacy internal language code → BCP-47)
  if (/^\/am(\/|$)/.test(req.path)) {
    return res.redirect(301, req.originalUrl.replace(/^\/am/, '/hy'));
  }
  // /services/* → /hy/services (sub-routes redirect to parent — no sub-pages exist yet)
  if (/^\/services\/.+$/.test(req.path)) {
    return res.redirect(301, '/hy/services');
  }
  // Exact unprefixed corporate paths → /hy/ equivalent
  const target = CORP_REDIRECTS[req.path];
  if (target) {
    return res.redirect(301, target);
  }
  next();
});

/**
 * Sitemap routes — declared BEFORE express.static so they override
 * any static `sitemap.xml` left in the public/ folder.
 */
app.get('/sitemap.xml', (_req, res) => {
  res
    .type('application/xml')
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
      `<sitemap><loc>${SITE_ORIGIN}/sitemap-pages.xml</loc></sitemap>` +
      `<sitemap><loc>${SITE_ORIGIN}/sitemap-products.xml</loc></sitemap>` +
      `</sitemapindex>`,
    );
});

/**
 * Pages sitemap — language-prefixed corporate pages + shop landing per language.
 * Only 'hy' and 'en' for corporate pages (Russian corporate content not yet available).
 * Shop includes hy, en, ru.
 */
app.get('/sitemap-pages.xml', (_req, res) => {
  const CORP_LANGS_SITEMAP = ['hy', 'en'] as const;
  const corpPaths = [
    '',           // /:lang/   (home)
    '/about',
    '/services',
    '/portfolio',
    '/contact',
  ];
  const urls: string[] = [];

  for (const lang of CORP_LANGS_SITEMAP) {
    for (const path of corpPaths) {
      const loc = path === '' ? `${SITE_ORIGIN}/${lang}/` : `${SITE_ORIGIN}/${lang}${path}`;
      urls.push(xmlUrl(loc));
    }
  }
  for (const lang of SHOP_LANGS) {
    urls.push(xmlUrl(`${SITE_ORIGIN}/${lang}/shop`));
  }

  res
    .type('application/xml')
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
    );
});

/**
 * Products sitemap — pulled live from the internal API. If the API is
 * unreachable we respond with an empty urlset instead of 500, so the
 * sitemap index stays valid.
 */
app.get('/sitemap-products.xml', async (_req, res) => {
  type ApiProduct = { _id: string; slug: string; categorySlug: string; updatedAt?: string };
  try {
    // Fetch once per supported language so each URL uses the slug that
    // matches the actual URL for that language (the public list API
    // pre-resolves localized slugs to a plain string for the requested lang).
    const perLang = await Promise.all(
      SHOP_LANGS.map(async (l) => {
        const r = await fetch(
          `${INTERNAL_API}/shop/products?limit=1000&page=1&lang=${l}`,
        );
        if (!r.ok) throw new Error(`API ${r.status} for lang=${l}`);
        const data = (await r.json()) as { items: ApiProduct[] };
        return { lang: l, items: data.items ?? [] };
      }),
    );

    // Build one <url> per (lang, product). No cross-lang deduplication
    // needed here — each lang produces its own slug.
    const urls: string[] = [];
    for (const { lang, items } of perLang) {
      for (const p of items) {
        if (!p.slug || !p.categorySlug) continue;
        urls.push(xmlUrl(`${SITE_ORIGIN}/${lang}/shop/${p.categorySlug}/${p.slug}`, p.updatedAt));
      }
    }

    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
      );
  } catch {
    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`,
      );
  }
});

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
