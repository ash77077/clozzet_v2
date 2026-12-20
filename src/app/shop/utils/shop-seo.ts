import { environment } from '../../../environments/environment';

/**
 * Single source of the production origin for shop SEO helpers.
 * Reads from environment so dev builds use localhost and prod uses
 * https://clozzet.am without any hardcoded strings in component code.
 */
export const BASE: string = environment.siteOrigin;

/** Shop languages supported as URL prefixes. */
export const SHOP_LANGS = ['hy', 'en', 'ru'] as const;
export type ShopLang = typeof SHOP_LANGS[number];

/**
 * Normalise an incoming URL `:lang` param into a valid BCP-47 tag.
 * Unknown values fall back to `en` (never `am` — that is our internal
 * translation code, not a BCP-47 language).
 */
export function shopLangToBcp47(lang: string): ShopLang {
  if (lang === 'hy') return 'hy';
  if (lang === 'ru') return 'ru';
  return 'en';
}

/**
 * Create or update the single `<link rel="canonical">` element in
 * `<head>`. Safe to call on both the server and the browser.
 */
export function setCanonical(doc: Document, href: string): void {
  let el = doc.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = doc.createElement('link');
    el.rel = 'canonical';
    doc.head.appendChild(el);
  }
  el.href = href;
}

/**
 * Set the document's `html lang` attribute. Used by SSR so the rendered
 * HTML carries the correct language for crawlers.
 */
export function setHtmlLang(doc: Document, bcp47: string): void {
  doc.documentElement.lang = bcp47;
}

/**
 * Upsert reciprocal hreflang links (hy, en, ru, x-default → en).
 * Removes any existing hreflang links before writing fresh ones so there
 * are never duplicates after client-side navigation.
 *
 * @param doc  The document from DOCUMENT injection token.
 * @param lang The active URL lang param (hy / en / ru).
 * @param path The path AFTER the lang prefix, e.g. "/shop" or "/shop/hoodies/my-hoodie".
 *             Must start with "/".
 */
export function setHreflang(doc: Document, lang: string, path: string): void {
  // Remove old alternates to avoid duplicates on client-side navigation.
  doc.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach(el => el.parentNode?.removeChild(el));

  for (const l of SHOP_LANGS) {
    const link = doc.createElement('link');
    link.rel = 'alternate';
    link.setAttribute('hreflang', l);
    link.href = `${BASE}/${l}${path}`;
    doc.head.appendChild(link);
  }
  // x-default points to English
  const xd = doc.createElement('link');
  xd.rel = 'alternate';
  xd.setAttribute('hreflang', 'x-default');
  xd.href = `${BASE}/en${path}`;
  doc.head.appendChild(xd);
}

