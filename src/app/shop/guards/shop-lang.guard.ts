import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { DOCUMENT } from '@angular/common';

const VALID_LANGS = ['hy', 'en', 'ru'] as const;
type ShopLang = (typeof VALID_LANGS)[number];

/** URL lang segment → i18n file key used by TranslateService. */
const LANG_TO_I18N: Record<ShopLang, string> = { hy: 'am', en: 'en', ru: 'ru' };

/**
 * Validates the :lang route segment for /:lang/shop. Falls back to /hy/shop
 * when the segment is missing or unsupported. Also switches the active
 * translation and the <html lang="..."> attribute.
 */
export const shopLangGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const router = inject(Router);
  const translate = inject(TranslateService);
  const doc = inject(DOCUMENT);

  const lang = route.paramMap.get('lang') ?? '';
  if (!VALID_LANGS.includes(lang as ShopLang)) {
    return router.createUrlTree(['/hy/shop']);
  }

  const i18nLang = LANG_TO_I18N[lang as ShopLang];
  translate.use(i18nLang);

  if (doc?.documentElement) {
    doc.documentElement.lang = lang;
  }

  return true;
};
