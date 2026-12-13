import { Injectable, signal } from '@angular/core';

/**
 * Per-page map of localized URL slugs. The product page writes the current
 * product's slugs (and its category's slugs) here when it loads so the shop
 * header can generate a correct cross-language URL for the SAME product
 * instead of blindly swapping the language segment.
 *
 * The header reads `slugsSignal()` on each render; the product page clears
 * the signal in `ngOnDestroy` so stale slugs don't leak into other pages.
 */
export interface LocalizedProductSlugs {
  /** { hy: 't-shirts', en: 't-shirts', ru: 'futbolki' } */
  category: Record<string, string>;
  /** { hy: 'classic', en: 'classic', ru: 'klassika' } */
  product: Record<string, string>;
}

@Injectable({ providedIn: 'root' })
export class ShopLangSlugService {
  readonly slugs = signal<LocalizedProductSlugs | null>(null);

  set(slugs: LocalizedProductSlugs): void {
    this.slugs.set(slugs);
  }

  clear(): void {
    this.slugs.set(null);
  }

  /**
   * Build the storefront URL for a product in a target language, falling back
   * to the HY slug (and ultimately the currently resolved slug) when a
   * language-specific slug is missing. Returns `null` when no localized slug
   * map is registered — the caller should then use the generic URL swap.
   */
  urlFor(targetLang: string): string[] | null {
    const s = this.slugs();
    if (!s) return null;
    const cat =
      s.category[targetLang] || s.category['hy'] || Object.values(s.category)[0];
    const prod =
      s.product[targetLang] || s.product['hy'] || Object.values(s.product)[0];
    if (!cat || !prod) return null;
    return ['/', targetLang, 'shop', cat, prod];
  }
}
