import { DOCUMENT } from '@angular/common';
import { inject, EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { Title, Meta } from '@angular/platform-browser';
import { environment } from '../../environments/environment';

/** Corporate URL lang params that have full translation support. */
export type CorpLang = 'hy' | 'en';

/** BCP-47 tag for each corporate lang param. */
const BCP47: Record<CorpLang, string> = { hy: 'hy', en: 'en' };

/** Internal ngx-translate file code for each corporate lang param. */
export const CORP_LANG_TO_I18N: Record<CorpLang, 'am' | 'en'> = { hy: 'am', en: 'en' };

export function isCorpLang(lang: string): lang is CorpLang {
  return lang === 'hy' || lang === 'en';
}

const BASE = environment.siteOrigin;
const CORP_LANGS: CorpLang[] = ['hy', 'en'];

export interface CorpPageSeo {
  lang: CorpLang;
  /** Path after the lang prefix, e.g. '' for home, '/about', '/services'. */
  path: string;
  title: string;
  description: string;
  noindex?: boolean;
  jsonLd?: object[];
}

function upsertMeta(meta: Meta, attr: 'name' | 'property', key: string, content: string): void {
  const sel = `${attr}="${key}"`;
  if (meta.getTag(sel)) meta.updateTag({ [attr]: key, content });
  else meta.addTag({ [attr]: key, content });
}

function removeAll(doc: Document, selector: string): void {
  doc.head.querySelectorAll(selector).forEach(el => el.parentNode?.removeChild(el));
}

/**
 * Apply all SEO head tags for a language-prefixed corporate page.
 *
 * Call this from a component that has already injected EnvironmentInjector:
 *   private injector = inject(EnvironmentInjector);
 * Then: applyCorporateSeo(this.injector, { lang, path, title, description });
 */
export function applyCorporateSeo(injector: EnvironmentInjector, seo: CorpPageSeo): void {
  runInInjectionContext(injector, () => {
    const doc   = inject(DOCUMENT);
    const title = inject(Title);
    const meta  = inject(Meta);

    const bcp47    = BCP47[seo.lang];
    const pathSeg  = seo.path;
    const canonical = `${BASE}/${seo.lang}${pathSeg}`;

    // ── html[lang] ─────────────────────────────────────────────────────────
    doc.documentElement.lang = bcp47;

    // ── <title> ────────────────────────────────────────────────────────────
    title.setTitle(seo.title);

    // ── meta description ───────────────────────────────────────────────────
    upsertMeta(meta, 'name', 'description', seo.description);

    // ── robots ─────────────────────────────────────────────────────────────
    if (seo.noindex) {
      upsertMeta(meta, 'name', 'robots', 'noindex,follow');
    } else {
      meta.removeTag('name="robots"');
    }

    // ── canonical ──────────────────────────────────────────────────────────
    removeAll(doc, 'link[rel="canonical"]:not([hreflang])');
    const cl = doc.createElement('link');
    cl.setAttribute('rel', 'canonical');
    cl.setAttribute('href', canonical);
    doc.head.appendChild(cl);

    // ── hreflang ───────────────────────────────────────────────────────────
    removeAll(doc, 'link[rel="alternate"][hreflang]');
    if (!seo.noindex) {
      for (const l of CORP_LANGS) {
        const lk = doc.createElement('link');
        lk.setAttribute('rel', 'alternate');
        lk.setAttribute('hreflang', l);
        lk.setAttribute('href', `${BASE}/${l}${pathSeg}`);
        doc.head.appendChild(lk);
      }
      const xd = doc.createElement('link');
      xd.setAttribute('rel', 'alternate');
      xd.setAttribute('hreflang', 'x-default');
      xd.setAttribute('href', `${BASE}/en${pathSeg}`);
      doc.head.appendChild(xd);
    }

    // ── Open Graph ─────────────────────────────────────────────────────────
    const ogLocale = seo.lang === 'hy' ? 'hy_AM' : 'en_US';
    upsertMeta(meta, 'property', 'og:title',       seo.title);
    upsertMeta(meta, 'property', 'og:description', seo.description);
    upsertMeta(meta, 'property', 'og:url',         canonical);
    upsertMeta(meta, 'property', 'og:locale',      ogLocale);
    upsertMeta(meta, 'property', 'og:type',        'website');

    // ── JSON-LD ────────────────────────────────────────────────────────────
    removeAll(doc, 'script[type="application/ld+json"][data-corp]');
    if (seo.jsonLd) {
      for (const item of seo.jsonLd) {
        const s = doc.createElement('script');
        s.setAttribute('type', 'application/ld+json');
        s.setAttribute('data-corp', '1');
        s.textContent = JSON.stringify(item).replace(/</g, '\\u003c');
        doc.head.appendChild(s);
      }
    }
  });
}
